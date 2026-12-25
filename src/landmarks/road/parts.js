// Small shapes that several road landmarks share. Metres; u right, v up, d towards the viewer.
import { L, mat, night } from '../../city/placekit.js';
export { L, mat, night };
export const WHITE = night(1, 4), WARM = night(.9, 1), BULBS = night(1, 6);

/** a block that gets narrower: half widths a (along u) and b (along d) at the foot and at the top */
export function taper(F, u, d, v0, v1, a0, b0, a1, b1, m, { top = false, ao = 1, foot = ao } = {}) {
  const c = [[-1, 1], [1, 1], [1, -1], [-1, -1]], lo = c.map(([x, z]) => [u + x * a0, v0, d + z * b0]), hi = c.map(([x, z]) => [u + x * a1, v1, d + z * b1]);
  for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; F.face(a1 || b1 ? [lo[i], lo[j], hi[j], hi[i]] : [lo[i], lo[j], hi[i]], m, foot); }
  if (top) F.face([...hi], m, ao);
}
/** a round flat plate that looks to the front */
export function disc(F, u, v, d, r, m, n = 20) { F.face(Array.from({ length: n }, (_, i) => { const a = i / n * 6.2832; return [u + Math.cos(a) * r, v + Math.sin(a) * r, d]; }), m); }
/** iron fence: posts, two rails, thin bars near by */
export function fence(F, u0, u1, d, h, m, { step = 2.4, bars = .16, foot = 0 } = {}) {
  const n = Math.max(1, Math.round((u1 - u0) / step)); for (let i = 0; i <= n; i++) { const u = u0 + (u1 - u0) * i / n; F.box(u - .03, u + .03, foot, h + .06, d - .03, d + .03, m, 'u'); }
  F.plain(() => { for (const v of [foot + .12, h - .08]) F.box(u0, u1, v - .02, v + .02, d - .015, d + .015, m, 'lr'); });
  F.fine(() => F.plain(() => { const k = Math.round((u1 - u0) / bars); for (let i = 1; i < k; i++) { const u = u0 + (u1 - u0) * i / k; F.wall(u - .012, u + .012, foot, h, d, m); } }));
}
/** a row of windows in a wall that looks to the front, each with a sill */
export function windows(F, u0, u1, v0, v1, d, n, m, { gap = .35, sill = null, out = .1 } = {}) {
  const w = (u1 - u0) / n; for (let i = 0; i < n; i++) { const a = u0 + w * (i + gap / 2), b = u0 + w * (i + 1 - gap / 2); F.wall(a, b, v0, v1, d, m, .8, 1); if (sill) F.fine(() => F.box(a - .08, b + .08, v0 - .1, v0, d - .02, d + out, sill)); }
}
/** a round-cornered wall: from angle a0 to a1 (degrees, 90 = to the viewer) round u, d */
export function curve(F, u, d, r, a0, a1, v0, v1, n, m, ao = 1) {
  const P = (a, v) => [u + Math.cos(a) * r, v, d + Math.sin(a) * r], k = Math.PI / 180; for (let i = 0; i < n; i++) { const p = (a1 + (a0 - a1) * i / n) * k, q = (a1 + (a0 - a1) * (i + 1) / n) * k; F.face([P(p, v0), P(q, v0), P(q, v1), P(p, v1)], m, ao); }
}
/** a wall along points [[u, d], ...] from left to right as the viewer sees it. m may be a function (piece number) => surface */
export function ribbon(F, P, v0, v1, m, ao = 1, foot = ao) { for (let i = 0; i + 1 < P.length; i++) { const [a, b] = [P[i], P[i + 1]], q = typeof m === 'function' ? m(i) : m; if (q) F.face([[a[0], v0, a[1]], [b[0], v0, b[1]], [b[0], v1, b[1]], [a[0], v1, a[1]]], q, [foot, foot, ao, ao]); } }
/** a flat lid over the strip between the line P and the depth back; under = true looks down */
export function shelf(F, P, back, v, m, under = false) { for (let i = 0; i + 1 < P.length; i++) { const [a, b] = [P[i], P[i + 1]], q = [[a[0], v, a[1]], [b[0], v, b[1]], [b[0], v, back], [a[0], v, back]]; F.face(under ? q.reverse() : q, m, under ? .62 : 1); } }
/** points of an arc, angles in degrees, 0 = right, 90 = to the viewer */
export const arc = (u, d, r, a0, a1, n) => Array.from({ length: n + 1 }, (_, i) => { const a = (a0 + (a1 - a0) * i / n) * Math.PI / 180; return [u + Math.cos(a) * r, d + Math.sin(a) * r]; });
/** is this window lit after dark? steady for the same numbers */
export const lit = (a, b, share = .4) => { const s = Math.sin(a * 12.99 + b * 78.23) * 43758.55, k = s - Math.floor(s); return k < share ? night(.45 + k, k * 40 & 3 ? 1 : 4) : 0; };
/** a frame on one side of an outline: p = left end, q = right end as the viewer sees that side. Answers [frame, half width] */
export function sideOf(F, p, q) { return [F.sub((p[0] + q[0]) / 2, 0, (p[1] + q[1]) / 2, Math.atan2(q[1] - p[1], q[0] - p[0])), Math.hypot(q[0] - p[0], q[1] - p[1]) / 2]; }
/** steady dice for numbers */
export const roll = (a, b = 0) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.55; return s - Math.floor(s); };
/** open steel mast with antennas, w = width at the foot */
export function mast(F, u, d, v0, v1, w, m, lod = 0) {
  const n = lod ? 3 : 8, at = t => w / 2 * (1 - t * .55), C = [[-1, -1], [1, -1], [1, 1], [-1, 1]]; for (const [x, z] of C) F.bar([u + x * at(0), v0, d + z * at(0)], [u + x * at(1), v1, d + z * at(1)], .06, m); if (lod > 1) return;
  for (let i = 0; i < n; i++) { const a = at(i / n), b = at((i + 1) / n), y = v0 + (v1 - v0) * i / n, z = v0 + (v1 - v0) * (i + 1) / n; for (let k = 0; k < 4; k++) { const p = C[k], q = C[(k + 1) % 4]; F.bar([u + p[0] * a, y, d + p[1] * a], [u + q[0] * b, z, d + q[1] * b], .03, m); } }
  for (const [h, x, z] of [[.95, .5, 0], [.95, -.4, .4], [.8, .1, .55], [.7, -.5, -.2]]) F.box(u + x - .12, u + x + .12, v0 + (v1 - v0) * h - .9, v0 + (v1 - v0) * h + .5, d + z - .07, d + z + .07, mat(L.METAL, 0xe6e6e2), '');
}
/** advert board on a steel frame, standing on a roof. key = the sign, w = its width */
export function hoarding(F, key, u, v, d, w, h, lod = 0) { const m = mat(L.METAL, 0x5d5750); for (const s of [-.42, 0, .42]) { F.bar([u + s * w, v - 1.6, d - .1], [u + s * w, v + h, d - .1], .06, m); if (!lod) F.bar([u + s * w, v - 1.6, d - 1.8], [u + s * w, v + h * .8, d - .15], .05, m); } F.board(key, u - w / 2, v, w, d, 30); }
