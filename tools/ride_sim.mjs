// Run one ride using the real road, drivers, steering and collision checks.
// No render loop. The first fall ends the test and records its cause.
import * as THREE from 'three';
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { rider, around, world, route, town, terrain } from './drawn.mjs';
import { Drivers, KINDS, busStops, lanesOf } from '../src/ride/drivers.js';
import { Solid } from '../src/ride/solids.js';
import { Locals } from '../src/town/traffic.js';
import { Crossing } from '../src/ride/iqbal.js';
import { VEHICLES } from '../src/models/vehicles.js';
import { TOURS } from './tours.mjs';
import { prepareTour, startTour, result, describe } from './tour_rider.mjs';

const ids = Object.keys(KINDS).filter(id => VEHICLES[id]);
const sizes = Object.fromEntries(ids.map(id => {
  const { width, height, length } = VEHICLES[id].meta;
  return [id, [width, height, length]];
}));
const stops = busStops(route, JSON.parse(readFileSync(new URL('../public/map/bus.json', import.meta.url))));
const clamp = (x, a, b) => Math.max(a, Math.min(x, b));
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
  const ride = rider(), crash = ride.crash, roads = lanesOf(route), p = {}, seed = +(args.seed ?? 1);
  const D = new Drivers(roads, { stops, sizes, seed, thin: args.q === 'low' ? 8/13 : args.q === 'medium' || !args.q ? 11/13 : 1 });
  D.use(ids, !!args.night);
  D.level = args.level ?? 'normal';
  const local = D.locals = new Locals(D, town, sizes, seed);
  const side = D.crossing = new Crossing(D, sizes);
  const bodies = [], close = [], visible = [];
  let tick = 0;
  const step = 1/120;
  const traffic = {
    drivers: D, locals: local, crash, bodies: visible, cars: D.cars,
    struck(c, n, power, stop) { const fx = Math.cos(c.h), fz = Math.sin(c.h), f = -(n.x * fx + n.z * fz), l = -(n.x * -fz + n.z * fx), k = Math.min(1, 1100 / (300 * c.size[2] * c.size[1])); c.rxV += -f * 1.1 * power * k; c.rzV += l * 1.5 * power * k; c.v = Math.max(0, c.v + f * power * 1.6 * k); c.latV += l * power * 0.7 * k; c.hit = 0.8; c.passed = true; if (stop) { c.halt = true; c.hazard = 14; } },
  };
  Object.assign(crash, { traffic: { ...traffic, bodies: close }, ctx: world.ctx, sim: true,
    m: new THREE.Matrix4(), e: new THREE.Euler(0,0,0,'YXZ'), q: new THREE.Quaternion(),
    begin(h) { this.falling = true; this.fell = h; this.count.fall++; },
  });
  world.at = ride.pos;
  function pose(c, f) {
    const s = c.ps + (c.s - c.ps) * f, l = c.plat + (c.lat - c.plat) * f, o = roads[c.road].at(s, p), t = l / (o.w / 2), h = o.a + c.yaw + (c.flip ? Math.PI : 0), x = c.x = o.x + o.rx * l, z = c.z = o.z + o.rz * l, y = c.y = o.y + 0.05 * (1 - Math.min(1, t * t)); c.h = h;
    const g = c.flip ? -o.grade : o.grade, cp = c.cp = 1 / Math.sqrt(1 + g * g), sp = c.sp = -g * cp, ch = c.ch = Math.cos(h), sh = c.sh = Math.sin(h), roll = (c.bike ? clamp(c.latV * 0.12 + o.k * c.v * c.v / 9.8, -0.4, 0.4) : 0) + c.rz; let a = cp, b = sp; if (c.rx !== 0) { const u = Math.cos(c.rx), v = Math.sin(c.rx); a = cp * u - sp * v; b = sp * u + cp * v; }
    const u = roll ? Math.cos(roll) : 1, v = roll ? Math.sin(roll) : 0, e = c.m.elements; // as turned(), with the yaw 90 degrees minus h
    e[0] = sh * u + ch * v * b; e[1] = a * v; e[2] = sh * v * b - ch * u; e[3] = 0; e[4] = ch * u * b - sh * v; e[5] = a * u; e[6] = ch * v + sh * u * b; e[7] = 0; e[8] = a * ch; e[9] = -b; e[10] = a * sh; e[11] = 0; e[12] = x; e[13] = y; e[14] = z; e[15] = 1;
  }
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
      if (b.d2 > 3600 && f < 2/3) continue;
      b.m ??= new THREE.Matrix4();
      if (b.crossing) side.pose(b,f,terrain,b.m);
      else if (b.road < 0) local.pose(b,f,b.m);
      else { pose(b,f); b.vx=b.ch*b.v; b.vz=b.sh*b.v; }
      b.d2 = (b.x-x)**2 + (b.z-z)**2;
      if (b.d2 < 3600) visible.push(b);
      if (b.d2 > (b.hl + 6)**2 || Math.abs(b.y-y)>4) continue;
      b.solid ??= shape(b);
      b.solid.set(b.m);
      b.solid.vx = b.vx; b.solid.vz = b.vz;
      close.push(b);
    }
    crash.meet(step);
  }
  return { ride, route, traffic, advance, rig: { sync() {} }, ui: { playing: true },
    ctx: { town: { net: town, near({ x,z }) { around(x,z); } } }, settle() {} };
}

