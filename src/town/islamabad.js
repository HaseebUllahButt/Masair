import { cellOf } from './net.js';

// The two main Zero Point spans already include the soffit, piers and
// upper rails in landmarks/isb/zeroPoint.js. The road owns the solid base.
const zero = new Set([25497666,129195493]);
const concrete = [.78,.76,.71], lip = [.92,.91,.84], base = [.55,.53,.49];
// Negative way numbers continue the separate levels along the ramps.
// A bridge still needs its underside there. A tunnel approach is open.
export const structure = S => S.level && !zero.has(S.edges[0][15]) &&
  (S.level > 0 || S.edges[0][15] > 0);

// The cuts run on beyond the covered parts. Follow the changing height
// along each approach until the retaining wall has sunk into the kerb.
function cut(S,s) {
  if (S.level < 0) return 5.22;
  if (!S.caps || S.level) return 0;
  for (const c of S.caps) for (const road of c.streets) {
    if (road.level >= 0) continue;
    const d = c.node === S.a ? s : S.path.length-s;
    return 5.22*Math.max(0,1-d/98);
  }
  return 0;
}

const faisalCut = way => way === 386695988 || way === 279034765;

// At the narrow end of the Faisal Avenue cut the two footpaths share
// a mesh. Keep each steep triangle and its winding, but wrap concrete
// up its face instead of stretching the pavers over six vertical metres.
export function cutFace(hard,town,start) {
  const {i,p} = hard, a = i[start]*3, b = i[start+1]*3, c = i[start+2]*3;
  const rise = Math.max(p[a+1],p[b+1],p[c+1])-Math.min(p[a+1],p[b+1],p[c+1]);
  if (rise < .12) return;
  // A narrow sliver along a sloping path can have little width.
  // Check the plane itself before giving it a wall finish.
  const x1=p[b]-p[a], y1=p[b+1]-p[a+1], z1=p[b+2]-p[a+2];
  const x2=p[c]-p[a], y2=p[c+1]-p[a+1], z2=p[c+2]-p[a+2];
  if (Math.hypot(y1*z2-z1*y2,x1*y2-y1*x2) <= 2*Math.abs(x1*z2-z1*x2)) return;
  const q = town.near(p[a],p[a+2]).find(r => r.e < 2 && faisalCut(r.S.edges[0][15]));
  if (!q) return;
  const t = q.S.path.at(q.s);
  const k = q.lat < 0 ? 1 : -1, n = [k*t.rx,0,k*t.rz];
  for (let j=start;j<start+3;j++) {
    const at = 3*i[j], x = p[at], y = p[at+1], z = p[at+2];
    const u = t.s+(x-t.x)*t.dx+(z-t.z)*t.dz;
    i[j] = hard.v(x,y,z,n,u,y,concrete,.79-.16*Math.sin(u*1.4)**8);
  }
}

// Pots on the outside wall of the Faisal Avenue approach. The flat
// back sits against the wall. The rim projects 26 cm over the footpath.
function planter(hard,x,y,z,ox,oz,seed) {
  const v = (t,d,h,n,c,light) => hard.v(x+oz*t-ox*d,y+h,z-ox*t-oz*d,n,t,h,c,light);
  const ring = (r,h,c,light) => {
    const row = [];
    for (let i=0;i<=6;i++) {
      const a = i*Math.PI/6, u = Math.cos(a), w = Math.sin(a);
      row.push(v(u*r,w*r,h,[oz*u-ox*w,0,-ox*u-oz*w],c,light));
    }
    return row;
  };
  const clay = [.84,.39,.22], rim = [.96,.54,.30];
  const bottom = ring(.17,0,clay,.58), neck = ring(.24,.25,clay,.86), top = ring(.26,.31,rim,.98);
  const under = v(0,0,0,[0,-1,0],clay,.38);
  const green = [.29+.12*seed,.55+.22*seed,.19];
  const crown = v(0,.12,.54+.12*seed,[0,1,0],green,1);
  for (let i=0;i<6;i++) {
    hard.q(bottom[i],bottom[i+1],neck[i+1],neck[i]);
    hard.q(neck[i],neck[i+1],top[i+1],top[i]);
    hard.t(under,bottom[i],bottom[i+1]);
    const a = (i+.5)*Math.PI/6, u = Math.cos(a), w = Math.sin(a);
    const leaf = v(.32*u,.30*w,.38+.10*Math.sin(i*7+seed*23),[oz*u-ox*w,.45,-ox*u-oz*w],green,.81);
    hard.t(leaf,top[i],top[i+1]);
    hard.t(crown,top[i],leaf);
    hard.t(crown,leaf,top[i+1]);
  }
}

