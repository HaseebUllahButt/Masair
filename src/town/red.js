const clamp = (t, a, b) => Math.min(b, Math.max(a,t));

// Local +Z is towards D-Chowk, +X is the north side of Jinnah Avenue.
// Each sample gives running height, centre offset south and lane offset.
export function redPath({start, step, track}) {
  const end = start + (track.length - 1)*step;
  function at(s, dir = 0) {
    const t = clamp((s-start)/step, 0, track.length-1);
    const i = Math.min(Math.floor(t), track.length-2), a = track[i], b = track[i+1];
    const f = j => a[j]+(b[j]-a[j])*(t-i);
    return {x: -f(1)+dir*f(2), y:f(0), half:f(2)+1.81};
  }
  // Wall tops above the bus lane at each change of bank slope.
  // The two banks differ beside Faisal Avenue and 7th Avenue.
  function cap(s,side) {
    if (s>=3510) return Math.max(.84,75.9-at(s).y);
    const bank = s>=-470 && s<=-310 ? [
      [-470,.84,.84],[-450,3.2,1.1],[-440,4.8,1.7],[-420,4.8,1.7],
      [-400,4,1.7],[-380,3.2,2],[-360,2.4,2],[-330,1.2,1.2],[-310,.84,.84],
    ] : s>=360 && s<=500 ? [
      [360,.84,.84],[390,2.8,2.5],[420,2.7,2.6],[470,1.25,1.4],[500,.84,.84],
    ] : s>=1690 && s<=1870 ? [
      [1690,.84,.84],[1720,.84,2.2],[1770,.84,2.2],[1850,.84,1.7],
      [1860,.84,1.4],[1870,.84,.84],
    ] : null;
    if (!bank) return .84;
    const col=side<0 ? 1 : 2;
    for (let i=1;i<bank.length;i++) {
      const a=bank[i-1], b=bank[i];
      if (s<=b[0]) return a[col]+(b[col]-a[col])*(s-a[0])/(b[0]-a[0]);
    }
    return .84;
  }
  return {start, end, step, at, cap};
}

// Use the same frame as the station and bus models, including the
// sloping approaches and the wider boarding platforms. The bank ends
// inside the 23 cm wall. No land is raised under a bridge.
export function redBed(data) {
  const [X,Z] = data.origin, [A,B] = data.axis;
  const path = redPath(data);
  function local(x,z) {
    x -= X; z -= Z;
    return { s:x*A+z*B, l:x*B-z*A };
  }
  function touches(x,z,size) {
    const {s,l} = local(x+size/2,z+size/2);
    const r = .71*size;
    return Math.abs(l) <= r+18 && s+r >= path.start && s-r <= path.end+.25;
  }
  function bed(x,z,y,extra=0) {
    const {s,l} = local(x,z);
    if (Math.abs(l)>18 || s<path.start || s>path.end+extra) return y;
    const p = path.at(s);
    return Math.abs(l-p.x) <= p.half-.1 ? Math.min(y,p.y-.16) : y;
  }
  function point(s,side) {
    const p=path.at(s), l=p.x+side*p.half;
    return {x:X+A*s+B*l, z:Z+B*s-A*l, y:p.y, nx:side*B, nz:-side*A};
  }
  return { ...path, local, touches, bed, point };
}

