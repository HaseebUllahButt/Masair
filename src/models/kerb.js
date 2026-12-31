// Unoccupied vehicles. City places them with the same batch as moving traffic.
// The old cars and the Bolan are empty already and use their original shapes.
import * as T from 'three';
import { kit, entry } from './kit.js';
import { transport, trim, tyre, silver, windowTint } from './vehicle.js';
import { bikes, bike } from './bikes.js';
import { crowd, parcels, scooter, distant } from './crowd.js';
import { workingVan } from './cars.js';
import { crates, truck } from './goods.js';
import { cart } from './carts.js';
import { backs } from './rickshaw-backs.js';

function van(id,low) {
  return workingVan(id,true,k=>{
    if(id==='ravi')crates(k,low);
    if(low)return;
    // The wagon waits with its sliding door open.
    const {box,rod}=k;
    if(id==='hiace'){
      box(.949,1.149,.233,.056,1.703,1.202,tyre);
      box(.979,.346,.233,.143,.074,1.205,silver);
      box(.965,1.213,-.958,.102,1.616,1.146,0xd4d4ce);
      box(1.021,1.554,-.958,.012,.655,1.017,windowTint);
      box(1.03,1.126,-.527,.021,.055,.139,trim);
      for(const z of [-.315,.781])rod([.998,.397,z],[.998,1.923,z],.019,silver,6);
    }
    const w=id==='hiace'?.94:.6975, l=id==='hiace'?2.69:1.615;
    for(const s of [-1,1]){
      box(s*(w-.025),1.18,l-.75,.07,.164,.107,trim);
      box(s*(w-.025),1.18,l-.807,.059,.151,.012,silver);
      rod([s*.021,1.06,l-.061],[s*w*.58,1.13,l-.132],.012,trim,5);
    }
  },!low);
}

// Parked wheels need no pivots. A fixed tyre and hub keep long rows inexpensive.
function bake(group,width,height,length) {
  const k=kit();
  group.updateMatrixWorld(true);
  for(const part of group.children){
    const g=part.geometry;
    if(part.name.startsWith('wheel_')){
      const {x,y:r,z}=part.position;
      g.computeBoundingBox();
      const half=g.boundingBox.max.x;
      const disc=(radius,w,c,n)=>k.rod([x-w,r,z],[x+w,r,z],radius,c,n);
      if(half<.055){
        k.geo(new T.TorusGeometry(r-.038,.038,4,16).rotateY(Math.PI/2).translate(x,r,z),tyre);
        for(let i=0;i<5;i++){
          const a=i*Math.PI/5,dy=(r-.042)*Math.cos(a),dz=(r-.042)*Math.sin(a);
          k.rod([x,r-dy,z-dz],[x,r+dy,z+dz],.009,silver,3);
        }
        disc(r*.235,half,silver,8);
      }else{
        disc(r,half*.90,tyre,16);
        disc(r*.59,half*.93,silver,12);
        disc(r*.28,half*.97,trim,8);
      }
    }else{
      g.applyMatrix4(part.matrixWorld);
      k.geo(g,g.attributes.color,part.name==='glass'||/^(back|plate)\d$/.test(part.name)?part.name:'body'); // the backs of a rickshaw stay apart: each shows one of them
    }
  }
  const out=k.finish();
  const size=new T.Box3().setFromObject(out).getSize(new T.Vector3());
  for(const p of out.children)p.geometry.scale(Math.min(1,width/size.x),Math.min(1,height/size.y),Math.min(1,length/size.z));
  return out;
}

function autoFar(paint){
  const {box,rod,quad,finish}=kit(paint);
  backs(quad,'far');
  box(0,.647,-.894,1.32,.574,.88,paint);
  box(0,1.354,-.975,1.32,.841,.733,0x164198);
  box(0,1.743,-.234,1.33,.144,2.212,0x164198);
  box(0,.749,.922,1.243,.712,.233,paint);
  box(0,1.39,.922,1.22,.61,.036,windowTint,0,'body',-.193);
  box(0,.407,0,1.3,.091,1.967,paint);
  for(const s of [-1,1])rod([s*.538,.247,-.84],[s*.677,.247,-.84],.247,tyre,5);
  rod([-.065,.264,.96],[.065,.264,.96],.264,tyre,6);
  return finish();
}

function place(id,make,h) {
  const {width:w,height,length:l,paint}= (crowd[id]??bikes[id]).meta;
  h??=height;
  const base=transport(w,h,l,make,paint);
  const still=low=>bake(low?base.mid():base.fleet(),w,h,l);
  const far=()=>bake(id==='auto'?autoFar(paint):distant(id,w,h,l,paint,true),w,h,l);
  const model=entry(w,h,l,()=>still(false),far);
  model.meta.paint=paint;
  model.mid=entry(w,h,l,()=>still(true)).build;
  model.parked=true;
  return model;
}
export const KERB={
  'park-auto':place('auto',low=>bike(low,'auto','solo',null,true)),
  'park-raviLoad':place('raviLoad',low=>van('ravi',low)),
  'park-hiaceDoor':place('hiaceDoor',low=>van('hiace',low)),
  'park-shehzore':place('shehzore',low=>truck(low,false)),
  'park-tanker':place('tanker',low=>truck(low,true)),
  'park-donkey':place('donkey',low=>cart(low,true,true)),
  'park-handcart':place('handcart',low=>cart(low,false,true),1.21),
  'park-qingqiFull':place('qingqiFull',low=>bike(low,'qingqi','solo',null,true)),
  'park-family':place('family',low=>bike(low,'cd70','solo',null,true),1.30),
  'park-bikeLoad':place('bikeLoad',low=>bike(low,'cd70','solo',parcels,true)),
  'park-scooter':place('scooter',low=>bike(low,'cd70','scooter',scooter,true),1.22),
  'park-delivery':place('delivery',low=>bike(low,'delivery','solo',null,true),1.35),
};