export function wall(hard,q,a,b,ya,yb,ox,oz,la,lb,walk,town) {
  const S = q.S;
  const zeroPoint = zero.has(S.edges[0][15]);
  const t = S.path.at(q.s);
  if (Math.abs(ox*t.dx+oz*t.dz) > .82) return false; // leave the ends open
  // The west wall is shared by the northbound slip and the lower
  // carriageway. The crossing below builds it on the narrow strip
  // between them, rather than a full pavement width into the slip.
  if (S.edges[0][15] === -386695988 && q.lat < 0) return true;
  const bridge = S.level > 0;
  const height = p => {
    const s = q.s+(p[0]-t.x)*t.dx+(p[1]-t.z)*t.dz;
    return zeroPoint ? .70 : bridge ? .89 : Math.max(walk ? .15 : 0,cut(S,s));
  };
  let ha = height(a), hb = height(b);
  // The open approaches need a parapet above the upper footpath, too.
  // Follow the street on this side of the cut until the two grades meet.
  if (S.toTunnel || (S.level < 0 && S.edges[0][15] < 0)) {
    const x = (a[0]+b[0])/2, z = (a[1]+b[1])/2;
    let above = 0;
    for (const r of town.near(x,z)) {
      if (r.S === S || r.S.level !== 0 || r.e > 5) continue;
      const p = r.S.path.at(r.s);
      if ((p.x-x)*ox+(p.z-z)*oz > 0) above = Math.max(above,r.y-(ya+yb)/2);
    }
    if (above > .5 || Math.max(ha,hb) > .75) {
      ha = Math.max(ha, above+1.05);
      hb = Math.max(hb, above+1.05);
    } else return false;
  }
  // Where a bridge comes down beside another road, its rounded end lies on
  // that asphalt. No parapet there: it would stand in the lane.
  if (bridge) {
    const x = (a[0]+b[0])/2+ox*.3, z = (a[1]+b[1])/2+oz*.3, y = (ya+yb)/2;
    if (town.near(x,z).some(r => r.S.level !== S.level && r.e < -.3 && Math.abs(r.y-y) < .4)) return false;
  }
  if (!bridge && Math.max(ha,hb) <= .15) return false;
  const panel = (d,e,ya0,yb0,ya1,yb1,n,colour,sky) => {
    const end = (p,y,k,s,up) => hard.v(p[0]+ox*k,y+up,p[1]+oz*k,n,s,k+up,colour,sky);
    hard.q(end(a,ya,d,la,ya0),end(b,yb,d,lb,yb0),end(b,yb,e,lb,yb1),end(a,ya,e,la,ya1));
  };
  const toe = walk ? .15 : 0, width = zeroPoint ? .36 : bridge ? .24 : .34; // the Jinnah map reserves .25 m
  // A bevel keeps the concrete face clear of the last strip of asphalt.
  const inset = zeroPoint ? .04 : 0;
  if (inset) panel(0,inset,0,0,.12,.12,[-ox,.33,-oz],concrete,.85);
  const start = inset ? .12 : toe;
  const way = Math.abs(S.edges[0][15]);
  if (faisalCut(way) && Math.min(ha,hb) > .65) {
    const face = [-ox,0,-oz], l = lb-la;
    // Runoff darkens the foot and the joint below the coping.
    const stain = Math.sin(q.s*1.4)**8;
    panel(0,0,start,start,.42,.42,face,base,.64);
    panel(0,0,.42,.42,ha-.18,hb-.18,face,concrete,.81-.17*stain);
    panel(0,0,ha-.18,hb-.18,ha,hb,face,lip,.76);
    if (walk && q.lat < 0 && q.e > .6 && Math.min(ha,hb) > 2) {
      for (let s=Math.ceil((la-1)/2)*2+1;s<lb;s+=2) {
        const f = (s-la)/l;
        planter(hard,a[0]+(b[0]-a[0])*f,ya+(yb-ya)*f+1.25,a[1]+(b[1]-a[1])*f,ox,oz,Math.sin(s)**2);
      }
    }
  } else panel(inset,inset,start,start,ha,hb,[-ox,0,-oz],concrete,bridge ? .91 : .69);
  panel(inset,width,ha,hb,ha,hb,[0,1,0],lip,.96);
  const foot = zeroPoint ? 0 : bridge ? -.79 : -.36;
  panel(width,width,foot,foot,ha,hb,[ox,0,oz],concrete,.81);
  panel(0,width,foot,foot,foot,foot,[0,-1,0],base,.48);
  return true;
}

