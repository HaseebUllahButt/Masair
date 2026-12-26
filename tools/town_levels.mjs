// Heights on both sides of every bridge and tunnel end, without a browser.
// Use the separate map so the game can keep its loading switch off.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { buildRoute } from '../src/core/route.js';
import { readTerrain } from './terrain.mjs';
import { addLand } from '../src/town/packs.js';
import { Net } from '../src/core/ground/net.js';
import { Town } from '../src/town/net.js';

const read = file => JSON.parse(readFileSync(new URL('../public/map/' + file + '.json', import.meta.url)));
const index = read('isb/index');
const town = new Town(index, buildRoute(read('route')), async name => read('isb/' + name));
await town.need(index.cells);
const bad = [], seen = new Set();
let caps = 0, across = 0, stacked = 0;
const levelOf = new Map(index.structures.map(([i,l]) => [i,l]));
for (const [id] of index.edges) assert.equal(town.by[id].level,levelOf.get(id) ?? 0);

function compare(x,z,l,r,where,crossing) {
  const a = town.height(x,z,l), b = town.height(x,z,r);
  if (a == null || b == null) { bad.push([where,x,z,'missing',a,b]); return; }
  const diff = Math.abs(a-b);
  if (crossing && diff > 5.5) { stacked++; return; }
  across++;
  if (diff >= .001) bad.push([where,x,z,l,r,a,b]);
}
for (const node of town.nodes) {
  const levels = new Set(node.ends.map(({S}) => S.level));
  if (levels.size < 2) continue;
  caps++;
  for (const {S,s} of node.ends) {
    const p = S.path.at(s);
    for (const l of levels) if (l !== S.level) {
      const count = Math.ceil(p.w*2);
      for (let i=-count;i<=count;i++) {
        const d = i*p.w/(2*count);
        compare(node.x+d*p.rx,node.z+d*p.rz,l,S.level,'node '+node.id,false);
      }
    }
  }
}
// Also check the cut polygons. Their curved caps extend beyond the
// centre cross section. A bridge over another road can share a plan point.
const vertices = new Map();
for (const c of town.cells.values()) {
  const layer = new Map();
  for (const [kind,start,n,l] of c.levels ?? []) for(let j=start;j<start+n;j++) layer.set(kind+j,l);
  for (const kind of ['asphalt','junctions','walks']) c[kind].forEach((shape,j) => {
    const level = layer.get(kind+j) ?? 0;
    for (const ring of kind === 'junctions' ? shape[1] : shape) for (const [x,z] of ring) {
      const key = x+','+z, other = vertices.get(key);
      if (other === undefined) vertices.set(key,level);
      else if (other !== level && !seen.has(key)) {
        compare(x*.01,z*.01,level,other,'cap',true);
        seen.add(key);
      }
    }
  });
}
console.log({caps,across,stacked,errors:bad.length});
if (bad.length) console.error(JSON.stringify(bad.slice(0,24)));
assert.ok(caps && across && !bad.length);

// The raw terrain must stay below both main road openings, across the
// full carriageway and on the approach to each end of the gap.
const net = new Net(town.route,readTerrain(new URL('../',import.meta.url).pathname),read('metro'));
net.town = town;
await addLand(net.terrain,'isb',read,file => {
  const bytes = readFileSync(new URL('../public/map/'+file,import.meta.url));
  return bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength);
});
assert.equal(town.joins.length,2);
let points = 0;
for (const n of town.joins) for (let s=-24;s<=24;s+=.5) {
  const p = town.route[n.join.road].at(n.join.s+s);
  for (let d=-p.w/2;d<=p.w/2;d+=.25) {
    const x = p.x+p.rx*d, z = p.z+p.rz*d;
    assert.ok(net.floor(x,z) < p.y, 'exposed terrain at '+(n.join.s+s)+' offset '+d);
    points++;
  }
}
console.log('Faizabad ground below both openings at',points,'points');

// Check the actual four metre grid under the decks, including the low
// ends where the terrain can rise through the road beside a lower lane.
let corners = 0;
for (const [e,level] of index.structures) {
  if (level <= 0) continue;
  const S = town.by[e], start = town.along(e), end = start + town.length(e);
  for (let s = start; s <= end; s += 4) {
    const p = S.path.at(s);
    for (let d = -p.w/2; d <= p.w/2; d += 2) {
      const x = 4*Math.round((p.x+p.rx*d)/4), z = 4*Math.round((p.z+p.rz*d)/4);
      const h = town.height(x,z,level);
      assert.ok(h != null && net.floor(x,z) < h, 'terrain through deck '+e+' at '+x+','+z);
      corners++;
    }
  }
}
console.log('Ground below Islamabad decks at',corners,'samples');
