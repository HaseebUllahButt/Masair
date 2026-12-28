// The front of Liaquat Bagh, north 2043 to 2085, left: the water office gate, the kiosks under the green and red roof, the two swan pots, the brick lattice and the park gate.
// Shape and order from street pictures of July and September 2026 and a park picture of March 2023. The park gate stands here by a guess: its picture has no exact place.
import { fronds } from '../../city/isb.js';
import { L, mat, fence, disc, windows, round } from './parts.js';
const BRICK = mat(L.BRICK, 0xa85c48), OLD = mat(L.STONE, 0xa39886), GREEN = mat(L.SHEET, 0x4a9a45), REDR = mat(L.SHEET, 0xc0564a), GREY = mat(L.STAIN, 0x9aa09c), IRON = mat(L.METAL, 0x25302c), CREAM = mat(L.PLASTER, 0xe4dcc8), LAWN = mat(L.LEAF, 0x6d9446), LEAF = mat(L.LEAF, 0x5e8040);
/** stone pot in the form of a swan, with grass on its back */
function swan(F, u, d, lod) {
  F.box(u - .45, u + .45, 0, .16, d - .45, d + .45, OLD, 'u'); round(F, u, d, [[.36, .16], [.13, .38], [.16, .5], [.5, .74], [.68, 1.05], [.6, 1.42], [.66, 1.5]], lod ? 8 : 16, OLD); F.face(Array.from({ length: 8 }, (_, i) => { const a = -i * .7854; return [u + Math.cos(a) * .6, 1.47, d + Math.sin(a) * .6]; }), LEAF);
  const N = [[.5, 1.0], [.86, 1.3], [.82, 1.72], [.62, 2.05], [.7, 2.38], [.95, 2.42], [1.12, 2.24]]; for (let i = 0; i + 1 < N.length; i++) F.bar([u, N[i][1], d + N[i][0]], [u, N[i + 1][1], d + N[i + 1][0]], i > 3 ? .1 : .13, OLD); if (lod) return;
  for (const s of [-1, 1]) F.face([[u + s * .62, .95, d + .3], [u + s * .7, 1.1, d - .5], [u + s * .66, 1.62, d - .82], [u + s * .6, 1.5, d + .2]].sort(() => 0), OLD); F.fine(() => { for (let i = 0; i < 18; i++) { const a = i * 2.4, r = .2 + i % 3 * .16, x = Math.cos(a), y = Math.sin(a); F.face([[u + x * r - y * .05, 1.45, d + y * r + x * .05], [u + x * r + y * .05, 1.45, d + y * r - x * .05], [u + x * (r + .42), 1.95 - i % 4 * .12, d + y * (r + .42)]], LEAF); } });
}
/** white fluted pot with a small palm */
function palmPot(F, u, d, lod) { F.tube(u, d, 0, .85, .38, .5, lod ? 6 : 10, CREAM); fronds(F, u, .85, d, 1.0, 1.2); }
function office(F, lod) { // the gate of the water office
  for (const u of [-20.6, -14.4]) { F.box(u - .55, u + .55, 0, 3, -5.6, -4.5, BRICK, 'u', 1, .75); F.box(u - .65, u + .65, 3, 3.2, -5.7, -4.4, CREAM, 'u'); } F.box(-21, -14, 3.6, 5.0, -5.2, -4.95, mat(L.METAL, 0xeeeeea, 25), ''); for (const u of [-20.6, -14.4]) F.box(u - .08, u + .08, 3.2, 3.6, -5.15, -5, IRON, 'tu');
  F.box(-20, -15, .1, 2.6, -5.1, -5, mat(L.SHEET, 0xb9bec0), ''); F.box(-14, -13.2, 0, 2.4, -5.4, -5.1, GREY, 'u'); if (lod < 2) { F.board('wasa', -20.6, 3.68, 4.9, -4.95, 45); disc(F, -14.85, 4.3, -4.93, .56, mat(L.METAL, 0x2f7fb0, 40)); disc(F, -14.85, 4.3, -4.92, .3, mat(L.METAL, 0xeeeeea, 25)); }
}
function kiosks(F, lod) { // five small shops under one long roof
  const a = -12.6, b = -1.6, d0 = -8.8, d1 = -5; F.box(a, b, 0, 2.7, d0, d1, GREY, lod > 1 ? 'u' : 'fu', 1, .75); F.face([[a - .2, 2.65, d1 + .7], [b + .2, 2.65, d1 + .7], [b + .2, 3.7, d1 - .8], [a - .2, 3.7, d1 - .8]], REDR); F.face([[a - .2, 3.7, d1 - .8], [b + .2, 3.7, d1 - .8], [b + .2, 4.5, d0 + .3], [a - .2, 4.5, d0 + .3]], GREEN); F.face([[b + .2, 2.65, d1 + .7], [b + .2, 2.65, d0], [b + .2, 4.5, d0 + .3], [b + .2, 3.7, d1 - .8]], GREY); F.face([[a - .2, 2.65, d0], [a - .2, 2.65, d1 + .7], [a - .2, 3.7, d1 - .8], [a - .2, 4.5, d0 + .3]], GREY); if (lod > 1) return;
  const w = (b - a) / 5; for (let i = 0; i < 5; i++) { const u = a + i * w; F.wall(u + .1, u + w - .1, .1, 2.15, d1 - .5, mat([L.GROCERY, L.SHUTTER, L.BOOKS, L.SWEETS, L.KITCHEN][i], i === 1 ? 0x8a5a48 : 0xffffff, i === 1 ? 0 : 95)); F.box(u - .07, u + .07, 0, 2.7, d1 - .5, d1, GREY, 'btu'); F.box(u + .1, u + w - .1, 2.15, 2.68, d1 - .5, d1 + .05, mat(L.METAL, [0x2b62a8, 0x7a2a2a, 0x2f8a46, 0xd9b52a, 0x2f8a46][i], 45), 'b'); }
  F.box(b - .07, b + .07, 0, 2.7, d1 - .5, d1, GREY, 'btu'); F.board('kiosk', a + .2, 2.14, 2, d1 + .05, 50); F.board('juice', a + 3 * w + .1, 2.14, 2, d1 + .05, 50); if (lod) return;
  F.tube(b - 1.4, d1 + .75, 0, 2.35, .03, .03, 5, IRON, false); F.lathe(b - 1.4, d1 + .75, [[1.15, 2.1], [.05, 2.65]], 8, mat(L.CLOTH, 0x3fae58)); F.box(b - 2.2, b - .7, 0, .85, d1 + .3, d1 + 1.1, mat(L.METAL, 0x3c4144), 'u'); F.tube(b - .3, d1 + .8, 0, .9, .3, .3, 10, mat(L.METAL, 0x3b78b0));
}
function park(F, lod) { // brick lattice, park gate with its name, iron fence, lawn
  F.box(-1.2, 5.4, 0, 2.6, -7.4, -7.1, mat(lod ? L.BRICK : L.JALI, 0xb58468), 'u', 1, .75); F.box(-1.2, 5.4, 2.6, 2.75, -7.5, -7, OLD, 'u'); const g0 = 10.2, g1 = 17.4; for (const u of [g0, g1]) { F.box(u - .5, u + .5, 0, 3.1, -7.8, -6.8, BRICK, 'u', 1, .75); F.box(u - .62, u + .62, 3.1, 3.32, -7.9, -6.7, CREAM, 'u'); F.box(u - .07, u + .07, 3.3, 6.2, -7.37, -7.23, IRON, 'u'); }
  F.box(g0 - .5, g1 + .5, 4.55, 6.45, -7.35, -7.2, mat(L.METAL, 0x20307a, 30), ''); if (lod > 1) { F.box(5.4, 21.4, 0, 1.6, -7.4, -7.2, IRON, ''); return; } F.board('bagh', g0 - .3, 4.62, 7.0, -7.2, 80);
  for (const [s, u] of [[1, g0 + .5], [-1, g1 - .5]]) { const H = F.sub(u, 0, -7.4, s > 0 ? -1.25 : 1.25 - Math.PI); fence(H, 0, 3, 0, 2.2, IRON, { step: 1.5, bars: .2 }); }
  F.box(5.4, g0 - .5, 0, .6, -7.5, -7.1, BRICK, 'u', 1, .75); F.box(g1 + .5, 21.6, 0, .6, -7.5, -7.1, BRICK, 'u', 1, .75); if (lod) { F.box(5.4, 9.7, .6, 2, -7.32, -7.28, IRON, ''); F.box(18, 21.6, .6, 2, -7.32, -7.28, IRON, ''); } else { fence(F.sub(0, 0, -7.3), 5.4, g0 - .5, 0, 2.1, IRON, { foot: .6 }); fence(F.sub(0, 0, -7.3), g1 + .5, 21.6, 0, 2.1, IRON, { foot: .6 }); }
  F.paving(g0 + .5, g1 - .5, -20, -7.2, mat(L.PAVE, 0xc3b49c), .05); F.paving(-1.2, g0 + .4, -21, -7.6, LAWN, .05); F.paving(g1 - .4, 21.6, -21, -7.6, LAWN, .05);
}
function iqbal(F, lod) { // the arched gate and the pink wall of Allama Iqbal Park, left of the water office
  const PINK = mat(L.PLASTER, 0xb9776e), PIER = mat(L.BRICK, 0x7c2f2c), a = -26.2, b = -22.4, c = (a + b) / 2; F.box(-45, -32.5, 0, 1.35, -6.5, -6.2, PINK, 'u', 1, .75); if (lod < 2) for (let u = -45; u < -32; u += 3.05) { F.box(u - .3, u + .3, 0, 1.75, -6.65, -6.05, PIER, 'u', 1, .75); F.box(u - .38, u + .38, 1.75, 1.88, -6.73, -5.97, CREAM, 'u'); }
  for (const u of [a, b]) { F.box(u - .3, u + .3, 0, 3.1, -6.65, -6.05, PIER, 'u', 1, .75); F.box(u - .38, u + .38, 3.1, 3.25, -6.73, -5.97, CREAM, 'u'); } const n = lod ? 5 : 11, P = (r, i) => { const t = Math.PI * i / n; return [c + Math.cos(t) * r, 2.9 + Math.sin(t) * r * .72, -6.28]; }; for (let i = 0; i < n; i++) F.face([P(2.15, i), P(2.15, i + 1), P(1.6, i + 1), P(1.6, i)], IRON), F.face([P(1.6, i), P(1.6, i + 1), P(2.15, i + 1), P(2.15, i)].map(([u, v, d]) => [u, v, d - .04]), IRON); if (lod > 1) return;
  F.board('iqbal', c - 1.6, 2.72, 3.2, -6.2, 45); if (!lod) fence(F.sub(0, 0, -6.35), a + .3, b - .3, 0, 2.3, IRON);
}
function hall(F, lod) { // the low hall that shows its white roof edge over the kiosks. Its depth and width are a guess
  F.box(-17, 9, 0, 6.2, -44, -30, mat(L.STAIN, 0xc9bfa8), 'u', 1, .8); F.box(-17.5, 9.5, 6.2, 6.9, -44.5, -29.3, mat(L.PLASTER, 0xeeece4), ''); if (lod > 1) return; windows(F, -16, 8, 1.2, 2.8, -29.98, lod ? 4 : 8, mat(L.WINDOW, 0xffffff), { sill: CREAM }); windows(F, -16, 8, 4.1, 5.6, -29.98, lod ? 4 : 8, mat(L.WINDOW, 0xffffff), { sill: CREAM });
}
function build(F, lod) { iqbal(F, lod); hall(F, lod); office(F, lod); kiosks(F, lod); park(F, lod); if (lod < 2) { swan(F, 6.6, -5.2, lod); swan(F, 9.1, -5.2, lod); palmPot(F, .6, -5.2, lod); palmPot(F, 2.6, -5.4, lod); F.paving(-13, 21.6, -7, -4, mat(L.PAVE, 0xc2b5a2), .04); } }
export default {
  id: 'liaquatBagh', at: { x: 62.8, z: -639.8, heading: 85.8 }, size: [92, 45, 7],
  signs: { iqbal: { en: 'Allama Iqbal Park', ur: 'علامہ اقبال پارک', bg: '#1d2422', fg: '#ffffff', c2: '#ffffff', shape: 4 }, bagh: { en: 'Liaquat Bagh', ur: 'لیاقت باغ', bg: '#b3262e', fg: '#ffffff', c2: '#ffe08a', shape: 4 }, wasa: { en: 'WASA Head Office', ur: 'واسا راولپنڈی', bg: '#eeeeea', fg: '#1f4f86', c2: '#2f7fb0', shape: 4 }, kiosk: { en: 'Book Stall', ur: 'کتب', bg: '#2b62a8', fg: '#ffffff', c2: '#ffe08a', shape: 4 }, juice: { en: 'Juice Corner', ur: 'جوس', bg: '#d9b52a', fg: '#7a1f1f', c2: '#7a1f1f', shape: 4 } },
  near(F) { build(F, 0); }, middle(F) { build(F, 1); }, far(F) { build(F, 2); },
  solid: [{ box: [-45.4, -32.4, -6.9, -5.9], y0: 0, y1: 2 }, { box: [-26.6, -22, -6.9, -5.9], y0: 0, y1: 4.8 }, { box: [-17.6, 9.6, -44.6, -29.2], y0: 0, y1: 7 }, { box: [-21.3, -13.1, -5.8, -4.3], y0: 0, y1: 5.1 }, { box: [-12.9, -1.3, -9, -4.2], y0: 0, y1: 4.6 }, { box: [-4.4, -1.4, -5, -3], y0: 0, y1: 2.8 }, { box: [-1.3, 5.4, -7.6, -6.9], y0: 0, y1: 2.8 }, { box: [5.4, 21.7, -7.95, -6.6], y0: 0, y1: 6.5 }, { box: [10.6, 17, -10.4, -7.9], y0: 0, y1: 2.4 }, { box: [5.8, 9.9, -6.1, -3.9], y0: 0, y1: 2.6 }, { box: [-.7, 3.9, -6.6, -4], y0: 0, y1: 2.6 }],
  room: [[-13, 21.6, -7, -3.8], [-1.2, 21.6, -21.1, -7], [-45.4, -1.2, -29, -9.2], [-1.2, 16, -29, -21.1]],
  trees: [['shisham', -18.6, -19, 1.1], ['shisham', -38.5, -13, 1], ['neem', -10, -19.5, 1], ['mulberry', 1.2, -12, .85], ['mulberry', 8.8, -12.2, .85], ['mulberry', 19.8, -12, 1], ['shisham', 12.6, -25.5, 1.2], ['neem', 3, -23, 1]].map(([kind, u, d, size]) => ({ kind, u, d, size })),
  lights: [{ u: -10, v: 0, d: -3.6, colour: 0xffe2b0, power: .9, radius: 7 }, { u: -4, v: 0, d: -3.6, colour: 0xffe2b0, power: .9, radius: 7 }, { u: 13.8, v: 0, d: -6, colour: 0xfff0d8, power: .9, radius: 8 }, { u: -17.6, v: 0, d: -4, colour: 0xeaf4ff, power: .6, radius: 6 }],
  replaces: ['liaquat'],
};
