// Bushes for the walls and banks of Murree Road: round shapes with loose leaves on them.
import { L, mat } from '../../city/placekit.js';
import { round } from '../road/parts.js';
const P = (l, c, g) => mat(l, c, g);
export const LEAVES = [0x58773c, 0x6c8c46, 0x4c6c38, 0x7a8a50];
/** a round bush with loose leaves on it: foot v, height h */
export function bush(F, lod, i, u, d, v, r, h, tint = LEAVES) {
  const m = P(L.LEAF, tint[(i * 3 + 7) % tint.length]); round(F, u, d, [[r * .8, v], [r, v + h * .45], [r * .72, v + h * .85], [.03, v + h]], lod > 1 ? 4 : lod ? 5 : 8, m);
  if (!lod) F.fine(() => { for (let k = 0; k < 11; k++) { const g = k * 2.4 + i, q = r * (.3 + k % 4 * .24), x = u + Math.cos(g) * q, z = d + Math.sin(g) * q, y = v + h * (1.03 - (k % 4) * .17), w = .1 + r * .07; F.face([[x - w, y - w, z], [x + w, y - w, z], [x + w * .7 + Math.cos(g) * w, y + w * .6, z + .06], [x - w * .5 + Math.cos(g) * w, y + w * (1 + k % 2 * .5), z + .03]], m); } });
}
const DRY = [0x76854a, 0x687c42, 0x8f8e56];
/** weeds and small bushes at the foot of a wall: each is three small ones side by side */
export const weeds = (F, lod, list, d = .05) => { if (lod < 2) list.forEach(([u, r], i) => { for (const [x, k] of lod ? [[0, 1]] : [[0, .75], [-.8, .5], [.75, .58]]) bush(F, lod, i + (x > 0) + 2 * (x < 0), u + x * r, d, 0, Math.min(.5, r * k), r * k * 1.5, DRY); }); };
/** the dense green behind a wall: it fills the gaps between the trees and hangs over the coping */
export const green = (F, lod, a, z, v, h, d = -1.75) => { if (lod > 1) { F.box(a, z, v - .5, v + h * .7, d - 1.2, d + .7, P(L.LEAF, LEAVES[2]), ''); return; } let i = 0; for (let u = a + 1.2; u < z - 1; i++) { const q = Math.sin(i * 5.3 + a) * .5 + .5, r = 1.15 + q * .5; bush(F, lod, i, Math.max(a + r + .2, Math.min(u, z - r - .2)), d - q * .4, v - .5, r, h * (.62 + .38 * (Math.sin(i * 2.9 + z) * .5 + .5)) + .5); u += r * (lod ? 1.75 : 1.35); } };
