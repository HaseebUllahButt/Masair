// A coarse land triangle must not climb from the tunnel floor to a
// surface road. Split it at the retaining wall and close the cut there.
export function trenchBank(town, hard, terrain, x0, z0, size) {
  if (!town?.layered || !town.streets.some(s => s.level < 0 && s.box &&
    s.box[0] < x0+size+32 && s.box[1] > x0-32 &&
    s.box[2] < z0+size+32 && s.box[3] > z0-32)) return null;

  const cache = new Map();
  // Use the same finish on both sides of the cut as on the land grid.
  function top(x,y,z,i) {
    const k=i*4, c=hard.c, l=hard.l;
    return hard.v(x,y,z,0,1,0,x,z,[c[k]/255,c[k+1]/255,c[k+2]/255],
      c[k+3]/255,l[k],l[k+1],l[k+2]/255,l[k+3]);
  }
  function sample(i) {
    if (cache.has(i)) return cache.get(i);
    const x=hard.p[3*i], y=hard.p[3*i+1], z=hard.p[3*i+2];
    let d=30, mouth=30, surface, tunnel=30, bank=-Infinity;
    for (const q of town.near(x,z)) {
      if (q.S.level < 0 || q.S.toTunnel) {
        const walk=q.S.edges[0][q.lat < 0 ? 11 : 12];
        d=Math.min(d,q.e-walk-.21);
        // At both mouths of the 7th Avenue cut the upper service
        // roads stand well back. Continue the bank behind the wall,
        // clear of the sloping approach on the inside of the wall.
        const way=q.S.edges[0][15];
        if ((way===1536189513 || way===1536189514) && q.e<10)
          bank=Math.max(bank,q.y+4.7);
        if (q.S.level<0) tunnel=Math.min(tunnel,q.e);
        else mouth=Math.min(mouth,q.e);
      } else if (!q.S.level && (!surface || q.e < surface.e)) surface=q;
    }
    // At the open ends both roads return to the same grade. A narrow
    // median there belongs to the floor, not the hillside above.
    let rise=tunnel<13 ? town.lower(x,z,terrain.height(x,z),true,true)-y : 0;
    // The wider cut under the low approach must not pull the top of
    // its retaining wall down across the adjacent surface carriageway.
    if (surface && surface.e < 4 && mouth < 13 && tunnel < 15 && surface.y-y > 3)
      rise=Math.max(rise,surface.y-y-.22);
    if (bank>y && (!surface || surface.e>6))
      rise=Math.max(rise,Math.min(terrain.height(x,z)-.22,bank)-y);
    const h=y+Math.max(0,rise)*Math.max(0,Math.min(1,(rise-1)/1.5));
    const o={x,y,z,h,d,i,j:h>y+.005 && d>=0 ? top(x,h,z,i) : i};
    cache.set(i,o);
    return o;
  }
  return (a,b,c) => {
    const A=sample(a), B=sample(b), C=sample(c);
    if (A.d>=0 && B.d>=0 && C.d>=0) return hard.t(A.j,B.j,C.j);
    if (A.d<0 && B.d<0 && C.d<0) return hard.t(a,b,c);
    const low=[], high=[], face=[], ring=[A,B,C];
    for (let n=0;n<3;n++) {
      const p=ring[n],q=ring[(n+1)%3];
      if (p.d<0) low.push(p.i); else high.push(p.j);
      if ((p.d<0)===(q.d<0)) continue;
      const t=p.d/(p.d-q.d), x=p.x+t*(q.x-p.x), z=p.z+t*(q.z-p.z);
      const y=p.y+t*(q.y-p.y), h=p.h+t*(q.h-p.h);
      const like=p.d<0 ? q.i : p.i;
      low.push(top(x,y,z,like));
      high.push(top(x,h,z,like));
      face.push({x,y,z,h});
    }
    for (const p of [low,high]) {
      hard.t(p[0],p[1],p[2]);
      if (p.length===4) hard.t(p[0],p[2],p[3]);
    }
    // Face the exposed earth into the cut above the concrete wall.
    const [p,q]=face, dx=q.x-p.x, dz=q.z-p.z, length=Math.hypot(dx,dz);
    if (length<1e-5 || Math.max(p.h-p.y,q.h-q.y)<.001) return;
    const inside=ring.find(v=>v.d<0);
    const sign=Math.sign(dz*(inside.x-p.x)-dx*(inside.z-p.z));
    const side=(v,y,u)=>hard.v(v.x,y,v.z,sign*dz/length,0,-sign*dx/length,
      u,y,[.62,.55,.47],.8,2,2);
    hard.q(side(p,p.y,0),side(q,q.y,length),side(q,q.h,length),side(p,p.h,0));
  };
}
