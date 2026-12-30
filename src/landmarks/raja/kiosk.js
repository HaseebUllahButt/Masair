// Before the old corner house at the Dingi Khoi end of Raja Bazaar, outside the gate: a brown box of wooden slats on a concrete foot, turned to the crossing, and a tall steel cabinet of the power lines
// beside the last arch. Read from the street picture n2 of August 2026, good to about half a metre.
import { L, mat } from '../road/parts.js';
import { A, T, N } from './bays.js';
const FOOT = mat(L.CONCRETE, 0xa39a8c), SLATS = mat(L.WOOD, 0x80584a), GAP = mat(L.METAL, 0x3c2620), STEEL = mat(L.METAL, 0xa9a698), DOOR = mat(L.PANEL, 0x8f938a), DARK = mat(L.METAL, 0x3b3f3c);
const s = 366.9, n = 12.4;
function draw(F, lod) {
  const K = F.sub(.5, 0, -1.4, Math.PI / 4), w = 1, d = .8, top = 2.85, step = lod ? .5 : .15; K.box(-w - .05, w + .05, 0, .85, -d - .05, d + .05, FOOT, 'u', 1, .7); K.box(-w + .05, w - .05, .85, top, -d + .05, d - .05, lod > 1 ? SLATS : GAP, 'u');
  const C = F.sub(-1.5, 0, -4.1); C.box(-.55, .55, 0, .45, -.45, .45, FOOT, 'u', 1, .7); C.box(-.5, .5, .45, 3, -.4, .4, STEEL, 'u', 1, .85); C.box(-.6, .6, 3, 3.1, -.5, .5, STEEL, ''); if (lod > 1) return;
  for (let v = .88; v < top - .04; v += step) K.box(-w, w, v, v + step * .66, -d, d, SLATS, lod ? 'u' : ''); for (const x of [-w, w]) for (const z of [-d, d]) K.box(x - .04, x + .04, .85, top + .03, z - .04, z + .04, SLATS, 'u');
  if (lod) return; F.fine(() => { for (const t of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) { const G = C.sub(0, 0, 0, t), a = t % Math.PI ? .4 : .5, z = t % Math.PI ? .5 : .4; for (const [p, q] of [[-a + .05, -.02], [.02, a - .05]]) { G.box(p, q, .6, 2.85, z, z + .02, DOOR, 'b'); G.box(p + .07, q - .07, 1.9, 2.7, z + .02, z + .03, DARK, 'b'); } } });
}
export default { id: 'rajaKiosk', at: { x: +(A[0] + T[0] * s + N[0] * n).toFixed(2), z: +(A[1] + T[1] * s + N[1] * n).toFixed(2), heading: 93.93 }, size: [6, 4.8, 3.2], signs: {}, near(F) { draw(F, 0); }, middle(F) { draw(F, 1); }, far(F) { draw(F, 2); },
  solid: [{ box: [-.8, 1.8, -2.7, -.1], y1: 2.95 }, { box: [-2.1, -.9, -4.6, -3.6], y1: 3.1 }] };
