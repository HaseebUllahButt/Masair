// Check the actual road triangles through Islamabad bridges and underpasses.
// Run with node tools/isb_ground.mjs. No browser or live map switch needed.
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { buildRoute } from '../src/core/route.js';
import { Town, cellOf } from '../src/town/net.js';
import { buildCell } from '../src/town/ground.js';

const read = file => JSON.parse(readFileSync(new URL('../public/map/'+file+'.json',import.meta.url)));
const index = read('isb/index');
const town = new Town(index,buildRoute(read('route')),async n => read('isb/'+n));
await town.need(index.cells);
const cells = new Map(), faults = [];
let tests = 0, sides = 0;
function ground(name) {
  if (cells.has(name)) return cells.get(name);
  const [i,j] = name.split('_').map(Number), near = [town.cells.get(name)];
  for (let u=-1;u<=1;u++) for (let v=-1;v<=1;v++) {
    const c = (u || v) && town.cells.get((i+u)+'_'+(j+v));
    if (c) near.push(c);
  }
  const {road,hard} = buildCell(town,near,()=>1);
  for (const mesh of [road,hard]) if (mesh) assert.ok(mesh.pos.every(Number.isFinite),name);
  // An edge running from the deck down to the road below can miss
  // all wheel probes. Check each triangle for such a vertical step.
  const {pos:p,idx,at} = road;
  for (let i=0;i<idx.length;i+=3) for (let k=0;k<3;k++) {
    const a=idx[i+k]*3, b=idx[i+(k+1)%3]*3;
    const rise=Math.abs(p[b+1]-p[a+1]), run=Math.hypot(p[b]-p[a],p[b+2]-p[a+2]);
    sides++;
    if (rise > .2*run+.15) faults.push({name,x:p[a]+at[0],z:p[a+2]+at[2],rise,run});
  }
  cells.set(name,road);
  return road;
}

function sample(x,z,y) {
  const m = ground(cellOf(x,z));
  let miss = Infinity;
  const p = m.pos, idx = m.idx;
  x -= m.at[0]; y -= m.at[1]; z -= m.at[2];
  for (let i=0;i<idx.length;i+=3) {
    const a = idx[i]*3, b = idx[i+1]*3, c = idx[i+2]*3;
    const u = x-p[a], v = z-p[a+2], bx = p[b]-p[a], bz = p[b+2]-p[a+2], cx = p[c]-p[a], cz = p[c+2]-p[a+2];
    const d = bx*cz-bz*cx;
    if (d >= 0) continue;
    const s = (u*cz-v*cx)/d, t = (v*bx-u*bz)/d;
    if (s < -1e-5 || t < -1e-5 || s+t > 1.00001) continue;
    miss = Math.min(miss,Math.abs(p[a+1]+s*(p[b+1]-p[a+1])+t*(p[c+1]-p[a+1])-y));
  }
  return miss;
}

for (const [e,level] of index.structures) {
  const S = town.by[e], len = town.length(e);
  for (let j=0;j<=10;j++) {
    const p = S.path.at(town.along(e)+len*j/10);
    for (const side of [-1,0,1]) {
      const d = side*(p.w/2-.35), x = p.x+p.rx*d, z = p.z+p.rz*d, y = town.height(x,z,level);
      const gap = sample(x,z,y);
      if (y == null || gap > .05 || Math.abs(y-p.y) > .3) faults.push({e,j,side,gap,dy:y-p.y});
      tests++;
    }
  }
}
console.log({structures:index.structures.length,cells:cells.size,tests,sides,faults:faults.length});
if (faults.length) console.error(JSON.stringify(faults.slice(0,18)));
assert.equal(faults.length,0);
