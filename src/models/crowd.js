// Local traffic. Register the shapes here. The road decides where they can go.
import * as T from 'three';
import { entry, kit } from './kit.js';
import { transport, trim, tyre, silver, windowTint } from './vehicle.js';
import { bike } from './bikes.js';
import { workingVan } from './cars.js';
import { truck, crates, conductor } from './goods.js';
import { cart } from './carts.js';

const dark = 0x16171b, teal = 0x187771, sack = 0xd4cdb1, steel = 0x61879b;
const apron = 0x96395e, skin = 0x985c3b;
function wrap(k, low) {
  // Shawl around the rear passenger. Keep the child's face clear.
  const p = (x,y,z) => [x,y,z-0.635];
  for (const s of [-1,1]) {
    k.quad(p(0,1.51,0),p(s*.12,1.48,.06),p(s*.21,1.16,.01),p(0,1.13,-.16),apron);
    k.quad(p(0,1.13,-.16),p(s*.21,1.16,.01),p(s*.16,.79,.02),p(0,.77,-.15),apron);
    if (!low) k.rod(p(0,1.13,-.16),p(s*.21,1.16,.01),.009,0xeab875,4);
  }
  k.geo(new T.SphereGeometry(1,low?5:9,low?3:6).scale(.117,.132,.12).translate(0,1.509,-.599),apron);
}

export function parcels(k,low) {
  const {box,rod}=k;
  box(0,.82,-.58,.947,.041,.673,trim);
  // Woven bales narrow toward the top.
  for (let j=0;j<3;j++) {
    const w=.937-j*.062, y=.969+j*.258;
    box(0,y,-.58,w,.26,.656,j===1?0x94aaa6:sack,low?0:.084);
    if (!low) for (const s of [-1,1]) {
      box(s*(w/2+.002),y,-.58,.007,.032,.507,0x6c848e);
      box(s*.21,y,-.912,.052,.063,.01,0x658e69);
    }
  }
  if (!low) {
    for (const s of [-1,1]) {
      const x=s*.315;
      rod([x,.77,-.938],[-x,1.633,-.938],.016,0x92411b,6);
      rod([x,1.633,-.938],[x,1.633,-.254],.016,0x92411b,6);
      rod([x,1.633,-.254],[x,.823,-.24],.016,0x92411b,6);
      rod([s*.474,.82,-.644],[s*.393,1.641,-.571],.013,trim,5);
    }
    rod([-.393,1.641,-.571],[.393,1.641,-.571],.013,trim,5);
  }
}

function riders(k,low) {
  // A pair on the rear bench, with feet on the projecting step.
  const {rod,box,geo}=k;
  for (const s of [-1,1]) {
    const shirt=s===1?0x5d8293:0xe5dcc2, x=s*.272;
    const line=(a,b,r,c,e=r)=>rod([a[0]+x,a[1],a[2]],[b[0]+x,b[1],b[2]],r,c,low?3:6,'body',e);
    const oval=(y,z,a,b,d,c)=>geo(new T.SphereGeometry(1,low?4:5,low?2:3).scale(a,b,d).translate(x,y,z),c);
    line([0,.743,-.987],[0,1.249,-1.052],.156,shirt,.18);
    oval(1.417,-1.075,.108,.154,.124,skin);
    if (low) continue;
    oval(1.508,-1.054,.115,.081,.124,s>0?tyre:0xd9d4c1);
    oval(1.244,-1.05,.222,.089,.141,shirt);

    for(const d of [-1,1]){
      line([d*.08,.835,-.99],[d*.113,.79,-1.336],.106,0x394758,.095);
      line([d*.113,.79,-1.336],[d*.112,.478,-1.367],.092,0x394758,.067);
      line([d*.161,1.223,-1.05],[d*.208,.993,-1.184],.064,shirt);
      line([d*.208,.993,-1.184],[d*.094,.91,-1.317],.065,shirt,.043);
      box(x+d*.094,.91,-1.326,.084,.058,.087,skin);
      box(x+d*.112,.465,-1.408,.125,.074,.217,tyre);
    }
  }
}

export function scooter(k,low) {
  const {wheel,box,rod,lights}=k;
  const shell=(x,y,z,w,h,l,c,r=0,a=0)=>box(x,y,z,w,h,l,c,low?0:r,'body',a);
  for(const z of [-.566,.598]) wheel(0,z,.241,.111);
  shell(0,.215,-.002,.412,.123,.947,dark,.045);
  shell(0,.299,.082,.395,.055,.54,tyre);
  shell(0,.511,-.409,.449,.349,.792,dark,.113,.107);
  shell(0,.69,-.374,.427,.143,.805,tyre,.068,.05);
  shell(0,.609,.433,.422,.745,.148,dark,.07,-.217);
  shell(0,.952,.354,.452,.17,.212,dark,.065,-.126);
  shell(0,.511,.592,.181,.072,.457,dark,.034);
  lights(0,.945,.463,.279,.093,false,-.128);
  lights(0,.615,-.819,.286,.074,true);
  rod([-.311,.955,.25],[.311,.955,.25],.024,tyre,low?4:8);
  for(const s of [-1,1]) {
    rod([s*.085,.241,.598],[s*.085,.797,.381],.032,silver,low?3:8);
    if (low) continue;
    rod([s*.24,.985,.304],[s*.289,1.144,.341],.009,trim,6);
    shell(s*.289,1.155,.341,.121,.081,.043,tyre,.019);
    shell(s*.225,.52,-.462,.009,.038,.516,0x599ca8,0,.128);
    shell(s*.175,.625,.507,.026,.39,.014,silver,0,-.217);
    rod([s*.128,.226,-.575],[s*.128,.528,-.331],.03,silver);
  }
}

