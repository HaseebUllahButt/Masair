// Small shape helpers for the bike: lofted bodies, sweeps with changing thickness, and merging.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
export const V = (x, y, z) => new THREE.Vector3(x, y, z);

/** grid of points -> smooth surface. f(u, v) returns [x, y, z]; closed in v. */
export function surface(nu, nv, f, { closeV = true, uv = null, flip = false } = {}) {
  const p = [], t = [], idx = [], m = nv + 1;
  for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) { const u = i / nu, v = j / nv, q = f(u, closeV && j === nv ? 0 : v); p.push(...q); t.push(...(uv ? uv(q, u, v) : [u, v])); }
  for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a = i * m + j, b = a + 1, c = a + m, d = c + 1; if (flip) idx.push(a, b, c, b, d, c); else idx.push(a, c, b, b, c, d); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(t, 2)); g.setIndex(idx); g.computeVertexNormals();
  if (closeV) { const n = g.attributes.normal; for (let i = 0; i <= nu; i++) { const a = i * m, b = a + nv, x = n.getX(a) + n.getX(b), y = n.getY(a) + n.getY(b), z = n.getZ(a) + n.getZ(b), l = Math.hypot(x, y, z) || 1; n.setXYZ(a, x / l, y / l, z / l); n.setXYZ(b, x / l, y / l, z / l); } }
  return g;
}
const se = (c, n) => Math.sign(c) * Math.abs(c) ** (2 / n);
/** body along z from cross-sections [z, halfWidth, yBottom, yTop, squareness] */
export function loft(S, { nu = 40, nv = 36, uv, shape } = {}) {
  const at = u => { const t = u * (S.length - 1), i = Math.min(S.length - 2, Math.floor(t)), f = t - i, a = S[Math.max(0, i - 1)], b = S[i], c = S[i + 1], d = S[Math.min(S.length - 1, i + 2)]; return b.map((_, k) => 0.5 * (2 * b[k] + (c[k] - a[k]) * f + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * f * f + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * f ** 3)); };
  return surface(nu, nv, (u, v) => { const [z, w, y0, y1, n] = at(u), a = v * Math.PI * 2, x = Math.max(0, w) * se(Math.cos(a), n), y = (y0 + y1) / 2 + (y1 - y0) / 2 * se(Math.sin(a), n); return shape ? shape(x, y, z, u, v) : [x, y, z]; }, { uv });
}
/** a limb or cable: points, radius (number, or function of 0..1 giving r or [r1, r2]), optional bumps */
export function sweep(pts, r, { nu = 24, nv = 12, caps = true, bump = null, tension = 0.5 } = {}) {
  const c = new THREE.CatmullRomCurve3(pts.map(p => (p.isVector3 ? p : V(...p))), false, 'centripetal', tension), fr = c.computeFrenetFrames(nu, false), P = c.getSpacedPoints(nu), len = c.getLength();
  const R = typeof r === 'function' ? r : () => r;
  // keep the frame steady: start from a fixed side instead of the curve's own bend
  let N = fr.normals[0].clone(); const Ns = [], Bs = []; for (let i = 0; i <= nu; i++) { const T = fr.tangents[i]; N = N.sub(T.clone().multiplyScalar(N.dot(T))).normalize(); Ns.push(N.clone()); Bs.push(T.clone().cross(N)); }
  const extra = caps ? 3 : 0, n2 = nu + extra * 2;
  return surface(n2, nv, (u, v) => { let i = Math.round(u * n2) - extra, k = 1, off = 0; if (i < 0) { const a = (-i / extra) * Math.PI / 2; k = Math.max(0.001, Math.cos(a)); off = -Math.sin(a); i = 0; } else if (i > nu) { const a = ((i - nu) / extra) * Math.PI / 2; k = Math.max(0.001, Math.cos(a)); off = Math.sin(a); i = nu; }
    const t = i / nu, q = R(t), a = v * Math.PI * 2, r1 = Array.isArray(q) ? q[0] : q, r2 = Array.isArray(q) ? q[1] : q, b = 1 + (bump ? bump(t, a) : 0), T = fr.tangents[i], p = P[i], e = off * Math.min(r1, r2) * 0.8, x = Math.cos(a) * r1 * k * b, y = Math.sin(a) * r2 * k * b;
    return [p.x + Ns[i].x * x + Bs[i].x * y + T.x * e, p.y + Ns[i].y * x + Bs[i].y * y + T.y * e, p.z + Ns[i].z * x + Bs[i].z * y + T.z * e]; }, { uv: (q, u, v) => [v * 2 * Math.PI * (Array.isArray(R(0.5)) ? R(0.5)[0] : R(0.5)), u * len] });
}
export const lathe = (pts, seg = 28) => new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(p[0], p[1])), seg);
export const place = (g, { p = [0, 0, 0], r = [0, 0, 0], s = 1 } = {}) => g.applyMatrix4(new THREE.Matrix4().compose(V(...p), new THREE.Quaternion().setFromEuler(new THREE.Euler(...r)), Array.isArray(s) ? V(...s) : V(s, s, s)));
/** point the +Y axis of a shape along dir and move it to p */
export const aim = (g, p, dir) => g.applyMatrix4(new THREE.Matrix4().compose(V(...p), new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), V(...dir).normalize()), V(1, 1, 1)));
export const box = (w, h, d, o) => place(new THREE.BoxGeometry(w, h, d), o);
/** parts: [material name, geometry]. Plain materials share one mesh (colour, roughness and metal per point); special ones get their own. */
export function assemble(parts, mats, group = new THREE.Group(), special = SPECIAL) {
  const by = new Map(); for (const [m, g] of parts) {
    let k = g.index ? g.toNonIndexed() : g; for (const a of Object.keys(k.attributes)) if (!['position', 'normal', 'uv'].includes(a)) k.deleteAttribute(a); const n = k.attributes.position.count; if (!k.attributes.uv) k.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(n * 2), 2));
    const own = special.has(m), key = own ? m : 'plain'; if (!own) { const c = mats[m].color, col = new Float32Array(n * 3), rm = new Float32Array(n * 2); for (let i = 0; i < n; i++) { col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b; rm[i * 2] = mats[m].roughness; rm[i * 2 + 1] = mats[m].metalness; } k.setAttribute('color', new THREE.BufferAttribute(col, 3)); k.setAttribute('aRM', new THREE.BufferAttribute(rm, 2)); }
    (by.get(key) ?? by.set(key, []).get(key)).push(k);
  }
  for (const [m, gs] of by) { const mesh = new THREE.Mesh(mergeGeometries(gs), m === 'plain' ? PLAIN : mats[m]); mesh.name = m; mesh.castShadow = mesh.receiveShadow = true; group.add(mesh); } return group;
}
const SPECIAL = new Set(['paint', 'copper', 'lamp', 'tail', 'glove', 'gloveDark', 'jacket', 'boot', 'helmet']);
const PLAIN = new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide }); PLAIN.onBeforeCompile = s => {
  s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 aRM; varying vec2 vRM;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvRM = aRM;');
  s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vRM;').replace('#include <roughnessmap_fragment>', 'float roughnessFactor = vRM.x;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = vRM.y;');
};
