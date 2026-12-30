// The left side after the mosque, north 589 to 1123. From the ride film of November 2026: order, shapes and colours are
// measured there, the footprints are the map's own outlines, the exact north value of each front can be 15 m off.
import { L, mat, night } from '../../city/placekit.js';
import { shop } from './parts.js'; import { shops, sideWall, round } from '../road/parts.js';
const P = (l, c, g) => mat(l, c, g), sg = (en, bg, fg = '#ffffff', c2 = fg, ur = '', shape = 4) => ({ en, ur, bg, fg, c2, shape }), forms = (fn, back = 0) => { const at = F => { const f = F.sub(0, 0, -back); f.land = F.land; return f; }; return { near: F => fn(at(F), 0), middle: F => fn(at(F), 1), far: F => fn(at(F), 2) }; };
const TURN = Math.PI / 2, WHITE = P(L.PLASTER, 0xf3f1ea), CREAM = P(L.PLASTER, 0xe2d5bb), CONC = P(L.CONCRETE, 0xb5b0a5), BLUE = P(L.WINDOW, 0x9cc4ee), GLASS = P(L.WINDOW, 0xffffff), DARK = P(L.METAL, 0x2c2b2c), AC = P(L.PANEL, 0xdedcd4);
/** the face that a rider from Saddar sees first: u runs from -depth to 0 */
const near = (F, u, d = 0) => F.sub(u, 0, d, TURN);
/** the far side of a block, w = its right end, D = its depth: stained plaster, floor lines, small windows, pipes */
const farSide = (F, w, D, h, floors, tone, lod, o) => sideWall(F.sub(w, 0, -D / 2, -TURN), D / 2, h, floors, tone, lod, o);
const pane = (F, u, v, w, h, d, m = GLASS) => F.wall(u, u + w, v, v + h, d, m, 1, 1, [1, 1]);
const cooler = (F, u, v, d = 0) => F.box(u, u + .8, v, v + .55, d, d + .34, AC, 'b');

