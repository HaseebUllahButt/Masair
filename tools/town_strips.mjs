// Cast against the same triangles as the rider. Include the openings,
// where a check along each lane alone would miss a kerb across a turn.
import assert from 'node:assert/strict';
import { Vector3 } from 'three';
import { town, around, world } from './drawn.mjs';
import { Walkers } from '../src/town/walkers.js';
import { shapesOf, KERB } from '../src/town/ground.js';
import { stripHeight, stripAt, stripRoad, stretch, yellowEdge } from '../src/town/strips.js';

const { S } = shapesOf([...town.cells.values()]);
const a = new Vector3(), b = new Vector3();
const streets = town.streets.filter(s => stripRoad(s));
const counts = new Map(), faults = new Map();
function check(kind, type, x, z) {
  const y = town.height(x,z);
  const t = world.cast(a.set(x,y+1,z), b.set(x,y-1,z), false);
  const error = Math.abs(1-2*t-(type === 'bed' ? stripHeight(kind) : 0));
  const key = kind+' '+type;
  if (error > .035) {
    const n = faults.get(key) ?? 0;
    if (n < 3) console.log('fault', key, x.toFixed(2), z.toFixed(2), error.toFixed(3));
    faults.set(key,n+1);
  }
  const c = counts.get(kind) ?? { roads:new Set(), lane:0, turn:0, bed:0 };
  counts.set(kind,c);
  c[type]++;
}
for (const road of streets) {
  const P = road.path, kind = stripRoad(road);
  assert.ok(road.oneway);
  let start, end;
  for (let s=.5; s<P.length-.5; s+=.5) {
    const p = P.at(s);
    if (!stretch(kind,p.x,p.z)) continue;
    const other = town.near(p.x,p.z).find(q => q.S !== road && stripRoad(q.S) === kind && q.lat > 0);
    if (!other) continue;
    const q = other.S.path.at(other.s);
    const len = Math.hypot(p.x-q.x,p.z-q.z);
    if (len > 22) continue;
    start ??= s;
    end = s;
    around(p.x,p.z);
    for (let t=-p.w/2+.32; t<=p.w/2-.32; t+=.25) check(kind,'lane',p.x+t*p.rx,p.z+t*p.rz);
    counts.get(kind).roads.add(road.id);
    for (let d=p.w/2+.15; d<len-q.w/2-.15; d+=.2) {
      const x=p.x+(q.x-p.x)*d/len, z=p.z+(q.z-p.z)*d/len;
      if (stripAt(town,x,z) !== kind) continue;
      const shape = S.at(x,z);
      if (shape && shape.kind !== 'walk') check(kind,'turn',x,z);
      else check(kind,'bed',x,z);
    }
  }
  console.log(kind,road.id,start,end);
}
console.log(counts,faults);
assert.equal(counts.size,7);
for (const kind of counts.keys()) assert.equal(stripHeight(kind),kind === 'haider' ? .25 : KERB);
// Check both road names and the parts beyond the GPO. The photos show
// the yellow line at the bank, the brick wall and the dry cleaner.
assert.equal(counts.get('haider').roads.size,4);
for (const [id,s] of [[100,238],[101,278],[101,184]]) {
  const road = town.streets[id], p = road.path.at(s);
  assert.ok(yellowEdge(stripRoad(road),p.x,p.z));
  const d = p.w/2 + .25;
  assert.equal(stripAt(town,p.x+p.rx*d,p.z+p.rz*d),'haider');
  assert.notEqual(stripAt(town,p.x-p.rx*d,p.z-p.rz*d),'haider');
}
// Compare the soles on the higher median, the flat shops and the wall walk.
const walkers = new Walkers({town});
for (const [id,s] of [[100,238],[101,245],[101,184]]) {
  const road = town.streets[id], p = road.path.at(s);
  around(p.x,p.z);
  for (const side of [-1,1]) {
    const w = {S:road, s, lat:side*(p.w/2+.25), i:-1};
    walkers.put(w);
    const hit = world.cast(a.set(w.x,w.y+1,w.z), b.set(w.x,w.y-1,w.z),false);
    assert.ok(Math.abs(2*hit-1-.015) < .035, `Foot at ${id}/${s} side ${side}: ${2*hit-1} m`);
  }
}
for (const c of counts.values()) assert.ok(c.roads.size >= 2 && c.bed && c.lane);
assert.equal(faults.size,0);
