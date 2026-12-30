// The parked motorbikes of the near blocks. A block of 64 m used to bring all its bikes in full, up to 370 at once in a market street.
// Here each bike has the form that fits its own distance, and all bikes of one model and form are one draw: the graphics card gives each its own
// paint, stripes and dust and turns its handlebar (PARK in bikeshapes.js). Far blocks keep the few boxes per bike of roadside.js.
import * as THREE from 'three';
import { ownDepth } from '../core/kinds.js';
import { cityLike } from './material.js';
import { MODELS, bikeShape, inks, modelOf, plainOf, leans, tipOf, LEAN, SHIFT, TIP, UP } from './bikeshapes.js';

const FULL = [8, 20, 24, 30], PLAIN = [16, 32, 42, 60], MOST = [6, 34, 44, 60], BOX = 26; // the forms: near, middle, light, and the light ones in the mirrors
const REAR = 55; // metres: farther back a bike is a few points in the mirror
// the draws: each model near, each model in the middle, all models light, all models in the mirrors
const FORMS = [...MODELS.map((_, i) => [i, 0]), ...MODELS.map((_, i) => [i, 1]), [0, 2], [0, 2]], LIGHT = 8, MIRROR = 9, CAP = [60, 60, 40, 20, 200, 90, 60, 30, 520, 420];
export class Bikes {
  constructor(group, mat, toGeometry, level) {
    this.level = level; this.at = new THREE.Vector3(1e9, 0, 0); this.look = new THREE.Vector3(0, 0, -1); this.dirty = true; this.warm = 30; const skin = this.mat = cityLike(mat, 'bikes', 'city bikes');
    this.sets = FORMS.map(([model, form], k) => {
      const m = new THREE.InstancedMesh(toGeometry(bikeShape(model, k === MIRROR && !level ? 3 : form)), skin, CAP[k]), rear = k === MIRROR; m.count = 0; m.frustumCulled = false; m.castShadow = !rear; m.receiveShadow = true; m.name = 'bikes ' + (rear ? 'mirror' : k === LIGHT ? 'light' : (form ? 'plain ' : 'full ') + MODELS[model]); m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(CAP[k] * 3).fill(1), 3); m.userData.all = 0;
      m.onBeforeRender = (r, s, camera) => { if (level && (camera.name === 'rear') !== rear) m.count = 0; }; m.onAfterRender = () => { m.count = m.userData.all; if (this.warm && !k) this.warm--; }; group.add(ownDepth(m)); return m; });
  }
  /** cells: the blocks of the city. Those shown in full have .bikes: x, y, z, rx, rz, look (packLook in bikeshapes.js), tilt to the front */
  update(p, dir, cells) {
    if (!this.dirty && this.at.distanceToSquared(p) < 4 && this.look.dot(dir) > .985) return; this.dirty = false; this.at.copy(p); this.look.copy(dir); const n = this.n ??= new Int32Array(CAP.length), { level } = this, all = this.all ??= []; let full = 0; all.length = 0; n.fill(0);
    for (const c of cells) if (c.show === 0 && !c.hid && c.bikes) for (let a = c.bikes, i = 0; i < a.length; i += 7) { const x = a[i] - p.x, z = a[i + 2] - p.z, f = x * dir.x + z * dir.z, side = Math.abs(x * dir.z - z * dir.x), d = Math.hypot(x, z); if (d > 9 && f > 0 && side > 10 + f * 1.7 || (level ? d > REAR && f < -5 : d > 9 && f < -2)) continue; /* a phone has no mirrors */ all.push([d, f < -5, a, i]); }
    all.sort((a, b) => a[0] - b[0]);
    for (const [d, behind, a, i] of all) {
      const look = a[i + 5], model = modelOf(look), near = d < FULL[level] && !plainOf(look) && full < MOST[level]; let k = level && behind ? MIRROR : near && n[model] < CAP[model] ? model : d < PLAIN[level] && n[4 + model] < CAP[4 + model] ? 4 + model : level || d < BOX ? LIGHT : MIRROR; if (n[k] >= CAP[k]) continue; if (k < 4) full++; const o = n[k]++, m = this.sets[k], e = m.instanceMatrix.array, q = o * 16;
      // on the side stand it leans to the left; the wheels then stand a little to the right, so that the bike keeps the middle of its place
      const rx = a[i + 3], rz = a[i + 4], t = leans(look) ? LEAN + (i % 5 - 2) * .012 : 0, c = Math.cos(t), s = Math.sin(t), off = s * SHIFT; e[q] = rx * c; e[q + 1] = s; e[q + 2] = rz * c; e[q + 4] = -rx * s; e[q + 5] = c; e[q + 6] = -rz * s; e[q + 8] = -rz; e[q + 9] = 0; e[q + 10] = rx; e[q + 12] = a[i] + rx * off; e[q + 13] = a[i + 1]; e[q + 14] = a[i + 2] + rz * off; e[q + 15] = 1; e[q + 3] = e[q + 7] = e[q + 11] = 0; inks(look, m.instanceColor.array, o * 3);
      const tip = tipOf(look), rise = tip * TIP + a[i + 6]; if (rise) { const u = Math.cos(rise), v = Math.sin(rise); for (let j = 4; j < 7; j++) { const up = e[q + j], back = e[q + j + 4]; e[q + j] = up * u + back * v; e[q + j + 4] = back * u - up * v; } if (tip) e[q + 13] += UP; } // one wheel on the raised strip, or the ground rises
      if (level && !behind && d < 12 && f_(a, i, p, dir) < 2 && n[MIRROR] < CAP[MIRROR]) this.copy(m, o, n[MIRROR]++); // beside the rider: the mirrors show it too
    }
    this.sets.forEach((m, k) => { if (!n[k] && this.warm) { m.instanceMatrix.array.fill(0, 0, 16); m.count = 1; } else m.count = n[k]; /* in the first pictures one without size, so nothing is new for the card during the ride */ m.userData.all = m.count; m.visible = m.count > 0; for (const l of [m.instanceMatrix, m.instanceColor]) { l.clearUpdateRanges(); l.addUpdateRange(0, m.count * l.itemSize); l.needsUpdate = true; } });
  }
  copy(s, i, j) { const m = this.sets[MIRROR]; m.instanceMatrix.array.set(s.instanceMatrix.array.subarray(i * 16, i * 16 + 16), j * 16); m.instanceColor.array.set(s.instanceColor.array.subarray(i * 3, i * 3 + 3), j * 3); }
  dispose() { for (const m of this.sets) { m.removeFromParent(); m.geometry.dispose(); m.dispose(); } this.mat.dispose(); }
}
const f_ = (a, i, p, dir) => (a[i] - p.x) * dir.x + (a[i + 2] - p.z) * dir.z;
/** what the rider and a falling bike can touch: the body and the handlebar of each parked bike, as plain boxes */
export function bikeBoxes(list, box) { for (let i = 0; i < list.length; i += 7) { const [x, y, z, rx, rz] = list.subarray(i, i + 5), at = [x, y, z, -rz, rx]; box(at, -.92, .92, .08, .84, .1); box(at, .3, .42, .9, 1.05, .34); } }
