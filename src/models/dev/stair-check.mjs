// Check the rendered stair against the median, including the chunk boundary.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {buildRoute} from '../../core/route.js';
import {Net} from '../../core/ground/net.js';
import {buildChunk} from '../../core/ground/build.js';
import {readTerrain} from '../../../tools/terrain.mjs';
import {kit} from '../kit.js';
import {saddarStair} from '../metro.js';

const root=new URL('../../../',import.meta.url).pathname;
const read=f=>JSON.parse(readFileSync(root+'public/map/'+f+'.json'));
const map=read('metro'), route=buildRoute(read('route'));
const net=new Net(route,readTerrain(root),map), chunks=new Map();
for(const id of read('index').chunks){
  const [x,z]=id.split('_').map(Number);
  if(x<-5||x>-1||z<1||z>3)continue;
  const m=read('chunks/'+id);
  net.addChunk(id,m.roads);
  chunks.set(id,m);
}
const rows=new Map(), spots=[];
for(const id of ['-4_2','-3_2']){
  const [x,z]=id.split('_').map(Number);
  const near=[];
  for(let i=x-1;i<=x+1;i++)for(let j=z-1;j<=z+1;j++){
    const c=chunks.get(i+"_"+j);
    if(c)near.push(c);
  }
  const panels=[];
  net.inspectMedian=(s,first,last)=>panels.push({s,last});
  const {hard:g,slots}=buildChunk(id,net,near,route);
  for(const {s,last} of panels){
    const point=j=>g.at.map((v,i)=>v+g.pos[(last-j)*3+i]);
    rows.set(s,[point(12),point(3)]);
  }
  for(const group of Object.values(slots))for(let i=0;i<group.length;i+=5)spots.push([group[i],group[i+2]]);
}
const ref=route.north.at(459);
const along=(x,z)=>(x-ref.x)*ref.dx+(z-ref.z)*ref.dz+459;
for(const lod of [0,1]){
  const k=kit(); saddarStair(k,lod);
  const m=k.finish().children[0].geometry, p=m.attributes.position;
  let lo=Infinity,hi=-Infinity,clear=Infinity,foot=Infinity;
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),z=p.getZ(i),s=along(x,z),a=2*Math.floor(s/2);
    lo=Math.min(lo,s); hi=Math.max(hi,s);
    const ends=rows.get(a).map(([u,y,v],j)=>{
      const [r,h,t]=rows.get(a+2)[j],f=(s-a)/2;
      foot=Math.min(foot,p.getY(i)-y-f*(h-y));
      return (x-u-f*(r-u))*ref.rx+(z-v-f*(t-v))*ref.rz;
    });
    clear=Math.min(clear,ends[0],-ends[1]);
  }
  assert(lo>=458&&hi<=477&&clear>.1&&foot<0&&foot>-.4,JSON.stringify({lo,hi,clear,foot}));
  const near=(x,z)=>Math.hypot(x-ref.x,z-ref.z)<30;
  for(const {kind,poly} of map.zones)if(kind==='pier'&&poly.some(q=>near(...q))){
    const s=poly.map(q=>along(...q));
    assert(Math.max(...s)<lo||Math.min(...s)>hi,'pier at '+s);
  }
  for(const [x,z] of spots)if(near(x,z))assert(along(x,z)<lo-1||along(x,z)>hi+1,'street furniture');
  console.log({lod,lo,hi,clear,foot,triangles:m.index.count/3});
}
