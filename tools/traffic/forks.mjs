// Start on Murree Road beside the Chandni Chowk ramps. Count both directions,
// including the mirrors. Run with a Vite server and pq pic.
import assert from 'node:assert/strict';
import { open, visit, args } from '../browser.mjs';

const { browser, page, errors } = await open({ w: 1876, h: 981 });
try {
  await visit(page, 'shot=1&clean=1&q=medium&level=normal&time=golden&dir=north&s=4400');
  const result = await page.evaluate(seed => {
    const G = window.__game, { ride, traffic, rig, ctx, THREE } = G;
    traffic.reset();
    traffic.drivers.seed = seed;
    ride.v = 12.5;
    traffic.step(0, ride);
    const result = { active: traffic.cars.length, places: traffic.fleet.max, missing: 0 };
    const render = rig.render, up = new THREE.Vector3(0, 1, 0);
    for (const side of ['front', 'back']) {
      if (side === 'back') rig.render = function () {
        const pose = render.call(this);
        ctx.camera.rotateOnWorldAxis(up, Math.PI);
        ctx.camera.updateMatrixWorld(true);
        return pose;
      };
      ctx.sunRig.force = 2;
      for (let k = 0; k < 11; k++) G.frame(0.016, false);
      result[side] = window.__stats.triangles;
    }
    rig.render = render;
    result.missing = traffic.bodies.filter(c => c.slot == null).length;
    return result;
  }, +(args.seed ?? 77));
  console.log(result);
  assert.deepEqual(errors, []);
  assert(result.active > 0 && result.missing === 0);
  for (const side of ['front', 'back']) assert(result[side] > 0 && result[side] <= 1150000, side);
} finally {
  await browser.close();
}
