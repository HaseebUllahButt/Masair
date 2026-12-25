// Anjuman Faiz-ul-Islam at Faizabad, north 8597 to 8644, right: the long terracotta front with the white scalloped windows and the big gate.
// Shape from street pictures of April and September 2026.
import { L, mat, night, lit, WHITE } from './parts.js';
const TERRA = mat(L.PLASTER, 0xc9836c), DEEP = mat(L.PLASTER, 0xa9614d), TILE = mat(L.SHEET, 0xc47862), CREAM = mat(L.PLASTER, 0xece3d0), IRON = mat(L.JALI, 0x2f2a2b), DARK = mat(L.METAL, 0x221b18), BOARD = mat(L.METAL, 0x1f8f8d, 30);
const X0 = -23.5, GATE0 = 9.6, GATE1 = 19.6, LOW = 3.5, TOP = 7.2;
/** the upper floor: white frames that meet in points, a dark grille in each opening */
function scallops(F, u0, u1, n, lod) {
  const w = (u1 - u0) / n, v0 = LOW + .15, v1 = TOP - .35, m = (v0 + v1) / 2, d = -.35; F.wall(u0, u1, v0 - .15, v1 + .35, d - .75, mat(L.PLASTER, 0x7d4d40), .5, .6);
  for (let i = 0; i < n; i++) { const c = u0 + (i + .5) * w, a = w * .33, h = 1.0; F.wall(c - a, c + a, m - h, m + h, d - .7, IRON, .8); if (lod) { F.wall(c - w / 2, c - a, v0, v1, d, CREAM); F.wall(c + a, c + w / 2, v0, v1, d, CREAM); F.wall(c - a, c + a, m + h, v1, d, CREAM); F.wall(c - a, c + a, v0, m - h, d, CREAM); continue; }
    // six-sided hole: frame pieces round it, and its thickness
    const H = [[-a, 0], [-a * .55, h], [a * .55, h], [a, 0], [a * .55, -h], [-a * .55, -h]].map(([x, y]) => [c + x, m + y]), O = [[c - w / 2, m], [c - w / 2, v1], [c + w / 2, v1], [c + w / 2, m], [c + w / 2, v0], [c - w / 2, v0]];
    for (let k = 0; k < 6; k++) { const j = (k + 1) % 6; F.face([[...H[k], d], [...H[j], d], [...O[j], d], [...O[k], d]].map(([u, v, e]) => [u, v, e]), CREAM); F.face([[...H[j], d], [...H[k], d], [...H[k], d - .7], [...H[j], d - .7]], CREAM, .7); }
    F.face([[c - w / 2 - .12, v0, d + .02], [c - w / 2 + .12, v0, d + .02], [c - w / 2 + .3, m, d + .32], [c - w / 2, m, d + .34]], CREAM); F.face([[c - w / 2, m, d + .34], [c - w / 2 + .3, m, d + .32], [c - w / 2 + .12, v1, d + .02], [c - w / 2 - .12, v1, d + .02]], CREAM); F.face([[c - w / 2 - .12, v0, d + .02], [c - w / 2, m, d + .34], [c - w / 2 - .3, m, d + .32]], CREAM, .9); F.face([[c - w / 2, m, d + .34], [c - w / 2 - .12, v1, d + .02], [c - w / 2 - .3, m, d + .32]], CREAM, .9); }
}
function build(F, lod) {
  const E = -11; F.box(X0, GATE0, 0, LOW, E, -.35, lod > 1 ? TERRA : mat(L.STAIN, 0xc9836c), 'bu', 1, .75);
  if (lod > 1) { F.box(X0, GATE0, LOW, TOP, E, -.35, CREAM, 'u'); F.wall(X0 + .5, GATE0 - 5, 4.4, 6.4, -.33, IRON); } else { F.box(X0, GATE0, LOW, TOP, E, -1.15, TERRA, 'fu'); scallops(F, X0 + .3, GATE0 - 4.6, 9, lod); F.box(X0, GATE0, LOW - .12, LOW + .15, -.5, 0, DEEP, 'b'); F.box(GATE0 - 4.6, GATE0, LOW, TOP, -1.3, -.3, TERRA, 'bu'); }
  // sloping tile roof with a deep edge
  F.face([[X0 - .2, TOP, .0], [GATE0, TOP, .0], [GATE0, TOP + 1.2, -3], [X0 - .2, TOP + 1.2, -3]], TILE); F.box(X0 - .2, GATE0, TOP - .22, TOP, -1.2, 0, DEEP, 'bt'); F.face([[X0 - .2, TOP + 1.2, -3], [GATE0, TOP + 1.2, -3], [GATE0, TOP + .2, E], [X0 - .2, TOP + .2, E]], mat(L.CONCRETE, 0xa99a8b));
  // the gate: two broad piers, a dark way through, a low gable of tiles
  const g0 = GATE0, g1 = GATE1, m = (g0 + g1) / 2, GT = 7.6; F.box(g0, g0 + 1.5, 0, GT, -7, -.05, mat(L.BRICK, 0xc07a66), 'u', 1, .75); F.box(g1 - 1.5, g1, 0, GT, -7, -.05, mat(L.BRICK, 0xc07a66), 'u', 1, .75); F.box(g0 + 1.5, g1 - 1.5, 4.9, GT, -7, -.25, TERRA, ''); F.wall(g0 + 1.5, g1 - 1.5, 0, 4.9, -6.8, DARK, .5);
  F.face([[g0 - .5, GT, 0], [g1 + .5, GT, 0], [m, GT + 1.5, 0]], TERRA); F.face([[g1 + .5, GT, 0], [g1 + .5, GT, -7.4], [m, GT + 1.5, -7.4], [m, GT + 1.5, 0]], TILE); F.face([[g0 - .5, GT, -7.4], [g0 - .5, GT, 0], [m, GT + 1.5, 0], [m, GT + 1.5, -7.4]], TILE); if (lod < 2) F.box(g0 - .5, g1 + .5, GT - .14, GT + .03, -7.4, 0, DEEP, 't'); if (lod > 1) return;
  F.box(g1, 23.5, 0, 5.6, -9, -.6, mat(L.STAIN, 0xc9836c), 'u', 1, .75); F.box(g1, 23.7, 5.6, 5.85, -9.2, -.3, DEEP, 'u'); F.board('arch', m - 3.1, 5.35, 6.2, -.24, 40); F.board('name', GATE0 - 4.4, 5.0, 4.2, -.28, 40); F.board('est', X0 + 10.5, 1.3, 6.4, -.33, 40); F.board('green', GATE0 - 4.4, 2.0, 4.0, -.33, 40); F.board('small', X0 + 5, 1.75, 4, -.33, 30);
  if (lod) return;
  F.box(X0, GATE0, .0, .45, -.4, -.2, mat(L.CONCRETE, 0x9a8b80), 'bu', 1, .7); for (const u of [g0 + 1.5, g1 - 1.5]) F.box(u - .12, u + .12, 0, 4.9, -.35, -.02, DEEP, 'btu'); for (const s of [-1, 1]) { const u = m + s * 3.45; F.box(Math.min(u, u - s * 2.4), Math.max(u, u - s * 2.4), .15, 3.1, -5.2, -5.1, mat(L.GRILLE, 0x35504a, night(0, 1)), ''); }
  for (let i = 0; i < 4; i++) F.box(g1 + .5 + i * .95, g1 + 1.1 + i * .95, 2.2, 3.9, -.62, -.55, mat(L.JALI, 0x3a2f2c), 'b');
  F.fine(() => { for (let i = 0; i < 14; i++) { const u = X0 + 1 + i * .62; F.box(u, u + .04, 0, .85, .42, .46, mat(L.METAL, 0x3c5a44), 'u'); } F.box(X0 + 1, X0 + 9.2, .8, .85, .42, .46, mat(L.METAL, 0x3c5a44), ''); for (let u = X0 + 1.4; u < GATE0 - 5; u += 3) F.box(u - .1, u + .1, TOP - .4, TOP - .25, -.3, -.1, mat(L.METAL, 0xfff0d0, WHITE), 't'); });
}
export default {
  id: 'faizUlIslam', at: { x: 1871.4, z: -6843.3, heading: 292.2 }, size: [48.4, 11.6, 9.3],
  signs: { name: { en: 'Anjuman Faiz-ul-Islam', ur: '', bg: '#c9836c', fg: '#4a231a', c2: '#4a231a', shape: 4 }, arch: { en: '', ur: 'انجمن فیض الاسلام', bg: '#c9836c', fg: '#40201a', c2: '#40201a', shape: 4 }, est: { en: 'Since 1943', ur: 'فیض الاسلام کمپلیکس', bg: '#1f8f8d', fg: '#ffffff', c2: '#ffffff', shape: 4 }, green: { en: 'Faizabad', ur: 'فیض آباد', bg: '#1f8f8d', fg: '#ffffff', c2: '#ffffff', shape: 4 }, small: { en: 'Faiz-ul-Islam School', ur: '', bg: '#1f3f7a', fg: '#ffffff', c2: '#ffd95a', shape: 4 } },
  solid: [{ box: [-23.8, 23.8, -11.6, -.1], y0: 0, y1: 9.3 }],
  near(F) { build(F.sub(0, 0, -.5), 0); }, middle(F) { build(F.sub(0, 0, -.5), 1); }, far(F) { build(F.sub(0, 0, -.5), 2); },
  lights: [-18, -7, 14.6].map(u => ({ u, v: 0, d: 1.5, colour: 0xffd8a8, power: .8, radius: 8 })),
};
