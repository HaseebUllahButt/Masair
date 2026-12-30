import * as THREE from 'three';
import { readInput as readFileSync } from './checks/finished.mjs';
import { intersection, observer } from './ride_see.mjs';
import { rider, around, world, route, town, terrain } from './drawn.mjs';
import { Drivers, KINDS, busStops, lanesOf } from '../src/ride/drivers.js';
import { pose, rock, struck } from '../src/ride/vehicle_pose.js';
import { Solid } from '../src/ride/solids.js';
import { Locals } from '../src/town/traffic.js';
import { Crossing } from '../src/ride/iqbal.js';
import { VEHICLES } from '../src/models/vehicles.js';
import { watchWaits } from './traffic_wait.mjs';
import { scenes, setup, watchCrossing } from './ride_scenes.mjs';
import { parseLegs } from './tours.mjs';
import { prepareTour, startTour, result, describe } from './tour_rider.mjs';

// Each piece starts with an empty world and clock. World.work checks the
// clock once per block of 1500 indices. Its 0.5 ms limit beyond 45 m now
// allows a fixed number of blocks, even if this worker loses the CPU.
// The parent measures elapsed time on its own clock.
let blocks = 0;
globalThis.performance = { now: () => ++blocks / 1024 };

async function readGaps(walkers) {
  const load = async name => JSON.parse(readFileSync(new URL('../public/map/' + name + '.json', import.meta.url)));
  await walkers.read(load, [...town.cells.keys()]);
}
const ids = Object.keys(KINDS).filter(id => VEHICLES[id]);
const sizes = Object.fromEntries(ids.map(id => {
  const { width, height, length } = VEHICLES[id].meta;
  return [id, [width, height, length]];
}));
const stops = busStops(route, JSON.parse(readFileSync(new URL('../public/map/bus.json', import.meta.url))));
function shape(c) {
  let id = c.kind.id, model = VEHICLES[id];
  let share = (Math.imul(c.id, 0x9e3779b1) >>> 0) * 100 / 4294967296;
  for (const v of model.rides ?? []) {
    if ((share -= v.share) < 0) {
      if (!v.sameShape) { id = v.key; model = v.model; }
      break;
    }
  }
  const s = world.shapeOf('car ' + id, model.build, { floor: true });
  if (!s) throw Error('Missing shape ' + id);
  return new Solid(s, null, c);
}

function gameFor(args) {
  // prepareTour loads ground at the actual start, which can be kilometres from the menu.
  const ride = rider(200, 0, false), crash = ride.crash, roads = lanesOf(route), p = {}, seed = +(args.seed ?? 1);
  // The stationary crossing regression uses the traffic test's sizes and sample phase.
  const pair = args.scene === 'pair';
  const dimensions = pair ? Object.fromEntries(Object.entries(KINDS).map(([id,k]) => [id,k.size])) : sizes;
  const D = new Drivers(roads, pair ? { sizes: dimensions, seed } : { stops, sizes, seed, thin: args.q === 'low' ? 8/13 : args.q === 'medium' || !args.q ? 11/13 : 1 });
  D.use(pair ? Object.keys(KINDS) : ids, !!args.night);
  D.level = args.level ?? 'normal';
  const local = D.locals = new Locals(D, town, dimensions, seed);
  const side = D.crossing = new Crossing(D, sizes);
  const nearby = [];
  const observe = args.see && observer(args.see, ride, local, nearby);
  const bodies = [], close = [], visible = [];
  let tick = 0;
  const step = 1/120;
  const traffic = {
    drivers: D, locals: local, crash, bodies: visible, cars: D.cars,
    struck,
  };
  Object.assign(crash, { traffic: { ...traffic, bodies: close }, ctx: world.ctx, sim: true,
    m: new THREE.Matrix4(), e: new THREE.Euler(0,0,0,'YXZ'), q: new THREE.Quaternion(),
    begin(h) { this.falling = true; this.fell = h; this.count.fall++; },
  });
  world.at = ride.pos;
  world.brinks?.clear();
  function advance() {
    const { x, y, z } = ride.pos;
    if (!tick || tick % 3 === 2) {
      D.locate(x, z, ride.pace, ride.heading, !tick, y);
      side.step(1/40);
      D.step(1/40);
      local.step(1/40, ride);
      bodies.length = 0;
      for (const b of D.cars) bodies.push(b);
      for (const b of local.cars) bodies.push(b);
      if (side.seen) for (const b of side.cars) bodies.push(b);
    }
    const f = ++tick % 3 / 3;
    visible.length = 0;
    close.length = 0;
    for (const b of bodies) {
      // Only the final pose before the next driver step matters outside the rider's view.
      rock(b, step);
      if (!b.m) b.m = new THREE.Matrix4();
      if (b.d2 > 3600 && f < 2/3 && b.d2 < 1e9) continue;

      if (b.crossing) side.pose(b,f,terrain,b.m);
      else if (b.road < 0 && b.d2 > 3600 && b.d2 < 1e9) {
        const t = b.half ? b.late + f * .5 : f;
        local.set(b, b.pu + (b.u-b.pu)*t, b.pside + (b.side-b.pside)*t);
      }
      else if (b.road < 0) local.pose(b,f,b.m);
      else { pose(b,f,roads,p); b.vx=b.ch*b.v; b.vz=b.sh*b.v; }
      b.d2 = (b.x-x)**2 + (b.z-z)**2;
      if (b.d2 < 3600) visible.push(b);
      if (b.d2 > (b.hl + 6)**2 || Math.abs(b.y-y)>4) continue;
      b.solid ??= shape(b);
      b.solid.set(b.m);
      b.solid.vx = b.vx; b.solid.vz = b.vz;
      close.push(b);
    }
    crash.meet(step);
    observe?.(tick);
  }
  return { ride, route, traffic, advance, nearby, rig: { sync() {} }, ui: { playing: true },
    ctx: { town: { net: town, near({ x,z }) { around(x,z); } } }, settle() {} };
}

