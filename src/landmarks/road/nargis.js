// Nargis Plaza with the Royal City Hotel, north 7852, right: red brick front that bulges a little, tall arched windows in grey frames, tile and light shops below.
// Shape from a place picture of January 2021. The street pictures of 2026 do not show it close, so later changes are not known.
import { L, mat, night, lit, ribbon, shelf } from './parts.js';
const BRICK = mat(L.BRICK, 0xb8472f), FRAME = mat(L.PLASTER, 0x5b6470), GLASS = 0xb9c4c6, TEAL = 0x3f7f74, CREAM = mat(L.PLASTER, 0xd8d0bf), STEP = mat(L.STONE, 0x8f877a), W = 8, TOP = 14.4, LOW = 7.6;
const bow = (u, k = 1) => -1.5 + 1.15 * k * (1 - (u / W) ** 2);
/** arched window on the bulging front: glass, half round head, grey frame */
function arch(F, c, w, v0, v1, tone, seed, lod) {
  const d = bow(c) + .06, r = w / 2, n = lod ? 4 : 10, P = (q, i) => { const t = Math.PI * i / n; return [c + Math.cos(t) * q, v1 + Math.sin(t) * q]; }, m = mat(L.OFFICE, tone, lit(seed, 2, .55));
  F.box(c - r - .22, c + r + .22, v0 - .2, v1, d - .5, d, FRAME, 'bu'); F.face([...Array.from({ length: n + 1 }, (_, i) => [...P(r + .22, i), d])], FRAME); F.wall(c - r, c + r, v0, v1, d + .02, m); F.face(Array.from({ length: n + 1 }, (_, i) => [...P(r, i), d + .02]), m); if (lod) return;
  F.fine(() => F.plain(() => { for (let k = 1; k < 4; k++) F.box(c - r, c + r, v0 + (v1 - v0) * k / 4 - .04, v0 + (v1 - v0) * k / 4 + .04, d + .02, d + .07, FRAME, 'blr'); F.box(c - .04, c + .04, v0, v1 + r, d + .02, d + .07, FRAME, 'btu'); }));
}
function build(F, lod) {
  const n = lod > 1 ? 2 : lod ? 4 : 12, L0 = Array.from({ length: n + 1 }, (_, i) => { const u = -W + 2 * W * i / n; return [u, bow(u)]; }), sm = mat(L.PLASTER, 0xa79f92);
  F.box(-W, W, 0, TOP, -16, -1.5, sm, 'fu', 1, .8); ribbon(F, L0, LOW, TOP, BRICK); shelf(F, L0, -1.6, TOP, FRAME); shelf(F, L0, -1.6, LOW, FRAME, true); ribbon(F, L0.map(([u, d]) => [u, d + .05]), LOW - .02, LOW + .25, FRAME); ribbon(F, L0.map(([u, d]) => [u, d + .05]), TOP - .18, TOP + .15, FRAME);
  F.wall(-W, W, 3.9, LOW, -1.48, BRICK); F.box(-6, 6, 4.6, 7.2, -1.7, -1.4, mat(L.OFFICE, 0xcdb58c, night(.5, 4)), 'b'); if (lod > 1) { F.wall(-W, W, .1, 3, -1.45, mat(L.FARSHOP, 0xffffff, 40)); F.box(-W, W, 2.9, 4, -1.5, -.6, FRAME, 'b'); for (const c of [-4.2, 0, 4.2]) F.wall(c - .9, c + .9, 8.4, 13, bow(c) + .03, mat(L.OFFICE, c ? GLASS : TEAL)); return; }
  arch(F, 0, 2.7, 8.5, 12.2, TEAL, 3, lod); for (const s of [-1, 1]) { arch(F, s * 3.9, 1.4, 8.5, 12.3, GLASS, 5 + s, lod); arch(F, s * 6.6, 1.35, 8.3, 9.9, GLASS, 9 + s, lod); F.box(s * 6.6 - .35, s * 6.6 + .35, 12.2, 12.9, bow(6.6) - .3, bow(6.6) + .08, FRAME, 'b'); F.wall(s * 6.6 - .22, s * 6.6 + .22, 12.33, 12.77, bow(6.6) + .09, mat(L.WINDOW, 0xffffff)); }
  F.board('hotel', -1.3, 10.2, 2.6, bow(0) + .16, 70); F.board('nargis', -1.7, 7.72, 3.4, bow(0) + .1, 25); F.box(-W, -3.4, 4.0, 4.75, -1.5, -.75, CREAM, ''); for (const s of [-1, 1]) F.wall(s * 7 - .3, s * 7 + .3, 5.6, 6.3, -1.44, mat(L.WINDOW, 0xffffff));
  const w = 2 * W / 3; for (let i = 0; i < 3; i++) { const a = -W + i * w; F.box(a + .1, a + w - .1, 2.85, 3.95, -1.5, -.55, FRAME, 'b'); F.board(['royal', 'tile', 'light'][i], a + w / 2 - 2.15, 2.87, 4.3, -.53, 80); if (i) F.wall(a + .3, a + w - .3, .15, 2.85, -1.46, mat([0, L.OFFICE, L.KITCHEN][i], i === 1 ? 0xa9a498 : 0xffffff, 85)); }
  for (let i = 0; i < 4; i++) { const u = -W + .22 + i * (2 * W - .44) / 3; F.box(u - .22, u + .22, 0, 3.95, -1.5, -.6, BRICK, 'tu', 1, .75); } F.wall(-W + .4, -W + w - .3, 0, 2.85, -1.47, mat(L.PLASTER, 0x4a3c30)); if (lod) return;
  for (let i = 0; i < 12; i++) F.box(-W + .5 + i * .3, -W + .8 + i * .3, 0, .22 * i + .22, -1.46, -.8, STEP, 'btu', 1, .7); for (const v of [.55, .9]) F.bar([-W + .5, .22 + v, -.82], [-W + 4.1, 2.64 + v * .3, -.82], .025, FRAME); for (let i = 0; i < 6; i++) F.bar([-W + .6 + i * .6, .22 + i * .44, -.82], [-W + .6 + i * .6, 1.1 + i * .38, -.82], .02, FRAME); F.box(1, 5, TOP, TOP + 2.6, -13, -8, sm, 'u'); F.fine(() => F.plain(() => { for (let i = 0; i < n; i++) { const [a, d] = L0[i]; F.box(a - .02, a + .02, TOP + .15, TOP + .7, d - .1, d - .06, FRAME, 'tu'); } }));
}
export default {
  id: 'nargisPlaza', at: { x: 1623.8, z: -6113.9, heading: 288.1 }, size: [16.6, 16.4, 17.2],
  signs: { hotel: { en: 'Royal City Hotel', ur: 'رائل سٹی ہوٹل', bg: '#3b4450', fg: '#e8d9a8', c2: '#e8d9a8', shape: 4 }, nargis: { en: 'Nargis Plaza', ur: '', bg: '#a8402b', fg: '#2c2a2c', c2: '#2c2a2c', shape: 4 }, royal: { en: 'Royal City Hotel', ur: 'رائل سٹی ہوٹل', bg: '#0f7f8c', fg: '#ffffff', c2: '#ffe08a', shape: 4 }, tile: { en: 'Tile House', ur: 'ٹائل ہاؤس', bg: '#2a2522', fg: '#e0b23a', c2: '#d8342c', shape: 4 }, light: { en: 'Lighting Studio', ur: 'لائٹس', bg: '#dfe6ea', fg: '#a8233a', c2: '#1f5f9a', shape: 4 } },
  near(F) { build(F, 0); }, middle(F) { build(F, 1); }, far(F) { build(F, 2); },
  lights: [-5, 0, 5].map(u => ({ u, v: 0, d: 1, colour: 0xfff0d8, power: .9, radius: 8 })),
};
