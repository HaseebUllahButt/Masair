// The outbound loop sits on a cut bank. The plan stores cm in plan view,
// millimetres up, and the slope of the triangle below each patch.
import { L, mat, night, PlaceFrame, dice } from '../city/placekit.js';
import { handheld } from '../city/mesh.js';
import { crown, trunk } from '../city/tree-shapes.js';
import { shrub } from '../city/isb.js';

const steel = mat(L.METAL, 0x858986), edge = mat(L.METAL, 0x293033);
const green = mat(L.METAL, 0x146647), yellow = mat(L.METAL, 0xffc52b, night(.34, 4));

export function addRamp(list, plan) {
  // Use existing blocks. A separate block containing only grass or shared
  // trunks would have an empty mesh in at least one form.
  const nearby = list.filter(b => b.x > 1750 && b.x < 2180 && b.z > -7550 && b.z < -6850);
  for (const row of plan) {
    const [u, v, h, kind, r] = row;
    const gap = b => Math.max(Math.abs(b.x - u/100), Math.abs(b.z - v/100));
    const b = nearby.reduce((a,b) => gap(a) <= gap(b) ? a : b);
    b.pad = Math.max(b.pad, gap(b) + 3);
    if (kind < 3) b.trees.push([u, v, r, kind, h]);
    else (b.ramp ??= []).push(row);
  }
}

/** the red board behind the barriers of a closed road */
export function closed(F, angle, boards, lod) {
  for (const u of [-1, 1]) F.tube(u, -.1, -.5, 2.85, .06, .055, lod ? 4 : 7, steel);
  F.box(-1.45, 1.45, 1.72, 2.78, -.035, .05, edge);
  boards.push([12, ...F.at(0, 2.25, .066), angle, 2.8, .98]);
}

// The board faces traffic. Two legs on the direction board, one on a bend marker.
function marker(F, angle, id, boards, lod) {
  if (id) {
    for (const u of [-1.24, 1.24]) F.tube(u, -.12, -.55, 3.27, .075, .067, lod ? 4 : 7, steel);
    F.box(-1.86, 1.86, 2.14, 3.55, -.04, .06, green);
    if (!lod) for (const h of [2.44, 3.17]) F.box(-1.76, 1.76, h, h + .08, -.22, -.18, steel);
    boards.push([id, ...F.at(0, 2.845, .076), angle, 3.69, 1.38]);
  } else {
    F.tube(0, -.07, -.28, 1.88, .053, .046, 5, steel);
    F.box(-.37, .37, 1.02, 2, -.025, .025, edge);
    F.plain(() => {
      F.face([[-.34,1.05,.03],[.34,1.05,.03],[.34,1.97,.03],[-.34,1.97,.03]], yellow);
      for (const y of [1.07,1.95]) {
        const p = [[-.3,1.51,.04],[.025,1.51,.04],[.31,y,.04],[-.015,y,.04]];
        F.face(y > 1.5 ? p : p.reverse(), edge);
      }
    });
  }
}

const straw = [0xd2b667, 0xbda658, 0xdfc88a], olive = [0x97a84b, 0xadad54, 0xb8b952];
function grass(M, x, y, z, sx, sz, R, short, lod) {
  const dry = R.is(short ? .74 : .32), tip = R.of(dry ? straw : olive);
  const base = dry ? 0x846133 : 0x505521, count = lod || handheld.on ? 6 : 22;
  const size = R.in(.54, 1) * (short ? .32 : .65);
  for (let i = 0; i < count; i++) {
    const t = R() * 6.28, c = Math.cos(t), s = Math.sin(t);
    const u = R.in(-.27,.27), v = R.in(-.27,.27), w = R.in(.027,.07);
    const root = y + sx*u + sz*v - .055, h = size * R.in(.55,1.2);
    const corner = (d, lift, col, shade) => M.v(x+u+c*d+s*lift*.29, root+lift, z+v+s*d-c*lift*.29,
      s*.6,.8,-c*.6,d,lift,col,shade,L.LEAF,0,0,lift*56);
    const a = corner(-w,0,base,.62), b = corner(w,0,base,.62), top = corner(0,h,tip,1);
    M.tri(a,b,top);
    M.tri(b,a,top);
  }
}

