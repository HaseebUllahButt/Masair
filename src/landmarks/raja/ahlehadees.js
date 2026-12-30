// Jamia Masjid Ahle Hadees on Jamia Masjid Road (OSM 7779566652): white carved walls with two rows of latticed arches over open shops, a tall eight-sided minaret at the
// south corner, and at the north-east end the gate below a balcony, two slim minarets and a small dome on an open arcade.
// Counted on visitors' photos of March 2022, February and August 2025 and one night photo: 18 arches in each row to the road, 1 on the round corner, 8 to the south-west, 1 and 4 beside the gate panel.
// Plot from the view from above of 2026, good to about 2 m; it stands 4 m further back and is turned 6 degrees, because the road of the game lies so. Heights are read, good to about 10 percent.
// Guessed: the back, the rooms, the goods, the number of shops and the roof behind the edge. The holy words on the gate panel are left out; the two names are the real ones in our own letters.
import { L, mat, night, round, dome, sideOf, fence, shops, roll, WARM, WHITE as LAMP } from '../road/parts.js'; import { cloth, coolers, hanging, dresses } from '../road/bazaar.js';
const WALL = mat(L.PLASTER, 0xf0f3f4), WHITE = mat(L.PLASTER, 0xf8fbff), LEAFY = mat(L.PLASTER, 0x8a9a98), DEEP = mat(L.PLASTER, 0x48605a), MAROON = mat(L.PLASTER, 0x84504a), SCREEN = mat(L.JALI, 0xdde8f6), INK = mat(L.PLASTER, 0x525c5e), CARVED = mat(L.JALI, 0xe6eefa), SEA = mat(L.TILE, 0x8fb8a8), PALE = mat(L.TILE, 0xdfe3dc), DARK = mat(L.PLASTER, 0x2c2c2c), IRON = mat(L.METAL, 0x26282a), STEP = mat(L.STONE, 0xb9b2a4), WORN = mat(L.STAIN, 0xc9c4b6), ROOF = mat(L.CONCRETE, 0xa9a498);
// outline: S south corner, E east corner on the road, N and B behind; the south corner is cut for its own arch
const W = 14.55, E = [W, 0], N = [10.35, -15.5], B = [-14.1, -12.5], S1 = [-W + 1.45, 0], S2 = [-W + .05, -1.45], G0 = 4.4, B1 = 5.1, R = 3.2, C = B1 + 2 * R, T = C + .6;
/** the line of a small arch with five soft points, from left to right */
const cusp = (c, h, spring, top, n) => Array.from({ length: n + 1 }, (_, i) => { const k = i / n * 2 - 1; return [c + k * h, spring + (top - spring) * (1 - Math.abs(k) ** 1.9) ** .62 - (n > 5 ? .035 * h * Math.abs(Math.sin(k * 7.854)) : 0)]; });
/** what lies under such a line, in upright strips; and a white rim along it */
const fill = (F, c, v0, d, m, ao = 1) => { for (let i = 0; i + 1 < c.length; i++) F.face([[c[i][0], v0, d], [c[i + 1][0], v0, d], [...c[i + 1], d], [...c[i], d]], m, ao); };
const rim = (F, c, d, w, m) => { const mid = (c[0][0] + c.at(-1)[0]) / 2, h = Math.abs(c[0][0] - mid), o = p => [mid + (p[0] - mid) * (1 + w / h), p[1] + w * .8, d]; for (let i = 0; i + 1 < c.length; i++) F.face([[...c[i], d], [...c[i + 1], d], o(c[i + 1]), o(c[i])], m); };
const leaf = (F, u, v, a, b, d, m) => F.face([[u, v - b, d], [u + a, v, d], [u, v + b, d], [u - a, v, d]], m);
const OUT = .85; // the shop roofs hang this far over the foot of the wall
/** the same as fill, with a lattice of small holes: 5 cm in the photos */
const screen = (F, c, v0, d) => { const k = 5.2; for (let i = 0; i + 1 < c.length; i++) { const P = [[c[i][0], v0], [c[i + 1][0], v0], c[i + 1], c[i]]; F.m.face(P.map(p => F.at(...p, d)), P.map(p => [p[0] * k, -p[1] * k]), SCREEN.c, 1, SCREEN.l); } };
/** one latticed arch between two pilasters */
function bay(F, a, b, v, lod) {
  const c = (a + b) / 2, h = (b - a) / 2 - .2, spring = v + 1.75, top = v + 2.62, P = cusp(c, h, spring, top, lod ? 4 : 10); F.wall(a, b, spring - .1, v + R - .16, .015, LEAFY); screen(F, P, v + .2, .035); if (lod) return;
  rim(F, P, .05, .09, WHITE); for (const s of [-1, 1]) { F.wall(c + s * h - .045, c + s * h + .045, v + .2, spring, .05, WHITE); F.box(c + s * h - .05, c + s * h + .05, spring - .12, spring + .16, .03, .12, MAROON, 'bu'); }
  F.fine(() => F.plain(() => { for (const s of [-1, 1]) { leaf(F, c + s * h * .82, v + 2.62, .13, .09, .05, WHITE); leaf(F, c + s * h * .4, v + 2.86, .15, .06, .05, WHITE); } leaf(F, c, v + 2.88, .09, .09, .05, WHITE); for (const s of [-1, 1]) for (const q of [.55, 1.1, 1.65]) leaf(F, c + s * (h + .1), v + q, .035, .1, .055, INK); }));
}
/** n arches in two rows on a wall, with pilasters, floor lines, the leaf band below and the cornice above */
function rows(F, a, b, n, lod) {
  const w = (b - a) / n, stripe = lod ? 0 : 1; if (lod > 1) { for (const v of [B1, B1 + R]) F.wall(a, b, v + .1, v + R - .2, .03, mat(L.ARCH, 0xb9bfba), 1, 1, [n, 1]); return; }
  for (const v of [B1, B1 + R]) { for (let i = 0; i < n; i++) bay(F, a + i * w, a + (i + 1) * w, v, lod); if (stripe) F.box(a, b, v + R - .16, v + R, 0, .06, WHITE, 'blr'); }
  if (stripe) for (let i = 0; i <= n; i++) { const u = Math.min(b - .08, Math.max(a + .08, a + i * w)); F.box(u - .1, u + .1, B1, C, 0, .1, WHITE, 'btu'); F.fine(() => F.plain(() => { for (let k = 0; k < 24; k++) leaf(F, u + (k & 1 ? .035 : -.035), B1 + .2 + k * .266, .045, .1, .11, k % 6 === 3 ? MAROON : INK); })); }
}
function edges(F, a, b, lod, out = .12) {
  if (lod > 1) { F.wall(a, b, G0, B1, out, CARVED); return; } F.box(a, b, G0, B1, -.05, out, DEEP, 'b'); F.box(a, b, C, T, 0, .16, WHITE, 'b'); F.box(a, b, B1 - .04, B1 + .07, 0, out + .04, MAROON, 'b'); F.box(a, b, T - .02, T + .08, 0, .2, MAROON, 'b'); if (lod) return;
  F.wall(a, b, G0 + .02, G0 + .09, out + .01, WHITE); F.wall(a, b, B1 - .13, B1 - .06, out + .01, WHITE); const n = Math.round((b - a) / .62), w = (b - a) / n; F.plain(() => { for (let i = 0; i < n; i++) { const u = a + (i + .5) * w; leaf(F, u, G0 + .33, .13, .19, out + .015, WHITE); F.fine(() => { for (const s of [-1, 1]) leaf(F, u + s * .21, G0 + (s > 0 ? .42 : .24), .1, .07, out + .015, WHITE); }); } });
  F.fine(() => F.plain(() => { for (let u = a + .12; u < b; u += .24) F.wall(u - .012, u + .012, C + .04, T - .04, .165, mat(L.PLASTER, 0xa9aaa2)); }));
}
/** the roof edge: a row of leaf points, or panels with round heads */
function crest(F, a, b, lod, heads = 0) {
  if (lod > 1) { F.box(a, b, T, T + .7, -.1, 0, CARVED, 'ulr'); return; } const w = heads ? (b - a) / heads : 0; if (heads) { for (let i = 0; i < heads; i++) { const c = a + (i + .5) * w, P = cusp(c, w / 2, T + .72, T + 1.2, lod ? 3 : 5); fill(F, P, T, 0, DEEP); fill(F, P.slice().reverse(), T, -.12, WALL); for (let k = 0; k + 1 < P.length; k++) { const p = P[k], q = P[k + 1]; F.face([[p[0], p[1], .06], [q[0], q[1], .06], [q[0], q[1], -.18], [p[0], p[1], -.18]], MAROON); F.face([[p[0], p[1] - .1, .06], [q[0], q[1] - .1, .06], [q[0], q[1], .06], [p[0], p[1], .06]], MAROON); } if (!lod) for (const x of [-.3, 0, .3]) { leaf(F, c + x * w, T + .5, .15, .34, .015, WHITE); F.fine(() => leaf(F, c + x * w, T + .13, .14, .1, .015, WHITE)); } } return; }
  F.box(a, b, T, T + .4, -.1, 0, SEA, 'u'); if (lod) { F.box(a, b, T + .4, T + .75, -.07, -.03, CARVED, 'u'); return; } const n = Math.round((b - a) / .44), s = (b - a) / n; for (let i = 0; i < n; i++) { const c = a + (i + .5) * s, P = [[c - .16, T], [c + .16, T], [c + .18, T + .52], [c, T + .92], [c - .18, T + .52]]; F.face(P.map(p => [...p, .02]), WHITE); F.face(P.map(p => [...p, -.12]).reverse(), WALL); F.fine(() => leaf(F, c, T + .48, .07, .2, .03, DEEP)); }
}
/** one ring of eight flat sides. on(P, i) draws on a side: P(t, k) = the point t along it, k up it, a little in front */
function ring(F, u, d, v0, v1, r0, r1, m, on) {
  const at = (i, r) => { const a = (i + .5) * .7854; return [u + Math.cos(a) * r, d + Math.sin(a) * r]; }; for (let i = 0; i < 8; i++) { const p = at(i + 1, r0), q = at(i, r0), x = at(i, r1), y = at(i + 1, r1); F.face([[p[0], v0, p[1]], [q[0], v0, q[1]], [x[0], v1, x[1]], [y[0], v1, y[1]]], m);
    if (on) { const z = (t, k) => { const a = at(i + 1, r0 + (r1 - r0) * k + .03), b = at(i, r0 + (r1 - r0) * k + .03); return [a[0] + (b[0] - a[0]) * t, v0 + (v1 - v0) * k, a[1] + (b[1] - a[1]) * t]; }; on(z, i); } }
}
/** the underside of a floor with this outline */
const under = (F, P, v, m) => { const a = P.reduce((n, p, i) => { const q = P[(i + 1) % P.length]; return n + p[0] * q[1] - p[1] * q[0]; }, 0); F.face((a > 0 ? P : P.slice().reverse()).map(([u, d]) => [u, v, d]), m); };
const lid = (F, u, d, v, r, m) => F.face(Array.from({ length: 8 }, (_, i) => { const a = -(i + .5) * .7854; return [u + Math.cos(a) * r, v, d + Math.sin(a) * r]; }), m);
const petals = (F, n) => z => F.plain(() => { for (let k = 0; k < n; k++) { const t = (k + .5) / n, w = .42 / n; F.face([z(t - w * .5, .04), z(t + w * .5, .04), z(t + w, .6), z(t, .96), z(t - w, .6)], WHITE); } });
/** a balcony of the great minaret: a flare with leaves, a floor, a rail */
function balcony(F, u, d, v, r0, r1, lod) { ring(F, u, d, v - 1.15, v, r0, r1, DEEP, lod ? null : petals(F, 3)); ring(F, u, d, v, v + .14, r1 + .08, r1 + .08, MAROON); lid(F, u, d, v + .14, r1 + .08, ROOF); ring(F, u, d, v + .14, v + .72, r1, r1, lod ? WHITE : CARVED); if (!lod) { ring(F, u, d, v + .66, v + .78, r1 + .04, r1 + .04, WHITE); lid(F, u, d, v + .73, r1 - .1, ROOF); } }
const spike = (F, u, d, v, s, lod) => F.lathe(u, d, lod ? [[.06 * s, v], [.02, v + 1.25 * s]] : [[.05 * s, v], [.16 * s, v + .16 * s], [.05 * s, v + .32 * s], [.12 * s, v + .5 * s], [.04 * s, v + .66 * s], [.08 * s, v + .8 * s], [.015, v + 1.3 * s]], lod ? 4 : 7, WHITE);
function great(F, u, d, lod) {
  if (lod > 1) { F.lathe(u, d, [[1.65, T], [1.6, 14.8], [2.65, 15.9], [1.5, 16.7], [2.25, 18.95], [1.2, 19.8], [2, 20.9], [1.2, 22.8], [.02, 24.8]], 5, WALL); return; }
  const lattice = z => { F.face([z(.26, .16), z(.74, .16), z(.74, .62), z(.5, .8), z(.26, .62)], SCREEN); F.plain(() => { for (const t of [.06, .9]) F.face([z(t, .02), z(t + .04, .02), z(t + .04, .98), z(t, .98)], MAROON); }); };
  ring(F, u, d, T, 14.8, 1.65, 1.6, PALE, lod ? null : lattice); balcony(F, u, d, 15.9, 1.6, 2.65, lod); ring(F, u, d, 16.04, 18, 1.55, 1.5, PALE, lod ? null : lattice); balcony(F, u, d, 18.95, 1.5, 2.25, lod);
  F.tube(u, d, 19.1, 20.6, .72, .72, 8, mat(L.PLASTER, 0xe8e2cc, WARM), false); for (let i = 0; i < 8; i++) { const a = (i + .5) * .7854, x = u + Math.cos(a) * 1.3, z = d + Math.sin(a) * 1.3; F.tube(x, z, 19.1, 20.6, .13, .13, lod ? 4 : 6, WHITE, false); if (!lod && i % 2) F.fine(() => { const b = a + .39; round(F, u + Math.cos(b) * 1.15, d + Math.sin(b) * 1.15, [[.03, 20], [.3, 20.02], [.3, 20.24], [.05, 20.26]], 7, mat(L.METAL, 0xb8bcbc)); }); }
  ring(F, u, d, 20.5, 20.75, 1.5, 2.05, WHITE); ring(F, u, d, 20.75, 21.55, 1.62, 1.62, PALE, lod ? null : petals(F, 3)); ring(F, u, d, 21.5, 21.72, 1.7, 2.1, WHITE); ring(F, u, d, 21.72, 21.86, 2.1, 2.1, MAROON); lid(F, u, d, 21.86, 2.1, ROOF);
  const n = lod ? 8 : 16; round(F, u, d, [[1.3, 21.86], [1.34, 22.3]], n, DEEP); dome(F, u, d, 22.3, 1.36, 1.45, WALL, { n, rings: lod ? 3 : 6, bulge: .1 }); if (!lod) F.fine(() => { for (let i = 0; i < 16; i++) { const a = i * .3927, P = (r, v) => [u + Math.cos(a) * r, v, d + Math.sin(a) * r]; F.bar(P(1.4, 22.3), P(1.3, 22.95), .035, DEEP); F.bar(P(1.3, 22.95), P(.8, 23.45), .03, DEEP); } }); spike(F, u, d, 23.72, 1.05, lod);
}
/** a slim minaret over the gate side */
function slim(F, u, d, lod) {
  if (lod > 1) { F.lathe(u, d, [[.3, B1], [.3, 14.1], [.85, 15.05], [.85, 16.7], [.02, 18.4]], 4, WALL); return; } const n = lod ? 6 : 10; round(F, u, d, [[.36, B1], [.3, 14.1], [.5, 14.5], [.86, 15.05]], n, PALE); if (!lod) F.fine(() => { for (let v = B1 + .3; v < 14; v += .55) F.tube(u, d, v, v + .05, .36, .36, 8, LEAFY, false); });
  ring(F, u, d, 15.05, 15.42, .84, .84, lod ? WHITE : CARVED); lid(F, u, d, 15.12, .84, ROOF); F.tube(u, d, 15.1, 16.35, .42, .42, 6, mat(L.PLASTER, 0xf0dca8, night(1, 1)), false); for (let i = 0; i < 8; i++) { const a = (i + .5) * .7854; F.tube(u + Math.cos(a) * .66, d + Math.sin(a) * .66, 15.1, 16.35, .07, .07, 4, WHITE, false); }
  ring(F, u, d, 16.3, 16.6, .72, 1.08, MAROON); ring(F, u, d, 16.6, 16.95, 1.08, .66, WHITE); dome(F, u, d, 16.95, .64, .82, WALL, { n, rings: lod ? 2 : 4, bulge: .12 }); spike(F, u, d, 17.75, .85, lod);
}
/** the small dome on its open arcade between the slim minarets */
function kiosk(F, u, d, lod) {
  if (lod > 1) { F.box(u - 1.7, u + 1.7, T, 14.6, d - 1, d, CARVED, 'u'); dome(F, u, d - .9, 14.6, 1.1, 1.2, WALL, { n: 6, rings: 2 }); return; } const n = lod ? 5 : 9, P = Array.from({ length: n + 1 }, (_, i) => { const a = Math.PI * (1 - i / n); return [u + Math.cos(a) * 1.8, T + .9 + Math.sin(a) * 1.55]; }), Q = P.map(p => [u + (p[0] - u) * .74, T + .9 + (p[1] - T - .9) * .7]);
  F.wall(u - 1.33, u + 1.33, T + .4, T + 1.9, d - .5, mat(L.PLASTER, 0xf0dca8, night(.8, 1))); for (let i = 0; i < n; i++) { F.face([[...Q[i], d], [...Q[i + 1], d], [...P[i + 1], d], [...P[i], d]], CARVED); F.face([[...P[i], d], [...P[i + 1], d], [...P[i + 1], d - 1.6], [...P[i], d - 1.6]], WHITE); }
  F.box(u - 1.8, u + 1.8, T, T + .9, d - 1.6, d, PALE, 'u'); for (let i = 0; i < 6; i++) { const x = u - 1.25 + i * .5; F.tube(x, d - .1, T + .9, T + 1.75, .07, .07, lod ? 4 : 6, WHITE, false); } if (!lod) for (let i = 0; i < 5; i++) rim(F, cusp(u - 1 + i * .5, .18, T + 1.62, T + 1.86, 4), d - .04, .06, MAROON);
  dome(F, u, d - .9, 14.45, 1.15, 1.1, WALL, { n: lod ? 8 : 14, rings: lod ? 3 : 5, bulge: .12 }); spike(F, u, d - .9, 15.52, .95, lod);
}
/** shops under the wall: open rooms, boards, cloth roofs, clothes on rails. d = -.9 is their front line */
function market(F, a, b, kinds, lod, seed) {
  F.wall(a, b, 3.25, G0, -.98, WORN); if (lod > 1) { F.wall(a, b, 0, 3.2, -.95, mat(L.FARSHOP, 0xb8c0c8, night(.8, 1))); return; }
  shops(F, a, b, .12, 2.75, 3.25, -3.6, -.98, kinds, [0x8d8a80, 0x9a8f7a, 0xd8c24a, 0x7c8288, 0xa39a86], { lod, seed }); F.box(a, b, 0, .12, -3.6, -.4, STEP, 'bu'); const n = kinds.length, w = (b - a) / n;
  for (let i = 0; i < n; i++) { const u = a + i * w; if (roll(i, seed) < .8) cloth(F, u + .1, u + w - .1, 3.2 - roll(i, 3) * .15, -.9, 1.75, .62, [[0xa79a80, 0xa79a80], [0x9c9282, 0x6f8fb0], [0xb5a98f, 0xb5a98f], [0x8a7a68, 0x8a7a68]][(i + seed) % 4], lod); if (!kinds[i] || lod) continue; hanging(F, u + .25, u + w - .25, 2.6, -.62, lod, i + seed); if (i % 2) dresses(F, u + .3, u + w * .6, -.1, .02, lod, i); F.box(u + w * .62, u + w - .25, 0, .75, -.62, .05, mat(L.CLOTH, [0x59606c, 0x7a4038, 0x40566a][i % 3]), 'b'); F.fine(() => F.box(u + w * .62 + .06, u + w - .31, .75, .98, -.56, 0, mat(L.CLOTHES, 0xffffff), 'bu')); }
  if (!lod) F.fine(() => { for (let i = 0; i < n; i++) if (roll(i, seed + 5) > .4) F.wall(a + (i + .3) * w, a + (i + .75) * w, 3.5, 4.05, -.96, mat(L.GRILLE, 0x8a8c88)); });
}
/** the gate side: a balcony, the great panel with three doors, the gate below. u = -8 at the road, 8 at the far end */
function front(F, w, lod) {
  const g = -2.7; edges(F, -w, w, lod); crest(F, -w, w, lod); rows(F, -w + .1, -w + 1.8, 1, lod); rows(F, .85, w - .05, 4, lod); for (const u of [-5.9, .5]) slim(F, u, .12, lod); kiosk(F, g, -.3, lod);
  F.wall(-w + .98, w, 0, G0, -.02, lod > 1 ? PALE : PALE, .85, 1); if (lod > 1) { F.box(-w, w - 1.9, G0, B1, 0, 1.1, CARVED, 'b'); F.wall(-5.4, 0, B1, C, .03, SEA); F.wall(g - 1.7, g + 1.7, 0, 3.6, .03, DARK); return; }
  // the panel between the slim minarets
  F.wall(-5.55, .15, B1, C, .02, CARVED); F.box(-5.5, .1, C - .72, C - .12, .02, .1, WHITE, 'b'); F.wall(-5.3, -.1, B1 + 2.3, C - .8, .04, SEA); const big = cusp(g, 2.35, 8.25, 10.3, lod ? 6 : 16); fill(F, big, B1, .06, PALE); rim(F, big, .09, .2, WHITE); if (!lod) { rim(F, big, .075, .3, MAROON); rim(F, cusp(g, 1.85, 8.3, 9.75, 14), .08, .07, LEAFY); F.fine(() => F.plain(() => { for (let i = 0; i < 9; i++) leaf(F, -5.1 + i * .6, C - .42, .2, .16, .11, LEAFY); for (const s of [-1, 1]) for (let i = 0; i < 4; i++) leaf(F, g + s * (1.4 + i * .3), 10.35 - i * .42, .16, .13, .05, WHITE); })); }
  F.board('name', g - 1.75, 8.2, 3.5, .1, 45); for (const [x, h] of [[-1.55, .42], [0, .66], [1.55, .42]]) { F.box(g + x - h - .1, g + x + h + .1, B1 + .1, B1 + 2.75, .06, .13, WHITE, 'bu'); F.wall(g + x - h, g + x + h, B1 + .1, B1 + 2.6, .14, mat(L.WOOD, 0x6e3a34)); F.wall(g + x - h + .1, g + x + h - .1, B1 + 1.35, B1 + 2.45, .15, mat(L.WINDOW, 0x5a6468, night(.5, 1))); }
  // the balcony
  F.box(-w - .1, w - 1.9, G0, B1, 0, 1.1, DEEP, 'b'); F.box(-w - .14, w - 1.86, B1 - .06, B1 + .05, 0, 1.15, MAROON, 'bu'); fence(F, -w, w - 1.95, 1.04, B1 + .95, IRON, { foot: B1 + .05, bars: lod ? 9 : .15, step: 2.2 }); if (!lod) { F.plain(() => { for (let i = 0; i < 23; i++) leaf(F, -w + .2 + i * .61, G0 + .34, .15, .19, 1.115, WHITE); }); for (const v of [G0 + .03, B1 - .14]) F.wall(-w - .1, w - 1.9, v, v + .06, 1.11, WHITE); }
  // the gate: a deep arch, a green field with flowers, white folding iron, steps
  for (const x of [-2.35, 2.35]) { round(F, g + x, .12, [[.36, 0], [.36, .5], [.26, .7], [.26, 3.6], [.4, 4.35]], lod ? 6 : 12, CARVED); } const arch = cusp(g, 1.75, 2.75, 4.05, lod ? 6 : 14); fill(F, arch, 0, .01, DARK, .7); const field = arch.filter(p => p[1] > 2.9); if (field.length > 1) fill(F, field, 2.9, .035, mat(L.TILE, 0x2f8a6c)); rim(F, arch, .06, .16, WHITE); F.box(g - 1.7, g + 1.7, 2.78, 2.98, .03, .1, WHITE, 'b');
  F.wall(g + .1, g + 1.55, .45, 2.75, .03, mat(L.PLASTER, 0xc4d4d8, night(.9, 4))); const GATE = mat(L.METAL, 0xe4e6e4); if (!lod) F.plain(() => { for (let i = 0; i <= 8; i++) F.box(g - 1.62 + i * .2 - .015, g - 1.62 + i * .2 + .015, .45, 2.75, .07, .1, GATE, 'btu'); for (let k = 0; k < 6; k++) for (let i = 0; i < 4; i++) F.bar([g - 1.62 + i * .4, .5 + k * .37, .09], [g - 1.22 + i * .4, .87 + k * .37, .09], .012, GATE); }); if (!lod) { rim(F, cusp(g, 1.35, 3, 3.7, 10), .05, .05, WHITE); F.fine(() => { for (let i = -3; i <= 3; i++) leaf(F, g + i * .36, 3.32 + .2 * Math.cos(i * .5), .08, .08, .06, mat(L.PLASTER, i & 1 ? 0xd8b84a : 0xc85a4a)); }); }
  for (let i = 0; i < 3; i++) F.box(g - 2.4 + i * .12, g + 2.4 - i * .12, i * .15, (i + 1) * .15, 0, 1.1 - i * .34, STEP, 'bu'); if (!lod) for (const x of [-1.9, 0, 1.9]) round(F, g + x, 1.75, [[.16, 0], [.16, .12], [.1, .2], [.1, .85], [.02, .92]], 8, mat(L.METAL, 0x6a3a38));
  // right of the gate: high windows, two latticed windows, a painted wall
  for (let i = 0; i < 3; i++) { const u = .55 + i * 2.45; F.box(u - .08, u + 2.03, 3.15, 4.15, 0, .05, WHITE, 'b'); F.wall(u, u + 1.95, 3.23, 4.07, .06, mat(L.GRILLE, 0x54585a, night(.35, 4))); } for (const u of [.6, 1.9]) F.wall(u, u + 1.1, .9, 2.8, .03, mat(L.GRILLE, 0x70787a, night(.5, 4))); F.wall(3.4, w - .1, .5, 2.8, .03, CARVED); if (!lod) F.fine(() => { for (let i = 0; i < 7; i++) { leaf(F, 3.8 + i * .62, 1.7, .16, .42, .045, i % 3 ? LEAFY : MAROON); } });
  F.box(.9, 1.7, 4.02, 4.22, .3, .38, mat(L.METAL, 0x401012, night(.6, 5)), 'b');
}
/** solar panels on steel legs, high at the north end: from the gate side one sees them from below */
function solar(F, c, a, len, lod) {
  const n = [.828, -.561], x = [.561, .828], p = (i, j, v) => [c[0] + n[0] * i * a / 2 + x[0] * j * len / 2, v + i * .85, c[1] + n[1] * i * a / 2 + x[1] * j * len / 2], v = 15.1, q = [p(-1, 1, v), p(1, 1, v), p(1, -1, v), p(-1, -1, v)]; F.face(q, mat(L.PANEL, 0x26344c)); F.face(q.map(o => [o[0], o[1] - .05, o[2]]).reverse(), mat(L.METAL, 0xb3a28c)); if (lod > 1) return;
  const m = mat(L.METAL, 0xa9aeb0); for (const i of [-.85, .85]) { F.bar(p(i, -1, v - .12), p(i, 1, v - .12), .05, m); for (const j of [-.9, 0, .9]) { const t = p(i, j, v - .1); F.bar([t[0], T, t[2]], t, .045, m); } } if (!lod) for (let k = 1; k < 5; k++) F.bar(p(-1, k * .4 - 1, v - .07), p(1, k * .4 - 1, v - .07), .03, m);
}
function build(F, lod) {
  F.prism([S1, E, N, B, S2], G0, T, WALL, { top: ROOF, ao: 1 }); under(F, [S1, E, N, B, S2], G0 - .02, ROOF); // the floor over the shops
  F.prism([[-11.2, -3.6], [13.57, -3.6], N, [-11.2, -12.85]], 0, G0, WALL, { top: null }); F.prism([[11.2, -3.6], [11.2, -.95], [14.29, -.95], [13.57, -3.6]], 0, G0, PALE, { top: null }); F.prism([[-12.9, -3.6], [-12.9, -1.3], [-11.9, -1.3], [-11.2, -3.6]], 0, G0, WORN, { top: null });
  const [A, a] = sideOf(F, S1, E), [D, c] = sideOf(F, S2, S1), [H, h] = sideOf(F, B, S2), [Q, q] = sideOf(F, E, N), [K, k] = sideOf(F, N, B);
  edges(A, -a, a, lod); rows(A, -a, a, 18, lod); edges(D, -c, c, lod); rows(D, -c + .05, c - .05, 1, lod); edges(H, -h, h, lod); rows(H, -h, h, 8, lod); front(Q, q, lod);
  const split = -a + 7 * 1.52; crest(A, -a, split, lod, 7); crest(A, split, a, lod); crest(D, -c, c, lod, 1); crest(H, -h + 4.15, h, lod, 5); crest(H, -h, -h + 4.15, lod); K.box(-k, k, T, T + .6, -.15, 0, WALL, 'u');
  market(F, -11.2, 11.2, [L.CLOTHES, L.CLOTHES, L.SHOES, L.CLOTHES, 0, L.ROLLS, 0, L.CLOTHES], lod, 2); market(H, -h + .4, h - 1.6, [0, L.CLOTHES, L.SHOES], lod, 6);
  great(F, -11.6, -2.9, lod); round(F, -13.35, -1.05, [[.4, 0], [.4, .4], [.3, .6], [.3, 3.4], [.5, 4.35]], lod ? 5 : 12, SEA);
  // the arch with patterns at the east pier, beside the shops
  if (lod < 2) { const P = cusp(12.7, .95, 2.3, 3.4, lod ? 4 : 12), G = F.sub(0, 0, -.94); fill(G, P, .3, .02, CARVED); rim(G, P, .04, .14, LEAFY); G.box(11.3, 14.2, 3.75, 4.2, 0, .06, WHITE, 'b'); }
  F.box(-13.6, -6.6, T, 15.2, -12.4, -7.2, PALE, 'u'); F.box(-13.9, -6.3, 15.2, 15.45, -12.7, -6.9, WHITE, 'b'); solar(F, [.6, -2.8], 4.6, 5, lod); solar(F, [6.4, -2.9], 4.6, 5, lod); if (lod > 1) return; solar(F, [7.6, -10.4], 4.6, 6, lod);
  coolers(A, [[-7.6, 5.3], [-4.5, 5.3]], .12, lod); coolers(H, [[-4.4, 9], [.7, 9.2]], .12, lod); H.board('school', h - 4.2, 3.4, 3.1, -.88, 20); F.board('hosiery', 2.95, 3.3, 2.5, -.86, 40);
  if (!lod) F.fine(() => { for (const u of [-6.2, 2.4, 8.7]) A.box(u - .04, u + .04, G0, C, .12, .2, mat(L.METAL, 0xb8bab4), 'tu'); });
}
/** the slanting plan in strips: all floors behind the shop line, the upper floors over it, the balcony on the gate side */
const BODY = Array.from({ length: 10 }, (_, i) => { const d1 = -.8 - i * 1.56, d0 = d1 - 1.56, right = 14.8 + (d1 + .8) * .271, left = Math.max(-14.7, 10.3 - (d1 + 16.5) / .1227); return [{ box: [left, right, d0, d1], ...(i ? {} : { y0: 4.3 }), y1: 13.4 }, { box: [right, right + 1.1, d0, d1], y0: 4.3, y1: 6.3 }]; }).flat();
export default {
  id: 'ahleHadees', at: { x: -715.5, z: -2135.92, heading: 124.1 }, size: [32.6, 16.6, 25.2], up: .6,
  signs: { name: { en: '', ur: 'المسجد الجامع اہلحدیث', bg: '#e9ebe4', fg: '#22332c', c2: '#7c2a2c', shape: 4 }, school: { en: '', ur: 'جامعہ تدریس القرآن والحدیث', bg: '#f0efe8', fg: '#1d1d1f', c2: '#7c2a2c', shape: 4 }, hosiery: { en: '', ur: 'ہوزری', bg: '#e0d03c', fg: '#1f6a3c', c2: '#b0302c', shape: 4 } },
  near(F) { build(F.sub(0, 0, -OUT), 0); }, middle(F) { build(F.sub(0, 0, -OUT), 1); }, far(F) { build(F.sub(0, 0, -OUT), 2); },
  mass: [{ box: [-13.4, 10.3, -13.35, -1.8], y1: 13 }, { box: [-1.5, 10.3, -15.15, -13.35], y1: 13 }, { box: [10.3, 13.6, -4.45, -1.8], y1: 13 }, { box: [10.3, 12.7, -7.85, -4.45], y1: 13 }, { box: [10.3, 11.8, -11.35, -7.85], y1: 13 }], // tools/landmark_backs.mjs looks for open walls here
  solid: [...BODY, { box: [-14.5, 14.6, -15.1, -.6], y0: 13, y1: 17.2 }, { box: [-14.5, 14.6, -1, -.2], y0: 4.3, y1: 6.7 }, { box: [12.6, 15.2, -4.2, -1.6], y0: 13, y1: 21 }, { box: [11, 13.6, -10.4, -7.8], y0: 13, y1: 21 }, { box: [-13.9, -9.3, -6.05, -1.45], y0: 13, y1: 25.2 },
    { box: [-14.2, 14.5, -2.2, 0], y0: 2.3, y1: 4.4 }, { box: [-14.5, 14.5, -2.4, -.7], y1: 2.3 }, { box: [-14.5, 14.7, -1, -.2], y0: 12.8, y1: 15 }, { box: [-15.5, -14.4, -12.2, -2.4], y1: 4.4 }, { box: [12, 15.8, -8.8, -2.9], y1: 1 }],
  room: [[-14.4, 14.5, -1.8, 0.65], [-16.2, -13.4, -13.35, 0.35], [13.6, 24, -13.85, 0.35]],
  people: [{ kind: 'man', pose: 'stand', u: -9.2, d: 0.05, look: 180 }, { kind: 'chadar', pose: 'stand', u: -3.4, d: 0.05, look: 170 }, { kind: 'man', pose: 'talk', u: 16.8, d: -3.05, look: 80 }, { kind: 'man', pose: 'talk', u: 17.7, d: -2.95, look: -90 }],
  lights: [{ u: -9.5, v: 0, d: -0.65, colour: 0xf4f8ff, power: 1.1, radius: 9 }, { u: -3, v: 0, d: -0.65, colour: 0xf4f8ff, power: 1.1, radius: 9 }, { u: 9.5, v: 0, d: -0.65, colour: 0xf4f8ff, power: 1, radius: 9 }, { u: -15.6, v: 0, d: -5.85, colour: 0xf4f8ff, power: .9, radius: 8 }, { u: 15.6, v: 0, d: -5.45, colour: 0xdfeeff, power: 1.2, radius: 9 }, { u: 14, v: 8, d: -5.85, colour: 0xffd8a0, power: 1, radius: 12 }, { u: 0, v: 8, d: 2.15, colour: 0xffd0a0, power: .9, radius: 14 }],
};