// Return the slow vehicle directly ahead only if its own path is clear.
// A vehicle beside its front wheel does not count as another row.
function slowLeader(ride, bodies) {
  if (ride.v >= 10/3.6) return;
  const ch = Math.cos(ride.heading), sh = Math.sin(ride.heading);
  let near = 12, lead;
  for (const b of bodies) {
    const x = b.x-ride.pos.x, z = b.z-ride.pos.z, d = x*ch+z*sh;
    if (d <= 0 || d-b.hl >= near || Math.abs(z*ch-x*sh) > b.hw+.85 || Math.abs(b.y-ride.pos.y)>3) continue;
    near = d-b.hl;
    lead = b;
  }
  if (!lead || lead.v >= 10/3.6 || lead.ch*ch+lead.sh*sh < .65) return;
  for (const b of bodies) {
    if (b===lead || Math.abs(b.y-lead.y)>3) continue;
    const x = b.x-lead.x, z = b.z-lead.z, d = x*lead.ch+z*lead.sh-lead.hl;
    if (d > 0 && d-b.hl < 16 && Math.abs(z*lead.ch-x*lead.sh) < b.hw+lead.hw+.3) return;
  }
  return lead;
}

export async function simulate(args) {
  blocks = 0;
  if (!Number.isSafeInteger(+(args.seed ?? 1))) throw Error('Use an integer seed');
  for (const key of ['max','warm','kmh','stand']) if (key in args && (!Number.isFinite(+args[key]) || +args[key]<0)) throw Error('Invalid --'+key);
  if (args.isbRide) return (await import('./isb_rider.mjs')).simulateWays(args, gameFor(args), town, around, readGaps);
  const legs = parseLegs(args.scene ? scenes[args.scene] : args.tour);
  const game = gameFor(args), { ride, advance, traffic } = game;
  await prepareTour({ legs, game });
  traffic.locals.read();
  await readGaps(traffic.locals.walkers);
  if (args.scene) {
    setup(game, args.scene);
    args = {...args, tour: args.scene};
  }
  const input = { steer: 0, throttle: 0, brake: 0, wheelie: 0 };
  for (let i=0; i<120*+(args.warm ?? (args.scene ? 0 : 2.5)); i++) {
    ride.update(1/120,input);
    advance();
  }
  const { tick, down } = startTour({ vmax: +(args.kmh ?? 40)/3.6, game, rough: !!args.rough });
  const L = game.tour, log = [];
  L.touch = traffic.crash.count.touch;
  if (+args.laps > 1) L.laps = +args.laps;
  const crawls = [], jams = [];
  const checkWaits = watchWaits(traffic.drivers, traffic.locals, line => jams.push('LOCK ' + line), line => log.push(line));
  // A long tour such as loop still has a kilometre to go at 620 s on a busy day.
  const metres = legs.reduce((sum,[,a,b]) => sum + Math.abs(b-a), 0);
  const stand = args.scene === 'pair', max = +(args.max ?? (stand ? 180 : Math.max(620, Math.ceil(metres/4))));
  if (stand) {
    L.names.push(ride.frame.street.name);
    L.marks.push([0,0]);
    watchCrossing(traffic, max, jams);
    L.run = false;
  }
  let why, slow, stopped, longest = 0, where = '';
  // A gap at the main road and a moving queue can pass the usual tour.
  // For crossing checks keep all stops over ten seconds, once each.
  const pause = (now, moving) => {
    if (moving) {
      if (stopped && now - stopped.start > longest) { longest = now - stopped.start; where = stopped.place; }
      if (stopped && now - stopped.start > 1000 * +(args.stand ?? 10)) {
        const kind = L.stops.length > stopped.stops ? 'stop' : (L.queues?.length ?? 0) > stopped.queues ? 'queue' : 'mouth';
        log.push('WAIT ' + kind + ' ' + stopped.place + ' ' + ((now-stopped.start)/1000).toFixed(2) + 's ' + (args.stand != null ? intersection(town, stopped.x, stopped.z) : '') + (stopped.why ?? ''));
      }
      stopped = null;
    } else if (!stopped) {
      stopped = {start:now, x:ride.pos.x, z:ride.pos.z, stops:L.stops.length, queues:L.queues?.length ?? 0, place:(ride.frame.street?.name || 'Murree Road')+' '+ride.at.toFixed(0)};
    } else if (now - stopped.start >= 7500 && stopped.why === undefined) {
      const T = traffic.locals;
      const row = T.cars.filter(c => c.ask && c.v < 1 && T.led(c)).sort((a,b) => b.still - a.still);
      const c = row.find(b => !/^(row|after|no room)/.test(b.why)) ?? row[0];
      stopped.why = c ? c.ask.N.id + ' ' + c.why : '';
    }
  };
  // The keyboard is read once per picture. Physics always advances by whole 1/120 s steps.
  const hz = +(args.hz ?? 60);
  if (!(hz >= 15 && hz <= 120)) throw Error('Use --hz=15 to 120');
  // Browser display clock with timestamps rounded to the nearest 0.1 ms.
  const clock = frame => args.exact ? frame*1000/hz : Math.round(frame*10000/hz)/10;
  let frames = 0, steps = 0, ax = ride.pos.x, az = ride.pos.z;
  for (; frames < max*hz && L.run; frames++) {
    const now = clock(frames);
    tick(now);
    if (frames % Math.round(hz / 4) === 0) checkWaits(now / 1000);
    if (args.waits) pause(now,ride.v >= .4);
    const lead = slowLeader(ride,traffic.bodies);
    if (!lead) slow = null;
    else if (!slow) {
      slow = { t: now, place: (ride.frame.street?.name ?? 'Murree Road') + ' ' + ride.at.toFixed(0) };
    } else if (!slow.told && now-slow.t > 60000) {
      slow.told = true;
      crawls.push(slow.place+' from second '+Math.round(slow.t/1000)+' behind '+lead.kind.id+' '+lead.id);
      log.push('CRAWL '+crawls.at(-1)+' tell '+JSON.stringify(traffic.locals.tell(lead.x,lead.z,20)));
    }
    if (L.why && L.why !== why) {
      why = L.why;
      log.push(Math.round(now/1000)+' s: STANDS ' + L.stops.at(-1) + ' ' + L.why);
    }
    if (args.trace && (!frames || Math.floor(frames/hz) !== Math.floor((frames-1)/hz))) log.push([Math.floor(frames/hz), L.i, (ride.v*3.6).toFixed(2), L.want, ride.at.toFixed(1)].join(' '));
    if (traffic.crash.falling || !L.run) break;
    input.steer = +!!down.ArrowRight - +!!down.ArrowLeft;
    input.throttle = +!!down.ArrowUp;
    input.brake = +!!down.ArrowDown;
    if (Math.abs(ride.pos.x-ax)>24 || Math.abs(ride.pos.z-az)>24) around(ax=ride.pos.x,az=ride.pos.z);
    for (; steps < Math.floor(clock(frames+1)*.12+1e-7); steps++) {
      ride.update(1/120,input);
      if (!traffic.crash.falling) advance();
      if (traffic.crash.falling) break;
    }
  }
  if (traffic.crash.falling && !L.falls.length) tick(clock(frames));

  if (args.waits) {
    pause(clock(frames),true);
    log.push('WAIT CHECK', 'LONGEST '+(longest/1000).toFixed(1)+' s '+where);
  }
  const o = result(game);
  if (o.lock) jams.push(o.lock);
  if (o.lost) log.push('LOST ' + o.farAt + ', ' + o.far + ' m off the line');
  log.push(...jams);
  if (!o.done && !o.lost && !o.lock && !o.fell.length) log.push('Time limit '+max+' s at '+(ride.frame.street?.name || 'Murree Road')+' '+ride.at.toFixed(0));
  const ok = o.done && !jams.length && !crawls.length && !o.fell.length && !o.stops.length && (!args.strict || !o.touches);
  log.push((ok?'ok  ':'FAULT ')+describe(o,args)+', crawls '+(crawls.join('; ')||0)+', jams '+jams.length);
  for(const h of o.hits) log.push('  touch: '+h);
  if(o.why) log.push('  he stands: '+o.why);
  return { ...o, ok, ...(args.see && { nearby: game.nearby }), longest: longest/1000, log, crawls, jams, seconds: stand ? max : frames/hz };
}
