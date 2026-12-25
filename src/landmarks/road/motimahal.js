// Moti Mahal Plaza, north 1690, right. Outline from OpenStreetMap, shape from street pictures of August and September 2026.
import { L, mat, night, lit, roll, sideOf, mast, hoarding, WHITE } from './parts.js';
const CON = [0x97a79a, 0xa8a392, 0x86a097, 0xb0a895], BACK = [0xc58466, 0xb98f74, 0xc9a07e], RED = mat(L.METAL, 0xb1202b, 40), DARK = mat(L.METAL, 0x2a2624), G0 = 4.6, FL = 3.35, N = 4, TOP = G0 + N * FL;
const P = [[-51.7, -42.2], [-43, -9.7], [-29.9, -.9], [.4, -2.3], [33.6, -.5], [49, -.1], [52, -16.7], [23.5, -21.5], [-6.4, -49], [-15.4, -54], [-25.9, -54]];
/** one side with open galleries: slab and parapet in front, wall with doors and windows 1.4 m behind */
function gallery(F, p, q, seed, lod) {
  const [G, w] = sideOf(F, p, q), n = Math.max(2, Math.round(w * 2 / 4.2)), b = 2 * w / n, back = -1.4;
  if (lod > 1) { G.wall(-w, w, 0, G0, 0, mat(L.FARSHOP, 0xcfc4b4, 30)); for (let k = 0; k < N; k++) { const v = G0 + k * FL; G.wall(-w, w, v, v + 1, 0, mat(L.PLASTER, CON[(k + seed) % 4])); G.wall(-w, w, v + 1, v + FL, 0, mat(L.PLASTER, 0x5e463a), .7); } G.wall(-w, w, TOP, TOP + .75, 0, mat(L.PLASTER, 0x6f9385)); return; }
  for (let k = 0; k < N; k++) { const v = G0 + k * FL, c = CON[(k + seed) % 4];
    G.wall(-w, w, v, v + FL, back, mat(L.PLASTER, BACK[(k * 2 + seed) % 3]), .5, .62);
    G.box(-w, w, v - .28, v + .95, -.16, 0, mat(L.STAIN, c), 'blr', 1, .8); G.face([[-w, v - .28, back], [w, v - .28, back], [w, v - .28, 0], [-w, v - .28, 0]], mat(L.CONCRETE, 0x8d897f), .5); if (lod < 2) G.face([[-w, v, 0], [w, v, 0], [w, v, back], [-w, v, back]], mat(L.CONCRETE, 0x9a958a), .7);
    if (lod > 1) continue;
    for (let i = 0; i < n; i++) { const u = -w + (i + .5) * b, r = roll(i + seed * 9, k); if (lod) { if (r > .3) G.wall(u - 1.1, u + 1.1, v + .9, v + 2.5, back + .03, mat(L.WINDOW, 0xd8d8d8, lit(i, k + seed, .3))); continue; }
      G.wall(u - 1.35, u - .45, v, v + 2.2, back + .03, mat(L.WOOD, [0x6d4a34, 0x3f5a53, 0x7d6a55][r * 3 | 0]), .7); G.wall(u + .1, u + 1.4, v + .95, v + 2.3, back + .03, mat(r > .5 ? L.WINDOW : L.GRILLE, 0xffffff, lit(i, k + seed, .35)), .8);
      G.box(u - b / 2 - .12, u - b / 2 + .12, v, v + FL - .28, -.3, -.04, mat(L.PLASTER, c), 'tu', .9, .8);
      G.fine(() => { if (r > .55) G.box(u + .2, u + 1.05, v + .15, v + .75, back + .05, back + .42, mat(L.METAL, 0xdedcd2), 'b'); if (r < .35) for (let j = 0; j < 9; j++) G.box(u - 1.9 + j * .45, u - 1.87 + j * .45, v + .95, v + 1.5, -.1, -.07, DARK, 'btu'); if (r > .35 && r < .5) G.plain(() => { for (let j = 0; j < 3; j++) G.wall(u - 1.4 + j * .7, u - .85 + j * .7, v + .35, v + 1.15, .02, mat(L.CLOTH, [0xd8d2c0, 0x5d7ea0, 0xb0564a][(i + j) % 3])); }); }); } }
  G.box(-w, w, TOP - .28, TOP + .75, -.2, 0, mat(L.STAIN, 0x6f9385), 'blr'); G.face([[-w, TOP - .28, back], [w, TOP - .28, back], [w, TOP - .28, 0], [-w, TOP - .28, 0]], mat(L.CONCRETE, 0x8d897f), .5);
  // shops below the red sign band
  G.wall(-w, w, 0, G0 - .28, -1.05, mat(L.PLASTER, 0x8f8578), .55, .7); const kinds = [L.ROLLS, L.SHUTTER, L.CLOTH, L.SHUTTER, L.ROLLS, L.CLOTHES]; for (let i = 0; i < n; i++) { const u = -w + i * b, k = kinds[(i + seed) % 6], open = k !== L.SHUTTER; G.wall(u + .22, u + b - .22, .15, 3.0, -1.02, mat(k, open ? 0xffffff : [0x8fa09a, 0xb7a98c][i % 2], open ? 90 : 0), .7, 1); if (lod < 2) G.box(u - .16, u + .16, 0, G0 - .28, -1, -.1, mat(L.STAIN, 0xa39b8c), 'btu', 1, .7); G.box(u + .1, u + b - .1, 3.1, 4.15, -1, -.55, mat(L.METAL, [0x7d1c22, 0x1c4a3a, 0xc9971f, 0x23315e][(i + seed) % 4], 45), 'b'); }
}
function build(F, lod) {
  const S = [[P[0], P[1], 1], [P[1], P[2], 2], [P[2], P[3], 0], [P[3], P[4], 1], [P[4], P[5], 3]]; for (const [a, b, s] of S) gallery(F, a, b, s, lod);
  for (let i = 5; i < P.length; i++) { const [G, w] = sideOf(F, P[i], P[(i + 1) % P.length]); G.wall(-w, w, 0, TOP + .6, 0, mat(L.STAIN, 0xb3a48d), .8, 1); if (!lod) for (let k = 1; k < 5; k++) for (let j = 0; j < w / 2.2; j++) G.wall(-w + 1.4 + j * 4.3, -w + 2.5 + j * 4.3, k * FL + 1.6, k * FL + 2.8, .02, mat(L.WINDOW, 0xffffff)); }
  // flat roofs of the two wings
  const roof = mat(L.CONCRETE, 0xa59d8d), R = q => F.face(q.map(([u, d]) => [u, TOP + .02, d]).reverse(), roof); R([P[1], P[2], P[3], P[7]]); R([P[3], P[4], P[7]]); R([P[4], P[5], P[6], P[7]]); R([P[0], P[1], P[7], P[8]]); R([P[0], P[8], P[9], P[10]]);
  F.box(-39, -29, TOP, TOP + 3.3, -17, -9.4, mat(L.STAIN, 0xa99f8c), 'u'); F.box(-40, -28, TOP + 3.3, TOP + 3.6, -18, -8.2, mat(L.CONCRETE, 0x9d9789), ''); mast(F, -44, -33, TOP, TOP + 9, 1.8, mat(L.METAL, 0xc8c6c0), lod);
  if (lod > 1) return; F.box(8, 17, TOP, TOP + 2.8, -16, -10, mat(L.PLASTER, 0xc9b79a), 'u'); if (!lod) for (const [u, d] of [[-10, -12], [-4, -14], [28, -10], [41, -12], [-20, -40]]) { F.tube(u, d, TOP + .5, TOP + 1.9, .62, .62, 9, mat(L.METAL, u % 4 ? 0x3c6fa8 : 0xd9d7cc)); F.box(u - .6, u + .6, TOP, TOP + .5, d - .6, d + .6, mat(L.BRICK, 0xb08a70), 'tu'); }
  // the red bands and the large advert that everybody knows
  const [A, w] = sideOf(F, P[1], P[2]), [B, x] = sideOf(F, P[2], P[3]), [C, y] = sideOf(F, P[0], P[1]);
  for (const [G, k] of [[A, w], [B, x], [C, y]]) G.box(-k + .1, k - .1, G0 - .3, G0 + 1.35, 0, .12, RED, 'b');
  A.board('shamo', -5.6, G0 - .15, 5.4, .12, 80); A.board('shamoU', .3, G0 - .15, 5.4, .12, 80); B.board('moti', -5.5, G0 + 6.4, 7, .02, 60); B.board('shamo', -13.5, G0 - .15, 5.4, .12, 80); C.board('carpet', 9, G0 - .15, 5.4, .12, 80); C.board('carpet', -8, G0 - .15, 5.4, .12, 80);
  A.box(-6.4, 6.4, G0 + 2.5, TOP + 1.9, .02, .1, mat(L.METAL, 0x9b8560), 'b'); A.board('kids', -6.2, G0 + 5.6, 12.4, .1, 45); A.box(-6.4, 6.4, G0 + 2.5, G0 + 4.6, .1, .16, mat(L.METAL, 0x2b2a6b, 40), 'b'); A.board('floor', -3.7, G0 + 2.7, 7.2, .16, 60); B.board('black', 6, G0 + FL - .1, 4.8, .02, 40);
  if (!lod) hoarding(F, 'kids', 24, TOP + 2.2, -4, 9, 4.5);
}
export default {
  id: 'motiMahal', at: { x: 76.4, z: -253.6, heading: 289.6 }, size: [104.6, 54.8, 27.2],
  signs: { moti: { en: 'Moti Mahal Plaza', ur: 'موتی محل پلازہ', bg: '#1d1b1a', fg: '#f4ead0', c2: '#e2b23a', shape: 4 }, shamo: { en: 'Shamo Jee', ur: '', bg: '#b1202b', fg: '#ffffff', c2: '#ffe2a8', shape: 4 }, shamoU: { en: '', ur: 'شامو جی', bg: '#b1202b', fg: '#ffffff', c2: '#ffffff', shape: 4 }, carpet: { en: 'Carpets & Curtains', ur: 'قالین اور پردے', bg: '#b1202b', fg: '#ffffff', c2: '#ffd95a', shape: 4 }, black: { en: '', ur: 'موتی محل', bg: '#161616', fg: '#f0efe8', c2: '#f0efe8', shape: 4 },
    kids: { en: 'Kids Collection', ur: 'بچوں کے ملبوسات', bg: '#c9a96b', fg: '#7c1f55', c2: '#d8432f', shape: 2 }, floor: { en: '5th Floor', ur: '', bg: '#2b2a6b', fg: '#ffffff', c2: '#ffffff', shape: 4 } },
  near(F) { build(F, 0); }, middle(F) { build(F, 1); }, far(F) { build(F, 2); },
  owns: ['we2fj6'],
  solid: [[-30, 50, -20, 0], ...[-43, -40.8, -38.6, -36.4, -34.2, -32].map(u => [u, u + 2.2, -20, -8 + (u + 43) * .672]), [-46, -43, -20, -9.7], [-49, -10, -32, -20], [-51.7, -10, -54.8, -32], [50, 52.2, -17, -3], [17, 31, -22.6, -20], [31, 38, -20.4, -19], ...[23.6, 19.6, 15.6, 11.6, 7.6, 3.6, -.4, -4.4].map(u => [-10, u, Math.max(-54, -21.6 - (27.5 - u) * .92), -20])].map(box => ({ box, y0: 0, y1: TOP + 5 })).concat({ box: [19, 29, -6.6, -3.4], y0: TOP, y1: 25.4 }, { box: [-46, -42, -35, -31], y0: TOP, y1: 27.2 }),
  lights: [[-36, -2], [-22, 2], [-8, 1], [8, 1], [22, 2], [38, 2]].map(([u, d]) => ({ u, v: 0, d, colour: 0xffd6a0, power: .8, radius: 9 })),
};
