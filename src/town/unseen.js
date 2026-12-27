// In a narrow lane most of the ground, the town streets, the Metro and the far houses stand behind the first row of houses.
// This marks each standing piece that no rider can see from here (list: sees.js). core/flat.js leaves marked pieces out of the
// picture and out of the mirrors, but not out of the shadow maps: a shadow may fall into the lane from a hidden house.
import { Sphere } from 'three';
import { CELL as BLOCK } from '../city/sizes.js';
const GROUPS = new Set(['ground', 'town', 'metro']), boxes = new WeakMap(), ball = new Sphere();
/** the ground below a mesh that never moves, in metres of the world: x from, to, z from, to. null: it has no place in the lists */
function under(o) {
  let q = boxes.get(o); if (q !== undefined) return q; q = null;
  if (!o.isInstancedMesh && !o.isBatchedMesh && !o.isSkinnedMesh) {
    const w = Object.hasOwn(o, 'intersectsFrustum') ? o.intersectsFrustum({ intersectsBox: b => b }) : null, s = o.geometry.boundingSphere; // most pieces bring a box in the world, the others a ball of their own
    if (w?.isBox3) q = [w.min.x, w.max.x, w.min.z, w.max.z]; else if (s) { o.updateWorldMatrix(true, false); ball.copy(s).applyMatrix4(o.matrixWorld); const { x, z } = ball.center, r = ball.radius; q = [x - r, x + r, z - r, z + r]; }
    if (q && !(q[1] - q[0] < 1200 && q[3] - q[2] < 1200)) q = null;
  }
  if (q) { q[0] += .5; q[1] -= .5; q[2] += .5; q[3] -= .5; } /* a piece of ground ends just on the edge of a block: it does not stand in the next one */ boxes.set(o, q); return q;
}
export class Unseen {
  constructor(scene, city) { this.scene = scene; this.city = city; this.any = false; this.count = 0; }
  /** hides(x, z): is this block hidden from the rider? null: all is shown */
  mark(hides) {
    if (!hides && !this.any) return; this.any = !!hides; this.count = 0;
    const see = (o, asks) => { if (!o.isMesh) return; let out = false; if (asks) { const q = under(o); if (q) { out = true; for (let x = Math.floor(q[0] / BLOCK); out && x <= Math.floor(q[1] / BLOCK); x++) for (let z = Math.floor(q[2] / BLOCK); z <= Math.floor(q[3] / BLOCK); z++) if (!asks((x + .5) * BLOCK, (z + .5) * BLOCK)) { out = false; break; } } } o.unseen = out; if (out) this.count++; };
    const one = o => see(o, hides), flat = o => see(o, hides && hides.flat); for (const g of this.scene.children) if (GROUPS.has(g.name)) g.traverse(g.name === 'metro' ? one : flat); for (const o of this.city.children) if (o.userData.kind === 'wires' || o.userData.kind === 'far') one(o);
  }
}