export async function simulate(args = {}) {
  const start = performance.now();
  const legs = (TOURS[args.tour] ?? args.tour ?? TOURS.sixth).split(/[ ,]+/).map(l => {
    const [id, range] = l.split(':');
    return [/^\d+$/.test(id) ? +id : id, ...range.split('-').map(Number)];
  });
  const game = gameFor(args), { ride, advance, traffic } = game;
  await prepareTour({ legs, game });
  const input = { steer: 0, throttle: 0, brake: 0, wheelie: 0 };
  for (let i=0; i<120*+(args.warm ?? 2.5); i++) {
    ride.update(1/120,input);
    advance();
  }
  const { tick, down } = startTour({ vmax: +(args.kmh ?? 40)/3.6, game, rough: !!args.rough });
  const L = game.tour, log = [];
  L.touch = traffic.crash.count.touch;
  if (+args.laps > 1) L.laps = +args.laps;
  let why;
  // The keyboard is read once per picture. Physics always advances by whole 1/120 s steps.
  const hz = +(args.hz ?? 60);
  if (!(hz >= 15 && hz <= 120)) throw Error('Use --hz=15 to 120');
  let frames = 0, steps = 0, ax = ride.pos.x, az = ride.pos.z;
  for (; frames < +(args.max ?? 620)*hz && L.run; frames++) {
    const now = frames*1000/hz;
    tick(now);
    if (L.why && L.why !== why) {
      why = L.why;
      log.push(Math.round(now/1000)+' s: STANDS ' + L.stops.at(-1) + ' ' + L.why);
    }
    if (args.trace && frames % 60 === 0) log.push([frames/60, L.i, (ride.v*3.6).toFixed(2), L.want, ride.at.toFixed(1)].join(' '));
    if (traffic.crash.falling || !L.run) break;
    input.steer = +!!down.ArrowRight - +!!down.ArrowLeft;
    input.throttle = +!!down.ArrowUp;
    input.brake = +!!down.ArrowDown;
    if (Math.abs(ride.pos.x-ax)>24 || Math.abs(ride.pos.z-az)>24) around(ax=ride.pos.x,az=ride.pos.z);
    for (; steps < Math.floor((frames+1)*120/hz); steps++) {
      ride.update(1/120,input);
      if (!traffic.crash.falling) advance();
      if (traffic.crash.falling) break;
    }
  }
  const o = result(game);
  const ok = o.done && !o.fell.length && !o.stops.length && (!args.strict || !o.touches);
  log.push((ok?'ok  ':'FAULT ')+describe(o,args));
  for(const h of o.hits) log.push('  touch: '+h);
  if(o.why) log.push('  he stands: '+o.why);
  return { ...o, ok, log, seconds: frames/hz, real: (performance.now()-start)/1000 };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const args=Object.fromEntries(process.argv.slice(2).map(s=>{const [k,v]=s.replace(/^--/,'').split('=');return [k,v??true];}));
  const r = await simulate(args);
  console.log(r.log.join('\n'));
  console.log(r.seconds.toFixed(1),'seconds in', r.real.toFixed(2),'s', (r.seconds/r.real).toFixed(1)+'x', process.resourceUsage().maxRSS/1024,'MiB');
  process.exitCode = r.ok ? 0 : 1;
}
