import * as T from 'three';
import { vehicle, silver, trim, tyre, red, windowTint } from './vehicle.js';

const cream=0xe4e5df, sky=0x488cb6, gold=0xe6a629;
const wood=[0xab8049,0xc09a5f,0xa88e62,0xb58c4d], sides=[-1,1];
export function crates(k,low) {
  const {box,rod}=k;
  // Staggered top row. Wooden battens across the stacks and ropes over the load.
  for(let j=0;j<4;j++) {
    const y=.822+j*.329, n=j===3?2:3;
    if(low) box(0,y,-.716,1.226,.322,n*.497,wood[j]);
    else {
      for(let i=0;i<n;i++)for(const s of sides){
        const z=-.716+(i-(n-1)*.5)*.498;
        box(s*.308,y,z,.603,.319,.487,wood[(i+j+(s+1))%4]);
        box(s*.615,y,z,.012,.081,.198,(i+j)%2?0x527964:0x8c4222);
      }
      for(const s of sides) {
        box(s*.62,y+.108,-.716,.018,.034,n*.494,0xe0bc78);
        box(0,y+.108,-.716+s*n*.25,1.23,.036,.021,0xd4ad69);
      }
    }
  }
  if (!low) for(const s of sides) {
    const z=-.716+s*.39;
    rod([-.632,1.995,z],[.632,1.995,z],.013,trim,5);
    for(const d of sides) rod([d*.632,1.995,z],[d*.679,.986,z+s*.16],.014,trim,5);
  }
}

export function conductor(k,low) {
  const {box,rod,geo}=k, cloth=0x72a8aa, skin=0x955c3d, blue=0x293b58;
  // Left sliding door. The shadow of the entrance slopes in at the roof.
  box(.968,1.149,.233,.056,1.703,1.202,tyre);
  box(1.006,.346,.233,.194,.074,1.205,silver);
  const limb=(a,b,r,c,end=r)=>rod(a,b,r,c,low?3:6,'body',end);
  limb([1.0,1.073,.185],[1.00,1.577,.269],.166,cloth,.193);
  geo(new T.SphereGeometry(1,low?5:9,low?3:6).scale(.113,.151,.117).translate(1.087,1.734,.319),skin);
  if (!low) {
    geo(new T.SphereGeometry(1,8,4).scale(.118,.083,.124).translate(1.074,1.829,.308),tyre);
    box(.992,1.213,-.958,.102,1.616,1.146,0xd4d4ce);
    box(1.049,1.554,-.958,.012,.655,1.017,windowTint);
    box(1.058,1.126,-.527,.021,.055,.139,trim);
    for(const s of sides) {
      const z=.22+s*.128;
      limb([1.033,1.113,z],[1.065,.717,z+.042],.094,blue,.084);
      limb([1.065,.717,z+.042],[1.035,.444,z],.089,blue,.057);
      box(1.077,.42,z,.201,.066,.11,trim);
      const rail=.229+s*.549;
      limb([1.015,.397,rail],[1.015,1.923,rail],.019,silver);
      limb([1.056,1.506,.24+s*.15],[1.084,1.376,.24+s*.322],.064,cloth);
      limb([1.084,1.376,.24+s*.322],[1.024,1.536,rail],.052,cloth,.043);
      box(1.026,1.536,rail,.082,.095,.085,skin);
    }
  }else box(1.022,.745,.195,.153,.739,.27,blue);
}

function tank(k,low) {
  const {box,rod,geo}=k;
  const ring=(z,len,r,col)=>rod([0,1.814,z-len/2],[0,1.814,z+len/2],r,col,low?10:28);
  ring(-1.079,3.892,.921,sky);
  for (const s of sides) {
    if(low) continue;
    geo(new T.SphereGeometry(1,14,8).scale(.919,.916,.153).translate(0,1.814,-1.079+s*1.942),sky);
    for (const z of [-2.38,.211])box(s*.92,1.292,z,.085,.654,.097,trim);
    box(s*.918,1.806,-1.064,.017,.136,3.806,cream);
    box(s*.921,1.654,-1.064,.016,.038,3.806,gold);
    rod([s*.94,1.015,-2.91],[s*.94,1.015,.793],.094,0x27464e,10);
    for (const z of [-2.42,-.88,.34])rod([s*.94,1.015,z],[s*.94,1.015,z+.056],.102,silver);
  }
  rod([0,2.68,-.932],[0,2.861,-.932],.323,trim,low?6:16);
  if(low)return;
  for (const z of [-2.972,-2.391,-1.047,.218,.82])ring(z,.043,.933,0x356787);
  rod([0,2.858,-.932],[0,2.898,-.932],.347,sky,16);
  for(const x of [.385,.761])rod([x,.632,-3.128],[x,2.678,-2.976],.032,silver);
  for(let j=0;j<7;j++){
    const z=-3.116+.02*j;
    rod([.379,.811+j*.27,z],[.765,.811+j*.27,z],.022,silver,6);
  }
  rod([-.346,1.248,-2.938],[-.346,1.248,-3.144],.094,trim);
  rod([-.346,1.272,-3.144],[-.346,.794,-3.144],.078,silver);
  box(-.346,1.367,-3.142,.313,.031,.042,red);
}

