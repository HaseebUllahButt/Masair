// The shared placement grid. Everything that stands in the city claims its space here first: a footprint
// in the ground plane and a height range. What does not fit is moved, made smaller or left out.
const CELL = 8, key = (i, j) => i * 100003 + j;

/** corners of a box in a local frame: u along (rx, rz), d outwards along (-rz, rx) */
export const rect = (x, z, rx, rz, u0, u1, d0, d1) => [[u0, d0], [u1, d0], [u1, d1], [u0, d1]].map(([u, d]) => [x + rx * u - rz * d, z + rz * u + rx * d]);
export function inside(p, x, z) { let c = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i][1] > z) !== (p[j][1] > z) && x < (p[j][0] - p[i][0]) * (z - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) c = !c; return c; }
/** the box round an outline, 1 cm wider: x0, x1, z0, z1. What lies outside it cannot touch the outline, so most questions end here */
export const bounds = p => { let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity; for (let i = 0; i < p.length; i++) { const x = p[i][0], z = p[i][1]; if (x < x0) x0 = x; if (x > x1) x1 = x; if (z < z0) z0 = z; if (z > z1) z1 = z; } return [x0 - .01, x1 + .01, z0 - .01, z1 + .01]; };
export const within = (b, x, z) => x >= b[0] && x <= b[1] && z >= b[2] && z <= b[3];
export const area = p => { let A = 0; for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length]; A += a[0] * b[1] - b[0] * a[1]; } return A / 2; };
export const centre = p => [p.reduce((s, q) => s + q[0], 0) / p.length, p.reduce((s, q) => s + q[1], 0) / p.length];
const side = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
const cross = (a, b, c, d) => side(a, b, c) * side(a, b, d) < 0 && side(c, d, a) * side(c, d, b) < 0;
/** do two outlines share ground? works for hollow shapes too */
export function meet(A, B) {
  for (let i = 0; i < A.length; i++) { const a = A[i], b = A[(i + 1) % A.length]; for (let j = 0; j < B.length; j++) if (cross(a, b, B[j], B[(j + 1) % B.length])) return true; }
  const m = centre(A), n = centre(B); return inside(B, A[0][0], A[0][1]) || inside(A, B[0][0], B[0][1]) || inside(B, m[0], m[1]) || inside(A, n[0], n[1]);
}
/** the outline pulled in by k metres towards its middle, so that neighbours may touch */
export const tuck = (p, k = .03) => { const m = centre(p); return p.map(q => { const dx = m[0] - q[0], dz = m[1] - q[1], l = Math.hypot(dx, dz) || 1, t = Math.min(k * 1.42, l * .5); return [q[0] + dx / l * t, q[1] + dz / l * t]; }); };
/** the part of an outline on the far side of a line through (x, z), n = the way to keep */
export function cut(poly, x, z, nx, nz) {
  const out = []; for (let i = 0; i < poly.length; i++) { const a = poly[i], b = poly[(i + 1) % poly.length], p = (a[0] - x) * nx + (a[1] - z) * nz, q = (b[0] - x) * nx + (b[1] - z) * nz; if (p >= 0) out.push(a); if ((p >= 0) !== (q >= 0)) { const t = p / (p - q); out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); } }
  const o = []; for (const p of out) { const l = o[o.length - 1]; if (!l || Math.hypot(p[0] - l[0], p[1] - l[1]) > .08) o.push(p); } if (o.length > 2 && Math.hypot(o[0][0] - o[o.length - 1][0], o[0][1] - o[o.length - 1][1]) < .08) o.pop(); return o;
}
/** cutting a hollow outline can leave two bodies joined by a seam of no width: keeps the larger body */
export function whole(p, k = 0) {
  const n = p.length; if (n < 5 || k > 8) return p; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { if (j === i || (j + 1) % n === i) continue; const a = p[j], b = p[(j + 1) % n], q = p[i], dx = b[0] - a[0], dz = b[1] - a[1], l = dx * dx + dz * dz, t = ((q[0] - a[0]) * dx + (q[1] - a[1]) * dz) / l; if (l < .01 || t < -1e-3 || t > 1.001 || Math.hypot(q[0] - a[0] - dx * t, q[1] - a[1] - dz * t) > .07) continue;
    const A = [], B = []; for (let m = i; ; m = (m + 1) % n) { A.push(p[m]); if (m === j) break; } for (let m = (j + 1) % n; ; m = (m + 1) % n) { B.push(p[m]); if (m === i) break; } if (A.length < 3 && B.length < 3) continue; const x = A.length > 2 ? Math.abs(area(A)) : 0, y = B.length > 2 ? Math.abs(area(B)) : 0; return whole(x > y ? A : B, k + 1); } return p;
}
/** cuts away what stands in B, along the edge of B that leaves the most */
export function carve(A, B, gap = 0) {
  const s = Math.sign(area(B)) || 1; let best = [], k = 0; for (let i = 0; i < B.length; i++) { const a = B[i], b = B[(i + 1) % B.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l < .3) continue; const nx = (b[1] - a[1]) / l * s, nz = -(b[0] - a[0]) / l * s, p = cut(A, a[0] + nx * gap, a[1] + nz * gap, nx, nz), r = Math.abs(area(p)); if (p.length > 2 && r > k) { k = r; best = p; } } return best;
}

export class Claims {
  constructor() { this.grid = new Map(); this.all = []; this.mark = 0; }
  each(poly, fn) { let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const p of poly) { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); z0 = Math.min(z0, p[1]); z1 = Math.max(z1, p[1]); } for (let i = Math.floor(x0 / CELL); i <= Math.floor(x1 / CELL); i++) for (let j = Math.floor(z0 / CELL); j <= Math.floor(z1 / CELL); j++) if (fn(key(i, j))) return true; return false; }
  /** tag = what it is, own = the thing it belongs to (parts of one thing may touch each other) */
  add(poly, y0, y1, tag, own = null) { const c = { poly, y0, y1, tag, own, n: this.all.length, m: 0, box: bounds(poly) }; this.all.push(c); this.each(poly, k => { (this.grid.get(k) ?? this.grid.set(k, []).get(k)).push(c); }); return c; }
  /** first claim that is in the way, or null. skip(c) = may be ignored */
  hit(poly, y0, y1, skip) { const t = tuck(poly), b = bounds(t), m = ++this.mark; let r = null; this.each(poly, k => { for (const c of this.grid.get(k) ?? []) { if (c.m === m) continue; c.m = m; if (c.y1 <= y0 + .01 || c.y0 >= y1 - .01 || c.box[0] > b[1] || c.box[1] < b[0] || c.box[2] > b[3] || c.box[3] < b[2] || skip?.(c)) continue; if (meet(t, c.poly)) { r = c; return true; } } return false; }); return r; }
  at(x, z, test) { for (const c of this.grid.get(key(Math.floor(x / CELL), Math.floor(z / CELL))) ?? []) if (within(c.box, x, z) && (!test || test(c)) && inside(c.poly, x, z)) return c; return null; }
  /** claims the space if it is free */
  take(poly, y0, y1, tag, own, skip) { return this.hit(poly, y0, y1, skip) ? null : this.add(poly, y0, y1, tag, own); }
}
