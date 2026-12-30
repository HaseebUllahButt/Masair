// Run with node tools/walk_zone.mjs. --plant must fail on a short crossing.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { buildRoute } from '../src/core/route.js';
import { Town } from '../src/town/net.js';
import { Drivers, KINDS, lanesOf } from '../src/ride/drivers.js';
import { Locals } from '../src/town/traffic.js';

const map = process.argv.find(a => a.startsWith('--map='))?.slice(6);
const read = name => JSON.parse(readFileSync(map ? map + '/' + name + '.json' : new URL('../public/map/' + name + '.json', import.meta.url)));
const route = buildRoute(read('route')), index = read('expansion/raja/index');
const town = new Town(index, route, async cell => read('expansion/raja/' + cell));
await town.need(index.cells);
const sizes = Object.fromEntries(Object.entries(KINDS).map(([id, k]) => [id, k.size]));
const D = new Drivers(lanesOf(route), { sizes }), T = D.locals = new Locals(D, town, sizes);
D.use(Object.keys(KINDS), false);
T.read();

// Check the mapped street names too: vehicles drive there, but nobody has counted people on foot, so there are none (src/town/counts.js).
for (const name of ['Ganj Mandi Road', 'Dalgiran Bazar', 'Namak Mandi Bazar', 'Naswari Bazaar',
                    'Narankari Bazaar', 'Bohar Bazaar', 'Liaqat Road']) {
  assert(T.spots.some(o => o.S.name === name && o.cars > 0) && !T.spots.some(o => o.S.name === name && o.folk > 0), name);
}

// Independent winding count on map centimetres. Check the entire projected
// box, even when its corners straddle the tip of the walking zone.
const poly = index.walkZone.outline;
const cross = (a, b, x, z) => (b[0] - a[0]) * (z - a[1]) - (b[1] - a[1]) * (x - a[0]);
function inside(x, z) {
  x *= 100; z *= 100;
  let winding = 0, a = poly.at(-1);
  for (const b of poly) {
    if (a[1] <= z && b[1] > z && cross(a, b, x, z) > 0) winding++;
    if (b[1] <= z && a[1] > z && cross(a, b, x, z) < 0) winding--;
    a = b;
  }
  return winding !== 0;
}
const mat = { elements: new Float64Array(16) };
let bodies = 0, walkers = 0, turns = 0;
function check(c) {
  const e = mat.elements;
  assert(e.every(Number.isFinite));
  const x = e[12], z = e[14];
  assert(!inside(x, z), c.kind.id + ' inside Raja Bazaar');
  // A separating axis between the body and every boundary segment.
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i], b = poly[(i + 1) % poly.length];
    const dx = (b[0] - a[0]) / 200, dz = (b[1] - a[1]) / 200;
    const h = c.size[1] / 2, u = x + e[4] * h - a[0] / 100 - dx, v = z + e[6] * h - a[1] / 100 - dz;
    const apart = (nx, nz) => Math.abs(nx * u + nz * v) > Math.abs(nx * dx + nz * dz) +
      c.hw * Math.abs(nx * e[0] + nz * e[2]) + h * Math.abs(nx * e[4] + nz * e[6]) + c.hl * Math.abs(nx * e[8] + nz * e[10]);
    assert(apart(-dz, dx) || apart(-e[2], e[0]) || apart(-e[6], e[4]) || apart(-e[10], e[8]),
      c.kind.id + ' touches the outline at ' + [x, z]);
  }
  bodies++;
}

