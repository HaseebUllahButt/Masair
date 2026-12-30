// Check the built Metro, including the view above the river bed.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Vector3} from 'three';
import {readTerrain} from '../../../tools/terrain.mjs';
import {buildMetro} from '../metro.js';

const map=JSON.parse(readFileSync('public/map/metro.json'));
const terrain=readTerrain('./');
const model=buildMetro(map,{terrain,streamBuffers:true,include:(_,x,z)=>z<380 && z>-970});
// Ways 206017916, 10101964, 206017919. Allow three metres either
// side of both centre lines for the two-track northern span.
const rails=[[-164.6,-36,-124.1,-12.9,2.5],[-170.8,-48.7,-89.3,-22.3,3],[-170,-53.2,-87.8,-27.9,3]];
function gap(x,z){
  return Math.min(...rails.map(([a,b,c,d,w])=>{
    const u=c-a,v=d-b,t=Math.max(0,Math.min(1,((x-a)*u+(z-b)*v)/(u*u+v*v)));
    return Math.hypot(x-a-t*u,z-b-t*v)-w;
  }));
}
const piers=map.zones.filter(p=>p.kind==='pier' && p.poly[0][1]<180 && p.poly[0][1]>-830);
const sites=piers.map(({poly})=>({
  x:poly.reduce((a,p)=>a+p[0]/4,0),z:poly.reduce((a,p)=>a+p[1]/4,0),bottom:Infinity
}));
const clearance=Math.min(...piers.flatMap(p=>p.poly.map(([x,z])=>gap(x,z))));
assert(clearance>0.5,'pier near railway '+clearance);
let low=Infinity,grade=0;
for(let i=114;i<=254;i++){
  const [x,y,z]=map.track[i],[a,b,c]=map.track[i-1];
  grade=Math.max(grade,Math.abs(y-b)/Math.hypot(x-a,z-c));
  if(gap(x,z)<10)low=Math.min(low,y-1.46);
}
assert(grade<.04 && low>=9);
const point=new Vector3();
let triangles=0;
model.traverse(o=>{
  if(!o.isMesh || o.userData.lod)return;
  triangles+=(o.count??1)*o.geometry.index.count/3;
  if(o.isInstancedMesh)return;
  const pos=o.geometry.attributes.position;
  for(let i=0;i<pos.count;i++){
    const {x,y,z}=point.fromBufferAttribute(pos,i).applyMatrix4(o.matrixWorld);
    if(y>3)continue;
    for(const p of sites)if(Math.abs(x-p.x)<1.6&&Math.abs(z-p.z)<1.6)p.bottom=Math.min(p.bottom,y);
  }
});
for(const p of sites)assert(p.bottom<terrain.height(p.x,p.z)-.35,JSON.stringify(p));
for(const s of map.stations.filter(s=>/Marir|Liaquat/.test(s.name))){
  for(const [x,y,z] of map.track)if(Math.hypot(s.x-x,s.z-z)<s.length/2+5)assert.equal(y,s.y,s.name);
}
console.log({piers:sites.length,clearance,low,grade,triangles,river:sites.filter(p=>p.bottom<-10)});
