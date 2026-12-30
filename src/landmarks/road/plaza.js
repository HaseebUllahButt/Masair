// The open concrete shop plaza beside the education office, north 2375, left: bare frame, shops with green boards on two floors, an outside stair.
// Shape from street pictures of August 2026, the names on the boards from the ride film of November 2026 (f006, f007). The far (south) end is not in the pictures, so the width is a guess.
import { L, mat, fence, shops } from './parts.js';
const CON = mat(L.CONCRETE, 0x9d9b95), OLD = mat(L.STAIN, 0x8b8983), GREEN = 0x1f7a45, RAIL = mat(L.METAL, 0xb8bcbb), DARK = mat(L.PLASTER, 0x37383a), W = 12, FL = [0, 3.7, 7.1, 10.4], TOP = 13.6;
function build(F, lod) {
  F.box(-W, W, 0, FL[3], -17, -3.2, OLD, lod > 1 ? 'u' : 'u', 1, .8); const bays = lod > 1 ? 1 : 6, w = 2 * W / bays;
  for (const v of FL.slice(1)) F.box(-W - .3, W + .3, v - .3, v, lod > 1 ? -4 : -17.2, 0, CON, lod ? 'd' : ''); if (lod > 1) { F.wall(-W, W, .2, 3.3, -3.1, mat(L.FARSHOP, 0xffffff, 35)); F.box(-W, W, 2.7, 3.6, -.4, .05, mat(L.METAL, GREEN, 40), 'b'); F.box(-W, W, TOP - .3, TOP, -14, -2, CON, ''); return; }
  for (let i = 0; i <= bays; i++) { const u = -W + i * w; F.box(u - .2, u + .2, 0, FL[3], -.55, -.1, CON, 'tu', 1, .8); if (i < 5) for (const d of lod ? [-1.5] : [-1.5, -8, -14]) F.box(u - .18, u + .18, FL[3], TOP - .3, d - .2, d + .2, CON, 'tu'); }
  F.box(-W - .3, W - 3.6, TOP - .3, TOP, -15, -1, CON, ''); if (!lod) F.fine(() => { for (let i = 0; i < 5; i++) for (const d of [-1.5, -8, -14]) for (const e of [-.12, .12]) F.box(-W + i * w + e - .015, -W + i * w + e + .015, TOP, TOP + .8, d - .015, d + .015, mat(L.METAL, 0x6b4a38), 'tu'); });
  for (let k = 0; k < 2; k++) shops(F, -W + .2, W - .2, FL[k] + .02, FL[k] + 2.7, FL[k] + 2.95, -3.15, -1.75, [[L.TOOLS, 0, L.POSTERS, L.TOOLS, L.ROLLS, L.PHONES], [L.ROLLS, L.TOOLS, L.PHONES, 0, L.TOOLS, L.POSTERS]][k], [0x37383a, 0x2c4a3a], { lod, seed: k + 5 });
  for (let i = 0; i < bays; i++) F.wall(-W + i * w + .3, -W + (i + 1) * w - .3, FL[2] + .1, FL[2] + 2.9, -3.15, i % 3 ? DARK : mat(L.WINDOW, 0xffffff));
  F.box(-W - .1, W + .1, 2.75, 3.75, -.1, .08, mat(L.METAL, GREEN, 45), 'b'); F.box(-W + 4, W - 4, 6.0, 7.05, -.1, .08, mat(L.METAL, 0x2a8a50, 45), 'b'); F.board('spares', -W + 1, 2.78, 4.6, .1, 70); F.board('bikes', -W + 9, 2.78, 4.6, .1, 70); F.board('covers', W - 6.6, 2.78, 4.6, .1, 70); F.board('sound', -3.6, 6.03, 4.4, .1, 70);
  for (const v of FL.slice(1, 3)) if (!lod) fence(F.sub(0, v, -.12), -W + .2, W - 3.4, 0, 1, RAIL); else F.box(-W, W - 3.4, v + .85, v + .95, -.15, -.1, RAIL, '');
  if (lod) return; const n = 14; for (const [k, d] of [[1, -1.1], [2, -1.1]]) for (let i = 0; i < n; i++) { const v = FL[k] + (i + 1) * (FL[k + 1] - FL[k]) / n, u = W - .3 - i * .22; F.box(u - .22, u, v - .1, v, d - .9, d, CON, ''); }
  F.fine(() => { for (let i = 0; i < 4; i++) F.box(-W + 2 + i * 5.2, -W + 3 + i * 5.2, FL[2] + .5, FL[2] + 1.2, -.1, .25, mat(L.METAL, 0xd9d8d0), 'b'); });
}
export default {
  id: 'sparesPlaza', at: { x: 24.7, z: -964.3, heading: 83.3 }, size: [24.8, 17.6, 14.5],
  signs: { spares: { en: '', ur: 'ندیم آٹوز', bg: '#17584a', fg: '#ffffff', c2: '#ffe08a', shape: 4 }, bikes: { en: '', ur: 'ابوبکر آٹوز', bg: '#17584a', fg: '#ffffff', c2: '#c9f29a', shape: 4 }, covers: { en: 'MS', ur: 'ایم ایس آٹوز', bg: '#17584a', fg: '#ffffff', c2: '#ffffff', shape: 4 }, sound: { en: 'AL-FAZAL', ur: '', bg: '#3a4a44', fg: '#ffffff', c2: '#ffe08a', shape: 4 } },
  near(F) { build(F.sub(0, 0, -.3), 0); }, middle(F) { build(F.sub(0, 0, -.3), 1); }, far(F) { build(F.sub(0, 0, -.3), 2); },
  lights: [-8, 0, 8].map(u => ({ u, v: 0, d: 1.2, colour: 0xeaf4ff, power: .8, radius: 8 })),
};
