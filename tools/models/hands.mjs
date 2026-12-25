// Makes the skin of the rider's hand once, so that the start of the game has no work with it.
//   node tools/models/hands.mjs [--cell=0.005] [--faces=3600]       writes src/models/hands.data.js
import { writeFileSync, existsSync } from 'node:fs';
import * as T from 'three';
import { thin } from './thin.mjs';
const file = new URL('../../src/models/hands.data.js', import.meta.url); if (!existsSync(file)) writeFileSync(file, "export default '';\n");
const { D, B, U, GRIP, WRIST, ELBOW, FINGERS, POSES, thick, chain, wristPoint } = await import('../../src/models/hands.js'), HOLD = POSES.HOLD, V = (...p) => new T.Vector3(...p);
const melt = (d, e, k) => { const h = Math.max(k - Math.abs(d - e), 0) / k; return Math.min(d, e) - h * h * k * 0.25; };
/** distance to a rod that grows from r to s, and how far along it the nearest point is */
let along = 0;
const rod = (a, x, y, p, q, r, s) => { const da = q[0] - p[0], dx = q[1] - p[1], dy = q[2] - p[2], t = Math.min(1, Math.max(0, ((a - p[0]) * da + (x - p[1]) * dx + (y - p[2]) * dy) / (da * da + dx * dx + dy * dy))); along = t; return Math.hypot(a - p[0] - da * t, x - p[1] - dx * t, y - p[2] - dy * t) - r - (s - r) * t; };
const THUMB = [[0.012, 0.066, 0.002], [0.0010, 0.0430, -0.0110], [-0.0080, 0.0205, -0.0280], [-0.0150, -0.0010, -0.0440]], THUMB_R = [0.0145, 0.0135, 0.0112, 0.0092]; // it goes under the grip and closes over the tip of the index finger, as in a fist

