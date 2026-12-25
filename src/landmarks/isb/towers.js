// One Constitution Avenue, north 15216 and 15269 left: the two houses of flats with the bridge between them.
// Outline from the map (25.7 x 41.2 m each, 105 m high). The shape follows the builder's book and a street picture of September 2026:
// pale walls without windows, long blue strips of glass, and white frames at both ends that stand open above the roof.
import { L, mat, night } from '../../city/placekit.js';
const PALE = mat(L.PLASTER, 0xb9bfc4), WHITE = mat(L.PLASTER, 0xeceff0), DARK = mat(L.PLASTER, 0x4d6274), SLAB = mat(L.PLASTER, 0xdfe3e4), STONE = mat(L.STONE, 0xc9c4ba);
const FOOT = 9, ROOF = 103, FLOORS = 23, H = (ROOF - FOOT) / FLOORS, W = 12.85, D = 41.2;
const GLASS = mat(L.METAL, 0x6896b4), pane = (i, lod) => i * 7 % 9 < (lod ? 4 : 2) ? mat(L.OFFICE, 0x2f6fa3, night(.55, 1)) : GLASS; // lit rooms between dark ones
/** a strip of glass from floor to floor: every floor for itself beside the road, joined further away */
function strip(F, u0, u1, d, lod, seed) { const step = [1, 2, 8][lod]; for (let k = 0; k < FLOORS; k += step) { const e = Math.min(FLOORS, k + step); F.wall(u0, u1, FOOT + k * H + (lod ? .1 : .75), FOOT + e * H - .15, d, pane(k / step + seed, lod)); if (!lod) F.wall(u0, u1, FOOT + k * H - .15, FOOT + k * H + .75, d + .02, DARK); } }
/** one short end: the white frame with its balconies in the middle, a dark joint and a blank wall at each side */
function end(F, lod, seed) {
  for (const s of [-1, 1]) { F.box(s * 5.6 - .55, s * 5.6 + .55, 0, 112, -2.6, 1.4, WHITE, lod > 1 ? 'b' : ''); if (lod < 2) { const a = s < 0 ? -7.6 : 6.15, b = a + 1.45; strip(F, a, b, .03, lod, seed + 3); } }
  F.box(-5.05, 5.05, 110.8, 112, -2.6, 1.4, WHITE, 'lr'); strip(F, -5.05, 5.05, .04, lod, seed);
  if (lod > 1) return; for (let k = 0; k <= FLOORS; k += lod ? 2 : 1) { F.box(-5.05, 5.05, FOOT + k * H - .16, FOOT + k * H + .16, .05, 1.1, SLAB, 'blr'); if (!lod && k < FLOORS) F.box(k % 2 ? -5.05 : .4, k % 2 ? -.4 : 5.05, FOOT + k * H + .16, FOOT + k * H + 1.05, 1.02, 1.1, SLAB, 'lr'); }
}
function tower(F, lod, seed) {
  F.box(-W, W, 0, FOOT, -D, 0, STONE, 'u', 1, .7); F.box(-W, W, FOOT, ROOF, -D, 0, PALE, ''); F.box(-W + 3, W - 3, ROOF, ROOF + 3.4, -D + 9, -9, DARK, '');
  if (lod < 2) for (const s of [-1, 1]) F.box(s * (W - .15) - .15, s * (W - .15) + .15, ROOF, ROOF + 1.2, -D, 0, WHITE, '');
  end(F, lod, seed); end(F.sub(0, 0, -D, Math.PI), lod, seed + 1);
  for (const s of [-1, 1]) { const S = F.sub(s * W, 0, -D / 2, -s * Math.PI / 2); for (const [i, u] of [-12.4, -8.6, -3.2, 3.2, 8.6, 12.4].entries()) if (lod < 2 || i % 2) strip(S, u - (lod > 1 ? 1.6 : .8), u + (lod > 1 ? 1.6 : .8), .03, lod, seed + i); if (!lod) for (const u of [-10.5, 0, 10.5]) S.box(u - .5, u + .5, FOOT, ROOF - .3, 0, .5, PALE, ''); }
}
function pair(F, lod) {
  for (const s of [-1, 1]) tower(F.sub(s * 26.55, 0, 0), lod, s + 2);
  // the bridge with its restaurant, and the low mall between the towers
  F.box(-13.7, 13.7, 81, 88, -26, -15, WHITE, ''); for (const T of [F.sub(0, 0, -15), F.sub(0, 0, -26, Math.PI)]) T.wall(-13.4, 13.4, 82, 87, .03, mat(L.OFFICE, 0x2f6fa3, night(.8, 1)));
  F.box(-13.7, 13.7, 0, 12, -36, -5, STONE, 'u', 1, .7); if (lod < 2) for (const v of [.8, 6.6]) F.wall(-13, 13, v, v + 4.4, -4.97, mat(L.OFFICE, 0x6d8794, night(.7, 1)));
}
const out = 1.5;
export default [{ id: 'isbConstitution', at: { x: 3981.8, z: -12493.8, heading: 149.6 }, size: [80, 45, 112.6], up: 1.5, signs: {}, near(F) { pair(F.sub(0, 0, -out), 0); }, middle(F) { pair(F.sub(0, 0, -out), 1); }, far(F) { pair(F.sub(0, 0, -out), 2); }, lights: [{ u: -26, v: 0, d: 3, colour: 0xffe4b8, power: .9, radius: 12 }, { u: 26, v: 0, d: 3, colour: 0xffe4b8, power: .9, radius: 12 }] }];
