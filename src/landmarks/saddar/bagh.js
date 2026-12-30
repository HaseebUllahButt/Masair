// Murree Road, north 2255 to 2790, between Liaquat Bagh and Committee Chowk: the wall of the girls' school (left), the school wall with the fruit carts and the
// long wall of the graveyard Shah di Tahlian (right), two big adverts on steel posts (left). Look: KartaView photos of March 2022 and June 2024, ride film of
// November 2026 (f002, f003, f011, f012, f016 to f019). Places are about 8 m exact, heights are read from pictures. docs/SADDAR.md says what is estimated.
import { L, mat, night } from '../../city/placekit.js';
import { fence } from '../road/parts.js';
import { green } from './bushes.js';
import { fore } from './marrir.js';
const P = (l, c, g) => mat(l, c, g), sg = (en, bg, fg = '#ffffff', c2 = fg, ur = '', shape = 4) => ({ en, ur, bg, fg, c2, shape }), T = (kind, u, d, size) => ({ kind, u, d, size });
const forms = fn => ({ near: F => fn(F, 0), middle: F => fn(F, 1), far: F => fn(F, 2) }), at = (x, z, heading) => ({ x, z, heading });
const STEEL = P(L.METAL, 0x7d7a74), DARK = P(L.METAL, 0x24262a), CONC = P(L.CONCRETE, 0xb0aba0), WALK = P(L.PAVE, 0xbfb5a3), GRASS = P(L.LEAF, 0x7c9a4c);
/** a pointed arch, u0 to u1, its spring at v1 and its tip at v2 */
const arch = (u0, u1, v0, v1, v2, d) => { const c = (u0 + u1) / 2, w = (u1 - u0) / 2, o = [[u0, v0, d], [u1, v0, d]]; for (const [a, b] of [[1, 0], [.86, .42], [.55, .78], [0, 1], [-.55, .78], [-.86, .42], [-1, 0]]) o.push([c + a * w, v1 + b * (v2 - v1), d]); return o; };