/** Health Ways: a cream wall, a white frame with black fins, a big white board with red letters, a screen, a brown gate */
function health(F, lod) {
  const H = 12.2; F.box(-11.5, -4, 0, H, -22, 0, CREAM, 'u', 1, .85); F.box(-4, 1.6, 0, H - 1.4, -22, -.9, P(L.PLASTER, 0x55534f), 'u');
  F.box(-4, 1.6, 7.7, 10.8, -.9, .06, WHITE, 'b'); F.box(1.1, 1.6, 0, 7.7, -.9, 0, WHITE, 'bt'); if (lod > 1) return;
  for (let i = 0; i < 6; i++) F.box(-3.7 + i * .8, -3.42 + i * .8, 4.4, 7.7, -.9, -.2, WHITE, 'bt'); F.wall(-4, 1.1, 4.4, 7.7, -.88, P(L.OFFICE, 0xffffff));
  F.board('name', -9.1, 7.9, 10.5, .08, 90); F.box(-9.3, 1.6, 7.7, 10.7, -.1, .05, WHITE, 'b'); F.box(-3.8, .6, 1.9, 4.2, .1, .4, DARK, ''); F.plain(() => F.wall(-3.6, .4, 2.05, 4.05, .42, P(L.POSTERS, 0x9fc6ff, night(.22, 4))));
  F.box(-4, 1.1, 0, 1.9, -.9, -.7, P(L.SHEET, 0x5a3a2a), 'b'); if (lod) return;
  const E = near(F, -11.5); for (let f = 0; f < 3; f++) for (let i = 0; i < 4; i++) { pane(E, -20 + i * 5, 2 + f * 3.4, 1.3, 1.5, .02); cooler(E, -18.4 + i * 5, 2 + f * 3.4); }
  farSide(F, 1.6, 21, H, 3, 0xe0d5be, lod, { seed: 2, foot: 0 }); F.box(-11.6, 1.7, H, H + .25, -22, .1, CONC, 'b'); F.paving(-11.5, 1.6, -.2, 6.5, P(L.CONCRETE, 0xb6ae9f), .04, 4);
}
/** the cream block with four floors and a steel frame on the roof. The bank with its long teal board is at the foot */
function teal(F, lod) {
  const H = 13.4, w = 6.1; F.box(-w, w, 0, H, -24, 0, P(L.PLASTER, 0xe0d8c4), 'u', 1, .85); if (lod > 1) { F.wall(-w, w, 3.2, 4.9, .05, P(L.PANEL, 0x128a80)); return; }
  F.box(-w - .3, w + .1, 3.2, 4.9, -.1, .3, P(L.PANEL, 0x128a80), 'b'); const E = near(F, -w); E.box(-10, .3, 3.2, 4.9, 0, .3, P(L.PANEL, 0x128a80), 'b'); if (!lod) { F.board('bank', -5.6, 3.3, 5.8, .32, 100); E.board('bank', -8, 3.3, 5.8, .32, 100); }
  F.wall(-w + .5, w - .5, .3, 3.1, .03, P(L.OFFICE, 0xffffff, night(.9, 4))); for (let f = 1; f < 4; f++) { const v = 2.2 + f * 3.1; F.box(-w - .15, w + .15, v - .95, v - .6, -24, .15, WHITE, 'b'); for (let i = 0; i < 4; i++) pane(F, -5.6 + i * 3, v, 1.9, 1.6, .02); if (f > 1 || !lod) for (let i = 0; i < 6; i++) pane(E, -22.6 + i * 3.8, v, 1.8, 1.6, .02); if (!lod) for (let i = 0; i < 5; i++) cooler(E, -20.6 + i * 3.8, v - .3); }
  for (const u of [-6, -2, 2, 6]) { F.bar([u, H, -.2], [u, H + 2.6, -.2], .05, P(L.METAL, 0x6e6a64)); if (Math.abs(u) > 5) F.bar([u, H, -12], [u, H + 2.6, -12], .05, P(L.METAL, 0x6e6a64)); } for (const v of [1.3, 2.6]) { F.bar([-6, H + v, -.2], [6, H + v, -.2], .04, P(L.METAL, 0x6e6a64)); F.bar([-6, H + v, -12], [-6, H + v, -.2], .04, P(L.METAL, 0x6e6a64)); }
  farSide(F, w, 24, H, 4, 0xd9d0bc, lod, { seed: 5 }); if (lod) return; F.box(-5.9, -1.4, .12, 2, 1.8, 4, P(L.SHEET, 0xe0b021), 'u'); F.box(-6, -1.3, 1.95, 2.1, 1.7, 4.1, P(L.SHEET, 0xf0c63a), ''); F.paving(-6.2, 6.2, 0, 6, P(L.CONCRETE, 0xb6ae9f), .04, 4);
}
/** the low shops on two levels: dark shops below, a white gallery with rail and stairs, boards in red, yellow and grey */
function gallery(F, lod) {
  const W = 20, col = [0xd9cfbb, 0xb9ae9d, 0xcfc4ae, 0xa8a49b]; F.box(-W, W, 0, 7.6, -14, lod > 1 ? -2.6 : -4.3, P(L.STAIN, 0xcfc3ab), 'u', 1, .85); F.box(-W, W, 2.55, 2.85, lod > 1 ? -2.6 : -4.3, 0, WHITE, 'b'); if (lod > 1) { F.wall(-W, W, 5.8, 7, -2.55, P(L.PANEL, 0xb58a3a)); return; }
  shops(F, -W, W, 0, 2.15, 2.55, -4.25, -2.6, [L.GROCERY, 0, L.TOOLS, L.BARBER, L.ROLLS, 0, L.MEDS, L.KITCHEN, 0, L.SWEETS], [0x3f6f9f, 0xd9d6cc, 0xb23a34, 0x3b7a55, 0xe4c23c, 0x5b5f66, 0x8a5a2c], { lod, seed: 3 });
  for (let i = 0; i < 5; i++) { const a = -W + i * 8, o = { key: ['a', 'n', 'b', 'c', 'e'][i], band: [0x9c2a2c, 0xf2c91f, 0x4d4f55, 0x226b4c, 0x8a2c50][i], goods: [L.CLOTHES, L.PHONES, L.SHOES, L.BOOKS, L.CLOTHES][i], lod, light: .9, signH: 1.05 }; shop(F.sub(0, 2.85, -2.3 + (lod ? 0 : .02)), a, a + 8, 3.9, o); F.box(a, a + 8, 6.75, 7.4 + (i % 2) * .5, -4, -2.3, P(L.STAIN, col[i % 4]), 'b'); if (!lod) F.box(a, a + .3, 0, 2.55, -.35, -.05, WHITE, 'ut'); }
  for (const v of [3.25, 3.75]) F.box(-W, W, v, v + .07, -.12, -.05, WHITE, ''); if (lod) return; for (let i = 0; i <= 26; i++) { const u = -W + .04 + i * (2 * W - .16) / 26; F.box(u, u + .07, 2.85, 3.78, -.12, -.05, WHITE, 'u'); }
  for (const u of [-9, 7]) for (let k = 0; k < 14; k++) F.box(u + k * .3, u + (k + 1) * .3 + .02, k * .2, k * .2 + .2, .03, 1.2, WHITE, 'b'); F.paving(-W, W, -2.3, 3.6, P(L.CONCRETE, 0xb6ae9f), .04, 4);
}
/** the white block of seven floors with blue windows and coolers, seen from far */
function tower(F, lod) {
  const H = 24, W = 12; F.box(-W, W, 0, H, -24, 0, WHITE, 'u', 1, .85); const E = near(F, -W); if (lod > 1) { for (let f = 1; f < 7; f++) { F.wall(-W + 1, W - 1, f * 3.35 + 1, f * 3.35 + 2.4, .03, P(L.PLASTER, 0x9db9d8)); E.wall(-23, -1, f * 3.35 + 1, f * 3.35 + 2.4, .03, P(L.PLASTER, 0xb7c6d6)); } return; }
  F.wall(-W + .4, W - .4, .2, 3.1, .03, P(L.OFFICE, 0xffffff, night(.9, 4))); F.box(-W - .2, W + .2, 3.2, 4.3, 0, .3, P(L.PANEL, 0x1c4f9c), 'b'); E.box(-9, .3, 3.2, 4.3, 0, .3, P(L.PANEL, 0x1c4f9c), 'b');
  for (let f = 1; f < 7; f++) { const v = f * 3.35 + 1.05; for (let i = 0; i < 5; i++) { pane(F, -10.8 + i * 4.5, v, 2.6, 1.45, .02, BLUE); pane(E, -22.6 + i * 4.6, v, 2.4, 1.45, .02, BLUE); if (!lod) for (const x of i % 2 ? [0, .95, 1.9] : [.3, 1.4]) cooler(E, -22.8 + i * 4.6 + x, v - .72); } if (!lod && f > 1) E.box(-14.2, -10.2, v - .85, v - .7, 0, .34, CONC, 'b'); }
  F.box(-W - .1, W + .1, H - .02, H + .7, -.3, .1, WHITE, ''); E.box(-24, 0, H - .02, H + .7, -.3, .1, WHITE, ''); farSide(F, W, 24, H, 7, 0xe4e0d6, lod, { seed: 9 }); { const Q = F.sub(W, 0, 0, -TURN); F.box(W - .3, W + .1, H, H + .7, -24, 0, WHITE, 'u'); for (let f = 1; f < 7; f++) { pane(Q, 2, f * 3.35 + 1.05, 2.2, 1.45, .05, BLUE); pane(Q, 17.6, f * 3.35 + 1.05, 1.4, 1.2, .05); if (!lod && f % 3) cooler(Q, 4.5, f * 3.35 + .5, .02); } } if (lod) return; F.board('bank', -6, 3.28, 3.9, .32, 90); F.paving(-W, W, 0, 5, P(L.CONCRETE, 0xb6ae9f), .04, 4);
}
/** the long grey row of two floors with a flat eave, part of it under a teal board */
function greyRow(F, lod) {
  const W = 28, G = P(L.STAIN, 0xa7a49b); F.box(-W, W, 0, 7.3, -11.5, 0, G, 'u', 1, .85); F.box(-W - .1, W + .1, 7.3, 7.7, -11.5, .75, P(L.CONCRETE, 0x918d84), 'b'); F.box(4, 24, 4.1, 5.6, 0, .25, P(L.PANEL, 0x1d8a8c), 'b'); if (lod > 1) return;
  for (let i = 0; i < 14; i++) { const a = -W + i * 4; F.wall(a + .3, a + 3.7, .1, 3, .03, i % 3 === 1 ? P(L.TOOLS, 0xffffff, night(.55, 1)) : i % 5 === 2 ? P(L.PHONES, 0xffffff, night(.3, 4)) : P(L.SHUTTER, i % 2 ? 0x8b9698 : 0x9aa19c)); if (a < 4 || a >= 24) pane(F, a + .7, 4.4, 2.4, 1.7, .03, P(L.GRILLE, 0xd6dad8)); if (!lod) { F.box(a - .14, a + .14, 0, 7.3, 0, .16, P(L.CONCRETE, 0x989489), 'but'); F.box(a + .2, a + 3.8, 3.15, 3.85, 0, .14, P(L.PANEL, [0xd9d6cc, 0x3f6f9f, 0xe4c23c, 0xb23a34, 0x3b7a55][i % 5]), 'b'); } }
  F.box(-27, -19, 7.7, 9.1, -.6, -.3, P(L.PANEL, 0x3b3d42), ''); if (lod) return; F.board('one', -25.4, 7.75, 5, -.28, 80); F.board('teal', 8.4, 4.18, 5.4, .27, 90); F.paving(-13, W, 0, 7, P(L.CONCRETE, 0xada596), .04, 4);
}
/** the transformer rack on the open ground: four lattice poles, three big transformers on a steel beam, a cloth banner between the poles (film t041, t042) */
function gridRack(F, lod) {
  const M = P(L.METAL, 0x77706a), G = P(L.METAL, 0x7d776c), N = lod ? 3 : 7, w = .3, X = [-8.1, -2.7, 2.7, 8.1]; if (lod > 1) { for (const u of X) F.box(u - .1, u + .1, 0, 9.2, -.1, .1, M, ''); F.box(-7.4, 7.4, 4.1, 5.4, -.5, .5, G, 'u'); return; }
  for (const u of X) { for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) F.bar([u + a * w, 0, b * w], [u + a * w * .6, 9.2, b * w * .6], .045, M); if (!lod) F.fine(() => { for (let i = 0; i < N; i++) { const y = i * 9.2 / N, z = (i + 1) * 9.2 / N; for (const b of [-1, 1]) F.bar([u - w * b, y, w * b], [u + w * b, z, w * b], .025, M); for (const a of [-1, 1]) F.bar([u + a * w, y, -w * a], [u + a * w, z, w * a], .025, M); } }); }
  for (const d of [-.42, .42]) F.box(-8.3, 8.3, 3.95, 4.1, d - .06, d + .06, M, 'b'); for (const v of [7.4, 8.6]) F.box(-8.5, 8.5, v, v + .1, -.05, .05, M, 'b');
  for (const u of [-5.4, 0, 5.4]) { F.box(u - .75, u + .75, 4.1, 5.25, -.4, .4, G, 'ub', 1, .8); if (lod) continue; F.box(u - .85, u + .85, 5.25, 5.33, -.48, .48, M, ''); F.fine(() => { for (let i = 0; i < 9; i++) for (const s of [-1, 1]) F.box(u - .72 + i * .18 - .03, u - .72 + i * .18 + .03, 4.2, 5.1, s > 0 ? .4 : -.62, s > 0 ? .62 : -.4, G, ''); for (const k of [-.45, 0, .45]) { F.tube(u + k, 0, 5.33, 5.75, .06, .035, 6, P(L.METAL, 0x8a4a30)); F.bar([u + k, 5.75, 0], [u + k * 1.6, 7.4, 0], .016, DARK); F.tube(u + k * 1.6, 0, 8.7, 8.95, .05, .03, 5, P(L.METAL, 0x8a4a30)); } }); }
  F.box(-2.5, 5.2, 1.5, 3.3, .3, .33, P(L.CLOTH, 0x1f9a94), ''); if (!lod) { F.board('camp', -2.2, 1.6, 7, .345, 0); F.fine(() => { for (const [u, k] of [[-2.7, -2.5], [2.7, 5.2]]) for (const v of [1.5, 3.3]) F.bar([u, v, .3], [k, v, .32], .012, DARK); }); }
}
/** a low hedge of round bushes with loose tops from u0 to u1 */
function hedge(F, u0, u1, d, lod) { for (let i = 0, u = u0; u < u1; i++) { const q = Math.sin(i * 5.3 + u0) * .5 + .5, r = .8 + q * .5, h = 1.5 + (Math.sin(i * 2.9) * .5 + .5) * .9; round(F, u, d - q * .5, [[r * .8, 0], [r, h * .5], [r * .72, h * .87], [.03, h]], lod ? 5 : 8, P(L.LEAF, [0x58773c, 0x6c8c46, 0x4c6c38, 0x7a9250][i * 3 % 4])); u += r * (lod ? 1.7 : 1.25); } }
/** a tyre that lies flat, and one that leans on a wall */
const RUBBER = P(L.METAL, 0x232324), lying = (F, u, d, v, r, lod) => round(F, u, d, [[r * .55, v + .02], [r * .93, v], [r, v + .1], [r * .93, v + .2], [r * .55, v + .18], [r * .5, v + .06]], lod ? 7 : 12, RUBBER);
/** below the yellow roof: an open tyre workshop, a shutter half down, a small shop with a counter, a stained wall between them */
function fuelShops(F, lod) {
  const W = 16, f = -2.4, b = -6.6, WALL = P(L.STAIN, 0xe2ddd0), IN = P(L.PLASTER, 0xa9a59b), TEAL = P(L.SHEET, 0x1c7f86), g = night(.8, 4); F.box(-W, 3, 0, 3.7, -13, b, WALL, 'u', 1, .85);
  for (const [a, z] of [[-16, -15.2], [-10.4, -9.9], [-6.7, -5.7], [-1.6, -1.1], [2.5, 3]]) F.box(a, z, 0, 3.7, b, f, WALL, 'btu', 1, .7); F.face([[-W, 3.69, b], [3, 3.69, b], [3, 3.69, -1.2], [-W, 3.69, -1.2]], WHITE, .75); F.box(-W, 3, 2.9, 3.7, f - .3, f, WALL, 'bt'); F.box(-W, 3, 0, .06, b, f + .02, P(L.CONCRETE, 0x7d776d), 'ub'); F.face([[-W, 2.95, b], [3, 2.95, b], [3, 2.95, f], [-W, 2.95, f]], IN, .7);
  F.wall(-15.2, -10.4, .06, 2.95, b + .02, IN); F.wall(-14.9, -12.6, .9, 2.7, b + .05, P(L.TOOLS, 0xffffff, g)); F.box(-12.2, -10.6, .06, .9, b, b + .7, P(L.SHEET, 0x9c3f2c), 'bu'); // workshop
  F.wall(-9.9, -6.7, 0, 2.9, f - .25, P(L.SHUTTER, 0x7f9a9c), .75, 1); F.box(-9.9, -6.7, 0, .12, f - .25, f - .18, P(L.METAL, 0x5d6466), 'bu'); // closed
  F.box(-5.7, -1.6, 0, 2.95, f - .28, f - .2, TEAL, 'b'); F.wall(-4.3, -3, 0, 2.3, f - .18, P(L.WOOD, 0x6a4a32)); if (!lod) F.box(-3.2, -3.1, 1, 1.2, f - .18, f - .1, P(L.METAL, 0xc9ccd0), 'b'); // office
  F.wall(-1.1, 2.5, .06, 2.95, b + .02, P(L.GROCERY, 0xffffff, night(1, 4))); F.box(-.8, 1.2, .06, 1, f - 1.1, f - .6, P(L.PANEL, 0xc9c2b4), 'bu'); F.box(-.85, 1.25, 1, 1.06, f - 1.15, f - .55, P(L.WOOD, 0x8a6a4a), 'bu'); F.plain(() => { for (const u of [-13, .7]) F.box(u - .6, u + .6, 2.86, 2.92, -4.6, -4.4, P(L.METAL, 0xf4f8ff, night(1, 4)), 't'); });
  for (const [u, d, n, r] of [[-15.4, -1.75, 5, .36], [-14.6, -1.8, 3, .34], [-10.1, -1.7, 6, .33], [-9.35, -1.85, 2, .4], [-14.2, -5.4, 6, .34], [-13.4, -5.5, 4, .36], [-6.2, -1.8, 4, .3]]) for (let i = 0; i < n; i++) lying(F, u + Math.sin(i * 2.3 + u) * .03, d + Math.cos(i * 3.1) * .03, i * .2 + .02, r, lod);
  F.plain(() => { for (const [u, h, s] of [[-15.6, .7, .7], [-10.15, .9, .5], [-6.2, .6, 1], [-1.35, .8, .5], [2.75, .7, .5]]) F.wall(u - s / 2, u + s / 2, 0, h, f + .012, P(L.STAIN, 0xbbb4a6), .55, 1); }); if (lod) return; // hand and tyre marks at the foot of the wall
  F.fine(() => { F.tube(-11.6, -2, 0, .75, .2, .2, 9, P(L.METAL, 0xb23a2c)); F.bar([-11.6, .8, -2.2], [-11.6, .8, -1.7], .03, RUBBER); for (let i = 0; i < 4; i++) F.box(-5.3 + i * .32, -5.05 + i * .32, 0, .34, -1.95, -1.7, P(L.METAL, [0x2f5d9a, 0xc9a22c, 0x2f5d9a, 0xb23a34][i]), 'bu'); });
}
/** the fuel stop: a low white building, a thick yellow roof edge with a sharp corner, a blue board on the roof */
function fuel(F, lod) {
  const Y = P(L.PANEL, 0xf0b51c), W = 16, IVORY = P(L.PLASTER, 0xf0e9d2); if (lod > 1) F.box(-W, 3, 0, 3.7, -13, -2.4, WHITE, 'u', 1, .85); else fuelShops(F, lod); F.prism([[-W, -13], [-W, -1.2], [9, -1.2], [14.5, -5.6], [9, -13]], 3.7, 4.7, IVORY); { const a = [3.4, -1.18], b = [9, -1.18], c = [14.52, -5.58]; for (const [p, q] of [[a, b], [b, c]]) F.face([[p[0], 3.74, p[1]], [q[0], 3.74, q[1]], [q[0], 4.66, q[1]], [p[0], 4.66, p[1]]], Y); } if (lod > 1) return; // cream roof edge, yellow only round the sharp corner (t047)
  for (const [u, d] of [[8, -2.6], [11.6, -5.6], [8, -11.6]]) F.box(u - .22, u + .22, 0, 3.7, d - .22, d + .22, WHITE, 'tu'); F.face([[3, 3.68, -13], [9, 3.68, -13], [14.5, 3.68, -5.6], [9, 3.68, -1.2], [3, 3.68, -1.2]], WHITE, .8);
  F.box(-6.4, -1.6, 5.6, 7.8, -4.4, -4.1, P(L.PANEL, 0x1d78bd), ''); for (const u of [-6, -2.2]) F.box(u, u + .14, 4.7, 5.6, -4.32, -4.18, DARK, 'tu');
  for (const d of [-5.2, -9]) { F.box(6.8, 7.7, 0, 1.75, d - .3, d + .3, P(L.PANEL, 0xd9dadb), 'u'); F.plain(() => F.wall(6.9, 7.6, .95, 1.5, d + .31, P(L.PANEL, 0x24303c, night(.6, 4)))); } F.plain(() => { for (const u of [4.6, 8.6]) F.box(u, u + 1.1, 3.6, 3.66, -7.6, -7, P(L.METAL, 0xf4f8ff, night(1, 4)), 't'); }); if (lod) return;
  F.board('tyre', -14.6, 2.92, 3, -2.39, 80); F.board('fuel', 4.6, 3.78, 3.3, -1.17, 100); F.board('roof', -6.1, 5.95, 4.2, -4.07, 90); F.paving(-W, W, -13, 4, P(L.CONCRETE, 0xa9a294), .04, 4); // the forecourt
}
/** the grey block behind the fuel stop: only slats and shadow */
function slats(F, lod) { const H = 21, W = 10, D = 18; F.box(-W + .3, W - .3, 0, H, -D + .3, -.3, P(L.CONCRETE, 0x5e5c5a), 'u'); const n = lod > 1 ? 6 : 13, h = H / n; for (let i = 0; i < n; i++) F.box(-W, W, i * h + h * .4, (i + 1) * h, -D, 0, P(L.CONCRETE, 0x98948c), lod > 1 ? 'bu' : 'b'); if (lod < 2) for (const u of [-W, W - 1.6]) F.box(u, u + 1.6, 0, H + .6, -2, .05, CONC, 'u'); }