// A 4 m terrain triangle can span both the high bank and the Metro
// floor. Cut it along the actual wall, never at the nearest grid point.
// The 10 m sections are straight between samples, even at a platform.
export function redBank(red, hard, x0, z0, size) {
  if (!red?.touches(x0,z0,size)) return null;
  const cache = new Map();
  function vertex(i) {
    if (cache.has(i)) return cache.get(i);
    const x=hard.p[i*3], y=hard.p[i*3+1], z=hard.p[i*3+2];
    const {s,l}=red.local(x,z), p=red.at(s);
    const v={i,x,y,z,s,l,edge:Math.abs(l-p.x)-p.half,dy:y-p.y};
    cache.set(i,v);
    return v;
  }
  function emit(poly, like, lower=false) {
    const k=like*4, c=hard.c, m=hard.l;
    const ids=poly.map(p => {
      const y=lower ? Math.min(p.y,red.at(p.s).y-.16) : p.y;
      if (p.i != null && p.y===y) return p.i;
      return hard.v(p.x,y,p.z,0,1,0,p.x,p.z,[c[k]/255,c[k+1]/255,c[k+2]/255],
        c[k+3]/255,m[k],m[k+1],m[k+2]/255,m[k+3]);
    });
    for (let i=2;i<ids.length;i++) hard.t(ids[0],ids[i-1],ids[i]);
  }
  // First polygon is on the negative side of the plane.
  function split(poly, distance) {
    const parts=[[],[]];
    for (let i=0;i<poly.length;i++) {
      const a=poly[i], b=poly[(i+1)%poly.length], u=distance(a), v=distance(b);
      if (u<=0) parts[0].push(a);
      if (u>=0) parts[1].push(a);
      if (u*v>=0) continue;
      const t=u/(u-v), lerp=k=>a[k]+t*(b[k]-a[k]);
      const p={s:lerp('s'),l:lerp('l'),x:lerp('x'),y:lerp('y'),z:lerp('z')};
      parts[0].push(p); parts[1].push(p);
    }
    return parts;
  }
  return (a,b,c) => {
    const A=vertex(a), B=vertex(b), C=vertex(c);
    const lo=Math.min(A.s,B.s,C.s), hi=Math.max(A.s,B.s,C.s);
    if (lo>=red.end+red.step || hi<=red.start || Math.min(A.edge,B.edge,C.edge)>2 ||
        Math.max(A.dy,B.dy,C.dy)<-.5) return false;
    let rest=[A,B,C];
    for (let s=Math.floor(lo/red.step)*red.step;s<hi;s+=red.step) {
      const [piece,next]=split(rest,p=>p.s-s-red.step);
      rest=next;
      if (s<red.start || s>red.end) { emit(piece,a); continue; }
      // Close the far end just behind the last sample so the end
      // face cannot cross the track after rounding to mesh coordinates.
      let inside=piece;
      if (s===red.end) {
        const [cap,back]=split(piece,p=>p.s-red.end-.25);
        emit(back,a);
        inside=cap;
      }
      for (const side of [-1,1]) {
        const [keep,out]=split(inside,p=>{
          const q=red.at(p.s);
          return side*(p.l-q.x)-q.half+.1;
        });
        emit(out,a);
        inside=keep;
      }
      emit(inside,a,true);
    }
    return true;
  };
}

// The visible outer faces and the tunnel roof also stop the rider.
// Build them once in the ground mesh. The bus model keeps the insides,
// the coping and the elevated spans that pass above the roads.
export function redWalls(red, hard, x, z, size) {
  if (!red?.touches(x,z,size)) return;
  const cement = [.76,.74,.69], joint = [.7,.68,.62];
  for (let s=red.start; s<red.end; s+=red.step) {
    if (s>=-310 && s<360 || s>=1870 && s<1970) continue;
    const end=s+red.step, mid=red.point((s+end)/2,0);
    if (mid.x<x || mid.x>=x+size || mid.z<z || mid.z>=z+size) continue;
    for (const side of [-1,1]) {
      const v=(t,top) => {
        const p=red.point(t,side), h=top ? red.cap(t,side) : -2;
        return hard.v(p.x,p.y+h,p.z,p.nx,0,p.nz,t,h,s%30 ? cement : joint,top ? .94 : .68);
      };
      hard.q(v(s,false),v(end,false),v(end,true),v(s,true));
    }
    if (s>=3640) {
      const v=(t,side) => {
        const p=red.point(t,side);
        return hard.v(p.x,75.8,p.z,0,1,0,p.x,p.z,cement,.96);
      };
      // Cover the extra 25 cm cut behind the final bus sample.
      const far=end===red.end ? end+.25 : end;
      hard.q(v(s,-1),v(far,-1),v(far,1),v(s,1));
    }
  }
}
