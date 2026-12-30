// Murree Road at Committee Chowk, north 2940 to 3052, left, on the road above the underpass: the round tower with yellow awnings, the low house with a blue cloth
// before it, the tall hall of brick and grey plates at 3129 to 3150, a pole of steel bars with transformers and a big advert on such a pole. Look: KartaView photos 2000077497, 2000077577 and 1999556681 of June and July
// 2024. Heights are read from the photos, places are about 5 m exact. The texts on the advert and on the long board are ours. docs/SADDAR.md says what is estimated.
import { L, mat, night } from '../../city/placekit.js';
import { curve, mast, arc, windows } from '../road/parts.js';
import { fore } from './marrir.js';
import { skip } from './bagh.js'; import { fronds } from '../../city/isb.js';
const P = (l, c, g) => mat(l, c, g), sg = (en, bg, fg = '#ffffff', c2 = fg, ur = '', shape = 4) => ({ en, ur, bg, fg, c2, shape });
const forms = fn => ({ near: F => fn(F, 0), middle: F => fn(F, 1), far: F => fn(F, 2) }), at = (x, z, heading) => ({ x, z, heading });
const OLIVE = P(L.PLASTER, 0x8c8252), CREAM = P(L.PLASTER, 0xcdc3ac), SLAB = P(L.CONCRETE, 0xb9b4a6), YEL = P(L.PLASTER, 0xd8a62e), CLOTH = P(L.CLOTH, 0xf0b41e), DARK = P(L.OFFICE, 0x33383a, night(.35, 1)), GLASS = P(L.OFFICE, 0x98a3a6, night(.3, 1)), FRAME = P(L.METAL, 0xd2d2ca), STEEL = P(L.METAL, 0x6e6a63), GREY = P(L.CONCRETE, 0x9c968a), BRICK = P(L.BRICK, 0x9a7a62);

