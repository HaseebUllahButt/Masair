// The pink and white market house on 4th Road, Chandni Chowk, seen from Murree Road through the mouth of the road to Commercial Market (north 5090, left, about 50 m back).
// Sizes are measured in street pictures of August 2026, taken from the crossing. The far end, the back and the shop names are a guess.
import { L, mat, night, sideOf, sideWall } from './parts.js';
const WHITE = mat(L.PLASTER, 0xe2ded6), PINK = mat(L.PLASTER, 0xcf2f62), DARK = mat(L.OFFICE, 0x4a4238, night(.4, 1)), PLUM = mat(L.METAL, 0x8f2a5a, 45), GREY = mat(L.CONCRETE, 0xa29d92), LACE = mat(L.GRILLE, 0x6e4a40, night(.25, 1)), STEEL = mat(L.METAL, 0x8a8880), W = 9, D = -.4;
function front(G, a, b, n, lod) { // two rows of windows with cut corners in pink frames
  for (const v of [4.5, 8]) { G.box(a, b, v - .25, v, 0, .14, PINK, 'b'); const w = (b - a) / n; for (let i = 0; i <= n; i++) G.box(a + w * i - .13, a + w * i + .13, v, v + 3.25, 0, .12, PINK, 'b'); for (let i = 0; i < n; i++) { const m = a + w * (i + .5), h = w * .29; if (lod) { G.wall(m - h, m + h, v + .7, v + 2.6, .02, DARK); continue; } G.face([[m - h, v + .7, .03], [m + h, v + .7, .03], [m + h, v + 2, .03], [m + h * .7, v + 2, .03], [m + h * .7, v + 2.35, .03], [m + h * .35, v + 2.35, .03], [m + h * .35, v + 2.65, .03], [m - h * .35, v + 2.65, .03], [m - h * .35, v + 2.35, .03], [m - h * .7, v + 2.35, .03], [m - h * .7, v + 2, .03], [m - h, v + 2, .03]], DARK); G.box(m - h - .1, m + h + .1, v + .58, v + .7, 0, .14, WHITE, 'b'); } } G.box(a, b, 11.25, 11.6, 0, .16, PINK, 'b');
}
function build(F, lod) {
  const C = [[-W, D], [6.6, D], [W, D - 2.4], [W, -10], [-W, -10]]; F.prism(C, 3.6, 12, WHITE); F.prism(C, 0, 3.6, GREY, { top: null }); const [K, k] = sideOf(F, [6.6, D], [W, D - 2.4]), [E, e] = sideOf(F, [W, D - 2.4], [W, -10]); K.box(-k, k, 4.1, 11.9, 0, .2, PINK, 'b'); K.wall(-k + .45, k - .45, 5, 11, .22, LACE);
  if (lod > 1) { for (const v of [4.4, 7.9, 11.3]) F.box(-W, 6.6, v - .2, v + .1, D, D + .1, PINK, 'b'); F.box(-W, 6.6, 2.8, 3.7, D, D + .3, PLUM, 'b'); return; }
  const G = F.sub(0, 0, D, 0); front(G, -W, 6.6, 6, lod); front(E, -e, e, 3, lod); G.box(-6, 1.4, 11.62, 12.5, 0, .14, PLUM, 'b'); G.board('plaza', -4, 11.66, 3.3, .06, 45);
  const c = [0x2f7d4a, 0x7a2430, 0xc9a22a, 0x2a4a7c, 0x2f7d4a], w = 15.6 / 5; for (let i = 0; i < 5; i++) { const a = -W + i * w; G.box(a, a + w - .06, 2.75, 3.95, 0, .3, mat(L.METAL, c[i], 60), 'b'); G.wall(a + .15, a + w - .2, .1, 2.65, .02, mat([L.KITCHEN, L.SHUTTER, L.KITCHEN, L.SWEETS, L.SHUTTER][i], 0xffffff, i % 4 === 1 ? 0 : night(.22, 4)), .8); } G.board('pulao', -W + .05, 2.92, 3, .22, 60); G.board('chai', -W + 2 * w + .05, 2.92, 3, .22, 60); G.board('fast', -W + 4 * w + .05, 2.92, 3, .22, 60); K.box(-k, k, 2.75, 3.95, .02, .3, mat(L.METAL, 0xd2b22c, 60), 'b'); K.wall(-k + .2, k - .2, .1, 2.65, .03, mat(L.KITCHEN, 0xffffff, night(.22, 1)), .8); E.box(-e, e, 2.75, 3.95, .02, .2, mat(L.METAL, 0xd2b22c, 50), 'b');
  if (!lod) F.fine(() => { for (let i = 0; i <= 6; i++) { const u = -4 + i * 2; F.bar([u, 12, -1.5], [u, 14, -1.5], .04, STEEL); F.bar([u, 14, -1.5], [u, 14, -8], .03, STEEL); } F.bar([-4, 14, -1.5], [8, 14, -1.5], .04, STEEL); F.bar([-4, 14, -8], [8, 14, -8], .04, STEEL); });
  const [S, s] = sideOf(F, [-W, -10], [-W, D]); sideWall(S, s, 12, 3, 0xbab4a8, lod, { seed: 8 });
}
export default {
  id: 'pinkHouse', at: { x: 644, z: -3521, heading: 203.6 }, size: [19.2, 10.2, 14.2],
  signs: { plaza: { en: 'MARKET PLAZA', ur: 'مارکیٹ پلازہ', bg: '#8f2a5a', fg: '#ffffff', c2: '#ffffff', shape: 4 }, pulao: { en: 'MURGH PULAO', ur: 'مرغ پلاؤ', bg: '#2f7d4a', fg: '#ffffff', c2: '#ffd23f', shape: 4 }, chai: { en: 'QUETTA TEA', ur: 'کوئٹہ چائے', bg: '#c9a22a', fg: '#5a1a1a', c2: '#5a1a1a', shape: 4 }, fast: { en: 'FAST FOOD', ur: '', bg: '#2f7d4a', fg: '#ffffff', c2: '#ffd23f', shape: 4 } },
  near(F) { build(F, 0); }, middle(F) { build(F, 1); }, far(F) { build(F, 2); },
  lights: [{ u: -2, v: 0, d: .4, colour: 0xfff0d8, power: .8, radius: 10 }],
};
