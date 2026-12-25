// Draws the street trees: two instanced meshes for each species. Their shapes: tree-shapes.js.
import * as THREE from 'three';
import { twoVersions } from '../look/shared.js';
import { SPECIES, TREE } from './layout.js';
import { ownDepth } from '../core/kinds.js';
export { growCrown, spray } from './tree-shapes.js';

/** leaves are seen from both sides and keep their soft light either way */
export function leafMaterial(mat) { const t = mat.clone(); t.name = 'city trees'; t.side = THREE.DoubleSide; t.shadowSide = THREE.DoubleSide; t.userData = mat.userData; t.onBeforeCompile = s => { mat.onBeforeCompile(s); s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', THREE.ShaderChunk.normal_fragment_begin.replace(/gl_FrontFacing \? 1\.0 : - ?1\.0/, '1.0')); }; t.customProgramCacheKey = () => 'pindi-city-trees'; t.tiny = ''; return twoVersions(t); }

/** Draws every tree of the loaded cells with two instanced meshes per species. */
export class Trees {
  constructor(scene, mat, toGeometry, nearAt, shapes) {
    this.nearAt = nearAt; this.mat = mat.userData.leaf ?? leafMaterial(mat); this.sets = SPECIES.map((_, k) => [true, false].map(near => { const g = toGeometry(shapes[k][near ? 0 : 1]), cap = near ? 40 : 320, i = new THREE.InstancedMesh(g, this.mat, cap); i.count = 0; i.frustumCulled = false; i.castShadow = true; i.receiveShadow = true; i.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(cap * 3).fill(1), 3); i.name = 'trees ' + SPECIES[k] + (near ? ' near' : ''); scene.add(ownDepth(i));
      // the list of trees starts with those behind the rider, then come those near enough to throw a shadow, then the rest: the bike's mirrors and the shadow maps draw only their part
      const u = i.userData; u.all = u.back = u.shade = 0; i.onBeforeShadow = () => { i.count = u.shade; }; i.onBeforeRender = (r, s, camera) => { if (camera.name === 'rear') i.count = u.back; }; i.onAfterShadow = i.onAfterRender = () => { i.count = u.all; }; return i; }));
    this.cells = new Map(); this.at = new THREE.Vector3(1e9, 0, 0); this.look = new THREE.Vector3(0, 0, -1); this.dirty = true;
  }
  set(id, a) { if (a) this.cells.set(id, a); else this.cells.delete(id); this.dirty = true; }
  /** dir = the way the rider looks: trees well behind are not drawn, only those whose shadow or mirror picture matters */
  update(p, view, dir, sun) {
    if (sun?.dir !== this.light) { this.light = sun?.dir; this.dirty = true; }
    if (!this.dirty && this.at.distanceToSquared(p) < 36 && this.look.dot(dir) > .985) return; this.dirty = false; this.at.copy(p); this.look.copy(dir); const n = this.sets.map(() => [0, 0]), N = this.nearAt ** 2, V = Math.min(view, 620) ** 2, shade = sun?.reach?.(p, dir) ?? (() => true);
    for (let part = 0; part < 3; part++) { for (const a of this.cells.values()) for (let i = 0; i < a.length; i += 7) {
      const dx = a[i + 1] - p.x, dz = a[i + 3] - p.z, d = dx * dx + dz * dz, f = dx * dir.x + dz * dir.z; if (d > V || d > 14400 && f < 0) continue; const k = a[i], T = TREE[k], z_ = a[i + 4]; if ((f < 8 ? 0 : shade(a[i + 1], a[i + 2], a[i + 3], a[i + 2] + T[3] * z_, T[1] * z_ + .5) ? 1 : 2) !== part) continue; const l = d < N && n[k][0] < 40 ? 0 : 1, m = this.sets[k][l], j = n[k][l]; if (j >= m.instanceMatrix.count) continue; n[k][l]++;
      const s = a[i + 4], c = Math.cos(a[i + 5]) * s, q = Math.sin(a[i + 5]) * s, e = m.instanceMatrix.array, o = j * 16; e[o] = c; e[o + 1] = 0; e[o + 2] = -q; e[o + 3] = 0; e[o + 4] = 0; e[o + 5] = s * (.92 + a[i + 6] * .08); e[o + 6] = 0; e[o + 7] = 0; e[o + 8] = q; e[o + 9] = 0; e[o + 10] = c; e[o + 11] = 0; e[o + 12] = a[i + 1]; e[o + 13] = a[i + 2]; e[o + 14] = a[i + 3]; e[o + 15] = 1;
      const t = a[i + 6], w = m.instanceColor.array; if (t < 0) { const q = t + 2; w[j * 3] = 1 + q * .2; w[j * 3 + 1] = .84 + q * .1; w[j * 3 + 2] = .82 + q * .16; } else { w[j * 3] = .86 + t * .3; w[j * 3 + 1] = .92 + t * .14; w[j * 3 + 2] = .9 + (1 - t) * .16; }
    } this.sets.forEach((s, k) => s.forEach((m, l) => { m.userData[['back', 'shade', 'all'][part]] = n[k][l]; })); }
    this.sets.forEach((s, k) => s.forEach((m, l) => { m.count = n[k][l]; m.visible = m.count > 0; m.instanceMatrix.clearUpdateRanges(); m.instanceMatrix.addUpdateRange(0, m.count * 16); m.instanceMatrix.needsUpdate = true; m.instanceColor.clearUpdateRanges(); m.instanceColor.addUpdateRange(0, m.count * 3); m.instanceColor.needsUpdate = true; }));
  }
  dispose() { for (const s of this.sets) for (const m of s) { m.removeFromParent(); m.geometry.dispose(); m.dispose(); } this.mat.dispose(); }
}
