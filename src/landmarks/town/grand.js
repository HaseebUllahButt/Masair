// Grand Avenue Event Complex on Saidpur Road: a wide cream block with walls of grey split stone, a dark carved balcony under four arched windows and dark carved turrets on the roof.
// The middle of the front is read from a photo of October 2026, the south side and the roof from a street photo of 2024, the board at the gate from a photo of June 2021. Outline from the view from above; it stands 4.5 m further west, like the road there.
// Guessed: the outer ends of the front, the north side, the back, heights to about 10 percent. The flower of the trade mark is left out.
import { L, mat, night, lit } from '../road/parts.js'; import { part } from './letters.js';
const CREAM = mat(L.PLASTER, 0xd2c8ae), PALE = mat(L.PLASTER, 0xddd4bc), LOW = mat(L.PLASTER, 0xc0b59a), STONE = mat(L.STONE, 0x77746e), DARK = mat(L.JALI, 0x7c7068), WOOD = mat(L.WOOD, 0x4a423c), ROOF = mat(L.WOOD, 0x3c3632), GLASS = mat(L.OFFICE, 0x6c7c84, 1), STEEL = mat(L.METAL, 0x54585a), BAR = mat(L.METAL, 0xe4e4e0), LAMP = mat(L.METAL, 0xffe9c0, night(1, 1)), BROWN = mat(L.WOOD, 0x7a4630), PAVE = mat(L.PAVE, 0xa8a094), LEAF = mat(L.LEAF, 0x5a7440), PANEL = mat(L.METAL, 0x3c3834, 110);
const W = 19.2, D = -5.6, LONG = 30.4, BACK = D - LONG, EAVE = 12.5, TOP = 14.7, S0 = 6.1, S1 = 15.4;
/** a turret: a cream or carved shaft under a wide dark roof */
function turret(F, u, d, w, v0, v1, lod, big = false) {
  const h = w / 2; F.box(u - h, u + h, v0, v1, d - w, d, big ? CREAM : WOOD, 'u'); F.box(u - h - .45, u + h + .45, v1, v1 + .16, d - w - .45, d + .45, ROOF, ''); if (lod > 1) return; F.box(u - h - .2, u + h + .2, v1 + .16, v1 + .3, d - w - .2, d + .2, ROOF, 'b');
  if (big) { F.box(u - h + .2, u + h - .2, v1 - 2.5, v1 - .35, d, d + .35, WOOD, ''); F.wall(u - h + .28, u + h - .28, v1 - 2.42, v1 - .43, d + .36, DARK); if (!lod) for (let i = 0; i < 5; i++) F.box(u - .78 + i * .36, u - .66 + i * .36, v1 - 1.9, v1 - .8, d + .36, d + .42, ROOF, 'b'); }
  else { F.wall(u - h + .08, u + h - .08, v0 + .15, v1 - .08, d + .02, DARK); if (!lod) F.wall(u - .22, u + .22, v0 + 1, v0 + 1.7, d + .03, ROOF); }
}
/** the name in three lines on its steel frame */
function name(F, u, v, k, lod) { if (lod > 1) { F.box(u - 1.9 * k, u + 2.2 * k, v + .5 * k, v + 1.1 * k, 0, .06, BAR, ''); return; } F.box(u - 3.7 * k, u + 3.7 * k, v, v + 2.05 * k, -.06, 0, PANEL, ''); const f = (a, b, c, e) => F.box(u + a * k, u + b * k, v + c * k, v + e * k, -.14, -.06, STEEL, ''); for (const q of [-3.7, -1.2, 1.2, 3.65]) f(q, q + .06, 0, 2.05); for (const q of [0, .45, 1.1, 2]) f(-3.7, 3.7, q, q + .05);
  part(F, 'grand', u - 3.5 * k, v + 1.15 * k, 3.4 * k, -.09, 110, [.21, .1, .62, .76], 1.1); part(F, 'avenue', u - 1.6 * k, v + .47 * k, 5.1 * k, -.085, 110, [.11, .16, .78, .64], 1.87); part(F, 'event', u - .1 * k, v + .05 * k, 3.5 * k, -.08, 110, [.03, .1, .94, .8], 1.95); }
