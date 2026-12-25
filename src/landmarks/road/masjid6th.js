// After 6th Road, north 6540 to 6570, left: the small green dome, the white tower with the blue glass face, and the mosque with the ringed minaret.
// Shape from street pictures of April and May 2026. Distances to the road worked out from two pictures 50 m apart.
import { L, mat, night, lit, windows, dome, round, shops, sideWall } from './parts.js';
const WALL = mat(L.PLASTER, 0xeceae4), GREY = mat(L.STAIN, 0xb9b8b0), BLUE = 0x3f86b8, GREEN = mat(L.TILE, 0x1f7a52), MINT = mat(L.PLASTER, 0x9ed0a0), SLATE = mat(L.PLASTER, 0x6f7f95), GOLD = mat(L.METAL, 0xd9b04a);
/** white minaret with three balconies on brackets, blue-grey rings, a small dome */
function minaret(F, u, d, lod) {
  const n = lod > 1 ? 4 : lod ? 6 : 12, T = (v0, v1, r0, r1, m) => round(F, u, d, [[r0, v0], [r1, v1]], n, m); F.box(u - 1.25, u + 1.25, 0, 7, d - 1.25, d + 1.25, WALL, 'u'); T(7, 19.6, .95, .72, WALL);
  for (const [v, r] of [[10.6, 1.5], [14.4, 1.38], [18, 1.26]]) { if (lod > 1) { T(v - .5, v + .7, r, r, WALL); continue; } T(v - .8, v, .84, r, mat(L.PLASTER, 0xdfe0dc)); F.tube(u, d, v, v + .14, r, r, n, SLATE); T(v + .14, v + .95, r - .06, r - .06, lod ? WALL : mat(L.JALI, 0xffffff)); if (!lod) { T(v + .95, v + 1.05, r, r, SLATE); T(v - 1.05, v - .85, .92, .92, SLATE); F.plain(() => F.tube(u, d, v + .16, v + .24, r + .03, r + .03, n, mat(L.METAL, 0xeaf4ff, night(.4, 4)), false)); } }
  if (lod < 2) for (let i = 0; i < 6; i++) { const a = i * 1.047; F.box(u + Math.cos(a) * .62 - .07, u + Math.cos(a) * .62 + .07, 18.95, 20.6, d + Math.sin(a) * .62 - .07, d + Math.sin(a) * .62 + .07, WALL, 'tu'); } T(18.95, 20.6, .36, .36, SLATE); F.tube(u, d, 20.6, 20.8, .95, .95, n, WALL); dome(F, u, d, 20.8, .74, 1.5, WALL, { n, rings: lod ? 3 : 6, bulge: .18 }); if (lod < 2) { F.lathe(u, d, [[.05, 22.2], [.16, 22.45], [.04, 22.65], [.1, 22.85], [.01, 23.2]], 6, GOLD); }
}
function tower(F, lod) {
  const a = -8.6, b = 3.0, d0 = -26, d1 = -7, H = 28.8; F.box(a, b, 0, H, d0, d1, WALL, 'u', 1, .85); const fl = 8, h = 3.05; if (lod > 1) { F.wall(a + 1.2, b - .2, 3.6, 27.6, d1 + .05, mat(L.OFFICE, BLUE, night(.4, 4))); }
  else { for (let k = 0; k < fl; k++) for (let i = 0; i < (lod ? 1 : 6); i++) { const w = 10.2 / (lod ? 1 : 6), v = 3.6 + k * h; F.wall(a + 1.2 + i * w, a + 1.2 + (i + 1) * w, v, v + h - .5, d1 + .06, mat(L.OFFICE, BLUE, lit(i, k + 3, .5))); if (!lod) F.box(a + 1.2 + i * w - .04, a + 1.2 + i * w + .04, v, v + h, d1, d1 + .1, mat(L.METAL, 0x24506e), 'btu'); }
    for (let k = 0; k <= fl; k++) F.box(a + 1.1, b, 3.1 + k * h, 3.6 + k * h, d1, d1 + .14, mat(L.METAL, 0x2c6f9c), 'b'); F.box(a, a + 1.2, 3, H, d1, d1 + .5, WALL, 'bu'); if (!lod) for (let k = 0; k < fl; k++) F.box(a - .02, a + 1.22, 4 + k * h, 5.6 + k * h, d1 + .48, d1 + .53, mat(L.OFFICE, BLUE, lit(k, 30, .5)), 'b');
    for (const [G, w] of [[F.sub(b, 0, (d0 + d1) / 2, -Math.PI / 2), 9.5], [F.sub(a, 0, (d0 + d1) / 2, Math.PI / 2), 9.5]]) { sideWall(G, w, H, fl + 1, 0xd9d7cf, lod, { seed: 3, small: false }); G.box(-1.6, 1.6, 0, H, 0, .5, WALL, 'bu'); for (let k = 0; k < fl; k++) for (const u of [-7, -4, 3, 6]) G.wall(u, u + 1.2, 4.4 + k * h, 5.7 + k * h, .04, mat(L.WINDOW, 0xffffff)); } }
  if (lod > 1) F.box(a, b, 0, 3.1, d1, d1 + 1.6, mat(L.PLASTER, 0xd8d5cc), 'bu', 1, .8); else { shops(F, a + .2, b - .2, .1, 2.4, 3.1, d1 + .1, d1 + 1.4, [L.CLOTHES, L.ROLLS, L.CLOTHES], [0xd8d5cc], { lod, seed: 8 }); F.box(a, b, 2.95, 3.1, d1, d1 + 1.7, mat(L.PLASTER, 0xd8d5cc), 'b'); F.box(a, b, 0, .1, d1, d1 + 1.7, mat(L.STONE, 0xa9a59c), 'bu'); F.board('shop', a + 3.2, 2.2, 5, d1 + 1.6, 70); }
  // the slanted cap with the adverts, seen from far along the road
  F.face([[a + 6, H, d1 + .1], [b, H, d1 + .1], [b, H + 2.6, d1 + .1], [a + 6, H + 3.6, d1 + .1]], WALL); F.face([[b, H, d1 + .1], [b, H, d1 - 5], [b, H + 2.6, d1 - 5], [b, H + 2.6, d1 + .1]], WALL); F.face([[a + 6, H, d1 - 5], [a + 6, H, d1 + .1], [a + 6, H + 3.6, d1 + .1], [a + 6, H + 3.6, d1 - 5]], WALL); F.face([[a + 6, H + 3.6, d1 + .1], [b, H + 2.6, d1 + .1], [b, H + 2.6, d1 - 5], [a + 6, H + 3.6, d1 - 5]], GREY); if (lod < 2) F.board('jay', b - 3.6, H + .5, 3.2, d1 + .12, 80);
  const S = F.sub(a - .15, 0, -14.6, Math.PI / 2 + .12), m = mat(L.METAL, 0x6a675f); if (lod > 1) { S.box(-7, 7, H - 1.5, H + 5.5, -.2, 0, mat(L.METAL, 0xbfd9a0), ''); return; } S.box(-7, 7, H - 1.6, H + 5.5, -.16, 0, mat(L.METAL, 0xdfe9d2), ''); S.board('trust', -6.6, H - 1.1, 13.2, 0, 50); for (const u of [-5, 0, 5]) S.bar([u, H - .5, -.2], [u, H + 5, -.2], .09, m);
}
function mosque(F, lod) {
  const a = 3.4, b = 15.4, d0 = -20, d1 = -4.2, H = 7.6; F.box(a, b, 0, H, d0, d1, lod > 1 ? WALL : GREY, 'u', 1, .8); if (lod > 1) return;
  windows(F, a + .6, b - 3, 4.6, 6.2, d1 + .02, 4, mat(L.WINDOW, 0xffffff), { sill: WALL, gap: .5 }); F.box(a, b, H, H + .5, d1 - .2, d1 + .1, WALL, 'bu'); F.box(a - .1, b + .2, 3.2, 3.45, d1, d1 + 1.7, WALL, 'b');
  for (let i = 0; i < 4; i++) { const u = a + .2 + i * 2.3; if (lod) { F.wall(u + .3, u + 2, 0, 2.9, d1 + .03, mat(L.ARCH, 0xffffff)); continue; } F.arch(u, u + 2.3, 0, 3.2, d1 + 1.2, d1 + 1.45, { a0: u + .35, a1: u + 1.95, spring: 1.8, top: 2.75, pointed: true, seg: 6 }, WALL); F.wall(u + .2, u + 2.1, 0, 3.1, d1 + .03, mat(L.TILE, 0xcfe0dc, night(.12, 1)), .7); }
  F.board('masjid', a + 2.4, 3.55, 5, d1 + .1, 60); F.box(a, b - 4, H, H + 2.6, d0, d0 + 7, mat(L.PLASTER, 0xd9d6cc), 'u'); dome(F, a + 5.5, d1 - 7.5, H + .02, 2.3, 2.8, GREEN, { n: lod ? 8 : 14, rings: lod ? 3 : 6, bulge: .15 });
}
/** the low green prayer house with the dark green dome */
function shrine(F, lod) {
  const u = -12.7, d = -5.2; F.box(u - 2.9, u + 2.9, 0, 4.4, d - 3, d + 2.6, MINT, 'u', 1, .8); round(F, u, d, [[2, 4.4], [2, 6.4]], lod ? 8 : 16, MINT); F.tube(u, d, 6.4, 6.65, 2.25, 2.25, 8, WALL); dome(F, u, d, 6.65, 2.0, 2.3, GREEN, { n: lod ? 8 : 16, rings: lod ? 3 : 7, bulge: .16 }); if (lod > 1) return;
  F.lathe(u, d, [[.08, 8.8], [.2, 9.1], [.05, 9.35], [.12, 9.55], [.01, 10]], 6, GOLD); F.box(u - 3, u + 3, 4.2, 4.5, d + 2.5, d + 2.75, WALL, 'b'); if (lod) return; for (let i = 0; i < 8; i++) { const G = F.sub(u, 0, d, i * Math.PI / 4); G.wall(-.42, .42, 4.9, 5.9, 1.87, mat(L.ARCH, 0xd8dcd4, night(.14, 1))); } for (const x of [-1.9, 0, 1.9]) F.wall(u + x - .65, u + x + .65, 0, 2.9, d + 2.63, mat(L.ARCH, 0xd8dcd4, night(.12, 1)));
}
function build(F, lod) { tower(F, lod); mosque(F, lod); minaret(F, 14.2, -2.9, lod); shrine(F, lod); }
export default {
  id: 'masjid6th', at: { x: 1167.4, z: -4896, heading: 105.5 }, size: [33, 26.4, 34.4],
  signs: { masjid: { en: 'Jamia Masjid', ur: 'جامع مسجد', bg: '#1f6b4a', fg: '#ffffff', c2: '#ffe8a0', shape: 4 }, jay: { en: 'J.', ur: '', bg: '#eceae4', fg: '#16181a', c2: '#16181a', shape: 2 }, shop: { en: 'J. Clothing', ur: '', bg: '#17191b', fg: '#ffffff', c2: '#ffffff', shape: 4 }, trust: { en: 'Built on Trust', ur: 'اعتماد', bg: '#8fb63e', fg: '#ffffff', c2: '#fff5c8', shape: 2 } },
  solid: [{ box: [-16.4, 16.4, -26.4, -1.3], y0: 0, y1: 34.4 }],
  near(F) { build(F, 0); }, middle(F) { build(F, 1); }, far(F) { build(F, 2); },
  lights: [{ u: -12.7, v: 0, d: -1.2, colour: 0xd8ffd8, power: .7, radius: 7 }, { u: -3, v: 0, d: -3, colour: 0xfff0d8, power: .9, radius: 9 }, { u: 8.5, v: 0, d: -.5, colour: 0xeaf4ff, power: .9, radius: 9 }],
};
