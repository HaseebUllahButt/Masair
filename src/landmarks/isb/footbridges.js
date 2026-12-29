// The map gives the centre line from one footway to the other. The outer
// kerbs are not symmetric about its midpoint. No post goes in the median.
import { L, mat, night } from '../../city/placekit.js';
import { landmark } from './stone.js';

const pier = mat(L.CONCRETE, 0xd3ccbc), coping = mat(L.CONCRETE, 0xe0dacd);
const girder = mat(L.METAL, 0x456475), trim = mat(L.METAL, 0xe5e9e5);
const deck = mat(L.PAVE, 0xb1aa96), line = mat(L.METAL, 0xb0d6fa, night(.41, 5));
const led = mat(L.METAL, 0xfff4d9, night(.95, 4));
const half = 1.12;

// A flat or sloping slab, including its underside as seen from the road.
function slab(F, a, b, y, h, depth, w, material) {
  for (const [d, s] of [[w, 1], [-w, -1]]) {
    const face = [[a,y-depth,d],[b,h-depth,d],[b,h,d],[a,y,d]];
    F.face(s > 0 ? face : face.reverse(), material);
  }
  F.face([[a,y,w],[b,h,w],[b,h,-w],[a,y,-w]], deck);
  F.face([[a,y-depth,-w],[b,h-depth,-w],[b,h-depth,w],[a,y-depth,w]], material, .61);
}

function rail(F, a, b, y, h, lod, span = false) {
  const n = Math.ceil((b-a) / (span ? 1.72 : 1.54));
  for (const side of [-1, 1]) {
    const d = side * (half - .06);
    F.bar([a,y+1.2,d],[b,h+1.2,d],lod === 2 ? .09 : .056, trim);
    if (lod === 2) continue;
    F.bar([a,y+.18,d],[b,h+.18,d],.044, girder);
    for (let i = 0; i < n; i++) {
      const u = a + (b-a)*i/n, v = y + (h-y)*i/n;
      F.bar([u,v,d],[u,v+1.2,d],.05, trim);
      if (!lod) for (let j = 1; j < 7; j++) {
        const x = u + (b-a)*j/(7*n), z = v + (h-y)*j/(7*n);
        F.bar([x,z+.18,d],[x,z+1.16,d],.018, trim);
      }
    }
  }
}

function stair(F, end, ground, lod) {
  const bottom = ground(17.5) + .09;
  if (lod === 2) {
    slab(F,1.7,17.5,0,bottom,.36,half,pier);
    rail(F,1.7,17.5,0,bottom,lod);
    return;
  }
  // Three equal rises. Landings bear on piers at 6.7 and 12.5 metres.
  for (let i = 0; i < 3; i++) {
    const a = 1.7 + i*5.8, b = a + 4.2, y = bottom*i/3, h = bottom*(i+1)/3;
    const n = Math.max(10, Math.ceil((y-h)/.17));
    slab(F,a,b,y-(y-h)/n,h-(y-h)/n,.22,half,pier);
    if (!lod) for (let j = 0; j < n; j++) {
      const v = y+(h-y)*j/n;
      F.box(a+4.2*j/n,a+4.2*(j+1)/n,v-.35,v,-half+.06,half-.06,coping,'lu');
    }
    rail(F,a,b,y,h,lod);
    if (i === 2) break;
    const p = b+.8;
    F.box(b,b+1.6,h-.38,h,-half,half,pier,'lr');
    F.box(p-.28,p+.28,ground(p)-.4,h-.38,-.7,.7,pier,'ut');
    rail(F,b,b+1.6,h,h,lod);
  }
  // The footpath continues out to the surveyed end of the crossing.
  const n = Math.ceil((end-17.5)/1.5);
  let y = bottom;
  for (let i = 0; i < n; i++) {
    const a = 17.5+(end-17.5)*i/n, b = 17.5+(end-17.5)*(i+1)/n;
    const h = ground(b)+.085;
    slab(F,a,b,y,h,.42,1.02,pier);
    y = h;
  }
}

function crossing(id, x, z, angle, width, left, right) {
  const a = angle*Math.PI/180;
  function foundation(F, height, pavement) {
    F.land = height;
    let top = -Infinity;
    for (let u = left; u <= right; u += 1) for (const d of [-half,0,half]) {
      const [x,,z] = F.at(u,0,d-half);
      top = Math.max(top, pavement(x,z) ?? -Infinity);
    }
    F.o[1] = top+6.85;
  }
  function draw(F, lod) {
    const B = F.sub(0,0,-half);
    B.box(left-1.7,right+1.7,-.23,0,-half,half,deck,'');
    for (const s of [-1,1]) {
      const p = s < 0 ? left : right, d = s*(half-.12);
      const foot = u => F.ground(p+s*u,-half);
      B.box(p-.45,p+.45,foot(0)-.55,-.99,-.88,.88,pier,'ut',1,.66);
      B.box(p-.67,p+.67,-.99,-.8,-half,half,coping,'t');
      B.sub(p,0,0,s < 0 ? Math.PI : 0).box(.65,1.7,-.46,-.23,-half,half,pier,'t');
      B.box(left-.65,right+.65,-.8,-.23,d-.095,d+.095,girder,'t');
      B.box(left-.65,right+.65,-.805,-.73,d-.12,d+.12,trim,'');
      if (lod !== 2) {
        B.box(left-.68,right+.68,-.2,-.1,s*half-.018,s*half+.018,line,'');
        B.box(p-.475,p+.475,foot(0)-.15,foot(0)+.65,-.905,.905,girder,'u');
        for (const u of [p, (left+right)/2]) {
          B.bar([u,0,d],[u,3.1,d],.049,girder);
          B.box(u-.28,u+.28,3.03,3.14,d-.13,d+.13,led,'');
        }
      }
      stair(B.sub(p,0,0,s < 0 ? Math.PI : 0),width/2-Math.abs(p),foot,lod);
    }
    rail(B,left-1.7,right+1.7,0,0,lod,true);
    if (lod === 2) return;
    const n = Math.ceil((right-left)/2.3);
    for (let i = 0; i <= n; i++) {
      const u = left + (right-left)*i/n;
      B.box(u-.07,u+.07,-.68,-.23,-.9,.9,girder,'t');
      if (i % 3 === 1) B.box(u-.1,u+.1,-.735,-.68,-.62,.62,led,'t');
    }
  }
  return landmark(id,x-Math.sin(a)*half,z+Math.cos(a)*half,angle+180,[width,2*half],draw,{
    foundation, posts:[left,right],
    lights:[left+7,right-7].map(u => ({u,v:-.77,d:-half,colour:0xfff1dc,power:.88,radius:14})),
  });
}

export default [
  crossing('aabparaFootbridge',1365.46,-11840.85,-32.16546,83.49,-18,10.85), // 1527977505
  crossing('northFootbridge',883.46,-12615.45,-32.25447,80.43,-22.1,2.7), // 1527977500
];
