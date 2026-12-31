// PUMA petrol station on the south side of Asghar Mall Road, about 1,232 to 1,256 m from Murree Road.
// SEEN in street photos of 19 July 2024 (KartaView 2014036313, 2014036329, 2014036345, 2014036361): a flat roof with a green and red rim, white posts, a shop with a green and red band and a glass front, a dark price board across the road direction with a red top, the word PUMA and four rows, and a small CNG sign on a stand.
// Worked out from the size and the direction in three photos, good to about 3 m along the road: the west end of the roof, the price board, the CNG stand. Board 2.2 m wide, about 8 m high.
// ESTIMATED: the east end of the roof (a tree hides it), the pumps, the depth of the shop. No mark of the maker: only the word.
import { L, mat, night, sideOf } from '../road/parts.js';
const WHITE = mat(L.PANEL, 0xeceae4), GREEN = mat(L.PANEL, 0x1f4a3c, night(.45, 1)), RED = mat(L.PANEL, 0xb8323a, night(.45, 1)), SLATE = mat(L.METAL, 0x272d36), ROW = mat(L.METAL, 0x39424e, night(.3, 4)), STEEL = mat(L.METAL, 0xb9bcbb), GREY = mat(L.CONCRETE, 0xa8a298), DARK = mat(L.METAL, 0x202427), LAMP = mat(L.METAL, 0xf2f6ff, night(1, 4)), PAVE = mat(L.PAVE, 0x9b978d), BASE = mat(L.PLASTER, 0xa5343a), KERB = mat(L.CONCRETE, 0xc9a93a), STEP = mat(L.CONCRETE, 0x9a948a);
const A = -11.8, B = 3.4, D0 = -10.4, D1 = -2.4, V0 = 4.8, V1 = 5.8, SPLIT = .4; // the roof; west of SPLIT its rim is red
const S0 = 1.2, S1 = 11.6, SF = -11.6, SB = -16.7; // the shop
const PU = 5, PD0 = -2.5, PD1 = -.3, PH = 8; // the price board
const POSTS = [-9.6, 1.2].flatMap(u => [-8.8, -4].map(d => [u, d])), PUMPS = [-7, -2].flatMap(u => [-8.2, -4.6].map(d => [u, d]));
function roof(F, lod) {
  F.box(A, B, V0 + .06, V1, D0, D1, WHITE, lod > 1 ? 'u' : 'fblru'); F.face([[A, V0, D0], [B, V0, D0], [B, V0, D1], [A, V0, D1]], WHITE, .75);
  for (const [a, b, m] of [[A, SPLIT, GREEN], [SPLIT, B, RED]]) F.box(a, b, V0, V1 + .06, D1 - .06, D1, m, 'b');
  const E = sideOf(F, [A, D0], [A, D1]), W = sideOf(F, [B, D1], [B, D0]), h = (D1 - D0) / 2; E[0].box(-h, h, V0, V1 + .06, -.06, 0, GREEN, 'b'); W[0].box(-h, h, V0, V1 + .06, -.06, 0, RED, 'b'); F.box(A, B, V0, V1 + .06, D0, D0 + .06, GREEN, 'f');
  if (lod < 2) F.plain(() => { F.wall(A, B, V0 + .02, V0 + .1, D1 + .01, WHITE); for (let i = 0; i < 6; i++) for (const d of [-8, -4.8]) { const u = A + 1.4 + i * 2.5; F.face([[u - .4, V0 - .02, d - .2], [u + .4, V0 - .02, d - .2], [u + .4, V0 - .02, d + .2], [u - .4, V0 - .02, d + .2]], LAMP); } });
  for (const [u, d] of POSTS) { F.box(u - .24, u + .24, 0, V0, d - .24, d + .24, WHITE, 'tu', .9, .7); if (lod < 2) { F.box(u - .3, u + .3, 2.5, 3.5, d - .3, d + .3, RED, ''); F.box(u - .3, u + .3, 2, 2.5, d - .3, d + .3, GREEN, ''); } } }
function shop(F, lod) {
  F.box(S0, S1, 0, 3.6, SB, SF, WHITE, lod > 1 ? 'u' : 'fu', .95, .75); if (lod > 1) { F.wall(S0, S1, 2.9, 3.6, SF + .02, GREEN); F.wall(S0 + .3, S1 - .3, .2, 2.8, SF + .02, SLATE); return; }
  F.wall(S0, S1, 2.8, 3.6, SF, WHITE); F.wall(S0, S0 + .35, 0, 2.8, SF, WHITE); F.wall(S1 - .35, S1, 0, 2.8, SF, WHITE); F.wall(S0 + .35, S1 - .35, 0, 2.8, SF - .3, mat(L.GROCERY, 0xffffff, 70), .7, 1);
  F.box(S0 - .1, S1 + .1, 2.85, 3.7, SF, SF + .25, GREEN, 'b'); for (const [a, b] of [[S0 + 5.6, S0 + 7], [S1 - 1.3, S1 + .12]]) F.box(a, b, 2.83, 3.72, SF, SF + .27, RED, 'b'); F.box(S0 - .2, S1 + .2, 3.7, 3.84, SB - .1, SF + .3, GREY, '');
  F.box(S0 + 7.4, S0 + 7.8, 0, 2.85, SF + .3, SF + .7, WHITE, 'u'); if (!lod) F.fine(() => { for (let i = 0; i <= 6; i++) { const u = S0 + .35 + (S1 - S0 - .76) * i / 6; F.box(u, u + .06, 0, 2.8, SF - .1, SF, STEEL, 'btu'); } F.box(S0 + .35, S1 - .35, 2.1, 2.16, SF - .1, SF, STEEL, 'btu'); }); }
