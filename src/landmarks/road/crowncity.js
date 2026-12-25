// Hotel Crown City, north 8276, right: cream balconies between red-lined edges, the long white banner, tile shops with dark boards below.
// Shape from a street picture of September 2026. The two ends are partly hidden there, so the width is read, not measured.
import { L, mat, night, fence, sideWall } from './parts.js';
const CREAM = mat(L.PLASTER, 0xe2c08c), PALE = mat(L.PLASTER, 0xb9b7b4), EDGE = mat(L.PLASTER, 0xa9a8a8), RED = mat(L.METAL, 0xb3263c, 30), BLACK = mat(L.METAL, 0x1c1b1b, 40), GREY = mat(L.CONCRETE, 0x8f8c86), RAIL = mat(L.METAL, 0x6e6a66), W = 10.5, V = [4.6, 8, 11.4, 14.8];
function build(F, lod) {
  F.box(-W, W, 0, V[3], -17, -2.6, CREAM, 'u', 1, .82); F.box(-W, W, V[3], V[3] + .3, -17, -.4, EDGE, 'u'); for (const s of [-1, 1]) sideWall(F.sub(s * W, 0, -9.8, -s * Math.PI / 2), 7.2, V[3], 4, 0xd8bd92, lod, { seed: s + 2 });
  for (let k = 0; k < 3; k++) { // a slab and a solid parapet on each floor; the parapet steps down to the right with a red line on top
    F.box(-W, W, V[k] - .3, V[k], -2.6, -.4, EDGE, 'bd'); const P = [[-W, 1.15], [-3.5, 1.15], [-2.2, .8], [W, .8]]; for (let i = 0; i < 3; i++) { const [a, h] = P[i], [b, g] = P[i + 1]; F.face([[a, V[k] - .3, -.38], [b, V[k] - .3, -.38], [b, V[k] + g, -.38], [a, V[k] + h, -.38]], EDGE); F.face([[b, V[k] - .3, -.52], [a, V[k] - .3, -.52], [a, V[k] + h, -.52], [b, V[k] + g, -.52]], EDGE); F.face([[a, V[k] + h, -.32], [b, V[k] + g, -.32], [b, V[k] + g + .16, -.32], [a, V[k] + h + .16, -.32]], RED); F.face([[a, V[k] + h + .16, -.32], [b, V[k] + g + .16, -.32], [b, V[k] + g + .16, -.54], [a, V[k] + h + .16, -.54]], RED); }
  }
  F.box(-W, W, V[3] - .3, V[3], -2.6, -.4, EDGE, 'bd');  F.box(-W, W, V[3] - .9, V[3] + .5, -.5, -.36, EDGE, 'bu'); F.box(-W, W, V[3] + .5, V[3] + .66, -.54, -.3, RED, ''); for (const u of [-W, W]) F.box(u - .2, u + .2, 0, V[3] + .5, -2.7, -.36, PALE, 'u', 1, .8);
  F.box(-7.6, W - .4, V[0] + 1.5, V[0] + 3.4, -.3, -.2, mat(L.CLOTH, 0xf1efea, night(.25, 4)), ''); if (lod > 1) { F.wall(-W, W, .1, 4, -2.5, mat(L.FARSHOP, 0xffffff, 40)); F.box(-W, W, 3.2, 4.4, -.4, -.05, BLACK, 'b'); return; }
  F.board('name', -7.3, V[0] + 1.6, 6.8, -.18, 55); F.board('ur', .4, V[0] + 1.6, 6.6, -.18, 55);
  for (let k = 0; k < 3; k++) { for (const u of [-7.6, -3.4, 1.2, 5.4, 8.6]) { const door = (u * 5 | 0) % 2 === 0, w = door ? .55 : .8; F.wall(u - w, u + w, V[k] + (door ? .05 : 1), V[k] + 2.5, -2.57, mat(door ? L.PLASTER : L.WINDOW, door ? 0x5a3a28 : 0xffffff)); } if (!lod) for (const u of [-5.4, 3.3]) F.box(u - .45, u + .45, V[k] + 1.9, V[k] + 2.5, -2.6, -2.25, mat(L.METAL, 0xdad8d0), 'b'); for (const u of [-5.6, -.6, 4.4]) F.box(u - .16, u + .16, V[k], V[k + 1] - .3, -.85, -.53, CREAM, 'tu'); }
  const B = [[-W + .2, -4.6, 'tiles'], [-4.4, 2.6, 'sanitary'], [2.8, W - .2, 'ceramic']]; for (const [i, [a, b, key]] of B.entries()) { F.box(a, b, 3.1, 4.4, -.5, -.05, i === 2 ? mat(L.METAL, 0xb9b2a4, 45) : BLACK, 'b'); F.board(key, (a + b) / 2 - 2.5, 3.13, 5, -.03, 80); F.wall(a + .2, b - .2, .15, 3.1, -2.5, mat([L.OFFICE, L.KITCHEN, L.OFFICE][i], [0x9ab0b4, 0xffffff, 0xc9c0ac][i], 80)); F.box(a - .15, a + .1, 0, 3.1, -.5, -.1, GREY, 'tu', 1, .75); }
  F.box(W - .35, W - .1, 0, 3.1, -.5, -.1, GREY, 'tu', 1, .75); F.box(-W, W, 0, .15, -2.6, -.05, GREY, 'b'); if (lod) return;
  F.fine(() => { for (let i = 0; i < 3; i++) F.box(-4 + i * 2.1, -3 + i * 2.1, .15, 1.9, -2.2, -2.1, mat(L.TILE, [0xc8b79a, 0x8d9aa0, 0xe0d9cc][i]), 'b'); fence(F.sub(0, 0, -.2), -4.2, 1, 0, 1, RAIL); }); F.tube(6.8, -9, V[3] + .3, V[3] + 2, .7, .7, 10, mat(L.METAL, 0x3a6ea5)); F.box(-8, -3.5, V[3] + .3, V[3] + 2.9, -14, -9, PALE, 'u');
}
export default {
  id: 'hotelCrownCity', at: { x: 1757.6, z: -6516, heading: 288.8 }, size: [21.8, 17.4, 17.8],
  signs: { name: { en: 'Hotel Crown City', ur: '', bg: '#f1efea', fg: '#c01f3e', c2: '#c01f3e', shape: 4 }, ur: { en: '', ur: 'ہوٹل کراؤن سٹی', bg: '#f1efea', fg: '#c01f3e', c2: '#c01f3e', shape: 4 }, tiles: { en: 'Tiles & Style', ur: 'ٹائلز', bg: '#1c1b1b', fg: '#f2ead0', c2: '#e0b23a', shape: 4 }, sanitary: { en: 'Sanitary Store', ur: 'سینیٹری سٹور', bg: '#1c1b1b', fg: '#e6b93a', c2: '#ffffff', shape: 4 }, ceramic: { en: 'Ceramics', ur: 'سرامکس', bg: '#b9b2a4', fg: '#4a4036', c2: '#4a4036', shape: 4 } },
  near(F) { build(F.sub(0, 0, -.12), 0); }, middle(F) { build(F.sub(0, 0, -.12), 1); }, far(F) { build(F.sub(0, 0, -.12), 2); },
  lights: [-7, 0, 7].map(u => ({ u, v: 0, d: 1.2, colour: 0xfff0d8, power: .9, radius: 8 })),
};