/** pos, normal, shade (joints, nails), index, bone (0 hand, 1 arm, 2..4 index finger, 5..7 middle finger), weight */
function build(armDir, cell, goal) {
  // the arm in the measures of the grip
  const w = WRIST, out = V(...armDir), ad = [out.dot(D), out.dot(B), out.dot(U)], flat = V(ad[1] * 1 - ad[2] * 0, -ad[0], 0).normalize().multiplyScalar(0.0070), side = [flat.x, flat.y, 0], end = w.map((v, i) => v + ad[i] * 0.05), far = w.map((v, i) => v + ad[i] * 0.118), lines = FINGERS.map((f, i) => chain(f, HOLD[i]));
  const palm = (a, x, y, thumb = true) => {
    let d = 1; for (let i = 0; i < 4; i++) { const f = FINGERS[i], root = [w[0] + (i - 1.5) * 0.0085, w[1] - 0.012, w[2] + 0.004]; d = melt(d, rod(a, x, y, root, [f.at[0], f.at[1] + 0.012, f.at[2] - 0.0005], 0.0150, f.r[0] - 0.0010), 0.006); d = melt(d, rod(a, x, y, [f.at[0], f.at[1] + 0.014, f.at[2] - 0.001], [f.at[0], f.at[1] + 0.001, f.at[2] + 0.0004], f.r[0] - 0.002, f.r[0] + 0.0012), 0.004); } // the knuckles stand out a little
    d = melt(d, rod(a, x, y, [w[0] + 0.012, w[1] - 0.014, w[2] - 0.004], [0.040, 0.030, 0.012], 0.0145, 0.0130), 0.012); // the soft edge below the little finger
    d = melt(d, rod(a, x, y, [w[0] - 0.012, w[1] - 0.012, w[2] - 0.002], THUMB[1], 0.0145, THUMB_R[1]), 0.014); let t = 1; for (let k = 1; k < 3; k++) t = melt(t, rod(a, x, y, THUMB[k], THUMB[k + 1], THUMB_R[k], THUMB_R[k + 1]), 0.004); if (thumb) d = melt(d, t, 0.008);
    for (const s of [-1, 1]) d = melt(d, rod(a, x, y, [w[0] + side[0] * s, w[1] - 0.01 + side[1] * s, w[2]], [end[0] + side[0] * s, end[1] + side[1] * s, end[2]], 0.0174, 0.0190), 0.012), d = melt(d, rod(a, x, y, [end[0] + side[0] * s, end[1] + side[1] * s, end[2]], [far[0] + side[0] * s, far[1] + side[1] * s, far[2]], 0.0190, 0.0242), 0.012); // the bare forearm is the same skin, up into the sleeve
    return d; };
  const finger = (i, a, x, y) => { let d = 1; for (let k = 0; k < 3; k++) d = melt(d, rod(a, x, y, lines[i][k], lines[i][k + 1], thick(FINGERS[i], k), thick(FINGERS[i], k + 1) + (k === 2 ? 0.0004 : 0)), 0.0025); return d; };
  const carve = (d, x, y) => Math.max(d, GRIP.r + 0.0002 - Math.hypot(x, y)); // the flesh lies flat on the rubber
  const still = (a, x, y, thumb = true) => { let d = palm(a, x, y, thumb); for (const i of [2, 3]) d = melt(d, finger(i, a, x, y), y > 0.012 ? 0.0035 : 0.0012); return carve(d, x, y); };
  const moving = (a, x, y) => { const f = melt(finger(0, a, x, y), finger(1, a, x, y), 0.0012); return carve(melt(palm(a, x, y, false), f, y > 0.012 ? 0.0035 : 0.0012), x, y); };
  const lo = [-0.060, -0.056, -0.058].map((v, i) => Math.min(v, far[i] - 0.036)), hi = [0.070, w[1] + 0.05, 0.056].map((v, i) => Math.max(v, far[i] + 0.036)), n = lo.map((v, i) => Math.ceil((hi[i] - v) / cell)), mesh = { pos: [], normal: [], shade: [], index: [], bone: [], weight: [] };
  const run = (field, keep) => { // surface nets, looked at only near the skin
    const [nx, ny, nz] = n.map((v) => v + 1), F = new Float32Array(nx * ny * nz).fill(9), at = (i, j, k) => (i * ny + j) * nz + k, spot = (i, j, k) => [lo[0] + i * cell, lo[1] + j * cell, lo[2] + k * cell], big = 4;
    for (let i = 0; i < nx; i += big) for (let j = 0; j < ny; j += big) for (let k = 0; k < nz; k += big) { const m = spot(i + big / 2, j + big / 2, k + big / 2); if (Math.abs(field(...m)) > cell * big * 1.05) { const v = field(...m) > 0 ? 9 : -9; for (let p = i; p < Math.min(nx, i + big); p++) for (let q = j; q < Math.min(ny, j + big); q++) F.fill(v, at(p, q, k), at(p, q, Math.min(nz, k + big) - 1) + 1); continue; }
      for (let p = i; p < Math.min(nx, i + big); p++) for (let q = j; q < Math.min(ny, j + big); q++) for (let r = k; r < Math.min(nz, k + big); r++) F[at(p, q, r)] = field(...spot(p, q, r)); }
    const id = new Int32Array(nx * ny * nz).fill(-1), P = mesh.pos;
    for (let i = 0; i < nx - 1; i++) for (let j = 0; j < ny - 1; j++) for (let k = 0; k < nz - 1; k++) {
      let c = 0, sum = [0, 0, 0], m = 0; const v = []; for (let e = 0; e < 8; e++) v.push(F[at(i + (e & 1), j + ((e >> 1) & 1), k + (e >> 2))]); for (const q of v) if (q < 0) m++; if (m === 0 || m === 8) continue;
      for (let e = 0; e < 8; e++) for (const b of [1, 2, 4]) if (!(e & b) && v[e] < 0 !== v[e | b] < 0) { const t = v[e] / (v[e] - v[e | b]); sum[0] += (e & 1) + (b === 1 ? t : 0); sum[1] += ((e >> 1) & 1) + (b === 2 ? t : 0); sum[2] += (e >> 2) + (b === 4 ? t : 0); c++; }
      let p = spot(i + sum[0] / c, j + sum[1] / c, k + sum[2] / c), g; for (let r = 0; r < 2; r++) { const h = 0.0004; g = [0, 1, 2].map((u) => { const o = p.slice(), l = p.slice(); o[u] += h; l[u] -= h; return (field(...o) - field(...l)) / (2 * h); }); const l = Math.hypot(...g) || 1; g = g.map((q) => q / l); const d = field(...p) * 0.9; p = p.map((q, u) => q - g[u] * d); }
      id[at(i, j, k)] = P.length / 3; P.push(...p); mesh.normal.push(...g);
    }
    const quad = (a, b, c, d) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; if (![a, b, c, d].some((q) => keep(P[q * 3], P[q * 3 + 1], P[q * 3 + 2]))) return; mesh.index.push(a, b, c, a, c, d); };
    for (let i = 1; i < nx - 1; i++) for (let j = 1; j < ny - 1; j++) for (let k = 1; k < nz - 1; k++) { const o = F[at(i, j, k)] < 0;
      if (o !== F[at(i + 1, j, k)] < 0) { const q = [id[at(i, j - 1, k - 1)], id[at(i, j, k - 1)], id[at(i, j, k)], id[at(i, j - 1, k)]]; quad(...(o ? q : q.reverse())); }
      if (o !== F[at(i, j + 1, k)] < 0) { const q = [id[at(i - 1, j, k - 1)], id[at(i - 1, j, k)], id[at(i, j, k)], id[at(i, j, k - 1)]]; quad(...(o ? q : q.reverse())); }
      if (o !== F[at(i, j, k + 1)] < 0) { const q = [id[at(i - 1, j - 1, k)], id[at(i, j - 1, k)], id[at(i, j, k)], id[at(i - 1, j, k)]]; quad(...(o ? q : q.reverse())); } }
  };
  const seen = (a, x, y) => Math.hypot(x, y) > GRIP.r + 0.0012 && (a - w[0]) * ad[0] + (x - w[1]) * ad[1] + (y - w[2]) * ad[2] < 0.118; // what lies on the rubber or inside the sleeve is never seen
  run(still, seen); const first = mesh.pos.length / 3; run(moving, (a, x, y) => seen(a, x, y) && still(a, x, y, false) > 0.0002);
  // fewer triangles, then every point again exactly on the skin with the true direction of the surface
  const way = (field, p) => { const h = 0.0004, g = [0, 1, 2].map((u) => { const o = p.slice(), l = p.slice(); o[u] += h; l[u] -= h; return (field(...o) - field(...l)) / (2 * h); }), l = Math.hypot(...g) || 1; return g.map((q) => q / l); }, shell = (v) => (v < first ? still : moving);
  const onto = (p, v) => { const f = shell(v), g = way(f, p), d = f(...p) * 0.9; return p.map((q, u) => q - g[u] * d); }, tag = Array.from({ length: mesh.pos.length / 3 }, (_, v) => +(v >= first)), before = mesh.index.length / 3;
  Object.assign(mesh, thin(mesh.pos, mesh.index, goal, onto, tag)); for (const v of new Set(mesh.index)) { const g = way(shell(v), mesh.pos.slice(v * 3, v * 3 + 3)); for (let u = 0; u < 3; u++) mesh.normal[v * 3 + u] = g[u]; } console.log(before, 'triangles thinned to', mesh.index.length / 3);
  const S = T.MathUtils.smoothstep; for (let v = 0; v < mesh.pos.length / 3; v++) {
    const p = mesh.pos.slice(v * 3, v * 3 + 3), [a, x, y] = p, arm = S((a - w[0]) * ad[0] + (x - w[1]) * ad[1] + (y - w[2]) * ad[2], -0.014, 0.030); let bone = [0, 1], weight = [1 - arm, arm], near = 1, k = 0, t = 0, who = 0;
    for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) { const d = rod(a, x, y, lines[i][j], lines[i][j + 1], thick(FINGERS[i], j), thick(FINGERS[i], j + 1)); if (d < near) { near = d; k = j; t = along; who = i; } }
    if (v >= first && who < 2 && near < 0.004) { const b = 2 + who * 3, L = FINGERS[who].len[k], m = t * L; bone = [b + k, b + k]; weight = [1, 0]; if (m < 0.008) { const q = k === 0 ? S(m, 0, 0.008) : 0.5 + 0.5 * S(m, 0, 0.008); bone = [k ? b + k - 1 : 0, b + k]; weight = [1 - q, q]; } else if (k < 2 && L - m < 0.008) { const q = 0.5 * S(m, L - 0.008, L); bone = [b + k, b + k + 1]; weight = [1 - q, q]; } }
    // a little darker on the joints, lighter nails
