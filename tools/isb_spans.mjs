// Run with wy. Exercise the road heights and the three actual worker meshes.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { buildRoute } from '../src/core/route.js';
import { readTerrain } from './terrain.mjs';
import { Town } from '../src/town/net.js';
import { addLand } from '../src/town/packs.js';
import { CUTS, rows, doors, signAt, shut } from '../src/town/isb-part.js';
import { blocks, buildBlock } from '../src/town/isb-plots.js';
import { loopPlaces } from '../src/landmarks/isb/loop.js';

const root = new URL('..', import.meta.url).pathname;
const read = name => readFileSync(root+'public/map/'+name);
const json = name => JSON.parse(read(name+'.json'));
const index = json('isb/index'), land = readTerrain(root);
await addLand(land,'isb',async n => json(n),async n => Uint8Array.from(read(n)).buffer);
const town = new Town(json('town/index'),buildRoute(json('route')),async n => json('town/'+n));
town.add({...index,cuts:CUTS},'isb',async n => json('isb/'+n),(s,e) => shut(s,index,e,true));
await town.need(index.cells.map(k => 'isb:'+k));
const height = (x,z) => town.land(x,z,land.height(x,z)), road = (x,z) => town.height(x,z,0);
const signs = doors(town).map(d => signAt(town,...d.slice(2))).filter(Boolean);
const gates = town.streets.filter(s => s.pack).flatMap(s => rows(town,s).flatMap(r => r.pts));
const blue = json('isb/blue');
const count = i => blue.reduce((n,row) => n+row[i].length,0);
const old = [count(2),count(3)], places = loopPlaces(blue);
assert.deepEqual([count(2),count(3)],old.map(n => n-1));
const plan = blue.concat(json('isb/loop-side'),json('isb/scenery'));
const list = blocks(plan,null,places);
const plot = json('isb/3_-66').plots.find(p => p[10] === 1596772682)[0];
function inside(x,z) {
  let yes = false;
  for (let i=0;i<plot.length;i++) {
    const [a,b] = plot[i], [c,d] = plot[(i+1)%plot.length];
    if ((b>z)!==(d>z) && x<a+(c-a)*(z-b)/(d-b)) yes = !yes;
  }
  return yes;
}
for (const b of list.filter(b => places.includes(b.place))) {
  const {place,rx,rz,x,z} = b;
  const at = (u,d) => [x+u*rx-d*rz,z+u*rz+d*rx];
  const gap = (a,c) => Math.hypot(Math.max(0,Math.abs((a-x)*rx+(c-z)*rz)-place.size[0]/2),
    Math.max(0,Math.abs((c-z)*rx-(a-x)*rz)-Math.max(1.2,place.size[1]/2)));
  for (const [u,v] of gates) assert(gap(u,v)>.45,'barrier '+[u,v]);
  for (const [u,v] of signs) assert(gap(u,v)>1.5,'board '+[u,v]);
  for (const {trees,posts} of list) {
    for (const [u,v,r] of trees ?? []) assert(gap(u/100,v/100)>r/100,'tree '+[u,v]);
    for (const [u,v,a,,sign] of posts ?? []) for (let k=0; k<=(sign?12:4); k+=.2)
      assert(gap(u/100+k*Math.cos(a),v/100+k*Math.sin(a))>.55,'mast '+[u,v]);
  }
  if (!place.posts) {
    for (const lod of [0,1,2]) {
      const {g} = buildBlock(b,lod,{},height,true,road);
      for (let i=0; i<g.pos.length; i+=3) {
        const u = x+g.pos[i], v = z+g.pos[i+2];
        assert(Number.isFinite(u+v+g.pos[i+1]));
        if (place.id==='kulsum') assert(inside(u*100,v*100),'outside plot '+[u,v]);
        else assert(Math.hypot(u-x,v-z)<2.45);
        assert(!town.near(u,v).some(q => q.e<1),'road '+[u,v]);
      }
      if (place.id==='friendship') assert(Math.abs(g.box[4]-height(x,z)-6.096)<.01);
      console.log(place.id,lod,g.idx.length/3,'triangles, inside site');
      assert(g.idx.length/3 <= [25000,4000,400][lod]);
    }
    continue;
  }
  const [left,right] = place.posts;
  let side = Infinity, high = -Infinity, samples = 0;
  for (let u=-place.size[0]/2; u<=place.size[0]/2; u+=.1) for (let d=-1.2; d<=1.21; d+=.1) {
    const p = at(u,d);
    for (const q of town.near(...p)) {
      if (u<=left+.5 || u>=right-.5) side = Math.min(side,q.e);
      if (q.e<=.1) { high = Math.max(high,road(...p)); samples++; break; }
    }
  }
  assert(side>=1 && samples>4000,place.id+' '+side+' '+samples);
  for (const lod of [0,1,2]) {
    const {g} = buildBlock(b,lod,{},height,true,road);
    let low = Infinity;
    for (let i=0; i<g.pos.length; i+=3) {
      const [a,h,c] = g.pos.subarray(i,i+3), u = a*rx+c*rz;
      assert(Number.isFinite(a+h+c));
      if (u>=left+.6 && u<=right-.6) low = Math.min(low,h);
    }
    console.log(place.id,lod,g.idx.length/3,'triangles, post margin',side,'headroom',low-high,'over',samples,'samples');
    assert(low-high>=5.5 && low<Infinity);
    assert(g.idx.length/3 <= [25000,4000,400][lod]);
  }
}
