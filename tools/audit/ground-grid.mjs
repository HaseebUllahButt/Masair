// Sample Murree Road at one metre intervals. Compare each drawn surface
// with the same short vertical wheel check as turn_test, including decks.
import { Vector3 } from 'three';
import { around, route, world } from '../drawn.mjs';

const from = Number(process.argv[2] ?? 0), to = Number(process.argv[3] ?? 9000);
const a = new Vector3(), b = new Vector3();
let samples = 0, empty = 0, missed = 0, surfaces = 0;
function check(x, z, y) {
  return world.cast(a.set(x, y + .4, z), b.set(x, y - .4, z), false) < 1;
}

// Collect the visible meshes before the physics filter drops any triangles.
const meshes = new Set(), add = world.add, drop = world.drop;
world.add = function (root, ...args) {
  root.traverse(o => { if (o.isMesh) meshes.add(o); });
  return add.call(this, root, ...args);
};
world.drop = function (root) {
  root.traverse(o => meshes.delete(o));
  return drop.call(this, root);
};

const key = (x,z) => x * 65536 + z;
for (let first = from; first <= to; first += 128) {
  const cells = new Map(), points = [];
  for (let s = first; s <= Math.min(to, first + 127); s++) {
    const p = route.north.at(s, {});
    if (s % 16 === 0 || s === first) around(p.x, p.z, 66);
    for (let lat = -40; lat <= 40; lat++) {
      const x = p.x + lat * p.rx, z = p.z + lat * p.rz;
      const k = key(Math.floor(x / 4), Math.floor(z / 4));
      if (!cells.has(k)) cells.set(k, []);
      const pt = { s, lat, x, z, hit: false, miss: false };
      cells.get(k).push(pt);
      points.push(pt);
    }
  }
  // Project the unfiltered triangles onto the sample grid. Interpolate
  // the height directly, independent of the wheel contact code.
  for (const mesh of meshes) {
    const g = mesh.geometry, pos = g.attributes.position.array, ix = g.index.array;
    const { x: ox, y: oy, z: oz } = mesh.position;
    // Compare at the same world precision as the wheel triangles. Adding
    // the tile origin in double precision moves the edge of a parapet or
    // roof by a fraction of a millimetre. Do not widen the wheel probe.
    const f = Math.fround;
    for (let i = 0; i < ix.length; i += 3) {
      const u = ix[i]*3, v = ix[i+1]*3, w = ix[i+2]*3;
      const x = f(ox + pos[u]), z = f(oz + pos[u+2]);
      const dx = f(ox + pos[v])-x, dz = f(oz + pos[v+2])-z;
      const ex = f(ox + pos[w])-x, ez = f(oz + pos[w+2])-z, det = dx*ez - dz*ex;
      if (Math.abs(det) < 1e-9) continue;
      const hi = Math.floor((x + Math.max(0, dx, ex))/4), end = Math.floor((z + Math.max(0, dz, ez))/4);
      for (let j = Math.floor((x + Math.min(0, dx, ex))/4); j <= hi; j++)
        for (let k = Math.floor((z + Math.min(0, dz, ez))/4); k <= end; k++) {
          const list = cells.get(key(j,k));
          if (!list) continue;
          for (const p of list) {
            const bx = p.x-x, bz = p.z-z, l = (bx*ez - bz*ex)/det, r = (dx*bz - dz*bx)/det;
            if (l < 0 || r < 0 || l+r > 1) continue;
            const y = oy + pos[u+1]*(1-l-r) + pos[v+1]*l + pos[w+1]*r;
            p.hit = true;
            surfaces++;
            if (!check(p.x,p.z,y) && !p.miss) {
              p.miss = true;
              if (++missed <= 10) console.log('Missing contact',p.s,p.lat,p.x,p.z,y);
            }
          }
        }
    }
  }
  for (const p of points) if (!p.hit && ++empty <= 10) console.log('No surface',p.s,p.lat,p.x,p.z);
  samples += points.length;
}
if (from <= 4149 && to >= 4149) {
  // The two original wild ride samples lie between grid points.
  around(253.88,-2686);
  for (const [x,z,y] of [[253.87845,-2685.92992,4.10714],[253.90348,-2686.01927,4.10791]])
    if (!check(x,z,y)) { console.log('Miss at',x,z); missed++; }
}
console.log({ from, to, samples, surfaces, empty, missed });
if (empty || missed || !samples) process.exitCode = 1;
