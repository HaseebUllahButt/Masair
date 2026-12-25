// The covered footbridge under the Metro deck: white steel with crosses, a red roof, a red stair tower on each footway.
import { L, mat, night } from '../../city/placekit.js';
const WHITE = mat(L.METAL, 0xe9e9e6), RED = mat(L.PANEL, 0xb52a30), TIN = mat(L.SHEET, 0xc0353a), DECK = mat(L.CONCRETE, 0x8f8b85), V = 5.4, TOP = 7.6, W = 1.3; // floor, roof edge, half width
/** a span along u: floor, rails, crossed bars, roof */
function span(F, u0, u1, lod) {
  F.box(u0, u1, V - .3, V, -W, W, DECK, ''); for (const s of [-1, 1]) { const d = s * W; F.box(u0, u1, V, V + .14, d - .06, d + .06, WHITE, ''); F.box(u0, u1, V + 1.7, V + 1.84, d - .06, d + .06, WHITE, '');
    const n = Math.round((u1 - u0) / (lod ? 4 : 1.9)), w = (u1 - u0) / n; for (let i = 0; i <= n; i++) F.box(u0 + i * w - .05, u0 + i * w + .05, V, TOP, d - .05, d + .05, WHITE, 'tu');
    F.plain(() => { for (let i = 0; i < n; i++) { const a = u0 + i * w, z = a + w; F.bar([a, V + .14, d], [z, V + 1.7, d], .045, WHITE); F.bar([a, V + 1.7, d], [z, V + .14, d], .045, WHITE); } }); }
  F.box(u0 - .1, u1 + .1, TOP - .62, TOP, W, W + .08, TIN, ''); F.box(u0 - .1, u1 + .1, TOP - .62, TOP, -W - .08, -W, TIN, ''); F.box(u0 - .1, u1 + .1, TOP, TOP + .1, -W - .1, W + .1, TIN, ''); if (!lod) F.plain(() => { for (let u = u0 + 2; u < u1; u += 4) F.box(u - .5, u + .5, TOP - .1, TOP - .04, -.08, .08, mat(L.METAL, 0xf4f8ff, night(1, 4)), 't'); });
}
/** the way down. It runs along the road, from the tower at d0 to d1 */
function stairs(F, u, d0, d1, lod) { const s = Math.sign(d1 - d0), n = lod ? 1 : 28, h = V / n, run = (d1 - d0) / n; if (!lod) for (let i = 0; i < n; i++) { const a = d0 + run * i, b = a + run; F.box(u - 1.1, u + 1.1, V - h * (i + 1) - .14, V - h * i - .06, Math.min(a, b), Math.max(a, b), DECK, ''); }
  for (const e of [-1.12, 1.12]) { F.bar([u + e, V - .1, d0], [u + e, .05, d1], .1, WHITE); F.bar([u + e, V + 1, d0], [u + e, 1.1, d1], .05, WHITE); F.bar([u + e, V + 2.35, d0], [u + e, 2.45, d1], .05, WHITE); if (!lod) for (let i = 0; i <= 6; i++) { const d = d0 + (d1 - d0) * i / 6, v = V * (1 - i / 6); F.bar([u + e, v, d], [u + e, v + 2.4, d], .045, WHITE); } if (e > 0) for (const k of [.3, .62]) { const d = d0 + (d1 - d0) * k; F.box(u - .14, u + .14, 0, V * (1 - k) - .1, d - .14, d + .14, WHITE, 'tu'); } }
  const P = [[u - 1.3, V + 2.45, d0], [u + 1.3, V + 2.45, d0], [u + 1.3, 2.5, d1], [u - 1.3, 2.5, d1]]; F.face(s < 0 ? P : P.slice().reverse(), TIN); F.face((s < 0 ? P.slice().reverse() : P).map(p => [p[0], p[1] - .05, p[2]]), TIN); }
function tower(F, u, lod) { F.box(u - 1.5, u + 1.5, V - .3, TOP + .3, -1.5, 1.5, RED, 'u'); for (const a of [-1.3, 1.3]) for (const b of [-1.3, 1.3]) F.box(u + a - .14, u + a + .14, 0, V - .3, b - .14, b + .14, WHITE, 'tu'); if (!lod) for (const e of [-1.51, 1.51]) F.plain(() => { F.box(u - 1, u + 1, V + .5, V + 1.6, e - .02, e + .02, mat(L.METAL, 0x3c1618), ''); for (const k of [-1, 1]) F.bar([u - k, V + .5, e * 1.02], [u + k, V + 1.6, e * 1.02], .04, WHITE); }); }
// u crosses both roads from west to east, seen by a rider who comes from the Mall. u 0 = middle of the northbound road at north 342. The west tower shares the Metro stair that starts at north 346.
// Kerbs: u -4.8 and 19. Metro columns stand at north 337 and 376, its deck hangs 8.5 m over the road here.
const UW = -8.6, UE = 23.6, B = -2; // the middle of the span behind the front line. The east stairs run north, beside those of the Metro
const draw = lod => F0 => { const F = F0.sub(0, 0, B); if (lod > 1) { F.box(UW, UE, V - .3, V, -W, W, DECK, ''); F.box(UW, UE, TOP - .6, TOP, -W, W, TIN, ''); for (const u of [UW, UE]) { F.box(u - 1.5, u + 1.5, V, TOP + .3, -1.5, 1.5, RED, 'u'); F.box(u - .3, u + .3, 0, V, -.3, .3, WHITE, 'tu'); } return; }
  span(F, UW + 1.5, UE - 1.5, lod); tower(F, UW, lod); tower(F, UE, lod); stairs(F, UE, -1.6, -17.4, lod); };
export default [{ id: 'saddarFootbridge', at: { x: -864.8, z: 726.1, heading: 223.4 }, size: [51, 20, 8.2], signs: {},
  solid: [{ box: [UW + 1.5, UE - 1.5, B - 1.45, B + 1.45], y0: 5.05, y1: 7.8 }, ...[UW, UE].map(u => ({ box: [u - 1.55, u + 1.55, B - 1.55, B + 1.55], y0: 0, y1: 8 })), { box: [UE - 1.35, UE + 1.35, B - 9, B - 1.5], y0: 0, y1: 8 }, { box: [UE - 1.35, UE + 1.35, B - 17.8, B - 9], y0: 0, y1: 5.7 }],
  room: [[UW - 5, UW + 2.6, -16, 5], [UE - 2.6, UE + 4, -18, 2]], // no poles or wires at the towers and stairs
  near: draw(0), middle: draw(1), far: draw(2), lights: [UW, UE].map(u => ({ u, d: B, colour: 0xeaf2ff, power: 1, radius: 7 })) }];
