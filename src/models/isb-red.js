// Blue Area only. The active Murree Road map must not load this module.
import * as T from 'three';
import { solid } from '../look/solid.js';
import { kit } from './kit.js';
import { VEHICLES } from './vehicles.js';

const red = 0xaf122e, steel = 0xe3e1d9, dark = 0x343d40, cement = 0xc3bfb1;
const glass = 'tintedStationGlass';
const clamp = (t, a, b) => Math.min(b, Math.max(a,t));

// Local +Z is towards D-Chowk, +X is the north side of Jinnah Avenue.
// Each sample gives running height, centre offset south and lane offset.
export function redPath({start, step, track}) {
  const end = start + (track.length - 1)*step;
  function at(s, dir = 0) {
    const t = clamp((s-start)/step, 0, track.length-1);
    const i = Math.min(Math.floor(t), track.length-2), a = track[i], b = track[i+1];
    const f = j => a[j]+(b[j]-a[j])*(t-i);
    return {x: -f(1)+dir*f(2), y:f(0), half:f(2)+1.81};
  }
  return {start, end, step, at};
}

function section(path, from, to) {
  const k = kit(), C = 'concrete';
  // Wall tops above the bus lane at each change of bank slope.
  // The two banks differ beside Faisal Avenue and 7th Avenue.
  function cap(s,side) {
    if (s>=3510) return Math.max(.84,75.9-path.at(s).y);
    const bank = s>=-470 && s<=-310 ? [
      [-470,.84,.84],[-450,3.2,1.1],[-440,4.8,1.7],[-420,4.8,1.7],
      [-400,4,1.7],[-380,3.2,2],[-360,2.4,2],[-330,1.2,1.2],[-310,.84,.84],
    ] : s>=360 && s<=500 ? [
      [360,.84,.84],[390,2.8,2.5],[420,2.7,2.6],[470,1.25,1.4],[500,.84,.84],
    ] : s>=1690 && s<=1870 ? [
      [1690,.84,.84],[1720,.84,2.2],[1770,.84,2.2],[1850,.84,1.7],
      [1860,.84,1.4],[1870,.84,.84],
    ] : null;
    if (!bank) return .84;
    const col=side<0 ? 1 : 2;
    for (let i=1;i<bank.length;i++) {
      const a=bank[i-1], b=bank[i];
      if (s<=b[0]) return a[col]+(b[col]-a[col])*(s-a[0])/(b[0]-a[0]);
    }
    return .84;
  }
  for (let z=from; z<to; z+=path.step) {
    const end = z+path.step;
    const edge = s => {
      const {x,y,half} = path.at(s);
      return (side,h,off=0) => [x+side*(half+off),y+h,s];
    };
    const a=edge(z), b=edge(end);
    const bridge = z>=-310 && z<360 || z>=1870 && z<1970;
    const cut = z>=3510;
    k.quad(a(-1,0),b(-1,0),b(1,0),a(1,0),0x676468,C);
    const base = bridge ? -1.25 : -2;
    if (bridge) k.quad(a(1,base),b(1,base),b(-1,base),a(-1,base),0x665e54,C);
    for (const side of [-1,1]) {
      const h=cap(z,side), j=cap(end,side);
      k.quad(a(side,base),b(side,base),b(side,j),a(side,h),z%30 ? cement : 0xb3ae9f,C);
      k.quad(a(side,h),b(side,j),b(side,j,-.23),a(side,h,-.23),steel,C);
      k.quad(a(side,h,-.23),b(side,j,-.23),b(side,0,-.23),a(side,0,-.23),0x999489,C);
      k.quad(a(side,.014,-.38),b(side,.014,-.38),b(side,.014,-.49),a(side,.014,-.49),0xf1d69b);
      if (!cut) {
        k.quad(a(side,.36,.01),b(side,.36,.01),b(side,.42,.01),a(side,.42,.01),0x706a63,C);
        k.quad(a(side,.68,.01),b(side,.68,.01),b(side,.76,.01),a(side,.76,.01),red);
        k.quad(a(side,base,.012),a(side,h,.012),edge(z+.045)(side,h,.012),edge(z+.045)(side,base,.012),dark);
      }
    }
    if (z>=3640) {
      k.quad(a(-1,hRoof(z)),b(-1,hRoof(end)),b(1,hRoof(end)),a(1,hRoof(z)),cement,C);
      k.quad(a(-1,5),a(1,5),b(1,5),b(-1,5),dark);
      if (z===3640) k.quad(a(-1,5),a(-1,hRoof(z)),a(1,hRoof(z)),a(1,5),cement,C);
    }
    // Leave the ring road and both levels of 7th Avenue clear below.
    if (bridge && (z%30===0 && (z<=-60 || z>=60 && z<=330) || z===0 || z===1900 || z===1940)) {
      const pier=z===0 ? 1 : z;
      const {x,y}=path.at(pier);
      const h=y-(z>1000 ? 58 : 50);
      k.box(x,y-h/2-1,pier,1.55,h-2,2.2,cement,.09,C);
      k.box(x,y-1.69,pier,6.8,.91,2.35,cement,.05,C);
      for (const sign of [-1,1]) {
        k.box(x+sign*2.1,y-1.19,pier,1.1,.2,1.55,dark);
        k.box(x+sign*1.25,y-2.59,pier,1.98,.54,1.7,cement,0,C,0,0,sign*.45);
      }
    }
    if (z%40===0 && !cut) {
      const {x,y,half}=path.at(z);
      const l=x+half-.11;
      k.rod([l,y+cap(z,1)-.01,z],[l,y+6.45,z],.081,dark,6,'body',.044);
      k.rod([l,y+6.2,z],[l-1.9,y+6.78,z],.048,dark,5);
      k.box(l-1.93,y+6.77,z,.78,.12,.29,steel);
    }
  }
  function hRoof(s) { return 75.8-path.at(s).y; }
  return k.finish();
}