/** a high grey wall that holds the bank behind it. Big trees lean over it */
function bank(F, lod, W, h) { F.box(-W, W, 0, h, -.45, -.1, P(L.STAIN, 0xbdb6a8), 'u', 1, .7); if (lod > 1) return; F.box(-W, W, h, h + .14, -.5, -.04, CONC, ''); F.face([[-W, h + .1, -.5], [W, h + .1, -.5], [W, h + .75, -6.5], [-W, h + .75, -6.5]], P(L.LEAF, 0x72803f)); if (!lod) for (let u = -W; u < W; u += 6.2) F.box(u, u + .16, 0, h, -.12, -.03, P(L.CONCRETE, 0x9b958a), 'but'); }
const garden = (id, at, w, h, trees, more = []) => ({ id, at, size: [w, 7.2, h + 1.3], ...forms((F, lod) => bank(F, lod, w / 2, h)), solid: [{ box: [-w / 2, w / 2, -7.2, 0], y0: 0, y1: h + .8 }], room: [[-w / 2, w / 2, -12, 3.4], ...more], trees });

/** the rough wall: stone below, peeled plaster between ribs above, small barred holes, wire on a ledge */
function rough(F, lod) {
  const W = 18.6, H = 7.4; F.box(-W, W, 0, H, -5, -.5, P(L.STAIN, 0xc9c1b1), 'u', 1, .8); F.box(-W, W, 0, 3, -.5, 0, P(L.STONE, 0xa79c8a), 'bu', 1, .75); if (lod > 1) return;
  F.face([[-W, 3, 0], [W, 3, 0], [W, 3.15, -.5], [-W, 3.15, -.5]], CONC); for (let i = 0; i < 8; i++) { const u = -W + i * 5.24; F.box(u, u + .5, 3, H, -.5, -.18, P(L.CONCRETE, 0xb4ab9a), 'bu'); if (i > 6) continue; F.wall(u + 3.1, u + 4.7, H - 1.3, H - .6, -.47, P(L.METAL, 0x26241f)); F.wall(u + .5, u + 5.24, 3.1, H, -.49, P(i % 3 === 1 ? L.PLASTER : L.STAIN, [0xc9c1b1, 0xb9b0a0, 0xd0c6b2, 0xbfb8ac, 0xc4b69e, 0xcac4b8, 0xb5ac9d][i]));
    if (!lod && [1, 2, 4, 6].includes(i)) F.plain(() => { const m = u + 1.4 + (i * 37 % 10) * .14, v = 3.9 + (i * 23 % 10) * .16, s = .45 + (i * 13 % 7) * .11, ring = (g, d, mt) => F.face(Array.from({ length: 11 }, (_, k) => { const t = k / 11 * 6.283, w = s * g * (.72 + .28 * Math.sin(k * 4.7 + i * 2.1)); return [m + Math.cos(t) * w * 1.5, v + Math.sin(t) * w, d]; }), mt); ring(1.12, -.48, P(L.PLASTER, 0xa59c8c)); ring(1, -.475, P(L.BRICK, 0x93877a)); }); } // plaster has come off, brick shows
  if (!lod) F.fine(() => { for (let i = 0; i < 50; i++) { const a = -W + .3 + i * .73, r = .22; for (let k = 0; k < 6; k++) { const p = k / 6 * 6.283, q = (k + 1) / 6 * 6.283; F.bar([a + k * .12, 3.42 + Math.sin(p) * r, -.25 + Math.cos(p) * r * .8], [a + (k + 1) * .12, 3.42 + Math.sin(q) * r, -.25 + Math.cos(q) * r * .8], .012, P(L.METAL, 0x8c8a86)); } } });
}
/** at night: bare bulbs that the workers and the watchman leave on. Each one lights the wall behind it, strongest near the bulb */
function siteLamps(F, E, W, h) {
  const Q = F.sub(W, 0, 0, -TURN), bulb = P(L.METAL, 0xffe2b0, night(1, 1)), on = [[F, -2.57, -15.5, 0], [F, -2.57, -10.3, 0], [F, -2.57, 7.8, 1], [F, -2.57, -5, 2], [F, -2.57, 13, 2], [E, -1.77, -4.5, 1], [E, -1.77, -14.5, 0], [E, -1.77, -9.5, 2], [Q, -1.77, 5, 0], [Q, -1.77, 15.5, 0], [Q, -1.77, 10.5, 1], [Q, -1.77, 18.5, 2]], SLAB = P(L.CONCRETE, 0xb39a78, night(.2, 1));
  F.plain(() => { for (const [G, d, u, f] of on) { const v = f ? f * h : .5, t = (f + 1) * h - .95; for (const [r, low, k] of [[2.3, 0, .14], [1.5, .7, .27], [.8, 1.5, .47]]) G.wall(u - r, u + r, v + low, t, d + k * .06, P(L.CONCRETE, 0xb39a78, night(k, 1))); G.box(u - 1.9, u + 1.9, t - .06, t - .02, d, d + 1.6, SLAB, 'b'); G.box(u - .1, u + .1, t - .5, t - .26, d + 1, d + 1.2, bulb, ''); } });
}
/** the great bare concrete building: four open floors, slanting fins, deep shadow */
function raw(F, lod) {
  const W = 21, D = 24, H = 16.4, h = 4.1, SHADE = P(L.CONCRETE, 0x55524e); F.box(-W + 1.8, W - 1.8, 0, H - .5, -D + 1.8, -2.6, SHADE, 'u'); const E = near(F, -W), S = [[F, -W, W, 0], [E, -D, 0, 0]];
  for (let f = 0; f <= 4; f++) F.box(-W, W, f ? f * h - .95 : 0, f ? f * h : .5, -D, 0, CONC, f ? 'b' : 'bu', 1); siteLamps(F, E, W, h); if (lod > 1) return;
  for (const [G, a, z] of S) { const n = Math.round((z - a) / 5.2), w = (z - a) / n; for (let f = 0; f < 4; f++) { const v = f ? f * h : .5, t = (f + 1) * h - .95; for (let i = 0; i <= n; i++) { const u = Math.min(z - .55, Math.max(a, a + i * w - .28)), s = f % 2 ? .7 : -.7, b = Math.max(a, Math.min(z - .55, u + (i && i < n ? s : 0))); if (lod) G.box(u, u + .55, v, t, -.9, -.05, CONC, 'btu'); else { G.face([[u, v, -.05], [u + .55, v, -.05], [b + .55, t, -.05], [b, t, -.05]], CONC); G.face([[u + .55, v, -.05], [u + .55, v, -1.6], [b + .55, t, -1.6], [b + .55, t, -.05]], CONC, .85); G.face([[u, v, -1.6], [u, v, -.05], [b, t, -.05], [b, t, -1.6]], CONC, .85); } } if (!lod && f) for (let i = 0; i < n; i++) if ((i * 3 + f) % 4 < 2) G.box(a + i * w + .3, a + (i + 1) * w - .3, v, v + .9, -1.5, -1.3, P(L.CONCRETE, 0xa39d91), 'u'); } }
  F.box(-W, W, H, H + .55, -.35, 0, CONC, 'u'); E.box(-D, 0, H, H + .55, -.35, 0, CONC, 'u'); F.box(-6, 2, H, H + 2.4, -14, -6, CONC, 'u'); if (!lod) F.paving(-W, W, 0, 3.5, P(L.CONCRETE, 0xaaa294), .04, 4);
}
/** after it: a block hut, a rusty orange container, then a white wall with a small gate */
function whiteWall(F, lod) {
  const W = 17.2; F.box(-3, W, 0, 2.5, -.4, -.1, P(L.STAIN, 0xeeeae0), 'u', 1, .75); if (lod > 1) return; F.box(-3, W, 2.5, 2.62, -.46, -.04, WHITE, ''); F.box(-W, -13, 0, 2.7, -4.4, -.4, P(L.BRICK, 0xb09a80), 'u'); F.box(-W - .1, -12.9, 2.7, 2.9, -4.5, -.2, CONC, ''); F.wall(-16, -14.4, 0, 2.1, -.37, P(L.SHEET, 0x6b3f2c));
  F.box(-11.6, -3.8, .3, 2.9, -3.2, -.7, P(L.SHEET, 0xc9603a), 'u'); F.box(-11.6, -3.8, 0, .3, -2.9, -1, DARK, 'ut'); if (lod) return; for (let u = -3; u < W - .3; u += 3.3) F.box(u, u + .34, 0, 2.7, -.5, -.02, WHITE, 'u'); F.box(7.3, 9.8, 0, 2.3, -.12, -.03, P(L.SHEET, 0xe6e6e0), 'bu');
}
/** the white building with fat green edges round every floor and rounded corners */
function green(F, lod) {
  const W = 7.2, D = 28, r = 2.2, o = (g, k = 5) => { const p = []; const c = (x, d, a0) => { for (let i = 0; i <= k; i++) { const a = a0 + i / k * Math.PI / 2; p.push([x + Math.cos(a) * (r + g), d + Math.sin(a) * (r + g)]); } }; c(-W + r, -D + r, Math.PI); c(W - r, -D + r, -Math.PI / 2); c(W - r, -r, 0); c(-W + r, -r, Math.PI / 2); return p.reverse(); }, k = lod ? 2 : 5, LIME = P(L.PLASTER, 0x7fb83c);
  F.prism(o(-.35, k), 0, 10.6, WHITE); for (const v of [3.2, 6.6, 10]) F.prism(o(0, k), v, v + .85, LIME, LIME); if (lod > 1) return; const E = near(F, -W), Q = F.sub(W, 0, 0, -TURN);
  for (let f = 0; f < 3; f++) { const v = 1.3 + f * 3.4; for (let i = 0; i < 6; i++) { pane(E, -25 + i * 3.8, v, 2.1, 1.5, -.33); if (!lod) pane(Q, 3 + i * 3.8, v, 2.1, 1.5, -.33); } for (const u of [-4.6, -1, 2.6]) pane(F, u, v, 2, 1.5, -.33); } F.box(-4, 4, 10.85, 14.2, -17, -9, WHITE, 'u'); F.box(-W, W, 0, 1.9, 2.2, 2.45, WHITE, 'u'); if (!lod) F.board('name', -1.9, 6.74, 2.4, .02, 60);
}

