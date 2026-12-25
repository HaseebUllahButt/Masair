// Ditches at the edge of the road: places where the drawn ground just outside the asphalt lies more than 13 cm lower and nothing stands between.
//   node tools/edge_test.mjs --dir=north [--from=10] [--to=7200]      about a minute for 7 km: run the parts side by side
// It loads only the ground pieces (tools/drawn.mjs). A bridge with "no ground" may have a rail that belongs to another model.
import * as T from 'three';
import { route, world, around } from './drawn.mjs';
const arg = Object.fromEntries(process.argv.slice(2).map(a => a.replace(/^--/, '').split('=')));
const a=new T.Vector3(),b=new T.Vector3(),p={};
const [dir,from,to]=[arg.dir??'north',+(arg.from??10),+(arg.to??1e6)],P=route[dir],out=[];let last=-99;
for(let s=from;s<Math.min(to,P.length-5);s+=1){P.at(s,p);if(s-last>=20){around(p.x,p.z);last=s;}const edge=p.y;for(const sd of[-1,1]){const h=[];let wall=false;for(const e of[-0.3,0.15,0.5,0.9]){const l=sd*(p.w/2+e);a.set(p.x+p.rx*l,edge+0.35,p.z+p.rz*l);b.copy(a);b.y=edge-1.2;const t=world.cast(a,b,false);h.push(t>=1?-9:0.35-1.55*t);}
 // is there something solid between the road and that place?
 for(const q of[0.09,0.4]){const l0=sd*(p.w/2-0.3),l1=sd*(p.w/2+0.9);a.set(p.x+p.rx*l0,edge+q,p.z+p.rz*l0);b.set(p.x+p.rx*l1,edge+q,p.z+p.rz*l1);if(world.cast(a,b,false)<1)wall=true;}
 if(!wall&&h[0]>-0.1&&Math.min(h[1],h[2])<h[0]-0.13)out.push([s,sd<0?'left':'right',Math.min(h[1],h[2])<-5?'none':((Math.min(h[1],h[2])-h[0])*100).toFixed(0),p.kind]);}}
const runs=[];for(const sd of['left','right']){let r=null;for(const o of out.filter(o=>o[1]===sd)){if(r&&o[0]-r.to<=2){r.to=o[0];r.d.push(o[2]);}else runs.push(r={from:o[0],to:o[0],sd,d:[o[2]],kind:o[3]});}}
for(const r of runs)console.log(dir,`${r.from}-${r.to}`,r.sd,'deepest',r.d.includes('none')?'no ground':Math.min(...r.d.map(Number))+' cm',r.kind);
const bad=runs.filter(r=>!r.d.includes('none'));console.log(bad.length?`FAULTS ${bad.length}`:'no faults');process.exitCode=bad.length?1:0;
