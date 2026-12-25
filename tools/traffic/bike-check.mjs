import assert from 'node:assert/strict';
import { Box3 } from 'three';
import { bikes } from '../../src/models/bikes.js';
import { Fleet, prepareKind } from '../../src/ride/fleet.js';
import { Shape } from '../../src/ride/solids.js';
import { paintFor } from '../../src/ride/mix.js';

const limits = {auto:[4436,772,148],qingqi:[5822,888,148],cd70:[5212,836,112],cg125:[5272,836,112],delivery:[5576,884,124]};
for (const [id, m] of Object.entries(bikes)) {
  const k = prepareKind(m,id), model = m.build(), shape = new Shape(model,{floor:true});
  const count = [k.near,k.mid,k.far].map(({body,glass})=>(body.index.count+(glass?.index.count??0))/3);
  console.log(id,...count);
  assert(count.every((n,i)=>n<=limits[id][i]),id+' budget');
  assert(k.lamps[0]?.[2]>0 && k.lamps[1]?.[2]<0,id+' lamps');
  assert.equal(model.children.filter(o=>o.name.startsWith('wheel')).length,['auto','qingqi'].includes(id)?3:2);
  for(const s of [-1,1])assert(shape.at(s*(m.meta.width/2+0.18),0.55,0)>0.06,id+' clearance');
  for (const form of [model,m.mid(),m.lod()]) {
    const b = new Box3().setFromObject(form);
    assert(Math.abs(b.min.y)<0.001 && Number.isFinite(b.max.y));
  }
}
const fleet=new Fleet({models:bikes,dynamicLayer:2},Object.keys(bikes));
const paints=new Set(),tops=new Set();
for (const t of [0.1,0.5,0.9]) {
  const c={kind:{id:'auto',age:0}};
  assert(fleet.take(c,()=>t));
  const a=fleet.data.image.data, i=c.slot*12;
  paints.add(a.slice(i+4,i+7).join());
  tops.add(a.slice(i+8,i+11).join());
  fleet.drop(c);
}
assert.equal(paints.size,3);
assert.equal(tops.size,3);
const colors = new Map();
for(let i=0;i<40;i++) {
  const code=paintFor('mehran',()=>0.5,0,(i+0.5)/40);
  colors.set(code,(colors.get(code)??0)+1);
}
assert.deepEqual([...colors.values()],[20,8,6,4,1,1]);
