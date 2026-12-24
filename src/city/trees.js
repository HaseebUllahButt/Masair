// Street trees in big clean facets, with loose leaves on the crown edge when close. Shapes follow the species
// that grow along Murree Road: shisham, mulberry, eucalyptus, ashok, bougainvillea and neem.
import * as THREE from 'three';
import { Mesh, Frame, bar, dice, L } from './mesh.js';
import { SPECIES } from './roadside.js';

const ICO = (() => { const t = (1 + Math.sqrt(5)) / 2, v = [[-1, t, 0], [1, t, 0], [-1, -t, 0], [1, -t, 0], [0, -1, t], [0, 1, t], [0, -1, -t], [0, 1, -t], [t, 0, -1], [t, 0, 1], [-t, 0, -1], [-t, 0, 1]].map(p => { const l = Math.hypot(...p); return p.map(q => q / l); });
  const f = [[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8], [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]];
  const o = []; const mid = (a, b) => { const p = [a[0] + b[0], a[1] + b[1], a[2] + b[2]], l = Math.hypot(...p); return p.map(q => q / l); }; for (const [a, b, c] of f) { const A = v[a], B = v[b], C = v[c], x = mid(A, B), y = mid(B, C), z = mid(C, A); o.push([A, x, z], [x, B, y], [z, y, C], [x, y, z]); } return { lo: f.map(k => k.map(i => v[i])), hi: o }; })();
const mix = (a, b, t) => { const f = i => (a >> i & 255) + ((b >> i & 255) - (a >> i & 255)) * t | 0; return f(16) << 16 | f(8) << 8 | f(0); };

/** one mass of leaves: a dented ball with a flat underside, light on top and deep green below */
function clump(M, R, c, r, col, near, y0, y1, leaf = 1) {
  const seed = R() * 50, dent = p => 1 + .16 * Math.sin(p[0] * 5 + seed) * Math.cos(p[2] * 4.3 + seed * 1.7) + .11 * Math.sin(p[1] * 6 + seed * 2.3), P = p => { const k = dent(p), y = p[1] < 0 ? p[1] * .62 : p[1]; return [c[0] + p[0] * r[0] * k, c[1] + y * r[1] * k, c[2] + p[2] * r[2] * k]; };
  for (const f of near ? ICO.hi : ICO.lo) { const q = f.map(P), h = (q[0][1] + q[1][1] + q[2][1]) / 3, up = (f[0][1] + f[1][1] + f[2][1]) / 3, t = Math.min(1, Math.max(0, (h - y0) / (y1 - y0) * .55 + up * .4 + .18 + R.in(-.07, .07))), ao = f.map(p => .5 + .5 * Math.min(1, Math.max(0, p[1] * .6 + .62))); M.face(q, q.map((_, i) => Math.abs(f[0][1] + f[1][1] + f[2][1]) > 1.6 ? [f[i][0] * r[0] * .55, f[i][2] * r[2] * .55] : [(Math.atan2(f[i][2], f[i][0]) - (Math.atan2(f[i][2], f[i][0]) - Math.atan2(f[0][2], f[0][0]) > 3.14 ? 6.283 : 0) + (Math.atan2(f[i][2], f[i][0]) - Math.atan2(f[0][2], f[0][0]) < -3.14 ? 6.283 : 0)) * r[0] * .55, f[i][1] * r[1] * .55]), mix(col[0], col[1], t), ao, L.LEAF, 0, 0, 24); }
  if (!near) return; const n = Math.round(46 * leaf * Math.sqrt(r[0] * r[1])); // loose leaves that break the outline
  for (let i = 0; i < n; i++) { let p; do p = [R.in(-1, 1), R.in(-.75, 1), R.in(-1, 1)]; while (Math.hypot(...p) > 1 || Math.hypot(...p) < .2); const l = Math.hypot(...p), d = p.map(q => q / l), b = P(d), s = R.in(.13, .24), a = R() * 6.28, t = [Math.cos(a), R.in(-.5, .35), Math.sin(a)], o = [d[0] + t[0], d[1] * .7 + t[1], d[2] + t[2]], ol = Math.hypot(...o), u = o.map(q => q / ol * s), w = [u[2] * .42, 0, -u[0] * .42], g = Math.min(1, Math.max(0, (b[1] - y0) / (y1 - y0) * .7 + .35 + R.in(-.15, .2)));
    const A = [b[0] - u[0] * .3, b[1] - u[1] * .3, b[2] - u[2] * .3], Z = [b[0] + u[0] * 1.5, b[1] + u[1] * 1.5, b[2] + u[2] * 1.5], m = [b[0] + u[0] * .55, b[1] + u[1] * .55, b[2] + u[2] * .55]; M.face([A, [m[0] + w[0], m[1], m[2] + w[2]], Z, [m[0] - w[0], m[1], m[2] - w[2]]], [[0, 0], [.1, 0], [.1, .1], [0, .1]], mix(col[0], col[1], g), [.75, .95, 1, .95], L.LEAF, 0, 0, 70); }
}
const trunk = (M, pts, r, col, n = 6) => { for (let i = 0; i + 1 < pts.length; i++) bar(M, pts[i], pts[i + 1], r[i], { l: L.BARK, c: col, r1: r[i + 1] }, i === 0 ? .75 : .85, 0, n); };