const T = (kind, u, d, size) => ({ kind, u, d, size }), lamp = (u, d = 1.5, power = .9, colour = 0xffe0b0) => ({ u, d, colour, power, radius: 8 });
export default [
  { id: 'healthWays', at: { x: -696.5, z: 526.1, heading: 135 }, size: [23.8, 22.6, 12.6], signs: { name: sg('Health Ways', '#f2f0ea', '#c3203a') }, ...forms(health, .45), solid: [{ box: [-11.6, 1.7, -22.5, 0], y0: 0, y1: 12.4 }, { box: [1.6, 2.1, -22.5, 0], y0: .1, y1: 12.4 }], room: [[-11.5, 1.6, 0, 6.5]], lights: [lamp(-1.5, 2, 1, 0xc8dcff)], trees: [T(0, -8.8, 3.3, .72), T(0, -1.6, 3.4, .72)] },
  { id: 'bankTeal', at: { x: -679.7, z: 515.8, heading: 134.7 }, size: [13, 28.2, 16.2], signs: { bank: sg('HBL', '#128a80', '#ffffff', '#ffffff', 'ایچ بی ایل') }, ...forms(teal, 4.2), solid: [{ box: [-6.4, 6.3, -28.2, -3.9], y0: 0, y1: 16.1 }, { box: [-6, -1.3, -2.5, 0], y0: 0, y1: 2.1 }], room: [[-6.4, 6.3, -4, 2]], lights: [lamp(0, -2.2, 1, 0xd8f4ff)], trees: [T(0, 4.2, -.4, .8)] }, // the film (t035 to t037): one tree before the bank, two more before Health Ways
  { id: 'galleryShops', at: { x: -646.4, z: 470.2, heading: 133.5 }, size: [40.2, 15.2, 8.4], signs: { a: sg('Fashion House', '#9c2a2c'), n: sg('Nikon', '#f2c91f', '#1b1a1c'), b: sg('FOCUS OPTICS', '#7a6a5c', '#efe3cf'), c: sg('Book Corner', '#226b4c'), e: sg('Boutique', '#8a2c50') }, ...forms(gallery, 1.2), solid: [{ box: [-20, 20, -15.2, 0], y0: 0, y1: 8.2 }], room: [[-20, 20, 0, 2.4], [20, 39, -18, 2.4]], lights: [-14, -5, 5, 14].map(u => lamp(u)), trees: [T(0, 23.4, -3, .95), T(0, 32.8, -6, 1.2)] }, // the film (t038, t039): a wide tree beside the low shops
  { id: 'whiteTower', at: { x: -614.3, z: 427.9, heading: 133.4 }, size: [24.9, 24.6, 24.8], signs: { bank: sg('Samba Bank', '#1c4f9c', '#ffffff', '#ffffff', 'سامبا بینک') }, ...forms(tower, .45), room: [[-12, 12, 0, 5]], lights: [lamp(-6, 2, 1, 0xd8e8ff), lamp(6, 2, 1, 0xd8e8ff)] },
  { id: 'greyRow', at: { x: -580.1, z: 402.4, heading: 133.3 }, size: [56.4, 12.3, 9.2], signs: { one: sg('Zone One', '#3b3d42'), teal: sg('Tyres & Batteries', '#1d8a8c') }, ...forms(greyRow, .8), room: [[-13, 28, 0, 7]], lights: [-22, -10, 2, 14].map(u => lamp(u)) },
  { id: 'fuelYellow', at: { x: -537.4, z: 362.9, heading: 132.8 }, size: [32.2, 13.2, 7.9], signs: { tyre: sg('Tyre Shop', '#1f7a76', '#ffffff'), fuel: sg('Petrol', '#f0b51c', '#a01c22', '#a01c22', 'پیٹرول'), roof: sg('Fuel & Service', '#1d78bd') }, ...forms(fuel), solid: [{ box: [-16, 3, -13, -1.2], y0: 0, y1: 4.7 }, { box: [3, 14.5, -13, -1.2], y0: 3.6, y1: 4.8 }, { box: [6.7, 7.8, -9.4, -4.8], y0: 0, y1: 1.8 }, { box: [-6.5, -1.5, -4.5, -4], y0: 4.6, y1: 7.9 }], room: [[-16, 16, -13, 4]], lights: [lamp(6, -6, 1.2, 0xe8f2ff), lamp(-2, 0, 1, 0xe8f2ff)] },
  { id: 'gridRack', at: { x: -606.4, z: 440.6, heading: 133.4 }, size: [17.2, 1.5, 9.4], signs: { camp: sg('Clean City Week', '#1f9a94', '#fff6d8', '#ffe14a', 'صفائی کا ہفتہ') }, ...forms(gridRack, .75), solid: [-8.1, -2.7, 2.7, 8.1].map(u => ({ box: [u - .4, u + .4, -1.2, -.35], y0: 0, y1: 9.3 })).concat([{ box: [-2.7, 5.4, -.6, -.3], y0: 1.4, y1: 3.4 }, { box: [-8.4, 8.4, -1.45, -.05], y0: 3.9, y1: 9.3 }]) },
  { id: 'dustHedge', at: { x: -592.5, z: 422.2, heading: 133.3 }, size: [18, 3.2, 2.7], signs: {}, ...forms((F, lod) => hedge(F, -7.6, 7.6, 0, lod), 1.3), trees: [T('ashok', -5, -1.6, 1.5)] }, // film t043: bushes and one dark pointed tree behind the parked cars
  { id: 'slatBlock', at: { x: -532.4, z: 326.6, heading: 132.9 }, size: [20.1, 18.1, 21.7], signs: {}, ...forms(slats) },
  garden('gardenBankA', { x: -499.1, z: 324.7, heading: 133 }, 49.8, 2.5, [T('shisham', -20.9, -3.1, 1.55), T('shisham', -7.8, -3.1, 1.55), T('shisham', 5.3, -3.1, 1.55), T('shisham', 18.4, -3.1, 1.55), T('eucalyptus', -14.3, -15.5, 1.05), T('eucalyptus', -1.2, -15.5, 1.1), T('eucalyptus', 11.9, -15.5, 1), ...[-27.2, -14.3, -1.2, 11.9].map(u => T('mulberry', u, -6.8, .77))], [[-37, -25, -17, 3.4], [-25, 25, -23, -7.2]]), // the film shows only tree tops behind this wall
  garden('gardenBankB', { x: -464.8, z: 287.7, heading: 132.7 }, 48.6, 2.9, [T('shisham', -17.5, -3.1, 1.55), T('neem', -4, -3.2, 1.5), T('ashok', 5.5, -4.6, 1.35), T('shisham', 16, -3.1, 1.55), T('eucalyptus', -10.8, -15.5, 1.05), T('ashok', 9, -15.5, 1.35), ...[-11.6, 10.6].map(u => T('mulberry', u, -6.8, .72))]),
  { id: 'roughWall', at: { x: -433.4, z: 252.3, heading: 132.8 }, size: [37.4, 5.1, 7.5], things: [{ t: 'van', u: -15.5, d: 1.3, turn: 2 }, { t: 'car', u: -10.2, d: 1.3, turn: -1 }, { t: 'car', u: -4.9, d: 1.3, turn: 182 }, { t: 'rickshaw', u: -0.4, d: 1.35, turn: -3 }, { t: 'car', u: 4.5, d: 1.3, turn: -2 }, { t: 'van', u: 9.8, d: 1.3, turn: 1 }, { t: 'car', u: 15.1, d: 1.3, turn: 2 }], signs: {}, ...forms(rough), room: [[-18.6, 18.6, 0, 3]] },
  { id: 'rawConcrete', at: { x: -398.3, z: 215.4, heading: 134.2 }, size: [42.1, 24.1, 18.9], signs: {}, ...forms(raw), room: [[-21, 21, 0, 3.5]], lights: [lamp(-13, 1.5, 1), lamp(8, 1.5, .7)] },
  { id: 'whiteWall', at: { x: -362.9, z: 180.4, heading: 134.2 }, size: [34.8, 5, 3], signs: {}, ...forms(whiteWall), room: [[-17.2, 17.2, -11, 3]], trees: [T('neem', 1.5, -5.4, 1.1), T('shisham', 11, -5.4, 1)] },
  { id: 'greenEdges', at: { x: -342.0, z: 152.5, heading: 134.4 }, size: [14.6, 30.7, 14.3], signs: { name: sg('MARKAZ', '#f2f4f0', '#1d6a58') }, ...forms(green, 2.5), solid: [{ box: [-7.2, 7.2, -30.6, -2.4], y0: 0, y1: 14.2 }, { box: [-7.2, 7.2, -.4, 0], y0: 0, y1: 1.9 }], room: [[-7.2, 7.2, -2.4, 2]] },
];

