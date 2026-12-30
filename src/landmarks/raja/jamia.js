// Markazi Jamia Masjid on Jamia Masjid Road: the tall gate of white and blue tiles at the end of a small forecourt, the crown of open arches with two slender towers, small carved towers at the corners of the old two-floor shop rows, and behind the court the prayer hall with three domes.
// Shape from street pictures of September 2026 and a visitor's photo of the hall of March 2024. Place from the view from above and the outline in OpenStreetMap, good to about 3 m; heights to about 10 percent. The rows are read from the pictures: eight arches to the right, two to the left; the far roof edge and the backs are less sure.
import { L, mat, night, round, dome, arc, ribbon, sideOf, sideWall, roll, lit } from '../road/parts.js'; import { cables } from '../road/bazaar.js';
const TILE = mat(L.TILE, 0xe6e4da), PALE = mat(L.PLASTER, 0xe9e4d4), BLUE = mat(L.STAIN, 0xa3b7c4), DEEP = mat(L.TILE, 0x6d92b8), SKY = mat(L.TILE, 0xc3d0d6), IRON = mat(L.METAL, 0x1e56b8, 15), OLD = mat(L.STAIN, 0xc0b49e), WORN = mat(L.STAIN, 0xb0a28a), CARVED = mat(L.JALI, 0xb8b8a8), DARK = mat(L.PLASTER, 0x3a342c), STONE = mat(L.STONE, 0xc6bba6), SHUT = [0xa58a5a, 0x5d8a86, 0x8d6f4a, 0x7a5a44, 0x4a7d74], GREEN = mat(L.TILE, 0x3f7a66), BRICK = mat(L.BRICK, 0xa8937e), WOOD = mat(L.WOOD, 0x7a5c40), GOLD = mat(L.METAL, 0xd8b050);
/** a many-cornered arch line of a gate: points from left to right */
const curve = (a, spring, top, n) => Array.from({ length: n + 1 }, (_, i) => { const k = i / n * 2 - 1; return [k * a, spring + (top - spring) * (1 - Math.abs(k) ** 1.9) ** .62]; });
/** a wall at depth d with an arched hole */
function holed(F, u0, u1, v0, v1, d, a, spring, top, m, n) { const c = curve(a, spring, top, n); F.wall(u0, -a, v0, v1, d, m); F.wall(a, u1, v0, v1, d, m); for (let i = 0; i < n; i++) F.face([[c[i][0], c[i][1], d], [c[i + 1][0], c[i + 1][1], d], [c[i + 1][0], v1, d], [c[i][0], v1, d]], m); return c; }
function reveal(F, c, v0, d0, d1, m) { const w = [[c[0][0], v0], ...c, [c.at(-1)[0], v0]]; for (let i = 0; i + 1 < w.length; i++) if (Math.hypot(w[i][0] - w[i + 1][0], w[i][1] - w[i + 1][1]) > 1e-3) F.face([[...w[i], d0], [...w[i], d1], [...w[i + 1], d1], [...w[i + 1], d0]], m, .75); }
function rim(F, c, d, w, m) { for (let i = 0; i + 1 < c.length; i++) { const o = p => [p[0] * (1 + w / 2.6), p[1] + w, d]; F.face([[...c[i], d], [...c[i + 1], d], o(c[i + 1]), o(c[i])], m); } }
/** a small carved tower on a corner: column, open lantern on brackets, ribbed cap */
function corner(F, u, d, v0, v1, lod, s = 1) {
  const n = lod ? 6 : 10; round(F, u, d, [[.26 * s, v0], [.26 * s, v1 - 2.3 * s]], n, BLUE); round(F, u, d, [[.27 * s, v1 - 2.5 * s], [.72 * s, v1 - 1.75 * s]], n, STONE); F.tube(u, d, v1 - 1.75 * s, v1 - 1.3 * s, .74 * s, .74 * s, n, CARVED, true);
  for (let i = 0; i < (lod ? 4 : 8); i++) { const a = i / (lod ? 4 : 8) * 6.2832; F.box(u + Math.cos(a) * .55 * s - .05, u + Math.cos(a) * .55 * s + .05, v1 - 1.3 * s, v1 - .55 * s, d + Math.sin(a) * .55 * s - .05, d + Math.sin(a) * .55 * s + .05, STONE, 'tu'); } F.tube(u, d, v1 - 1.3 * s, v1 - .55 * s, .22 * s, .22 * s, 6, DARK, false); F.tube(u, d, v1 - .55 * s, v1 - .42 * s, .84 * s, .84 * s, n, STONE); dome(F, u, d, v1 - .42 * s, .62 * s, .7 * s, STONE, { n, rings: lod ? 2 : 4, bulge: .1 }); F.lathe(u, d, [[.05, v1 + .22 * s], [.12, v1 + .34 * s], [.02, v1 + .6 * s]], 6, STONE);
}
function gate(F, lod) { // u 0 = middle of the gate, d 0 = its front
  const n = lod > 1 ? 4 : lod ? 8 : 16; F.box(-3.6, 3.6, 0, 12.6, -4, -1.1, PALE, 'fu'); F.box(-3.9, 3.9, 12.6, 13.2, -4, .25, SKY, 'u');
  const big = holed(F, -2.75, 2.75, 0, 12.6, 0, 2.35, 7.9, 10.7, TILE, n); reveal(F, big, 0, -1.1, 0, SKY); for (const s of [-1, 1]) { F.box(s < 0 ? -3.6 : 2.75, s < 0 ? -2.75 : 3.6, 0, 12.6, -1.1, .18, PALE, 'bu'); } if (lod > 1) { F.wall(-2.3, 2.3, 0, 6, -1.05, IRON); F.wall(-2.3, 2.3, 6, 10.2, -1.05, TILE); return; }
  const door = holed(F, -2.35, 2.35, 0, 6.9, -1.05, 1.72, 4.2, 6, TILE, n); reveal(F, door, 0, -2.4, -1.05, SKY); F.wall(-2.35, 2.35, 6.9, 10.8, -1.05, TILE); rim(F, big, .02, .32, BLUE); rim(F, door, -1.03, .2, DEEP);
  for (const s of [-1, 1]) { for (const x of [2.86, 3.42]) round(F, s * x, .22, [[.12, .9], [.12, 12.2]], lod ? 5 : 8, BLUE); F.wall(s * 3.14 - .16, s * 3.14 + .16, 1.2, 12.1, .2, SKY); round(F, s * 3.85, -.2, [[.3, 0], [.3, 1.1], [.2, 1.3], [.2, 12.8]], lod ? 6 : 10, SKY); }
  F.box(-2.35, 2.35, 6.75, 6.95, -1.05, -.55, BLUE, 'b'); F.box(-2.2, 2.2, 6.95, 7.5, -1.02, -.6, SKY, 'b'); F.box(-2.35, 2.35, 7.5, 7.62, -1.05, -.5, BLUE, 'b');
  for (const x of [-1.35, 0, 1.35]) { F.wall(x - .42, x + .42, 7.75, 9.1, -1.02, mat(L.WOOD, 0xa8905c)); if (lod) continue; const c = curve(.42, 9, 9.45, 6), G = F.sub(x, 0, -1.01); for (let i = 0; i < 6; i++) G.face([[c[i][0], 9, 0], [c[i + 1][0], 9, 0], [...c[i + 1], 0], [...c[i], 0]], DARK); for (const s of [-1, 1]) G.box(s * .5 - .06, s * .5 + .06, 7.7, 9.05, 0, .1, BLUE, 'bu'); rim(G, c, .02, .12, BLUE); }
  F.wall(-1.72, 1.72, 2.85, 3.75, -2.2, mat(L.METAL, 0xe2d8a0, 60)); F.board('bless', -1.6, 2.95, 3.2, -2.3, 70); F.wall(-1.72, 1.72, 3.75, 6, -2.38, DARK); F.wall(-1.72, 1.72, .45, 2.85, -2.38, mat(L.PLASTER, 0x5f7894));
  if (!lod) F.fine(() => F.plain(() => { for (let i = 0; i <= 16; i++) { const u = -1.68 + i * .21; F.box(u - .02, u + .02, .45, 2.85, -2.2, -2.16, IRON, 'btu'); } for (const v of [.5, 1.1, 1.7, 2.3, 2.8]) for (let i = 0; i < 8; i++) { const u = -1.68 + i * .42; F.bar([u, v - .28, -2.15], [u + .42, v + .1, -2.15], .014, IRON); } })); else F.wall(-1.7, 1.7, .45, 2.85, -2.2, IRON);
  for (let i = 0; i < 3; i++) F.box(-2.2 + i * .1, 2.2 - i * .1, i * .15, (i + 1) * .15, -2.4, .9 - i * .38, STONE, 'bu');
  for (let i = 0; i < 9; i++) { const x = -3.4 + i * .85; round(F, x, 0, [[.02, 13.2], [.2, 13.35], [.16, 13.6], [.02, 13.9]], lod ? 4 : 7, SKY); } // the row of small buds
  const T = F.sub(0, 0, -1.6); for (let i = 0; i < 4; i++) T.box(-2 + i * 1.33 - .13, -2 + i * 1.33 + .13, 13.2, 15.2, -.4, .4, TILE, 'u'); for (let i = 0; i < 3; i++) { const G = T.sub(-1.335 + i * 1.33, 0, 0); G.arch(-.665, .665, 13.2, 16.1, -.4, .4, { a0: -.52, a1: .52, spring: 14.5, top: 15.4, pointed: true, seg: lod ? 4 : 8 }, TILE, BLUE); } T.box(-2.3, 2.3, 16.1, 16.35, -.6, .6, SKY, 'u'); for (const x of [-1.33, 0, 1.33]) dome(T, x, 0, 16.35, .5, .65, TILE, { n: lod ? 6 : 10, rings: 3, bulge: .15 });
  for (const s of [-1, 1]) corner(F, s * 3.2, -1.6, 13.2, 17.8, lod, 1.05);
}
// The old shop rows, read from the two street pictures of September 2026 (d4, d5). Heights of the front: beam, top of the balcony wall, top of the open gallery.
const CLEAR = 3.55, RAIL = 5.3, OPEN = 7.4, WALK = 1.55, SOOT = mat(L.STAIN, 0x8f8474), FACE = mat(L.STAIN, 0xbcab8c), POLE = mat(L.CONCRETE, 0xa39a8a);
/** One row of n arches from a to b: shops behind round pillars, a balcony wall and a dark open gallery above them, then a high blind wall with worn bands.
 *  shut: the colour of each shutter, from a to b. All were closed. tops: the height of the roof edge over each arch */
