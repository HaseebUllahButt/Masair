// Qasr-e-Sultan, the wedding palace at the crossing of Saidpur Road and Asghar Mall Road: four floors in sand colour, three window bays on each side of a tall arch, nine bays on the long sides.
// Counted and read from photos of March 2026 (corner, front door, night). Place and size from the view from above. In the game it stands 4.5 m further west and north, like the roads there.
// Guessed: the back, the rooms, the heights to about 10 percent.
import { L, mat, night, lit, sideOf } from '../road/parts.js'; import { letters } from './letters.js';
const SAND = mat(L.PLASTER, 0xd8c7a6), PALE = mat(L.PLASTER, 0xe6d9bd), DEEP = mat(L.PLASTER, 0xc2b08e), DARK = mat(L.OFFICE, 0x23282c, 1), IRON = mat(L.METAL, 0x1b1c1d, 25), MARBLE = mat(L.TILE, 0x4c5158), STEP = mat(L.STONE, 0x3c4044), GOLD = mat(L.OFFICE, 0xd9a24a, night(.75, 1)), LAMP = mat(L.METAL, 0xffe9c0, night(1, 1)), WHITE = mat(L.METAL, 0xf8f8ff, night(1, 4)), CONC = mat(L.CONCRETE, 0x9a958a), RED = mat(L.PLASTER, 0x8a4434), FRAME = mat(L.METAL, 0x4a4d50);
const YARD = [[[-23.1, -28.2], [-15.4, -1.6], 8], [[-15.4, -1.6], [-12.9, -.35], 1], [[-12.4, -28.2], [-23.1, -28.2], 3]]; // the west end stops 1 m before the clothes shops of Asghar Mall Road, which are seen in photos; u, d of each part, from left to right as seen from outside
const W = 12, LONG = 30.6, FACE = -2.4, BACK = FACE - LONG, TOP = 16;
/** the glass of one window. The night photo shows warm light in most windows of the second floor, in about half of the first and in few of the top; here and there a white one */
const SHARE = [.5, .78, .15], glass = (F, u, v, floor) => { const q = F.at(u, v, 0), g = lit(q[0] * .7 + floor, q[2] * .7, SHARE[floor]); return g ? mat(L.WINDOW, 0x3a3d3e, night(.62, (g & 7) === 4 && lit(q[2], floor, .5) ? 4 : 1)) : DARK; };
/** one bay of windows in a wall: u its middle, w its width */
function bay(F, u, w, lod, small = false) {
  const h = small ? .42 : .55; if (lod > 1) { for (const [a, b, l] of [[5.1, 7.5, 0], [8.7, 11.5, 1], [12.4, 14.5, 2]]) F.wall(u - .55, u + .55, a, b, .02, glass(F, u, 5, l)); return; }
  for (const [a, b, l] of [[5.1, 7.5, 0], [8.5, 11.5, 1], [12.35, 14.4, 2]]) { if (small && l === 1) continue; F.box(u - h - .16, u + h + .16, a - .1, b + .16, 0, .07, PALE, 'b'); F.wall(u - h, u + h, a, b, .08, glass(F, u, 5, l)); if (l !== 1) F.box(u - h - .25, u + h + .25, b + .28, b + .42, 0, .2, PALE, 'b'); if (!lod) F.fine(() => { F.wall(u - .025, u + .025, a, b, .09, IRON); F.wall(u - h, u + h, a + (b - a) * .68, a + (b - a) * .68 + .05, .09, IRON); if (l === 1) F.wall(u - h, u + h, a, a + .55, .1, mat(L.JALI, 0x3a3634)); }); }
  // the stone balcony of the first floor with an iron panel, a lamp beside the upper window
  F.box(u - w / 2 + .12, u + w / 2 - .12, 4.35, 4.6, 0, .65, PALE, 'b'); F.box(u - w / 2 + .12, u + w / 2 - .12, 4.6, 5.35, .52, .65, SAND, 'u'); F.wall(u - h - .1, u + h + .1, 4.68, 5.25, .66, IRON); if (!lod) F.fine(() => F.box(u + w / 2 - .3, u + w / 2 - .14, 13.2, 13.55, .08, .24, LAMP, 'b'));
}
/** a run of bays with their pilasters, the iron balcony of the top floor and the strips that go round the house. n bays from a to b */
function run(F, a, b, n, lod, mid = -1) {
  const w = (b - a) / n; for (let i = 0; i < n; i++) bay(F, a + w * (i + .5), w, lod, i === mid); if (lod > 1) return;
  for (let i = 0; i <= n; i++) { const u = Math.min(b - .2, Math.max(a + .2, a + w * i)); F.box(u - .2, u + .2, 8.1, 11.6, 0, .16, PALE, 'b'); }
  F.box(a + .1, b - .1, 11.75, 11.95, 0, .75, PALE, 'b'); if (!lod) F.fine(() => F.plain(() => { F.box(a + .15, b - .15, 12.78, 12.84, .66, .71, IRON, 'b'); for (let u = a + .15; u < b - .1; u += .22) F.box(u, u + .03, 11.95, 12.8, .67, .7, IRON, 'btu'); })); else F.wall(a + .15, b - .15, 11.95, 12.82, .7, mat(L.JALI, 0x34302e));
}
/** the strips under the roof and over the ground floor */
function bands(F, a, b, lod) { F.box(a, b, 15.1, 15.35, 0, .3, PALE, 'b'); F.box(a, b, 15.7, 16, 0, .45, PALE, 'b'); if (lod > 1) return; F.box(a, b, 7.95, 8.1, 0, .22, PALE, 'b'); F.box(a, b, 0, .9, 0, .12, DEEP, 'b', 1, .75); if (!lod) F.fine(() => { for (let v = 1.5; v < 4.2; v += .6) F.box(a, b, v, v + .04, 0, .02, DEEP, 'btu'); }); }
function front(F, lod) {
  F.wall(-W, W, 0, TOP, 0, SAND, .85, 1); bands(F, -W, W, lod); run(F, -W + .3, -3.5, 3, lod); run(F, 3.5, W - .3, 3, lod);
  // the middle: a raised part with the tall arch over the door of dark marble
  F.box(-3.3, 3.3, 0, 17.2, 0, .5, SAND, 'b'); F.box(-3.5, 3.5, 17.2, 17.5, -.4, .75, PALE, ''); const P = F.sub(0, 0, .5);
  if (lod > 1) { P.wall(-1.7, 1.7, 5, 14.4, .02, DARK); P.wall(-2.6, 2.6, 0, 4.3, .4, MARBLE); return; }
  P.arch(-2.5, 2.5, 4.9, 15.4, 0, .3, { a0: -1.7, a1: 1.7, spring: 12.9, top: 14.5, seg: lod ? 5 : 9 }, PALE, DEEP); P.wall(-1.7, 1.7, 4.9, 14.5, .02, DARK); for (const u of [-2.85, 2.85]) { P.box(u - .32, u + .32, 4.9, 15.4, 0, .24, PALE, 'b'); if (!lod) P.fine(() => { for (const q of [-.14, 0, .14]) P.box(u + q - .03, u + q + .03, 5.6, 14.6, .24, .27, DEEP, 'b'); }); }
  for (const v of [7.7, 10.7]) { P.wall(-1.7, 1.7, v, v + 1.15, .05, mat(L.JALI, 0x2e2a28)); P.box(-1.7, 1.7, v - .1, v, .02, .1, IRON, 'b'); } if (!lod) P.wall(-1.6, 1.6, 8.9, 10.5, .035, mat(L.OFFICE, 0x8a6a3a, night(.5, 1)));
  P.box(-2.9, 2.9, .75, 4.35, 0, .55, MARBLE, 'bu'); P.wall(-1.75, 1.75, .8, 3.7, .56, GOLD); P.box(-3, 3, 4.35, 4.55, 0, 1.1, PALE, 'b'); for (const u of [-1.75, -.62, .62, 1.75]) P.box(u - .05, u + .05, .8, 3.75, .55, .64, IRON, 'bu'); P.box(-1.8, 1.8, 3.7, 3.8, .55, .64, IRON, 'b'); if (!lod) for (const u of [-1.72, .66]) P.wall(u, u + 1.05, .85, 3.65, .6, mat(L.JALI, 0x26211c));
  for (let i = 0; i < 5; i++) P.box(-2.9, 2.9, i * .15, i * .15 + .15, .5, 1.85 - i * .3, STEP, 'bu', 1, .9); for (const e of [-1, 1]) { P.box(e * 2.9 - .3, e * 2.9 + .3, 0, 4.35, .5, 1.05, MARBLE, 'bu'); P.box(e * 2.7 - .16, e * 2.7 + .16, 4.6, 4.9, .95, 1.1, WHITE, 'b'); }
  letters(P, 'name', -1.9, 4.6, 3.8, .85, 90); letters(P, 'urdu', -.95, 5.55, 1.9, .5, 90);
}
/** a long side with nine bays, the middle one narrow. shift: the doors of the ground floor */
function side(F, half, lod, seed) {
  F.wall(-half, half, 0, TOP, 0, SAND, .85, 1); bands(F, -half, half, lod); run(F, -half + .4, half - .4, 9, lod, 4); if (lod > 1) return;
  const w = (half * 2 - .8) / 9; for (let i = 0; i < 9; i++) { const u = -half + .4 + w * (i + .5), door = (i + seed) % 4 === 1; F.box(u - .62, u + .62, door ? 0 : 2, 3.5, 0, .07, PALE, 'b'); F.wall(u - .45, u + .45, door ? .1 : 2.15, 3.35, .08, door ? mat(L.WOOD, 0x4c2f20) : DARK); }
}
function build(F, lod) {
  const B = F.sub(0, 0, FACE); front(B, lod); const half = LONG / 2, S = F.sub(-W, 0, FACE - half, Math.PI / 2), N = F.sub(W, 0, FACE - half, -Math.PI / 2); side(S, half, lod, 0); side(N, half, lod, 2);
  const R = F.sub(0, 0, BACK, Math.PI); R.wall(-W, W, 0, TOP, 0, SAND, .85, 1); bands(R, -W, W, 2); if (lod < 2) for (let i = 0; i < 6; i++) for (const v of [2, 5.3, 8.9, 12.6]) R.wall(-10.4 + i * 4, -9.4 + i * 4, v, v + 1.7, .03, DARK);
  F.box(-W, W, TOP - .5, TOP - .45, BACK, FACE, mat(L.CONCRETE, 0xc9c6bd), 'fblru'); F.box(-W + .3, W - .3, TOP, TOP + .5, BACK + .3, FACE - .3, mat(L.CONCRETE, 0xd8d6ce), 'u'); F.box(3, 8, TOP + .5, 18.4, FACE - 9, FACE - 4, SAND, 'u');
  // the red name with its crown on a steel frame at the corner, seen from up the road
  const G = F.sub(W - 1.9, 16.5, FACE - 1.9, -Math.PI / 4); if (lod < 2) { for (const u of [-2.6, 0, 2.6]) G.box(u - .05, u + .05, 0, 3.4, -.1, 0, FRAME, 'u'); for (const v of [.5, 1.9, 3.3]) G.box(-2.7, 2.7, v, v + .06, -.1, 0, FRAME, ''); G.box(-2.4, 2.4, .5, 2.9, 0, .08, mat(L.METAL, 0x32181a), ''); letters(G, 'roof', -2.35, .52, 4.7, -.03, 110); const C = mat(L.METAL, 0xf2cc2a, night(1, 0)); G.box(-.75, .75, 2.95, 3.2, 0, .1, C, ''); for (let i = 0; i < 5; i++) G.box(-.72 + i * .33, -.6 + i * .33, 3.2, 3.55 + (i === 2 ? .15 : 0), .02, .08, C, 'u'); } else G.box(-2.4, 2.4, .5, 2.9, 0, .1, mat(L.METAL, 0xa82a2c, night(.8, 0)), '');
  // the car park beside Asghar Mall Road and its wall: grey piers, red panels, a rail (corner photo of March 2026). Its line is that of the view from above; the road lies 3 to 4 m nearer to the house than in reality, so the yard is that much narrower
  for (const [p, q, n] of YARD) { const [Y, h] = sideOf(F, p, q); if (lod > 1) { Y.box(-h, h, 0, 1.9, -.2, 0, CONC, 'u'); continue; }
    Y.box(-h, h, 0, .75, -.18, 0, CONC, 'u', 1, .75); const w = 2 * h / n; for (let i = 0; i <= n; i++) { const u = -h + w * i; Y.box(Math.max(-h, u - .3), Math.min(h, u + .3), 0, 2.5, -.3, .1, CONC, 'u', 1, .8); if (i < n) { Y.box(u + .3, u + w - .3, .75, 1.55, -.14, -.04, RED, 'u'); if (!lod) Y.fine(() => { Y.box(u + .3, u + w - .3, 2.2, 2.26, -.1, -.05, IRON, ''); for (let k = .55; k < w - .4; k += .3) Y.box(u + k, u + k + .03, 1.55, 2.2, -.09, -.06, IRON, 'btu'); }); } } }
  if (lod < 2) for (let i = 0; i < 6; i++) { const d = -28.1 + i * 4.38; F.paving(-15.2 - (5 - i) * 1.27, -W, d, d + 4.38, mat(L.PAVE, 0x9a958c), .05, 5); }
  if (lod < 2) F.paving(-W, W, FACE, -.05, mat(L.PAVE, 0xb08a78), .05);
}
export default {
  id: 'qasrSultan', at: { x: -309.6, z: -3120.5, heading: 90 }, size: [49.2, 33.6, 20.5],
  signs: { name: { en: 'QASAR E SULTAN', ur: '', bg: '#4a4038', fg: '#ff3a2a', c2: '#ff3a2a', shape: 4, res: .375 }, urdu: { en: '', ur: 'قصر سلطان', bg: '#23282c', fg: '#ff3a2a', c2: '#ff3a2a', shape: 4, res: .375 }, roof: { en: '', ur: 'قصر سلطان', bg: '#32181a', fg: '#ff3040', c2: '#ff3040', shape: 2 } },
  near(F) { build(F, 0); }, middle(F) { build(F, 1); }, far(F) { build(F, 2); },
  solid: [{ box: [-12.75, 12.75, -2.3, -1.55], y0: 4.3, y1: 13.6 }, { box: [-12.7, 12.7, -33.6, -2], y1: 18.5 }, { box: [-3.6, 3.6, -2.3, 0], y1: 17.6 }, { box: [7.5, 12.8, -7, -1.6], y0: 16, y1: 20.4 }, { box: [-23.70, -22.06, -28.7, -25.82], y1: 2.6 }, { box: [-22.81, -21.18, -26.02, -22.78], y1: 2.6 }, { box: [-21.93, -20.30, -22.98, -19.74], y1: 2.6 }, { box: [-21.05, -19.41, -19.94, -16.70], y1: 2.6 }, { box: [-20.16, -18.53, -16.90, -13.66], y1: 2.6 },
    { box: [-19.28, -17.65, -13.86, -10.62], y1: 2.6 }, { box: [-18.40, -16.77, -10.82, -7.58], y1: 2.6 }, { box: [-17.52, -15.88, -7.78, -4.54], y1: 2.6 }, { box: [-16.63, -15.00, -4.74, -1.50], y1: 2.6 }, { box: [-15.7, -12.6, -2, -.1], y1: 2.6 }, { box: [-23.6, -12.3, -28.7, -27.6], y1: 2.6 }], room: [[-12.5, 12.5, -2.3, 0], [-23.6, -12, -28.6, -.4]],
  lights: [{ u: 0, v: 0, d: -.6, colour: 0xffe2b4, power: 1.5, radius: 14 }],
};
