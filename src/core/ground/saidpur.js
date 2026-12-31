import { smooth } from './net.js';

// Front centres, headings and widths from the five Saidpur plots.
// The last value is the floor from placeSpots less the 3 cm door sill.
const doors = [
  [-309.6, -3120.5, 90, 28.8, 6.56],       // Qasr-e-Sultan
  [-302.74, -3183.84, 95.8, 39.2, 6.75],   // Grand Avenue
  [-210.53, -3730.24, 5.5, 13.5, 6.32],    // Masha Allah Mall
  [-172.77, -4148.1, 275.8, 14.6, 7.65],   // D. Watson
  [-197.02, -4199.45, 94, 35.2, 8.07],     // Save Mart
].map(([x,z,angle,w,y]) => ({x,z,y,r:w/2,nx:Math.sin(angle*Math.PI/180),nz:-Math.cos(angle*Math.PI/180)}));

function distance(p,x,z) {
  x -= p.x; z -= p.z;
  return Math.max(Math.abs(x*p.nz-z*p.nx)-p.r, x*p.nx+z*p.nz, -x*p.nx-z*p.nz-3);
}

// Keep the map heights for the ride, the house floors and the raised divider.
// On the shop side the earth under the walk needs only a small clearance.
export function saidpurGround(town, x, z, bed) {
  if (x < -350 || x > -80 || z < -4810 || z > -2360) return bed;
  let gap = 10;
  for (const q of town.near(x,z)) {
    const id = q.S.edges[0][15];
    if (id === 23013762 || ((id === 233822657 || id === 233822658) && q.lat < 0))
      gap = Math.min(gap,q.e);
  }
  if (gap < 10) {
    // Cover the diagonal of the 4 m terrain grid, then meet the old ground.
    const y = town.height(x,z) - .025 + .025 * smooth(0,5,town.outside(x,z));
    bed = y + (bed-y) * smooth(6,10,gap);
  }
  // Rise from the outside of the walk to a short level landing.
  for (const door of doors) {
    const d = distance(door,x,z);
    if (d < 5) {
      const toStep = Math.max(0,d-.6);
      const fromWalk = Math.max(0,town.outside(x,z)-.85);
      if (fromWalk > 0) bed += (door.y-bed) * (1-smooth(3.5,5,d)) * fromWalk/(fromWalk+toStep);
    }
  }
  return bed;
}

// A four metre triangle would carry the slope of the entrance onto the
// road. Split only near the five doors. Both neighbours split a shared
// edge at the same midpoint, including the last triangle in the slope.
export function saidpurFronts(x,z,size,mesh,point) {
  const plots = doors.filter(p => p.x > x-36 && p.x < x+size+36 && p.z > z-36 && p.z < z+size+36);
  if (!plots.length) return;
  const vertices = new Map();
  function triangle(a,b,c) {
    const P = mesh.p;
    let length = 0, mid;
    for (let i=0;i<3;i++) {
      const l = (P[a*3]-P[b*3])**2+(P[a*3+2]-P[b*3+2])**2;
      if (l > 1 && l > length) {
        const u=(P[a*3]+P[b*3])/2,v=(P[a*3+2]+P[b*3+2])/2;
        if (plots.some(p => distance(p,u,v) < 7)) {
          mid = [a,b,c,u,v]; length = l;
        }
      }
      const t = a; a=b; b=c; c=t;
    }
    if (!mid) return mesh.t(a,b,c);
    const [i,j,k,u,v]=mid, key=u+' '+v;
    if (!vertices.has(key)) vertices.set(key,point(u,v,i));
    const m=vertices.get(key);
    triangle(i,m,k); triangle(m,j,k);
  }
  return triangle;
}
