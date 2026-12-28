// The arched market house at Waris Khan, north 3680, left, south corner of the road to Banni Chowk: two floors, green pointed windows, a roof rail in many colours, chair shops below, an empty steel hoarding on the roof.
// Sizes are measured in street pictures of August 2026. The part behind the first pillar, the rooms and the back are a guess. Shop names are our own; the painted adverts on the back are the same names.
import { L, mat, night, roll, lit, sideWall, sideOf } from './parts.js';
const WALL = mat(L.PLASTER, 0xc2a78a), SLAB = mat(L.CONCRETE, 0xc9c0b2), DARK = mat(L.PLASTER, 0x4a3a30), PANE = mat(L.OFFICE, 0x8fae7c, night(.3, 1)), FRAME = mat(L.PANEL, 0xe6e2d6), PILLAR = mat(L.PLASTER, 0xe4e0d8), RUST = mat(L.METAL, 0x6f4e42), GREY = mat(L.CONCRETE, 0x9b968c), DOOR = mat(L.WOOD, 0x7a3f26), ROOM = mat(L.PLASTER, 0xa79d8e);
const W = 13, BACK = -9, FRONT = -1.1, V = 3, SIGN = 4.3, TOP = 6.3, RAIL = [0xe9e6e0, 0xe0b63c, 0xb79ac4, 0xe9e6e0, 0x9c4650, 0xc7a7cf, 0x7fae86, 0xe9e6e0, 0xd8a24a];
function arches(F, u0, n, lod) { // pointed windows with a fan of bars, dark brackets between them
  for (let i = 0; i < n; i++) { const a = u0 + i * 2.1, m = a + 1.05; if (lod) { F.wall(a, a + 2.1, SIGN, TOP, FRONT, WALL); F.wall(m - .72, m + .72, SIGN + .1, 5.7, FRONT + .02, PANE); continue; }
    F.arch(a, a + 2.1, SIGN, TOP, FRONT - .22, FRONT, { a0: m - .75, a1: m + .75, spring: 5.15, top: 6.02, pointed: true, seg: 6 }, WALL, DARK); F.wall(m - .78, m + .78, SIGN, 6.05, FRONT - .2, i % 5 === 1 ? mat(L.OFFICE, 0x3c3f3c, night(.5, 1)) : PANE);
    F.fine(() => F.plain(() => { F.box(m - .75, m + .75, 5.1, 5.16, FRONT - .2, FRONT - .14, FRAME, 'b'); F.box(m - .025, m + .025, SIGN, 5.95, FRONT - .2, FRONT - .14, FRAME, 'b'); for (const s of [-1, 1]) { F.bar([m, 5.13, FRONT - .16], [m + s * .5, 5.62, FRONT - .16], .022, FRAME); F.box(m + s * .72 - .03, m + s * .72 + .03, SIGN, 5.15, FRONT - .2, FRONT - .13, FRAME, 'b'); } }));
    F.box(a - .1, a + .1, 5, TOP, FRONT, FRONT + .14, DARK, 'bu'); F.face([[a - .1, 5.6, FRONT + .14], [a + .1, 5.6, FRONT + .14], [a + .1, TOP, FRONT + .8], [a - .1, TOP, FRONT + .8]], DARK); }
}
function rail(F, u0, u1, d, lod) { // the roof rail is painted in groups of colour
  F.box(u0, u1, 7.13, 7.2, d - .04, d + .03, PILLAR, 'b'); F.box(u0, u1, 6.5, 6.55, d - .04, d + .03, PILLAR, 'b'); const n = Math.round((u1 - u0) / 1.5); if (lod) { for (let i = 0; i < n; i++) F.wall(u0 + (u1 - u0) * i / n, u0 + (u1 - u0) * (i + .62) / n, 6.55, 7.13, d, mat(L.METAL, RAIL[(i * 5 + 1) % 9])); return; }
  F.plain(() => { const k = Math.round((u1 - u0) / .17); for (let i = 0; i <= k; i++) { const u = u0 + (u1 - u0) * i / k; F.box(u - .035, u + .035, 6.5, 7.15, d - .02, d + .015, mat(L.METAL, RAIL[(Math.floor(i / 9) * 5 + 1) % 9]), 'tub'); } });
}
function chairs(F, u, d, c, n) { // plastic chairs, one stack: seats, legs, one back
  F.plain(() => { for (let i = 0; i < n; i++) F.box(u - .24, u + .24, .42 + i * .1, .47 + i * .1, d - .24, d + .22, mat(L.METAL, c), 'u'); for (const [x, z] of [[-.2, -.2], [.2, -.2], [-.2, .18], [.2, .18]]) F.box(u + x - .025, u + x + .025, 0, .42, d + z - .025, d + z + .025, mat(L.METAL, c), 'tu'); F.box(u - .22, u + .22, .5 + n * .1, .95 + n * .1, d - .26, d - .2, mat(L.METAL, c), ''); });
}
function shopRow(F, lod) {
  const S = [[-13, -10.2, 0], [-10.2, -7.6, 0], [-6.6, -3.1, L.ROLLS], [-3.1, .45, L.ROLLS], [.45, 3.5, 0], [3.5, 5.6, L.TOOLS], [5.6, 8, 0], [8, 10.6, 0], [10.6, 13, 0]];
  for (const [a, b, k] of S) { F.box(a - .1, a + .1, 0, V, FRONT - 3.4, FRONT, WALL, 'btu', 1, .8); if (lod) { F.wall(a + .1, b - .1, 0, V, FRONT - .1, mat(k ? L.FARSHOP : L.SHUTTER, k ? 0xffffff : 0x7a4a42, k ? 60 : 0)); continue; }
    if (!k) { F.wall(a + .1, b - .1, .05, 2.7, FRONT - .12, mat(L.SHUTTER, a === .45 ? 0x4c5f52 : roll(a) < .5 ? 0x6d4038 : 0x8a7f78), .8); F.box(a + .1, b - .1, 2.7, V, FRONT - .3, FRONT - .05, GREY, 'bu'); continue; }
    F.wall(a + .1, b - .1, 0, V, FRONT - 3.4, mat(k, 0xffffff, night(.12, 1)), .8); F.face([[a + .1, 0, FRONT], [a + .1, 0, FRONT - 3.4], [a + .1, V, FRONT - 3.4], [a + .1, V, FRONT]], ROOM, .7); F.face([[b - .1, 0, FRONT - 3.4], [b - .1, 0, FRONT], [b - .1, V, FRONT], [b - .1, V, FRONT - 3.4]], ROOM, .7); F.face([[a, V, FRONT - 3.4], [b, V, FRONT - 3.4], [b, V, FRONT], [a, V, FRONT]], ROOM, .6); F.box((a + b) / 2 - .6, (a + b) / 2 + .6, V - .1, V - .05, FRONT - 1.2, FRONT - 1.1, mat(L.METAL, 0xffffff, night(1, 4)), 't'); }
  F.box(-7.6, -6.6, 0, V, FRONT - 3.4, FRONT - .15, GREY, 'bu', 1, .8); F.box(-7.5, -6.75, 0, 2.3, FRONT - .15, FRONT - .08, DOOR, 'bu');
  if (!lod) F.fine(() => { const C = [0x96353a, 0x4a7350, 0xa8553a, 0x44608c, 0x2b2b2b, 0x2b2b2b, 0xa8323a]; for (let i = 0; i < 7; i++) chairs(F, -6.2 + i * .82, FRONT + .1 - (i % 2) * .5, C[i], i < 4 ? 5 - i : 1); for (let i = 0; i < 4; i++) chairs(F, -5.6 + i * 1.3, FRONT - 1.9, C[(i * 3) % 7], 6); });
}
/** a barred window with a ledge and a run of dirt under it */
function barred(G, a, b, v, h, lod, k) {
  G.wall(a - .08, b + .08, v - .08, h + .08, .03, FRAME); G.wall(a, b, v, h, .04, mat(L.GRILLE, 0x6f716a, lit(a, k, .4))); G.wall(a - .15, b + .1, v - 1.1, v - .1, .028, mat(L.STAIN, 0x8f7862)); if (lod) return;
  G.box(a - .15, b + .15, v - .16, v - .08, 0, .22, SLAB, 'b'); G.box(a - .2, b + .2, h + .1, h + .17, 0, .38, SLAB, 'b'); G.fine(() => G.plain(() => { for (let u = a + .12; u < b; u += .24) G.box(u - .012, u + .012, v, h, .05, .09, RUST, 'btu'); }));
}
const cooler = (G, u, v) => { G.box(u - .4, u + .4, v, v + .6, .04, .36, mat(L.PANEL, 0xbdb8aa), ''); G.wall(u - .3, u + .1, v + .1, v + .5, .37, mat(L.METAL, 0x4a4c4e)); };
const pipe = (G, u, v, c) => { G.box(u - .055, u + .055, 0, v, .03, .14, mat(L.METAL, c), 'btu'); for (let y = 1.4; y < v; y += 1.7) G.box(u - .09, u + .09, y, y + .06, .02, .16, RUST, 'b'); };
/** the end of the street side, behind the two shutters, and the long back wall over the empty ground */
function plainSides(F, N, w, lod) {
  N.wall(1.4, w, .02, V, .02, mat(L.STAIN, 0xb59c80), .85, 1); N.box(1.4, w, 0, .5, 0, .06, GREY, 'b'); barred(N, 1.75, 2.75, 1.35, 2.5, lod, 3); N.wall(3.05, 3.75, 1, 1.95, .03, mat(L.POSTERS, 0xffffff)); if (!lod) { pipe(N, w - .22, TOP, 0x8a8278); N.box(3.1, 3.6, 2.15, 2.6, .02, .16, mat(L.PANEL, 0xa9aaa4), 'b'); cooler(N, 3.7, 3.3); }
  const [B, z] = sideOf(F, [W, BACK], [-W, BACK]); B.wall(-z, z, 0, TOP, .015, mat(L.STAIN, 0xb9a084), .85, 1); B.wall(-z, z, 0, .9, .022, mat(L.STAIN, 0x8d7a68), .8, .9); B.box(-z, z, V, V + .22, 0, .1, GREY, 'b'); for (let i = 0; i < 6; i++) { const u = -z + .2 + i * (2 * z - .4) / 5; B.box(u - .2, u + .2, 0, TOP, 0, .08, mat(L.CONCRETE, 0xa9a093), 'btu'); }
  for (let i = 0; i < 10; i++) { const u = -z + 1.35 + i * 2.52, up = roll(i, 4); if (up < .82) barred(B, u - .5, u + .5, 4.1, 5.4, lod, i); if (i === 1 || i === 6 || i === 9) barred(B, u - .4, u + .4, 1.6, 2.5, lod, i + 20); else if (i === 3) B.wall(u - .7, u + .7, 1, 2.4, .03, mat(L.POSTERS, 0xffffff)); if (!lod && up > .5 && up < .8) cooler(B, u + .95, 4); }
  B.board('goods', -2.9, .95, 6.6, .02, 0); B.board('plastic', -12.1, .75, 2.9, .02, 0); B.box(8.1, 9.2, 0, 2.15, 0, .05, DOOR, 'b'); if (!lod) { for (const [u, c] of [[-9.05, 0x8a8278], [-8.8, 0x5e6a66], [4.4, 0x8a8278], [11.9, 0x7a5a48]]) pipe(B, u, TOP, c); B.fine(() => B.plain(() => { for (const v of [3.4, 3.5]) B.box(-z, z, v, v + .025, .1, .13, mat(L.METAL, 0x2a2a2c), 'blr'); })); }
}
function build(F, lod) {
  F.box(-W, W, V, TOP, BACK, FRONT - .24, WALL, 'b', 1, .9); F.box(-W, W, 0, V, BACK, FRONT - 3.4, WALL, 'u', 1, .85); shopRow(F, lod);
  if (lod > 1) { F.wall(-W, W, SIGN, TOP, FRONT, WALL); F.box(-W, W, TOP, TOP + .25, BACK, -.05, SLAB, 'b'); F.box(-W, W, 6.5, 7.2, -.35, -.3, mat(L.METAL, 0xcfc3c6), 'b'); F.box(-6.6, 13, V, SIGN, FRONT, FRONT + .3, mat(L.METAL, 0xd9b52c), 'b'); steel(F, 2); return; }
  arches(F, -W + .1, 12, lod); F.wall(-W, -W + .1, SIGN, TOP, FRONT, WALL); F.wall(12.3, W, SIGN, TOP, FRONT, WALL); F.box(-W, W, TOP, TOP + .2, BACK, -.05, SLAB, ''); F.box(-W, W, V, V + .12, FRONT - .2, FRONT + .1, GREY, 'b'); F.box(-W, -6.7, V + .12, SIGN, FRONT - .2, FRONT, WALL, 'b'); F.box(-6.9, -6.55, 0, TOP, FRONT, FRONT + .32, PILLAR, 'bu'); F.box(-W, -W + .35, 0, TOP, FRONT, FRONT + .32, PILLAR, 'bu');
  F.board('chairs', -6.5, V + .02, 5.2, FRONT + .1, 45); F.box(-1.2, .5, V + .02, SIGN, FRONT + .1, FRONT + .2, mat(L.METAL, 0xe2c22a, 45), 'b'); F.board('plastic', .55, V + .06, 4.6 * .66, FRONT + .1, 45); F.box(3.7, 6.1, V, SIGN - .02, FRONT + .1, FRONT + .22, mat(L.METAL, 0xb3202c, 45), 'b'); F.board('honda', 3.85, V + .35, 2.1, FRONT + .13, 45); F.box(6.2, 9.4, V + .1, SIGN - .1, FRONT, FRONT + .2, mat(L.PANEL, 0xd9d6d0, 30), 'b'); F.box(9.5, 12.8, V + .1, SIGN, FRONT, FRONT + .2, mat(L.METAL, 0xb5603a, 30), 'b'); F.box(-12.4, -8, V + .2, SIGN - .1, FRONT, FRONT + .18, mat(L.METAL, 0xd2b23a, 30), 'b'); F.board('goods', -12.3, V + .2, 4.2, FRONT + .1, 40); F.board('corner', 9.6, V + .3, 3.1, FRONT + .12, 40); F.board('market', 6.3, V + .35, 3, FRONT + .12, 40);
  rail(F, -W + .1, W - .1, -.2, lod); shopsAbove(F); steel(F, lod);
  const [N, w] = sideOf(F, [W, -.4], [W, BACK]); for (let i = 0; i < 3; i++) { const u = -w + 1 + i * 2.5; N.wall(u, u + 1.4, SIGN + .1, 5.8, .03, PANE); } N.box(-w + .3, w - 3.4, V, SIGN, .02, .22, mat(L.METAL, 0xe2c22a, 45), 'b'); N.board('corner', -w + .5, V + .06, 4.4, .16, 45); for (let i = 0; i < 2; i++) N.wall(-w + .7 + i * 2.6, -w + 3 + i * 2.6, .05, 2.8, .03, mat(L.SHUTTER, 0x77716a), .8); rail(N, -w, w, .05, lod); plainSides(F, N, w, lod);
  const [S, z] = sideOf(F, [-W, BACK], [-W, -.6]); sideWall(S, z, TOP, 2, 0xb39c84, lod, { seed: 3 });
}
function shopsAbove(F) { F.box(-12.2, -8.6, TOP + .2, 9.1, -8, -4, GREY, '', 1, .85); F.wall(-11.6, -9.2, 7.2, 8.4, -3.98, mat(L.WINDOW, 0xffffff)); F.box(-12.4, -8.4, 9.1, 9.25, -8.2, -3.4, SLAB, ''); }
function steel(F, lod) { // an empty frame for an advert, turned to the crossing
  const G = F.sub(6.4, 0, -4, -.62), w = 6, h0 = 8.2, h1 = 12.7; for (const d of [0, -1.1]) for (let i = 0; i < 4; i++) { const u = -w + i * 4; if (d && lod > 1) continue; G.box(u - .06, u + .06, TOP, h1, d - .06, d + .06, RUST, 'u'); if (!lod && d) G.bar([u, TOP + .2, -1.9], [u, h1 - 1.6, -1.1], .05, RUST); }
  G.plain(() => { const m = lod > 1 ? 2 : lod ? 3 : 6; for (let i = 0; i <= m; i++) { const v = h0 + (h1 - h0) * i / m; G.box(-w, w, v - .035, v + .035, -.03, .03, RUST, 'lr'); } const k = lod > 1 ? 4 : lod ? 8 : 20; for (let i = 0; i <= k; i++) { const u = -w + 2 * w * i / k; G.box(u - .025, u + .025, h0, h1, -.025, .025, RUST, 'tu'); } });
}
export default {
  id: 'babarMarket', at: { x: 78, z: -2249.4, heading: 98.8 }, size: [26.8, 9.4, 12.8],
  signs: { goods: { en: 'PLASTIC GOODS', ur: 'پلاسٹک کا سامان', bg: '#d2b23a', fg: '#7a1430', c2: '#7a1430', shape: 4 }, market: { en: 'ARCH MARKET', ur: '', bg: '#d9d6d0', fg: '#4a3a5a', c2: '#4a3a5a', shape: 4 }, chairs: { en: 'CHAIR CENTRE', ur: 'کرسی سینٹر', bg: '#e6c51f', fg: '#b3201f', c2: '#2a2a2a', shape: 4 }, plastic: { en: 'CHAIR HOUSE', ur: '', bg: '#e8cb22', fg: '#7a1430', c2: '#7a1430', shape: 2 }, honda: { en: 'HONDA', ur: '', bg: '#b3202c', fg: '#ffffff', c2: '#ffffff', shape: 4 }, corner: { en: 'SCHOOL FURNITURE', ur: 'سکول فرنیچر', bg: '#e6c51f', fg: '#7a2018', c2: '#7a2018', shape: 4 } },
  near(F) { build(F, 0); }, middle(F) { build(F, 1); }, far(F) { build(F, 2); },
  things: [{ t: 'bike', u: 4.6, d: .7, turn: 70 }, { t: 'bike', u: 6.2, d: .8, turn: 82 }],
  people: [{ kind: 'man', pose: 'stand', u: 2, d: .2, look: 0 }, { kind: 'elder', pose: 'talk', u: 2.8, d: .5, look: 220 }],
  lights: [{ u: -3.2, v: 0, d: -.6, colour: 0xfff0d8, power: .7, radius: 8 }],
};
