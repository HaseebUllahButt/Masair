// The first 200 metres: garden walls and old trees on both sides, no shops. From the ride film of November 2026.
import { L, mat } from '../../city/placekit.js';
import { gardenWall, row } from './parts.js';
const IVY = [0x4f7034, 0x638541, 0x44622f];
/** ivy that hangs over a wall from u0 to u1 */
function ivy(F, u0, u1, h, lod) {
  const step = lod ? .4 : .2, n = Math.round((u1 - u0) / step), w = (u1 - u0) / n, q = (i, k) => { const s = Math.sin(i * 12.9898 + k * 78.233 + u0) * 43758.5453; return s - Math.floor(s); };
  // small round tufts in three layers: few near the lower edge, many at the top of the wall
  for (let i = 0; i < n; i++) for (let k = 0; k < (lod ? 2 : 3); k++) { const wave = .5 + .5 * Math.sin((u0 + i * w) * 1.3 + u0), reach = h * (.08 + .3 * wave * q(i, 9)); if (k && q(i, k) > .35 + .5 * wave) continue;
    const r = (lod ? .3 : .2) * (.8 + .5 * q(i, k + 3)), u = Math.max(u0 + r, Math.min(u1 - r, u0 + (i + .5) * w + (q(i, k + 6) - .5) * w)), v = h + .12 - k * reach * .5 - q(i, k + 11) * .1, d = .012 + .03 * q(i, k + 14) + k * .004, c = mat(L.LEAF, IVY[(i + k * 2) % 3]);
    F.face([[u - r * .5, v - r * .85, d], [u + r * .5, v - r * .85, d], [u + r, v - r * .1, d + .01], [u + r * .55, v + r * .7, d], [u - r * .55, v + r * .7, d], [u - r, v, d + .01]], c, k ? .82 : 1); }
  for (let i = 0; i < n / 3; i++) { const a = u0 + i * 3 * w, z = Math.min(u1, a + 3.3 * w), y = h + .16 + .16 * q(i, 20); F.face([[a, h, .01], [z, h, .01], [z, y, -.16], [a, y + .05, -.16]], mat(L.LEAF, IVY[i % 3])); F.face([[a, y + .05, -.16], [z, y, -.16], [z, h + .05, -.44], [a, h + .05, -.44]], mat(L.LEAF, IVY[(i + 1) % 3])); }
}
/** the flag painted on the wall: white by the pole, green with moon and star */
function flag(F, u, v, w, h, d) { F.plain(() => { F.wall(u, u + w * .25, v, v + h, d, mat(L.PLASTER, 0xf4f2ea)); F.wall(u + w * .25, u + w, v, v + h, d, mat(L.PLASTER, 0x0f5a32)); const x = u + w * .62, y = v + h * .5, r = h * .3, white = mat(L.PLASTER, 0xf7f5ee);
  for (let i = 0; i < 9; i++) { const p = k => { const a = (.62 + k / 9 * 4.6); return [[x + Math.cos(a) * r, y + Math.sin(a) * r], [x + r * .22 + Math.cos(a) * r * .8, y + r * .2 + Math.sin(a) * r * .8]]; }, [a, b] = p(i), [c, e] = p(i + 1); F.face([[...a, d + .01], [...c, d + .01], [...e, d + .01], [...b, d + .01]], white); }
  for (let i = 0; i < 5; i++) { const a = i * 1.2566 + .9, q = .1 * h, X = x + r * .5, Y = y + r * .5; F.face([[X + Math.cos(a) * q, Y + Math.sin(a) * q, d + .012], [X + Math.cos(a + 1.2) * q * .42, Y + Math.sin(a + 1.2) * q * .42, d + .012], [X + Math.cos(a - 1.2) * q * .42, Y + Math.sin(a - 1.2) * q * .42, d + .012]].reverse(), white); } }); }
const wide = (id, at, w, deep, h, o) => ({ id, at, size: [w, deep, h], room: [[-w / 2, w / 2, -deep, -.9], [-w / 2, w / 2, 0, 3.6]], ...o, solid: [{ box: [-w / 2, w / 2, -.9, 0], y0: 0, y1: 3.4 }, ...(o.solid ?? [])] });

