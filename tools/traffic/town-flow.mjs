// Masair. Count the traffic of one town or Islamabad street from its verge, the way tools/traffic/flow.mjs counts Murree Road:
// each vehicle once at a fixed line, and the mean of all vehicles in the 100 m round it, standing ones too.
// node tools/traffic/town-flow.mjs --list [--isb]                 the counted roads that the game has, and the places for a line
// node tools/traffic/town-flow.mjs --road=saidpur --mode=normal [--isb] [--first=1] [--runs=1] [--seconds=600] [--sites=2]
import { readFileSync } from 'node:fs';
import { route, town } from '../drawn.mjs';
import { Drivers, KINDS, lanesOf } from '../../src/ride/drivers.js';
import { Locals } from '../../src/town/traffic.js';

const arg = Object.fromEntries(process.argv.slice(2).map(a => { const [k, v] = a.replace(/^--/, '').split('='); return [k, v ?? true]; }));
const ROADS = { saidpur: /^saidpur road/i, stadium: /stadium/i, rawal: /rawal road/i, jinnah: /^jinnah avenue/i, seventh: /(7th|seventh) avenue/i, faisal: /^faisal avenue/i, iqbal: /khayaban-e-iqbal/i, ninth: /(9th|ninth|agha shahi) avenue/i, service: /service road east/i, highway: /islamabad (expressway|highway)/i, ijp: /\bijp|i\.j\.p|principal road/i,
  circular: /^circular road/i, market: /^commercial market road/i, asghar: /^asghar mall road/i, sixth: /^sixth road/i, fifth: /^fifth road/i, fourth: /^fourth b road/i, iqbalroad: /^iqbal road/i, liaqat: /^liaqat road/i };
const groups = {
  bikes: ['cd70', 'cg125', 'delivery', 'bikeLoad', 'family', 'scooter'], rickshaws: ['auto', 'qingqi', 'qingqiFull'],
  cars: ['mehran', 'alto', 'corolla', 'oldcorolla', 'city', 'cultus', 'civic', 'wagonr', 'swift', 'haval'],
  vans: ['bolan', 'every', 'ravi', 'hiace', 'raviLoad', 'hiaceDoor', 'shehzore'], heavy: ['coach', 'bedford', 'tanker', 'isbFeeder'], other: ['donkey', 'handcart'],
};
const group = Object.fromEntries(Object.entries(groups).flatMap(([name, kinds]) => kinds.map(k => [k, name])));
const sizes = Object.fromEntries(Object.entries(KINDS).map(([id, k]) => [id, k.size]));
const read = name => JSON.parse(readFileSync(new URL('../../public/map/' + name + '.json', import.meta.url)));
const pack = !!arg.isb, open = S => S.path && !S.shut && S.lanes !== 0 && !!S.pack === pack;
const start = seed => { const D = new Drivers(lanesOf(route), { sizes, seed }), T = D.locals = new Locals(D, town, sizes, seed); T.read(); return [D, T]; };

/** the places on a street that lie farthest from every crossing, the best first; a one-way street has one direction only */
function places(T, name) {
  const all = [];
  for (const S of town.streets) if (open(S) && ROADS[name].test(S.name ?? '')) {
    const L = S.path.length, stops = (T.stops.get(S) ?? []).filter(o => o.N.ends.length > 1 || o.N.join).map(o => o.s);
    for (let s = Math.min(20, L / 2); s <= Math.max(L - 20, L / 2); s += 5) all.push({ S, s, free: Math.min(L - s, s, ...stops.map(o => Math.abs(o - s))) });
  }
  all.sort((a, b) => b.free - a.free || a.S.id - b.S.id || a.s - b.s);
  const out = [], heading = o => { const p = o.S.path.at(o.s, {}); return p.a; };
  // two-way streets: places at least 150 m apart; one-way streets: the same for each direction
  for (const o of all) { const p = o.S.path.at(o.s, {}); if (out.every(q => { const e = q.S.path.at(q.s, {}); return Math.hypot(p.x - e.x, p.z - e.z) > 150 || o.S.oneway && q.S.oneway && Math.cos(heading(o) - heading(q)) < -.5 && !out.some(r => r !== q && Math.hypot(p.x - r.S.path.at(r.s, {}).x, p.z - r.S.path.at(r.s, {}).z) < 150 && Math.cos(heading(o) - heading(r)) > -.5); })) out.push(o); if (out.length > 9) break; }
  return out;
}
const compass = a => ['east', 'south-east', 'south', 'south-west', 'west', 'north-west', 'north', 'north-east'][(Math.round(a / (Math.PI / 4)) % 8 + 8) % 8];

