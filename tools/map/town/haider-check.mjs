// Compare the road at the same metre before and after widening.
// Sample the saved asphalt too. A correct centre line alone can hide a kerb.
import assert from 'node:assert/strict';
import { Town } from '../../../src/town/net.js';
import { shapesOf } from '../../../src/town/ground.js';
import { readFileSync } from 'node:fs';

const read = n => JSON.parse(readFileSync(new URL('../../../public/map/town/'+n+'.json',import.meta.url)));
const index = read('index'), load = async n => read(n);
const town = new Town(index, {}, load);
const old = new Town({...index, rightWidths:undefined}, {}, load);
const roads = town.streets.slice(100,104);
const cells = [...new Set(roads.flatMap(r => r.cells))];
await Promise.all([town.need(cells),old.need(cells)]);
const { S } = shapesOf([...town.cells.values()]);
let gap = Infinity, move = 0, change = 0, misses = 0;
for (const road of roads) {
  const P = road.path, Q = old.streets[road.id].path;
  assert.equal(P.length,Q.length);
  assert.ok(road.oneway && road.lanes === 2);
  const at = [];
  let strip = 0;
  for (let s=0; s<P.length; s++) {
    const p=P.at(s), q=Q.at(s);
    move=Math.max(move, Math.hypot(p.x-p.rx*p.w/2-q.x+q.rx*q.w/2,p.z-p.rz*p.w/2-q.z+q.rz*q.w/2));
    if (s) change=Math.max(change,Math.abs(p.w-P.w[s-1]));
    if (!s || p.lanes !== P.lanes[s-1]) at.push([s,p.lanes]);
    if (s<3 || s>P.length-3) continue;
    const h=p.w/2;
    const facing=town.near(p.x,p.z).filter(r=>roads.includes(r.S) && (road.id===100)!==(r.S.id===100));
    const room = Math.min(...facing.map(r=>r.e-h));
    gap = Math.min(gap,room);
    // Leave the turn noses out. Check for a full 1.5 m of raised
    // ground across the middle of the divider between junctions.
    if (s>20 && P.length-s>20 && !road.at.some(a=>Math.abs(a-s)<15)) {
      for (const d of [-.75,0,.75]) {
        const t = h+room/2+d;
        if (S.at(p.x+p.rx*t,p.z+p.rz*t)?.kind!=='walk') {
          if (strip++<3) console.log('short bed',road.id,s,room,d);
        }
      }
    }
    for (let t=-h+.2; t<=h-.19; t+=.1) {
      const k=S.at(p.x+p.rx*t,p.z+p.rz*t);
      if ((!k || k.kind==='walk') && ++misses<=4) console.log('off road',road.id,s,t,k?.kind);
    }
  }
  console.log(road.id,Math.min(...P.w),Math.max(...P.w),'metres and lanes',at,'bed misses',strip);
  misses+=strip;
}
console.log({gap,move,change,misses});
assert.ok(gap>=1.5 && move<.001 && change<=.045);
assert.equal(misses,0);