/** the low hotel: white, deep verandah with arches, long tin roof */
function hotel(F, u0, u1, d, lod) {
  const n = Math.round((u1 - u0) / 3), w = (u1 - u0) / n, wall = mat(L.PLASTER, 0xefe9dc), roof = mat(L.SHEET, 0x9a4a3c), e = .5, m = d - 5.5;
  F.box(u0, u1, 0, 4, d - 11, d - 2.4, wall, 'ut', 1, .8); if (!lod) { for (let i = 0; i < n; i++) { const a = u0 + i * w; F.arch(a, a + w, 0, 4, d - .35, d, { a0: a + .35, a1: a + w - .35, spring: 2.3, top: 3.3, seg: 5 }, wall); F.wall(a + .9, a + w - .9, .9, 2.8, d - 2.38, mat(L.WINDOW, 0xffffff), 1, 1, [1, 1]); } } else F.box(u0, u1, 3, 4, d - .35, d, wall, '');
  F.face([[u0 - e, 3.95, d + e], [u1 + e, 3.95, d + e], [u1 - 2.5, 6.9, m], [u0 + 2.5, 6.9, m]], roof); F.face([[u1 + e, 3.95, d - 11 - e], [u0 - e, 3.95, d - 11 - e], [u0 + 2.5, 6.9, m], [u1 - 2.5, 6.9, m]], roof); F.face([[u0 - e, 3.95, d - 11 - e], [u0 - e, 3.95, d + e], [u0 + 2.5, 6.9, m]], roof); F.face([[u1 + e, 3.95, d + e], [u1 + e, 3.95, d - 11 - e], [u1 - 2.5, 6.9, m]], roof);
}
/** a long shed with a red tin roof, gable ends to the sides */
function shed(F, u0, u1, d1, deep, h, top, wall, roof) { const m = d1 - deep / 2; F.box(u0, u1, 0, h, d1 - deep, d1, wall, 'ut', 1, .8); F.face([[u0 - .4, h - .1, d1 + .5], [u1 + .4, h - .1, d1 + .5], [u1 + .4, top, m], [u0 - .4, top, m]], roof); F.face([[u1 + .4, h - .1, d1 - deep - .5], [u0 - .4, h - .1, d1 - deep - .5], [u0 - .4, top, m], [u1 + .4, top, m]], roof); F.face([[u0, h, d1 - deep], [u0, h, d1], [u0, top - .1, m]], wall); F.face([[u1, h, d1], [u1, h, d1 - deep], [u1, top - .1, m]], wall); }
const CREAM = mat(L.PLASTER, 0xe2cf9f), TIN = mat(L.SHEET, 0xa85a48), T = (kind, u, d, size) => ({ kind, u, d, size });

const wallA = wide('flashmanWallA', { x: -1054.3, z: 897.3, heading: 183.6 }, 42.2, 9, 8.4, { solid: [],
  near(F) { gardenWall(F, -20, 6, -.1, 2.5, { panel: 0xe3dfd4, post: 0xcfcabd }); gardenWall(F, 6, 21, -.1, 2.3); flag(F, -15, .45, 3.2, 1.75, -.02); ivy(F, -8, -1, 2.5); },
  middle(F) { gardenWall(F, -20, 6, -.1, 2.5, { panel: 0xe3dfd4, lod: 1 }); gardenWall(F, 6, 21, -.1, 2.3, { lod: 1 }); flag(F, -15, .45, 3.2, 1.75, -.02); },
  far(F) { F.box(-20, 20, 0, 2.4, -.3, -.1, mat(L.PLASTER, 0xb9b8a6), 'u'); },
  trees: row(-13, 5, -5.8, [0, 1], 1.25) });

