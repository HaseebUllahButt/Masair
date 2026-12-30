// Murree Road beside the jewellers, left: the unfinished house at north 4212 to 4223 (ride film f090) and the red and white radio mast on the low roofs near north 4310 (f089 to f092).
// Number of floors and the look are read from the film. The depth, the back and the exact height of the mast are estimated.
import { L, mat, roll } from './parts.js';
const RAW = mat(L.CONCRETE, 0x9a958a), DARK = mat(L.STAIN, 0x6d675d), SHUT = mat(L.SHUTTER, 0x6b5648), BACK = mat(L.CONCRETE, 0x5f5b54), CLOTH = mat(L.CLOTH, 0x8f9aa0), STEEL = mat(L.METAL, 0x6e6a63);
/** two dark lower floors, then three open floors: slabs that stand out, columns, nothing between them */
function open(F, lod) {
  const W = 5.55, D = -15.8, H = 3.4, N = 5, n = 3, G = 3.7, top = f => G + (f - 1) * H; // top of floor f
  F.box(-W, W, 0, G, D, -1.2, DARK, 'u', 1, .8); F.box(-W, W, G - .3, G, -1.2, .9, RAW, ''); F.box(-W, W, G, G + H, D, -.5, DARK, 'u', 1, .85); F.box(-W, W, G, G + 1.3, -.5, .75, DARK, 'b');
  for (let f = 2; f <= N; f++) F.box(-W - .1, W + .1, top(f) - .26, top(f), D, f === N ? .5 : .95, RAW, '');
  const cols = lod > 1 ? 1 : n, rows = lod > 1 ? [-.5] : [-.5, D / 2, D + .4]; for (let i = 0; i <= cols; i++) for (const d of rows) { const u = -W + .3 + (2 * W - .6) * i / cols; F.box(u - .22, u + .22, top(2), top(N) - .26, d - .22, d + .22, RAW, 'tu', .95, .8); }
  F.box(-W, W, top(2), top(N) - .26, D - .02, D + .14, BACK, 'u', .6); if (lod > 1) { F.wall(-W + .2, W - .2, .1, G - .5, -1.18, SHUT, .8); return; }
  const w = (2 * W - .5) / n; for (let i = 0; i < n; i++) { const a = -W + .25 + i * w; F.wall(a + .15, a + w - .15, .08, G - .6, -1.16, SHUT, .8, .65); if (i !== 1) F.wall(a + .5, a + w - .5, G + 1.4, G + H - .5, -.48, BACK, .6); }
  for (let f = 2; f < N; f++) for (let i = 0; i < n; i++) if (roll(f, i) > .72) F.box(-W + .3 + i * w + .3, -W + i * w + w - .2, top(f), top(f) + 1.1, -.66, -.48, mat(L.BRICK, 0x9c8674), 'u');
  if (lod) return; F.fine(() => { F.face([[1.2, top(3) + 1.1, .98], [3.6, top(3) + .9, .98], [3.4, top(3) - 1.1, 1.02], [1.5, top(3) - .8, 1.02]], CLOTH); for (let i = 0; i < 8; i++) { const u = -W + .3 + (i >> 1) * (2 * W - .6) / 3 + (i % 2 ? .12 : -.12); F.bar([u, top(N), -.5], [u + .04, top(N) + 1, -.48], .02, mat(L.METAL, 0x7a4a34)); } });
}
const RED = mat(L.METAL, 0xb23a32), WHITE = mat(L.METAL, 0xdcdad2), PLATE = mat(L.METAL, 0xe6e6e2);
/** the mast: seven parts, red and white in turn, wide at its foot; long white antennas and round dishes near the top. v0 = the roof below it */
function radio(F, lod) {
  const v0 = 7.6, v1 = 25, n = 7, at = k => .95 - .62 * k / n, y = k => v0 + (v1 - v0) * k / n, C = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
  for (let k = 0; k < n; k++) { const m = k % 2 ? WHITE : RED, a = at(k), b = at(k + 1); for (let i = 0; i < 4; i++) { const [p, q] = [C[i], C[(i + 1) % 4]]; F.bar([p[0] * a, y(k), -1.2 + p[1] * a], [p[0] * b, y(k + 1), -1.2 + p[1] * b], .07, m); if (lod > 1) continue; F.bar([p[0] * a, y(k), -1.2 + p[1] * a], [q[0] * b, y(k + 1), -1.2 + q[1] * b], .04, m); F.bar([p[0] * b, y(k + 1), -1.2 + p[1] * b], [q[0] * b, y(k + 1), -1.2 + q[1] * b], .04, m); } }
  for (const [h, u, d] of [[24, .6, -.9], [24, -.6, -1.5], [23.6, .1, -.55], [21, .7, -1.4], [20.6, -.7, -.8]]) F.box(u - .14, u + .14, h - 1.1, h + .9, d - .08, d + .08, PLATE, ''); if (lod > 1) return;
  for (const [v, u, d, r] of [[18.4, .75, -.6, .42], [17.2, -.8, -.7, .34], [15.4, .9, -.9, .3]]) F.tube(u, d, v - .16, v + .16, r, r, lod ? 6 : 10, PLATE);
  F.box(-1.15, 1.15, v0 - .1, v0 + .12, -2.35, -.05, STEEL, '');
}
const forms = fn => ({ near: F => fn(F, 0), middle: F => fn(F, 1), far: F => fn(F, 2) });
export default [
  { id: 'openFrame', at: { x: 293.95, z: -2740.95, heading: 117.5 }, size: [11.4, 16.9, 18.4], signs: {}, ...forms((F, lod) => open(F.sub(0, 0, -.96, 0), lod)), solid: [{ box: [-5.65, 5.65, -16.8, 0], y0: 0, y1: 18.4 }], replaces: ['i0-4221'] },
  { id: 'radioMast', at: { x: 330.6, z: -2824.6, heading: 117.5 }, size: [2.4, 2.4, 25], signs: {}, ...forms(radio), solid: [{ box: [-1.1, 1.1, -2.3, -.1], y0: 7.6, y1: 25 }] },
];