function pump(F, u, d, lod) { F.box(u - 1.4, u + 1.4, 0, .18, d - .45, d + .45, KERB, 'u'); for (const x of lod ? [0] : [-.7, .7]) { F.box(u + x - .36, u + x + .36, .18, 1.3, d - .24, d + .24, WHITE, 'u', 1, .85); F.box(u + x - .37, u + x + .37, 1.3, 1.85, d - .25, d + .25, GREEN, 'u');
  if (!lod) F.fine(() => { for (const s of [1, -1]) { F.box(u + x - .24, u + x + .24, .96, 1.22, s > 0 ? d + .24 : d - .255, s > 0 ? d + .255 : d - .24, DARK, ''); F.bar([u + x + .3, 1.2, d + s * .27], [u + x + .34, .5, d + s * .34], .02, DARK); } }); } }
function price(F, lod) { // it stands across the road: one face to the east, one to the west
  F.box(PU - .17, PU + .17, 1.1, PH, PD0, PD1, SLATE, 'u'); F.box(PU - .24, PU + .24, 0, 1.1, PD0 - .1, PD1 + .05, BASE, 'u'); if (lod > 1) { F.box(PU - .19, PU + .19, 6.5, PH, PD0 - .02, PD1 + .02, RED, ''); return; }
  for (const G of [sideOf(F, [PU - .17, PD0], [PU - .17, PD1])[0], sideOf(F, [PU + .17, PD1], [PU + .17, PD0])[0]]) { const h = (PD1 - PD0) / 2; G.box(-h - .02, h + .02, 6.6, PH + .03, -.1, .03, RED, 'b'); G.box(-h, h, 5.65, 6.6, 0, .02, GREEN, 'b'); G.board('name', -h + .1, 5.65, 2 * h - .2, .0, 70);
    for (let i = 0; i < 4; i++) G.box(-h + .1, h - .1, 3 + i * .64, 3.52 + i * .64, 0, .03, ROW, 'b'); if (!lod) G.fine(() => { for (let i = 0; i < 4; i++) G.box(-h + .5, h - .5, 3.22 + i * .64, 3.3 + i * .64, .03, .035, STEEL, 'b'); for (let i = 0; i < 5; i++) G.box(-h + .1, h - .1, 2.35 + i * .1, 2.4 + i * .1, 0, .03, STEEL, 'b'); }); } }
function stand(F, lod) { const [G] = sideOf(F, [2.6, -1.35], [2.6, -.25]); for (const s of [-1, 1]) G.box(s * .5 - .025, s * .5 + .025, 0, 1.45, -.03, .03, STEEL, 'u'); G.box(-.5, .5, .42, 1.42, -.01, .02, WHITE, ''); if (lod < 2) G.board('cng', -.48, .72, .96, -.09, 0); }
function build(F, lod) { if (lod < 2) F.paving(-12, 12, -17, 0, PAVE, .04, lod ? 6 : 3); roof(F, lod); shop(F, lod); price(F, lod); if (lod > 1) return; stand(F, lod); for (const [u, d] of PUMPS) pump(F, u, d, lod); F.box(PU - .6, PU + .9, 0, .16, PD0 - .4, PD1 + .2, STEP, 'u'); F.board('name', -4.3, 4.72, 4.4, D1 - .08, 80); }
export default {
  id: 'pumaAsghar', at: { x: -791.4, z: -2955.9, heading: 345.9 }, size: [24, 17, 8.1],
  signs: { name: { en: 'PUMA', ur: '', bg: '#1f4a3c', fg: '#ffffff', c2: '#ffffff', shape: 4, res: .375 }, cng: { en: 'CNG', ur: '', bg: '#f4f4f0', fg: '#c22a2e', c2: '#c22a2e', shape: 2, res: .375 } },
  near(F) { build(F, 0); }, middle(F) { build(F, 1); }, far(F) { build(F, 2); },
  solid: [{ box: [A - .05, B + .05, D0 - .05, D1 + .05], y0: 4.7, y1: 6 }, { box: [S0 - .3, S1 + .3, SB - .2, SF + .8], y1: 3.95 }, ...POSTS.map(([u, d]) => ({ box: [u - .32, u + .32, d - .32, d + .32], y1: 4.7 })), ...PUMPS.map(([u, d]) => ({ box: [u - 1.45, u + 1.45, d - .5, d + .5], y1: 1.9 })), { box: [PU - .65, PU + .95, PD0 - .45, -.05], y1: 8.1 }, { box: [2.45, 2.75, -1.45, -.15], y1: 1.5 }],
  room: [[-12, 12, -17, 0]],
  lights: [{ u: -8, v: 0, d: -6, colour: 0xeaf2ff, power: 1.1, radius: 9 }, { u: -1, v: 0, d: -6, colour: 0xeaf2ff, power: 1.1, radius: 9 }, { u: 6.4, v: 0, d: -10.4, colour: 0xffe2b0, power: .7, radius: 7 }],
};