const bike = D.kinds.find(k => k.id === 'cd70');
D.locate(0, 0, 0, 0, true, null);
for (const S of town.streets) {
  if (S.lanes === 0) assert(!T.fits(bike, S, S.path.length / 2));
  if (S.name === 'Hamilton Road') assert(T.fits(bike, S, S.path.length / 2));
  for (let s = 0; s < S.path.length; s++) {
    const p = S.path.at(s, {});
    if (inside(p.x, p.z)) assert(!T.fits(bike, S, s), S.name);
  }
}
for (const name of ['Bohar Bazaar', 'Old Sabzi Mandi Road']) {
  const S = town.streets.find(s => s.name === name && s.edges.length >= 2);
  const short = S.edges.findIndex((e, i) => S.at[i + 1] - S.at[i] < 10 && inside(...index.nodes[e[1]].slice(1, 3).map(x => x / 100)));
  assert(short >= 0, name);
  const at = (S.at[short] + S.at[short + 1]) / 2;
  assert(!T.fits(bike, S, at), name);
  const g = T.walkZone.ends.get(S).find(a => a.N.back === 1);
  const c = T.add(S, g.s - 25, 1, bike);
  assert(c, name + ' must have approaching traffic');
  assert(c.zones.some(o => o.bend === Math.PI), name + ' must turn');
  const start = S.path.at(g.s - 25, {});
  let back = false;
  T.fresh = false;
  T.tick = 30; // a clear approach with a single test driver
  for (let tick = 0; tick < 800 && !back; tick++) {
    T.step(1 / 40);
    T.set(c, c.u, c.side);
    T.pose(c, 1, mat);
    if (c.ch * start.dx + c.sh * start.dz < -.8 && c.u > 32) back = true;
    check(c);
  }
  assert(back, name);
  turns++;
  const p = S.path.at(at, {});
  mat.elements[12] = p.x; mat.elements[14] = p.z;
  if (process.argv.includes('--plant')) check(c);
  assert.throws(() => check(c), /inside Raja Bazaar/);
  // Plant a second fault with the centre outside and just the nose inside.
  const edge = poly.findIndex((a, i) => a[1] < p.z * 100 && poly[(i + 1) % poly.length][1] >= p.z * 100);
  const a = poly[edge], b = poly[(edge + 1) % poly.length];
  mat.elements[12] = (a[0] + (b[0] - a[0]) * (p.z * 100 - a[1]) / (b[1] - a[1])) / 100 - .1;
  assert.throws(() => check(c), /touches the outline/);
  T.reset();
}

for (const [i, level] of ['quiet', 'normal', 'rush'].entries()) {
  T.reset(); D.level = level;
  const [x, z] = [[-867, -1824], [-881, -1605], [-893, -1444]][i];
  D.locate(x, z, 0, 0, true, null);
  const before = bodies;
  for (let tick = 0; tick < 400; tick++) {
    T.step(1 / 40, { heading: 0 });
    for (const c of T.cars) {
      T.pose(c, .5, mat);
      check(c);
      T.set(c, c.u, c.side);
    }
    if (!tick) walkers += T.walkers.list.filter(w => inside(w.x, w.z)).length;
  }
  assert(bodies > before, level + ' needs traffic');
}
// Ride the same stretch of paving in both directions at 2 m/s. Check the whole vehicle at every step.
const walk = town.streets.filter(S => !S.lanes && S.name === 'Raja Bazar').sort((a, b) => b.path.length - a.path.length)[0];
assert(walk?.path.length > 25);
const crowds = [];
for (const night of [false, true]) for (const dir of [1, -1]) {
  T.reset();
  D.level = 'normal';
  D.use(Object.keys(KINDS), night);
  let fewest = Infinity, near = 0;
  for (let i = 0; i < 400; i++) {
    const p = walk.path.at(walk.path.length / 2 + dir * (i / 20 - 10), {});
    const heading = p.a + (dir < 0 ? Math.PI : 0);
    D.locate(p.x, p.z, 2, heading, i === 0, null);
    T.step(1 / 40, { heading });
    for (const c of T.cars) { T.pose(c, .5, mat); check(c); T.set(c, c.u, c.side); }
    if (i % 40 === 0) {
      const onWalk = T.walkers.list.filter(w => inside(w.x, w.z));
      fewest = Math.min(fewest, onWalk.length);
      near += onWalk.filter(w => Math.hypot(w.x - p.x, w.z - p.z) <= 25).length;
    }
  }
  assert(fewest >= 25, 'Too few people on the walking street');
  crowds.push({ night, dir, fewest, within25: near / 10 });
}
assert(walkers > 0);
console.log({ bodies, walkers, crowds, turns, plantedFaultsCaught: 4 });
