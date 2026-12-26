// A 200 ms pause at 60 km/h, using the same bike and fixed steps as a live ride.
import assert from 'node:assert/strict';
import { rider, route } from './drawn.mjs';
import { RideRig, TICK } from '../src/ride/camera.js';
const r = rider(route.toLoop('north',12500),-1.7), v = 60 / 3.6;
r.v = v;
const rig = new RideRig({ ride:r });
const step = dt => {
  const s = r.s;
  let count = 0;
  rig.step(dt, { steer:0, throttle:.3, brake:0 }, () => { r.v = v; count++; });
  assert(count <= 8 && rig.alpha >= 0 && rig.alpha <= 1);
  return { count, metres:r.s-s };
};
for (let i=0;i<12;i++) step(1/60);
const stall = step(.2);
let total = stall.count, max = 0;
for (let i=0;i<90;i++) {
  const { count, metres } = step(1/60);
  total += count; max = Math.max(max,metres);
  assert(count <= 3);
}
console.log('200 ms stall',stall,'max metres after',max,'steps',total);
assert(stall.metres < 1.15 && max < .43);
assert.equal(total,204);
for (const fps of [15,30,60,144]) {
  let n = 0;
  for (let i=0;i<fps;i++) n += step(1/fps).count;
  assert.equal(n,120);
}
step(.2); assert(rig.debt > 0); rig.pause(); assert.equal(rig.debt,0);
step(.2); rig.sync(); assert.equal(rig.debt,0);
step(.2); r.crash.falling = true; r.crash.tick = () => {};
step(TICK); assert.equal(rig.debt,0);
step(.2); r.crash.falling = false; step(TICK); assert.equal(rig.debt,0);

// The first long picture meets an expensive traffic decision. A second
// slow picture still gets all eight steps, as does a manual test.
const clock = globalThis.performance;
let time = 0;
globalThis.performance = { now: () => time };
document.timeline = { currentTime: 0 };
try {
  const busy = () => {
    let n = 0;
    document.timeline.currentTime += 1000 / 15;
    rig.step(1/15, {}, () => { n++; time += 9; });
    return n;
  };
  rig.pause();
  step(1/60);
  assert.equal(busy(),2);
  assert(Math.abs(rig.debt - 6*TICK) < 1e-8);
  assert.equal(busy(),8);
  rig.pause();
  assert.equal(busy(),8);
} finally {
  delete document.timeline;
  globalThis.performance = clock;
}