function hall(p, path, doors) {
  const k=kit(), half=p.length/2, w=2.51;
  const n=Math.ceil(p.length/4);
  const roof=z=>5.25+1.62*Math.cos(2*Math.PI*z/p.length+.28);
  const key=[p.name,p.urdu,'#103960'];
  for(let i=0;i<n;i++) {
    const a=-half+i*p.length/n, b=a+p.length/n, h=roof(a), j=roof(b);
    const panel=x=>k.quad([x,.79,a],[x,h-.23,a],[x,j-.23,b],[x,.79,b],0x376079,glass);
    k.box(0,.36,(a+b)/2,w*2,.78,b-a,cement,0,'concrete');
    k.quad([-2.81,h,a],[2.81,h,a],[2.81,j,b],[-2.81,j,b],red);
    k.quad([-2.81,h-.25,a],[-2.81,j-.25,b],[2.81,j-.25,b],[2.81,h-.25,a],steel);
    for (const side of [-1,1]) {
      const x=side*w;
      panel(x);
      k.quad([side*2.81,h,a],[side*2.81,j,b],[side*2.81,j-.25,b],[side*2.81,h-.25,a],red);
      const doorway=z=>doors.some(offset=>Math.abs(z-offset*side)<1.02);
      if (!doorway(a)) k.box(x,h/2,a,.13,h,.14,steel);
      if (Math.abs(a)>12) k.box(x,1,(a+b)/2,.09,.49,b-a,dark);
      k.box(x,3.05,(a+b)/2,.12,.14,b-a,steel);
      k.box(x,1.63,(a+b)/2,.09,.09,b-a,red);
      if(i%4===0) k.box(x*.78,h-.33,a,.15,.08,2.2,0xfff4d2,0,glass);
    }
    if (i%3===0) k.box(0,h-.32,a,4.98,.17,.14,steel);
    if (i%5===2) {
      k.box(0,1.17,a,.87,.13,2.8,0x95705c,.025);
      for (const z of [a-.95,a+.95]) k.box(0,.93,z,.62,.36,.12,dark);
    }
  }
  for(const side of [-1,1]) {
    for(const offset of doors) {
      const z=offset*side;
      for(const dz of [-.88,0,.88]) k.box(side*2.58,1.94,z+dz,.1,2.32,.06,dark);
      k.box(side*2.58,2.99,z,.14,.17,1.86,red);
      k.box(side*2.58,.83,z,.16,.08,1.86,0xf4bf35);
    }
    const z=side*half, h=roof(z);
    k.box(0,(h+.5)/2,z,w*2,h-1,.085,0x426272,0,glass);
    for(const x of [-w,-1.1,0,1.1,w]) k.box(x,h/2,z,.12,h,.14,steel);
    k.box(0,h-.125,z,5.62,.25,.1,red);
    k.sign(0,2.84,z+side*.1,4.84,.96,...key,side===1?0:Math.PI);
    for (const f of [-1,1]) {
      const s=f*half*.46;
      k.box(side*2.57,3.58,s,.16,1.28,6.6,dark);
      k.sign(side*2.66,3.58,s,6.54,1.23,...key,side*Math.PI/2);

    }

  }
  // Lift from the pedestrian subway and stair enclosure on the island.
  for (const side of [-1,1]) {
    const z=side*p.length*.32;
    k.box(0,2.03,z,1.98,2.58,2.4,0x526065);
    k.box(0,1.9,z-side*1.215,1.55,2.26,.05,0xa4b2b1);
    k.box(0,1.9,z-side*1.25,.032,2.26,.05,dark);
    k.box(0,3.12,z-side*1.25,.45,.12,.04,red);
    for (const x of [-1,1]) {
      k.box(x,2.07,z,.04,2.14,2.2,0x416273,0,glass);
      k.box(x,1.13,z-4*side,.09,.77,4.8,cement);
      k.box(x,1.82,z-4*side,.06,.06,4.8,steel);
      for (const f of [-1,0,1]) k.box(x,1.63,z-4*side+f*2.35,.045,.43,.045,steel);
    }
  }
  const g=k.finish();
  g.position.set(-p.side,0,p.s);
  // 7th Avenue straddles the bridge approaches. Follow the deck at both ends.
  for(const m of g.children){
    if(m.name.startsWith('sign|')) {
      // Backlight the blue face as well as the lettering. Keep the shared
      // station atlas and leave the Rawalpindi boards unchanged.
      m.material=solid(m.material.clone(),{glow:[.008,.024,.085,1.95]});
    }
    const geo=m.geometry,a=geo.attributes.position;
    for(let i=0;i<a.count;i++) a.setY(i,a.getY(i)+path.at(p.s+a.getZ(i)).y);
    geo.computeVertexNormals();
    geo.computeBoundingSphere();
  }
  g.name=p.name;
  return g;
}

