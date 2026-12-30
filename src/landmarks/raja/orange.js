// The orange corner house at the Dingi Khoi end of Raja Bazaar, the west side of the gate: shops below, a wide ledge, one floor of dark glass round the corner, above it a deep balcony
// under a thick roof slab that looks to Hamilton Road. Read from two street pictures of August 2026 (n3, gt3), its size too: they see about 100 degrees from left to right.
// Its boards cannot be read, so they stay plain. The depth along Hamilton Road is less sure than the rest.
import { L, mat, night, roll } from '../road/parts.js';
import { A, T, N, HALF, DEEP as ARCH, TO } from './bays.js';
const ORANGE = mat(L.PLASTER, 0xcfaa88), UNDER = mat(L.PLASTER, 0xd8cdb8), GLASS = mat(L.PANEL, 0x2c3237), FRAME = mat(L.METAL, 0x454b50), HOLE = mat(L.PLASTER, 0x2c2723), WIN = mat(L.PANEL, 0x5c6468), RAIL = mat(L.METAL, 0x4e443c), SHUT = mat(L.SHUTTER, 0x858b8d), COUNTER = mat(L.TILE, 0xb9ae98), WALL = mat(L.STAIN, 0xc2a585), PILLAR = mat(L.CONCRETE, 0xb7a68c),
  ROOM = [mat(L.GROCERY, 0xc8b48c, night(.55, 4)), mat(L.MEDS, 0xd8e0dc, night(.6, 4))], BOARDS = [0x4f6b58, 0x7d5148, 0x5a7262, 0x6d6a62], BOX = mat(L.METAL, 0xdad8d0);
