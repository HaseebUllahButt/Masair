// Malikabad Shopping Mall, north 6070, left. Outline from OpenStreetMap, shape from pictures of about 2015 and January 2021.
import { L, mat, night, ribbon, shelf, arc, lit, windows, round, shops, WHITE, WARM, BULBS } from './parts.js';
const TEAL = 0x4fb3b0, SILVER = mat(L.PANEL, 0xdfe2e2), RIM = mat(L.METAL, 0xeceae2), STEEL = mat(L.METAL, 0xb9bfc0), GREY = mat(L.CONCRETE, 0xb4b7b4), DARK = mat(L.METAL, 0x20282a), CYAN = mat(L.METAL, 0x2383a8, 40), RED = mat(L.METAL, 0xb3222b, 45);
const FR = -4, TOP = 19.2, LOW = 6.3; // front line of the glass, height of its two edges
/** the curved front on the right half, from the drum outwards; the left half is its mirror */
const half = n => [...arc(9.2, FR - 3, 3, 150, 80, n), ...Array.from({ length: n * 2 }, (_, i) => { const t = (i + 1) / (n * 2); return [9.8 + t * 10.6, FR - .05 - 2.1 * Math.sin(t * Math.PI) * (1 - .25 * t)]; })];
const flip = P => P.map(([u, d]) => [-u, d]).reverse();
const tower = n => arc(24.8, FR - 3.6, 4.2, 178, 2, n);
function glass(F, P, floors, seed) { const h = (TOP - LOW) / floors; for (let k = 0; k < floors; k++) ribbon(F, P, LOW + k * h, LOW + (k + 1) * h, i => mat(L.OFFICE, k > floors - 2 ? 0x5fb4c4 : TEAL, lit(i + seed, k, .5)), 1, k ? 1 : .85); }
/** thin frames between the panes */
const frames = (F, P, floors) => F.fine(() => F.plain(() => { const h = (TOP - LOW) / floors / 2; for (let k = 1; k < floors * 2; k++) ribbon(F, P.map(([u, d]) => [u, d + .03]), LOW + k * h - .035, LOW + k * h + .035, STEEL); for (const [u, d] of P) F.box(u - .04, u + .04, LOW, TOP, d, d + .05, STEEL, 'btu'); }));
function front(F, lod) {
  const n = lod ? 2 : 5, R = half(n), T = tower(lod ? 5 : 10), D = arc(0, FR - 4.6, 6.2, 168, 12, lod ? 7 : 14), floors = lod ? 2 : 4;
  for (const [i, P] of [R, flip(R)].entries()) { glass(F, P, floors, i * 31); if (!lod) frames(F, P, floors); else { for (const [u, d] of P) F.box(u - .09, u + .09, LOW, TOP, d - .05, d + .06, STEEL, 'btu'); for (let q = 1; q < 6; q++) ribbon(F, P.map(([u, d]) => [u, d + .04]), LOW + q * 2.15 - .07, LOW + q * 2.15 + .07, STEEL); } ribbon(F, P.map(([u, d]) => [u, d + .22]), TOP, TOP + 1.7, RIM); ribbon(F, P.map(([u, d]) => [u, d + .16]), LOW - 1.15, LOW, CYAN); shelf(F, P.map(([u, d]) => [u, d + .22]), FR - 7, TOP + 1.7, GREY); shelf(F, P, FR - 7, LOW - 1.15, mat(L.PANEL, 0xc9c5ba, night(.3, 4)), true); }
  for (const [i, P] of [T, flip(T)].entries()) { const h = (TOP + .6 - LOW) / 7; for (let k = 0; k < 7; k++) { ribbon(F, P, LOW + k * h, LOW + (k + 1) * h - .38, j => mat(L.OFFICE, 0x3f9d9c, lit(j + i * 13, k + 50, .4))); if (!lod) ribbon(F, P.map(([u, d]) => [u + (u - Math.sign(u) * 24.8) * .025, d + .08]), LOW + (k + 1) * h - .4, LOW + (k + 1) * h, RIM); else ribbon(F, P, LOW + (k + 1) * h - .38, LOW + (k + 1) * h, RIM); }
    ribbon(F, P.map(([u, d]) => [u, d + .2]), TOP + .6, TOP + 2.1, RIM); shelf(F, P, FR - 7, TOP + 2.1, GREY); ribbon(F, P.map(([u, d]) => [u, d + .1]), LOW - 1.15, LOW, i ? RED : CYAN); shelf(F, P, FR - 7, LOW - 1.15, mat(L.PANEL, 0xc9c5ba, night(.3, 4)), true); }
  // the silver drum over the way in
  ribbon(F, D, 9.4, TOP + 2.6, SILVER); shelf(F, D, FR - 7, TOP + 2.6, GREY); ribbon(F, D.map(([u, d]) => [u * 1.02, d + .12]), TOP + 2.35, TOP + 2.7, RIM);
  F.box(-5.6, 5.6, 5.2, 9.4, FR - 4, FR - 1.6, mat(L.SHEET, 0xb8ab90), 'b'); F.box(-1.5, 1.5, 6.2, 9, FR - 1.62, FR - 1.55, DARK, 'b');
  F.board('mall', -3.3, TOP - 1.9, 6.6, FR + 1.62, 90); F.board('gate', -2.6, 4.75, 5.2, FR - 1.5, 90);
}
/** the yellow arched roof on steel pillars */
function canopy(F, lod) {
  const n = lod ? 6 : 12, w = 7.6, y = u => 10.1 + 2.5 * (1 - (u / w) ** 2), d1 = u => -.05 - 1.6 * (u / w) ** 2, U = Array.from({ length: n + 1 }, (_, i) => -w + 2 * w * i / n), Y = mat(L.SHEET, 0xd99a2b, night(.35, 1));
  for (let i = 0; i < n; i++) { const a = U[i], b = U[i + 1], q = [[a, y(a), d1(a)], [b, y(b), d1(b)], [b, y(b) + .5, FR - 1.5], [a, y(a) + .5, FR - 1.5]]; F.face(q, Y); F.face(q.map(([u, v, d]) => [u, v - .03, d]).reverse(), mat(L.SHEET, 0xe2a63a, night(.7, 1)), .9); if (!lod) { F.bar([a, y(a) - .04, d1(a)], [b, y(b) - .04, d1(b)], .09, DARK); if (i % 2 === 0) F.bar([a, y(a) - .06, d1(a)], [a, y(a) + .44, FR - 1.5], .06, DARK); F.fine(() => F.bar([a, y(a) + .19, -2.6], [b, y(b) + .19, -2.6], .035, DARK)); } }
  for (const s of [-1, 1]) round(F, s * 4.3, -2.3, [[.34, .9], [.34, y(4.3) + .1]], lod ? 8 : 16, STEEL);
}
/** open arcade below: raised floor, steps, round pillars, lit shops */
function arcade(F, lod) {
  const X = 29.3, back = FR - 7; F.box(-33, X, 0, .9, back, FR + .1, mat(L.STONE, 0xb8b2a6), 'bu', 1, .7);
  if (!lod) for (let i = 0; i < 5; i++) F.box(-5.5, 5.5, 0, .9 - i * .18, FR + .1 + i * .32, FR + .42 + i * .32, mat(L.STONE, i % 2 ? 0xa9a398 : 0xb8b2a6), 'bu');
  const w = (X + 33) / 14, goods = [L.CLOTHES, L.SHOES, L.ROLLS, L.PHONES, L.CLOTHES, L.GOLD], cols = [0xb3202a, 0x18453a, 0x232a5c, 0xd9a21f], O = { lod, seed: 4 }; shops(F, -33, -33 + 7 * w, .9, 4.1, 5.15, back + .02, back + 1.8, goods, cols, O); shops(F, -33 + 8 * w, X, .9, 4.1, 5.15, back + .02, back + 1.8, goods, cols, O); F.wall(-33 + 7 * w, -33 + 8 * w, .9, 5.1, back + .01, mat(L.CLOTHES, 0xffe2b8, 120));
  for (const u of [-25, -19, -13, 13, 19, 25]) F.tube(u, FR - .9 - (Math.abs(u) === 19 || Math.abs(u) === 13 ? 1.6 : 0), .9, LOW - 1.1, .38, .38, lod ? 6 : 12, STEEL, false);
  if (!lod) { F.plain(() => { for (let i = 0; i < 46; i++) { const u = -30 + i * 1.28; if (u < X) F.box(u - .07, u + .07, 4.98, 5.1, FR - 3.1 - i % 3, FR - 2.95 - i % 3, mat(L.METAL, 0xfff2cf, 110), 't'); } }); F.fine(() => { for (const s of [-1, 1]) { const a = s < 0 ? -32.5 : 5.8, b = s < 0 ? -5.8 : 29; F.box(a, b, 1.75, 1.82, FR - .02, FR + .05, STEEL, 'lr'); F.box(a, b, 1.35, 1.39, FR, FR + .03, STEEL, 'lr'); for (let u = a; u < b; u += 1.9) F.box(u, u + .05, .9, 1.8, FR, FR + .04, STEEL, 'btu'); } }); }
}
/** square lift tower on the corner of the side street */
function lift(F, lod) {
  const a = 29.3, b = 33.3, d0 = FR - 4.6, d1 = FR + .3, H = 24.6; for (const G of [F.sub((a + b) / 2, 0, d1), F.sub(b, 0, (d0 + d1) / 2, -Math.PI / 2), F.sub(a, 0, (d0 + d1) / 2, Math.PI / 2)]) { const w = 1.98; for (let k = 0; k < 6; k++) { const v = .4 + k * 3.75; G.wall(-w, w, v, v + 3.75, 0, mat(L.OFFICE, 0x7f9a97, lit(k, 7, .8))); if (!lod) G.box(-w, w, v + 3.45, v + 3.75, 0, .1, STEEL, 'b'); } if (!lod) for (const u of [-w, -.66, .66, w]) G.box(u - .09, u + .09, 0, 22.9, 0, .13, STEEL, 'b'); }
  F.box(a - .05, b + .05, 22.9, 23.2, d0, d1 + .15, RIM, ''); const A = [...arc((a + b) / 2, d0 + 2.6, 2.3, 172, 8, lod ? 4 : 8)]; ribbon(F, A, 23.2, H, RIM); shelf(F, A, d0, H, GREY); F.box(a, b, 23.2, H - .02, d0, d0 + 3, RIM, 'fb');
}
function body(F, lod) {
  const d0 = -61.5, d1 = FR - 7, H = TOP + 1.1; F.box(-33.2, 33.2, 0, H, d0, d1, mat(L.PLASTER, 0xc4c6c1), 'u', 1, .75); if (lod > 1) return; F.box(-33.2, 33.2, H, H + .9, d1 - .3, d1, GREY, 'bu');
  for (const [G, w] of [[F.sub(33.2, 0, (d0 + d1) / 2, -Math.PI / 2), 24], [F.sub(-33.2, 0, (d0 + d1) / 2, Math.PI / 2), 24]]) for (let k = 0; k < 5; k++) { if (lod) { G.wall(-w, w, 2.4 + k * 3.6, 4.4 + k * 3.6, .03, mat(L.OFFICE, 0x6d8f90)); continue; } windows(G, -w, w, 2.4 + k * 3.6, 4.4 + k * 3.6, .03, 12, mat(L.WINDOW, 0xffffff), { sill: GREY }); G.box(-w, w, 1.7 + k * 3.6, 1.95 + k * 3.6, 0, .14, GREY, 'blr'); }
  if (!lod) { for (let i = 0; i < 6; i++) { const u = -24 + i * 9; F.box(u, u + 3.4, H, H + 1.7, -30 - i % 2 * 9, -26 - i % 2 * 9, mat(L.SHEET, 0xb6bab8), 'u'); } F.box(6, 14, H, H + 3, -52, -44, mat(L.PLASTER, 0xc9c6bb), 'u'); }
}
export default {
  id: 'malikabad', at: { x: 1008.9, z: -4453.2, heading: 109 }, size: [67, 62, 24.7],
  signs: { mall: { en: 'Malikabad', ur: 'ملک آباد', bg: '#e9ecea', fg: '#12857c', c2: '#5b6668', shape: 4 }, gate: { en: 'The Malikabad', ur: 'شاپنگ مال', bg: '#0f6f63', fg: '#f3f5ee', c2: '#ffd95a', shape: 4 }, iuse: { en: 'IUSE', ur: '', bg: '#ece9df', fg: '#20418f', c2: '#20418f', shape: 4 }, name: { en: 'Malikabad Shopping Mall', ur: '', bg: '#b3222b', fg: '#ffffff', c2: '#ffffff', shape: 4 }, bims: { en: 'BIMS', ur: '', bg: '#1fa3b0', fg: '#ffffff', c2: '#ffffff', shape: 4 } },
  near(F) { body(F, 0); front(F, 0); arcade(F, 0); canopy(F, 0); lift(F, 0); F.board('iuse', 22.1, TOP + .7, 5.4, FR + .9, 60); F.board('bims', 11.5, TOP + .35, 5, FR - .5, 60); F.board('name', -27.2, LOW - 1.2, 4.8, FR + .7, 60); },
  middle(F) { body(F, 1); front(F, 1); arcade(F, 1); canopy(F, 1); lift(F, 1); },
  far(F) { body(F, 2); const P = [[-29, FR], [-9.8, FR], [-6, FR - 2], [-4.4, FR], [4.4, FR], [6, FR - 2], [9.8, FR], [29, FR]]; ribbon(F, P, LOW, TOP, i => i === 3 ? SILVER : mat(L.OFFICE, TEAL, night(.3, 1))); ribbon(F, P, TOP, TOP + 1.3, RIM); ribbon(F, P, .5, LOW, mat(L.FARSHOP, 0xffffff, 40)); shelf(F, P, FR - 7, TOP + 1.3, GREY); F.box(29.3, 33.3, 0, 24.6, FR - 4.6, FR + .3, STEEL, 'u'); F.box(-6, 6, 10.4, 12.4, FR, 0, mat(L.SHEET, 0xd99a2b), 'bu'); },
  room: [[-33, 33, 0, 7]],
  lights: [-26, -13, 0, 13, 26].map(u => ({ u, v: 0, d: u ? -1 : 2, colour: u ? 0xfff0d8 : 0xffd28a, power: u ? .9 : 1.3, radius: 11 })),
  replaces: ['mall'], owns: ['g4tm-ar-nm'],
};