async function count(name, { S, s, free }, mode, seed, seconds) {
  const [D, T] = start(seed), hz = 40, warm = 60, p = S.path.at(s, {}), off = p.w / 2 + 2.5, half = Math.min(50, s, S.path.length - s);
  D.use(Object.keys(KINDS), mode === 'night'); D.level = mode === 'night' ? 'normal' : mode;
  await T.walkers.read(async n => read(n), [...town.cells.keys()]);
  const at = { x: p.x - p.rx * off, z: p.z - p.rz * off }, was = new Map(), dirs = [1, -1].map(d => ({ d, passed: new Set(), mix: Object.fromEntries(Object.keys(groups).map(k => [k, 0])), samples: 0, speed: 0, line: 0, still: 0 }));
  let near = 0;
  for (let tick = -warm * hz; tick < seconds * hz; tick++) {
    D.locate(at.x, at.z, 0, p.a, tick === -warm * hz, p.y); D.step(1 / hz); T.step(1 / hz, { heading: p.a });
    if (tick < 0) continue;
    near += T.cars.length;
    for (const c of T.cars) {
      const dx = c.x - p.x, dz = c.z - p.z; if (Math.abs(dx) + Math.abs(dz) > 95 || Math.abs((c.y ?? p.y) - p.y) > 3) { was.delete(c.id); continue; }
      const q = S.path.nearest(c.x, c.z), e = S.path.at(q.s, {}); if (q.d > e.w / 2 + .4) { was.delete(c.id); continue; }
      const t = c.ch * Math.cos(e.a) + c.sh * Math.sin(e.a); if (Math.abs(t) < .5) { was.delete(c.id); continue; } // it crosses the street
      const o = dirs[t > 0 ? 0 : 1], old = was.get(c.id); was.set(c.id, q.s);
      if (old !== undefined && (old < s) !== (q.s < s) && (q.s - old) * o.d > 0 && !o.passed.has(c.id)) { o.passed.add(c.id); o.mix[group[c.kind.id] ?? 'other']++; o.line += c.v; }
      if (Math.abs(q.s - s) < half) { o.samples++; o.speed += c.v; if (c.v < .3) o.still++; }
    }
  }
  const round = (v, n = 1) => v == null || !Number.isFinite(v) ? null : +v.toFixed(n);
  for (const o of dirs) if (!S.oneway || o.d === 1) {
    const n = o.passed.size;
    console.log(JSON.stringify({ road: name, street: S.id, line: Math.round(s), x: Math.round(p.x), z: Math.round(p.z), to: compass(p.a + (o.d < 0 ? Math.PI : 0)), width: round(p.w), oneway: !!S.oneway, free: Math.round(free), strip: Math.round(half * 2), own: T.own, mode, seed, seconds, n, flow: Math.round(n * 3600 / seconds), density: round(o.samples / (hz * seconds) / (half * 2) * 1000), kmh: round(o.samples ? o.speed * 3.6 / o.samples : null), lineKmh: round(n ? o.line * 3.6 / n : null), still: round(o.samples ? o.still / o.samples : null, 2), around: round(near / (hz * seconds)), mix: o.mix }));
  }
}

if (arg.list) {
  const [, T] = start(1);
  for (const [name, test] of Object.entries(ROADS)) {
    const L = town.streets.filter(S => open(S) && test.test(S.name ?? '')); if (!L.length) { console.log(`${name}: not in the game${pack ? ' (Islamabad)' : ' (town)'}`); continue; }
    console.log(`${name}: ${[...new Set(L.map(S => S.name))].join(', ')}: ${L.length} pieces, ${Math.round(L.reduce((a, S) => a + S.path.length, 0))} m, one-way ${L.filter(S => S.oneway).length}, lanes ${[...new Set(L.map(S => S.lanes))]}`);
    for (const o of places(T, name).slice(0, 5)) { const p = o.S.path.at(o.s, {}); console.log(`   street ${o.S.id} at ${Math.round(o.s)} of ${Math.round(o.S.path.length)} m, ${Math.round(p.x)}, ${Math.round(p.z)}, ${o.S.oneway ? 'to ' + compass(p.a) : 'both ways'}, ${p.w.toFixed(1)} m wide, ${Math.round(o.free)} m from a crossing`); }
  }
} else {
  const [, T] = start(1), first = +(arg.first ?? 1);
  for (const name of String(arg.road).split(',')) for (const o of places(T, name).slice(0, +(arg.sites ?? 2))) for (const mode of String(arg.mode ?? 'normal').split(',')) for (let seed = first; seed < first + +(arg.runs ?? 1); seed++) await count(name, o, mode, seed, +(arg.seconds ?? 600));
}