function arched(F, u, a, v0, spring, top, d, lod, rows = 1) { F.arch(u - a - .28, u + a + .28, v0 - .15, top + .3, d, d + .16, { a0: u - a, a1: u + a, spring, top, seg: lod ? 5 : 8 }, PALE, LOW); F.wall(u - a, u + a, v0, top, d + .02, GLASS); if (lod) return; F.fine(() => { F.box(u - .04, u + .04, v0, top - .05, d + .02, d + .07, BAR, 'btu'); for (let i = 1; i <= rows; i++) { const v = v0 + (spring - v0) * i / rows; F.box(u - a, u + a, v - .03, v + .04, d + .02, d + .07, BAR, ''); } F.box(u - .12, u + .12, top + .3, top + .52, d, d + .22, PALE, 'b'); }); }
function front(F, lod) {
  F.wall(-W, W, 0, EAVE, 0, CREAM, .86, 1); F.box(-W, W, EAVE, EAVE + .3, 0, .35, PALE, ''); F.box(-W, W, EAVE + .3, EAVE + .75, 0, .6, CREAM, 'b'); F.wall(-W, W, EAVE + .75, TOP, -.4, CREAM);
  // the middle: four arched windows in grey stone over the dark carved balcony
  F.box(-4.1, 4.1, 9, 12.3, 0, .1, STONE, 'b'); for (let i = 0; i < 4; i++) { const u = -2.85 + i * 1.9; if (lod > 1) F.wall(u - .5, u + .5, 9.4, 11.7, .12, GLASS); else arched(F, u, .5, 9.35, 11, 11.65, .1, lod); }
  F.box(-5.05, 5.05, 5.9, 8.9, 0, 1.2, WOOD, ''); F.wall(-4.95, 4.95, 6, 8.8, 1.21, DARK); if (lod < 2) { F.box(-5.1, 5.1, 8.9, 9, 0, 1.28, ROOF, ''); F.box(-3.6, 3.6, 5.45, 5.9, 0, .75, ROOF, ''); for (const e of [-1, 1]) { const E = F.sub(e * 5.05, 0, .6, -e * Math.PI / 2); E.wall(-.55, .55, 6, 8.8, .01, DARK); } if (!lod) F.fine(() => { for (const u of [-3.1, -1.05, 1.05, 3.1]) { F.box(u - .62, u + .62, 6.65, 8.35, 1.21, 1.27, WOOD, ''); F.wall(u - .4, u + .4, 6.95, 8.1, 1.28, mat(L.JALI, 0x2a2624)); } for (const u of [-2.5, -.85, .85, 2.5]) F.box(u - .09, u + .09, 5, 5.45, 0, .6, ROOF, ''); }); }
  // the panel of split stone with two rows of small niches
  F.box(-3.1, 3.1, 0, 4.9, 0, .12, STONE, 'b'); if (lod < 2) for (const v of [2.5, 3.75]) for (let i = 0; i < 5; i++) F.box(-2.35 + i * 1.12, -2.05 + i * 1.12, v, v + .28, .12, .15, LAMP, 'b');
  for (const e of [-1, 1]) { const x = (a, b) => e > 0 ? [a, b] : [-b, -a], q = (a, b, ...r) => F.box(...x(a, b), ...r), t = (a, b, ...r) => F.wall(...x(a, b), ...r);
    q(S0, S1, 0, 9.1, 0, .7, STONE, 'b'); t(S0 + 2.6, S1 - 1.4, 9.6, 11.2, .02, mat(L.OFFICE, 0x8c989c, lit(e, 3, .7))); t(S0 + 2.6, S0 + 7, .2, 3.6, .72, mat(L.OFFICE, 0xc88a3a, night(.7, 1))); q(S0 + 2.4, S0 + 7.2, 4.9, 6.9, .7, 1, WOOD, ''); t(S0 + 2.5, S0 + 7.1, 5, 6.8, 1.01, DARK); if (lod > 1) continue;
    q(S0 + 1.6, S1 - .6, 11.5, 11.65, 0, .85, PALE, ''); q(S0, S1, 9.1, 9.25, 0, .8, PALE, ''); q(S0 + 2.4, S0 + 7.2, 3.6, 3.85, .7, 1.7, ROOF, ''); if (!lod) F.fine(() => { for (let i = 0; i <= 5; i++) q(S0 + 2.6 + i * 1.06, S0 + 2.66 + i * 1.06, 9.6, 11.2, .02, .08, BAR, 'btu'); q(S0 + 2.6, S1 - 1.4, 10.1, 10.15, .02, .08, BAR, ''); for (const g of [S0 + 4.1, S0 + 5.5]) q(g, g + .07, .2, 3.6, .72, .8, ROOF, 'btu'); q(S0 + .6, S0 + .9, 7.6, 7.75, .7, .95, STEEL, ''); });
    t(S1 + .9, W - .9, 9.6, 11.2, .02, GLASS); t(S1 + .9, W - .9, 5.4, 7.6, .02, GLASS); }
}
function roof(F, lod) {
  F.box(-W, W, TOP - .5, TOP - .44, BACK, D - .4, mat(L.CONCRETE, 0xb8b4aa), 'fblru'); turret(F, 0, D - .9, 4.6, TOP - .5, 17.9, lod, true); name(F.sub(0, 13.35, D + .45), 0, 0, 1.05, lod); for (const e of [-1, 1]) turret(F, e * 7, D + .55, 1.7, 13.25, 15.6, lod);
  turret(F, -W + 2.5, D - 1, 4, TOP - .5, 17.4, lod, true); const C = F.sub(-W - .02, 13.9, D - 3.6, Math.PI / 2); name(C, 0, 0, .8, lod);
  if (lod) return; F.fine(() => { for (const [u, d] of [[8, -14], [11, -17], [-6, -24]]) F.box(u, u + 1.6, TOP, TOP + 1.5, d - 1.2, d, STEEL, 'u'); const p = [2.6, 17.9, D - 3]; for (const e of [-.35, .35]) F.box(p[0] + e - .04, p[0] + e + .04, 17.9, 21.5, p[2] - .04, p[2] + .04, STEEL, 'u'); for (let v = 18.4; v < 21.4; v += .6) F.box(p[0] - .35, p[0] + .35, v, v + .05, p[2] - .03, p[2] + .03, STEEL, ''); });
}
/** the south side with its tall arched window near the street; the north side is a guess in the same manner */
function side(F, lod, far) {
  const h = LONG / 2; F.wall(-h, h, 0, EAVE, 0, CREAM, .86, 1); F.box(-h, h, EAVE, EAVE + .3, 0, .3, PALE, ''); F.wall(-h, h, EAVE + .3, TOP, 0, CREAM); const s = far ? -1 : 1;
  if (lod > 1) F.wall(s * (h - 4.6) - 1, s * (h - 4.6) + 1, 5, 11.2, .02, GLASS); else arched(F, s * (h - 4.6), 1, 5, 10, 11.2, 0, lod, 4);
  for (let i = 0; i < 4; i++) { const u = s * (h - 10.2 - i * 5); for (const v of [5, 8.9]) { F.wall(u - .62, u + .62, v, v + 2, .06, GLASS); if (lod > 1) continue; F.box(u - .75, u + .75, v - .12, v, 0, .2, PALE, ''); F.box(u - .75, u + .75, v + 2, v + 2.12, 0, .2, PALE, ''); F.wall(u + 1.6, u + 2.3, v + .9, v + 1.6, .05, GLASS); if (!lod) F.fine(() => { F.box(u - .03, u + .03, v, v + 2, .06, .1, BAR, 'btu'); F.box(u - 1.5, u - .72 - .1, v - .7, v - .1, 0, .32, BAR, ''); }); } if (lod < 2) { F.box(u - 1.05, u - .9, 4.4, EAVE, 0, .16, PALE, 'b'); F.box(u + .9, u + 1.05, 4.4, EAVE, 0, .16, PALE, 'b'); } }
}
/** the brown board on two posts over a short wall with niches, and the hut of the guard. It is read from both directions of the road */
function gate(F, lod) {
  const G = F.sub(W - 1.2, 0, -2.75, Math.PI / 2); for (const Q of [G, G.sub(0, 0, 0, Math.PI)]) { Q.box(-2.5, 2.5, 0, 2.5, 0, .12, CREAM, 'b'); Q.box(-2.6, 2.6, 2.5, 2.68, 0, .2, PALE, ''); Q.box(-2.6, 2.6, 3.7, 5.5, 0, .1, BROWN, ''); if (lod > 1) { Q.box(-1.8, 1.8, 4.2, 5.1, .1, .12, BAR, ''); continue; }
    part(Q, 'grand2', -2.3, 4.62, 2.3, 0, 90, [.21, .1, .62, .76], 1.1); part(Q, 'avenue2', -1.1, 4.16, 3.3, .005, 90, [.11, .16, .78, .64], 1.87); part(Q, 'event2', 0, 3.78, 2.2, .01, 90, [.03, .1, .94, .8], 1.8); for (const u of [-2.4, 2.4]) Q.box(u - .06, u + .06, 0, 5.6, 0, .16, BAR, 'b'); if (!lod) Q.fine(() => { for (let i = 0; i < 3; i++) for (const v of [.7, 1.5]) Q.box(-1.9 + i * .7, -1.5 + i * .7, v, v + .4, .12, .15, LOW, ''); Q.box(.6, 1.9, .3, 2.3, .12, .2, STONE, 'b'); Q.wall(.95, 1.55, .5, 1.95, .21, PALE); }); }
  if (lod > 1) return; const u = W - 4, d = -1.9; F.box(u - .8, u + .8, 0, 2.3, d - .8, d + .8, PALE, ''); F.box(u - 1, u + 1, 2.3, 2.5, d - 1, d + 1, mat(L.METAL, 0x7a90a4), ''); F.box(u - .7, u + .7, 2.5, 2.75, d - .7, d + .7, mat(L.METAL, 0x7a90a4), 'b'); F.wall(u - .5, u + .5, 1, 2, d + .81, GLASS);
}
function build(F, lod) {
  front(F.sub(0, 0, D), lod); const m = D - LONG / 2; side(F.sub(-W, 0, m, Math.PI / 2), lod, false); side(F.sub(W, 0, m, -Math.PI / 2), lod, true); const R = F.sub(0, 0, BACK, Math.PI); R.wall(-W, W, 0, TOP, 0, CREAM, .86, 1); if (lod < 2) for (let i = 0; i < 7; i++) for (const v of [5, 8.9]) R.wall(-15.6 + i * 5, -14.4 + i * 5, v, v + 1.8, .02, GLASS);
  roof(F, lod); gate(F, lod); if (lod > 1) return; F.paving(-W, W, D, -.05, PAVE, .05); for (const u of [-5.2, -4, 4.1, 5.4]) { F.box(u - .35, u + .35, 0, .4, D + .25, D + .85, STONE, 'b'); F.tube(u, D + .55, .4, 1.7, .05, .04, 5, WOOD); F.dome?.(u, D + .55, 1.7, .5, .5, LEAF); F.box(u - .4, u + .4, 1.6, 2.2, D + .2, D + .9, LEAF, ''); }
}
export default {
  id: 'grandAvenue', at: { x: -302.74, z: -3183.84, heading: 95.8 }, size: [39.2, 36.2, 21.6],
  signs: { grand: { en: 'Grand', ur: '', bg: '#3c3834', fg: '#f4f2ea', c2: '#f4f2ea', shape: 4 }, avenue: { en: 'AVENUE', ur: '', bg: '#3c3834', fg: '#f4f2ea', c2: '#f4f2ea', shape: 4 }, event: { en: 'event complex', ur: '', bg: '#3c3834', fg: '#f4f2ea', c2: '#f4f2ea', shape: 4, res: .375 }, grand2: { en: 'Grand', ur: '', bg: '#7a4630', fg: '#f4f2ea', c2: '#f4f2ea', shape: 4 }, avenue2: { en: 'AVENUE', ur: '', bg: '#7a4630', fg: '#f4f2ea', c2: '#f4f2ea', shape: 4 }, event2: { en: 'event complex', ur: '', bg: '#7a4630', fg: '#f4f2ea', c2: '#f4f2ea', shape: 4, res: .375 } },
  near(F) { build(F, 0); }, middle(F) { build(F, 1); }, far(F) { build(F, 2); },
  solid: [{ box: [-15.6, 15.6, -4.4, -3.85], y0: 3.5, y1: 12.8 }, { box: [-19.55, 19.55, -36.2, -4.3], y1: 18.3 }, { box: [17.7, 18.3, -5.4, -.1], y1: 5.8 }, { box: [14.1, 16.3, -3, -.8], y1: 2.9 }, { box: [2.1, 3.1, -9, -8], y0: 18, y1: 21.6 }], room: [[-19.25, 13.5, -4.3, 0], [13.5, 19.25, -4.3, 0]],
  lights: [{ u: 0, v: 5, d: -3, colour: 0xffe2b4, power: 1.4, radius: 14 }],
};