// At street-block distance the roof, load and wheel spacing carry the silhouette.
export function distant(id,w,h,l,paint,parked=false) {
  const {box,rod,finish}=kit(paint);
  const bike=['family','bikeLoad','scooter','delivery'].includes(id);
  const push=id==='handcart', animal=id==='donkey', bus=id==='qingqiFull';
  const wheels=(z,r,width)=>rod([-width,r,z],[width,r,z],r,tyre,4);
  if(bike || bus) {
    const z=bus?.57:0;
    box(0,.553,z,.336,.345,1.146,paint);
    if(!parked){
      box(0,1.08,z-.12,.355,.544,.291,steel);
      box(0,1.493,z,.256,.283,.274,trim);
    } else box(0,.873,z+.32,.081,.438,.118,trim);
    wheels(z+.601,.288,.067);
    wheels(bus?-1.03:-.6,.286,bus?.675:.067);
    if(bus){
      box(0,.732,-.709,1.37,.63,1.54,paint);
      if(parked)for(const side of [-1,1])box(side*.657,1.35,-.784,.036,.83,.84,paint);
      else box(0,1.35,-.784,1.31,.68,.84,steel);
      box(0,1.79,-.36,1.42,.09,2.31,0xe5af21);
    } else if(id==='family') {
      if(!parked)box(0,1.16,-.519,.402,.783,.532,apron);
    } else if(id==='bikeLoad') box(0,1.214,-.565,.921,.767,.66,sack);
    else if(id==='delivery')box(0,1.06,-.596,.518,.49,.473,0xd11960);
    else box(0,.61,.432,.4,.709,.182,paint);
  } else if (push || animal) {
    wheels(push?.356:-1.103,.356,w*.49);
    box(0,.75,push?.335:-1.133,w,.172,1.482,paint);
    box(0,1.01,push?.32:-1.104,w*.888,.352,1.26,push?0xe58418:sack);
    if(animal){
      box(0,.928,.88,.477,.524,1.23,0x785e4c);
      box(0,1.25,1.48,.329,.413,.61,0x685344);
      for(const z of [.478,1.282])box(0,.406,z,.254,.812,.13,trim);
    }
    if (parked) return finish();
    box(0,1.104,push?-.74:-.413,.381,.688,.305,steel);
    box(0,1.532,push?-.74:-.413,.233,.243,.24,skin);
    if(push)box(0,.432,-.74,.286,.851,.193,trim);
  } else {
    const van=id==='hiaceDoor', tank=id==='tanker', r=l*.052+.094;
    for(const s of [-1,1])wheels(s*l*.302,r,w*.44);
    box(0,h*.285,0,w*.921,h*.295,l*.959,paint);
    box(0,h*.482,l*.306,w*.936,h*.434,l*.319,paint);
    box(0,h*.66,l*.312,w*.89,h*.231,l*.33,windowTint);
    if(van){
      box(0,1.686,-.682,1.811,.829,3.89,windowTint);
      box(0,2.167,0,1.784,.173,4.655,paint);
    }else if(tank)rod([0,1.804,-3.076],[0,1.804,.788],.936,0x4389b1,8);
    else box(0,h*.626,-l*.208,w*.86,h*.603,l*.531,0xb69058);
  }
  return finish();
}

function street(id,w,h,l,color,make) {
  // The regular vans measure the shell only. Here even the folded mirrors,
  // bumper lips and door step must fit the clearance used by side traffic.
  const makeVan = low => {
    const group=make(low);
    const size=new T.Box3().setFromObject(group).getSize(new T.Vector3());
    const x=Math.min(1,w/size.x), z=Math.min(1,l/size.z);
    for(const part of group.children){
      part.geometry.scale(x,1,z);
      part.position.x*=x;
      part.position.z*=z;
    }
    return group;
  };
  const model=transport(w,h,l,id==='hiaceDoor'||id==='raviLoad'?makeVan:make,color);
  model.lod=entry(w,h,l,()=>distant(id,w,h,l,color)).build;
  return model;
}
export const crowd = {
  raviLoad: street('raviLoad',1.395,2.05,3.23,0xdadfdc,low=>workingVan('ravi',low,crates)),
  shehzore: street('shehzore',1.85,2.48,5.15,0xe4e5df,low=>truck(low,false)),
  tanker: street('tanker',2.25,2.94,6.45,0xe4e5df,low=>truck(low,true)),
  hiaceDoor: street('hiaceDoor',2.06,2.285,5.38,0xd4d4ce,low=>workingVan('hiace',low,conductor)),
  qingqiFull: street('qingqiFull',1.43,1.86,3.14,teal,low=>bike(low,'qingqi','solo',riders)),
  donkey: street('donkey',1.47,1.75,3.85,0x187771,low=>cart(low,true)),
  handcart: street('handcart',1.08,1.77,2.32,0x187771,low=>cart(low,false)),
  family: street('family',.72,1.68,1.9,dark,low=>bike(low,'cd70','three',wrap)),
  bikeLoad: street('bikeLoad',.98,1.83,2.11,dark,low=>bike(low,'cd70','solo',parcels)),
  scooter: street('scooter',.72,1.65,1.84,dark,low=>bike(low,'cd70','scooter',scooter)),
};
