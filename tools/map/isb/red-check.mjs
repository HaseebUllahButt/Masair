import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Scene, Vector3 } from 'three';
import { redPath, service, createRedLine } from '../../../src/models/isb-red.js';
import { atOnce } from '../../../src/core/parts.js';
import { VEHICLES } from '../../../src/models/vehicles.js';

const data=JSON.parse(readFileSync('public/map/isb/red.json')), path=redPath(data);
assert.equal(data.stops.length,5);
for(const dir of [-1,1]){
  const line=service(data,dir);
  for(const leg of line.legs.slice(0,-1)){
    const arrival=leg.start+leg.duration;
    assert.equal(line.sample(arrival+14.99),leg.to);
    assert(Math.abs(line.sample(arrival-.1)-leg.to)<.01);
    assert(Math.abs(line.sample(arrival+15.1)-leg.to)<.01);
  }
  for(let t=.1;t<line.period;t+=.1){
    const s=line.sample(t), prev=line.sample(t-.1);
    assert((s-prev)*dir>=0 && Math.abs(s-prev)<=1.3001);
    const a=path.at(s-6,dir), b=path.at(s+6,dir);
    for(const u of [-9,0,9]){
      const x=path.at(s,dir).x+(b.x-a.x)*u/12, road=path.at(s+u);
      assert(Math.abs(x-road.x)+1.275<road.half-.23, 'barrier at '+s);
      assert(dir*(x-road.x)>1.275,'opposite bus at '+s);
      for(const p of data.stops)if(Math.abs(s+u-p.s)<p.length/2)
        assert(Math.abs(x+p.side)>1.275+2.66,'platform at '+s);
    }
  }
}
const scene=new Scene(), model=VEHICLES.isbMetro;
assert.equal(model.meta.length,18);
assert.equal(model.meta.doorSide,-1);
assert.equal(model.meta.doors.length,4);
assert.deepEqual(data.stops.map(p=>p.name),['PIMS','Stock Exchange','7th Avenue','Shaheed-e-Millat','Parade Ground']);
for(const dir of [-1,1])for(const lod of [0,1,2]){
  const bus=atOnce(model.service(dir,lod));
  const bulbs=bus.getObjectByName('redLineBulb'), windows=bus.getObjectByName('redLineGlass');
  assert(bulbs && windows);
  const g=bulbs.geometry;
  g.computeBoundingBox();
  assert(g.boundingBox.min.z < -8.9 && g.boundingBox.max.z > 8.9 && g.boundingBox.max.y>2.7);
  const count=bus.children.reduce((n,m)=>n+m.geometry.index.count/3,0);
  console.log('Bus',dir,lod,count);
  assert(count<=[6000,900,150][lod]);
}
const line=createRedLine({scene},data,model);
for (const p of data.stops) {
  const station=line.root.getObjectByName(p.name);
  const eye=station.localToWorld(new Vector3(17,path.at(p.s).y+1.5,-50));
  line.update(15,eye);
  assert(station.visible);
  let n=0;
  station.traverse(o=>{if(o.isMesh)n+=o.geometry.index.count/3;});
  console.log(p.name,n);
  assert(n<25000);
}
line.dispose();
assert.equal(scene.children.length,0);
console.log('Both directions passed with isbMetro');
