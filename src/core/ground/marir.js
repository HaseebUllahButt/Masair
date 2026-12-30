// Marir. Both roads stay at street level. The channels go under them.
// The banks, water level and buried drain section are estimates in metres.
export const leh = {
  pts: [[-251,-485],[-186,-445],[-116,-390],[-66,-330],[-37,-272],
    [-14,-222],[8,-206],[34,-185],[58,-165]],
  w: 15
};
export const drain = { pts: [[44,-386],[112,-379]], w: 3 };
export const waterLevel = -10.1;

function fade(t) {
  t = Math.min(1,Math.max(0,t));
  return t*t*(3-2*t);
}

export function bankDistance(x,z,line) {
  let best = Infinity;
  for (let i=1; i<line.pts.length; i++) {
    const [a,b] = line.pts[i-1], dx = line.pts[i][0]-a, dz = line.pts[i][1]-b;
    const t = Math.max(0,Math.min(1,((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz)));
    best = Math.min(best,(x-a-t*dx)**2+(z-b-t*dz)**2);
  }
  return Math.sqrt(best)-line.w;
}

// Keep the shop plots level up to and behind Moti Mahal Plaza. Round off
// the join to the old height grid outside the street and behind the houses.
export function marirHeight(x,z,base) {
  const axis = z > -215 ? 11-(z+215)*.8 : z > -315 ? 11-(z+215)*.54 : Math.min(89,65-(z+315)*.18);
  const plaza = fade((-z-170)/48)*fade((z+340)/40);
  const side = x-axis;
  const weight = fade((83+plaza*(side>0?64:0)-Math.abs(side))/37)
    * fade((-z-29)/35)*fade((z+594)/40);
  const level = base + (-4.65-base)*weight;
  if (x < -95 || x > 90 || z < -360 || z > -130) return level;
  // The bank below Abdullah Cloth runs steeply up to the pavement.
  // Keep the channel bed and flatten the approaches on the shop side.
  const shop = fade((z+208-.76*x)/10)*fade((x+38)/14)*fade((38-x)/16);
  const bank = bankDistance(x,z,leh);
  const cut = fade((x+95)/46)*fade((z+360)/62)*fade((13-8*shop-bank)/(9-6*shop));
  return level + (waterLevel-1-level)*cut;
}

export const tipu = r => r.id === '1302809154-0' || r.id === '1302809155-0' || r.id === '1302809156-0';

// Distances along each carriageway. Keep the parapet at full height
// past both banks and the two ends of the open cut, then slope it down.
const northWalls = [[1592,1648]];
const southWalls = [[19866,19880],[19904,19960]];
export function marirWall(dir,s) {
  if (dir===1 && s>=1592 && s<1648 || dir===2 && s>=19866 && s<19960)
    return (dir===1 ? northWalls : southWalls).find(([lo,hi])=>s>=lo && s<hi);
}

// Tipu Road, KartaView 30 June 2024. Grey concrete and band on the ramps
// (1999499945, 1999499993), red bar (1999499849), boards and lamps on
// the outside of the bend (1999499929, 1999499913). Spacing estimated.
const grey = [.82,.81,.78], black = [.14,.14,.15], white = [1,1,1];
const roofY = -5.1, topY = -4.72;
// The mapped tunnel starts on the approach. Leave it open until even
// the lower edge of the red bar clears a van by a useful margin.
const bar = roofY-.1;
const covered = p => p && p[1] <= bar-3+.001;
export function tipuPanel(mesh,net,a,b,soil,dirt,sky) {
  const roof = a.r.kind === 'underpass' && covered(a.c), w = a.hw;
  const entry = roof && !covered(a.r.pts[a.i-1]);
  const point = (o,d,y,nx,ny,c=grey,light=.7) => mesh.v(
    o.c[0]+o.rx*d,y,o.c[2]+o.rz*d,nx*o.rx,ny,nx*o.rz,
    o.s,ny ? d : y,c,light);
  for (const side of [-1,1]) {
    const edge = side*w;
    const lip = o => Math.max(o.c[1],topY);
    // Keep the cap outside the upper roadway, including at the two forks.
    const cap = o => {
      const d = edge+.28*side;
      if (o.r.kind==='underpass' && covered(o.c) ||
          net.onOther(o.c[0]+o.rx*d,o.c[2]+o.rz*d,-4.65,o.r,.45,1.1)) return lip(o);
      return lip(o)+.93*fade((-4.8-o.c[1])/.65);
    };
    const ca=cap(a), cb=cap(b);
    const wall = (u,v,m,n,c) => mesh.q(
      point(a,edge,u,-side,0,c),point(b,edge,v,-side,0,c),
      point(b,edge,n,-side,0,c),point(a,edge,m,-side,0,c));
    const ya=a.c[1]-.15, yb=b.c[1]-.15;
    if (!roof && Math.min(ca-ya,cb-yb)>.78) {
      wall(ya,yb,ca-.65,cb-.65,grey);
      wall(ca-.65,cb-.65,ca-.46,cb-.46,black);
      wall(ca-.46,cb-.46,ca,cb,grey);
    } else wall(ya,yb,ca,cb,roof ? [.54,.52,.5] : grey);
    const back=edge+side*.28;
    mesh.q(point(a,edge,ca,0,1),point(b,edge,cb,0,1),point(b,back,cb,0,1),point(a,back,ca,0,1));
    if (ca>lip(a) || cb>lip(b)) mesh.q(point(a,back,ca,side,0),point(b,back,cb,side,0),
      point(b,back,lip(b),side,0),point(a,back,lip(a),side,0));
    // Match the land texture in world metres. Carry the bank over the
    // last lowered cell, then tuck it under the level shop forecourt.
    const bank = (o,off,drop) => {
      const d = edge+side*off, x = o.c[0]+o.rx*d, z = o.c[2]+o.rz*d;
      const y = lip(o)-drop;
      return mesh.v(x,y,z,0,1,0,x,z,soil,sky(x,y,z),dirt,0,.15);
    };
    mesh.q(bank(a,.28,0),bank(b,.28,0),bank(b,8,.04),bank(a,8,.04));
    mesh.q(bank(a,8,.04),bank(b,8,.04),bank(b,11,.3),bank(a,11,.3));
  }
  if (!roof) return;
  for (const n of [-1,1]) {
    const y=n<0 ? roofY : topY;
    mesh.q(point(a,-w,y,0,n),point(b,-w,y,0,n),point(b,w,y,0,n),point(a,w,y,0,n));
  }
  if (entry || b.i===a.r.pts.length-1) {
    const o=entry?a:b, sign=entry?-1:1;
    const end=(d,y,c)=>mesh.v(o.c[0]+o.rx*d,y,o.c[2]+o.rz*d,
      sign*o.dx,0,sign*o.dz,d,y,c,.8);
    const face=(bottom,top,c)=>mesh.q(end(-w,bottom,c),end(w,bottom,c),end(w,top,c),end(-w,top,c));
    face(roofY,topY,grey);
    if (entry) face(bar,roofY,[.72,.07,.04]);
    else {
      // Return the two ramp walls across the top of the tunnel portal.
      // The bridge path stays level and clear up to this wall.
      const cap=(d,u,y,n,up=0)=>mesh.v(
        o.c[0]+o.rx*d+o.dx*u,y,o.c[2]+o.rz*d+o.dz*u,
        o.dx*n,up,o.dz*n,d,y+u,grey,.8);
      const h=topY+.93, r=w+.28;
      for (const u of [0,-.32]){
        const n=u===0?1:-1;
        mesh.q(cap(-r,u,topY,n),cap(r,u,topY,n),cap(r,u,h,n),cap(-r,u,h,n));
      }
      // Close both ends where the cross wall meets the ramp walls.
      for (const side of [-1,1]){
        const end=(u,y)=>mesh.v(
          o.c[0]+o.rx*side*r+o.dx*u,y,o.c[2]+o.rz*side*r+o.dz*u,
          o.rx*side,0,o.rz*side,u,y,grey,.8);
        mesh.q(end(0,topY),end(-.32,topY),end(-.32,h),end(0,h));
      }
      mesh.q(cap(-r,0,h,0,1),cap(r,0,h,0,1),cap(r,-.32,h,0,1),cap(-r,-.32,h,0,1));
    }
  }
  if (entry || a.i%2) return;
  // Follow the actual wall chord, even at the two tight bends.
  const x=a.c[0]-w*a.rx,z=a.c[2]-w*a.rz,dx=b.c[0]-w*b.rx-x,dz=b.c[2]-w*b.rz-z;
  const length=Math.hypot(dx,dz), scale=Math.min(1,(length-.04)/1.65);
  if (scale<.45) return;
  const at=(u,y,d,c,lit=0)=>mesh.v(x+.5*dx+(u*scale*dx-d*dz)/length,
    roofY+y,z+.5*dz+(u*scale*dz+d*dx)/length,
    -dz/length,lit ? -.7 : 0,dx/length,u,y,c,.92,0,0,0,lit);
  mesh.q(at(-.82,-.94,.018,white),at(.82,-.94,.018,white),
    at(.82,-.37,.018,white),at(-.82,-.37,.018,white));
  for (let i=-2; i<=2; i++) {
    const p=(u,y)=>at(i*.30+u,y,.027,black);
    for (const k of [-1,1]) mesh.q(p(-.14,-.65+k*.23),p(-.035,-.65+k*.23),p(.14,-.65),p(.035,-.65));
  }
  mesh.q(at(-.16,-.22,.04,white,128),at(.16,-.22,.04,white,128),
    at(.16,-.06,.2,white,128),at(-.16,-.06,.2,white,128));
}
