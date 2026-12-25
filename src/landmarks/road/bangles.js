// The black jewellers' house at the south corner of Asghar Mall Road, north 4378, left: gold letters on dark panels, a grey band round the corner.
// Sizes are measured in one street picture of August 2026, the corner stands on the map. The side to Asghar Mall Road and the back are a guess.
import { L, mat, night, ribbon, shelf, arc, sideOf, sideWall } from './parts.js';
const BLACK = mat(L.PANEL, 0x2b2a2c, 25), SLATE = mat(L.METAL, 0x3a3b42, 45), GREY = mat(L.METAL, 0x5d5f62, 45), GOLD = mat(L.METAL, 0xd8ae52, 70), SHUT = mat(L.SHUTTER, 0x4c4238), GLASS = mat(L.OFFICE, 0x3c4246, night(.4, 1)), CONC = mat(L.CONCRETE, 0x9d978c), AC = mat(L.PANEL, 0xcfcdc4);
const D = -.8, S = -5, E = 4.6, R = 2.8;
function build(F, lod) {
  const P = [[S, D], ...arc(E - R, D - R, R, 90, 0, lod ? 3 : 8), [E, -9]], out = k => P.map(([u, d], i) => i === 0 ? [u, d + k] : i === P.length - 1 ? [u + k, d] : [E - R + (u - E + R) * (1 + k / R), D - R + (d - D + R) * (1 + k / R)]); F.prism([...P, [S, -9]], 0, 7.9, BLACK, { top: CONC }); ribbon(F, out(.3), 3.5, 5, i => i ? GREY : SLATE); if (lod > 1) { F.box(S + 1, E - R, 5.7, 6.7, D, D + .1, GOLD, 'b'); return; }
  shelf(F, out(.3), -5, 3.5, CONC, true); shelf(F, out(.3), -5, 5, CONC); ribbon(F, out(.02), .12, 3.2, i => i % 3 === 1 ? GLASS : SHUT, .85); ribbon(F, out(.25), 7.75, 8, CONC); shelf(F, out(.25), -8, 8, CONC); F.board('pearl', S + .1, 3.62, 3.7, D + .24, 70); F.board('sons', S + 4, 3.62, 2.9, D + .24, 70); const p = out(.31), m = Math.floor(P.length / 2), [K, k] = sideOf(F, p[m - 1], p[m + 1]); K.board('siraj', -.85, 4, 1.7, .03, 60);
  F.board('bangles', S + .7, 5.5, 5, D + .02, 60); if (!lod) { for (let i = 0; i < 6; i++) F.box(S + .1, E - R, 5.2 + i * .45, 5.24 + i * .45, D, D + .04, SLATE, 'b'); for (const u of [S + .3, S + 1.6]) F.box(u, u + .9, 2.7, 3.3, D, D + .35, AC, 'b'); }
  const [L1, w] = sideOf(F, [S, -9], [S, D]); sideWall(L1, w, 7.9, 2, 0xa09a8e, lod, { seed: 5 }); const [N, n] = sideOf(F, [E, D - R], [E, -9]); N.wall(-n + .2, n - .3, 5.4, 7, .02, GLASS); if (!lod) F.box(S, E - 1, 0, .14, D, 0, CONC, 'b');
}
export default {
  id: 'banglesCorner', at: { x: 369, z: -2882.9, heading: 117 }, size: [11, 9.2, 8.2], solid: [{ box: [-5.4, 4.7, -9.1, -.3], y1: 8.2 }],
  signs: { bangles: { en: 'Bangles 22K', ur: '', bg: '#2b2a2c', fg: '#e8bf5a', c2: '#e8bf5a', shape: 4 }, pearl: { en: 'PEARL JEWELLERS', ur: 'پرل جیولرز', bg: '#3a3b42', fg: '#ffffff', c2: '#ffffff', shape: 4 }, sons: { en: 'BANGLES JEWELLERS', ur: '', bg: '#3a3b42', fg: '#ffffff', c2: '#ffffff', shape: 4 }, siraj: { en: 'SIRAJ SONS', ur: '', bg: '#5d5f62', fg: '#f0e6d0', c2: '#f0e6d0', shape: 4 } },
  near(F) { build(F, 0); }, middle(F) { build(F, 1); }, far(F) { build(F, 2); }, things: [{ t: 'bike', u: -2, d: 1, turn: 75 }], people: [{ kind: 'chadar', pose: 'stand', u: 0, d: .5, look: 180 }], lights: [{ u: -1.6, v: 0, d: .2, colour: 0xfff0d8, power: .8, radius: 8 }],
};
