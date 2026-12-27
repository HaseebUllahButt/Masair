// Run with node tools/map/isb/red-ground.mjs --isb=all.
// Test the actual land and shoulder triangles, including the closed tunnel.
// The busway is outside the rider's collision grid in several places.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Vector3 } from 'three';
import { town, terrain, route, world, around } from '../../drawn.mjs';
import { Net } from '../../../src/core/ground/net.js';
import { buildChunk } from '../../../src/core/ground/build.js';
import { buildCell } from '../../../src/town/ground.js';

const read = name => JSON.parse(readFileSync(new URL('../../../public/map/'+name+'.json',import.meta.url)));
const red = town.red;
assert(red, 'Use --isb=all to load the Red Line');
const { origin:[X,Z], axis:[A,B] } = read('isb/red');
const net = new Net(route, terrain, read('metro'));
net.town = town;
const tiles = new Set(), cells = new Set(), samples = [];
const square = (x,z,w) => Math.floor(x/w)+'_'+Math.floor(z/w);
for (let s=red.start; s<red.end; s++) {
  const {x,y,half} = red.at(s), lane = red.at(s,1).x-x;
  samples.push([0,lane,-lane,half-.25,.25-half].map(d => {
    const u=X+A*s+B*(x+d), v=Z+B*s-A*(x+d);
    tiles.add(square(u,v,256));
    cells.add('isb:'+square(u,v,200));
    assert(town.land(u,v,terrain.height(u,v))<y, 'Land above track at '+s);
    return {u,v,y,d,top:-Infinity};
  }));
}

// Project each triangle onto the track. Check only the metres it spans.
function check(mesh) {
  if (!mesh) return;
  const {pos,idx,at} = mesh, points = [];
  for (let k=0;k<pos.length;k+=3) {
    const x=pos[k]+at[0], z=pos[k+2]+at[2], {s,l}=red.local(x,z);
    points.push({x,z,s:s-red.start,l,y:pos[k+1]+at[1]});
  }
  for (let i=0;i<idx.length;i+=3) {
    const a=points[idx[i]], b=points[idx[i+1]], c=points[idx[i+2]];
    if (Math.min(a.l,b.l,c.l)>16 || Math.max(a.l,b.l,c.l)<-5) continue;
    const dx=b.x-a.x, dz=b.z-a.z, ex=c.x-a.x, ez=c.z-a.z;
    const den=dx*ez-dz*ex;
    if (Math.abs(den)<1e-10) continue;
    const first=Math.max(0,Math.ceil(Math.min(a.s,b.s,c.s)));
    const last=Math.min(samples.length-1,Math.floor(Math.max(a.s,b.s,c.s)));
    for (let j=first;j<=last;j++) for (const q of samples[j]) {
      const x=q.u-a.x, z=q.v-a.z;
      const u=(x*ez-z*ex)/den, v=(z*dx-x*dz)/den;
      if (u>=-1e-6 && v>=-1e-6 && u+v<=1.000001)
        q.top=Math.max(q.top,a.y+u*(b.y-a.y)+v*(c.y-a.y));
    }
  }
}
for (const tile of tiles) check(buildChunk(tile,net,[],route).hard);
for (const key of cells) {
  if (!town.cells.has(key)) continue;
  const [i,j]=key.slice(4).split('_').map(Number), near=[town.cells.get(key)];
  for (let a=-1;a<=1;a++) for (let b=-1;b<=1;b++) {
    const cell=(a||b) && town.cells.get('isb:'+(i+a)+'_'+(j+b));
    if (cell) near.push(cell);
  }
  const m=buildCell(town,near,()=>1);
  check(m.hard);
  check(m.road);
}
const hits=[];
for (const [i,row] of samples.entries()) for (const q of row)
  if (!Number.isFinite(q.top) || q.top>q.y-.02)
    hits.push([red.start+i,q.d,q.top-q.y]);
console.log('Red Line:',samples.length*5,'points,',hits.length,'faults',hits.slice(0,6));
assert.equal(hits.length,0);

// The lower road is only 1.1 m beyond the right edge of Faisal Avenue.
// A wall must separate it from the upper road along the whole bend.
const road=town.near(-978,-11933).find(q=>q.S.edges[0][15]===279034762);
for (let i=-30;i<=30;i++) {
  const p=road.S.path.at(road.s+i/10);
  around(p.x,p.z,15);
  const at=d=>new Vector3(p.x+(p.w/2+d)*p.rx,p.y+.45,p.z+(p.w/2+d)*p.rz);
  assert(world.cast(at(-.2),at(2),false)<1, 'Missing wall at '+(road.s+i/10));
}
console.log('Faisal Avenue: 61 wall checks passed');
