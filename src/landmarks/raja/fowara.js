// Fowara Chowk: the open stone pavilion with two dark eaves on its round island, where the old fountain stood.
// Shape from street pictures of July 2026, place from the view from above. Heights are good to about 10 percent. The basin inside is partly a guess.
import { L, mat, night, round, arc } from '../road/parts.js';
const CREAM = mat(L.STONE, 0xe0d4bc), WORN = mat(L.PLASTER, 0xcdbfa4), SLATE = mat(L.TILE, 0x3a3d40), EDGE = mat(L.STONE, 0x5c6064), CAP = mat(L.CONCRETE, 0xd2d2cc), PAVERS = mat(L.PAVE, 0xb98a7c), BASIN = mat(L.TILE, 0x3c5148), POST = mat(L.METAL, 0x7c8082), LAMP = mat(L.METAL, 0xfff4dc, night(1, 4)), GRASS = mat(L.LEAF, 0x7f9a52);
const C = -6.2, R = 5.9;
/** a ring of flat plates between two radii, eight or more sides */
function ring(F, r0, v0, r1, v1, n, m, ao = 1, turn = 0) { const p = (r, v, i) => { const a = (i / n) * 6.2832 + turn; return [Math.cos(a) * r, v, C + Math.sin(a) * r]; }; for (let i = 0; i < n; i++) F.face([p(r0, v0, i + 1), p(r0, v0, i), p(r1, v1, i), p(r1, v1, i + 1)], m, ao); }
function build(F, lod) {
  const n = lod > 1 ? 8 : lod ? 16 : 36, t8 = Math.PI / 8;
  ring(F, R, -.15, R - .12, .82, n, EDGE, .85); ring(F, R + .02, .82, R + .02, .94, n, CAP); ring(F, R + .02, .94, R - .5, .97, n, CAP); ring(F, R - .5, .97, .01, 1.02, n, PAVERS);
  ring(F, 3.1, .95, 3.1, 1.45, 8, CREAM, .85, t8); ring(F, 3.1, 1.45, .01, 1.46, 8, WORN, 1, t8);
  for (let i = 0; i < 8; i++) { const a = (i / 8) * 6.2832 + t8, G = F.sub(Math.cos(a) * 2.62, 0, C + Math.sin(a) * 2.62, a - Math.PI / 2); const w = lod > 1 ? .4 : .36; G.box(-w, w, 1.45, 6.4, -.3, .3, CREAM, 'tu', 1, .85); if (!lod) { G.box(-w - .08, w + .08, 1.45, 1.85, -.38, .38, CREAM, 'u'); G.box(-w - .08, w + .08, 6.05, 6.4, -.38, .38, WORN, 'u'); } }
  ring(F, 3, 6.4, 3, 7.1, 8, CREAM, 1, t8); ring(F, 2.3, 7.1, 2.3, 6.4, 8, WORN, .6, t8); ring(F, 2.3, 6.4, 3, 6.4, 8, WORN, .55, t8); ring(F, .01, 6.95, 2.4, 6.95, 8, WORN, .5, t8);
  ring(F, 3, 6.98, 3.85, 6.86, 8, WORN, .55, t8); ring(F, 3.85, 6.86, 3.85, 7.16, 8, SLATE, 1, t8); ring(F, 3.85, 7.16, 2.35, 7.75, 8, SLATE, 1, t8);
  ring(F, 2.25, 7.6, 2.05, 9, 8, CREAM, 1, t8); ring(F, 2.05, 8.96, 2.65, 8.88, 8, WORN, .55, t8); ring(F, 2.65, 8.88, 2.65, 9.1, 8, SLATE, 1, t8); ring(F, 2.65, 9.1, .9, 9.75, 8, SLATE, 1, t8); ring(F, .9, 9.75, .7, 10.1, 8, CREAM, 1, t8); ring(F, .7, 10.1, .01, 10.15, 8, CREAM, 1, t8);
  F.tube(0, C, 10.1, 11.3, .05, .04, lod ? 4 : 6, POST, false); if (lod > 1) return; F.bar([0, 11.3, C], [-.7, 11.55, C], .035, POST); F.box(-1.05, -.65, 11.46, 11.58, C - .1, C + .1, POST, 'u'); F.box(-1.02, -.68, 11.43, 11.46, C - .08, C + .08, LAMP, 't');
  round(F, 0, C, [[1.5, 1.46], [1.6, 2.1], [1.45, 2.14]], lod ? 8 : 16, BASIN); F.tube(0, C, 2.05, 2.08, 1.45, 1.45, lod ? 8 : 16, mat(L.METAL, 0x26332f)); round(F, 0, C, [[.32, 2.08], [.2, 2.8], [.75, 3.1], [.7, 3.16], [.12, 3.12], [.1, 3.7]], lod ? 6 : 12, BASIN);
  F.box(-1.9, 1.9, 6.2, 6.28, C - .06, C + .06, LAMP, 't'); if (lod) return;
  F.fine(() => { for (let i = 0; i < 24; i++) { const a = i / 24 * 6.2832, c = Math.cos(a), s = Math.sin(a); F.bar([c * (R + .01), 0, C + s * (R + .01)], [c * (R - .1), .82, C + s * (R - .1)], .02, CAP); } for (const [a, r] of [[.4, 4.6], [.9, 4.9], [2.6, 4.4], [3.9, 4.8], [5.1, 4.5]]) round(F, Math.cos(a) * r, C + Math.sin(a) * r, [[.05, 1], [.4, 1.04], [.25, 1.16], [.02, 1.22]], 7, GRASS); });
}
export default {
  id: 'fowaraPavilion', at: { x: -893, z: -1420.8, heading: 180 }, size: [12.4, 12.4, 11.8], up: 1,
  near(F) { build(F, 0); }, middle(F) { build(F, 1); }, far(F) { build(F, 2); },
  solid: [{ box: [-5.95, 5.95, -7.7, -4.7], y1: 1.2 }, { box: [-5.2, 5.2, -9.1, -3.3], y1: 1.2 }, { box: [-4.1, 4.1, -10.5, -1.9], y1: 1.2 }, { box: [-2.5, 2.5, -11.6, -.8], y1: 1.2 }, { box: [-1.3, 1.3, -12.1, -.3], y1: 1.2 }, { box: [-3.4, 3.4, -11.3, -1.1], y1: 1.2 }, { box: [-4.7, 4.7, -10, -2.4], y1: 1.2 }, { box: [-5.6, 5.6, -8.6, -3.8], y1: 1.2 }, { box: [-3.6, 3.6, -9.8, -2.6], y0: 6.4, y1: 7.6 }, { box: [-3.1, 3.1, -9.3, -3.1], y1: 11.6 }],
  people: [{ kind: 'man', pose: 'sit', u: 4.1, d: -2, v: .52, look: 45, seat: .46 }, { kind: 'chadar', pose: 'sit', u: 4.95, d: -3, v: .52, look: 57, seat: .46 }, { kind: 'man', pose: 'sit', u: -4.6, d: -2.6, v: .52, look: -52, seat: .46 }],
  lights: [{ u: 0, v: 1, d: C + 3, colour: 0xf6f2e4, power: .8, radius: 9 }, { u: 0, v: 1, d: C - 3, colour: 0xf6f2e4, power: .8, radius: 9 }],
};
