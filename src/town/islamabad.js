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

export function wall(hard,q,a,b,ya,yb,ox,oz,la,lb,walk,town) {
  const S = q.S;
  const zeroPoint = zero.has(S.edges[0][15]);
  const t = S.path.at(q.s);
  if (Math.abs(ox*t.dx+oz*t.dz) > .82) return false; // leave the ends open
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
  panel(inset,inset,start,start,ha,hb,[-ox,0,-oz],concrete,bridge ? .91 : .69);
  panel(inset,width,ha,hb,ha,hb,[0,1,0],lip,.96);
  const foot = zeroPoint ? 0 : bridge ? -.79 : -.36;
  panel(width,width,foot,foot,ha,hb,[ox,0,oz],concrete,.81);
  panel(0,width,foot,foot,foot,foot,[0,-1,0],base,.48);
  return true;
}

// Choose bearings along the sampled deck. Leave the full width of a
// crossing road, plus room for its pavement, free under every bridge.
export function columns(hard,town,cell) {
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