function row(F, a, b, shut, tops, lod, seed) {
  const n = shut.length, w = (b - a) / n, U = i => a + i * w, low = Math.min(...tops);
  F.box(a, b, 0, low, -10, -WALK, OLD, 'fu'); F.box(a, b, CLEAR, RAIL, -WALK, 0, FACE, 'b', 1, .9); F.box(a, b, OPEN, low, -WALK, 0, OLD, 'b', 1, .85); F.wall(a, b, RAIL, OPEN, -WALK + .02, DARK);
  for (let i = 0; i < n; i++) if (tops[i] > low) F.box(U(i), U(i + 1), low, tops[i], -10, 0, BRICK, 'u', 1, .9);
  if (lod > 1) { F.wall(a, b, 0, CLEAR, -WALK + .02, mat(L.SHUTTER, shut[1 % n])); return; }
  F.wall(a, b, 0, CLEAR, -WALK + .02, WORN, .85); F.box(a, b, 0, .14, -WALK, .55, mat(L.CONCRETE, 0xc09a80), 'b'); F.box(a, b, RAIL, RAIL + .1, -.22, .06, STONE, ''); F.box(a, b, CLEAR + .5, CLEAR + .58, 0, .07, STONE, 'b');
  for (let i = 0; i <= n; i++) {
    const u = Math.min(Math.max(U(i), a + .22), b - .22), lean = (roll(i, seed) - .5) * .16;
    if (lod) { F.box(u - .2, u + .2, .14, CLEAR, -.45, -.05, WORN, 'tu'); F.box(u - .13, u + .13, RAIL, OPEN, -.35, -.09, POLE, 'tu'); } else { F.tube(u, -.25, .14, CLEAR, .25, .21, 9, WORN, false); F.box(u - .3, u + .3, CLEAR - .22, CLEAR, -.52, 0, STONE, 't'); F.bar([u, RAIL, -.22], [u + lean, OPEN, -.22], .13, POLE); }
    if (i === n) break;
    F.wall(U(i) + .45, U(i + 1) - .4, .14, 3.05, -WALK + .06, mat(L.SHUTTER, shut[i]), .9); F.box(U(i) + .35, U(i + 1) - .3, 3.05, 3.3, -WALK, -WALK + .14, SOOT, 'b');
  }
  if (lod) return;
  F.fine(() => {
    for (let i = 0; i < n; i++) { // two carved bands and a blind arch on the upper wall, soot under the roof edge, bare brick where the plaster fell
      const p = U(i) + .3, q = U(i + 1) - .3; F.wall(p, q, OPEN + .18, OPEN + .8, .02, CARVED); F.box(U(i), U(i + 1), OPEN + .92, OPEN + 1, 0, .06, STONE, 'b'); F.box(U(i), U(i + 1), low - .12, low, 0, .08, STONE, 'b');
      F.wall(p + roll(i, seed + 1) * 1.4, q - roll(i, seed + 2) * 1.2, low - .95, low - .14, .015, SOOT); if (roll(i, seed + 5) > .35) F.wall(p + roll(i, seed + 6), p + 1.3 + roll(i, seed + 7) * 1.6, CLEAR + .75, CLEAR + 1.15 + roll(i, seed + 8) * .4, .012, BRICK);
    }
  });
}
/** a bush that grows out of an old wall, with its dark stem on the plaster */
function wildBush(F, u, v, size, seed) { const [x, y, z] = F.at(u, v, .25); F.m.plant(3, x, y, z, size * .55, size, size * .4, roll(seed, 2) * 6.28, roll(seed, 5)); F.fine(() => F.wall(u - .16, u + .12, v - 1.5, v + .3, .03, mat(L.STAIN, 0x4a4238))); }
const TAN = 0xa88c5e, RUST = 0x7c4236, SEA = 0x3f6a5c, KHAKI = 0xa09276, ASH = 0x8d887c;
function build(F, lod) {
  gate(F.sub(1, 0, -11), lod); row(F, 6, 41, [SEA, KHAKI, ASH, 0x55534f, ASH, KHAKI, ASH, KHAKI], [10.7, 10.7, 9.8, 9.8, 9.8, 9.8, 9.8, 9.8], lod, 2); row(F, -12.9, -4.2, [TAN, TAN], [9.8, 9.8], lod, 4); // left of the second arch no picture shows anything
  F.board('rashid', -8.35, 5.72, 3.8, .16, 20); F.board('rashid2', -8.4, 3.62, 4, .1, 20);
  for (const [p, q, s] of [[[-4.2, 0], [-2.8, -11], 1], [[4.8, -11], [6, 0], 0]]) { const [G, w] = sideOf(F, p, q); G.wall(-w, w, 0, 8.6, 0, OLD, .85, 1); if (lod > 1) continue; for (let i = 0; i < 2; i++) { const u = -w + 1.6 + i * 4.6; G.wall(u, u + 2.4, .1, 2.7, .04, mat(L.SHUTTER, SHUT[(i + s * 2) % 5])); G.wall(u + .4, u + 1.7, 5, 6.7, .04, mat(L.GRILLE, 0xd0c8b8)); G.box(u - .1, u + 2.5, 2.75, 3, 0, .7, WOOD, 'b'); } G.box(-w, w, 3.9, 4.1, 0, .3, STONE, 'b'); }
  if (lod < 2) { corner(F, -4.2, .25, 2.9, 10.6, lod, 1.2); corner(F, 6, .25, 2.9, 10, lod, 1.2); corner(F, -2.9, -9.6, 3.6, 9.6, lod); corner(F, 5, -9.6, 3.6, 9.6, lod); const G = F.sub(8.3, 0, .1); round(G, 0, 0, [[.2, 3.6], [1.5, 4.5]], lod ? 6 : 12, STONE); G.tube(0, 0, 4.5, 5.4, 1.5, 1.5, lod ? 6 : 12, CARVED, false); for (const x of [-1.3, -.5, .5, 1.3]) G.tube(x, Math.sqrt(2.25 - x * x) - .1, 5.4, 7, .07, .07, 5, SKY, false); G.tube(0, 0, 7, 7.3, 1.65, 1.65, lod ? 6 : 12, STONE); }
  const [E, e] = sideOf(F, [41, 0], [41, -10]); E.wall(-e, e, 0, 9.8, .02, OLD, .85, 1); const [W, w] = sideOf(F, [-12.9, -10], [-12.9, 0]); W.wall(-w, w, 0, 9.8, .02, OLD, .85, 1); if (lod > 1) return;
  if (!lod) { wildBush(F, 13.9, 8.6, 2.5, 1); wildBush(F, 38.6, 8.9, 1.5, 2); wildBush(F, 40, 7.4, 1.2, 3); }
  F.box(3.6, 5.2, 2.3, 3.9, .7, .75, mat(L.METAL, 0x27348c), ''); F.board('sahib', 3.68, 3.3, 1.44, .77, 20); for (const u of [3.95, 4.9]) F.tube(u, .66, 0, 3.7, .045, .045, 5, mat(L.METAL, 0x7a4a34), false); // the name of the mosque on two posts before the forecourt
  F.bar([11.6, 0, .95], [11, 7.9, .75], .09, POLE); F.bar([11, 7.6, .75], [11.4, 8.1, 1.45], .035, POLE); F.box(11.3, 11.6, 8.05, 8.2, 1.3, 1.78, DARK, ''); // the leaning post with an old lamp
  F.paving(-3.8, 5.8, -10.2, 0, mat(L.CONCRETE, 0xb9aa92), .05); F.tube(-1.6, .1, 0, 9, .13, .1, lod ? 5 : 8, mat(L.CONCRETE, 0x9c8a76), false); cables(F, [-1.6, 8.6, .1], [-9, 8.8, .1], .7, 5, lod, 2); cables(F, [-1.6, 8.4, .1], [6, 8.2, .2], .5, 6, lod, 4); if (lod) return;
  F.fine(() => { for (const u of [-3, -1, 1, 3, 5]) { F.tube(u, .5, 0, .24, .16, .13, 7, STONE); } });
}
const gateSpot = {
  id: 'jamiaMasjid', at: { x: -785.2, z: -2027.1, heading: 115.4 }, size: [58.6, 17.2, 19], up: 1.5,
  signs: { bless: { en: '', ur: 'الصلوٰۃ والسلام علیک یا رسول اللہ', bg: '#2f7f7a', fg: '#fff3c0', c2: '#ffe24a', shape: 4 }, sahib: { en: '', ur: 'مرکزی جامع مسجد حنفیہ', bg: '#27348c', fg: '#ffffff', c2: '#ffffff', shape: 4 }, rashid: { en: '', ur: 'راشد ٹریڈرز', bg: '#a9c4d4', fg: '#d01f3c', c2: '#d01f3c', shape: 4 }, rashid2: { en: 'SPARE PARTS', ur: 'راشد ٹریڈرز', bg: '#8fb4e0', fg: '#c01f3a', c2: '#15161a', shape: 4, res: .4375 } },
  near(F) { build(F.sub(-12.5, 0, -1.8), 0); }, middle(F) { build(F.sub(-12.5, 0, -1.8), 1); }, far(F) { build(F.sub(-12.5, 0, -1.8), 2); },
  solid: [{ box: [-8.9, -6.4, -12.2, -1.4], y1: 8.7 }, { box: [-16.8, -14.9, -12.2, -1.4], y1: 8.7 }, { box: [-6.7, 28.8, -12.2, -1.2], y1: 10.9 }, { box: [-25.6, -16.5, -12.2, -1.2], y1: 10.9 }, { box: [-16.2, -6.4, -17, -10.5], y1: 19 }, { box: [-14.4, -13.8, -2, -1.4], y1: 9.2 }, { box: [-22, -5.2, -2.8, -1.2], y0: 7.2, y1: 9.9 }, { box: [-9, -7.2, -1.2, -.9], y1: 3.95 }, { box: [-1.8, -.7, -1.2, -.7], y1: 8.3 }, { box: [-1.4, -.8, -1.2, .05], y0: 7.4, y1: 8.4 }, { box: [-17.8, -15.4, -1.9, 0], y0: 2.8, y1: 11.4 }, { box: [-7.8, -2.2, -1.9, 0], y0: 2.8, y1: 11.4 }], room: [[-25.4, 28.5, -1.4, 1.4], [-15.9, -7.1, -11.6, 1.6]], // the pictures show nobody in the forecourt
  lights: [{ u: -11.5, v: 1, d: -9.7, colour: 0xf6fbff, power: 1.3, radius: 10 }, { u: 1.5, v: 0, d: -.2, colour: 0xffe2b0, power: .7, radius: 7 }, { u: 15.5, v: 0, d: -.2, colour: 0xf4f8ff, power: .7, radius: 7 }, { u: -21.5, v: 0, d: -.2, colour: 0xffe2b0, power: .7, radius: 7 }],
};
/** the same hall from far away */
function farHall(F) { const W = 33; F.box(-W, W, 0, 9.7, -13.4, -.6, TILE, 'u'); F.wall(-W + 1, W - 1, .3, 6.6, -.55, mat(L.ARCH, 0x6f86a0)); for (const u of [-17, 0, 17]) { F.tube(u, -7.5, 9.7, 11.5, 4.5, 4.5, 6, TILE, false); dome(F, u, -7.5, 11.5, 4.2, 5.4, mat(L.PLASTER, 0xdde0dc), { n: 7, rings: 3, bulge: .18 }); } for (const u of [-W + .8, W - .8]) { F.tube(u, -1.6, 0, 22.7, 1.3, .95, 5, TILE, false); for (const v of [14.4, 19.4]) F.tube(u, -1.6, v, v + .9, 1.8, 1.8, 5, BLUE); F.tube(u, -1.6, 22.7, 24.7, 1.2, .1, 5, TILE, false); } }
/** the prayer hall behind the court, seen over the rows and through the gate */
function hall(G0, lod) { const F = G0.sub(0, 0, -.5);
  if (lod > 1) return farHall(F); const n = lod ? 8 : 14, W = 33; F.box(-W, W, 0, 9, -13.4, -.6, TILE, 'u', 1, .85); F.box(-W, W, 9, 9.7, -13.4, -.2, BLUE, 'u'); F.wall(-W, W, 7.6, 8.8, -.56, SKY);
  if (lod > 1) { F.wall(-W + 1, W - 1, .3, 6.6, -.55, mat(L.ARCH, 0x6f86a0)); } else for (let i = 0; i < 11; i++) { const u = -W + (i + .5) * W * 2 / 11, G = F.sub(u, 0, -.55), c = curve(2.1, 4.2, 6.6, lod ? 6 : 10); G.face([[-2.1, .3, 0], [2.1, .3, 0], ...c.slice().reverse().map(p => [p[0], p[1], 0])], mat(L.WINDOW, 0x5f7088, lit(i, 3, .6))); rim(G, c, .03, .34, DEEP); G.box(-3, -2.5, 0, 7.6, 0, .25, SKY, 'bu'); G.box(-.05, .05, .3, 6, 0, .06, TILE, 'b'); G.box(-2, 2, 3.9, 4.05, 0, .06, TILE, 'b'); }
  if (lod < 2) for (let i = 0; i < 34; i++) F.box(-W + i * 2 - .3, -W + i * 2 + .3, 9.7, 10.5, -.7, -.3, SKY, 'bu');
  for (const u of [-17, 0, 17]) { round(F, u, -7.5, [[4.4, 9.7], [4.4, 11.2]], n, TILE); F.tube(u, -7.5, 11.2, 11.5, 4.7, 4.7, n, BLUE); dome(F, u, -7.5, 11.5, 4.2, 5.4, mat(L.PLASTER, 0xdde0dc), { n: n + 4, rings: lod ? 3 : 7, bulge: .18 }); F.lathe(u, -7.5, [[.1, 16.6], [.35, 17.1], [.08, 17.5], [.2, 17.8], [.02, 18.6]], 6, GOLD); }
  for (const u of [-W + .8, W - .8]) { round(F, u, -1.6, [[1.3, 0], [1.2, 14], [1, 19.6]], n, TILE); for (const v of [9.6, 14.4, 19.4]) { round(F, u, -1.6, [[1.1, v - .7], [1.8, v]], n, BLUE); F.tube(u, -1.6, v, v + .9, 1.8, 1.8, n, CARVED); } F.tube(u, -1.6, 20.3, 22.4, .85, .85, lod > 1 ? 4 : 8, SKY); F.tube(u, -1.6, 22.4, 22.7, 1.5, 1.5, n, BLUE); dome(F, u, -1.6, 22.7, 1.15, 2, TILE, { n, rings: lod ? 3 : 5, bulge: .15 }); F.lathe(u, -1.6, [[.06, 24.6], [.2, 25], [.02, 25.8]], 5, GOLD); }
  if (lod < 2) for (const u of [-24, -10, 10, 24]) corner(F, u, -1, 9.7, 14.6, 1, 1.3);
}
const hallSpot = { id: 'jamiaHall', at: { x: -842.6, z: -2034, heading: 90 }, size: [69, 14.2, 26], up: 1.5, near(F) { hall(F, 1); }, middle(F) { hall(F, 1); }, far(F) { hall(F, 2); }, solid: [{ box: [-34, 34, -14, 0], y1: 26 }], room: [[-30, 30, 0, 34]], lights: [{ u: 0, v: 0, d: 4, colour: 0xf6fbff, power: 1, radius: 14 }] };
export { gateSpot as default, hallSpot };
