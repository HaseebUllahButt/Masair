// The white wedding halls before Rawal Chowk and the gate of the disaster office (NDMA). Shape and colours from street pictures of April 2026.
import { shrub } from '../../city/isb.js';
import { L, mat, night } from '../../city/placekit.js';
const WHITE = mat(L.PLASTER, 0xf1eee8), SOFT = mat(L.PLASTER, 0xe2ddd3), GREY = mat(L.PLASTER, 0xa9a59d), GLASS = mat(L.OFFICE, 0x6b7a80), RED = mat(L.METAL, 0xc21f3a, night(1, 2)), LEAF = mat(L.LEAF, 0x3f6a30), KERB = [mat(L.CONCRETE, 0xb8443c), mat(L.CONCRETE, 0xe6e2da)], ROOF = mat(L.SHEET, 0xb7bcbe);
// letters of the red name, as strokes in a box of 1 x 1
const LETTER = { T: [[0, 1, 1, 1], [.5, 0, .5, 1]], U: [[0, .1, 0, 1], [0, 0, 1, 0], [1, .1, 1, 1]], L: [[0, 0, 0, 1], [0, 0, 1, 0]], I: [[.5, 0, .5, 1]], P: [[0, 0, 0, 1], [0, 1, 1, 1], [1, .5, 1, 1], [0, .5, 1, .5]] };
function word(F, s, u, v, h, d) { const w = h * .62; for (const ch of s) { for (const [a, b, c, e] of LETTER[ch]) F.box(u + Math.min(a, c) * w - .07, u + Math.max(a, c) * w + .07, v + Math.min(b, e) * h - .07, v + Math.max(b, e) * h + .07, d, d + .12, RED, 'b'); u += w + h * .3; } }
function shrubs(F, list) { for (const [u, d, r, h] of list) { const [x, y, z] = F.at(u, 0, d); shrub(F.m, { x, y, z, r: r * .9, h }); } }
function tulip(F, lod) {
  const D = -20; F.box(-23, 23, 0, 6.4, D, 0, WHITE, 'u', 1, .85); F.box(-23.2, 23.2, 6.4, 6.8, D - .2, .2, SOFT, 'd'); F.box(-23.2, 23.2, 0, .5, 0, .25, GREY, 'bd');
  F.box(-7, 7, 0, 8, -2, 1.6, WHITE, 'b', 1, .85); F.box(-7.2, 7.2, 8, 8.4, -2.2, 1.8, SOFT, ''); F.box(-5, 5, .02, 5.6, 1.62, 1.7, GREY, 'b'); F.wall(-4.1, 4.1, 0, 4.6, 1.74, mat(L.GRILLE, 0x5b4a40, night(.8, 1))); word(F, 'TULIP', -3.5, 6.15, 1.45, 1.72);
  F.box(12.4, 17.4, 0, 7.4, -1, .8, WHITE, 'b', 1, .85); F.wall(13.4, 16.4, 0, 4.4, .84, mat(L.GRILLE, 0x6a5a50, night(.7, 1))); F.box(19.4, 21.6, 0, 10.4, -3, -.4, WHITE, 'b', 1, .85); F.box(19.2, 21.8, 10.4, 10.8, -3.2, -.2, SOFT, '');
  if (lod > 1) return; for (const u of [-21, -17.4, -13.8, -10.2, 9.6, 18.6]) for (const v of [1, 3.9]) { F.wall(u - .7, u + .7, v, v + 1.5, .03, GLASS); if (!lod) F.box(u - .9, u + .9, v + 1.5, v + 1.72, 0, .22, SOFT, 'b'); }
  // the yard between the two drives: red and white kerb, clipped shrubs, palms with short trunks
  F.plain(() => { const n = lod ? 12 : 36; for (let i = 0; i < n; i++) F.box(-25 + i * 50 / n, -25 + (i + 1) * 50 / n, 0, .22, 30.4, 30.7, KERB[i % 2], 'lr'); }); shrubs(F, Array.from({ length: lod ? 7 : 12 }, (_, i) => [-23 + i * (lod ? 7.6 : 4.1), 28.6 - (i % 3) * .8, .8 + (i * 7 % 4) * .12, 1.5 + (i * 5 % 4) * .22]));
  for (const u of PALMS) { F.tube(u, 23, 0, 2.6, .24, .17, 6, mat(L.BARK, 0x7c6248)); const n = lod ? 7 : 13; for (let i = 0; i < n; i++) { const a = i / n * 6.283, c = Math.cos(a), s = Math.sin(a), P = [[u, 2.6, 23], [u + c * 1.1 - s * .22, 3.5, 23 + s * 1.1 + c * .22], [u + c * 2.2, 2.7 + (i % 3) * .3, 23 + s * 2.2], [u + c * 1.1 + s * .22, 3.5, 23 + s * 1.1 - c * .22]]; F.face(P, LEAF); F.face(P.slice().reverse(), LEAF); } }
}
const PALMS = [-21, -11, 11, 20];
/** the long pale halls next to it, low, with grey sheet roofs */
function halls(F, lod) {
  for (const [a, b, h, d] of [[-52, -18, 5.4, -24], [-16, 14, 6.8, -28], [17, 50, 5, -22]]) { F.box(a, b, 0, h, d, 0, WHITE, 'u', 1, .85); F.face([[a - .3, h, .4], [b + .3, h, .4], [b + .3, h + 1.7, d / 2], [a - .3, h + 1.7, d / 2]], ROOF); for (const u of [a, b]) F.face(u === a ? [[u, h, d], [u, h, 0], [u, h + 1.7, d / 2]] : [[u, h, 0], [u, h, d], [u, h + 1.7, d / 2]], WHITE); if (lod > 1) continue; for (let u = a + 3; u < b - 2; u += 5.4) F.wall(u - 1, u + 1, 1, h - 1.6, .03, (u - a) % 3 < 1.5 ? mat(L.GRILLE, 0x8b8078, night(.5, 1)) : GLASS); F.box(a, b, h - .5, h - .15, 0, .16, SOFT, 'b'); }
  F.box(-53, 24, 0, 1.5, 13, 13.2, SOFT, 'u'); shrubs(F, Array.from({ length: lod > 1 ? 0 : lod ? 8 : 17 }, (_, i) => [-51 + i * (lod ? 9.6 : 4.4), 15.4, .9, 1.35 + (i * 3 % 4) * .15]));
}
function ndma(F, lod) {
  for (const [a, b] of [[-40, -3.6], [3.6, 35]]) { F.box(a, b, 0, 2.5, -.3, 0, WHITE, 'u'); if (lod < 2) { F.box(a, b, 2.5, 2.62, -.36, .06, GREY, 'd'); for (let u = a + 2; u < b; u += 4) F.box(u - .16, u + .16, 0, 2.75, -.36, .06, SOFT, 'u'); } }
  F.box(-4, 4, 5.8, 6.6, -4, .6, mat(L.PANEL, 0x2f5f4a), ''); for (const u of [-3.6, 3.6]) for (const d of [-3.7, -.3]) F.box(u - .25, u + .25, 0, 5.8, d - .25, d + .25, WHITE, 'tu'); if (lod > 1) return; F.board('ndma', -2.9, 5.87, 2.8, .62, 40); F.board('ndmaU', .1, 5.87, 2.8, .62, 40);
  F.box(6.4, 9.2, 0, 2.7, .4, 3, mat(L.PANEL, 0xdfe3e2), 'u'); F.box(6.2, 9.4, 2.7, 2.9, .2, 3.2, GREY, ''); F.wall(6.8, 8.8, 1.1, 2.2, 3.03, GLASS);
}
/** yard = metres of open ground before the building; the front line of the place is the edge of that ground */
const three = (id, at, size, yard, fn, { room = [], solid, lights, ...more }) => ({ id, at, size, signs: {}, near(F) { fn(F.sub(0, 0, -yard), 0); }, middle(F) { fn(F.sub(0, 0, -yard), 1); }, far(F) { fn(F.sub(0, 0, -yard), 2); }, room: room.map(([a, b, c, d]) => [a, b, c - yard, d - yard]), solid: solid.map(s => ({ ...s, box: [s.box[0], s.box[1], s.box[2] - yard, s.box[3] - yard] })), lights: lights.map(l => ({ ...l, d: l.d - yard })), ...more });
const lampRow = (u0, u1, n, d) => Array.from({ length: n }, (_, i) => ({ u: u0 + (u1 - u0) * i / (n - 1), v: 0, d, colour: 0xffe2b4, power: .9, radius: 10 }));
export default [
  three('isbTulip', { x: 3867.2, z: -9493.3, heading: 128 }, [51, 51.5, 11], 31, tulip, { room: [[-25, 25, 20, 31]], solid: [{ box: [-23.4, 23.4, -20.3, 1.9], y0: 0, y1: 10.9 }, { box: [-25, 25, 20.7, 30.8], y0: 0, y1: 3.8 }], lights: lampRow(-16, 16, 3, 4) }),
  three('isbHalls', { x: 3710.1, z: -9319.9, heading: 131 }, [106.2, 45.2, 8.8], 16.6, halls, { solid: [{ box: [-52.4, 50.4, -28.2, .3], y0: 0, y1: 8.6 }, { box: [-53, 24, 12.9, 16.5], y0: 0, y1: 2 }], lights: lampRow(-36, 36, 3, 4) }),
  three('isbNdma', { x: 3191.4, z: -8920.6, heading: 147 }, [84, 8.8, 6.9], 3.5, ndma, { signs: { ndma: { en: 'NDMA', ur: '', bg: '#2f5f4a', fg: '#ffffff', c2: '#ffffff', shape: 4 }, ndmaU: { en: '', ur: 'این ڈی ایم اے', bg: '#2f5f4a', fg: '#ffffff', c2: '#ffffff', shape: 4 } }, solid: [{ box: [-40.2, -3.3, -4.1, .1], y0: 0, y1: 5.9 }, { box: [3.3, 35.2, -4.1, .1], y0: 0, y1: 5.9 }, { box: [-4.1, 4.1, -4.1, .8], y0: 5.7, y1: 6.7 }, { box: [6.1, 9.5, .1, 3.3], y0: 0, y1: 3 }], lights: [{ u: 0, v: 0, d: 2, colour: 0xf2f6ff, power: .9, radius: 9 }] }),
];