const BUILD = {
  shisham(M, R, near) { // wide, layered crown on a leaning trunk that forks
    const n = near ? 7 : 5, c = [0x1d4a26, 0x7fa63a]; trunk(M, [[0, 0, 0], [.18, 1.6, .08], [.1, 3.1, .2]], [.24, .19, .16], 0x6a4c3a, n);
    const limbs = [[-1.9, 5.2, .5], [1.8, 5.5, -.6], [.3, 6.4, 1.3], [-.4, 5.9, -1.7]]; for (const l of limbs) trunk(M, [[.1, 3.0, .2], [l[0] * .5, 4.1, l[2] * .5], l], [.14, .1, .06], 0x5f4434, near ? 5 : 3);
    const C = [[-1.8, 5.4, .5, 1.7, 1.45, 1.6], [1.8, 5.7, -.4, 1.75, 1.5, 1.7], [.2, 6.3, 1.2, 1.8, 1.5, 1.6], [-.4, 6.2, -1.5, 1.7, 1.4, 1.6], [.1, 7.4, 0, 1.6, 1.25, 1.5], [-1.4, 4.4, 1.5, .95, .8, .95], [2.3, 4.5, 1.0, .95, .8, 1.0]]; for (const q of near ? C : C.slice(0, 5)) clump(M, R, q.slice(0, 3), q.slice(3), c, near, 4.2, 8.2); },
  mulberry(M, R, near) { const c = [0x2c5f22, 0xa6c23e]; trunk(M, [[0, 0, 0], [-.06, 1.2, .05], [.05, 2.2, 0]], [.2, .17, .14], 0x6f5844, near ? 7 : 5); for (const l of [[-.9, 3.2, .3], [.9, 3.3, -.3], [.1, 3.6, .8]]) trunk(M, [[.05, 2.1, 0], l], [.1, .05], 0x6f5844, near ? 5 : 3); for (const q of [[-.95, 3.5, .2, 1.35, 1.1, 1.25], [.95, 3.6, -.3, 1.35, 1.15, 1.3], [.05, 4.3, .5, 1.4, 1.1, 1.3], [0, 3.4, -1.0, 1.2, .95, 1.1]]) clump(M, R, q.slice(0, 3), q.slice(3), c, near, 2.4, 5.3); },
  eucalyptus(M, R, near) { // tall pale stem, thin hanging tufts
    const c = [0x2f5a42, 0x93ad66]; trunk(M, [[0, 0, 0], [.12, 4, .05], [-.1, 8.2, .1], [.15, 12, 0]], [.25, .2, .14, .06], 0xd8cdb8, near ? 7 : 5); const N = near ? 13 : 8; for (let i = 0; i < N; i++) { const t = i / (N - 1), a = i * 2.4, w = (1.35 - t * .95) * (.75 + R() * .4), l = [Math.cos(a) * w, 5.4 + t * 7.8, Math.sin(a) * w], r = 1.05 - t * .3; if (near || i % 2 === 0) trunk(M, [[.05, l[1] - 1.5, .05], [l[0] * .8, l[1], l[2] * .8]], [.06, .025], 0xcabfa8, near ? 4 : 3); clump(M, R, l, [r * R.in(.85, 1.1), r * R.in(1.15, 1.5), r * R.in(.85, 1.1)], c, near, 4.5, 13.5, 1.1); } },
  ashok(M, R, near) { const c = [0x173f22, 0x5e8f35]; trunk(M, [[0, 0, 0], [0, 1.3, 0]], [.13, .11], 0x6a5442, near ? 6 : 4); const n = near ? 9 : 6; for (let i = 0; i < n; i++) { const t = i / (n - 1), r = .82 * Math.pow(1 - t, .62) + .12; clump(M, R, [R.in(-.05, .05), 1.4 + t * 6.2, R.in(-.05, .05)], [r, 7.4 / n * .95, r], c, near, 1, 8, .8); } },
  bougainvillea(M, R, near) { trunk(M, [[0, 0, 0], [.1, .9, 0]], [.08, .06], 0x6a5442, 4); for (const q of [[-.55, 1.1, .1, .85, .7, .75], [.55, 1.2, -.1, .85, .75, .8], [0, 1.75, .05, .8, .6, .7]]) clump(M, R, q.slice(0, 3), q.slice(3), [0x5a1f4a, 0xe0407f], near, .4, 2.3, 1.6); for (const q of [[-.2, .6, .45, .7, .5, .5], [.5, .6, .4, .5, .45, .5]]) clump(M, R, q.slice(0, 3), q.slice(3), [0x2a5a2a, 0x6f9a3a], near, 0, 2); },
  neem(M, R, near) { const c = [0x1f5030, 0x6f9c34]; trunk(M, [[0, 0, 0], [-.1, 1.8, .05], [.05, 3.0, 0]], [.27, .21, .18], 0x5a4638, near ? 7 : 5); for (const l of [[-1.4, 4.6, .4], [1.4, 4.7, .3], [0, 5.0, -1.3]]) trunk(M, [[.05, 2.9, 0], l], [.13, .06], 0x5a4638, near ? 5 : 3); for (const q of [[-1.4, 4.8, .5, 1.6, 1.3, 1.5], [1.4, 5.0, .4, 1.6, 1.3, 1.5], [0, 5.2, -1.3, 1.6, 1.3, 1.5], [0, 6.3, .1, 1.8, 1.25, 1.7]]) clump(M, R, q.slice(0, 3), q.slice(3), c, near, 3.4, 7.4); },
};

