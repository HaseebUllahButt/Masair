// Holy Family Road. Check the whole crossing, both lanes, the turn and the open connection.
import assert from 'node:assert/strict';
import { Vector3 } from 'three';
import { Town } from '../src/town/net.js';
import { around, rider, route, town, world } from './drawn.mjs';

const S = town.streets.find(s => s.edges[0][15] === 23872300);
assert.equal(S.a.id, 73);
assert.equal(S.b.kind, 'plain');
const next = S.b.ends.find(({ S: road }) => road !== S && road.edges[0][15] === 23872300);
assert.ok(next && !next.S.shut && next.s === 0, 'Holy Family Road must continue north');
assert.equal(S.lanes, 2);
assert.equal(S.oneway, false);
// Path keeps only whole metre samples before the end. Check the map itself.
const points = [];
for (const key of S.cells) for (const [e, start, row] of town.cells.get(key).edges) {
  if (town.by[e] === S) row.forEach((p, i) => { points[start + i] = p; });
}
const length = points.slice(1).reduce((sum, [x,z], i) =>
  sum + Math.hypot(x - points[i][0], z - points[i][1]) / 100, 0);
assert.ok(Math.abs(length - 200) < .02);
const first = S.edges[0][0], index = town.index;
for (const i of index.stops ?? []) {
  const node = town.nodes[index.edges[i][2]];
  assert.ok(!node.join && node.ends.length === 1, "Barrier at open junction " + node.id);
}
// A later crossing can split an earlier edge. Keep both halves in the same street.
const prior = index.edges.filter(e => e[0] < first || town.by[e[0]].edges[0][0] < first);
const old = new Town({ ...index, edges: prior,
  cuts: index.cuts.filter(i => i < first) }, route);
for (const e of old.edges) assert.equal(town.by[e[0]].id, old.by[e[0]].id);
console.log(S.name, S.id, length.toFixed(3), 'm. Old Pindi street numbers unchanged.');

const a = new Vector3(), b = new Vector3();
let count = 0, worst = 0;
function point(x, z) {
  const y = town.height(x, z);
  const t = world.cast(a.set(x, y + 1.2, z), b.set(x, y - 1.5, z), false);
  const d = Math.abs(1.2 - t * 2.7);
  assert.ok(d < .035, 'Ground off by ' + d + ' m at ' + x + ', ' + z);
  worst = Math.max(worst, d);
  count++;
}
for (const { S: road, s } of S.a.ends) {
  const P = road.path;
  for (let m = Math.max(0, s - 15); m <= (road === S ? P.length - .4 : Math.min(P.length, s + 15)); m += .5) {
    const p = P.at(m);
    around(p.x, p.z);
    for (let l = .05 - p.w / 2; l < p.w / 2; l += .25) point(p.x + p.rx * l, p.z + p.rz * l);
  }
}
const P = S.path, turn = length - 9, c = P.at(turn);
around(c.x, c.z);
for (let x = -5; x <= 5; x += .25) for (let z = -5; z <= 5; z += .25) {
  if (Math.hypot(x, z) < 4.9) point(c.x + x, c.z + z);
}
const end = P.at(P.length);
for (let m = -2; m <= 2; m += .25) for (let l = -2.9; l <= 2.9; l += .2) {
  point(S.b.x + m * end.dx + l * end.rx, S.b.z + m * end.dz + l * end.rz);
}
console.log(count, 'surface points. Largest error', (1000 * worst).toFixed(2), 'mm');
for (const lat of [-2.8, -1.5, 0, 1.5, 2.8]) {
  const x = S.b.x + end.rx * lat, z = S.b.z + end.rz * lat, y = end.y + .55;
  assert.ok(world.cast(a.set(x - end.rz, y, z + end.rx), b.set(x + end.rz, y, z - end.rx), false) === 1, 'Barrier at ' + lat);
}
for (const sign of [1, -1]) {
  const r = rider(route.toLoop('north', 3387), 0, false);
  r.streets.put(S, turn - 1, -2.2 * sign, 1);
  r.v = 3;
  let yaw = 0;
  for (let i = 0; i < 720 && Math.abs(yaw) < Math.PI; i++) {
    const start = r.heading;
    r.update(1 / 120, { steer: sign, throttle: .35, brake: 0 });
    const d = r.heading - start;
    yaw += Math.atan2(Math.sin(d), Math.cos(d));
    assert.ok(Math.hypot(r.pos.x - c.x, r.pos.z - c.z) < 4.9);
    assert.ok(!r.crash.count.fall && !r.crash.count.touch && !r.hop);
  }
  assert.ok(Math.abs(yaw) >= Math.PI);
}
console.log('Both lanes open. Both U-turns passed.');
