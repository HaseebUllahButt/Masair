import * as T from 'three';
import { entry, kit } from './kit.js';
const metal = 0x838886,
  iron = 0x3d4748,
  gold = 0xdfa639;
function lamp() {
  const { box, rod, finish } = kit();
  box(0, 0.34, 0, 0.53, 0.68, 0.53, 0xeaebeb, 0.036, 'concrete');
  rod([0, 0.67, 0], [0, 10.42, 0], 0.116, metal, 10, 'body', 0.058);
  rod([0, 0.67, 0], [0, 1.82, 0], 0.149, iron);
  for (let i = 0; i < 3; i++) rod([0, 1.05 + i * 0.21, 0], [0, 1.133 + i * 0.21, 0], 0.154, gold, 10);
  box(0, 2.078, 0.093, 0.135, 0.311, 0.051, 0x585e5a, 0.017);
  for (const s of [-1, 1]) {
    for (const d of [-1, 1]) rod([s * 0.187, 0.671, d * 0.187], [s * 0.187, 0.807, d * 0.187], 0.036, iron, 6);
    for (let j = 0; j < 6; j++) box(s * (2.236 + j * 0.076), 11.102, 0, 0.033, 0.018, 0.221, metal);

    for (const y of [9.04, 9.93]) {
      let a = [0, y, 0];
      for (let i = 1; i <= 7; i++) {
        const t = i / 7,
          b = [s * 2.38 * t, y + (11.03 - y) * (1 - (1 - t) ** 1.76), 0];
        rod(a, b, y < 9.5 ? 0.035 : 0.047, metal, 6);
        a = b;
      }
    }
    box(s * 2.48, 11.03, 0, 0.791, 0.149, 0.334, iron, 0.066, 'body', 0, 0, s * 0.054);
    box(s * 2.49, 10.956, 0, 0.584, 0.042, 0.242, 0xfdf0bd, 0.02);
    rod([0, 10.39, 0], [s * 1.09, 10.54, 0], 0.025, metal, 5);
  }
  return finish();
}
function kerb() {
  const k = kit();
  for (let i = 0; i < 8; i++)
    k.box(0, 0.113, i * 0.5 - 1.75, 0.27, 0.226, 0.498, i % 2 ? 0xffc531 : 0x282728, 0.021, 'concrete');
  return k.finish();
}
function fence() {
  const { rod, box, geo, finish } = kit();
  box(0, 0.118, 0, 0.98, 0.236, 4, 0xbeb8a4, 0.032, 'concrete');
  box(0,.244,0,.89,.027,4,0x654934);
  for(const side of [-1,1]){
    box(side*.46,.265,0,.06,.062,4,0xd6c8a3);
    for(let j=0;j<8;j++)box(side*.491,.105,j*.5-1.75,.012,.197,.493,j%2?0xdba327:0x35332d);
  }
  rod([0, 0.228, 2], [0, 1.83, 2], 0.035, iron, 6);
  rod([0, 1.79, 2], [0, 1.939, 2], 0.057, gold, 6, 'body', 0.006);
  for (let j = 0; j < 2; j++) {
    const z = -2 + 2 * j;
    rod([0, 0.228, z], [0, 1.83, z], 0.035, iron, 6);
    rod([0, 1.79, z], [0, 1.939, z], 0.057, gold, 6, 'body', 0.006);
    box(0, 0.356, z + 1, 0.047, 0.048, 2, iron);
    const height = (t) => 1.48 + 1.05 * (t - 0.5) ** 2;
    for (let i = 0; i < 14; i++) {
      const t = i / 14,
        a = z + 2 * t;
      rod([0, 0.352, a], [0, height(t) + 0.065, a], 0.013, iron, 5);
      rod([0, height(t), a], [0, height(t + 1 / 14), a + 1 / 7], 0.024, iron, 5);
    }
    for (let i = 0; i < 14; i++) {
      const g = new T.IcosahedronGeometry(1, 0);
      const r = 0.184 + 0.048 * Math.sin(i * 2.31);
      geo(
        g
          .scale(r, r * 1.4, r * 1.6)
          .rotateY(i)
          .translate(i % 2 ? 0.25 : -0.25, 0.36 + r * 0.25, z + 0.194 + i * 0.124),
        [0x567128, 0x456724, 0x758431, 0x2f5324][i % 4],
      );
    }
  }
  return finish();
}
// Folded lance-shaped leaves. Each blade bends down past the central rib.
function crown(k,x,y,z,r,h,n){
  for(let j=0;j<n;j++){
    const a=j*2.4, dx=Math.sin(a), dz=Math.cos(a), t=(j+.5)/n;
    const point=(d,v,w)=>[x+r*(dx*d+dz*w),y+h*v,z+r*(dz*d-dx*w)];
    const palm=n>30, width=palm?.046:.115;
    const tip=point(.94-.67*t,palm?1.07*t-.13:1.35*t-.48,0),base=point(0,0,0);
    const l=point(.48-.31*t,.24+.44*t,-width),right=point(.48-.31*t,.24+.44*t,width);
    const mid=point(.5-.31*t,.3+.44*t,0);
    k.quad(l,tip,mid,base,[0x536039,0x818145,0x606731][j%3]);
    k.quad(mid,tip,right,base,[0x38462a,0x595e36,0x354329][j%3]);
  }
}
function hedge(){
  const k=kit();
  // Committee Chowk, July 2026: woody stems with small crowns above the
  // dirt, with a clump of sword leaves between the shrubs.
  const greens=[0x43502d,0x64723d,0x899057,0x5a6838,0x626d45];
  for(const [i,z,h] of [[0,-1.46,.68],[1,-.22,.51],[2,.43,.76],[3,1.61,.47]]){
    const x=.055*Math.sin(4*i), trunk=0x786547;
    k.rod([x,0,z],[x+.025,h*.74,z],.021,trunk,4,'body',.009);
    for(let j=0;j<8;j++){
      const a=i*1.37+j*2.4, dx=Math.cos(a),dz=Math.sin(a);
      const reach=.12+.112*Math.sin(j*2.2+i)**2;
      const point=(r,y,w)=>[x+dx*r-dz*w,y,z+dz*r+dx*w];
      const y=h*(.47+.055*j);
      k.quad(point(0,y*.46,-.013),point(0,y*.46,.013),point(reach,y,.005),point(reach,y,-.005),trunk);
      for(const sign of [-1,1]){
        const c=greens[(i+j+sign+1)%5],w=sign*.09;
        k.quad(point(reach*.4,y-.09,0),point(reach*.85,y+.046,w-.076),
          point(reach+.035,y+.1,w),point(reach*.88,y-.055,w+.065),c);
      }
    }
  }
  for(let j=0;j<16;j++){
    const a=j*2.4,dx=Math.cos(a),dz=Math.sin(a);
    const point=(d,t,w)=>[dx*d-dz*w,t,-.93+dz*d+dx*w];
    const y=.44+.14*Math.sin(a*1.6),r=.32-.19*j/16;
    k.quad(point(0,.02,0),point(r*.48,y*.95,-.05),point(r,y-.10,0),point(r*.47,y*.84,.05),greens[j%5]);
  }
  return k.finish();
}
function planter(){
  const k=kit(),clay=0xc08f79;
  k.rod([0,0,0],[0,.74,0],.395,clay,24,'body',.466);
  k.rod([0,.72,0],[0,.82,0],.49,0xd3a48a,24);
  k.rod([0,.82,0],[0,.83,0],.436,0x544031,24);
  for(let i=0;i<24;i++){
    const x=Math.sin(i*Math.PI/12),z=Math.cos(i*Math.PI/12);
    k.rod([x*.39,.04,z*.39],[x*.46,.73,z*.46],.027,0xd3a790,5);
  }
  for(const [x,y,z] of [[-.12,1.91,.04],[.08,1.45,-.12],[.14,2.22,.09]]){
    k.rod([0,.81,0],[x,y,z],.043,0x765237,6,'body',.028);
    crown(k,x,y,z,.39,.69,53);
  }
  return k.finish();
}
export const median = {
  hedge: entry(.8, .8, 4, hedge),
  lamp: entry(5.76, 11.12, 0.53, lamp),
  kerb: entry(0.27, 0.226, 4, kerb),
  fence: entry(0.98, 1.94, 4, fence),
  planter: entry(1.04, 2.88, 1.04, planter),
};