const line = lines[who], joint = (n) => 1 - S(Math.hypot(a - line[n][0], x - line[n][1], y - line[n][2]), 0.009, 0.0145), q = HOLD[who][2], tip = [line[3][1] - Math.cos(q) * 0.003 + Math.sin(q) * 0.0075, line[3][2] - Math.sin(q) * 0.003 - Math.cos(q) * 0.0075];
    const knob = Math.max(joint(0) * 0.8, joint(1), joint(2)), nail = 1 - S(Math.hypot((a - line[3][0]) * 1.1, x - tip[0], y - tip[1]), 0.004, 0.0062); mesh.shade.push(knob, nail);
    mesh.bone.push(...bone); mesh.weight.push(...weight);
  }
  return mesh;
}

const cell = +(process.argv.find((a) => a.startsWith('--cell='))?.slice(7) ?? 0.005), arm = V(...ELBOW).sub(wristPoint(1)).normalize(), m = build(arm.toArray(), cell, +(process.argv.find((a) => a.startsWith('--faces='))?.slice(8) ?? 3600));
// leave out the points that no face uses; then store each kind of number in its own row, as the step from the last one: that packs small
const use = new Map(), index = m.index.map((i) => use.get(i) ?? (use.set(i, use.size), use.size - 1)), n = use.size, f = index.length / 3, keys = [...use.keys()], rows = [];
const words = (list) => { let last = 0; const w = list.map((v) => { const d = (v - last) & 0xffff; last = v; return d; }); rows.push(w.map((v) => v & 255), w.map((v) => v >> 8)); }, small = (list) => rows.push(list.map((v) => v & 255));
words([n, f]); for (let k = 0; k < 3; k++) words(keys.map((i) => Math.round(m.pos[i * 3 + k] * 50000))); for (let k = 0; k < 3; k++) small(keys.map((i) => Math.round(m.normal[i * 3 + k] * 63)));
small(keys.map((i) => m.bone[i * 2] | m.bone[i * 2 + 1] << 4)); small(keys.map((i) => Math.round(63 * m.weight[i * 2 + 1]))); small(keys.map((i) => Math.round(31 * m.shade[i * 2]))); small(keys.map((i) => Math.round(31 * m.shade[i * 2 + 1]))); for (let k = 0; k < 3; k++) words(Array.from({ length: f }, (_, i) => index[i * 3 + k]));
const out = Buffer.from(rows.flat()); writeFileSync(file, `// made by tools/models/hands.mjs\nexport default '${out.toString('base64')}';\n`); console.log(n, 'points', f, 'triangles', out.length, 'bytes, one hand');
