// Small shapes that several road landmarks share. Metres; u right, v up, d towards the viewer.
import { L, mat, night } from '../../city/placekit.js'; import { SIZE } from '../../city/mesh.js';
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
/** a round body with soft shading, for pots, bushes and domes: profile [[radius, v], ...] from the bottom up */
export function round(F, u, d, P, n, m, ao = 1) {
  const M = F.m, s = SIZE[m.l], o = F.at(0, 0, 0), turn = (x, y, z) => { const q = F.at(x, y, z), l = Math.hypot(q[0] - o[0], q[1] - o[1], q[2] - o[2]) || 1; return [(q[0] - o[0]) / l, (q[1] - o[1]) / l, (q[2] - o[2]) / l]; }, row = []; let run = 0;
  for (let j = 0; j < P.length; j++) { const p = P[Math.max(0, j - 1)], q = P[Math.min(P.length - 1, j + 1)], a = q[1] - p[1], b = p[0] - q[0], l = Math.hypot(a, b) || 1; if (j) run += Math.hypot(P[j][0] - P[j - 1][0], P[j][1] - P[j - 1][1]); row.push([]);
    for (let i = 0; i <= n; i++) { const t = -i / n * 6.2832, c = Math.cos(t), k = Math.sin(t), x = F.at(u + c * P[j][0], P[j][1], d + k * P[j][0]), w = turn(c * a / l, b / l, k * a / l); row[j].push(M.v(...x, ...w, i / n * 6.2832 * .6 / s, -run / s, m.c, ao, m.l, 0, m.g ?? 0)); } }
  for (let j = 0; j + 1 < P.length; j++) for (let i = 0; i < n; i++) M.quad(row[j + 1][i + 1], row[j + 1][i], row[j][i], row[j][i + 1]);
}
/** a dome with soft shading, the same outline as F.dome */
export function dome(F, u, d, v, r, h, m, { n = 14, rings = 6, bulge = 0 } = {}) { round(F, u, d, Array.from({ length: rings + 1 }, (_, i) => { const t = i / rings, a = t * Math.PI / 2; return [Math.max(.002, r * (Math.cos(a) + bulge * Math.sin(t * Math.PI) * (1 - t))), v + h * (bulge ? t * .35 + Math.sin(a) * .65 : Math.sin(a))]; }), n, m); }
const ROOM = mat(L.PLASTER, 0xb9b0a2), BAR = mat(L.METAL, 0xb4b8b8), TOPS = mat(L.WOOD, 0x8a6a4a), SHADE = 0xa9a49c;
/** a row of real shops: rooms with side shelves, a lit ceiling, a counter, glass doors or a shutter, and a board above.
 *  d = back wall, out = front line, v0 floor, v1 door height, v2 top of the boards. kinds = goods; 0 = closed. colours = boards */
export function shops(F, u0, u1, v0, v1, v2, d, out, kinds, colours, { lod = 0, seed = 0 } = {}) {
  const n = kinds.length, w = (u1 - u0) / n; for (let i = 0; i < n; i++) {
    const a = u0 + i * w, b = a + w, k = kinds[i], x = a + .14, y = b - .14, g = roll(i, seed); F.box(a - .14, x, v0, v1, d, out, ROOM, 'btu', 1, .8); if (i === n - 1) F.box(y, b + .14, v0, v1, d, out, ROOM, 'btu', 1, .8);
    F.box(a, b, v1, v2, d, out + .1, mat(L.METAL, colours[(i + seed) % colours.length], 55), 'b'); F.box(a + .06, b - .06, v1 + .06, v1 + .12, out + .1, out + .13, mat(L.METAL, 0xfff2cf, night(.7, 1)), 'b');
    if (!k) { F.wall(x, y, v0, v1, out - .12, mat(L.SHUTTER, [0x7d8486, 0x5b7688, 0x8d9294][i % 3]), .8, 1); if (!lod) F.box(x, y, v0, v0 + .1, out - .12, out - .06, BAR, 'blr'); continue; }
    F.wall(x, y, v0, v1, d + .03, mat(k, 0xffffff, 95), .85, 1); if (lod) continue;
    F.face([[x + .015, v0, out], [x + .015, v0, d], [x + .015, v1, d], [x + .015, v1, out]], mat(k, SHADE, 60), .85); F.face([[y - .015, v0, d], [y - .015, v0, out], [y - .015, v1, out], [y - .015, v1, d]], mat(k, SHADE, 60), .85);
    F.box((x + y) / 2 - .7, (x + y) / 2 + .7, v1 - .1, v1 - .04, d + .5, d + .62, mat(L.METAL, 0xfff6e0, night(1, 4)), 't');
    const c = g < .5 ? x + .1 : y - 1.7; F.box(c, c + 1.6, v0, v0 + .95, out - .95, out - .5, mat(L.PANEL, 0xc9c2b4), 'bu', 1, .8); F.box(c - .05, c + 1.65, v0 + .95, v0 + 1.01, out - 1, out - .45, TOPS, 'bu');
    if (i % 3 !== 1) F.fine(() => F.plain(() => { for (const u of [x + .03, x + (y - x) * .36, x + (y - x) * .5, x + (y - x) * .64, y - .03]) F.box(u - .025, u + .025, v0, v1, out - .1, out - .05, BAR, 'btu'); F.box(x, y, v1 - .55, v1 - .5, out - .1, out - .05, BAR, 'blr'); for (const s of [.47, .53]) F.box(x + (y - x) * s - .015, x + (y - x) * s + .015, v0 + .9, v0 + 1.35, out - .05, out, BAR, 'b'); }));
  }
}
/** a side wall that is not blank: rain marks, floor lines, a drain pipe and small bathroom windows. G = the frame of that wall, w = half width */
export function sideWall(G, w, h, floors, tone, lod, { seed = 0, foot = 0, small = true } = {}) {
  G.wall(-w, w, foot, h, .02, mat(L.STAIN, tone), .85, 1); if (lod > 1) return; const f = (h - foot) / floors;
  for (let k = 1; k <= floors; k++) G.box(-w, w, foot + k * f - .22, foot + k * f, .02, .1, mat(L.CONCRETE, 0xaaa69c), 'blr'); if (small) for (let k = 0; k < floors; k++) for (const u of [-.55, .1, .6]) if (roll(k + u * 7, seed) < .8) { const c = u * w, v = foot + k * f + f * .45; G.wall(c - .45, c + .45, v, v + .9, .04, mat(L.WINDOW, 0xffffff)); if (!lod) G.fine(() => G.box(c - .55, c + .55, v + .92, v + 1, .02, .4, mat(L.CONCRETE, 0xb4b0a6), 'b')); }
  if (!lod) for (const u of [-.2, .82]) G.box(u * w - .06, u * w + .06, foot, h, .02, .16, mat(L.METAL, 0x8f8a80), 'btu');
}