// Run both directions independently. Each trip brakes to rest at the
// platform centre, waits, then picks up speed. No U-turn on the avenue.
export function service(data, dir) {
  const path = redPath(data), points = [path.start+10, ...data.stops.map(p=>p.s), path.end-10];
  if (dir<0) points.reverse();
  const v=13, ramp=10, dwell=15;
  let period=0;
  const legs=points.slice(1).map((to,i)=>{
    const from=points[i], start=period, duration=Math.abs(to-from)/v+ramp;
    period+=duration+(i<points.length-2 ? dwell : 0);
    return {from,to,start,duration};
  });
  function sample(seconds) {
    const t=seconds%period;
    let leg=legs[0];
    for (const l of legs) if(t>=l.start)leg=l;
    const {from,to,start,duration}=leg, a=t-start, b=duration-a;
    if (b<=0) return to;
    if (a<ramp) return from+dir*v*a*a/(2*ramp);
    if (b<ramp) return to-dir*v*b*b/(2*ramp);
    return from+dir*v*(a-ramp/2);
  }
  return {period,legs,sample};
}

/** Load only with the Blue Area map. update takes elapsed seconds and rider position. */
export function createRedLine(ctx,data,model=VEHICLES.isbMetro) {
  if (!model) throw Error('The Islamabad Metro bus model is required');
  const path=redPath(data), root=new T.Group(), fixed=[], moving=[];
  const angle=Math.atan2(...data.axis);
  root.name='Jinnah Avenue Metro';
  root.position.set(data.origin[0],0,data.origin[1]);
  root.rotation.y=angle;
  root.updateMatrixWorld(true);
  const add=(g,z,r)=>{
    root.add(g);
    g.updateMatrixWorld(true);
    g.traverse(o=>{o.matrixAutoUpdate=o.matrixWorldAutoUpdate=false;});
    fixed.push({g,z,r});
  };
  for(let s=path.start;s<path.end;s+=200) {
    const end=Math.min(s+200,path.end);
    add(section(path,s,end),(s+end)/2,(end-s)/2);
  }
  for(const p of data.stops) add(hall(p,path,model.meta.doors??[]),p.s,p.length/2);

  for(const dir of [-1,1]){
    const line=service(data,dir);
    const [near,mid,far]=model.service ? [0,1,2].map(l=>model.service(dir,l)) :
      [model.build(),model.mid(),model.lod()];
    for(let i=0;i<5;i++) {
      const g=new T.Group();
      g.name='Red Line '+dir+' '+i;
      g.add(near.clone(),mid.clone(),far.clone());
      root.add(g);
      moving.push({g,dir,line,offset:line.period*(i+(dir>0 ? .43 : .13))/5});
    }
  }
  ctx.scene.add(root);
  const eye=new T.Vector3(), view=ctx.quality?.view??900;
  let clock=0;
  function update(dt,pos){
    clock+=dt;
    root.worldToLocal(eye.copy(pos));
    for(const {g,z,r} of fixed)g.visible=Math.hypot(eye.x,eye.z-z)<view+r+12;
    for(const {g,dir,line,offset} of moving){
      const z=line.sample(clock+offset), {x,y}=path.at(z,dir);
      const d=Math.hypot(eye.x-x,eye.z-z);
      g.visible=d<view && z<3652;
      if(!g.visible)continue;
      const front=path.at(z+dir*6,dir), back=path.at(z-dir*6,dir);
      g.position.set(x,y+.03,z);
      g.rotation.set(-Math.atan2(front.y-back.y,12),Math.atan2(front.x-back.x,dir*12),0,'YXZ');
      const level=d<70?0:d<220?1:2;
      g.children.forEach((o,i)=>{o.visible=i===level;});
      g.updateMatrixWorld(true);
    }
  }
  return {root,update,dispose(){
    root.removeFromParent();
    const geometries=new Set(), materials=new Set();
    root.traverse(o=>{
      if(!o.isMesh)return;
      geometries.add(o.geometry);
      if(o.name.startsWith('sign|')||o.name.startsWith('redLine'))materials.add(o.material);
    });
    for(const m of materials)m.dispose();
    for(const g of geometries)g.dispose();
  }};
}
