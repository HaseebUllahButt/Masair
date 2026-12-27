// Faizabad. Each row covers [start, end) on the two-metre road samples.
// Keep each end on one full-width seat, even where the grade flattens.
export const spans = {
  '5191350-2':   { start:39, piers:[47,60] },
  '5191350-3':   { piers:[5,19] },
  '8043558-0':   { piers:[4,22,33,46] },
  '23378734-0':  { end:17, piers:[6] },
  '233822655-10':{ start:32, piers:[38] },
  '15056317-0':  { piers:[5,16] },
  '15056321-0':  { end:15, piers:[10] }
};
export const approach = r => spans[r.id] || ['5191339-0','5191343-0','8889412-1','5191353-2','5191353-3'].includes(r.id);

// Open ground along the diagonal through the Faizabad loops. The city
// and terrain builders must agree on which surface owns the verge.
export function rampField(x,z) {
  return z < -6940 && z > -7535 && Math.abs(x - 2010 + .7*(z+7123)) < 90;
}

// Surveyed junctions. Anchor the outer rail at the main road station and
// the first clear row of the ramp. Fill the inside shoulder to the fork.
export const mouths = {
  '5191353-3': { dir:'south', station:12528, rail:23, from:13, to:19 },
  '5191343-0': { dir:'south', station:12638, rail:8, split:true, from:11, to:21 },
  '5191339-0': { dir:'north', station:9054, rail:13, split:true, from:20, to:28 },
  '15056321-0':{ dir:'north', station:8892, rail:31, from:23, to:29 }
};

// The two isolated Metro feet on the paved crossings. Centre each kerb on
// its surveyed footing, between both road edges, with a shorter nose in
// the six-metre space between the two slip lanes.
export function pierIslands(hard,net,inside,sky,paint) {
  for(const [x0,x1,z0,z1] of net.footings){
    const x=(x0+x1)/2,z=(z0+z1)/2;
    if(!inside(x,z))continue;
    const slip=Math.hypot(x-1672.85,z+6326.08)<.5;
    if(!slip && Math.hypot(x-1716.73,z+6458.85)>.5)continue;
    const q=net.nearMain(x,z,r=>r===net.route[0]);
    const p=q.r.P.at(2*(q.i+q.t)),r=1.45,half=slip?.6:1.95;
    const level=(X,Z)=>{
      const a=net.nearMain(X,Z,r=>r===net.route[0]),b=net.nearMain(X,Z,r=>r===net.route[1]);
      return a.y+(b.y-a.y)*a.e/(a.e+b.e);
    };
    const y=level(x,z),sk=sky(x,y,z),soil=[.69,.64,.56];
    const centre=hard.v(x,y+.17,z,0,1,0,x,z,soil,sk,0,2,.47);
    const ring=[];
    for(const sign of [1,-1])for(let i=0;i<=8;i++){
      const t=Math.PI*(i/8-.5),u=sign*Math.cos(t),v=sign*Math.sin(t);
      const nx=p.dx*u+p.rx*v,nz=p.dz*u+p.rz*v;
      const X=x+p.dx*sign*half+nx*r,Z=z+p.dz*sign*half+nz*r;
      const h=level(X,Z),white=[1,1,1];
      const vertex=(d,H,top)=>hard.v(X-d*nx,h+H,Z-d*nz,top?0:nx,top?1:0,top?0:nz,
        sign*half+u*r,v*r+H,white,sk,0,0,0,paint);
      ring.push([vertex(0,-.09,false),vertex(.035,.19,false),vertex(.035,.19,true),
        vertex(.24,.19,true),hard.v(X-.24*nx,h+.19,Z-.24*nz,0,1,0,X,Z,soil,sk,0,2,.47)]);
    }
    ring.forEach((a,i)=>{
      const b=ring[(i+1)%ring.length];
      hard.q(a[0],a[1],b[1],b[0]);
      hard.q(a[2],a[3],b[3],b[2]);
      hard.t(centre,a[4],b[4]);
    });
  }
}