/** the dark bronze urn of the parks office with stiff leaves */
function urn(F, u, d, lod) {
  const n = lod ? 7 : 14, B = P(L.METAL, 0x3d3933); F.box(u - .42, u + .42, 0, .3, d - .42, d + .42, B, 'u'); F.lathe(u, d, [[.2, .3], [.16, .5], [.4, .75], [.52, 1.05], [.5, 1.4], [.62, 1.62], [.62, 1.7], [.36, 1.7]], n, B); if (lod) { F.tube(u, d, 1.7, 2.4, .15, .55, 5, P(L.LEAF, 0x55753a)); return; }
  for (let k = 0; k < 16; k++) { const a = k * 2.4, l = .6 + k % 3 * .12, up = .7 - k % 4 * .16, x = Math.cos(a), z = Math.sin(a), m = P(L.LEAF, [0x4f6f34, 0x67853f][k % 2]), q = [[u - z * .06, 1.68, d + x * .06], [u + z * .06, 1.68, d - x * .06], [u + x * l, 1.75 + up, d + z * l]]; F.face(q, m); F.face(q.slice().reverse(), m); }
}
/** the girls' school: a tall peach wall with an arched gate, then a lower wall with battlements, a blue board, urns and benches on the tiled walk */
function girls(F, lod) {
  const W = 25, A = P(L.STAIN, 0xd9bd94), BAND = P(L.PLASTER, 0x8f5a44), LOW = P(L.STAIN, 0xbba784), BLUE = P(L.PLASTER, 0x4d6a86), g = -13; F.box(-W, 3, 0, 5.1, -.5, 0, A, 'u', 1, .75); F.box(3, W, 0, 2.9, -.42, 0, LOW, 'u', 1, .75);
  F.box(-W, 3, 5.1, 5.35, -.62, .16, BLUE, ''); if (lod > 1) return; for (let i = 0; i < 9; i++) F.box(3.4 + i * 2.4, 4.6 + i * 2.4, 2.9, 3.45, -.42, 0, LOW, 'u', 1, .9);
  for (const u of [-24.8, -18.6, -16.2, -10.4, -4, 2.4]) F.box(u, u + .5, 0, 5.1, 0, .12, BAND, 'u'); F.box(-W, 3, .02, .8, 0, .05, P(L.STAIN, 0x8d7c66), 'b');
  F.face(arch(g - 2, g + 2, .02, 2.7, 4.5, .06), BAND); F.face(arch(g - 1.65, g + 1.65, .02, 2.6, 4.15, .1), P(L.METAL, 0x39403f)); if (lod) return;
  F.fine(() => { for (let i = -3; i <= 3; i++) F.box(g + i * .47 - .02, g + i * .47 + .02, .1, 2.7, .1, .14, DARK, 'b'); for (const v of [.5, 1.6, 2.6]) F.box(g - 1.6, g + 1.6, v, v + .06, .1, .15, DARK, 'b'); });
  for (const u of [-22, -7.4, -1]) { F.box(u - .5, u + .5, 2.5, 3.7, .01, .03, P(L.WINDOW, 0x6d6a5e), 'b'); F.box(u - .65, u + .65, 3.7, 3.85, 0, .2, BLUE, 'b'); }
  F.paving(-W, W, 0, 3.4, WALK, .04, 4); for (const u of [-21, -5.5]) urn(F, u, 2.4, lod);
  for (const u of [-18, -8.6]) { F.box(u - .85, u + .85, .42, .5, 1.6, 2.05, P(L.WOOD, 0x7a5a3a), ''); F.box(u - .85, u + .85, .62, .95, 1.55, 1.6, P(L.WOOD, 0x7a5a3a), ''); for (const s of [-.75, .67]) F.box(u + s, u + s + .08, 0, .45, 1.6, 2, DARK, 'tu'); }
  for (const u of [-3.2, -.3]) F.box(u, u + .08, 0, 1.75, 2.36, 2.44, STEEL, 'tu'); F.box(-3.4, 0, 1.75, 3.3, 2.36, 2.44, P(L.PANEL, 0x2a5f9a), ''); F.board('girls', -3.1, 2.05, 2.8, 2.45, 20);
  fence(F, 2, 12, 2.5, 1, STEEL, { bars: .25 }); F.bar([19, 3.4, -.3], [19, 7, -.3], .04, STEEL); F.face([[19, 6.1, -.3], [20.3, 6.2, -.3], [20.3, 6.9, -.3], [19, 6.95, -.3]], P(L.CLOTH, 0x1f7a45)); F.face([[19, 6.95, -.3], [20.3, 6.9, -.3], [20.3, 6.2, -.3], [19, 6.1, -.3]], P(L.CLOTH, 0x1f7a45));
}
/** the school wall on the other side: worn brick red plaster between piers, dense trees over it. gate: the yellow arch with the round sign */
const school = (W, gate) => (F, lod) => {
  const R = P(L.STAIN, 0xa8735c), C = P(L.PLASTER, 0x9a6550), Y = P(L.PLASTER, 0xd9b34e), g = gate ?? 99, z = gate ? g - 2.4 : W; F.box(-W, z, 0, 2.7, -.3, 0, R, 'u', 1, .7); if (gate) F.box(g + 2.4, W, 0, 2.7, -.3, 0, R, 'u', 1, .7); green(F, lod, -W, W, 2.4, 2.2, -2.2); if (lod > 1) return;
  F.box(-W, z, 2.7, 2.85, -.38, .08, C, ''); for (let i = 0, n = Math.round((z + W) / 4.2); i <= n; i++) { const u = -W + i * (z + W - .45) / n; F.box(u, u + .45, 0, 2.95, -.02, .12, C, 'bu', 1, .7); }
  if (!gate) return; F.box(g - 2.4, g - 1.7, 0, 4, -.5, .2, Y, 'u'); F.box(g + 1.7, g + 2.4, 0, 4, -.5, .2, Y, 'u'); F.box(g - 2.6, g + 2.6, 3.4, 5.3, -.5, .22, Y, ''); F.box(g - 1.7, g + 1.7, 0, 3.4, -.3, -.24, P(L.METAL, 0x4a5a66), 'b'); if (lod) return; F.board('patrick', g - 2.2, 3.85, 4.4, .24, 20);
};
/** the graveyard wall: cream piers with round caps, a pointed niche in each field, battlements in brick red and white, old trees behind */
const tahlian = W => (F, lod) => {
  const C = P(L.STAIN, 0xd6ccb4), B = P(L.PLASTER, 0x9c4f42), N = P(L.PLASTER, 0x6f6a5e), n = Math.round(2 * W / 3.1), w = 2 * W / n; F.box(-W, W, 0, 2.1, -.3, 0, C, 'u', 1, .7); F.box(-W, W, 1.72, 1.92, 0, .04, B, 'b'); green(F, lod, -W, W, 1.9, 1.8, -3); if (lod > 1) return;
  for (let i = 0; i <= n; i++) { const u = Math.min(W - .46, -W + i * w); F.box(u, u + .46, 0, 2.5, -.36, .1, C, 'u', 1, .75); if (!lod) F.lathe(u + .23, -.13, [[.26, 2.5], [.28, 2.62], [.18, 2.78], [.02, 2.86]], 8, C); }
  for (let i = 0; i < n; i++) { const a = -W + i * w + .62, c = a + (w - .78) / 2; F.face(arch(c - .72, c + .72, .3, .95, 1.6, .012), N); if (lod) continue; for (let k = 0; k < 4; k++) { const u = a + k * (w - .78) / 4 + .1; F.box(u, u + .42, 2.1, 2.42, -.28, -.02, k % 2 ? B : C, 'u'); } }
};
/** a big advert on steel posts beside the road. It faces the riders who come from Saddar */
const advert = (W, v0, H, key, ground, extra) => (F, lod) => {
  const n = lod > 1 ? 2 : 4; for (let i = 0; i < n; i++) { const u = -W * .82 + i * W * 1.64 / (n - 1); F.box(u - .14, u + .14, 0, v0 + H, -.75, -.47, STEEL, 'tu'); if (!lod) F.bar([u, v0 * .55, -.6], [u, v0 + H * .8, -.3], .05, STEEL); }
  F.box(-W, W, v0, v0 + H, -.35, -.2, P(L.PANEL, ground, night(.35, 4)), ''); if (lod > 1) return; F.board(key, -W * .3, v0 + H * .3, W * 1.2, -.18, 70); if (!lod) F.plain(() => extra(F, W, v0, H));
};
/** a steel refuse skip of the city on small wheels, sloping ends, an open top */
const skip = c => (F, lod) => {
  const M = P(L.SHEET, c), I = P(L.METAL, 0x2a2824), a = 1.15, b = .85; for (const [d, s] of [[-.05, 1], [-1.35, -1]]) { const q = [[-b, .28, d], [b, .28, d], [a, 1.35, d], [-a, 1.35, d]]; F.face(s > 0 ? q : q.slice().reverse(), M); } for (const s of [1, -1]) { const q = [[s * b, .28, -.05], [s * b, .28, -1.35], [s * a, 1.35, -1.35], [s * a, 1.35, -.05]]; F.face(s > 0 ? q : q.slice().reverse(), M, .85); }
  F.face([[-a + .05, 1.2, -.08], [a - .05, 1.2, -.08], [a - .05, 1.2, -1.32], [-a + .05, 1.2, -1.32]], I); if (lod > 1) return; F.box(-a - .06, a + .06, 1.3, 1.4, -.06, 0, M, ''); for (const u of [-.6, .6]) for (const d of [-1.15, -.3]) F.box(u - .05, u + .05, 0, .28, d - .1, d + .1, I, 'tu'); if (!lod) for (const u of [-.5, .1]) F.lathe(u, -.7, [[.3, 1.18], [.34, 1.36], [.2, 1.5], [.03, 1.54]], 7, P(L.CLOTH, u < 0 ? 0xcfc8b8 : 0x3a3a40));
};
const disc = (F, u, v, r, m, d = -.17, n = 14) => F.face(Array.from({ length: n }, (_, i) => [u + Math.cos(i / n * 6.283) * r, v + Math.sin(i / n * 6.283) * r, d]), m);
const fruit = (F, W, v, H) => { const O = P(L.PANEL, 0xf08a24, night(.3, 4)), G = P(L.PANEL, 0x5a2f6e, night(.3, 4)); F.box(-W, -W * .5, v, v + H, -.2, -.185, P(L.PANEL, 0x3d2450, night(.3, 4)), 'b'); for (let i = 0; i < 7; i++) disc(F, -W * .75 + (i % 3 - 1) * .8, v + 1 + (i / 3 | 0) * 1.1, .6, G); for (const [u, r] of [[W * .5, 1], [W * .74, 1.2]]) { disc(F, u, v + 1.1, r, O); disc(F, u, v + 1.1, r * .8, P(L.PANEL, 0xf8b04a, night(.3, 4)), -.165); } };
const kitchen = (F, W, v, H) => { for (const [u, h, c] of [[-W * .8, .62, 0xc83a44], [-W * .62, .5, 0xe8a24a], [-W * .45, .56, 0x9a3a4c]]) { F.box(u - .55, u + .55, v + H * .14, v + H * (.14 + h), -.2, -.17, P(L.PANEL, c, night(.3, 4)), 'b'); F.box(u - .4, u + .4, v + H * (.1 + h * .6), v + H * (.1 + h), -.17, -.16, P(L.PANEL, 0x2a2426, night(.3, 4)), 'b'); } };
const post = (W, v0, H) => [...[0, 1, 2, 3].map(i => { const u = -W * .82 + i * W * 1.64 / 3; return { box: [u - .2, u + .2, -.8, -.42], y0: 0, y1: v0 }; }), { box: [-W, W, -.8, -.15], y0: v0, y1: v0 + H }];

