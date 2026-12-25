// The long green steel footbridge at north 11300. Shape from two street pictures of April 2026: a thin deck that rises a little to the middle, close rails, no roof, stairs at both ends.
import { L, mat } from '../../city/placekit.js';
const GREEN = mat(L.METAL, 0x3d5a4a), PALE = mat(L.METAL, 0x5c7a66), DECK = mat(L.CONCRETE, 0x8d8a82), W = 21.5, D0 = -2.6, rise = u => 5.9 + .75 * (1 - (u / W) ** 2);
function build(F, lod) {
  const n = lod > 1 ? 4 : lod ? 8 : 16; for (let i = 0; i < n; i++) {
    const a = -W + 2 * W * i / n, b = -W + 2 * W * (i + 1) / n, p = rise(a), q = rise(b);
    for (const [d, s] of [[0, 1], [D0, -1]]) for (const [lo, hi, m] of [[-.5, .02, GREEN], [1.02, 1.12, PALE]]) { const f = [[a, p + lo, d], [b, q + lo, d], [b, q + hi, d], [a, p + hi, d]]; F.face(f, m); F.face(f.map(([u, v, e]) => [u, v, e - .05 * s]).reverse(), m, .8); void s; }
    F.face([[a, p, 0], [b, q, 0], [b, q, D0], [a, p, D0]], DECK); F.face([[a, p - .32, D0], [b, q - .32, D0], [b, q - .32, 0], [a, p - .32, 0]], GREEN, .6);
    if (lod < 2) F.plain(() => { const k = lod ? 4 : 9; for (let j = 0; j < k; j++) { const u = a + (b - a) * j / k, v = rise(u); for (const d of [-.02, D0 + .02]) F.wall(u - .03, u + .03, v, v + 1.05, d, PALE); for (const d of [-.03, D0 + .01]) F.face([[u + .03, v, d], [u - .03, v, d], [u - .03, v + 1.05, d], [u + .03, v + 1.05, d]], PALE); } });
  }
  for (const u of [-W + 1.6, 0, W - 1.6]) { for (const d of [-.5, D0 + .5]) F.tube(u, d, 0, rise(u) - .4, .19, .17, lod ? 5 : 10, GREEN, false); F.box(u - .16, u + .16, rise(u) - .75, rise(u) - .4, D0, 0, GREEN, 't'); }
  for (const s of [-1, 1]) { const a = s * (W - 2.1), b = s * W, u0 = Math.min(a, b), u1 = Math.max(a, b), top = rise(W); // stairs along the road, away from the viewer, one landing
    for (const [d0, d1, v0, v1] of [[-12.6, -8.6, 0, top / 2], [-7.2, D0, top / 2, top]]) { if (!lod) for (let i = 0; i < 12; i++) { const v = v0 + (v1 - v0) * (i + 1) / 12, d = d0 + (d1 - d0) * (i + .5) / 12; F.box(u0, u1, v - .05, v, d - .18, d + .18, DECK, 'lr'); } else { const f = [[u0, v0, d0], [u1, v0, d0], [u1, v1, d1], [u0, v1, d1]]; F.face(f, DECK, .7); F.face(f.slice().reverse(), DECK); }
      for (const u of [u0, u1]) { F.bar([u, v0 + 1, d0], [u, v1 + 1, d1], .04, PALE); F.bar([u, v0 - .05, d0], [u, v1 - .05, d1], .1, GREEN); if (!lod) for (let i = 0; i <= 6; i++) F.bar([u, v0 + (v1 - v0) * i / 6, d0 + (d1 - d0) * i / 6], [u, v0 + (v1 - v0) * i / 6 + 1, d0 + (d1 - d0) * i / 6], .022, PALE); } }
    F.box(u0, u1, top / 2 - .12, top / 2, -8.6, -7.2, DECK, ''); if (lod < 2) for (const u of [u0 + .1, u1 - .1]) F.box(u - .07, u + .07, 0, top / 2 - .1, -8.3, -8.16, GREEN, 'tu');
  }
}
export default {
  id: 'isbFootbridge', at: { x: 3370.3, z: -8976, heading: 236 }, size: [2 * W + .5, 13, 7.9], signs: {}, near(F) { build(F, 0); }, middle(F) { build(F, 1); }, far(F) { build(F, 2); },
  solid: [{ box: [-W, W, D0 - .1, .05], y0: 5.3, y1: 7.8 }, ...[-1, 1].map(s => ({ box: [Math.min(s * W, s * (W - 2.3)), Math.max(s * W, s * (W - 2.3)), -12.9, 0], y0: 0, y1: 7 })), { box: [-.3, .3, D0, 0], y0: 0, y1: 6 }],
};
