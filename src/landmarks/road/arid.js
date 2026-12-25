// The gate of Arid Agriculture University, north 7110, right: brick piers, a wide tiled roof with the white name board, the brick wall, the second gate,
// the great purple flower pot in its yellow frame and the trees cut into steps. Shape from street pictures of April and September 2026 and an older photo of the gate.
import { L, mat, night, fence, windows, WARM } from './parts.js';
const BRICK = mat(L.BRICK, 0xb4604a), CAP = mat(L.CONCRETE, 0xcfc6b6), TILE = mat(L.SHEET, 0xb0503f), CREAM = mat(L.PLASTER, 0xece7da), IRON = mat(L.METAL, 0x23282a), GREEN = mat(L.LEAF, 0x5c8a3c), YEL = mat(L.METAL, 0xd9a92c), VIOLET = mat(L.LEAF, 0xa45fb0);
const G = -9.4; // front of the gate; the service lane runs before it
/** hipped roof: eaves a wide and b deep, flat ridge */
function hip(F, u0, u1, v, d0, d1, h, m, inset = 1.7) { const m0 = (d0 + d1) / 2, a = u0 + inset, b = u1 - inset; F.face([[u0, v, d1], [u1, v, d1], [b, v + h, m0], [a, v + h, m0]], m); F.face([[u1, v, d0], [u0, v, d0], [a, v + h, m0], [b, v + h, m0]], m); F.face([[u1, v, d1], [u1, v, d0], [b, v + h, m0]], m); F.face([[u0, v, d0], [u0, v, d1], [a, v + h, m0]], m); F.box(u0, u1, v - .3, v, d0, d1, CREAM, ''); }
function main(F, lod) {
  for (const s of [-1, 1]) { const u = s * 5.3; F.box(u - 1.45, u + 1.45, 0, 5.1, G - 3.6, G, BRICK, 'u', 1, .75); if (lod > 1) continue; F.box(u - 1.5, u + 1.5, 0, .4, G - 3.65, G + .06, mat(L.STONE, 0x9a8f82), 'bu'); F.box(u - .55, u + .55, 1.1, 2.4, G, G + .05, CREAM, 'b'); F.wall(u - .42, u + .42, 1.22, 2.28, G + .06, mat(L.GRILLE, 0x6b6f70, night(.6, 1))); F.box(u - .55, u + .55, 3.7, 4.5, G, G + .03, IRON, 'b'); for (const x of [-1.45, 1.27]) F.box(u + x, u + x + .18, .4, 5.1, G, G + .16, CREAM, 'bu'); }
  F.box(-6.9, 6.9, 5.1, 5.35, G - 4, G + .6, CREAM, ''); hip(F, -8.6, 8.6, 5.65, G - 4.8, G + 1.4, 1.35, TILE); F.box(-5.4, 5.4, 5.75, 7.55, G + .15, G + .3, mat(L.PANEL, 0xf0eee6, 25), 'u'); if (lod > 1) return; F.board('name', -3.6, 5.8, 6.9, G + .3, 80); F.box(-3.84, 3.84, 5.0, 5.12, G - 3.4, G - .2, CREAM, 't'); F.plain(() => F.box(-.5, .5, 4.94, 5.0, G - 1.6, G - 1.2, mat(L.METAL, 0xfff3d8, WARM), 't'));
  for (const s of [-1, 1]) { const H = F.sub(s * 3.82, 0, G - 3.2, s > 0 ? 1.35 - Math.PI : -1.35); if (lod) H.box(0, 3.4, .1, 2.2, -.03, .03, mat(L.GRILLE, 0x5a6062), ''); else fence(H, 0, 3.4, 0, 2.3, IRON, { step: 1.7, bars: .17 }); }
}
function wall(F, u0, u1, lod) { F.box(u0, u1, 0, 2.3, G - .35, G, BRICK, 'u', 1, .75); if (lod > 1) return; F.box(u0, u1, 2.3, 2.42, G - .42, G + .07, CAP, 'u'); if (lod) return; for (let u = u0; u <= u1 - .3; u += 3.6) F.box(u, u + .4, 0, 2.5, G - .4, G + .06, BRICK, 'u', 1, .75); F.fine(() => { for (let i = 0, u = u0 + 1; u < u1 - 1.4; u += 2.1, i++) F.plain(() => F.wall(u, u + .5 + i % 3 * .15, 1 + i % 2 * .2, 1.7, G + .015, mat(L.POSTERS, 0xe8e6de))); }); }
/** the tall pot covered with purple flowers inside a yellow frame */
function pot(F, u, d, lod) { const n = lod ? 7 : 14; F.lathe(u, d, [[.3, .1], [.24, .35], [.46, .8], [.68, 1.45], [.66, 1.95], [.4, 2.45], [.36, 2.65], [.56, 2.95], [.5, 3]], n, VIOLET); F.box(u - .5, u + .5, 0, .1, d - .5, d + .5, CAP, 'u'); for (const x of [-.72, .72]) for (const y of lod ? [0] : [-.55, .55]) F.bar([u + x, 0, d + y], [u + x * .82, 3.5, d + y * .8], .045, YEL); for (const y of lod ? [0] : [-.44, .44]) F.bar([u - .6, 3.48, d + y], [u + .6, 3.48, d + y], .045, YEL); if (!lod) for (const x of [-.6, .6]) F.bar([u + x, 3.48, d - .44], [u + x, 3.48, d + .44], .045, YEL); }
/** a bush cut into round steps */
function steps(F, u, d, lod) { F.tube(u, d, 0, 2.2, .07, .06, 5, mat(L.BARK, 0x7a6248), false); const n = lod ? 6 : 10; for (const [v, r, h] of [[.1, .6, .42], [.72, .5, .34], [1.24, .42, .32], [1.74, .36, .32]]) F.lathe(u, d, [[.05, v], [r, v + .08], [r * 1.04, v + h * .6], [.05, v + h]], n, GREEN); F.lathe(u, d, [[.1, 2.15], [.56, 2.4], [.64, 2.8], [.36, 3.25], [.02, 3.4]], n, GREEN); }
function second(F, lod) { // the smaller way in with its low red roof behind
  for (const u of [16.4, 22.2]) F.box(u - .5, u + .5, 0, 2.5, G - .6, G + .1, BRICK, 'u', 1, .75); F.box(15.4, 23.4, 0, 3, -14.6, -12.6, mat(L.PLASTER, 0x7d6a5e), 'u'); hip(F, 14.6, 24.2, 3.3, -15.1, -11.2, 1.1, TILE, 1.2); if (lod > 1) return; for (const u of [15.4, 18, 20.6, 23.2]) F.box(u - .14, u + .14, 0, 3.0, -11.9, -11.6, CREAM, 'tu'); F.board('info', 17.4, 3.35, 3.6, -11.38, 60); F.wall(18.4, 20.2, 0, 2.4, -12.58, mat(L.GRILLE, 0x8a8f90)); if (!lod) fence(F.sub(16.9, 0, G - .3, -1.3), 0, 2.4, 0, 2.1, IRON, { step: 1.2, bars: .17 });
}
function build(F, lod) {
  main(F, lod); wall(F, -60, -26, lod); wall(F, -26, -6.8, lod); campus(F, lod); wall(F, 6.8, 15.9, lod); wall(F, 22.7, 27, lod); second(F, lod); if (lod > 1) return; pot(F, -11.5, -.7, lod); for (const u of [-6.4, 6.4, 17.5]) steps(F, u, -.65, lod);
  F.paving(-26, 27, G, -5.4, mat(L.PAVE, 0xb7a994), .04, 5); F.paving(-3.8, 3.8, -16.6, G, mat(L.PAVE, 0xa79c8d), .04, 5); if (lod) return;
  F.fine(() => { for (const u of [-24, -21, -18, -15, 9, 12, 25]) F.lathe(u, G + .8, [[.35, 0], [.62, .35], [.55, .8], [.05, 1.05]], 7, u % 2 ? GREEN : mat(L.LEAF, 0xb7a83a)); });
}
/** the college block that stands among the trees. Place and width from OpenStreetMap; its look is a guess, the pictures show only roofs between crowns */
function campus(F, lod) {
  const B = mat(L.BRICK, 0xa8553e), C = mat(L.CONCRETE, 0xb9b3a6), W = mat(L.WINDOW, 0xffffff); F.box(9, 45, 0, 10.6, -46, -29, B, 'u', 1, .8); F.box(8.6, 45.4, 10.6, 11.2, -46.4, -28.4, C, ''); if (lod > 1) return; F.board('bank', 11, 3.5, 5, -28.4, 60);
  for (let k = 0; k < 3; k++) { F.box(9, 45, 3.35 + k * 3.5, 3.6 + k * 3.5, -29, -28.5, C, 'bud'); windows(F, 9.6, 44.4, 1.1 + k * 3.5, 2.8 + k * 3.5, -28.97, lod ? 5 : 11, W, { sill: C }); } if (!lod) for (let i = 0; i <= 11; i++) F.box(9.6 + i * 34.8 / 11 - .16, 9.6 + i * 34.8 / 11 + .16, 0, 10.6, -29, -28.6, C, 'tu');
}
export default {
  id: 'aridGate', at: { x: 1381.8, z: -5404.1, heading: 288.8 }, size: [120.6, 46.6, 11.3],
  signs: { bank: { en: 'Bank of Punjab', ur: 'بینک آف پنجاب', bg: '#e8e4da', fg: '#a8431f', c2: '#a8431f', shape: 4 }, name: { en: 'Arid Agriculture University', ur: 'پیر مہر علی شاہ یونیورسٹی', bg: '#f0eee6', fg: '#157a94', c2: '#157a94', shape: 4 }, info: { en: 'Facilitation Centre', ur: '', bg: '#f0eee6', fg: '#1f5f3a', c2: '#1f5f3a', shape: 4 } },
  near(F) { build(F, 0); }, middle(F) { build(F, 1); }, far(F) { build(F, 2); },
  solid: [{ box: [-6.95, -3.7, G - 3.8, G + .3], y0: 0, y1: 5.4 }, { box: [3.7, 6.95, G - 3.8, G + .3], y0: 0, y1: 5.4 }, { box: [-8.7, 8.7, G - 4.9, G + 1.5], y0: 5.05, y1: 7.7 }, { box: [-60.2, -6.8, G - .6, G + 1.5], y0: 0, y1: 2.6 }, { box: [8.5, 45.5, -46.5, -28.3], y0: 0, y1: 11.3 }, { box: [6.8, 27.1, G - .9, G + 1.5], y0: 0, y1: 2.6 }, { box: [14.5, 24.3, -15.3, -9.2], y0: 0, y1: 4.6 }, { box: [-12.4, -10.6, -1.3, -.02], y0: 0, y1: 3.6 }, { box: [-3.9, -2.9, -16.2, -12.4], y0: 0, y1: 2.4 }, { box: [2.9, 3.9, -16.2, -12.4], y0: 0, y1: 2.4 }, ...[-6.4, 6.4, 17.5].map(u => ({ box: [u - .65, u + .65, -1.15, -.01], y0: 0, y1: 3.4 }))],
  room: [[-26, 27, -10, -5.4], [-3.8, 3.8, -16.6, -9], [-74, -5, -30, -8], [5, 47, -28.3, -16]],
  trees: [['ashok', 11.5, -12.4, .9], ['shisham', -13, -12, 1], ['neem', -23, -11.5, 1], ['mulberry', -32, -11, 1.05], ['shisham', -42, -12, 1.1], ['neem', -52, -11.5, 1], ['shisham', -61, -12, 1], ['shisham', -18, -21.5, 1.15], ['neem', -29, -21, 1.1], ['shisham', -40, -22, 1.1], ['eucalyptus', -51, -22, 1], ['mulberry', 32, -11.3, .95], ['shisham', 9, -23.8, 1], ['neem', 19, -24, .9], ['mulberry', 28, -24, .9], ['shisham', 37, -24, .9]].map(([kind, u, d, size]) => ({ kind, u, d, size })),
  lights: [{ u: 0, v: 0, d: -8, colour: 0xffe2b0, power: 1.1, radius: 9 }, { u: 19.3, v: 0, d: -10, colour: 0xffe2b0, power: .7, radius: 7 }, { u: -11.5, v: 0, d: .5, colour: 0xf4e4ff, power: .5, radius: 5 }],
  replaces: ['arid'],
};
