// Run with node tools/traffic/check.mjs. Test the data before asking the ride to place vehicles.
import assert from 'node:assert/strict';
import { Raycaster, Vector3 } from 'three';
import { KINDS, WAIT, mixFor, paintFor, CLOTH, dayDensity } from '../../src/ride/mix.js';
import { MODELS } from '../../src/models/index.js';
import { cars } from '../../src/models/cars.js';
import { Shape } from '../../src/ride/solids.js';

const groups = {
  bikes: ['cd70', 'cg125', 'delivery', 'family', 'bikeLoad', 'scooter'],
  rickshaws: ['auto', 'qingqi', 'qingqiFull'],
  hatches: ['alto', 'mehran', 'cultus', 'wagonr', 'swift'],
  saloons: ['corolla', 'oldcorolla', 'city', 'civic'],
  crossovers: ['haval'],
  vans: ['bolan', 'every', 'hiace', 'hiaceDoor'],
  goods: ['ravi', 'bedford', 'raviLoad', 'tanker', 'shehzore', 'donkey', 'handcart'],
  buses: ['coach', 'isbFeeder'],
};
assert.deepEqual(Object.values(groups).flat().sort(), Object.keys(KINDS).sort());
assert.equal(mixFor(false, false), KINDS);
for (const { kinds, share, x, z } of WAIT) {
  assert(Number.isFinite(x + z) && share > 0 && share <= 1);
  for (const id of kinds) assert(KINDS[id].stop || KINDS[id].bus, id);
}
const totals = {};
for (const lake of [false, true]) for (const night of [false, true]) {
  const mix = mixFor(lake, night);
  const name = lake ? (night ? 'lakeNight' : 'lakeGolden') : night ? 'night' : 'golden';
  const row = totals[name] = {};
  assert.deepEqual(Object.keys(mix), Object.keys(KINDS));
  for (const [group, ids] of Object.entries(groups)) row[group] = ids.reduce((sum, id) => sum + mix[id].share, 0);
  assert.equal(Object.values(row).reduce((a, b) => a + b), 100);
  assert.equal(mix.qingqi.share, 0);
  if (lake) assert.equal(mix.auto.share, 0);
  if (!night) assert.equal(mix.bedford.share, 0);
  row.density = dayDensity[name];
  row.older = 0;
  for (const [id, k] of Object.entries(mix)) {
    const { width, height, length } = MODELS[id].meta;
    assert.deepEqual(k.size, [width, height, length], id);
    assert(k.share >= 0 && k.v > 0 && k.age >= 0 && k.age <= 1 && k.like >= 0 && k.like <= 1, id);
    if (k.bike) assert(CLOTH[id], id);
    row.older += k.age * k.share;
    for (const sample of [0, 0.5, 0.99999]) {
      const c = paintFor(id, () => sample, k.age);
      assert(Number.isInteger(c) && c > 0 && c <= 0xffffff, id);
    }
  }
  row.older = +row.older.toFixed(1);
}
console.table(totals);

// Check the same collision shapes that the fleet worker builds. Leave a
// small margin for the 7 cm cells in the distance grid.
for (const [id, model] of Object.entries(cars)) {
  const group = model.build();
  // Inward normals push the shadow lookup inside the door. Test the
  // first surface a ray reaches, including the trim over the paint.
  for (const g of [group, model.mid()]) {
    g.updateMatrixWorld();
    const body = g.getObjectByName('body');
    for (const s of [-1, 1]) {
      const ray = new Raycaster(new Vector3(), new Vector3(-s, 0, 0));
      for (const z of [-0.4, 0, 0.4]) for (const y of [0.45, 0.565, 0.63]) {
        ray.ray.origin.set(s * 2, y, z);
        const [hit] = ray.intersectObject(body);
        assert(hit && hit.face.normal.x * s > 0.8, `${id} inward door at ${s},${y},${z}`);
      }
    }
  }
  const shape = new Shape(group, { floor: true });
  const { min, max } = shape.box;
  assert(shape.at(0, 0.515, 0) < 0, id + ' missing body');
  for (const x of [min.x - 0.13, max.x + 0.13]) assert(shape.at(x, 0.6, 0) > 0.08, id + ' side clearance');
  for (const z of [min.z - 0.13, max.z + 0.13]) assert(shape.at(0, 0.6, z) > 0.08, id + ' end clearance');
  const body = group.getObjectByName('body');
  body.geometry.computeBoundingBox();
  assert(body.geometry.boundingBox.min.y + body.position.y > 0.14, id + ' ground clearance');
  if (id === 'mehran') {
    const axles = group.children.filter(m => m.name.startsWith('wheel_')).map(m => m.position.z);
    assert.deepEqual(KINDS.mehran.size, [1.405, 1.41, 3.3]);
    assert(Math.abs(max.z - min.z - 3.3) < 0.005, 'Mehran bumper length');
    assert(Math.abs(Math.max(...axles) - Math.min(...axles) - 2.175) < 0.001, 'Mehran wheelbase');
  }
}
