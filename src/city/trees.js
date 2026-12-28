// Draws the street trees: two instanced meshes for each species. Their shapes: tree-shapes.js.
import * as THREE from 'three';
import { SPECIES, TREE } from './sizes.js';
import { ownDepth } from '../core/kinds.js';
import { cityLike } from './material.js';
import { FLAT, PLANTS } from './foliage.js';
export { growCrown, spray } from './tree-shapes.js';

/** leaves are drawn from both sides */
/** south of this line the leaves by the road carry more dust */ const PINDI = -7535;
export function leafMaterial(mat) { return Object.assign(cityLike(mat, 'trees', 'city trees'), { side: THREE.DoubleSide, shadowSide: THREE.DoubleSide }); }

/** Draws every tree of the loaded cells: each form of a species has a near and a far shape, drawn many times. */
export class Trees {
  /** leaves: the material of the trees made of leaf cards (leaf.js) */
  constructor(scene, mat, toGeometry, nearAt, shapes, leaves, few = false) {
    this.nearAt = nearAt; this.mat = mat.userData.leaf ?? leafMaterial(mat); this.leaves = leaves; this.first = []; this.forms = []; this.sets = [];
    shapes.forEach((all, k) => { const forms = few ? all.slice(0, 1) : all; /* a phone counts each draw */ this.first.push(this.sets.length); this.forms.push(forms.length); forms.forEach((pair, v) => this.sets.push(pair.map((d, l) => { const near = !l, { leafy, wood, cast } = d, g = toGeometry(d), cap = SPECIES[k] ? near ? 40 : l < pair.length - 1 ? 160 : 480 : near ? 96 : [1600, 640, 4200, 2400, 1200, 320, 64, 48][k - SPECIES.length], i = new THREE.InstancedMesh(g, leafy ? leaves : this.mat, cap); i.count = 0; i.frustumCulled = false; i.castShadow = true; i.receiveShadow = true; i.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(cap * 3).fill(1), 3); i.name = 'trees ' + (SPECIES[k] ?? PLANTS[k - SPECIES.length]) + (v || '') + (near ? ' near' : ''); scene.add(ownDepth(i));
      // the list of trees starts with those behind the rider, then come those near enough to throw a shadow, then the rest: the bike's mirrors and the shadow maps draw only their part
      // leaf cards throw no shadow: plain shapes that lie behind them in the list do it (foliage.js)
      const u = i.userData, seen = () => { if (leafy) g.setDrawRange(0, cast); }; seen(); u.all = u.back = u.shade = 0; i.onBeforeShadow = () => { i.count = u.shade; if (leafy) g.setDrawRange(wood, Infinity); }; i.onBeforeRender = (r, s, camera) => { if (camera.name === 'rear') i.count = u.back; }; i.onAfterRender = () => { i.count = u.all; }; i.onAfterShadow = () => { i.count = u.all; seen(); }; return i; }))); });
    /** pieces of the city with small plants of their own: drawn while their piece is */ this.beds = new Set(); this.cells = new Map(); this.at = new THREE.Vector3(1e9, 0, 0); this.look = new THREE.Vector3(0, 0, -1); this.dirty = true;
  }
  set(id, a) { if (a) this.cells.set(id, a); else this.cells.delete(id); this.dirty = true; }
  /** dir = the way the rider looks: trees well behind are not drawn, only those whose shadow or mirror picture matters */
  update(p, view, dir, sun) {
    if (sun?.dir !== this.light) { this.light = sun?.dir; this.dirty = true; }
    for (const m of this.beds) if (m.visible !== m.userData.shown) { m.userData.shown = m.visible; this.dirty = true; }
    if (!this.dirty && this.at.distanceToSquared(p) < 36 && this.look.dot(dir) > .985) return; this.dirty = false; this.at.copy(p); this.look.copy(dir); const n = this.sets.map(s => s.map(() => 0)), N = this.nearAt ** 2, V = Math.min(view, 620) ** 2, shade = sun?.reach?.(p, dir) ?? (() => true);
    for (let part = 0; part < 3; part++) { for (const a of this.cells.values()) for (let i = 0; i < a.length; i += 7) {
      const dx = a[i + 1] - p.x, dz = a[i + 3] - p.z, d = dx * dx + dz * dz, f = dx * dir.x + dz * dir.z; if (d > V || d > 14400 && f < 0) continue; const kind = a[i], pick = Math.abs(a[i + 5]) * 1000 | 0, k = this.first[kind] + (this.forms[kind] < 4 || a[i + 6] < 0 || pick % 11 > 1 ? pick % Math.min(3, this.forms[kind]) : 3 + pick % 2), T = TREE[kind], z_ = a[i + 4]; if ((f < 8 ? 0 : shade(a[i + 1], a[i + 2], a[i + 3], a[i + 2] + T[3] * z_, T[1] * z_ + .5) ? 1 : 2) !== part) continue; const l = d < N && n[k][0] < 40 ? 0 : this.sets[k].length > 2 && (d > FLAT * FLAT || n[k][1] >= 160) ? 2 : 1, m = this.sets[k][l], j = n[k][l]; if (j >= m.instanceMatrix.count) continue; n[k][l]++;
      const s = a[i + 4], c = Math.cos(a[i + 5]) * s, q = Math.sin(a[i + 5]) * s, e = m.instanceMatrix.array, o = j * 16; e[o] = c; e[o + 1] = 0; e[o + 2] = -q; e[o + 3] = 0; e[o + 4] = 0; e[o + 5] = s * (.92 + a[i + 6] * .08); e[o + 6] = 0; e[o + 7] = 0; e[o + 8] = q; e[o + 9] = 0; e[o + 10] = c; e[o + 11] = 0; e[o + 12] = a[i + 1]; e[o + 13] = a[i + 2]; e[o + 14] = a[i + 3]; e[o + 15] = 1;
      const t = a[i + 6], w = m.instanceColor.array; if (this.forms[kind] > 1) { const h = Math.abs(a[i + 5]) * 97.3 % 1, g = .80 + h * .36, warm = (h * 7.7 % 1 - .5) * .26, dust = t < 0 ? .3 + .7 * -(t + 1) : 0; w[j * 3] = g * (1 + warm + dust * .26) + (t < 0 ? 4 : 0); w[j * 3 + 1] = g * (1 - dust * .06); w[j * 3 + 2] = g * (1 - warm * .8 + dust * .34); } else if (t < 0) { const q = t + 2; w[j * 3] = 1 + q * .2; w[j * 3 + 1] = .84 + q * .1; w[j * 3 + 2] = .82 + q * .16; } else { w[j * 3] = .86 + t * .3; w[j * 3 + 1] = .92 + t * .14; w[j * 3 + 2] = .9 + (1 - t) * .16; }
    } this.small(p, dir, part, n, N); this.sets.forEach((s, k) => s.forEach((m, l) => { m.userData[['back', 'shade', 'all'][part]] = n[k][l]; })); }
    this.sets.forEach((s, k) => s.forEach((m, l) => { m.count = n[k][l]; m.visible = m.count > 0; m.castShadow = m.userData.shade > 0; /* no empty draws into the shadow maps */ m.instanceMatrix.clearUpdateRanges(); m.instanceMatrix.addUpdateRange(0, m.count * 16); m.instanceMatrix.needsUpdate = true; m.instanceColor.clearUpdateRanges(); m.instanceColor.addUpdateRange(0, m.count * 3); m.instanceColor.needsUpdate = true; }));
  }
  /** bushes and tufts of grass. One that ends grows smaller first */
  small(p, dir, part, n, N) {
    for (const bed of this.beds) { if (!bed.visible) continue; const a = bed.userData.plants; for (let i = 0; i < a.length; i += 9) {
      const dx = a[i + 1] - p.x, dz = a[i + 3] - p.z, d = dx * dx + dz * dz, f = dx * dir.x + dz * dir.z, grass = a[i] === 2, end = grass ? 75 + 45 * (a[i + 5] > 1.2) /* reeds */ : a[i] === 3 || a[i] === 7 ? 620 : 260; if (d > end * end || d > 900 && f < 0 || (f < 8 ? 0 : !grass && d < 3600 ? 1 : 2) !== part) continue;
      const tone = a[i + 8], turn = a[i + 7], k = this.first[SPECIES.length + a[i]] + (tone * 997 | 0) % this.forms[SPECIES.length + a[i]], s = this.sets[k], l = d < N && n[k][0] < 96 ? 0 : 1, m = s[l], j = n[k][l]; if (j >= m.instanceMatrix.count) continue; n[k][l]++;
      const q = Math.min(1, (end - Math.sqrt(d)) / (end * .2)), c = Math.cos(turn) * q, e = Math.sin(turn) * q, w = a[i + 4], t = a[i + 6], M = m.instanceMatrix.array, o = j * 16, C = m.instanceColor.array, g = .84 + tone * .3; M[o] = c * w; M[o + 1] = 0; M[o + 2] = -e * w; M[o + 3] = 0; M[o + 4] = 0; M[o + 5] = a[i + 5] * q; M[o + 6] = M[o + 7] = 0; M[o + 8] = e * t; M[o + 9] = 0; M[o + 10] = c * t; M[o + 11] = 0; M[o + 12] = a[i + 1]; M[o + 13] = a[i + 2]; M[o + 14] = a[i + 3]; M[o + 15] = 1; C[j * 3] = g * (.92 + (tone * 7.3 % 1) * .2) + (a[i + 3] > PINDI && a[i] !== 5 ? 4 : 0); C[j * 3 + 1] = g; C[j * 3 + 2] = g * .95;
    } }
  }
  /** water shows the boughs of the old trees beside it and the reeds, on this layer */
  mirror(layer) { for (const k of [2, 7]) for (let v = 0, a = SPECIES.length + k; v < this.forms[a]; v++) for (const m of this.sets[this.first[a] + v]) m.layers.enable(layer); }
  dispose() { for (const s of this.sets) for (const m of s) { m.removeFromParent(); m.geometry.dispose(); m.dispose(); } this.mat.dispose(); this.leaves?.dispose(); }
}
