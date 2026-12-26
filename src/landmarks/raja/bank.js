// The north corner of Fowara Chowk on Iqbal Road: the white tiled bank with its blue band, the stepped tower of grey panels behind it, the tall black house with the grey window front, and two old shop houses.
// Shape from street pictures of July 2026. Places are good to about 3 m, heights to about 10 percent. Backs and the inside are a guess. The letters are our own.
import { L, mat, night, lit, shops, sideOf, sideWall, windows, roll } from '../road/parts.js'; import { cloth, coolers, cables } from '../road/bazaar.js';
const WHITE = mat(L.TILE, 0xe9ecee), BLUE = mat(L.METAL, 0x1f5a86, 40), GREY = mat(L.TILE, 0xaab0b4), LINE = mat(L.METAL, 0x7d8488), BLACK = mat(L.STAIN, 0x3a3a3c), FRAME = mat(L.CONCRETE, 0x9ea2a2), GLASS = 0x6d8088, ROOF = mat(L.CONCRETE, 0x98948a), OLD = mat(L.STAIN, 0xc9bda2);
function tower(F, a, b, d0, d1, v0, H, m, lod) { F.box(a, b, v0, H, d0, d1, m, 'u'); if (lod) return; F.fine(() => { for (let v = v0 + 1.4; v < H - .2; v += 1.4) F.box(a - .02, b + .02, v - .025, v + .025, d1, d1 + .03, LINE, 'blr'); for (let u = a + 1.6; u < b - .3; u += 1.6) F.box(u - .025, u + .025, v0, H, d1, d1 + .03, LINE, 'btu'); }); }
function build(F, lod) {
  F.box(-22, 3.4, 0, 7.6, -17, -.9, WHITE, 'u', 1, .85); F.box(-22.1, 3.5, 7.6, 9, -17, -.5, BLUE, 'u'); F.box(-22, 3.4, 9, 9.05, -17, -.6, ROOF, 'fblru');
  tower(F, -21.6, -11, -17, -7.5, 9, 17.4, GREY, lod); tower(F, -18.6, -13.4, -16, -9, 17.4, 20.4, GREY, lod); tower(F, -11, -6.4, -17, -9.5, 9, 13.6, GREY, lod); F.box(-16.9, -15.1, 20.4, 21.6, -14, -12, GREY, 'u');
  F.box(4, 13.6, 0, 18.4, -18, -.4, BLACK, 'u', 1, .85);
  const S = F.sub(-22, 0, -8.8, Math.PI / 2); // the side on Raja Bazaar
  if (lod > 1) { F.wall(-20.6, 2.6, 4.3, 7, -.86, mat(L.OFFICE, GLASS, 1)); F.wall(5, 12.8, 5, 17.6, -.36, mat(L.OFFICE, 0x8a9498, night(.3, 4))); S.wall(-7.6, 7.6, 4.3, 7, .04, mat(L.OFFICE, GLASS, 1)); F.box(13.8, 22, 0, 7.4, -16, -1, OLD, 'u'); F.wall(-21, 21, .2, 3, -.3, mat(L.FARSHOP, 0xc0b8a8, night(.6, 4))); return; }
  windows(F, -21.4, 2.8, 4.3, 7, -.88, 8, mat(L.OFFICE, GLASS, lit(3, 5, 1)), { gap: .22, sill: WHITE, out: .06 }); windows(S, -7.8, 7.8, 4.3, 7, .02, 5, mat(L.OFFICE, GLASS), { gap: .22, sill: WHITE, out: .06 });
  F.board('bank', -6.2, 7.75, 4.6, -.48, 90); F.board('bank', -20.6, 7.75, 4.6, -.48, 90); S.board('bank', -2, 7.75, 4.6, .4, 90);
  shops(F, -21.6, 3.2, .12, 2.7, 3.7, -4.6, -1, [0, L.TOOLS, L.PHONES, 0, L.ROLLS, L.PHONES], [0x2a4a6a, 0xd8d4c8, 0x7a2a26], { lod, seed: 2 }); F.box(-22, 3.4, 3.7, 4.05, -1, -.3, WHITE, 'b');
  cloth(F, -21.4, -14.6, 3.6, -.4, 1.7, .6, [0xc42a26, 0xb8201e], lod); if (!lod) for (const u of [-21, -15]) F.bar([u, 0, 1.25], [u, 3, 1.25], .03, LINE);
  F.box(4.6, 13, 4.2, 17.8, -.4, 0, FRAME, 'b'); for (let k = 0; k < 4; k++) for (let i = 0; i < 4; i++) { const u = 5 + i * 1.95, v = 4.7 + k * 3.2; F.wall(u, u + 1.6, v, v + 2.5, .03, mat(L.WINDOW, 0x9fb0b4, lit(i, k + 9, .45))); if (!lod) F.fine(() => { F.box(u - .06, u + 1.66, v + 1.2, v + 1.28, .03, .08, LINE, 'b'); F.box(u + .76, u + .84, v, v + 2.5, .03, .08, LINE, 'b'); }); }
  F.box(13, 13.6, 4.2, 18.4, -.4, .1, BLACK, 'b'); shops(F, 4.2, 13.4, .12, 2.8, 3.9, -4.2, -.3, [L.TOOLS, L.PANEL, L.ROLLS], [0x1f7a78, 0x23302e], { lod, seed: 5 }); F.board('pump', 4.8, 2.92, 3.8, -.18, 60);
  const [E, e] = sideOf(F, [13.6, -.4], [13.6, -18]); sideWall(E, e, 18.4, 6, 0x4a4a4a, lod, { seed: 4, foot: 7.4 });
  F.box(13.8, 22, 0, 7.4, -16, -1, OLD, 'u', 1, .85); windows(F, 14.2, 21.8, 4.6, 6.4, -.97, 4, mat(L.GRILLE, 0xffffff), { gap: .5, sill: OLD }); F.box(13.7, 22, 7.4, 8.1, -1.4, -.8, OLD, 'bu'); shops(F, 13.9, 21.9, .12, 2.7, 3.7, -4.6, -.9, [L.TOOLS, 0, L.PHONES], [0x2f6f5a, 0xb03a2a, 0xd8c24a], { lod, seed: 7 }); cloth(F, 14, 21.8, 3.9, -.8, 1.7, .6, [0x8a8f86, 0xa8a496], lod); coolers(F, [[15.4, 4.2], [19.6, 4.2], [6.3, 13.2], [10.2, 10]], .02, lod);
}
export default {
  id: 'ublFowara', at: { x: -857.4, z: -1447.9, heading: 180 }, size: [45.2, 21, 21.8], up: 1,
  signs: { bank: { en: 'UBL', ur: '', bg: '#1f5a86', fg: '#ffffff', c2: '#ffffff', shape: 4 }, pump: { en: 'IQBAL PUMP HOUSE', ur: 'پمپ ہاؤس', bg: '#1f7a78', fg: '#ffffff', c2: '#ffe08a', shape: 4, res: .4375 } },
  near(F) { build(F.sub(0, 0, -2.5), 0); }, middle(F) { build(F.sub(0, 0, -2.5), 1); }, far(F) { build(F.sub(0, 0, -2.5), 2); },
  solid: [{ box: [-22.6, 22.2, -20.8, -2.4], y1: 21.8 }, { box: [-21.6, 22, -2.5, -.75], y0: 2.3, y1: 4.2 }], room: [[-22, 22, -2.4, 0]],
  things: [{ t: 'fruit', u: -18, d: -1.4, turn: 0 }, ...[-9, -8, -7, -1.4, -.3, 6.2, 7.3, 8.4, 16.4, 17.5].map(u => ({ t: 'bike', u, d: -1.2, turn: 80 + roll(u, 1) * 14 }))],
  people: [{ kind: 'man', pose: 'talk', u: -12.4, d: -.6, look: 80 }, { kind: 'chadar', pose: 'talk', u: -11.3, d: -.5, look: -80 }, { kind: 'man', pose: 'stand', u: 2.4, d: -1.4, look: 20 }, { kind: 'woman', pose: 'stand', u: 11.8, d: -1.2, look: 160 }],
  lights: [-16, -6, 1, 9, 18].map(u => ({ u, v: 0, d: -.7, colour: 0xf4f4ea, power: 1, radius: 8 })),
};