const wallB = wide('flashmans', { x: -1012.9, z: 875.7, heading: 132.1 }, 59.4, 31, 8.4, { replaces: ['flashmans'],
  signs: { name: { en: "Flashman's Hotel", ur: 'فلیش مینز ہوٹل', bg: '#1f4a3c', fg: '#f3e6c4', c2: '#d9b45a', shape: 4 } }, solid: [{ box: [-22, 20, -30.6, -17.8], y0: 0, y1: 7.4 }, ],
  near(F) { gardenWall(F, -29.6, -4, -.1, 2.3); gardenWall(F, 2.7, 28, -.1, 2.3); for (const u of [-4, 2]) { F.box(u, u + .7, 0, 3, -.75, -.05, mat(L.STONE, 0xd8cfbd), 'u', 1, .75); F.box(u - .1, u + .8, 3, 3.16, -.85, 0, mat(L.STONE, 0xc4baa6), 'u'); }
    F.fine(() => { for (let i = 0; i < 22; i++) F.box(-3.2 + i * .24, -3.17 + i * .24, .15, 2.1, -.42, -.39, mat(L.METAL, 0x24352c), 'tu'); }); for (const v of [.2, 1.2, 2.05]) F.box(-3.3, 2, v, v + .06, -.43, -.38, mat(L.METAL, 0x24352c), ''); F.board('name', 3.6, .85, 4.4, -.14);
    ivy(F, 12, 20, 2.3); hotel(F, -21, 19, -18.5, 0); },
  middle(F) { gardenWall(F, -29.6, -4, -.1, 2.3, { lod: 1 }); gardenWall(F, 2.7, 28, -.1, 2.3, { lod: 1 }); hotel(F, -21, 19, -18.5, 1); },
  far(F) { F.box(-28, 28, 0, 2.4, -.3, -.1, mat(L.PLASTER, 0x8f9a78), 'u'); F.box(-21, 19, 0, 4, -29, -19, mat(L.PLASTER, 0xefe9dc), 'ut'); F.face([[-21.5, 4, -18], [19.5, 4, -18], [17, 6.9, -24], [-19, 6.9, -24]], mat(L.SHEET, 0x9a4a3c)); },
  lights: [{ u: -1, d: 1, colour: 0xffd9a0, power: 1, radius: 7 }], trees: [T(0, -17, -5.8, 1.25), T(1, -7.4, -5.8, 1.1), T(0, 9, -5.8, 1.25), T(1, 18.6, -5.8, 1.2)] });

const wallC = wide('flashmanWallC', { x: -978, z: 836.8, heading: 131.7 }, 44, 58, 8.4, { size: [62, 58, 8.4], solid: [{ box: [-30, 10, -57, -11], y0: 0, y1: 7.4 }], room: [[-22, 22, -11, -.9], [-22, 22, 0, 3.6]], // the wings of the hotel stand low behind the trees
  near(F) { gardenWall(F, -22, 22, -.1, 2.4, { panel: 0xcfccc4 }); ivy(F, -2, 5, 2.4); hotel(F, -28.5, 8.5, -12, 0); hotel(F, -28.5, 8.5, -40, 1); },
  middle(F) { gardenWall(F, -22, 22, -.1, 2.4, { panel: 0xcfccc4, lod: 1 }); hotel(F, -28.5, 8.5, -12, 1); },
  far(F) { F.box(-22, 22, 0, 2.4, -.3, -.1, mat(L.PLASTER, 0xa3a58e), 'u'); F.box(-28, 8, 0, 5.6, -21, -13, mat(L.PLASTER, 0xc99a86), 'u'); }, trees: row(-17, 17, -5.8, [0, 1], 1.2) });

const CHURCH = { x: -997.7, z: 900, heading: 312.4 };
const church = wide('churchWall', CHURCH, 50, 8, 7.4, { solid: [], // St Paul's stands behind it. No dated picture shows it, so its ground stays open: no guessed houses there
  room: [[-25, 25, -8, -.9], [-25, 25, 0, 3.6], [-8, 37, -50, -8]],
  near(F) { gardenWall(F, -25, -8, -.1, 1.9, { panel: 0xd6d2c6 }); gardenWall(F, -4, 25, -.1, 1.9, { panel: 0xcfcabd }); for (const u of [-8, -4.6]) F.box(u, u + .6, 0, 2.8, -.7, -.05, mat(L.BRICK, 0xa8604a), 'u', 1, .75); },
  middle(F) { gardenWall(F, -25, -8, -.1, 1.9, { panel: 0xd6d2c6, lod: 1 }); gardenWall(F, -4, 25, -.1, 1.9, { panel: 0xcfcabd, lod: 1 }); }, far(F) { F.box(-25, 25, 0, 1.9, -.3, -.1, mat(L.PLASTER, 0xc9c4b4), 'u'); },
  trees: [...row(-21, -11, -4.6, [1]), ...row(7, 22, -4.6, [0, 1])] });

