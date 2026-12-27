// Exercise the real lane, steering and passing code with a repeatable queue.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { buildRoute } from '../../src/core/route.js';
import { Town } from '../../src/town/net.js';
import { Drivers, KINDS, lanesOf } from '../../src/ride/drivers.js';
import { Locals } from '../../src/town/traffic.js';
import { passCart } from '../../src/town/cart.js';

const read = file => JSON.parse(readFileSync(new URL('../../public/map/' + file + '.json', import.meta.url)));
const route = buildRoute(read('route'));
const town = new Town(read('town/index'), route, async n => read('town/' + n));
await town.need(town.index.cells);
const sizes = Object.fromEntries(Object.entries(KINDS).map(([id, k]) => [id, k.size]));
const D = new Drivers(lanesOf(route), { sizes }), T = D.locals = new Locals(D, town, sizes);
D.use(Object.keys(KINDS), false);
const kind = id => D.kinds.find(k => k.id === id);
T.read();
const S = town.streets[11];
assert.equal(S.name, 'Commercial Market Road');
const rider = S.path.at(260, {});
D.locate(rider.x + rider.rx * 20, rider.z + rider.rz * 20, 0, 0, true, null);

const loads = ['handcart', 'donkey', 'bikeLoad'];

for (const id of loads) {
  T.walkers.tick = 1000;
  T.walkers.fresh = false;
  const k = kind(id);
  T.any = true;
  for (const road of town.streets) if (road.path && road.edges.some(e => e[6] < 5)) assert(!T.fits(k, road, 10), road.name);
  T.any = false;
  const load = T.add(S, 250, 1, k, .1);
  assert(load, id);
  for (const name of loads) assert.equal(T.add(S, 390, 1, kind(name)), null, 'two loads in 150 m');
  const row = ['auto', 'auto', 'mehran'].map((name, i) => {
    const car = T.add(S, 242 - 8 * i, 1, kind(name), .05);
    assert(car, name);
    car.v = 1;
    return car;
  });
  T.tick = 100;
  T.fresh = false;
  // The first two vehicles may pass. Neither can make the cart stop.
  const third = T.cars.pop();
  load.run = 100;
  load.v = 1;
  for (let i = 0; i < 8; i++) T.step(1 / 40);
  assert(!load.rest);
  T.cars.push(third);
  let kerb = 9, pass = 0, minGap = Infinity, seconds = 0;
  for (let i = 0; i < 40 * 50; i++) {
    T.step(1 / 40);
    const h = T.here(load);
    if (load.rest && load.v < .2) kerb = Math.min(kerb, h.w / 2 + h.abs - load.hw);
    for (const c of row) {
      const dx = c.x - load.x, dz = c.z - load.z;
      if (Math.abs(dx * load.ch + dz * load.sh) <= c.hl + load.hl)
        minGap = Math.min(minGap, dz * load.ch - dx * load.sh - load.hw - c.hw);
    }
    const s = T.here(third).s;
    if (s > h.s + load.hl + third.hl) pass = 1;
    if (s > 310) { seconds = (i + 1) / 40; break; }
  }
  console.log(id, { kerb, minGap, pass, seconds, kmh: (84 / seconds * 3.6).toFixed(1) });
  assert(kerb < .33, 'pull in when three wait');
  assert(pass && minGap > 0 && seconds > 0, 'row passes without touching');
  assert(84 * 3.6 / seconds >= 12, 'last driver covers 84 m at 12 km/h or more');
  T.reset();
}

// A loaded bike catches the slower handcart. The gap must survive motion.
T.walkers.tick = T.tick = 100;
T.walkers.fresh = T.fresh = false;
const front = T.add(S, 360, 1, kind('handcart'));
const back = T.add(S, 198, 1, kind('bikeLoad'));
assert(front && back);
let closest = Infinity;
for (let tick = 0; tick < 400; tick++) {
  T.step(1 / 40);
  closest = Math.min(closest, T.here(front).s - T.here(back).s);
}
assert(closest >= 150 && closest < 160, 'spacing while moving: ' + closest);
console.log('closest loads', closest.toFixed(1), 'm');

// Oncoming traffic in the other half leaves too little width for a van.
const opposite = { ch: -1, sh: 0, x: 15, z: 1.6, hw: 1, hl: 2, v: 8 };
const load = { ch: 1, sh: 0, x: 8, z: -2.3, hw: .735, hl: 1.92, v: 1 };
const van = { kind: kind('hiace'), ch: 1, sh: 0, x: 0, z: -1.8, hw: .94, hl: 2.69, v0: 8, side: 0, zones: [], u: 0 };
const S2 = { oneway: false };
const lanes = { here: c => ({ S: S2, abs: c.z, w: 6.5 }), queue: () => false };
passCart(lanes, van, load, [opposite, load], 2);
assert(!van.pass, 'no pass into oncoming traffic');
