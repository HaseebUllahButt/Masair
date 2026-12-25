// The green footbridge at Faizabad, north 8662: "Good Bye Rawalpindi" for those who leave. Shape from pictures of September 2026.
import { L, mat, WHITE } from './parts.js';
const GREEN = mat(L.METAL, 0x3f6b35), PALE = mat(L.METAL, 0x6f8f4a), DECK = mat(L.CONCRETE, 0x8b8980), STRIP = mat(L.METAL, 0x1f4a35, 40), BLUE = mat(L.METAL, 0x4fa9c4, 40), RUST = mat(L.SHEET, 0xa9886a);
const U0 = -23.2, U1 = 21.8, V = 6.6, TOP = 10.15, D0 = -2.8, WEST = [-22.9, -20.6], EAST = [19.25, 21.55], POSTS = [-19.7, 2, 18.8]; // the west end stands behind the service lane
/** stairs with one landing, between a and b */
function stairs(F, [a, b], lod) {
  const n = 12; const run = (d0, d1, v0, v1) => { const dir = Math.sign(d1 - d0);
    for (const u of [a, b - .12]) F.face([[u, v0 - .18, d0], [u, v1 - .18, d1], [u, v1 + .16, d1], [u, v0 + .16, d0]], GREEN), F.face([[u + .12, v0 + .16, d0], [u + .12, v1 + .16, d1], [u + .12, v1 - .18, d1], [u + .12, v0 - .18, d0]], GREEN);
    if (lod) { const q = [[a, v0, d0], [b, v0, d0], [b, v1, d1], [a, v1, d1]]; F.face(q, DECK); F.face(q.reverse(), DECK, .6); return; }
    for (let i = 0; i < n; i++) { const t = (i + .5) / n, v = v0 + (v1 - v0) * (i + 1) / n, d = d0 + (d1 - d0) * t; F.box(a, b, v - .06, v, d - .17, d + .17, DECK, 'lr'); }
    for (const u of [a + .06, b - .06]) { F.bar([u, v0 + 1, d0], [u, v1 + 1, d1], .035, PALE); F.fine(() => { for (let i = 0; i <= 5; i++) { const t = i / 5; F.bar([u, v0 + (v1 - v0) * t, d0 + (d1 - d0) * t], [u, v0 + (v1 - v0) * t + 1, d0 + (d1 - d0) * t], .025, PALE); } }); } void dir; };
  run(-12.2, -8.4, 0, 3.2); F.box(a, b, 3.1, 3.2, -8.4, -7, DECK, ''); run(-7, -2.8, 3.2, V); for (const u of [a + .1, b - .1]) for (const d of [-8.2, -7.1]) F.box(u - .08, u + .08, 0, 3.1, d - .08, d + .08, GREEN, 'tu');
}
function side(G, w, lod, keys) { // the long advert faces: G looks to the riders
  G.box(-w, w, V + .15, V + 2.35, -.06, 0, BLUE, 'b'); G.box(-w, w, V + 2.35, TOP - .1, -.06, .03, STRIP, 'b'); if (lod > 1) return;
  G.board(keys[0], -5.2, V + 2.36, 4.2, .03, 90); G.board(keys[1], -.6, V + 2.36, 4.2, .03, 90); G.board(keys[2], -w + .6, V + .2, 8.4, 0, 45); G.board(keys[3], -w / 2 + 1.9, V + .2, 8.4, 0, 45); G.board(keys[2], 7.4, V + .2, 8.4, 0, 45);
  if (!lod) G.fine(() => { for (let u = -w + .5; u < w; u += 3) { G.bar([u, TOP - .05, 0], [u, TOP + .35, .5], .02, PALE); G.box(u - .16, u + .16, TOP + .28, TOP + .36, .42, .6, mat(L.METAL, 0xf4f4ea, WHITE), ''); } });
}
function build(F, lod) {
  F.box(U0, U1, V - .22, V, D0, -.06, DECK, 'fb'); for (const d of [D0, -.2]) F.box(U0, U1, V - .55, V + .15, d, d + .14, GREEN, '');
  side(F.sub(-.7, 0, 0), 20.9, lod, ['bye', 'byeU', 'stile', 'tile']); side(F.sub(-.7, 0, D0, Math.PI), 20.9, lod, ['hello', 'helloU', 'buy', 'tile']);
  for (const u of POSTS) for (const d of [D0 + .35, -.55]) { F.tube(u, d, 0, V - .5, .2, .2, lod ? 5 : 10, GREEN, false); if (!lod) { F.box(u - .4, u + .4, 0, .3, d - .32, d + .32, mat(L.CONCRETE, 0xa8a296), 'u'); F.tube(u, d, .8, 1.9, .215, .215, 10, mat(L.METAL, 0xe0b62a), false); } }
  if (lod > 1) { for (const [a, b] of [WEST, EAST]) F.face([[a, 0, -12.2], [b, 0, -12.2], [b, V, D0], [a, V, D0]], GREEN); return; }
  for (const u of POSTS) F.box(u - .18, u + .18, V - .85, V - .5, D0, -.06, GREEN, 't');
  if (!lod) { F.plain(() => { const n = 20, w = (U1 - U0) / n; for (let i = 0; i < n; i++) { const a = U0 + i * w; F.bar([a, V - .5, D0 + .1], [a + w, V - .5, -.15], .035, PALE); F.bar([a, V - .5, D0 + .1], [a, V - .5, -.15], .04, GREEN); } }); F.fine(() => { for (let i = 0; i < 34; i++) { const u = U0 + .8 + i * 1.24; F.wall(u, u + .5, V - .9, V - .6, -.05, mat(L.CLOTH, [0x2d7a3f, 0xe8e4d6, 0xd0392d][i % 3])); } }); }
  for (const w of [WEST, EAST]) stairs(F, w, lod);
}
export default {
  id: 'goodbyeBridge', at: { x: 1865.0, z: -6888.2, heading: 203.7 }, size: [46.6, 13, 10.7],
  signs: { bye: { en: 'Good Bye Rawalpindi', ur: '', bg: '#1f4a35', fg: '#ffffff', c2: '#ffffff', shape: 4 }, byeU: { en: '', ur: 'خدا حافظ راولپنڈی', bg: '#1f4a35', fg: '#ffffff', c2: '#ffffff', shape: 4 }, hello: { en: 'Welcome to Rawalpindi', ur: '', bg: '#1f4a35', fg: '#ffffff', c2: '#ffffff', shape: 4 }, helloU: { en: '', ur: 'راولپنڈی میں خوش آمدید', bg: '#1f4a35', fg: '#ffffff', c2: '#ffffff', shape: 4 },
    stile: { en: 'Stile Emporium', ur: '', bg: '#4fa9c4', fg: '#14304a', c2: '#ffffff', shape: 4 }, tile: { en: 'Tiles & Sanitary', ur: 'ٹائل اور سینٹری', bg: '#e9f2f4', fg: '#1f5f86', c2: '#c43a2f', shape: 4 }, buy: { en: 'Buy on Instalments', ur: '', bg: '#a3222b', fg: '#ffffff', c2: '#ffe08a', shape: 4 } },
  near(F) { build(F.sub(0, 0, -.65), 0); }, middle(F) { build(F.sub(0, 0, -.65), 1); }, far(F) { build(F.sub(0, 0, -.65), 2); },
  solid: [{ box: [U0, U1, D0 - 1.3, 0], y0: V - .95, y1: 10.7 }, { box: [-22.95, -19.3, -12.9, -.6], y0: 0, y1: V }, { box: [18.4, 21.7, -12.9, -.6], y0: 0, y1: V }, { box: [1.55, 2.45, D0 - .65, -.6], y0: 0, y1: V }],
  lights: [{ u: -21, v: 0, d: -1.4, colour: 0xf0f4ff, power: .6, radius: 6 }, { u: 19, v: 0, d: -1.4, colour: 0xf0f4ff, power: .6, radius: 6 }],
};