const sheds = wide('messSheds', { x: -958, z: 856.1, heading: 311.9 }, 62, 15, 6.8, { solid: [{ box: [-30.6, 30.6, -14.6, -3.2], y0: 0, y1: 6.8 }], // army mess lines on the right before the round track
  near(F) { gardenWall(F, -31, 31, -.1, 2, { panel: 0xd3d5d2, post: 0x55595c, bay: 3 }); shed(F, -30, -3, -4, 10, 3.7, 6.4, CREAM, TIN); shed(F, 1, 30, -4, 10, 3.5, 6, CREAM, mat(L.SHEET, 0xb06a55)); F.plain(() => { for (let u = -28; u < 29; u += 4.5) if (Math.abs(u + 1) > 3) F.wall(u, u + 1.2, 1.3, 2.7, -3.98, mat(L.WINDOW, 0xffffff), 1, 1, [1, 1]); }); },
  middle(F) { gardenWall(F, -31, 31, -.1, 2, { panel: 0xd3d5d2, lod: 1 }); shed(F, -30, -3, -4, 10, 3.7, 6.4, CREAM, TIN); shed(F, 1, 30, -4, 10, 3.5, 6, CREAM, mat(L.SHEET, 0xb06a55)); },
  far(F) { F.box(-31, 31, 0, 2, -.3, -.1, mat(L.PLASTER, 0xc9cbc6), 'u'); shed(F, -30, 30, -4, 10, 3.6, 6.2, CREAM, TIN); }, trees: [T(1, -1, -2.1, .55)] });
const lines = wide('messLines', { x: -898.8, z: 793.5, heading: 314.9 }, 62, 15, 6.9, { solid: [{ box: [-30.4, 30.4, -14.8, -5.6], y0: 0, y1: 6.4 }], // more red roofs behind trees, opposite the Metro office
  near(F) { gardenWall(F, -31, 31, -.1, 2.1, { panel: 0xd9cba6, post: 0xb7a884 }); shed(F, -29.8, -2, -6.4, 7.8, 3.4, 5.9, CREAM, TIN); shed(F, 2, 29.8, -6.4, 7.8, 3.4, 5.9, CREAM, TIN); },
  middle(F) { gardenWall(F, -31, 31, -.1, 2.1, { panel: 0xd9cba6, lod: 1 }); shed(F, -29.8, -2, -6.4, 7.8, 3.4, 5.9, CREAM, TIN); shed(F, 2, 29.8, -6.4, 7.8, 3.4, 5.9, CREAM, TIN); },
  far(F) { F.box(-31, 31, 0, 2.1, -.3, -.1, mat(L.PLASTER, 0xc6bd98), 'u'); shed(F, -29.8, 29.8, -6.4, 7.8, 3.4, 5.9, CREAM, TIN); }, trees: row(-27, 27, -3, [1], .62, 9.5) });
// one more of the same sheds, on the corner before the round track
const corner = { id: 'messCorner', at: { x: -929.1, z: 826.1, heading: 313.3 }, size: [19.6, 9, 5.9], signs: {}, solid: [{ box: [-9.7, 9.7, -8.8, 0], y0: 0, y1: 5.9 }], room: [[-9.7, 9.7, -20, 0]],
  near(F) { shed(F, -9, 9, -.6, 7.4, 3.4, 5.7, CREAM, TIN); F.plain(() => { for (let u = -7.6; u < 7; u += 3.4) F.wall(u, u + 1.2, 1.2, 2.6, -.58, mat(L.WINDOW, 0xffffff), 1, 1, [1, 1]); }); }, middle(F) { shed(F, -9, 9, -.6, 7.4, 3.4, 5.7, CREAM, TIN); }, far(F) { shed(F, -9, 9, -.6, 7.4, 3.4, 5.7, CREAM, TIN); } };
export default [wallA, wallB, wallC, church, sheds, lines, corner];
