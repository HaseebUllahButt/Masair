// Cloth drapes over the saddle and falls on either side of the tank.
import * as T from 'three';
import { silver, trim, tyre } from './vehicle.js';

export const trousers = 0x263955;

export function kurta(k, low, z, cloth) {
  for (const s of [-1,1]) {
    const p = (x,y,v) => [s*x,y,z+v];
    const a=p(0.144,0.962,-0.059), b=p(0.144,0.937,0.105);
    const c=p(0.237,0.78,0.337), d=p(0.247,0.617,0.304);
    const e=p(0.218,0.553,0.109), f=p(0.17,0.645,-0.122);
    const g=p(0.226,0.733,0.098);
    k.quad(a,b,g,f,cloth);
    k.quad(b,c,d,g,cloth);
    k.quad(f,g,d,e,cloth);
    k.quad(b,p(0.04,0.927,0.064),p(0.132,0.777,0.333),c,cloth);
    if (!low) {
      k.quad(a,f,p(0.013,0.731,-0.146),p(0.013,0.954,-0.106),cloth);
      k.quad(g,p(0.236,0.736,0.119),p(0.227,0.553,0.121),e,cloth);
      k.rod(p(0.123,1.295,-0.027),p(0.109,1.267,-0.035),0.009,cloth,4);
    }
  }
}

export function pillion(k,low,z,small,cloth) {
  const {geo,rod,box} = k, f = small ? 0.81 : 1;
  const p = (x,y,d) => [x*f,0.798+y*f,z+d*f];
  const oval = (x,y,d,w,h,l,c) => geo(new T.SphereGeometry(1,low?4:6,low?2:4)
    .scale(f*w,f*h,f*l).translate(...p(x,y,d)),c);
  const limb = (a,b,r,end,color=cloth) => rod(p(...a),p(...b),f*r,color,low?3:5,'body',f*end);
  geo(new T.CylinderGeometry(0.168,0.175,0.552,low?3:8)
    .scale(f,f,0.746*f).rotateX(0.09).translate(...p(0,0.202,0.012)),cloth);
  const skin=0x985e3f;
  oval(0,0.683,0.093,0.099,0.136,0.116,skin);
  if (!low) {
    oval(0,0.448,0.031,0.217,0.116,0.136,cloth);
    limb([0,0.474,0.063],[0,0.624,0.084],0.067,0.056,skin);
    oval(0,0.744,0.062,0.106,0.094,0.122,0x241e1d);
  } else box(...p(0,0.776,0.082),0.19*f,0.081*f,0.19*f,tyre);
  for(const s of [-1,1]) {
    limb([s*0.095,0.045,0],[s*0.203,-0.096,0.243],0.099,0.09,trousers);
    limb([s*0.203,-0.096,0.243],[s*0.205,-0.379,0.143],0.094,0.059,trousers);
    limb([s*0.161,0.452,0.018],[s*0.217,0.177,0.121],0.073,0.057);
    if(!low) {
      limb([s*0.217,0.177,0.121],[s*0.179,0.233,0.303],0.06,0.044);
      oval(s*0.172,0.23,0.314,0.046,0.04,0.071,skin);
      oval(s*0.208,-0.389,0.19,0.059,0.044,0.113,tyre);
    }
  }
}

export function milkCan(k,low) {
  // Spun aluminium can, narrow neck, pressed lid, handles and tie-downs.
  const {rod,box}=k, z=-0.57;
  const ring=(a,b,r,t,c)=>rod([0,a,z],[0,b,z],r,c,low?6:12,'body',t);
  ring(0.803,1.18,0.171,0.171,silver);
  ring(1.18,1.269,0.171,0.093,silver);
  ring(1.269,1.326,0.101,0.101,trim);
  if (low) return;
  ring(1.318,1.339,0.119,0.119,silver);
  ring(0.809,0.836,0.176,0.176,trim);
  ring(1.156,1.174,0.174,0.174,0xe4e4db);
  box(0,1.35,z,0.099,0.024,0.023,tyre);
  for(const s of [-1,1]){
    box(s*0.186,1.143,z,0.064,0.018,0.064,trim);
    rod([s*0.216,1.144,z],[s*0.219,1.063,z],0.011,trim,5);
    rod([s*0.219,1.063,z],[s*0.159,1.052,z],0.011,trim,5);
    rod([s*0.117,0.696,z-0.167],[s*0.201,1.136,z],0.01,0x674120,5);
  }
}