export function treeGeometry(k, near) {
  const M = new Mesh(4096), name = SPECIES[k]; BUILD[name](M, dice(name), near); return M.done(0, 0, 0);
}

/** Draws every tree of the loaded cells with two instanced meshes per species. */
export class Trees {
  constructor(scene, mat, toGeometry, nearAt) {
    this.nearAt = nearAt; this.sets = SPECIES.map((_, k) => [true, false].map(near => { const g = toGeometry(treeGeometry(k, near)), cap = near ? 90 : 420, i = new THREE.InstancedMesh(g, mat, cap); i.count = 0; i.frustumCulled = false; i.castShadow = true; i.receiveShadow = true; i.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(cap * 3).fill(1), 3); i.name = 'trees ' + SPECIES[k] + (near ? ' near' : ''); scene.add(i); return i; }));
    this.cells = new Map(); this.at = new THREE.Vector3(1e9, 0, 0); this.dirty = true;
  }
  set(id, a) { if (a) this.cells.set(id, a); else this.cells.delete(id); this.dirty = true; }
  update(p, view) {
    if (!this.dirty && this.at.distanceToSquared(p) < 36) return; this.dirty = false; this.at.copy(p); const n = this.sets.map(() => [0, 0]), N = this.nearAt ** 2, V = view * view;
    for (const a of this.cells.values()) for (let i = 0; i < a.length; i += 7) {
      const dx = a[i + 1] - p.x, dz = a[i + 3] - p.z, d = dx * dx + dz * dz; if (d > V) continue; const k = a[i], l = d < N && n[k][0] < 90 ? 0 : 1, m = this.sets[k][l], j = n[k][l]; if (j >= m.instanceMatrix.count) continue; n[k][l]++;
      const s = a[i + 4], c = Math.cos(a[i + 5]) * s, q = Math.sin(a[i + 5]) * s, e = m.instanceMatrix.array, o = j * 16; e[o] = c; e[o + 1] = 0; e[o + 2] = -q; e[o + 3] = 0; e[o + 4] = 0; e[o + 5] = s * (.92 + a[i + 6] * .18); e[o + 6] = 0; e[o + 7] = 0; e[o + 8] = q; e[o + 9] = 0; e[o + 10] = c; e[o + 11] = 0; e[o + 12] = a[i + 1]; e[o + 13] = a[i + 2]; e[o + 14] = a[i + 3]; e[o + 15] = 1;
      const t = a[i + 6], w = m.instanceColor.array; w[j * 3] = .86 + t * .3; w[j * 3 + 1] = .92 + t * .14; w[j * 3 + 2] = .9 + (1 - t) * .16;
    }
    this.sets.forEach((s, k) => s.forEach((m, l) => { m.count = n[k][l]; m.visible = m.count > 0; m.instanceMatrix.clearUpdateRanges(); m.instanceMatrix.addUpdateRange(0, m.count * 16); m.instanceMatrix.needsUpdate = true; m.instanceColor.clearUpdateRanges(); m.instanceColor.addUpdateRange(0, m.count * 3); m.instanceColor.needsUpdate = true; }));
  }
  dispose() { for (const s of this.sets) for (const m of s) { m.removeFromParent(); m.geometry.dispose(); m.dispose(); } }
}
void Frame;
