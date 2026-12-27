// Two drivers leave a queue together on the straight part of Saidpur Road.
// Compare with each driver's speed on the same empty road after five seconds.
import assert from 'node:assert/strict';
import { placePair } from './ride_scenes.mjs';
import { route, town } from './drawn.mjs';
import { Drivers, KINDS, lanesOf } from '../src/ride/drivers.js';
import { Locals } from '../src/town/traffic.js';

const sizes = Object.fromEntries(Object.entries(KINDS).map(([id, k]) => [id, k.size]));
const D = new Drivers(lanesOf(route), { sizes }), T = new Locals(D, town, sizes);
D.locate(0, 0, 0, 0, true);
T.read();
const place = ids => placePair(T, ids);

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
