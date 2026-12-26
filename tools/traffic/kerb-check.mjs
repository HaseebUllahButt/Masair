import assert from 'node:assert/strict';
import {Box3,Vector3} from 'three';
import {KERB} from '../../src/models/kerb.js';
import {MODELS} from '../../src/models/index.js';
import {KINDS} from '../../src/ride/mix.js';
import {crowd} from '../../src/models/crowd.js';
import {Fleet,prepareKind} from '../../src/ride/fleet.js';
const errors=[];
for(const [id,m] of Object.entries(KERB)){
  assert(!KINDS[id] && MODELS[id]===m && m.parked);
  const {width,height,length}=m.meta;
  const k=prepareKind(m,id);
  assert.deepEqual(k.lamps,[null,null]);
  const t=[k.near,k.mid,k.far].map(({body,glass})=>(body.index.count+(glass?.index.count??0))/3);
  console.log(id,...t);
  if(t.some((n,i)=>n>[4000,900,150][i]))errors.push(id);
  for(const g of [m.build(),m.mid(),m.lod()]){
    const box=new Box3().setFromObject(g);
    const size=box.getSize(new Vector3()).toArray();
    if(size.some((x,i)=>!(x<=[width,height,length][i]+1e-5 && x>0))||Math.abs(box.min.y)>.001)errors.push([id,size]);
  }
}
for(const id of ['isbMetro','isbFeeder']){
  const m=MODELS[id], k=prepareKind(m,id);
  const t=[k.near,k.mid,k.far].map(({body,glass})=>(body.index.count+(glass?.index.count??0))/3);
  console.log(id,...t);
  if(t.some((n,i)=>n>[6000,900,150][i]))errors.push(id);
  if(!(k.lamps[0]?.[2]>0&&k.lamps[1]?.[2]<0))errors.push(id+' lamps');
  for(const g of [m.build(),m.mid(),m.lod()]){
    const size=new Box3().setFromObject(g).getSize(new Vector3()).toArray();
    if(size.some((x,i)=>x>k.size[i]+1e-5))errors.push([id,size]);
  }
}
const ids=Object.keys({...KINDS,...crowd,...KERB,isbFeeder:true});
const fleet=new Fleet({models:MODELS,dynamicLayer:2},ids);
assert.equal(fleet.group.children.length,2);
console.log('Full capacity',...[fleet.body,fleet.glass].flatMap(b=>[b._nextVertexStart,b._nextIndexStart]));
assert.deepEqual(errors,[]);