export default [
  fore(3.4, { id: 'girlsSchool', at: at(16.8, -1058.6, 84.8), size: [50.4, 4.2, 7.1], signs: { girls: sg('GIRLS HIGHER SECONDARY SCHOOL', '#2a5f9a', '#ffffff', '#ffffff', '', 2) }, ...forms(girls), room: [[-25, 25, -9, 3.4]],
    solid: [{ box: [-25, 3.1, -.6, .14], y0: 0, y1: 5.4 }, { box: [3.1, 25, -.45, .02], y0: 0, y1: 3.5 }, ...[-21, -5.5].map(u => ({ box: [u - .65, u + .65, 1.75, 3.05], y0: 0, y1: 2.5 })), ...[-18, -8.6].map(u => ({ box: [u - .9, u + .9, 1.5, 2.1], y0: 0, y1: 1 })), { box: [-3.5, .1, 2.3, 2.5], y0: 0, y1: 3.4 }, { box: [2, 12, 2.4, 2.6], y0: 0, y1: 1.1 }, { box: [18.8, 20.4, -.4, -.2], y0: 3.3, y1: 7.05 }],
    trees: [T(0, 8.5, -4.4, 1.05), T(0, 18, -4.8, .9)], lights: [{ u: -13, d: 1.6, colour: 0xffe6bc, power: .8, radius: 8 }] }),
  ...[['patrickWallA', at(70.3, -930.9, 262.6), 18.9, 15.4], ['patrickWallB', at(65.2, -969.7, 262.5), 19.2]].map(([id, a, W, gate]) => fore(.4, { id, at: a, size: [2 * W + .1, 4.6, 5.4], signs: gate ? { patrick: sg('ST PATRICKS HIGH SCHOOL', '#d9b34e', '#1d4f93', '#1d4f93', 'سینٹ پیٹرکس ہائی سکول') } : {}, ...forms(school(W, gate)), solid: [{ box: [-W, W, -.55, .25], y0: 0, y1: gate ? 5.3 : 3 }, { box: [-W, W, -4, -.5], y0: 1.8, y1: 4.8 }], room: [[-W, W, -9, 2]], trees: (gate ? [-12.5, -3, 6.2] : [-13, -4, 5, 13.5]).map((u, i) => T(0, u, -4.6, 1.1 - i % 2 * .12)) })),
  ...[['tahlianWallA', at(46.8, -1138.9, 265), 17.8], ['tahlianWallB', at(43, -1174.9, 264.5), 17.8], ['tahlianWallC', at(39.5, -1210.5, 264.4), 17.4]].map(([id, a, W], k) => fore(.2, { id, at: a, size: [2 * W + .1, 5.2, 4.4], signs: {}, ...forms(tahlian(W)), solid: [{ box: [-W, W, -.4, .12], y0: 0, y1: 2.9 }, { box: [-W, W, -4.9, -1.6], y0: 1.3, y1: 4.1 }], room: [[-W, W, -12, 1]], trees: [-12, -1.5, 9].map((u, i) => T([0, 5, 0][(i + k) % 3], u, -6 - (i + k) % 2 * 1.4, 1.25 - (i + k) % 3 * .14)) })),
  ...[['greenSkip', at(28, -967.4, 82.4), 0x4fc22e], ['redSkip', at(41.5, -1167.9, 264.6), 0xb3392f]].map(([id, a, c]) => ({ id, at: a, size: [2.5, 1.5, 1.6], signs: {}, ...forms(skip(c)), solid: [{ box: [-1.22, 1.22, -1.42, 0], y0: 0, y1: 1.56 }] })), // film frame f007, photo 1999498857
  { id: 'fruitAdvert', at: at(31.2, -861.0, 175.6), size: [11.8, 1.1, 14.6], signs: { fruit: sg('Real Fruit Jellies', '#8cc63a', '#ffffff', '#ffffff', 'فروٹ جیلی') }, ...forms(advert(5.8, 9.4, 5, 'fruit', 0x8cc63a, fruit)), solid: post(5.8, 9.4, 5) },
  { id: 'kitchenAdvert', at: at(-21, -1356.4, 177.2), size: [18.4, 1.1, 14.4], signs: { ng: sg('NG APPLIANCES', '#efd3d3', '#2a2426', '#c83a44', '', 2) }, ...forms(advert(9, 5.8, 8.4, 'ng', 0xefd3d3, kitchen)), solid: post(9, 5.8, 8.4), room: [[-9.2, 9.2, -1, .4]] },
];
