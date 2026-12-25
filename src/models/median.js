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
function hedge() {
  const { geo, box, finish } = kit();
  box(0,.095,0,.68,.19,3.98,0x73553c);
  for(let i=0;i<8;i++){
    const z=i*.49-1.715, h=.22+.045*Math.sin(2.1*i);
    geo(new T.IcosahedronGeometry(1).scale(.38,h,.33).translate(0,.36,z),0x384d24);
    for(const side of [-1,1]){
      const r=.14+.035*Math.cos(i*1.91+side);
      geo(new T.IcosahedronGeometry(1).rotateY(i).scale(.19,r,.27)
        .translate(side*.16,.31+h,z+side*.025),[0x61762c,0x54692e,0x485e2a][(i+side+1)%3]);
    }
  }
  return finish();
}
function planter() {
  const { rod, geo, quad, finish } = kit();
  for (let i = 0; i < 4; i++)
    rod([0, 0.093 + i * 0.099, 0], [0, 0.109 + i * 0.099, 0], 0.293 + i * 0.021, 0xa35c3a, 14);
  for (let i = 0; i < 29; i++) {
    const a = i * 2.4,
      x = 0.291 * Math.cos(a),
      z = 0.291 * Math.sin(a);
    const y = 0.736 + 0.074 * Math.sin(a * 3);
    quad(
      [x * 0.52, 0.591, z * 0.52],
      [x - z * 0.16, y, z + x * 0.16],
      [x * 1.247, y + 0.074, z * 1.247],
      [x + z * 0.16, y, z - x * 0.16],
      i % 2 ? 0x387122 : 0x588831,
    );
  }
  rod([0, 0, 0], [0, 0.54, 0], 0.26, 0xb5694e, 14, 'body', 0.383);
  rod([0, 0.482, 0], [0, 0.58, 0], 0.397, 0xd59b72, 14);
  rod([0, 0.571, 0], [0, 0.592, 0], 0.359, 0x503824, 14);
  for (let i = 0; i < 16; i++) {
    const r = 0.318 * Math.sqrt(i / 16),
      x = r * Math.sin(2.4 * i),
      z = r * Math.cos(2.4 * i),
      y = 0.975 - 0.49 * r + (i % 3) * 0.052;
    geo(
      new T.IcosahedronGeometry(0.122).scale(0.97, 1.67, 1).translate(x, y - 0.143, z),
      [0x356424, 0x54852d, 0x244a1a][i % 3],
    );
    rod([x, 0.577, z], [x, y + 0.039, z], 0.008, 0x50712d, 4);
    geo(new T.IcosahedronGeometry(0.025).translate(x, y + 0.097, z), 0xffdd43);
    geo(new T.IcosahedronGeometry(0.061).translate(x, y + 0.053, z), i % 2 ? 0xf8ad18 : 0xf17814);
  }
  return finish();
}
export const median = {
  hedge: entry(.76, .76, 4, hedge),
  lamp: entry(5.76, 11.12, 0.53, lamp),
  kerb: entry(0.27, 0.226, 4, kerb),
  fence: entry(0.98, 1.94, 4, fence),
  planter: entry(0.8, 1.1, 0.8, planter),
};
