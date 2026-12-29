import { cellOf } from './net.js';

// The two main Zero Point spans already include the soffit, piers and
// upper rails in landmarks/isb/zeroPoint.js. The road owns the solid base.
const zero = new Set([25497666,129195493]);
const khayaban = new Set([1116065431,1116065426,1116065427,1116065430]);
const jinnah = new Set([1536189513,1536189514]);
const seventh = new Set([1116368167,1116368168]);
const concrete = [.78,.76,.71], lip = [.92,.91,.84], base = [.55,.53,.49];
// Negative way numbers continue the separate levels along the ramps.
// A bridge still needs its underside there. A tunnel approach is open.
export const structure = S => S.level && !zero.has(S.edges[0][15]) && !khayaban.has(S.edges[0][15]) && !jinnah.has(S.edges[0][15]) &&
  (S.level > 0 || S.edges[0][15] > 0);

// The cuts run on beyond the covered parts. Follow the changing height
// along each approach until the retaining wall has sunk into the kerb.
function cut(S,s) {
  if (S.level < 0) {
    const way = S.edges[0][15];
    if (!khayaban.has(way)) return 5.22;
    // The two outside ends dip into open cuts. Lower the wall gradually
    // into the bank. Keep full headroom under all four crossing roads.
    const west = way === 1116065431 || way === 1116065430;
    const start = way === 1116065431 || way === 1116065427;
    const distance = start ? s : S.path.length-s;
    return .85+4.37*Math.min(1,Math.max(0,distance/(west ? 125 : 98)));
  }
  if (!S.caps || S.level) return 0;
  for (const c of S.caps) for (const road of c.streets) {
    if (road.level >= 0) continue;
    const d = c.node === S.a ? s : S.path.length-s;
    return (khayaban.has(road.edges[0][15]) ? .85 : 5.22)*Math.max(0,1-d/98);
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

// Along the covered part of Khayaban the crossing roads sit up to
// seven metres above the cut. Keep the banks behind a solid parapet.
// The lengths include the open ends where the road runs above a slip.
function retaining(q) {
  const left = q.lat<0;
  switch (q.S.edges[0][15]) {
    case 477974098: return left && [q.S.path.length-12,q.S.path.length+4];
    case 19888208: return left && [826,891];
    case 6356260: return left && [68,116];
    case 159360536: return [189,303];
    case 398067764: return left ? [212,315] : [200,311];
    case 159360534: return !left && [154,195];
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
  // The return slip and the Jinnah deck share flat asphalt at the fork.
  // Start the left parapet after the slip clears the rounded deck end.
  const fork = S.edges[0][15]===1008712784 && q.lat<0;
  const span = retaining(q);
  const bank = span && q.s>=span[0] && q.s<=span[1];
  const height = (p,y) => {
    const s = q.s+(p[0]-t.x)*t.dx+(p[1]-t.z)*t.dz;
    if (bank) {
      // The shared footpath drops towards the lower slip. Follow
      // the upper lane with the coping until the two roads meet.
      const crest = walk ? Math.max(.15,S.path.point(S.path.y,s)-y) : 0;
      return crest+.72+.16*Math.max(0,Math.min(1,(s-span[0])/3,(span[1]-s)/3));
    }
    if (fork) return .65+.24*Math.min(1,Math.max(0,(s-5)/2));
    return zeroPoint ? .70 : bridge ? .89 : Math.max(walk ? .15 : 0,cut(S,s));
  };
  let ha = height(a,ya), hb = height(b,yb);
  if (fork && q.s<4) return false;
  // The open approaches need a parapet above the upper footpath, too.
  // Follow the street on this side of the cut until the two grades meet.
  if (S.toTunnel || (S.level < 0 && S.edges[0][15] < 0)) {
    const x = (a[0]+b[0])/2, z = (a[1]+b[1])/2;
    let above = 0;
    // At Jinnah the median narrows until the two footpaths touch.
    // Taper the divider before that point, leaving a low kerb there.
    const way = S.edges[0][15];
    const middle = (way === 19887259 || way === 159344340) && q.lat > 0;
    if (middle) {
      const distance = p => Math.hypot(p[0]-621.44,p[1]+13018.05);
      const limit = p => .15+5.07*Math.min(1,Math.max(0,(21-distance(p))/14));
      ha = Math.min(ha,limit(a));
      hb = Math.min(hb,limit(b));
    }
    if (!middle) for (const r of town.near(x,z)) {
      if (r.S === S || r.S.level !== 0 || r.e > 5) continue;
      const p = r.S.path.at(r.s);
      if ((p.x-x)*ox+(p.z-z)*oz > 0) above = Math.max(above,r.y-(ya+yb)/2);
    }
    if (!middle && (above > .5 || Math.max(ha,hb) > .75)) {
      ha = Math.max(ha, above+1.05);
      hb = Math.max(hb, above+1.05);
    } else if (!middle) return false;
  }
  // Where a bridge comes down beside another road, its rounded end lies on
  // that asphalt. No parapet there: it would stand in the lane.
  if (bridge && (S.edges[0][15] === 804323413 || S.edges[0][15] === 477974095)) {
    // The gap between the two decks tapers to a few centimetres.
    // Join the common edge; opposing parapets would cross both lanes.
    const neighbour = S.edges[0][15] === 804323413 ? 477974095 : 804323413;
    const x=(a[0]+b[0])/2, z=(a[1]+b[1])/2;
    const other=town.near(x,z).find(r=>r.S.edges[0][15]===neighbour);
    if (other && other.e<.62) {
      const u=other.S.path.at(other.s);
      if ((u.x-x)*ox+(u.z-z)*oz>0) {
        if (neighbour===477974095) {
          const edge=(p,y,d) => hard.v(p[0]+ox*d,y-.012,p[1]+oz*d,[0,1,0],p[0],p[1],base,.94);
          hard.q(edge(a,ya,0),edge(b,yb,0),edge(b,yb,.76),edge(a,ya,.76));
        }
        return true;
      }
    }
  }
  if (bridge) {
    const x = (a[0]+b[0])/2+ox*.3, z = (a[1]+b[1])/2+oz*.3, y = (ya+yb)/2;
    if (town.near(x,z).some(r => r.S.level !== S.level && r.e < -.3 && Math.abs(r.y-y) < .4)) return false;
  }
  if (!bridge && Math.max(ha,hb) <= .15) return false;
  const way = Math.abs(S.edges[0][15]);
  const panel = (d,e,ya0,yb0,ya1,yb1,n,colour,sky) => {
    // At the split the two outside corners meet at a point. Bring
    // the backs together there instead of projecting into the next lane.
    const end = (p,y,k,s,up) => {
      if (bridge && (way === 804323422 || way === 697522945))
        k *= Math.min(1,Math.hypot(p[0]-569.79,p[1]+12999.02));
      return hard.v(p[0]+ox*k,y+up,p[1]+oz*k,n,s,k+up,colour,sky);
    };
    hard.q(end(a,ya,d,la,ya0),end(b,yb,d,lb,yb0),end(b,yb,e,lb,yb1),end(a,ya,e,la,ya1));
  };
  const toe = walk ? .15 : 0, width = zeroPoint ? .36 : bridge ? .24 : bank ? .17 : .34; // the Jinnah map reserves .25 m
  // A bevel keeps the concrete face clear of the last strip of asphalt.
  const inset = zeroPoint ? .04 : 0;
  if (inset) panel(0,inset,0,0,.12,.12,[-ox,.33,-oz],concrete,.85);
  const start = inset ? .12 : toe;
  if ((faisalCut(way) || khayaban.has(way) || jinnah.has(way)) && Math.min(ha,hb) > .65) {
    const face = [-ox,0,-oz], l = lb-la;
    // Runoff darkens the foot and the joint below the coping.
    const stain = Math.sin(q.s*1.4)**8;
    panel(0,0,start,start,.42,.42,face,base,.64);
    panel(0,0,.42,.42,ha-.18,hb-.18,face,concrete,.81-.17*stain);
    panel(0,0,ha-.18,hb-.18,ha,hb,face,lip,.76);
    if (faisalCut(way) && walk && q.lat < 0 && q.e > .6 && Math.min(ha,hb) > 2) {
      for (let s=Math.ceil((la-1)/2)*2+1;s<lb;s+=2) {
        const f = (s-la)/l;
        planter(hard,a[0]+(b[0]-a[0])*f,ya+(yb-ya)*f+1.25,a[1]+(b[1]-a[1])*f,ox,oz,Math.sin(s)**2);
      }
    }
  } else panel(inset,inset,start,start,ha,hb,[-ox,0,-oz],concrete,bridge ? .91 : .69);
  panel(inset,width,ha,hb,ha,hb,[0,1,0],lip,.96);
  const foot = zeroPoint ? 0 : bridge ? -.79 : bank ? -2.6 : -.36;
  panel(width,width,foot,foot,ha,hb,[ox,0,oz],concrete,.81);
  panel(0,width,foot,foot,foot,foot,[0,-1,0],base,.48);
  // Close the sloping ends. The concrete must stay above wheel
  // height until it reaches a continuous bank on the far side.
  if ((bank && Math.min(q.s-span[0],span[1]-q.s)<4) || (fork && q.s<8)) {
    const cap=(p,y,h,k) => {
      const v=(d,f)=>hard.v(p[0]+ox*d,y+f,p[1]+oz*d,[k*oz,0,-k*ox],d,f,concrete,.76);
      hard.q(v(0,foot),v(width,foot),v(width,h),v(0,h));
    };
    const k = (a[0]-b[0])*oz-(a[1]-b[1])*ox > 0 ? 1 : -1;
    if (!fork || a[0]===-720) cap(a,ya,ha,k);
    if (!fork || b[0]===-720) cap(b,yb,hb,-k);
  }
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
  // Use one solid lid per pair of tunnels. Keep the cut open on
  // approach, with the roof beyond the outermost crossing lane.
  const ways = cell.edges.map(([e]) => town.streetOf(cell,e)?.edges[0][15]);
  if (ways.some(w => khayaban.has(w)))
    roof(hard,town,cell,1587.5,-11459.62,.85,-1,-40,112,9.2,42.5,48.9);
  if (ways.some(w => jinnah.has(w)))
    roof(hard,town,cell,580.96,-13083.59,.525,1,-.6,77.6,11.45,59,65.86);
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
          // The four banks below the 7th Avenue decks need a full
          // bearing face. A narrow pier left daylight through the end.
          if (seventh.has(S.edges[0][15]) && (j === 0 || j === spans))
            bearing(hard,p,j === 0 ? 1 : -1);
          else pier(hard,p);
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

// Close each end into its bank. The exposed face stays at the old
// pier position. The return walls run back under the deck.
function bearing(m,p,dir) {
  const half=p.w/2-.06;
  const v=(d,l,h,n,c,sky) => m.v(p.x+dir*d*p.dx+l*p.rx,p.y+h,p.z+dir*d*p.dz+l*p.rz,
    [dir*n[0]*p.dx+n[1]*p.rx,0,dir*n[0]*p.dz+n[1]*p.rz],d+l,h,c,sky);
  const band=(lo,hi,c,light) => {
    const face=[1,0];
    m.q(v(0,-half,lo,face,c,light),v(0,half,lo,face,c,light),
      v(0,half,hi,face,c,light),v(0,-half,hi,face,c,light));
    for (const k of [-1,1]) {
      const side=[0,k], l=k*half;
      m.q(v(0,l,lo,side,c,light),v(-3,l,lo,side,c,light),
        v(-3,l,hi,side,c,light),v(0,l,hi,side,c,light));
    }
  };
  band(-10,-2,concrete,.74);
  band(-2,-1.2,base,.62);
  band(-1.2,-.79,lip,.68);
}

// Coordinates follow the centre of the two tubes. The roof ends at
// Jinnah match the map. At Khayaban they are estimates from the ramps.
function roof(m,town,cell,x,z,dx,sign,from,to,half,floor,top) {
  const key = cell.pack === 'isb' ? 'isb:' : '';
  const dz=sign*Math.sqrt(1-dx*dx);
  const point=(s,l)=>[x+dx*s-dz*l,z+dz*s+dx*l];
  const here=s=>town.cells.get(key+cellOf(...point(s,0)))===cell;
  const y=floor+5.22;
  const v=(s,l,h,n,c,sky) => {
    const [u,w]=point(s,l);
    return m.v(u,h,w,n,n[1] ? s : s+l,n[1] ? l : h,c,sky);
  };
  const face=(a,b,c,d,n,col,light)=>m.q(...[a,b,c,d].map(p=>v(...p,n,col,light)));
  for (let s=from;s<to;s+=4) {
    const t=Math.min(s+4,to);
    if (!here((s+t)/2)) continue;
    face([s,-half,y],[s,half,y],[t,half,y],[t,-half,y],[0,-1,0],base,.55);
    face([s,-half,top],[s,half,top],[t,half,top],[t,-half,top],[0,1,0],concrete,.84);
    for (const k of [-1,1]) {
      const l=k*half;
      face([s,l,y],[t,l,y],[t,l,top],[s,l,top],[-dz*k,0,dx*k],concrete,.78);
      if (k<0 ? s===from : t===to) {
        const u=k<0 ? s : t, normal=[dx*k,0,dz*k];
        face([u,-half,y],[u,half,y],[u,half,top-.2],[u,-half,top-.2],normal,concrete,.79);
        face([u,-half,top-.2],[u,half,top-.2],[u,half,top],[u,-half,top],normal,lip,.93);
      }
    }
  }
}
