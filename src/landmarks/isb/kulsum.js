// OSM 1596772682. The return at the east end leaves the rear footway free.
import { L, mat, night } from '../../city/placekit.js';
import { landmark } from './stone.js';
import { tinted } from './windows.js';

const red = mat(L.METAL,0xc82035,night(.35)), white = mat(L.METAL,0xfffaf2,night(.88));
const frame = mat(L.METAL,0x243847), reveal = mat(L.METAL,0x172737);
const panes = [0x457699,0x538bb4,0x33658a,0x4989b6,0x659fc3].map((c,i) =>
  mat(L.METAL,c,night([.16,.32,.06,.22,.28][i],4)));
const plinth = mat(L.CONCRETE,0xb8b4a9);
const outline = [[-10.28,-.18],[10.28,-.18],[10.28,-16.12],[-4.17,-16.12],[-4.17,-11.46],[-10.28,-11.46]];

// Plain single strokes on a three by five grid. No image or new sign sheet.
const glyph = {
  K:'00 04/02 20/02 24', U:'04 01 10 21 24', L:'04 00 20', S:'24 04 02 22 20 00',
  M:'00 04 12 24 20', I:'04 24/14 10/00 20', N:'00 04 20 24', T:'04 24/14 10',
  E:'24 04 00 20/02 22', R:'00 04 24 22 02/12 20',
  A:'00 03 14 23 20/02 22', O:'00 04 24 20 00', H:'00 04/02 22/20 24', P:'00 04 24 22 02',
};
function letters(F, text, step) {
  for (const [i,l] of [...text].entries()) {
    if (l === ' ') continue;
    for (const stroke of glyph[l].split('/')) {
      const points = stroke.split(' ').map(([x,y]) => [(i-text.length/2+.19+.31*x)*step,17.38+.234*y]);
      for (let j=1;j<points.length;j++) {
        const [u,v] = points[j-1], [w,h] = points[j], k = .062/Math.hypot(w-u,h-v);
        const a = (w-u)*k, b = (h-v)*k;
        F.face([[u-a+b,v-b-a,.104],[w+a+b,h+b-a,.104],[w+a-b,h+b+a,.104],[u-a-b,v-b+a,.104]],white);
      }
    }
  }
}

function draw(F,lod) {
  F.prism(outline,0,17.1,reveal);
  F.prism(outline,17.1,18.6,red);
  for (let i=0; i<outline.length; i++) {
    const [u,d] = outline[i], [x,z] = outline[(i+1)%outline.length];
    const w = Math.hypot(x-u,z-d), S = F.sub(u,0,d,Math.atan2(z-d,x-u));
    for (let j=0; j<5; j++) {
      const y = j*3.4, depth = j < 3 ? .032 : .082;
      S.wall(.02,w-.02,y+.07,y+3.34,depth,panes[j],.72,1,[w/3,1]);
      if (lod===2) continue;
      S.wall(0,w,y+1.54,y+1.61,depth+.008,frame);
      if (!lod) {
        const count = Math.ceil(w/1.08);
        for (let n=0;n<count;n++) S.wall(w*n/count,w*n/count+.052,y,y+3.4,depth+.014,frame);
      }
    }
    S.box(0,w,17.1,18.6,0,.088,red,'blr');
    if (lod!==2 && (i===0 || i===5)) S.plain(() => letters(S.sub(w/2,0,0),i ? 'KULSUM' : 'KULSUM INTERNATIONAL HOSPITAL',i ? .9 : .66));
  }
  for (const [x,w,d] of [[-6.8,1.8,-6],[0,3.8,-10],[7,1.6,-7]]) {
    F.box(x-w,x+w,18.6,21.25,d-1.65,d+1.65,tinted(0x6796a8),'u');
    if (!lod) for (let k=x-w;k<x+w;k+=.92) F.wall(k,k+.07,18.6,21.25,d+1.68,frame);
  }
  if (lod===2) return;
  const S = F.sub(10.28,0,-7.2,-Math.PI/2);
  S.box(-3.5,3.5,3.06,3.33,.04,.18,red);
  S.wall(-2.6,2.6,.02,3.06,.06,mat(L.METAL,0xacc6c9,night(.32)));
  for (const x of [-2.6,-1.25,0,1.25,2.6]) S.wall(x-.055,x+.055,.02,3.06,.08,frame);
}

export default landmark('kulsum',713.695,-13060.455,-31.46,[21.1,16.4],draw,{
  foundation(F,height) {
    F.land = height;
    F.o[1] = 0;
    const rim = outline.map(([u,d]) => F.ground(u,d));
    F.o[1] = Math.max(...rim)+.035;
    F.prism(outline,Math.min(...rim)-F.o[1]-.28,0,plinth,{top:null});
  },
  lights:[{u:10.55,v:2.95,d:-7.2,colour:0xfff9eb,power:.72,radius:9}],
});
