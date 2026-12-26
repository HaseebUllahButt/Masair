import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as T from 'three';
import { MODELS } from '../index.js';
import { buildMetro } from '../metro.js';
const read = (name) => readFileSync(new URL('../../../public/map/' + name, import.meta.url));
const terrain = JSON.parse(read('terrain.json'));
const data = read('terrain.bin');
function ground(x, z) {
  const u = (x - terrain.x0) / terrain.step,
    v = (z - terrain.z0) / terrain.step;
  const i = Math.floor(u),
    j = Math.floor(v);
  const get = (dx, dz) => data.readFloatLE(4 * ((j + dz) * terrain.nx + i + dx));
  return T.MathUtils.lerp(
    T.MathUtils.lerp(get(0, 0), get(1, 0), u - i),
    T.MathUtils.lerp(get(0, 1), get(1, 1), u - i),
    v - j,
  );
}
function check(g, id) {
  let draws = 0;
  g.traverse((m) => {
    if (!m.isMesh) return;
    for (const a of Object.values(m.geometry.attributes))
      assert(a.array.every(Number.isFinite), id + ' has invalid vertices');
    draws++;
  });
  assert(draws > 0 && draws <= 8, id + ' has ' + draws + ' draws');
}
for (const [id, m] of Object.entries(MODELS)) {
  const group = m.build();
  check(group, id);
  const bounds = new T.Box3().setFromObject(group),
    center = bounds.getCenter(new T.Vector3());
  assert(Math.hypot(center.x, center.z, bounds.min.y) < 0.001, id + ' origin');
  if (!m.lod) continue;
  if (m.parked) { // No moving wheels or lights. Check each fixed shape.
    for(const [g,limit] of [[group,4000],[m.mid(),900],[m.lod(),150]]) {
      check(g,id);
      assert(g.children.every(o=>['body','glass'].includes(o.name)),id);
      assert(g.children.reduce((n,o)=>n+o.geometry.index.count,0)<=limit*3,id);
    }
    continue;
  }
  const wheels = group.children.filter((o) => o.name.startsWith('wheel_'));
  assert(wheels.length >= 2, id + ' wheels');
  for (const w of wheels) assert(Math.abs(new T.Box3().setFromObject(w).min.y) < 0.008, id + ' tyre floating');
  for (const name of ['headlights', 'taillights'])
    assert(
      group.children.some((o) => o.material.name === name),
      id + ' ' + name,
    );
  const low = m.lod();
  check(low, id + ' low');
  assert.equal(low.children.length, 1);
  if (id === 'metrobus') continue;
  const mid = m.mid();
  check(mid, id + ' middle');
  for (const [g, limit, materials] of [
    [group, 6000, 3],
    [mid, 900, 1],
    [low, 150, 1],
  ]) {
    const count = g.children.reduce((sum, o) => sum + o.geometry.index.count / 3, 0);
    assert(count <= limit, id + ' over triangle limit ' + limit);
    assert(new Set(g.children.map((o) => o.material)).size <= materials, id + ' over material limit');
    const paint = new T.Color();
    assert(
      g.children.some((o) => {
        const attr = o.geometry.attributes.color;
        for (let i = 0; i < attr.count; i++)
          if (paint.fromBufferAttribute(attr, i).getHex() === m.meta.paint) return true;
        return false;
      }),
      id + ' lacks the fleet paint colour',
    );
  }
  const fleet = m.fleet();
  for (const key of ['headlights', 'taillights', 'indicator_left', 'indicator_right'])
    assert(fleet.getObjectByName(key), id + ' ' + key);
}
const json = JSON.parse(read('metro.json')),
  metro = buildMetro(json, { terrain: { height: ground } });
let gaps = 0;
for (const section of metro.children) {
  check(section, section.name || 'station');
  const mesh = section.children.find((m) => m.name === 'concrete');
  const p = mesh.geometry.attributes.position;
  const world = new T.Vector3();
  section.updateMatrixWorld();
  let min = Infinity;
  for (let i = 0; i < p.count; i++) {
    world.fromBufferAttribute(p, i).applyMatrix4(mesh.matrixWorld);
    min = Math.min(min, world.y - ground(world.x, world.z));
  }
  if (min > 0) {
    console.log(section.name, min, p.count);
    gaps++;
  }
}
assert.equal(gaps, 0, 'floating Metro sections');
console.log(Object.keys(MODELS).length, 'models,', metro.children.length, 'Metro sections checked');