// At the Jinnah ring the two tubes have ceilings at 55.22 m. The
// street and the strips between the turn lanes are at 57 m. Close
// the space above both tubes without filling the road below them.
// Coordinates run along and across the western tube from its portal.
function ring(hard,town,cell) {
  const prefix = cell.pack === 'isb' ? 'isb:' : '';
  const dx=48.89, dz=77.61, len=Math.hypot(dx,dz);
  const point = (s,l) => [-1059.62+(dx*s+dz*l)/len,-12071.86+(dz*s-dx*l)/len];
  const here = (s,l) => town.cells.get(prefix+cellOf(...point(s,l))) === cell;
  if (!here(0,0) && !here(len,0) && !here(len,24) && !here(98,16)) return;
  const grade = (s,l) => town.height(...point(s,l),0);
  const slab = (s,t,l,r,bank) => {
    if (!here((s+t)/2,(l+r)/2)) return;
    const v = (u,w) => {
      const [x,z]=point(u,w);
      return hard.v(x,grade(u,bank ?? w)-.12,z,[0,1,0],x,z,[.69,.77,.5],.85,2,3,.78);
    };
    hard.q(v(s,l),v(s,r),v(t,r),v(t,l));
  };
  for (let s=-2;s<98;s+=4) for (let l=-9;l<23;l+=4) slab(s,s+4,l,l+4);
  // The east service street continues down the outside of the cut.
  for (let s=-42;s< -2;s+=4) slab(s,s+4,21.25,26,25);

  // On the west side the strip between the two lanes narrows to
  // 40 cm. Keep the inside face outside the 4.875 m half carriageway.
  for (let t=0;t> -84;t-=2) {
    const s=t-2, l=-5.03, r=-5.25;
    slab(s,t,-9,r,-9);
    if (!here(s+1,r)) continue;
    const h = u => grade(u,-9)+.87;
    const panel = (a,b,c,d,n,col) => {
      const v = ([u,w,y]) => {
        const [x,z]=point(u,w);
        return hard.v(x,y,z,n,u,y,col,.86);
      };
      hard.q(v(a),v(b),v(c),v(d));
    };
    for (const w of [l,r]) {
      const sign=w===l ? 1 : -1, bottom=u=>w===l ? town.height(...point(u,0),u> -19 ? -1 : 0)-.1 : h(u)-1.25;
      panel([s,w,bottom(s)],[t,w,bottom(t)],[t,w,h(t)],[s,w,h(s)],
        [sign*dz/len,0,-sign*dx/len],concrete);
    }
    panel([s,l,h(s)],[s,r,h(s)],[t,r,h(t)],[t,l,h(t)],[0,1,0],lip);
  }
}

// Choose bearings along the sampled deck. Leave the full width of a
// crossing road, plus room for its pavement, free under every bridge.
export function columns(hard,town,cell) {
  ring(hard,town,cell);
  const used = new Set();
  for (const [e] of cell.edges) {
    const S = town.by[(town.first?.[cell.pack] ?? 0)+e];
    if (!S || S.level <= 0 || !structure(S) || used.has(S) || !S.path) continue;
    used.add(S);
    const P = S.path, spans = Math.ceil((P.length-6)/30);
    if (spans < 1) continue;
    const prefix = cell.pack === 'isb' ? 'isb:' : '';
    for (let j=0;j<=spans;j++) {
      const mid = 3+j*(P.length-6)/spans;
      for (const d of [0,3,-3,6,-6,9,-9]) {
        if (mid+d < 1 || mid+d > P.length-1) continue;
        const p = P.at(mid+d);
        if (town.near(p.x,p.z).some(q => q.y < p.y-1 && q.e < 3)) continue;
        if (town.cells.get(prefix+cellOf(p.x,p.z)) === cell) {
          p.y = town.height(p.x,p.z,S.level);
          pier(hard,p);
        }
        break;
      }
    }
  }
}

function pier(m,p) {
  const lift = (x,z,y,n,c,s) => m.v(p.x+p.dx*x+p.rx*z,p.y+y,p.z+p.dz*x+p.rz*z,
    [p.dx*n[0]+p.rx*n[1],0,p.dz*n[0]+p.rz*n[1]],s,y,c,.58);
  const stem = Math.min(1.15,p.w*.18), cap = p.w*.42;
  const row = (a,b,lo,hi,c) => {
    for (const k of [-1,1]) {
      const front = [k,0], side = [0,k];
      m.q(lift(k*.72,-a,lo,front,c,-a),lift(k*.72,a,lo,front,c,a),lift(k*.72,b,hi,front,c,b),lift(k*.72,-b,hi,front,c,-b));
      m.q(lift(-.72,k*a,lo,side,c,-.72),lift(.72,k*a,lo,side,c,.72),lift(.72,k*b,hi,side,c,.72),lift(-.72,k*b,hi,side,c,-.72));
    }
  };
  row(stem,stem,-15,-2.1,concrete);
  row(stem,cap,-2.1,-1.18,base);
  row(cap,cap,-1.18,-.77,concrete);
}