const U = -11.2, D = -7.6, R = 4.1, RAD = Math.PI / 180; // the middle and the radius of the tower
/** a curved yellow awning over a window of the tower, a = its direction in degrees */
function awning(F, a, v, lod) {
  const w = 1.05, G = F.sub(U + Math.cos(a * RAD) * R, 0, D + Math.sin(a * RAD) * R, a * RAD - Math.PI / 2); G.wall(-w * .82, w * .82, v - 1.75, v - .1, .04, DARK); if (lod > 1) return;
  const Q = [[0, .62], [.34, .5], [.56, .2], [.62, -.18]]; for (let i = 0; i < 3; i++) { const [p, q] = [Q[i], Q[i + 1]]; G.face([[-w, v + q[1], q[0]], [w, v + q[1], q[0]], [w, v + p[1], p[0]], [-w, v + p[1], p[0]]], CLOTH); }
  for (const s of [-1, 1]) { const c = [...Q.map(([d, y]) => [s * w, v + y, d]), [s * w, v - .18, 0]]; G.face(s > 0 ? c : c.slice().reverse(), CLOTH, .8); }
}
function tower(F, lod) {
  const n = lod > 1 ? 12 : 24; curve(F, U, D, R, 0, 360, 0, 3.3, n, BRICK, .85);
  if (lod > 1) curve(F, U, D, R, 0, 360, 3.3, 9.8, n, P(L.PLASTER, 0xaea582)); else for (let i = 0; i < 24; i++) curve(F, U, D, R, i * 15, i * 15 + 15, 3.3, 9.8, 1, i % 2 ? OLIVE : CREAM);
  const ring = (r, v, h, m) => { curve(F, U, D, r, 0, 360, v, v + h, n, m); if (lod < 2) for (const [y, under] of [[v + h, false], [v, true]]) { const c = arc(U, D, r, 0, 360, n).slice(0, n).map(([u, d]) => [u, y, d]); F.face(under ? c : c.slice().reverse(), m, under ? .6 : 1); } };
  ring(R + .16, 3.25, .22, YEL); ring(R + .16, 6.5, .2, YEL); ring(R + .3, 9.65, .25, YEL);
  for (const a of lod > 1 ? [62, 112] : [12, 62, 112, 162]) for (const v of [5.7, 8.9]) awning(F, a, v, lod);
  curve(F, U, D, R + .25, 0, 360, 9.9, 12.5, n, GLASS); ring(R + .42, 12.5, .65, SLAB); curve(F, U, D, R - .1, 0, 360, 13.15, 15.6, n, P(L.OFFICE, 0xb4bcbc, night(.25, 1))); ring(R + .34, 15.6, 1.05, SLAB);
  if (lod) return; F.fine(() => { for (let i = 0; i < 24; i++) { const a = i * 15 * RAD, c = Math.cos(a), s = Math.sin(a); for (const [r, y0, y1] of [[R + .28, 9.9, 12.5], [R - .06, 13.15, 15.6]]) F.bar([U + c * r, y0, D + s * r], [U + c * r, y1, D + s * r], .035, FRAME); } });
  for (const v of [10.75, 11.6]) for (let i = 0; i < 24; i++) { const p = i * 15 * RAD, q = p + 15 * RAD, r = R + .28; F.bar([U + Math.cos(p) * r, v, D + Math.sin(p) * r], [U + Math.cos(q) * r, v, D + Math.sin(q) * r], .025, FRAME); }
}
/** the low house at the corner: shops, a floor behind green glass, the long white board and the scaffold with the blue cloth */
function low(F, lod) {
  const W = 6.4; F.box(-W, W, 3.2, 7.4, -11.4, 0, GREY, 'b', 1, .9); F.box(-W, W, 0, 3.2, -11.4, -2.6, GREY, 'u', 1, .8); F.box(2.7, W + .12, 3, 8.3, -9.5, .62, P(L.CLOTH, 0x3f6f9e), 'b');
  F.box(-W, 2.4, 5.7, 7.3, .02, .22, P(L.PANEL, 0xe6e8e6, night(.3, 4)), ''); if (lod > 1) { F.wall(-W, W, .1, 3, -1.6, DARK); return; }
  F.box(-W, 2.4, 5.7, 6, .22, .25, P(L.PANEL, 0x2c62a8), 'b'); F.board('traders', -W + 1, 6.05, 5, .23, 70); windows(F, -W + .4, 2.4, 3.8, 5.4, .03, 3, P(L.OFFICE, 0x3f6a58, night(.4, 1)), { gap: .2, sill: SLAB });
  for (const [i, u] of [-W, -3.2, 0, 3.1, W - .3].entries()) F.box(u, u + .3, 0, 3.2, -2.6, 0, i % 2 ? CREAM : GREY, 'tu', 1, .85);
  for (const [a, b, k] of [[-6.1, -3.2, L.TYRES ?? L.TOOLS], [-2.9, 0, L.KITCHEN], [.3, 3.1, L.KITCHEN], [3.4, 6.1, L.TOOLS]]) F.wall(a, b, .1, 3.1, -2.4, P(k, 0xffffff, night(.22, 4)), .75);
  F.box(-6.2, -3.1, 2.5, 3.5, .02, .14, P(L.PANEL, 0xb7a68c), ''); F.board('fish', -2.7, 2.62, 3.4, .16, 65); F.box(-2.8, .8, 2.55, 3.6, .02, .14, P(L.PANEL, 0x2f93b8, night(.3, 4)), '');
  const red = P(L.CLOTH, 0xc4262c); F.face([[2.9, 2.3, 1.9], [6.4, 2.5, 1.9], [6.4, 3.05, .1], [2.9, 3.05, .1]], red); F.face([[2.9, 3.03, .1], [6.4, 3.03, .1], [6.4, 2.48, 1.9], [2.9, 2.28, 1.9]], red, .6);
  if (lod) return; F.fine(() => { for (let i = 0; i < 12; i++) { const a = -2.9 + i * .3; F.face([[a, 2.1, .7], [a + .3, 2.1, .7], [a + .3, 2.5, .05], [a, 2.5, .05]], P(L.CLOTH, i % 2 ? 0xe9d8d2 : 0xc06a62)); } for (const u of [2.8, 4.6, 6.4]) F.bar([u, 0, .66], [u, 8.5, .66], .04, STEEL); for (const v of [4.6, 6.4, 8.2]) F.bar([2.7, v, .68], [6.5, v, .68], .035, STEEL); });
}
const corner = (F, lod) => { low(F, lod); tower(F, lod); };
/** a pole of steel bars with a cross arm and two transformers like oil drums */
function pole(F, lod) {
  mast(F, 0, -.8, 0, 11.6, .9, STEEL, lod); F.box(-1.5, 1.5, 11.1, 11.25, -.87, -.73, STEEL, ''); F.box(-1.2, 1.2, 7.1, 7.22, -1.1, -.5, STEEL, ''); if (lod > 1) return;
  for (const u of [-.85, .85]) F.lathe(u, -.8, [[.3, 7.22], [.34, 7.4], [.34, 8.25], [.2, 8.4]], lod ? 6 : 10, P(L.METAL, 0x5b6462)); for (const u of [-1.4, 0, 1.4]) F.lathe(u, -.8, [[.05, 11.25], [.1, 11.35], [.05, 11.5]], 5, P(L.PANEL, 0x7a3f2c));
}
/** a slim white minaret with two rings and a small green dome, seen over the roofs right of the station Waris Khan (f054, f061) */
function minaret(F, lod) {
  const n = lod > 1 ? 4 : lod ? 6 : 8, W = P(L.PLASTER, 0xe6e4da), R_ = P(L.PLASTER, 0xc9c6b8), t = (v, w, a, b, m) => F.tube(0, -1.4, v, w, a, b, n, m); t(0, 9.4, .95, .8, W); t(9.4, 9.7, 1.35, 1.35, R_); t(9.7, 13.2, .72, .64, W); t(13.2, 13.45, 1.1, 1.1, R_); t(13.45, 15.6, .5, .5, W);
  if (lod < 2) for (const [v, r] of [[9.7, 1.28], [13.45, 1.04]]) F.tube(0, -1.4, v, v + .7, r, r, n, P(L.JALI, 0xd9d6ca), false); F.lathe(0, -1.4, [[.62, 15.6], [.72, 16], [.5, 16.7], [.08, 17.3], [.03, 18]], lod ? 5 : 8, P(L.PLASTER, 0x4f8a72));
}
/** a bed of dark rough stone with yuccas */
function planter(F, lod) {
  F.box(-2.5, 2.5, 0, 1, -1.1, 0, P(L.STONE, 0x4b4a47), ''); if (lod > 1) { F.box(-2.3, 2.3, 1, 1.9, -.9, -.2, P(L.LEAF, 0x5a6b3c), ''); return; } F.box(-2.4, 2.4, .96, 1.04, -1, -.1, P(L.PLASTER, 0x6b5a44), 'b');
  for (let i = 0; i < 6; i++) fronds(F, -1.9 + i * .76, 1.45 + (i % 3) * .12, -.62 + (i % 2) * .06, .46 + (i % 2) * .06, .62);
}
/** the big advert on one pole */
function advert(F, lod) {
  mast(F, 0, -.8, 0, 9.7, .9, STEEL, lod); F.box(-3.7, 3.7, 9.6, 13.4, -.5, -.3, P(L.PANEL, 0x2b4663, night(.35, 4)), ''); F.box(-3.7, 3.7, 9.45, 9.6, -1.1, -.3, STEEL, ''); if (lod > 1) return; F.board('ride', -3.4, 11.3, 6, -.28, 70);
  F.box(-3.4, .2, 10.3, 11, -.3, -.27, P(L.PANEL, 0x9ad04a, night(.35, 4)), 'b'); const C = P(L.PANEL, 0xf0f2f0, night(.35, 4)), K = P(L.PANEL, 0x20262c); F.box(.7, 3.3, 10.3, 11, -.3, -.27, C, 'b'); F.box(1.1, 2.8, 11, 11.35, -.3, -.27, C, 'b'); for (const u of [1.2, 2.8]) F.box(u - .22, u + .22, 10.05, 10.45, -.27, -.25, K, 'b');
}
/** the tall blind hall: red brick below with small framed windows, weathered pale plates above with rust-brown slits (frames f028 and f029) */
function hall(F, lod) {
  const W = 10.8, H = 14.2, B = P(L.BRICK, 0xa1857c), PLATE = P(L.STAIN, 0xb9b3a0), RUST = P(L.PLASTER, 0x6e4636), HOLE = P(L.PLASTER, 0x3a3029); F.box(-W, W, 0, 4.7, -12, 0, B, 'u', 1, .78); F.box(-W, W, 4.7, H, -12, -.25, PLATE, 'b', 1, .92); F.box(-W, W, H, H + .5, -12, .06, SLAB, ''); if (lod > 1) return;
  F.box(-W, W, 4.6, 4.85, -.25, .07, SLAB, ''); for (let i = 0; i < 7; i++) { const u = -W + 1.4 + i * 3; F.box(u - .3, u + .3, 5.6, H - .5, -.25, -.1, RUST, 'b'); if (!lod) F.wall(u - .12, u + .12, 5.9, H - .9, -.09, HOLE); if (i % 2 === 0) { F.wall(u + .5, u + 1.7, 2.1, 3.5, .02, HOLE); F.box(u + .4, u + 1.8, 3.5, 3.62, 0, .07, SLAB, ''); F.box(u + .4, u + 1.8, 1.98, 2.1, 0, .07, SLAB, ''); } }
  F.box(W - 3.6, W - 1.4, .1, 2.9, .01, .08, P(L.SHEET, 0x5b625f), 'b');
}
const ROUND = [0, 1, 2, 3, 4, 5, 6].map(i => { const r = R + .5, a = -r + i * 2 * r / 7, b = a + 2 * r / 7, m = i === 3 ? r : Math.sqrt(r * r - Math.min(a * a, b * b)); return { box: [U - m, U + m, D + a, D + b], y0: 0, y1: 17 }; }); // the tower in seven slices
export default [
  fore(1.95, { id: 'chowkRound', at: at(-17.2, -1614.7, 185.3), size: [32.6, 13.8, 17.2], signs: { traders: sg('COMMITTEE CHOWK TRADERS', '#e6e8e6', '#2a3f5e', '#2c62a8', 'تاجران کمیٹی چوک'), fish: sg('FRESH FISH', '#2f93b8', '#ffffff', '#ffffff', 'تازہ مچھلی') }, ...forms(corner),
    solid: [{ box: [-6.5, 6.6, -11.5, .1], y0: 0, y1: 8.4 }, ...ROUND, { box: [2.6, 6.6, 0, 1.92], y0: 2.2, y1: 8.6 }, { box: [-3.1, 1, 0, .75], y0: 2.05, y1: 2.7 }], room: [[-6.4, 6.6, 0, 1.9]], lights: [{ u: -1, v: 0, d: .8, colour: 0xfff0d8, power: .8, radius: 9 }] }),
  { id: 'brickHall', at: at(-0.6, -1713.6, 96.9), size: [21.8, 12.1, 14.8], signs: {}, ...forms(hall), solid: [{ box: [-10.9, 10.9, -12, 0], y0: 0, y1: 14.7 }] },
  ...[['hallSkipA', at(2.2, -1711.7, 96.9)], ['hallSkipB', at(2.7, -1714.7, 96.9)]].map(([id, a]) => ({ id, at: a, size: [2.5, 1.5, 1.6], signs: {}, ...forms(skip(0x4fc22e)), solid: [{ box: [-1.2, 1.2, -1.4, 0], y0: 0, y1: 1.5 }] })),
  { id: 'chowkPole', at: at(-14.5, -1592.4, 185.2), size: [3.2, 1.6, 11.8], signs: {}, ...forms(pole), solid: [{ box: [-.5, .5, -1.3, -.3], y0: 0, y1: 11.8 }, { box: [-1.5, 1.5, -1.2, -.4], y0: 7, y1: 11.8 }] },
  { id: 'palacePole', at: at(61.4, -2099.2, 96.4), size: [3.2, 1.6, 11.8], signs: {}, ...forms(pole), solid: [{ box: [-.5, .5, -1.3, -.3], y0: 0, y1: 11.8 }, { box: [-1.5, 1.5, -1.2, -.4], y0: 7, y1: 11.8 }] }, // north of the red Honda bays (f049)
  { id: 'kohatiPole', at: at(149.6, -2464.5, 116.2), size: [3.2, 1.6, 11.8], signs: {}, ...forms(pole), solid: [{ box: [-.5, .5, -1.3, -.3], y0: 0, y1: 11.8 }, { box: [-1.5, 1.5, -1.2, -.4], y0: 7, y1: 11.8 }] }, // north of Gujranwala Sweets (f064 to f066)
  { id: 'roninPole', at: at(86.6, -2293.3, 104.6), size: [3.2, 1.6, 11.8], signs: {}, ...forms(pole), solid: [{ box: [-.5, .5, -1.3, -.3], y0: 0, y1: 11.8 }, { box: [-1.5, 1.5, -1.2, -.4], y0: 7, y1: 11.8 }] }, // before the RONIN shop, with a drum and a web of wires (f054)
  { id: 'warisMinarA', at: at(145.5, -2322, 0), size: [2.8, 2.8, 18], signs: {}, ...forms(minaret), solid: [{ box: [-1.35, 1.35, -2.75, -.05], y0: 0, y1: 18 }] },
  { id: 'warisMinarB', at: at(164.5, -2376.5, 0), size: [2.8, 2.8, 18], signs: {}, ...forms(minaret), solid: [{ box: [-1.35, 1.35, -2.75, -.05], y0: 0, y1: 18 }] },
  { id: 'warisMinarC', at: at(191.4, -2435.3, 0), size: [2.8, 2.8, 18], signs: {}, ...forms(minaret), solid: [{ box: [-1.35, 1.35, -2.75, -.05], y0: 0, y1: 18 }] },
  { id: 'nazPole', at: at(232.9, -2617.2, 118.8), size: [3.2, 1.6, 11.8], signs: {}, ...forms(pole), solid: [{ box: [-.5, .5, -1.3, -.3], y0: 0, y1: 11.8 }, { box: [-1.5, 1.5, -1.2, -.4], y0: 7, y1: 11.8 }] }, // at Naz Cinema, in a web of wires (f083, f084)
  { id: 'stonePlanter', at: at(168.4, -2499.5, 117.8), size: [5.2, 1.2, 2.6], signs: {}, ...forms(planter), solid: [{ box: [-2.5, 2.5, -1.1, 0], y0: 0, y1: 2.35 }] }, // the dark stone bed before the cycle shop (f070, f071)
  { id: 'hallPole', at: at(8.09, -1730.79, 104.5), size: [3.2, 1.6, 11.8], signs: {}, trees: [{ kind: 'shisham', u: -6.23, d: -1.92, size: 1.02 }], ...forms(pole), solid: [{ box: [-.5, .5, -1.3, -.3], y0: 0, y1: 11.8 }, { box: [-1.5, 1.5, -1.2, -.4], y0: 7, y1: 11.8 }] }, // at the corner of the blue glass house (f032). The dark tree of f027 to f030 stands 6 m before it, at the corner of the hall
  { id: 'paanPole', at: at(28.1, -1847.4, 99.3), size: [3.2, 1.6, 11.8], signs: {}, ...forms(pole), solid: [{ box: [-.5, .5, -1.3, -.3], y0: 0, y1: 11.8 }, { box: [-1.5, 1.5, -1.2, -.4], y0: 7, y1: 11.8 }] }, // at the dark tall house (f039)
  { id: 'rideAdvert', at: at(-19.7, -1530.7, 182.2), size: [7.5, 1.4, 13.6], signs: { ride: sg('SAFE RIDES, FAIR FARES', '#2b4663', '#ffffff', '#9ad04a', 'محفوظ سواری، مناسب کرایہ') }, ...forms(advert), solid: [{ box: [-.5, .5, -1.3, -.3], y0: 0, y1: 9.6 }, { box: [-3.7, 3.7, -1.2, -.2], y0: 9.4, y1: 13.5 }] },
];
