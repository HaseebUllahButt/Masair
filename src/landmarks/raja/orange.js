// The orange corner house at the Dingi Khoi end of Raja Bazaar, the west side of the gate: shops below, a wide ledge, one floor of dark glass round the corner, above it a deep balcony
// under a thick roof slab that looks to Hamilton Road. Read from two street pictures of August 2026 (n3, gt3). Its boards cannot be read, so they stay plain. The depth is estimated.
import { L, mat, night } from '../road/parts.js';
import { A, T, N, HALF, TO } from './bays.js';
const ORANGE = mat(L.PLASTER, 0xcf9d6c), UNDER = mat(L.PLASTER, 0xd8cdb8), GLASS = mat(L.PANEL, 0x2c3237), FRAME = mat(L.METAL, 0x454b50), HOLE = mat(L.PLASTER, 0x2c2723), WIN = mat(L.PANEL, 0x5c6468), RAIL = mat(L.METAL, 0x4e443c), SHUT = mat(L.SHUTTER, 0x858b8d), COUNTER = mat(L.TILE, 0xb9ae98), WALL = mat(L.STAIN, 0xcaa06f), PILLAR = mat(L.CONCRETE, 0xb7a68c),
  ROOM = [mat(L.GROCERY, 0xc8b48c, night(.55, 4)), mat(L.MEDS, 0xd8e0dc, night(.6, 4))], BOARDS = [0x3f7552, 0x94463c, 0x4a7a58, 0x6d6a62], BOX = mat(L.METAL, 0xdad8d0);
