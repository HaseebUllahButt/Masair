// Friendship monument, OSM node 6511668888. The left arm ends behind
// the gold column. The longer right arm passes in front of it.
import { L, mat, night } from '../../city/placekit.js';
import { landmark } from './stone.js';

const pale = mat(L.TILE,0xeee5d1,night(.17)), step = mat(L.STONE,0xc5bdaa);
const blue = mat(L.STONE,0x354e59), bronze = mat(L.METAL,0xb1874c,night(.21));
const gold = mat(L.METAL,0xf4c453,night(.43)), shade = mat(L.METAL,0xb58435,night(.24));

function arm(F,s,lod) {
  const curve = [[1.53,.29],[1.53,3.17],[1.52,3.38],[1.47,3.59],[1.37,3.78],[1.22,3.95],[1.04,4.08],
    s>0 ? [-.36,4.76] : [-.1,4.65]];
  const path = lod===2 ? [curve[0],curve[1],curve[4],curve[6],curve[7]] : curve;
  const face = (p,d,t) => [s*(p[0]+t*.17),p[1]+t*.32*Math.max(0,Math.min(1,(p[1]-3.17)/.87)),d];
  const back = s*.35-.15, front = s*.35+.15;
  for (let i=1; i<path.length; i++) {
    const a = path[i-1], b = path[i];
    const ring = p => [face(p,front,s), face(p,back,s), face(p,back,-s), face(p,front,-s)];
    const start = ring(a), end = ring(b);
    for (let j=0;j<4;j++) {
      const k = (j+1)%4;
      F.face([start[j],start[k],end[k],end[j]],pale);
    }
    if (i===path.length-1) F.face(end,pale);
  }
}

function draw(F,lod) {
  const n = lod===2 ? 10 : 24;
  F.tube(0,0,-.55,.15,2.42,2.42,n,step);
  F.tube(0,0,.15,.3,2.18,2.18,n,pale);
  for (const s of [-1,1]) {
    arm(F,s,lod);
    const tablet = F.sub(s*.64,.3,0,-s*.22);
    tablet.box(-.44,.44,0,2.1,-.15,.15,blue,'u');
    tablet.wall(-.32,.32,1.17,1.9,.16,bronze);
    if (!lod) tablet.box(-.48,.48,0,.11,-.19,.19,blue,'u');
  }
  // Seventeen faceted beads. Keep the same outer height from the hill.
  const pitch = (6.096-.3)/17; // 20 ft from the lower step
  if (lod===2) return F.tube(0,0,.3,6.096,.13,.09,5,gold);
  for (let i=0;i<17;i++) {
    const y = .3+i*pitch;
    F.tube(0,0,y,y+pitch/2,.06,.13,5,shade,false);
    F.tube(0,0,y+pitch/2,y+pitch,.13,.06,5,gold,i===16);
  }
}

const a = 37*Math.PI/180;
export default landmark('friendship',664.52+2.45*Math.sin(a),-13044.86-2.45*Math.cos(a),37,[4.9,4.9],
  (F,lod) => draw(F.sub(0,0,-2.45),lod),{
    foundation(F,height) {
      F.o[1] = height(664.52,-13044.86);
    },
    lights:[{u:0,v:1.25,d:-1.34,colour:0xffebbc,power:.65,radius:8}],
  });