const W = 2.75, D = -14, OUT = 1.2, BACK = .85; // half its width along the bazaar, its depth along Hamilton Road, how far the upper floors stand out over the shops, how deep the shops lie behind the wall
const LEDGE = 5.45, SILL = 6.45, HEAD = 8.4, DECK = 9.1, SLAB = 11.6, TOP = 12.3, SHOP = 2.9, DEEP = 1.7; // heights: under the ledge, the band of glass, the balcony, the roof slab; the shops. DEEP: the balcony
function house(F, lod) {
  const n = W - OUT, front = -OUT + .1; // the ground floor: u up to n, d back from front
  F.box(-W, n - BACK, 0, LEDGE + .1, D, front - BACK, WALL, 'u', 1, .8); F.box(-W, n, SHOP, LEDGE + .1, front - BACK, front, WALL, '', 1, .8); F.box(n - BACK, n, SHOP, LEDGE + .1, D, front - BACK, WALL, 'f', 1, .8);
  F.box(-W, W, LEDGE, SILL, D, 0, ORANGE, 'u', 1, .9); F.box(-W + .02, W - .02, LEDGE - .02, LEDGE + .02, D, -.02, UNDER, 'bflrt');
  F.box(-W, W - .06, SILL, HEAD, D, -.06, GLASS, 'btu', 1, .9); F.box(-W, W, HEAD, DECK, D, 0, ORANGE, 'u', 1, .92);
  F.box(-W, W - DEEP, DECK, SLAB, D, 0, ORANGE, 'bu', 1, .8); F.box(-W - .02, W + .25, SLAB, TOP, D, 0, ORANGE, '', 1, .9);
  F.box(W - DEEP, W, DECK, SLAB, D, D + 1.1, ORANGE, 'btu', 1, .85); if (lod > 1) return;
  // the shops: one opens beside the arches, three to Hamilton Road
  const bay = (G, a, z, i, shut) => { // a room behind the wall: goods on its back, a counter; or a shutter close to the front
    G.box(a, z, 0, .16, -BACK, .05, PILLAR, 'bu', 1, .7); if (shut) G.wall(a, z, .16, SHOP, -.2, SHUT, .75, .5); else { G.wall(a, z, .16, SHOP, .02 - BACK, ROOM[i % 2], .5, .38); G.fine(() => { G.box(a + .25, z - .5, .16, 1.05, -.62, -.3, COUNTER, 'bu', .8, .5); G.box(a + .2, z - .45, 1.05, 1.1, -.66, -.26, PILLAR, 'b'); }); }
    G.box(a + .1, z - .1, 3.5, 4.4, .02, .14, mat(L.STAIN, BOARDS[i % 4]), 'b'); };
  const posts = (G, list) => { for (const [a, z] of list) G.box(a, z, 0, SHOP, -BACK, 0, WALL, 'btu', 1, .7); };
  const B = F.sub(0, 0, front), S = F.sub(n, 0, 0, -Math.PI / 2), len = -D + front; bay(B, -W + .9, n - .45, 1, false); posts(B, [[-W, -W + .9], [n - .45, n]]);
  const flip = S.at(1, 0, 0), a0 = F.at(n, 0, -1), way = Math.hypot(flip[0] - a0[0], flip[2] - a0[2]) < .1 ? 1 : -1, span = (p, q) => way > 0 ? [p, q] : [-q, -p]; // S looks to Hamilton Road; its u counts from the bazaar to the back
  for (let i = 0; i < 3; i++) { const w = len / 3, p0 = -front + (i ? i * w : BACK), p = p0 + .25, q = (i + 1) * w - front - .25; bay(S, ...span(p, q), i, i === 1); posts(S, [span(p0, p), span(q, q + .25)]); }
  F.tube(W + .45, -5.6, 0, 5.4, .075, .06, lod ? 4 : 7, RAIL, false); // the pole at the edge of the step, right under the ledge
  // the band of glass: posts, one cross bar, open windows
  const bar = HEAD - .62; for (let i = 1; i < 6; i++) { const u = -W + i * 2 * W / 6; F.box(u - .03, u + .03, SILL, HEAD, -.07, -.03, FRAME, 'btu'); } F.box(-W, W, bar, bar + .06, -.07, -.03, FRAME, 'u');
  for (let i = 1; i < 11; i++) { const d = D * i / 11; F.box(W - .07, W - .03, SILL, HEAD, d - .03, d + .03, FRAME, 'btl'); } F.box(W - .07, W - .03, bar, bar + .06, D, 0, FRAME, 'l');
  for (const u of [-1.75, .55]) F.box(u, u + 1, SILL + .1, bar, -.05, -.035, HOLE, 'u'); for (const i of [2, 6, 8]) { const d = D * (i + .5) / 11; F.box(W - .05, W - .035, SILL + .1, bar, d - .45, d + .45, HOLE, 'l'); }
  F.box(-W + 1.2, -W + 2.6, DECK + .35, SLAB - .55, -.02, .015, WIN, 'bu'); F.box(-W + 1.15, -W + 1.8, DECK + .35, SLAB - .55, .01, .02, HOLE, 'bu'); // the window to the bazaar
  const w = W - DEEP, rail = DECK + .85; F.wall(w, W, DECK, SLAB, -1.6, ORANGE, .7); F.box(W - .1, W, SLAB - .45, SLAB, D, -.1, UNDER, 'u'); for (const d of [D + 3, -6]) F.box(w - .02, w + .02, DECK + .05, SLAB - .4, d, d + 1, HOLE, 'l'); F.box(w - .02, w + .03, DECK + .6, SLAB - .5, -9.6, -7.2, WIN, 'l');
  if (lod) { F.box(W - .06, W - .02, DECK, rail, D + 1.1, -.1, RAIL, 'lu'); return; }
  F.fine(() => {
    for (const v of [DECK + .05, rail - .05]) F.box(W - .07, W - .02, v, v + .05, D + 1.1, -.1, RAIL, ''); for (let d = D + 1.2; d < -.1; d += .16) F.box(W - .055, W - .03, DECK + .05, rail - .05, d - .012, d + .012, RAIL, 'tu'); for (let u = w + .1; u < W; u += .16) F.box(u - .012, u + .012, DECK + .05, rail - .05, -.09, -.065, RAIL, 'tu'); F.box(w, W, rail - .05, rail, -.1, -.05, RAIL, '');
    for (let i = 0; i < 9; i++) { const d = -5.6 + (roll(i, 1) - .5) * 4.4, v = 3.1 + roll(i, 2) * 1.9; F.bar([W + .45, 4.6 + roll(i, 3) * .9, -5.6], [n + .04, v, d], .012, HOLE); } for (let i = 0; i < 4; i++) F.box(W + .3, W + .62, 4.55 + i * .26, 4.58 + i * .26, -5.8, -5.42, HOLE, 'u'); // loose wires from the pole to the shops (gt3)
    for (let i = 0; i < 4; i++) { const d = D + 2 + i * 3.1; F.box(w, W + .1, SLAB - .25, SLAB, d - .12, d + .12, ORANGE, 't'); } // beams under the slab
    for (const [d, v] of [[-3.4, 5.7], [-10.8, 5.7], [-7.6, 10.4]]) F.box(v > 9 ? w + .02 : W, v > 9 ? w + .4 : W + .32, v, v + .6, d - .42, d + .42, BOX, 'l'); // air coolers
  });
}
const s = TO - 1.4 + W, l = HALF + ARCH + .12; // it begins behind the last arch, in line with its neighbours
export default { id: 'rajaOrange', at: { x: +(A[0] + T[0] * s - N[0] * l).toFixed(2), z: +(A[1] + T[1] * s - N[1] * l).toFixed(2), heading: 93.93 }, size: [2 * W + 1.3, 14.4, 12.4], up: 3, signs: {}, near(F) { house(F, 0); }, middle(F) { house(F, 1); }, far(F) { house(F, 2); },
  solid: [{ box: [-W, W - OUT, D, -OUT + .1], y1: LEDGE }, { box: [-W, W + .33, D, 0], y0: LEDGE - .05, y1: TOP + .05 }, { box: [W + .3, W + .62, -5.8, -5.42], y1: 5.4 }],
  room: [[W + .35, 13.6, -14.08, .3], [W + .8, 13.6, 20.9, 35]], // open ground up to Hamilton Road, before this house and before the old corner house across the street
  lights: [{ u: 0, v: 0, d: .4, colour: 0xffe2b8, power: 1.1, radius: 8 }, ...[-3, -11].map(d => ({ u: W + .8, v: 0, d, colour: 0xffe8c8, power: 1.1, radius: 9 }))] };
