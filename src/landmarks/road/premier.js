// The hotel that is being dressed before Rawal Chowk, north 12100, left: long white grid front, the left part under a tall net on poles, flags, a hedge at the road.
// Shape from street pictures of April 2026. Place along the road is read from two pictures and the mapped paths, good to about 10 m. The front line of this place is the hedge.
import { clip } from '../../city/isb.js';
import { L, mat, night, lit } from './parts.js';
const PALE = mat(L.PLASTER, 0xe9dfbf), WHITE_ = mat(L.PLASTER, 0xf0ede2), NET = mat(L.CLOTH, 0xb9b4a2), POLE = mat(L.METAL, 0xc7a468), GLASS = 0x7f9296, HEDGE = mat(L.LEAF, 0x4f7a35), IRON = mat(L.METAL, 0x9a9c98), B = -34;
function build(F, lod) {
  F.box(-24.5, 24.5, 0, 15.2, -50, B - 1.2, PALE, 'u', 1, .82); F.box(-24.5, 24.5, 15.2, 15.6, -50.2, B - .9, WHITE_, 'u');
  // right part: white uprights and floor lines, open beams at the top
  for (let k = 0; k < 4; k++) { F.wall(5, 24.4, 1 + k * 3.7, 3.7 + k * 3.7, B - 1.17, mat(L.OFFICE, GLASS, lit(k, 7, .7))); F.box(4.8, 24.6, .55 + k * 3.7, 1.05 + k * 3.7, B - 1.2, B - .2, WHITE_, lod > 1 ? 'b' : 'bud'); } F.box(4.8, 24.6, 16.2, 16.7, B - 1.2, B - .2, WHITE_, 'd');
  const n = lod > 1 ? 3 : 9; for (let i = 0; i <= n; i++) { const u = 5 + i * 19.4 / n; F.box(u - .22, u + .22, 0, 16.2, B - 1.2, B - .25, WHITE_, 'tu', 1, .8); }
  // left part: cream tower, windows, and the net above them
  F.box(-5.5, -1, 0, 17, B - 1.2, B - .1, PALE, 'u', 1, .82); for (let k = 0; k < 3; k++) F.wall(-23.5, -6.5, 1 + k * 3.7, 3.2 + k * 3.7, B - 1.16, mat(L.OFFICE, GLASS, lit(k, 3, .5))); if (!lod) for (let i = 0; i < 6; i++) F.box(-23.6 + i * 3.4 - .25, -23.6 + i * 3.4 + .25, 0, 11, B - 1.2, B - .8, PALE, 'tu', 1, .8);
  F.face([[-24.8, 9.6, B + .9], [4.4, 9.6, B + .9], [4.4, 17, B + .9], [-24.8, 18.2, B + .9]], NET); F.face([[4.4, 9.6, B + .86], [-24.8, 9.6, B + .86], [-24.8, 18.2, B + .86], [4.4, 17, B + .86]], NET); if (lod > 1) { F.box(-23.5, 22.5, 0, 2, -1.7, -.3, HEDGE, 'u'); return; }
  F.board('hotel', -22.5, 12.2, 12, B + .96, 70); for (let i = 0; i < 8; i++) { const u = -24.8 + i * 4.17; F.bar([u, 0, B + .8], [u, 18.2 - i * .17, B + .8], .05, POLE); if (!lod) F.bar([u, 9, B + .8], [u, 9, B - .1], .04, POLE); } for (const v of [3, 6, 9]) F.bar([-24.8, v, B + .8], [4.4, v, B + .8], .045, POLE);
  F.box(-9.8, -7.2, 3, 8.2, B + .92, B + 1, mat(L.CLOTH, 0x33262f), ''); F.box(-3.6, -1, 3, 8.2, B + .92, B + 1, mat(L.CLOTH, 0x8f9cc4), ''); F.box(-1.4, 4.6, 3.1, 3.6, B - .2, B + 4, WHITE_, ''); for (const u of [-1.1, 4.3]) F.box(u - .2, u + .2, 0, 3.1, B + 3.5, B + 3.9, WHITE_, 'tu');
  // flags before the front drive, hedge in soft blocks
  for (const [i, c] of [0x7a2338, 0x2f5a35, 0xc9a13a, 0xa8385a].entries()) { const u = -1 + i * 6.2; F.tube(u, B + 7, 0, 7.4, .06, .04, 5, IRON); F.face([[u + .05, 4.4, B + 7], [u + .8, 4.7, B + 7.1], [u + .75, 6.9, B + 7.1], [u + .05, 7.2, B + 7]], mat(L.CLOTH, c)); F.face([[u + .8, 4.7, B + 7.08], [u + .05, 4.4, B + 6.98], [u + .05, 7.2, B + 6.98], [u + .75, 6.9, B + 7.08]], mat(L.CLOTH, c)); }
  const h = 23; for (let i = 0; i < h; i++) { const a = -23.5 + i * 46 / h, t = 1.95 + (i * 7 % 5) * .06; clip(F, a, a + 46 / h, 0, t, .7, 'premier', -1); }
}
export default {
  id: 'premierHotel', at: { x: 3944.2, z: -9569.6, heading: 124.6 }, size: [49.8, 50.4, 18.4],
  signs: { hotel: { en: 'Premier Hotel', ur: '', bg: '#b9b4a2', fg: '#5b5650', c2: '#7d3038', shape: 4 } },
  near(F) { build(F, 0); }, middle(F) { build(F, 1); }, far(F) { build(F, 2); },
  solid: [{ box: [-24.9, 24.7, -50.3, B + 1.1], y0: 0, y1: 18.3 }, { box: [-1.5, 4.7, B + 1, B + 4.1], y0: 0, y1: 3.7 }, { box: [-1.2, 18.6, B + 6.8, B + 7.2], y0: 0, y1: 7.5 }, { box: [-23.6, 22.6, -1.8, -.2], y0: 0, y1: 2.3 }],
  room: [[-24.5, 24.5, -33, -2]],
  lights: [{ u: 1.6, v: 0, d: B + 5, colour: 0xffe6b8, power: 1, radius: 9 }, { u: -14, v: 0, d: B + 3, colour: 0xffe6b8, power: .8, radius: 9 }, { u: 15, v: 0, d: B + 3, colour: 0xffe6b8, power: .8, radius: 9 }],
};
