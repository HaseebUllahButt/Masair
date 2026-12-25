// Bala Tikka House on Saidpur Road, just north of Banni Chowk: a long two-floor house in pink and white panels, red Urdu letters, a striped awning over open kitchens, BALA TIKKA in red light at the left end.
// Look and sizes are read from photos of May and June 2026 on its map page, good to about 10 percent; the place follows the map pin and the view from above. Side walls and the back are a guess.
import { L, mat, night, round, sideOf, sideWall, disc } from '../road/parts.js'; import { letters } from './letters.js';
const PINK = mat(L.METAL, 0xa8606e, 20), WHITE = mat(L.METAL, 0xd0d0cd, 20), JOINT = mat(L.METAL, 0x8c8c8a), GLASS = mat(L.WINDOW, 0x9fb8a8, 1), DARK = mat(L.METAL, 0x2a2523), TILE = mat(L.TILE, 0xd8cdb8), REDT = mat(L.TILE, 0x7d3a34), STEEL = mat(L.METAL, 0xa6abab, 40), RED = mat(L.CLOTH, 0xb8322e), CREAM = mat(L.CLOTH, 0xe6dcc6), FOOD = mat(L.KITCHEN, 0xd8c4a4, night(.16, 1)), TUBE = mat(L.METAL, 0xfff4dc, night(.9, 4)), PIPE = mat(L.METAL, 0xc4714e), SOLAR = mat(L.METAL, 0x27303c, 60), ROOF = mat(L.CONCRETE, 0xa39c90);
const A = -10, B = 10, BACK = -13, IN = -3.4, H = 7.9;
function awning(F, a, b, lod) { // sloped sheet with a red and white edge
  const n = lod ? 1 : Math.round((b - a) / .42), v = 2.95, d = 1.25; F.face([[a, v, d], [b, v, d], [b, 3.32, .02], [a, 3.32, .02]], mat(L.SHEET, 0x9c4a44)); F.face([[a, 3.3, .02], [b, 3.3, .02], [b, v - .02, d], [a, v - .02, d]], mat(L.SHEET, 0x5a3430), .7); if (lod) { F.wall(a, b, v - .24, v, d + .01, RED); return; }
  F.plain(() => { for (let i = 0; i < n; i++) { const p = a + (b - a) * i / n, q = a + (b - a) * (i + 1) / n; F.face([[p, v - .16, d + .01], [(p + q) / 2, v - .27, d + .01], [q, v - .16, d + .01], [q, v, d + .01], [p, v, d + .01]], i % 2 ? RED : CREAM); } });
}
function kitchens(F, lod) { // the open ground floor: piers, tiled back wall, counters, pots, lamps
  const cuts = [A, -5.7, -5, -1.2, 2.6, 6.4, B]; if (lod > 1) { F.wall(A, B, 0, 3.3, IN + .02, mat(L.FARSHOP, 0xb8a48c, night(.3, 1))); return; }
  F.wall(A, B, 0, 3.3, IN, TILE, .7, .9); F.box(A, B, 3.22, 3.3, IN, 0, mat(L.PLASTER, 0x8d8578), 'fbtlr'); for (const u of cuts) F.box(u - .16, u + .16, 0, 3.3, IN, -.02, u === -5.7 || u === -5 ? mat(L.STONE, 0xb9b4aa) : mat(L.PLASTER, 0xcfc8ba), 'btu', 1, .8);
  F.wall(-5.5, -5.2, 0, 3.3, -.3, DARK); for (const [a, b] of [[-9.8, -5.9], [-4.8, -1.4], [-1, 2.4], [2.8, 6.2], [6.6, 9.8]]) { F.wall(a, b, .95, 3.1, IN + .04, FOOD, .8, 1); if (!lod) F.box(a + .6, a + 1.9, 3.1, 3.16, -1.6, -1.45, TUBE, 't'); }
  F.box(-9.8, -5.9, 0, .92, -.9, -.2, REDT, 'bu', 1, .8); F.box(-9.8, -5.9, .92, .98, -1, -.1, STEEL, 'bu'); // the grill kitchen at the left end
  for (const [a, b, m] of [[-4.6, -2.2, mat(L.PANEL, 0xd6d0c4)], [-1, .8, STEEL], [1, 2.4, mat(L.PANEL, 0xc9c4b8)], [2.8, 4.8, mat(L.TILE, 0xb9c2c4)], [5.2, 7.4, mat(L.METAL, 0x9c2c30, 30)]]) { F.box(a, b, 0, .95, -.55, .1, m, 'bu', 1, .8); F.box(a - .04, b + .04, .95, 1, -.6, .15, STEEL, 'bu'); }
  if (lod) return; F.board('menu', -4.5, .32, 2, .1, 0); F.board('nihari', 5.4, .3, 1.8, .1, 0); F.box(-1, 2.4, 2.25, 2.85, -1.6, -.4, STEEL, 'b'); // smoke hood
  for (const [u, d, r] of [[-9.2, -.55, .26], [-8.3, -.55, .3], [-7.2, -.5, .24], [-.6, -.25, .24], [.2, -.25, .28], [3.3, -.25, .22], [3.9, -.25, .26], [4.4, -.2, .2]]) round(F, u, d, [[r * .8, .98], [r, 1.05], [r, 1.05 + r], [r * .9, 1.09 + r], [.02, 1.14 + r]], 10, STEEL); F.fine(() => { for (const u of [-8.6, -7.4, -6.4]) { disc(F, u, 2.55, IN + .1, .34, mat(L.METAL, 0x8a2a26)); disc(F, u, 2.55, IN + .11, .1, DARK); } });
}
function front(F, lod) {
  F.box(A, B, 3.3, H, BACK, 0, WHITE, lod > 1 ? 'bfu' : 'bfu', 1, .95); F.wall(A, B, 3.3, 4.75, 0, WHITE); F.wall(A, B, 4.75, 7, 0, PINK); F.wall(A, B, 7, H, 0, WHITE); F.box(A, B, 0, 3.3, BACK, IN, mat(L.PLASTER, 0xb9b2a6), 'ftu'); F.box(A, B, H - .02, H, BACK, 0, ROOF, 'fblru'); F.box(A, B, 3.2, 3.3, IN, 0, DARK, 'btlr');
  const W = [[-9.6, -5.8, 4.75, 6.35], [-3.6, -2.1, 4.75, 6.1], [-.1, .9, 4.75, 6.1], [3.4, 5, 4.7, 6.1], [7.2, 8.6, 4.75, 6.1]]; for (const [a, b, v, w] of W) { F.wall(a, b, v, w, .03, GLASS, .9, 1); if (lod) continue; const n = Math.round((b - a) / .55); F.fine(() => F.plain(() => { for (let i = 1; i < n; i++) F.box(a + (b - a) * i / n - .02, a + (b - a) * i / n + .02, v, w, .03, .07, DARK, 'btu'); F.box(a, b, v + .9, v + .94, .03, .07, DARK, 'blr'); })); if (a > -5) F.box(a - .22, b + .22, w + .05, w + .3, 0, .42, mat(L.METAL, 0x8c4654, 20), 'b'); }
  if (lod < 2) { letters(F, 'urdu', -4.1, 3.42, 5, 0, 90); letters(F, 'tikka', -9.9, 3.42, 4.6, 0, 120); disc(F, 1.95, 4.03, .13, .62, mat(L.METAL, 0xb8322e, 30), lod ? 12 : 24); disc(F, 1.95, 4.03, .14, .54, mat(L.METAL, 0xe6e2da, 30), lod ? 12 : 24); if (!lod) letters(F, 'round', 1.6, 3.94, .7, .04, 20); } else { F.wall(-4, 1, 3.5, 4.6, .03, RED); F.wall(-9.8, -5.4, 3.5, 4.5, .03, RED); }
  if (!lod) F.fine(() => F.plain(() => { for (let u = A + 1.2; u < B; u += 1.2) F.wall(u - .012, u + .012, 3.3, H, .012, JOINT); for (const v of [4.05, 5.5, 6.25, 7.4]) F.wall(A, B, v - .012, v + .012, .012, JOINT); }));
}
function build(F, lod) {
  front(F, lod); kitchens(F, lod); awning(F, -5, B, lod); const [N, w] = sideOf(F, [A, BACK], [A, -.02]); sideWall(N, w, H, 2, 0xb3ada0, lod, { seed: 3, small: false }); const [S, s] = sideOf(F, [B, -.02], [B, BACK]); sideWall(S, s, H, 2, 0xb3ada0, lod, { seed: 4, small: false }); if (lod > 1) return;
  F.face([[-1, H + .5, -3.4], [3.6, H + .5, -3.4], [3.6, H + 1.7, -5.6], [-1, H + 1.7, -5.6]], SOLAR); F.face([[-1, H + 1.68, -5.6], [3.6, H + 1.68, -5.6], [3.6, H + .48, -3.4], [-1, H + .48, -3.4]], JOINT, .7); for (const u of [-.8, 3.4]) { F.bar([u, H, -3.5], [u, H + .5, -3.5], .04, JOINT); F.bar([u, H, -5.5], [u, H + 1.7, -5.5], .04, JOINT); }
  F.paving(A, B, -.05, 2.3, mat(L.PAVE, 0xa99f92), .06); F.paving(A, B, IN, -.05, mat(L.TILE, 0x9a9184), .07);
}
export default {
  id: 'balaTikka', at: { x: -286, z: -2515.6, heading: 263 }, size: [20.4, 14.5, 9.8],
  signs: { urdu: { en: '', ur: 'بالا تکہ ہاؤس', bg: '#d0d0cd', fg: '#b3262e', c2: '#b3262e', shape: 4 }, tikka: { en: 'BALA TIKKA', ur: '', bg: '#d0d0cd', fg: '#b3262e', c2: '#b3262e', shape: 4 }, round: { en: 'IQBAL', ur: 'بالا', bg: '#e6e2da', fg: '#2b3f7a', c2: '#b3262e', shape: 4 }, nihari: { en: '', ur: 'نہاری', bg: '#c9ced0', fg: '#7a2a2a', c2: '#7a2a2a', shape: 4 }, menu: { en: 'TIKKA KARAHI', ur: 'تکہ کڑاہی', bg: '#e8e2d6', fg: '#a02a2a', c2: '#2b5aa0', shape: 4 } },
  near(F) { const G = F.sub(0, 0, -1.3); build(G, 0); }, middle(F) { build(F.sub(0, 0, -1.3), 1); }, far(F) { build(F.sub(0, 0, -1.3), 2); },
  solid: [{ box: [-10.2, 10.2, -14.4, -1.2], y1: 9.8 }, { box: [-10.1, 10.1, -1.3, 0], y0: 2.4, y1: 6.6 }], room: [[-10.2, 10.2, -1.3, 1.6]],
  things: [{ t: 'bike', u: -4.4, d: .7, turn: 70 }, { t: 'bike', u: 1.2, d: .8, turn: 75 }, { t: 'bike', u: 2.2, d: .8, turn: 75 }],
  people: [{ kind: 'vest', pose: 'serve', u: -8, d: -2.9, v: .1, look: 0 }, { kind: 'man', pose: 'serve', u: -.2, d: -2.7, v: .1, look: 0 }, { kind: 'man', pose: 'stand', u: -3.4, d: -.3, look: 180 }, { kind: 'youth', pose: 'stand', u: -2.4, d: -.2, look: 170 }, { kind: 'man', pose: 'stand', u: 4, d: -.2, look: 190 }],
  lights: [{ u: -8, v: 0, d: 0, colour: 0xfff0d8, power: 1, radius: 8 }, { u: 0, v: 0, d: 0, colour: 0xffe6c0, power: 1, radius: 8 }, { u: 7, v: 0, d: 0, colour: 0xffe6c0, power: .8, radius: 7 }], steam: [{ u: -8.3, v: 1.5, d: -1.8, size: .9 }, { u: .2, v: 1.5, d: -1.6, size: .9 }],
};
