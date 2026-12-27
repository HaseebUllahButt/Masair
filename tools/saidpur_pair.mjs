// Two drivers leave a queue together on the straight part of Saidpur Road.
// Compare with each driver's speed on the same empty road after five seconds.
import assert from 'node:assert/strict';
import { route, town } from './drawn.mjs';
import { Drivers, KINDS, lanesOf } from '../src/ride/drivers.js';
import { Locals } from '../src/town/traffic.js';

const sizes = Object.fromEntries(Object.entries(KINDS).map(([id, k]) => [id, k.size]));
const D = new Drivers(lanesOf(route), { sizes }), T = new Locals(D, town, sizes);
D.locate(0, 0, 0, 0, true);
T.read();
const street = town.streets[2];
assert.equal(street.name, 'Saidpur Road');
assert(street.oneway);

function place(ids) {
  T.n = T.t = 0;
  T.cars.length = 0;
  // At 950 m the road is 6.5 m wide. Put the bike 45 cm ahead, with 1.5 cm between the sides.
  // Place each separately. A newly added vehicle normally needs a much larger gap.
  const cars = ids.map(id => {
    const bike = id === 'cd70';
    const kind = D.kinds.find(k => k.id === id);
    const like = bike ? .625 - 1.06 / 4.064 : .625; // lane() on this one-way road
    const c = T.add(street, 950 + (bike ? .45 : 0), 1, kind, like, bike ? 8 : 7);
    assert(c);
    T.cars.pop();
    c.v = 1.3;
    c.near = true;
    return c;
  });
  T.cars.push(...cars);
  return cars;
}

function run(ids, step) {
  const cars = place(ids);
  for (let i = 0; i < 200; ++i) {
    T.n++;
    T.t += 1 / 40;
    const bodies = cars.map(c => ({ c, x: c.x, z: c.z, ch: c.ch, sh: c.sh, hw: c.hw, hl: c.hl, v: c.v, soft: 0 }));
    for (const c of cars) T.drive(c, 1 / 40, bodies, bodies.length);
    if (step) step(...cars);
  }
  return cars.map(c => c.v);
}

const normal = Object.fromEntries(['auto', 'cd70'].map(id => [id, run([id])[0]]));
for (const ids of [['auto', 'cd70'], ['cd70', 'auto']]) {
  let least = Infinity;
  const speeds = run(ids, (a, b) => {
    const dx = b.x - a.x, dz = b.z - a.z;
    if (Math.abs(dx * a.ch + dz * a.sh) < a.hl + b.hl)
      least = Math.min(least, Math.abs(dz * a.ch - dx * a.sh) - a.hw - b.hw - b.hl * Math.abs(a.ch * b.sh - a.sh * b.ch));
  });
  console.log(ids, 'free m/s', normal, 'pair m/s', speeds, 'side gap m', least);
  for (const [i, id] of ids.entries()) assert(speeds[i] >= .95 * normal[id] && speeds[i] > 5, id + ' still slow after 5 s');
  assert(least > 0 && least < .06);
}

// The rickshaw must still yield when the bike's path actually cuts into its own.
const [auto, bike] = place(['auto', 'cd70']);
assert.equal(T.pinched(auto), null);
for (let i = 4; i < bike.line.x.length; ++i) {
  bike.line.x[i] -= .25 * bike.sh;
  bike.line.z[i] += .25 * bike.ch;
}
assert.equal(T.pinched(auto), bike.v);