function freight(k,low) {
  const {box,rod}=k;
  box(0,.846,-.938,1.807,.117,3.173,trim);
  box(0,1.168,-2.493,1.788,.515,.063,cream);
  for (const s of sides) {
    box(s*.871,1.168,-.936,.059,.528,3.061,cream);
    box(s*.873,1.456,-.926,.064,.064,3.118,sky);
    if(low)continue;
    for(let j=0;j<6;j++){
      const z=-2.455+j*.604;
      box(s*.886,1.371,z,.055,1.016,.054,sky);
      box(s*.917,1.202,z,.012,.226,.049,red);
    }
    for(const y of [1.641,1.844])box(s*.884,y,-.937,.041,.043,3.084,cream);
    box(s*.906,1.077,-.939,.011,.098,3.075,gold);
    box(s*.899,1.604,.558,.051,1.618,.057,trim);
  }
  for(let j=0;j<3;j++){
    const y=1.158+j*.496;
    if(low)box(0,y,-.938,1.608,.493,2.944,wood[j]);
    else for(let i=0;i<4;i++)for(const s of sides){
      const z=-2.038+i*.733;
      box(s*.403,y,z,.791,.487,.719,wood[(j+i)%4]);
      for (const d of sides)box(s*.802,y,z+d*.275,.024,.479,.055,0xd8ae79);
      if(!i) {
        box(s*.403,y,-2.401,.744,.048,.013,0xdbbe8e);
        box(s*.403,y+.109,-2.404,.205,.097,.011,0x486551);
      }
    }
  }
  if(!low) {
    box(0,2.394,.558,1.798,.055,.055,trim);
    for(const z of [-2.183,-1.067,.13]){
      rod([-.835,2.41,z],[.835,2.41,z],.021,trim,5);
      for(const s of sides)rod([s*.835,2.41,z],[s*.907,1.432,z-.197],.017,trim,5);
    }
    for(const y of [1.531,1.778])box(0,y,-2.464,1.728,.045,.045,sky);
  }
}

export function truck(low,water) {
  const k=vehicle(low,cream), {box,rod,wheel,lights}=k;
  const w=water?1.022:.864, front=water?3.142:2.504, back=water?-3.05:-2.479;
  const r=water?.402:.331, axle=front-(water?1.009:.874), cab=water?2.024:1.812;
  const base=water?.73:.59, h=water?2.632:2.027, belt=base+(h-base)*.477;
  const block=(x,y,z,b,t,l,c,radius=0,a=0)=>box(x,y,z,b,t,l,c,low?0:radius,'body',a);
  box(0,base-.168,(front+back)/2,1.371,.262,front-back-.164,trim);
  block(0,(base+belt)/2,front-cab/2,w*2,belt-base+.104,cab,cream,.104);
  block(0,h-.064,front-cab/2-.12,w*1.911,.128,cab-.184,cream,.059);
  const dz=water?.277:.223, angle=-Math.atan2(dz,h-belt);
  block(0,(belt+h)/2,front-dz*.5-.044,w*1.839,h-belt-.046,.07,windowTint,.021,angle);
  box(0,(belt+h)/2,front-cab+.04,1.86*w,h-belt,.085,cream);
  block(0,base-.131,front-.061,w*2,.213,.213,water?trim:silver,.064);
  box(0,base+.207,front+.008,w*.943,.245,.029,trim);
  box(0,base-.124,front+.056,.388,.132,.018,0xe2dbb5);
  box(0,.411,back,1.941*w,.147,.111,trim);
  for(const s of sides){
    const x=s*w;
    for(const z of [axle,back+(water?1.223:1.05)]) {
      wheel(s*(w-.109),z,r,water?.228:.188);
      if(!low) {
        box(s*(w-.079),r*2+.06,z,.234,.081,.925,trim);
        box(s*(w-.103),r*.776,z-r-.083,.221,.376,.043,tyre);
      }
    }
    const glass=low?windowTint:0x374c56;
    k.quad([x*.972,belt,front-.093],[x*.933,h-.087,front-dz-.076],
           [x*.924,h-.087,front-cab+.094],[x*.967,belt,front-cab+.094],glass);
    rod([x*.95,belt,front-.057],[x*.911,h-.055,front-dz-.048],.063,cream,low?3:7);
    box(x*.939,(belt+h)/2,front-cab+.084,.109,h-belt,.112,cream);
    lights(s*w*.726,base+.211,front+.009,.302,.207);
    lights(s*w*.717,.531,back-.035,.316,.138,true);
    if(low)continue;
    rod([x*.976,belt+.013,front-.217],[x*1.017,belt+.196,front-.195],.019,trim);
    block(x*1.018,belt+.263,front-.184,.073,.208,.143,trim,.024);
    box(x*1.005,belt-.126,front-cab+.319,.023,.054,.194,trim);
    box(x*1.006,belt-.249,front-cab/2,.021,.039,cab-.216,sky);
    box(x*.83,base+.382,front+.011,.178,.052,.022,gold);
    rod([x*.037,belt+.065,front-.018],[x*.638,belt+.113,front-.027],.014,tyre);
    for(let j=0;j<4;j++)box(s*(.102+j*.168),.41,back-.06,.125,.061,.013,j%2?red:cream);
  }
  if(!low) for(let j=0;j<4;j++) box(0,base+.116+j*.058,front+.028,w*.882,.025,.021,silver);
  if(water)tank(k,low);else freight(k,low);
  return k.finish();
}
