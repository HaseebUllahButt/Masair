// Friendship monument, OSM node 6511668888. The left arm ends behind
// the gold column. The longer right arm passes in front of it.
import { L, mat, night } from '../../city/placekit.js';
import { landmark } from './stone.js';

const pale = mat(L.TILE,0xeee5d1,night(.17)), step = mat(L.STONE,0xc5bdaa);
const blue = mat(L.STONE,0x354e59), bronze = mat(L.METAL,0xb1874c,night(.21));
const gold = mat(L.METAL,0xf4c453,night(.43)), shade = mat(L.METAL,0xb58435,night(.24));

function arm(F,s,lod) {
  const curve = [[2.12,.35],[2.12,4.4],[2.11,4.69],[2.04,4.98],[1.9,5.25],[1.7,5.48],[1.44,5.66],
    s>0 ? [-.5,6.6] : [-.14,6.45]];
  const path = lod===2 ? [curve[0],curve[1],curve[4],curve[6],curve[7]] : curve;
  const face = (p,d,t) => [s*(p[0]+t*.23),p[1]+t*.46*Math.max(0,Math.min(1,(p[1]-4.4)/1.2)),d];
  const back = s*.48-.21, front = s*.48+.21;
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
  F.tube(0,0,-.55,.19,3.28,3.28,n,step);
  F.tube(0,0,.19,.4,3,3,n,pale);
  for (const s of [-1,1]) {
    arm(F,s,lod);
    const tablet = F.sub(s*.86,.4,0,-s*.22);
    tablet.box(-.61,.61,0,2.92,-.21,.21,blue,'u');
    tablet.wall(-.44,.44,1.62,2.64,.222,bronze);
    if (!lod) tablet.box(-.68,.68,0,.15,-.28,.28,blue,'u');
  }
  // Seventeen faceted beads. Keep the same outer height from the hill.
  if (lod===2) return F.tube(0,0,.4,8.46,.17,.12,5,gold);
  for (let i=0;i<17;i++) {
    const y = .4+i*.474;
    F.tube(0,0,y,y+.233,.082,.18,5,shade,false);
    F.tube(0,0,y+.233,y+.474,.18,.082,5,gold,i===16);
  }
}

const a = 37*Math.PI/180;
export default landmark('friendship',664.52+3.3*Math.sin(a),-13044.86-3.3*Math.cos(a),37,[6.6,6.6],
  (F,lod) => draw(F.sub(0,0,-3.3),lod),{
    foundation(F,height) {
      F.o[1] = height(664.52,-13044.86);
    },
    lights:[{u:0,v:1.4,d:-1.6,colour:0xffebbc,power:.65,radius:8}],
  });
