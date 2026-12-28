// The front of Allama Iqbal Park, north 6965 to 7015, left: the red timber bus stop with the park's name, white tiled flower boxes, two green shelters and rows of flower pots.
// Shape and colours from street pictures of April and May 2026. There is no fence or wall at the road: the park is open to the service road. How many pots stand there is a guess.
import { L, mat, night, round, mast } from './parts.js';
const WOOD = mat(L.WOOD, 0xc0714a), WOOD2 = mat(L.WOOD, 0xa65c3e), STEP = mat(L.STONE, 0xa06a5e), TILE = mat(L.PLASTER, 0xe2e0d8), GREEN = mat(L.METAL, 0x1f5a3c), LEAF = mat(L.LEAF, 0x4f7a34), POT = mat(L.PLASTER, 0x9a5c40), TIN = mat(L.SHEET, 0xb9bfae), EDGE = mat(L.METAL, 0xd9d2b4), PYLON = mat(L.METAL, 0x8f9698), BIN = mat(L.METAL, 0x2a9a4a);
function stop(F, lod) {
  F.box(-3.9, 3.9, 0, .15, -4.4, 0, STEP, 'bu'); F.box(-3.7, 3.7, .15, .3, -4.4, -.35, STEP, 'bu'); F.box(-3.5, 3.5, .3, .45, -4.4, -.7, STEP, 'bu'); if (lod > 1) { F.box(-4, 4, 3.3, 3.6, -4.4, -.5, WOOD, ''); for (const u of [-3.2, 3.2]) F.box(u - .2, u + .2, .45, 3.3, -4.2, -1, WOOD2, 'tu'); return; }
  for (const u of [-3.1, -1, 1, 3.1]) for (const d of [-1.15, -3.9]) F.box(u - .11, u + .11, .45, 3.3, d - .11, d + .11, WOOD2, 'tu', 1, .8); for (const d of [-1.0, -4.05]) F.box(-3.9, 3.9, 3.15, 3.42, d - .08, d + .08, WOOD, ''); const n = lod ? 7 : 20; for (let i = 0; i < n; i++) { const w = lod ? .3 : .06, u = (3.98 - w) * (i * 2 / (n - 1) - 1); F.box(u - w, u + w, 3.42, 3.6, -4.5, -.45, WOOD, ''); } F.box(-4.02, 4.02, 3.3, 3.64, -.46, -.38, WOOD, ''); F.board('name', -.72, 3.31, 1.3, -.37, 90); F.board('name2', .62, 3.31, 1.3, -.37, 90);
  F.box(-3.1, 3.1, .85, .95, -3.95, -3.45, WOOD2, ''); for (const u of [-2.9, 0, 2.9]) F.box(u - .06, u + .06, .45, .85, -3.9, -3.5, WOOD2, 'tu'); if (lod) { F.box(-3.2, -3.1, .45, 3.3, -3.9, -1.2, WOOD, 'tu'); return; }
  F.fine(() => { for (let i = 0; i < 13; i++) F.box(-3.18, -3.06, .45, 3.3, -3.8 + i * .2, -3.7 + i * .2, WOOD, 'tu'); for (let i = 0; i < 6; i++) F.box(-3.1, 3.1, 1.05 + i * .13, 1.12 + i * .13, -4, -3.96, WOOD, ''); });
}
/** leaves that the page draws with the trees (city/foliage.js). flower: 0 none, 1 orange, 2 violet */
function green(F, u, v, d, r, h, flower = 0) { const [x, y, z] = F.at(u, v, d), k = Math.abs(Math.sin(x * 7.1 + z * 3.3)); F.m.plant(flower ? 1 : 0, x, y, z, r, h, r, k * 6, flower ? (498 + (flower - 1)) / 997 + .0002 : k); }
function planter(F, u, d, lod, s = 1) { F.box(u - .55 * s, u + .55 * s, 0, 1.0, d - .5, d + .5, TILE, 'u', 1, .75); if (lod > 1) return; F.box(u - .6 * s, u + .6 * s, 1.0, 1.08, d - .55, d + .55, TILE, ''); green(F, u, 1.0, d, .54 * s, .95); }
function pots(F, u0, u1, d, lod, c) { if (lod > 1) return; const n = Math.round((u1 - u0) / .42); if (lod) F.box(u0, u1, 0, .28, d - .14, d + .14, POT, 'u'); for (let i = 0; i < n; i++) { const u = u0 + (i + .5) * (u1 - u0) / n; if (!lod) round(F, u, d, [[.1, 0], [.15, .26], [.13, .27]], 8, POT); green(F, u, .24, d, .19, .32, i % 4 ? c === 1 ? 1 : 2 : 0); } }
function shelter(F, u, lod) { for (const s of [-1.6, 1.6]) for (const d of [-2.6, -1.4]) F.box(u + s - .05, u + s + .05, 0, 2.5, d - .05, d + .05, GREEN, 'tu'); const R = [[-.85, 2.62], [-1.4, 2.78], [-2, 2.8], [-2.6, 2.7], [-3.05, 2.5]]; for (let i = 0; i < 4; i++) { const [d, v] = R[i], [e, w] = R[i + 1]; F.face([[u - 2, v, d], [u + 2, v, d], [u + 2, w, e], [u - 2, w, e]], TIN); F.face([[u + 2, v - .1, d], [u - 2, v - .1, d], [u - 2, w - .1, e], [u + 2, w - .1, e]], TIN, .7); } F.box(u - 2.02, u + 2.02, 2.46, 2.64, -.88, -.82, EDGE, ''); /* a light curved roof with a front edge */ if (lod > 1) return; F.box(u - 1.5, u + 1.5, .42, .48, -2.6, -2.15, mat(L.METAL, 0xb4b8b8), ''); F.box(u - 1.5, u + 1.5, .7, 1.0, -2.66, -2.62, mat(L.METAL, 0xb4b8b8), ''); }
/** a bush cut into three balls */
function cloud(F, u, d, lod) { if (lod > 1) return; round(F, u, d, [[.05, 0], [.05, 2.3]], 5, mat(L.BARK, 0x8a7a66)); for (const [v, r] of [[1.15, .62], [1.95, .46], [2.55, .3]]) green(F, u, v - r * .72, d, r * .9, r * 1.45); }
function build(F, lod) {
  for (const u of [-2.1, 0, 2.1]) cloud(F, u, -5.5, lod); mast(F, 14.2, -3.6, 0, 14, .55, PYLON, lod); if (lod < 2) for (const [v, s] of [[13.4, 1.3], [12.3, 1.5], [11.2, 1.3]]) F.bar([14.2 - s, v, -3.6], [14.2 + s, v + .25, -3.6], .05, PYLON);
  stop(F, lod); for (const [u, s] of [[-6.2, 1], [6.3, 1], [-21, 1], [16.5, 1.4]]) planter(F, u, -.9, lod, s); shelter(F, -10, lod); shelter(F, 10.2, lod); pots(F, -18.5, -13.2, -.5, lod, 0); pots(F, 8, 10.2, -.4, lod, 1); pots(F, 11.6, 14.8, -.5, lod, 2); if (lod > 1) return;
  F.face([[-13.1, .25, -.4], [-11.6, .25, -.4], [-11.5, 1.25, -.3], [-13.2, 1.25, -.3]], BIN); F.box(-13.1, -11.6, .2, 1.2, -1.4, -.4, BIN, 'u'); F.box(-13.2, -11.5, 1.2, 1.3, -1.5, -.32, mat(L.METAL, 0x1f7a3a), '');
}
export default {
  id: 'iqbalPark', at: { x: 1314.9, z: -5306.9, heading: 107.6 }, size: [45, 6.3, 14.2],
  signs: { name: { en: 'ALLAMA IQBAL', ur: '', bg: '#a8583a', fg: '#f6efe2', c2: '#f6efe2', shape: 4 }, name2: { en: 'PARK STOP', ur: '', bg: '#a8583a', fg: '#f6efe2', c2: '#f6efe2', shape: 4 } },
  near(F) { build(F, 0); }, middle(F) { build(F, 1); }, far(F) { build(F, 2); },
  solid: [{ box: [-4, 4, -4.5, 0], y0: 0, y1: 3.7 }, { box: [-13.2, -8, -2.9, -.3], y0: 0, y1: 2.8 }, { box: [8, 12.2, -2.9, -.25], y0: 0, y1: 2.9 }, { box: [-2.8, 2.8, -6.2, -4.8], y0: 0, y1: 3 }, { box: [13.4, 15, -4.4, -2.8], y0: 0, y1: 14.1 }, { box: [12.6, 15.8, -3.8, -3.4], y0: 11, y1: 14.1 }, { box: [-7, -5.4, -1.6, -.2], y0: 0, y1: 2 }, { box: [5.5, 7.1, -1.6, -.2], y0: 0, y1: 2 }, { box: [-21.9, -20.2, -1.6, -.2], y0: 0, y1: 2 }, { box: [15.4, 17.6, -1.6, -.2], y0: 0, y1: 2 }, { box: [-18.6, -13.1, -.8, -.2], y0: 0, y1: .7 }, { box: [11.5, 14.9, -.8, -.2], y0: 0, y1: .7 }],
  people: [{ kind: 'elder', pose: 'sit', u: -1.6, d: -3.5, v: .45, look: 0, seat: .5 }, { kind: 'woman', pose: 'sit', u: -.6, d: -3.5, v: .45, look: 0, seat: .5 }, { kind: 'youth', pose: 'phone', u: 1.9, d: -1.9, v: .45, look: 20 }],
  things: [{ t: 'bike', u: 18.8, d: -1.4, turn: 8 }, { t: 'bike', u: 19.9, d: -1.4, turn: -5 }],
  // behind the service road the pictures show a thick row of trees and no house
  room: [[22, 41, -32, -12], [-24, 22, -26, -19]],
  trees: [{ kind: 'neem', u: -16, d: -3.4, size: .95 }, { kind: 'shisham', u: 20.6, d: -4.4, size: .8 }, ...[-21, -9.4, 2.2, 13.8, 25.4, 36].map((u, i) => ({ kind: i % 3 ? 'neem' : 'shisham', u, d: i % 2 ? -23 : -21.8, size: 1.05 + i % 3 * .1 }))],
  lights: [{ u: 0, v: 0, d: -1, colour: 0xffe2b0, power: .8, radius: 8 }],
};
