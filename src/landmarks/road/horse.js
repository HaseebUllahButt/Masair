// The green horse on the grass island before Rawal Chowk, north 12538, left. It turns its side to the rider who comes from the city, the head to the left.
// Shape and place from two street pictures of September 2026 (30 m apart). Length read as 6.4 m, thickness of the body is a guess.
import { L, mat, round } from './parts.js';
const GREEN = mat(L.LEAF, 0x47ab38), DARK = mat(L.LEAF, 0x2c5a34), TAIL = mat(L.LEAF, 0x2f9460), K = .01524;
/** a round body along points [x, y of the back, y of the belly, half thickness] read from the picture in dots */
function loft(F, S, n, m) {
  const C = S.map(([a, b, c, e, t]) => { const q = [(a + (b ?? a)) / 2, (c + e) / 2]; return { u: (q[0] - 435) * K, v: (357 - q[1]) * K, nu: (a - b) / 2 * K, nv: (e - c) / 2 * K, t }; });
  const P = (s, i) => { const a = i / n * 6.2832; return [s.u + s.nu * Math.cos(a), s.v + s.nv * Math.cos(a), Math.sin(a) * s.t]; };
  for (let k = 0; k + 1 < C.length; k++) for (let i = 0; i < n; i++) F.face([P(C[k], i), P(C[k], i + 1), P(C[k + 1], i + 1), P(C[k + 1], i)], m); for (const [s, o] of [[C[0], 1], [C.at(-1), -1]]) { const R = Array.from({ length: n }, (_, i) => P(s, i)); F.face(o > 0 ? R.reverse() : R, m); }
}
// each ring: x at the back line, x at the belly line, y of the back, y of the belly, half thickness in metres
const BODY = [[226, 246, 178, 188, .1], [222, 262, 150, 176, .17], [234, 276, 131, 166, .22], [268, 290, 121, 170, .24], [318, 312, 128, 196, .3], [350, 338, 152, 228, .4], [385, 362, 170, 262, .52], [430, 420, 177, 277, .58], [490, 490, 175, 267, .58], [548, 545, 169, 262, .54], [578, 574, 182, 240, .3]];
function build(F, lod) {
  loft(F, lod > 1 ? BODY.filter((_, i) => i % 3 === 0 || i === 10) : BODY, lod > 1 ? 4 : lod ? 6 : 12, GREEN);
  const leg = (x, s, k) => { const u = (x - 435) * K, r = lod > 1 ? 4 : lod ? 6 : 14; round(F, u + k, s * .33, [[.17, 0], [.15, .2], [.12, .5], [.15, .72]], r, DARK); round(F, u + k * .5, s * .33, [[.13, .55], [.15, .85], [.2, 1.3], [.27, 1.75]], r, DARK); if (!lod) F.box(u + k - .22, u + k + .17, 0, .16, s * .33 - .17, s * .33 + .17, DARK, 'u'); };
  for (const s of [-1, 1]) { leg(372, s, s * .06); leg(538, s, -s * .06); } loft(F, [[578, 582, 178, 196, .07], [602, 588, 200, 214, .12], [628, 604, 250, 262, .15], [645, 622, 300, 308, .12], [642, 630, 322, 324, .05]], lod ? 4 : 8, TAIL);
}
export default {
  id: 'greenHorse', at: { x: 4147.2, z: -9908, heading: 184 }, size: [6.8, 1.4, 3.7], signs: {},
  near(F) { build(F.sub(0, 0, -.7), 0); }, middle(F) { build(F.sub(0, 0, -.7), 1); }, far(F) { build(F.sub(0, 0, -.7), 2); },
  lights: [{ u: -1, v: 0, d: 1.6, colour: 0xd8ffd0, power: .6, radius: 6 }],
};
