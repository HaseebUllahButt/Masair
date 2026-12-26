// The small things that make a bazaar front full: air coolers, cable bundles, cloth roofs, racks of clothes. Metres; u right, v up, d towards the viewer.
import { L, mat, disc, roll } from './parts.js';
const CASE = mat(L.METAL, 0xd2d0c8), WORN = mat(L.METAL, 0xb9b2a2), HOLE = mat(L.METAL, 0x3c4042), WIRE = mat(L.METAL, 0x1c1b1a), STEEL = mat(L.METAL, 0x6a665e);
const TONES = [0xb02a3c, 0xd98a2a, 0x2f6f8a, 0x7a2f6a, 0xe0d2b8, 0x3f7a4a, 0xc85a7a, 0x26304a];
/** outside parts of air coolers: places [[u, v], ...] on a wall at depth d */
export function coolers(F, places, d, lod) {
  if (lod > 1) return; places.forEach(([u, v], i) => { F.box(u - .43, u + .43, v, v + .62, d, d + .34, roll(i, 3) < .3 ? WORN : CASE, lod ? 'blrt' : ''); if (!lod) F.fine(() => { disc(F, u - .1, v + .31, d + .35, .25, HOLE, 10); F.box(u - .4, u + .4, v - .06, v, d, d + .3, STEEL, 'b'); }); });
}
/** a bundle of cables between two points, each with its own sag. It must start and end at something */
export function cables(F, a, b, sag, count, lod, seed = 0) {
  if (lod) return; const n = 9; for (let k = 0; k < count; k++) { const s = sag * (.7 + roll(k, seed) * .7), o = (k - count / 2) * .045, P = t => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - s * 4 * t * (1 - t) + o, a[2] + (b[2] - a[2]) * t + o * .6]; for (let i = 0; i < n; i++) F.bar(P(i / n), P((i + 1) / n), .018, WIRE); }
}
/** a cloth roof with a scalloped edge, from the wall at depth d down to d + out */
export function cloth(F, u0, u1, v, d, out, drop, colours, lod, fringe = .28) {
  const n = lod ? 1 : Math.max(2, Math.round((u1 - u0) / .5)), w = (u1 - u0) / n; for (let i = 0; i < n; i++) { const a = u0 + i * w, b = a + w, m = mat(L.CLOTH, colours[i % colours.length]), q = v - drop - (lod ? 0 : roll(i, u0) * .07), r = v - drop - (lod ? 0 : roll(i + 1, u0) * .07);
    F.face([[a, q, d + out], [b, r, d + out], [b, v, d], [a, v, d]], m); F.face([[a, v, d], [b, v, d], [b, r, d + out], [a, q, d + out]], m, .6); if (!lod) F.face([[a, q - fringe * .6, d + out], [(a + b) / 2, (q + r) / 2 - fringe, d + out], [b, r - fringe * .6, d + out], [b, r, d + out], [a, q, d + out]], m); }
  if (!lod) for (const u of [u0 + .05, u1 - .05]) F.bar([u, v - drop, d + out - .03], [u, v - .9, d], .02, STEEL);
}
/** a rail with dresses that hang in front of a shop */
export function dresses(F, u0, u1, d, foot, lod, seed = 0) {
  if (lod) return; for (const u of [u0, u1]) F.box(u - .025, u + .025, foot, foot + 1.75, d - .025, d + .025, STEEL, 'b'); F.box(u0, u1, foot + 1.7, foot + 1.75, d - .02, d + .02, STEEL, 'lr');
  const n = Math.max(2, Math.floor((u1 - u0) / .24)), w = (u1 - u0) / n; for (let i = 0; i < n; i++) { const u = u0 + (i + .5) * w, m = mat(L.CLOTH, TONES[Math.floor(roll(i, seed) * 8)]), low = foot + .2 + roll(i, seed + 4) * .4, t = d + .05 + roll(i, seed + 9) * .05; for (const s of [1, -1]) { const P = [[u - .16, low, t], [u + .16, low, t], [u + .09, foot + 1.2, t], [u + .13, foot + 1.62, t], [u - .13, foot + 1.62, t], [u - .09, foot + 1.2, t]]; F.face(s > 0 ? P : P.map(p => [p[0], p[1], t - .02]).reverse(), m); } }
}
/** things that hang in a row under a shop roof: helmets, cables, seat covers */
export function hanging(F, u0, u1, v, d, lod, seed = 0) {
  if (lod) return; const n = Math.round((u1 - u0) / .34); F.fine(() => { for (let i = 0; i < n; i++) { const u = u0 + (i + .5) * (u1 - u0) / n, h = .35 + roll(i, seed) * .7, m = mat(roll(i, seed + 2) < .5 ? L.CLOTH : L.METAL, [0x22262a, 0xa8202c, 0x9aa0a2, 0xc8a23a, 0x2a4a7c][Math.floor(roll(i, seed + 5) * 5)]); F.box(u - .11, u + .11, v - h, v, d - .06, d + .06, m, ''); } });
}
/** an open steel pole of the power company with its transformer, coils and arms. h = height */
export function powerPole(F, u, d, h, lod) {
  const m = mat(L.METAL, 0x57544e), r = .2; if (lod) { F.box(u - .14, u + .14, 0, h, d - .14, d + .14, m, 'b'); F.box(u - .8, u + .8, 5.2, 6.5, d - .5, d + .5, mat(L.METAL, 0x8a8c88), ''); return; }
  for (const [x, z] of [[-r, -r], [r, -r], [r, r], [-r, r]]) F.box(u + x - .035, u + x + .035, 0, h, d + z - .035, d + z + .035, m, 'b'); for (let i = 0; i < Math.floor(h / .7); i++) { const s = i % 2 ? 1 : -1, v = i * .7; F.bar([u - r * s, v, d + r], [u + r * s, v + .7, d + r], .018, m); F.bar([u - r * s, v, d - r], [u + r * s, v + .7, d - r], .018, m); F.bar([u + r, v, d - r * s], [u + r, v + .7, d + r * s], .018, m); F.bar([u - r, v, d - r * s], [u - r, v + .7, d + r * s], .018, m); }
  F.box(u - .95, u + .95, 5, 5.12, d - .55, d + .55, m, ''); F.box(u - .7, u + .7, 5.12, 6.2, d - .42, d + .42, mat(L.METAL, 0x8d908c), 'b'); for (let i = 0; i < 9; i++) F.box(u - .66 + i * .16, u - .6 + i * .16, 5.25, 6.05, d + .42, d + .56, mat(L.METAL, 0x7a7d7a), ''); for (const x of [-.4, 0, .4]) F.tube(u + x, d, 6.2, 6.55, .07, .04, 6, mat(L.TILE, 0x6a4434));
  for (const v of [h - .5, h - 1.5]) { F.box(u - 1.1, u + 1.1, v, v + .09, d - .05, d + .05, m, ''); for (const x of [-1, -.5, .5, 1]) F.tube(u + x, d, v + .09, v + .28, .05, .04, 6, mat(L.TILE, 0xd8d2c4)); }
  for (let k = 0; k < 3; k++) { const R = .34 + k * .06, c = [u + .1 * k, 4.2 - k * .5, d + r + .06 + k * .03]; for (let i = 0; i < 12; i++) { const p = i / 12 * 6.283, q = (i + 1) / 12 * 6.283; F.bar([c[0] + Math.cos(p) * R, c[1] + Math.sin(p) * R, c[2]], [c[0] + Math.cos(q) * R, c[1] + Math.sin(q) * R, c[2]], .02, WIRE); } }
}
