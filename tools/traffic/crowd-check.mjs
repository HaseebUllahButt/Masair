import assert from 'node:assert/strict';
import {Box3,Vector3} from 'three';
import { VEHICLES } from '../../src/models/vehicles.js';
import { crowd } from '../../src/models/crowd.js';
import { KINDS } from '../../src/ride/mix.js';
import { prepareKind, Fleet } from '../../src/ride/fleet.js';
const errors=[];
for(const [id,model] of Object.entries({...crowd,delivery:VEHICLES.delivery})) {
  const {width,height,length}=model.meta;
  const k=prepareKind(model,id);
  for(const [i,group] of [model.build(),model.mid(),model.lod()].entries()) {
    const size=new Box3().setFromObject(group).getSize(new Vector3()).toArray();
    if(size.some((x,j)=>!(x<=[width,height,length][j]+.0001))) errors.push([id,i,'size',size]);
    if(i===0)for(const c of group.children.filter(o=>o.name.startsWith('wheel_'))){const y=new Box3().setFromObject(c).min.y; if(Math.abs(y)>.008) errors.push([id,'wheel',y]);}
  }
  const tris=[k.near,k.mid,k.far].map(({body,glass})=>(body.index.count+(glass?.index.count??0))/3);
  if(tris.some((x,i)=>x>[6000,900,150][i]))errors.push([id,'count',tris]);
  console.log(id,...tris);
  if(!(k.lamps[0]?.[2]>0&&k.lamps[1]?.[2]<0))errors.push([id,'lamps',k.lamps]);
  if(id==='donkey'||id==='handcart')for(const form of [k.near,k.mid]){
    const {uv,position}=form.body.attributes;
    let feet=0;
    for(let i=0;i<uv.count;i++)if(uv.getX(i)===7){
      feet++;
      if(Math.abs(position.getZ(i))+.231*uv.getZ(i)>=length/2 && !errors.includes(id+' step'))errors.push(id+' step');
    }
    if(!feet)errors.push([id,'feet']);
  }
}
const ids=[...new Set([...Object.keys(KINDS),...Object.keys(crowd)])];
const fleet=new Fleet({models:VEHICLES,dynamicLayer:2},ids);
assert.equal(fleet.group.children.length,2);
console.log('Body and glass capacity',...[fleet.body,fleet.glass].flatMap(b=>[b._nextVertexStart,b._nextIndexStart]));
if(errors.length) console.log(JSON.stringify(errors));
assert.deepEqual(errors,[]);
