// Dehli Chaat House in the big plaza off Commercial Market: neon letters in red and yellow over a bright open shop, orange water coolers at the counter, a stand with oranges under small lamps, and the dark CRYSTAL board with a folding gate beside it.
// Look is read from a photo of June 2026; the shop is good to about 10 percent, the place follows the view from above and the map pin, good to about 5 m. The number of floors, the shops at the left, the sides and the back are a guess.
import { L, mat, night, round, sideOf, sideWall, roll } from '../road/parts.js'; import { letters } from './letters.js';
const STONE = mat(L.STONE, 0xb0a084), WALL = mat(L.STAIN, 0xb9ac94), SLAB = mat(L.CONCRETE, 0xa89c88), BLACK = mat(L.METAL, 0x1f1e1f), DARK = mat(L.WINDOW, 0x6a6660, 1), STEEL = mat(L.METAL, 0xa6abab, 28), ROOM = mat(L.TILE, 0xdcd8ca, night(.4, 4)), FOOD = mat(L.KITCHEN, 0xd8d2c0, night(.5, 4)), GREEN = mat(L.METAL, 0xb4b83a, night(.1, 1)), TUBE = mat(L.METAL, 0xf6f8ff, night(1, 4)), BULB = mat(L.METAL, 0xfffaf0, night(1, 4)), COOLER = mat(L.METAL, 0xd8581e), CAP = mat(L.METAL, 0xe4e0d8), BLUE = mat(L.METAL, 0x2a5a9a), FRUIT = mat(L.METAL, 0xd8852a), FRUIT2 = mat(L.METAL, 0xc8b030), GATE = mat(L.METAL, 0x8d8a84), TABLE = mat(L.METAL, 0x9a3a2a);
const A = -9, B = 9, BACK = -13, IN = -5, V = 3.7, H = 14.6, S0 = -1.4, S1 = 3.6;
function above(F, lod) {
  F.box(A, B, V, 6.4, BACK, 0, STONE, 'bu'); F.box(A, B, 6.4, H, BACK, -.9, WALL, 'bu'); F.box(A, B, V, V + .28, -.2, .5, SLAB, 'b'); F.box(A, B, 6.3, 6.5, -.9, .1, SLAB, 'b'); F.box(A, B, H - .7, H, -.95, -.1, SLAB, 'b');
  for (const u of [A, -4.75, -.25, 4.25, B - .5]) F.box(u, u + .5, 6.5, H - .7, -.9, -.15, STONE, 'btu'); for (let f = 0; f < 3; f++) { const v = 6.9 + f * 2.5; if (f) F.box(A, B, v - .5, v - .25, -.9, -.2, SLAB, 'b'); for (let i = 0; i < 4; i++) { const u = A + .8 + i * 4.42; F.wall(u, u + 3.4, v, v + 1.6, -.87, DARK); if (!lod) F.fine(() => { for (const k of [1.1, 2.25]) F.box(u + k - .03, u + k + .03, v, v + 1.6, -.87, -.82, STEEL, 'btu'); }); if (!lod && roll(i, f) < .4) { F.box(u + .4, u + 1.3, v - .2, v + .4, -.8, -.45, mat(L.METAL, 0xc8c6be), 'b'); } } }
  F.box(S1 + .1, B - .1, 4.15, 6.1, 0, .16, BLACK, 'b'); if (lod > 1) { F.wall(S0 + .4, S1 - .3, 5, 5.9, .06, mat(L.METAL, 0xe03040, night(.7, 1))); F.wall(S0, S1 - .1, 4.1, 4.9, .06, mat(L.METAL, 0xe0d030, night(.7, 1))); F.wall(S1 + .5, B - .5, 4.6, 5.6, .18, mat(L.METAL, 0xa8a8a4)); return; }
  F.box(S0 - .1, S1 - .05, 4.02, 6.15, 0, .12, BLACK, 'b'); letters(F, 'dehli', S0 + .5, 5.02, 4, .03, 110); letters(F, 'chaat', S0, 4.05, 4.7, .05, 110); letters(F, 'crystal', S1 + .3, 4.5, 4.9, .07, 40);
}
function shop(F, lod) {
  F.box(A, B, 0, V, BACK, IN, WALL, 'ftu'); if (lod > 1) { F.wall(A, B, 0, V, IN + .02, mat(L.FARSHOP, 0xc8c0b0, night(.6, 4))); return; }
  F.box(A, B, V - .08, V, IN, 0, SLAB, 'fbtlr'); for (const [u, w, m] of [[A, .6, STONE], [-5.4, .5, STONE], [S0 - .35, .35, GREEN], [S1, .35, GREEN], [B - .5, .5, STONE]]) F.box(u, u + w, 0, V, IN, 0, m, 'btu', 1, .85); F.box(S0, S1, 3.3, V, -.3, 0, GREEN, 'b');
  // the bright shop
  F.wall(S0, S1, 0, V, IN + .02, ROOM); F.wall(S0 + .2, 1.8, 1.1, 3, IN + .05, FOOD); F.box(S0 + .2, 1.9, 0, 1.05, -4.2, -3.4, STEEL, 'bu'); F.box(2.3, S1 - .05, 0, 1.15, -2.6, -.5, CAP, 'bu'); F.box(2.35, S1 - .1, 1.15, 1.65, -2.5, -.6, mat(L.WINDOW, 0xb8c4c4, 1), ''); for (const d of [-1, -2.4, -3.8]) for (const u of [-.4, 1.2, 2.6]) F.box(u - .45, u + .45, V - .13, V - .08, d - .25, d + .25, TUBE, 't');
  F.paving(S0, S1, IN, .3, mat(L.TILE, 0xb8b0a0), .06);
  // the folding gate of Crystal, dark behind it; closed shops at the left
  F.wall(S1 + .35, B - .5, 0, V, -1.2, mat(L.CONCRETE, 0x4a4844)); F.wall(-5, S0 - .35, 0, V, -.5, mat(L.SHUTTER, 0x8a8478)); F.wall(A + .6, -5.4, 0, V, -.7, mat(L.WINDOW, 0x5c5a54, 1)); if (lod) { F.wall(S1 + .35, B - .5, 0, 3.4, -.4, mat(L.GRILLE, 0xa8a49c, 1)); return; }
  const n = 14, w = (B - .5 - S1 - .35) / n; F.fine(() => F.plain(() => { for (let i = 0; i < n; i++) { const a = S1 + .35 + i * w; F.box(a - .02, a + .02, .05, 3.4, -.42, -.38, GATE, 'btu'); for (let j = 0; j < 4; j++) { const v = .2 + j * .8; F.bar([a, v, -.4], [a + w, v + .75, -.4], .012, GATE); F.bar([a + w, v, -.4], [a, v + .75, -.4], .012, GATE); } } })); F.box(S1 + .35, B - .5, 3.4, 3.5, -.46, -.34, GATE, 'b');
  // orange water coolers, a steel urn, blue drum
  for (const [u, d, h, m] of [[-.1, -.6, .95, COOLER], [.45, -.5, .95, COOLER], [1, -.6, .95, COOLER], [1.55, -.55, .8, COOLER], [-3.2, .2, .8, BLUE]]) { F.tube(u, d, 0, h * .84, .22, .25, 12, m, false); F.tube(u, d, h * .84, h, .26, .24, 12, m === BLUE ? BLUE : CAP); } round(F, -1, .1, [[.2, 0], [.24, .5], [.24, 1.05], [.1, 1.3], [.02, 1.35]], 12, STEEL);
  // the stand with oranges
  for (let k = 0; k < 4; k++) { const v = .9 + k * .45, d = -.05 - k * .12; F.box(-5, -2.6, v, v + .04, d - .32, d + .12, STEEL, ''); F.fine(() => { for (let i = 0; i < 9; i++) round(F, -4.86 + i * .265, d - .06, [[.03, v + .04], [.11, v + .11], [.11, v + .17], [.02, v + .25]], 7, (i + k) % 3 ? FRUIT : FRUIT2); }); } for (const u of [-5, -2.6]) F.box(u - .03, u + .03, 0, 2.9, -.5, -.44, STEEL, 'tu'); F.box(-5, -2.6, .1, .85, -.1, 0, mat(L.METAL, 0xb8b4a8, 40), 'b'); for (const u of [-4.8, -4.2, -3.4, -2.8]) round(F, u, -.2, [[.02, 2.72], [.07, 2.8], [.05, 2.9], [.02, 2.94]], 8, BULB); F.box(-5, -2.6, 2.93, 2.96, -.5, -.18, STEEL, '');
}
function build(F, lod) { above(F, lod); shop(F, lod); for (const [p, q, s] of [[[A, BACK], [A, -.9], 2], [[B, -.9], [B, BACK], 5]]) { const [G, w] = sideOf(F, p, q); sideWall(G, w, H, 4, 0xada088, lod, { seed: s }); } if (lod < 2) F.paving(A, B, 0, 2, mat(L.PAVE, 0x9c9484), .05); }
export default {
  id: 'dehliChaat', at: { x: 323.1, z: -4186.6, heading: 146.3 }, size: [18.9, 14.6, 14.8],
  signs: { dehli: { en: 'DEHLI', ur: '', bg: '#1a1718', fg: '#ff2a48', c2: '#ff2a48', shape: 4 }, chaat: { en: 'CHAAT HOUSE', ur: '', bg: '#1a1718', fg: '#f4ea28', c2: '#f4ea28', shape: 4 }, crystal: { en: 'CRYSTAL', ur: '', bg: '#1a1a1b', fg: '#c4c4c0', c2: '#c4c4c0', shape: 4 } },
  near(F) { build(F.sub(0, 0, -1.3), 0); }, middle(F) { build(F.sub(0, 0, -1.3), 1); }, far(F) { build(F.sub(0, 0, -1.3), 2); },
  solid: [{ box: [-9.45, 9.45, -14.5, -1], y1: 14.7 }], room: [[-9.2, 9.2, -.9, 1.6]],
  things: [{ t: 'bike', u: 6, d: .4, turn: 80 }, { t: 'bike', u: 7.2, d: .4, turn: 74 }, { t: 'bike', u: -7, d: .5, turn: 84 }],
  people: [{ kind: 'man', pose: 'serve', u: .6, d: -5.2, look: 0 }, { kind: 'youth', pose: 'stand', u: 1.1, d: -.7, look: 170 }, { kind: 'youth', pose: 'stand', u: 2.2, d: -.6, look: 200 }, { kind: 'man', pose: 'talk', u: -2.3, d: -.2, look: 60 }],
  lights: [{ u: 1.1, v: 0, d: 0, colour: 0xf4f8ff, power: 1.4, radius: 9 }, { u: -3.8, v: 0, d: .3, colour: 0xfff4e0, power: .7, radius: 5 }],
};
