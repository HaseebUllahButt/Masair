// The parked motorbikes of the near blocks. A block of 64 m used to bring all its bikes in full, up to 370 at once in a market street.
// Here each bike has the form that fits its own distance, and all bikes of one form are one draw for the painted parts and one for
// the rest. Far blocks keep the few boxes per bike of roadside.js.
import * as THREE from 'three';
import { ownDepth } from '../core/kinds.js';
import { cityLike } from './material.js';
import { Mesh, Frame } from './mesh.js';
import { BIKE_PAINT, bike, bikePlain, bikeLight, bikeBox } from './props.js';

const FULL = [8, 20, 24, 30], PLAIN = [16, 32, 42, 60], MOST = [6, 34, 44, 60], CAP = [60, 200, 520, 420], BOX = 26; // the forms: full, plain, light, and the light ones in the mirrors
const REAR = 55; // metres: farther back a bike is a few points in the mirror
const MARK = 0xff00ff, C = BIKE_PAINT.map(c => new THREE.Color(c)); // in the shapes the paint is a colour that no other part has
/** one form in two shapes: what is painted (white here, each bike gives the colour) and all the rest */
function shape(draw) {
  const M = new Mesh(4096); draw(new Frame(M, 0, 0, 0, 1, 0), { of: () => MARK, is: () => false, in: (a, b) => (a + b) / 2 }); const g = M.done(0, 0, 0), paint = [], rest = [], hit = i => g.col[i * 4] === 255 && !g.col[i * 4 + 1] && g.col[i * 4 + 2] === 255;
  for (let i = 0; i < g.idx.length; i += 3) (hit(g.idx[i]) ? paint : rest).push(g.idx[i], g.idx[i + 1], g.idx[i + 2]); const white = g.col.slice(); for (let i = 0; i < g.col.length; i += 4) if (hit(i / 4)) white[i + 1] = 255;
  return [[paint, white], [rest, white]].map(([l, col]) => ({ ...g, pos: g.pos.slice(), nor: g.nor.slice(), uv: g.uv.slice(), aux: g.aux.slice(), col: col.slice(), idx: new Uint16Array(l) }));
}
export class Bikes {
  constructor(group, mat, toGeometry, level) {
    this.level = level; this.at = new THREE.Vector3(1e9, 0, 0); this.look = new THREE.Vector3(0, 0, -1); this.dirty = true; this.warm = 30; const skin = this.mat = cityLike(mat, 'bikes', 'city bikes');
    this.sets = [(F, R) => bike(F, 0, 0, -Math.PI / 2, R), (F, R) => bikePlain(F, -Math.PI / 2, R), (F, R) => bikeLight(F, -Math.PI / 2, R), (F, R) => (level ? bikeLight : bikeBox)(F, -Math.PI / 2, R)].map((draw, k) => shape(draw).map((g, j) => {
      const m = new THREE.InstancedMesh(toGeometry(g), skin, CAP[k]), rear = k === 3; m.count = 0; m.frustumCulled = false; m.castShadow = !rear; m.receiveShadow = true; m.name = 'bikes ' + ['full', 'plain', 'light', 'mirror'][k] + (j ? '' : ' paint'); if (!j) m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(CAP[k] * 3).fill(1), 3); m.userData.all = 0;
      m.onBeforeRender = (r, s, camera) => { if (level && (camera.name === 'rear') !== rear) m.count = 0; }; m.onAfterRender = () => { m.count = m.userData.all; if (this.warm && !k && !j) this.warm--; }; group.add(ownDepth(m)); return m; }));
  }
  /** cells: the blocks of the city. Those shown in full have .bikes: x, y, z, rx, rz, paint (+ 10: it stands behind other things) */
  update(p, dir, cells) {
    if (!this.dirty && this.at.distanceToSquared(p) < 4 && this.look.dot(dir) > .985) return; this.dirty = false; this.at.copy(p); this.look.copy(dir); const n = [0, 0, 0, 0], { level } = this, all = this.all ??= []; all.length = 0;
    for (const c of cells) if (c.show === 0 && !c.hid && c.bikes) for (let a = c.bikes, i = 0; i < a.length; i += 6) { const x = a[i] - p.x, z = a[i + 2] - p.z, f = x * dir.x + z * dir.z, side = Math.abs(x * dir.z - z * dir.x), d = Math.hypot(x, z); if (d > 9 && f > 0 && side > 10 + f * 1.7 || (level ? d > REAR && f < -5 : d > 9 && f < -2)) continue; /* a phone has no mirrors */ all.push([d, f < -5, a, i]); }
    all.sort((a, b) => a[0] - b[0]);
    for (const [d, behind, a, i] of all) {
      const t = a[i + 5], k = !level ? d < FULL[0] && t < 10 && n[0] < MOST[0] ? 0 : d < PLAIN[0] ? 1 : d < BOX ? 2 : 3 : behind ? 3 : d < FULL[level] && t < 10 && n[0] < MOST[level] ? 0 : d < PLAIN[level] && n[1] < CAP[1] ? 1 : 2; if (n[k] >= CAP[k]) continue; const o = n[k]++ * 16, q = C[t % 10];
      for (const m of this.sets[k]) { const e = m.instanceMatrix.array; e[o] = a[i + 3]; e[o + 1] = 0; e[o + 2] = a[i + 4]; e[o + 3] = 0; e[o + 4] = 0; e[o + 5] = 1; e[o + 6] = 0; e[o + 7] = 0; e[o + 8] = -a[i + 4]; e[o + 9] = 0; e[o + 10] = a[i + 3]; e[o + 11] = 0; e[o + 12] = a[i]; e[o + 13] = a[i + 1]; e[o + 14] = a[i + 2]; e[o + 15] = 1; if (m.instanceColor) q.toArray(m.instanceColor.array, o / 16 * 3); }
      if (level && !behind && d < 12 && f_(a, i, p, dir) < 2 && n[3] < CAP[3]) this.copy(k, o / 16, n[3]++); // beside the rider: the mirrors show it too
    }
    this.sets.forEach((s, k) => { for (const m of s) { if (!n[k] && this.warm) { m.instanceMatrix.array.fill(0, 0, 16); m.count = 1; } else m.count = n[k]; /* in the first pictures one without size, so nothing is new for the card during the ride */ m.userData.all = m.count; m.visible = m.count > 0; for (const l of [m.instanceMatrix, m.instanceColor]) if (l) { l.clearUpdateRanges(); l.addUpdateRange(0, m.count * l.itemSize); l.needsUpdate = true; } } });
  }
  copy(k, i, j) { this.sets[3].forEach((m, l) => { const s = this.sets[k][l]; m.instanceMatrix.array.set(s.instanceMatrix.array.subarray(i * 16, i * 16 + 16), j * 16); m.instanceColor?.array.set(s.instanceColor.array.subarray(i * 3, i * 3 + 3), j * 3); }); }
  dispose() { for (const s of this.sets) for (const m of s) { m.removeFromParent(); m.geometry.dispose(); m.dispose(); } this.mat.dispose(); }
}
const f_ = (a, i, p, dir) => (a[i] - p.x) * dir.x + (a[i + 2] - p.z) * dir.z;
/** what the rider and a falling bike can touch: the body and the handlebar of each parked bike, as plain boxes */
export function bikeBoxes(list, box) { for (let i = 0; i < list.length; i += 6) { const [x, y, z, rx, rz] = list.subarray(i, i + 5), at = [x, y, z, -rz, rx]; box(at, -.92, .92, .08, .84, .1); box(at, .3, .42, .9, 1.05, .34); } }