// Low chips of broken gravel and creased wrappers sit on the same plane as the dust.
function scatter(M, x, y, z, sx, sz, R, paper) {
  const tone = R.of([0xcab58f,0xc0a27a,0xb39670,0x987f62]);
  const point = (u,v,h,col,ao) => M.v(x+u,y+sx*u+sz*v+h,z+v,-sx,.98,-sz,u,v,col,ao,L.PLASTER);
  if (paper) {
    const ink = R.of([0xece4cd,0x478db0,0xb34931,0xd49c39,0xd3d2c7]);
    const fold = (u,h,col) => [-.061,.061].map(v => point(u,v+u*.35,h,col,.9));
    const a = fold(-.108,.012,ink), b = fold(.023,R.in(.033,.077),ink);
    const c = fold(.091,.012,0xede8d9);
    M.quad(a[0],a[1],b[1],b[0]);
    M.quad(b[0],b[1],c[1],c[0]);
    return;
  }
  const peak = point(0,0,.019,tone,1);
  let last;
  for (let j = 0; j <= 7; j++) {
    const a = -j*6.283/7, r = j%7 ? R.in(.17,.37) : .27;
    const p = point(r*Math.cos(a)*.64,r*Math.sin(a),-.004,tone,.85);
    if (j) M.tri(peak,last,p);
    last = p;
  }
  for (let i = 0; i < 6; i++) {
    const a = R()*6.28, u = .24*Math.sin(a), v = .29*Math.cos(a), w = R.in(.014,.052);
    const col = R.of([0x67574a,0x897565,0xc9b998]);
    const l = point(u-w,v,-.006,col,.67), b = point(u,v+w,-.006,col,.6);
    const r = point(u+w,v-w,-.006,col,.65), t = point(u,v,.016+w*.6,col,1);
    M.tri(l,b,t); M.tri(b,r,t); M.tri(r,l,t);
  }
}

// A low spreading clump, an upright thicket and a pair with a gap at
// the top. Offsets leave room inside the same 1.14 m reserve on the bank.
function scrub(M, x, y, z, sx, sz, R, lod) {
  const turn = R()*6.28, c = Math.cos(turn), s = Math.sin(turn);
  const shape = R.of([
    [[-.45,.46,.53],[.31,.62,.62]],
    [[-.31,.47,.93],[.07,.5,1.59],[.5,.39,.85]],
    [[-.39,.54,1.18],[.42,.49,.82]],
  ]);
  const height = R.in(.76,1.09), first = M.n;
  for (const [d,r,h] of shape) {
    const u = d*c, v = d*s;
    shrub(M, { x:x+u, y:y+.018+sx*u+sz*v, z:z+v, r, h:h*height }, lod);
  }
  // The lake shrubs start with fresh yellow-green leaves. Reduce the green
  // and bring the blue closer to it on the dusty side of the interchange.
  const tint = R.in(.65,.79);
  for (let i = first*4; i < M.n*4; i += 4) {
    M.col[i] = M.col[i]*tint + 9;
    M.col[i+1] *= tint;
    M.col[i+2] = M.col[i+2]*tint + 12;
  }
}

// Kachnar has a short forked trunk with a spreading crown. Small clusters
// of pink flowers sit among the outer leaves on a few of the trees.
function kachnar(M, x, y, z, radius, R, lod) {
  const r = radius*.89, bark = 0x73614e, fork = [x,y+r*.54,z];
  trunk(M, [[x,y-.2,z],fork], [.16,.095], bark, lod ? 4 : 6);
  const turn = R()*6.28, pads = [], flowers = R.is(.45);
  // A broad fork with daylight between the lower branches. The small
  // shaded centres stay well inside the sprays, even at middle distance.
  for (let i = 0; i < 6; i++) {
    const t = turn+i*2.4, d = i === 5 ? .08 : R.in(.32,.42);
    const centre = [x+Math.cos(t)*d*r, y+r*(1.02+.083*i), z+Math.sin(t)*d*r];
    trunk(M, [fork,centre], [.084,.04], bark, 3);
    pads.push([...centre,r*.275,r*.31,r*.275]);
  }
  const near = !lod && !handheld.on;
  crown(M,R,pads,{
    col:[0x57703a,0xb9c862], count: near ? 172 : lod === 2 ? 150 : 350,
    size:r*(near ? .254 : .149), core:.48, wide:1.34, droop:.38, flat:.84,
  },near);
  if (flowers && !lod && !handheld.on) M.fine(() => {
    for (const [u,h,v] of pads) for (let i=0; i<13; i++) {
      const a = R()*6.28, t = R.in(.25,1.45), d = Math.sin(t)*.32*r;
      const p = [u+Math.cos(a)*d,h+Math.cos(t)*.34*r,v+Math.sin(a)*d];
      crown(M,R,[[...p,.09,.07,.09]],{col:[0x934764,0xe5adba],count:4,size:.058,core:0},false);
    }
  });
}

export function drawRamp(M, rows, lod, boards) {
  for (const [u,v,h,k,a,b] of rows) {
    const x = u/100, y = h/1000, z = v/100;
    if (k <= 4) {
      marker(new PlaceFrame(M,x,y,z,Math.cos(a),Math.sin(a)), a,b,boards,lod);
      continue;
    }
    const R = dice(u + '/' + v);
    if (k === 10) kachnar(M,x,y,z,a/100,R,lod);
    else if (k === 5) {
      M.hush(() => scrub(M,x,y,z,a/1000,b/1000,R,lod));
    } else if (k < 8 && lod < 2) {
      M.hush(() => grass(M,x,y,z,a/1000,b/1000,R,k===6,lod));
    } else if (k >= 8 && !lod && !handheld.on) {
      M.fine(() => scatter(M,x,y,z,a/1000,b/1000,R,k===9));
    }
  }
}