const W = 3.75, D = -14.6, OUT = .9, BACK = .85; // BACK: the shops lie so deep behind the wall. half its width along the bazaar, its depth along Hamilton Road, how far the upper floors stand out over the shops
function house(F, lod) {
  const n = W - OUT, front = -OUT - .1; // the ground floor: u up to n, d back from front
  F.box(-W, n - BACK, 0, 5.5, D, front - BACK, WALL, 'u', 1, .8); F.box(-W, n, 3.05, 5.5, front - BACK, front, WALL, '', 1, .8); F.box(n - BACK, n, 3.05, 5.5, D, front - BACK, WALL, 'f', 1, .8); F.box(-W, W, 5.4, 7.2, D, 0, ORANGE, 'u', 1, .9); F.box(-W + .02, W - .02, 5.38, 5.42, D, -.02, UNDER, 'flrtu');
  F.box(-W, W - .06, 7.2, 9.7, D, -.06, GLASS, 'btu', 1, .9); F.box(-W, W, 9.7, 11, D, 0, ORANGE, 'u', 1, .92);
  F.box(-W, W - 2, 11, 13.6, D, 0, ORANGE, 'bu', 1, .8); F.box(-W - .02, W + .25, 13.6, 14.3, D, 0, ORANGE, '', 1, .9); // the balcony is 2 m deep, on the side of Hamilton Road
  F.box(W - 2, W, 11, 13.6, D, D + 1.1, ORANGE, 'btu', 1, .85); if (lod > 1) return;
  // the shops: two on the bazaar side would be hidden, one opens beside the arches, three to Hamilton Road
  const bay = (G, a, z, i, shut) => { // a room behind the wall: goods on its back, a counter; or a shutter close to the front
    G.box(a, z, 0, .16, -BACK, .05, PILLAR, 'bu', 1, .7); if (shut) G.wall(a, z, .16, 3.05, -.2, SHUT, .75, .5); else { G.wall(a, z, .16, 3.05, .02 - BACK, ROOM[i % 2], .5, .38); G.fine(() => { G.box(a + .25, z - .5, .16, 1.05, -.62, -.3, COUNTER, 'bu', .8, .5); G.box(a + .2, z - .45, 1.05, 1.1, -.66, -.26, PILLAR, 'b'); }); }
    G.box(a - .05, z + .05, 3.3, 4.3, .02, .14, mat(L.METAL, BOARDS[i % 4]), 'b'); };
  const posts = (G, list) => { for (const [a, z] of list) G.box(a, z, 0, 3.05, -BACK, 0, WALL, 'btu', 1, .7); };
  const B = F.sub(0, 0, front), S = F.sub(n, 0, 0, -Math.PI / 2), len = -D + front; bay(B, -W + 1, n - .5, 1, false); posts(B, [[-W, -W + 1], [n - .5, n]]);
  const flip = S.at(1, 0, 0), a0 = F.at(n, 0, -1), way = Math.hypot(flip[0] - a0[0], flip[2] - a0[2]) < .1 ? 1 : -1, span = (p, q) => way > 0 ? [p, q] : [-q, -p]; // S looks to Hamilton Road; its u counts from the bazaar to the back
  for (let i = 0; i < 3; i++) { const w = len / 3, p0 = -front + (i ? i * w : BACK), p = p0 + .25, q = (i + 1) * w - front - .25; bay(S, ...span(p, q), i, i === 1); posts(S, [span(p0, p), span(q, q + .25)]); }
  // the band of glass: posts, one cross bar, three open windows
  for (let i = 1; i < 6; i++) { const u = -W + i * 2 * W / 6; F.box(u - .03, u + .03, 7.2, 9.7, -.07, -.03, FRAME, 'btu'); } F.box(-W, W, 8.75, 8.81, -.07, -.03, FRAME, 'u');
  for (let i = 1; i < 11; i++) { const d = D * i / 11; F.box(W - .07, W - .03, 7.2, 9.7, d - .03, d + .03, FRAME, 'btl'); } F.box(W - .07, W - .03, 8.75, 8.81, D, 0, FRAME, 'l');
  for (const u of [-1.9, .8]) F.box(u, u + 1, 7.35, 8.7, -.05, -.035, HOLE, 'u'); for (const i of [2, 6, 8]) { const d = D * (i + .5) / 11; F.box(W - .05, W - .035, 7.35, 8.7, d - .45, d + .45, HOLE, 'l'); }
  F.box(-W + 1.2, -W + 3, 11.4, 13.1, -.02, .015, WIN, 'bu'); F.box(-W + 1.15, -W + 2, 11.4, 13.1, .01, .02, HOLE, 'bu'); // the window to the bazaar
  F.wall(W - 2, W, 11, 13.6, -1.6, ORANGE, .7); F.box(W - .1, W, 13.05, 13.6, D, -.1, UNDER, 'u'); F.box(W - 2.02, W - 1.98, 11.05, 13, D + 3, D + 4, HOLE, 'l'); F.box(W - 2.02, W - 1.98, 11.05, 13, -6, -5, HOLE, 'l'); F.box(W - 2.02, W - 1.97, 11.7, 13, -9.6, -7.2, WIN, 'l');
  if (lod) { F.box(W - .06, W - .02, 11, 11.95, D + 1.1, -.1, RAIL, 'lu'); return; }
  F.fine(() => {
    for (const v of [11.05, 11.9]) F.box(W - .07, W - .02, v, v + .05, D + 1.1, -.1, RAIL, ''); for (let d = D + 1.2; d < -.1; d += .16) F.box(W - .055, W - .03, 11.05, 11.9, d - .012, d + .012, RAIL, 'tu'); for (let u = W - 1.9; u < W; u += .16) F.box(u - .012, u + .012, 11.05, 11.9, -.09, -.065, RAIL, 'tu'); F.box(W - 2, W, 11.9, 11.95, -.1, -.05, RAIL, '');
    for (let i = 0; i < 4; i++) { const d = D + 2 + i * 3.3; F.box(W - 2, W + .1, 13.35, 13.6, d - .12, d + .12, ORANGE, 't'); } // beams under the slab
    for (const [d, v] of [[-3.4, 5.9], [-10.8, 5.8], [-7.6, 12.4]]) F.box(v > 9 ? W - 1.98 : W, v > 9 ? W - 1.6 : W + .32, v, v + .6, d - .42, d + .42, BOX, 'l'); // air coolers
  });
}
const s = TO + .12 + W, l = HALF + .3;
export default { id: 'rajaOrange', at: { x: +(A[0] + T[0] * s - N[0] * l).toFixed(2), z: +(A[1] + T[1] * s - N[1] * l).toFixed(2), heading: 93.93 }, size: [2 * W + .6, 15, 14.4], up: 3, signs: {}, near(F) { house(F, 0); }, middle(F) { house(F, 1); }, far(F) { house(F, 2); },
  solid: [{ box: [-W, W - OUT, D, -OUT - .1], y1: 14.3 }, { box: [-W, W + .3, D, 0], y0: 5.35, y1: 14.35 }],
  room: [[W + .35, W + 7.4, -15, .3], [W + 2.7, W + 7.4, 20.9, 35]], // open ground up to Hamilton Road, before this house and before the old corner house across the street
  lights: [{ u: 0, v: 0, d: .8, colour: 0xffe2b8, power: 1.1, radius: 8 }, ...[-3, -11.5].map(d => ({ u: W + .8, v: 0, d, colour: 0xffe8c8, power: 1.1, radius: 9 }))] };
