// The right side after the Defence building, north 552 to 846: painted wall, the green belt of the cantonment behind a cream
// wall with wire, the brick restaurant block, the long yellow and blue block. Film of November 2026 and the outlines of the map.
import { L, mat, night } from '../../city/placekit.js';
import { pictures } from './north.js'; import { row } from './parts.js'; import { shops } from '../road/parts.js';
const P = (l, c, g) => mat(l, c, g), sg = (en, bg, fg = '#ffffff', c2 = fg, ur = '', shape = 4) => ({ en, ur, bg, fg, c2, shape });
const forms = (fn, back = 0) => { const at = F => { const f = F.sub(0, 0, -back); f.land = F.land; return f; }; return { near: F => fn(at(F), 0), middle: F => fn(at(F), 1), far: F => fn(at(F), 2) }; };
const CREAM = P(L.STAIN, 0xd8c8a2), CONC = P(L.CONCRETE, 0xb5b0a5), GLASS = P(L.WINDOW, 0xffffff), T = (kind, u, d, size) => ({ kind, u, d, size });
/** cream wall, posts, a roll of wire on top. art = a row of framed pictures */
function wall(F, lod, W, art) {
  const h = 2.7; F.box(-W, W, 0, h, -.45, -.12, CREAM, 'u', 1, .72); if (lod > 1) return; F.box(-W, W, h, h + .12, -.5, -.06, CONC, 'b');
  if (art) pictures(F.sub(0, 0, -.07), -W + .5, Math.floor((2 * W - 1) / 1.93), lod);
  if (lod) return; for (let u = -W; u < W - .3; u += 3.5) F.box(u, u + .34, 0, h, -.14, -.04, P(L.PLASTER, 0xc7b68e), 'but');
  F.fine(() => { const n = Math.round(W * 1.5); for (let i = 0; i < n; i++) for (let k = 0; k < 6; k++) { const s = 2 * W / n, a = -W + i * s, p = k / 6 * 6.283, q = p + 1.047; F.bar([a + k * s / 6, h + .4 + Math.sin(p) * .24, -.27 + Math.cos(p) * .18], [a + (k + 1) * s / 6, h + .4 + Math.sin(q) * .24, -.27 + Math.cos(q) * .18], .012, P(L.METAL, 0xa9a8a4)); } });
}
const belt = (id, at, w, trees, art) => ({ id, at, size: [w, .8, 3.5], signs: {}, ...forms((F, lod) => { wall(F, lod, w / 2, art); }), solid: [{ box: [-w / 2, w / 2, -.6, 0], y0: 0, y1: 3.4 }], room: [[-w / 2, w / 2, -23, 3]], trees });

/** the old quarter on the left after Adamjee Road: a stained cream wall, low flat houses with wooden shutters, trees between them */
const OLD = P(L.STAIN, 0xd9cdb0), house = (F, u0, u1, h, d, lod) => { F.box(u0, u1, 0, h, d - 8, d, OLD, 'u', 1, .85); F.box(u0 - .25, u1 + .25, h, h + .28, d - 8.2, d + .4, CONC, ''); if (lod > 1) return; for (let u = u0 + 1.2; u < u1 - 2; u += 3.6) for (let v = 1; v < h - 2; v += 3) F.wall(u, u + 1.4, v, v + 1.7, d + .02, P(L.WOOD, 0x7a5a3e)); };
function quarter(F, lod) {
  const W = 20.4, h = 2.4; F.box(-W, W, 0, h, -.45, -.12, OLD, 'u', 1, .7); if (lod < 2) F.box(-W, W, h, h + .12, -.5, -.06, CONC, 'b'); if (!lod) for (let u = -W; u < W - .4; u += 3.6) F.box(u, u + .4, 0, h + .3, -.5, -.04, P(L.PLASTER, 0xcbbd9c), 'u');
  house(F, -11.5, 1, 6.2, -12, lod); house(F, 6, 17, 5, -13, lod); hoarding(F.sub(-13.3, 0, 0, Math.PI / 2), lod);
}
/** the wide advertising board at the corner of Adamjee Road, square to the road (t024, t025). Measured: 11.3 m wide, 4 m high, its foot 5.8 m over the road. The picture is ours */
function hoarding(E, lod) {
  const a = -17.1, z = -5.8, v = 5.8, h = 4, RED = P(L.PANEL, 0xb3202a), RUST = P(L.METAL, 0x6a5a50); E.box(a, z, v, v + h, -.16, .02, P(L.PANEL, 0x1d3b40), 'u'); for (const u of [-15, -8]) E.box(u - .17, u + .17, 0, v, -.5, -.16, RUST, 'tu'); if (lod > 1) return;
  E.box(a - .1, z + .1, v - .16, v, -.2, .1, RED, ''); E.plain(() => { E.wall(a, a + 1, v, v + h, .03, RED); E.wall(a + 1, a + 1.5, v, v + h, .03, P(L.PANEL, 0xe8c79a)); E.wall(z - .9, z, v, v + h, .03, RED); E.wall(z - 2.1, z - 1.2, v + .5, v + 2.9, .03, P(L.PANEL, 0xf0e6d2)); }); if (!lod) E.board('dream', a + 1.6, v + .02, 7.5, .03, 70);
}
/** then a gate with a small grey guard house, a low hall behind */
function guard(F, lod) {
  const G = P(L.STONE, 0x8d8f90), W = 14.3; F.box(-W, -6.2, 0, 2.5, -.45, -.12, OLD, 'u', 1, .7); F.box(2.6, W, 0, 2.5, -.45, -.12, OLD, 'u', 1, .7); F.box(-1.6, 2.6, 0, 3.1, -4.6, -.3, G, 'u'); F.box(-2, 3, 3.1, 3.4, -5, 0, P(L.CONCRETE, 0x6f7173), ''); house(F, 1, 13.4, 4.2, -7.5, lod); if (lod > 1) return;
  F.wall(-.3, 1.4, 1.1, 2.3, -.28, GLASS, 1, 1, [1, 1]); if (lod) return; for (const v of [.15, 1.2, 2.2]) F.box(-6.2, -1.6, v, v + .07, -.36, -.3, P(L.METAL, 0x23262a), ''); F.fine(() => { for (let u = -6.1; u < -1.6; u += .2) F.box(u, u + .035, .15, 2.35, -.35, -.31, P(L.METAL, 0x23262a), 'tu'); }); for (const u of [-6.6, -1.6]) F.box(u, u + .45, 0, 2.7, -.6, -.1, P(L.CONCRETE, 0x9a9c9c), 'u');
}
/** the brick block with three floors, white window frames, a railing on the roof and red letters down the corner */
function brick(F, lod) {
  const W = 14.3, H = 12.6, D = 19, B = P(L.BRICK, 0x9c7f6c), WH = P(L.PLASTER, 0xe9e4d8), RED = P(L.PANEL, 0xc4281f), E = F.sub(W, 0, 0, -Math.PI / 2); F.box(-W, W, 0, H, -D, 0, B, 'u', 1, .85); F.box(-W - .1, W + .1, 3.5, 4.5, 0, .3, P(L.PANEL, 0xe8e6e0), 'b'); if (lod > 1) return;
  F.wall(-W + .4, W - .4, .1, 3.4, .02, P(L.OFFICE, 0xffffff, night(1, 1))); F.wall(1, 11, 4.5, 5.7, .06, RED);
  for (const [G, list] of [[F, [-12, -7.6, -3.2, 1.2, 5.6, 10]], [E, [2.2, 7, 11.8, 16.4]]]) for (const v of [6, 9.4]) for (const u of list) { if (!lod) G.box(u - 1.45, u + 1.45, v - .25, v + 2.2, .01, .12, WH, 'b'); G.wall(u - 1.2, u + 1.2, v, v + 1.95, .13, GLASS, 1, 1, [1, 1]); if (!lod) G.face([[u - 1.6, v + 2.2, .14], [u + 1.6, v + 2.2, .14], [u, v + 2.75, .14]], WH); }
  for (let k = 0; k < 2; k++) { F.box(-W, W, H + .5 + k * .5, H + .56 + k * .5, -.2, -.14, P(L.METAL, 0x4a4742), ''); E.box(0, D, H + .5 + k * .5, H + .56 + k * .5, -.2, -.14, P(L.METAL, 0x4a4742), ''); } for (let i = 0; i <= 8; i++) F.box(-W + i * 3.56, -W + i * 3.56 + .07, H, H + 1.05, -.2, -.13, P(L.METAL, 0x4a4742), 'u');
  if (lod) return; F.board('grill', 2.6, 4.55, 4.4, .08, 100); E.box(.3, 1, 4.6, 11.8, .01, .16, RED, 'b'); F.box(13.3, 14.2, 4.6, 11.8, .01, .16, RED, 'b'); F.board('cars', -11, 3.52, 3.8, .32, 90); F.paving(-W, W, 0, 5, P(L.CONCRETE, 0xb0a899), .04, 4);
  for (const [u, k] of [[-12, 0], [-6, 1], [4, 0], [10, 1]]) F.tube(u, -1.2, H, H + .9, .3, .5, 6, P(L.LEAF, k ? 0x6f8f42 : 0x5d7f3c));
}
/** what stands below the bands of the long block: car dealers, the doors of the banquet hall, shops, the steak house with its glass front */
function front(F, lod) {
  const b = -2.25, WOOD = P(L.WOOD, 0x6a4630), STEEL = P(L.METAL, 0x8d9295), warm = night(.32, 1), S = (u0, u1, k, c, seed) => shops(F, u0, u1, 0, 2.95, 3.6, b, 0, k, c, { lod, seed });
  S(-27.2, -13.75, [L.POSTERS, L.TOOLS, 0], [0x1d3f7f, 0xb3202a, 0x5b5f66], 1); S(4.55, 9.1, [L.SWEETS, 0], [0x8a2c50, 0x3b7a55], 4); S(18.3, 27.2, [L.MEDS, 0, L.PHONES, L.CLOTHES], [0x2f7a4c, 0xd9d6cc, 0x26282c, 0x9c2a2c], 6);
  F.wall(-13.65, 4.55, 0, 3.6, -.5, P(L.TILE, 0xc9c3b6), .75, 1); F.box(-13.65, 4.55, 3.4, 3.6, -.5, 0, P(L.PANEL, 0x1d57a5), 'bt'); // the banquet hall: two pairs of doors, lit boards, tall windows
  for (const u of [-6.8, -2.25]) { F.box(u - 1.5, u + 1.5, 0, 3, -.5, -.38, P(L.PANEL, 0xc9a24a), 'bu'); for (const s of [-1.3, .05]) F.box(u + s, u + s + 1.25, .08, 2.8, -.38, -.33, WOOD, 'bu'); if (!lod) F.plain(() => { for (const s of [-.14, .08]) F.box(u + s, u + s + .06, 1, 1.7, -.33, -.27, P(L.METAL, 0xd9b45a), 'b'); }); F.box(u - 1.9, u + 1.9, 0, .14, -.5, .5, P(L.STONE, 0xa9a296), 'bu'); }
  for (const u of [-12.9, -11.2, .9, 2.6]) { F.plain(() => F.wall(u, u + 1.1, 1, 2.6, -.46, P(L.POSTERS, 0xffffff, warm))); if (!lod) F.box(u - .06, u + 1.16, .94, 2.66, -.5, -.47, STEEL, 'b'); }
  const a = 9.2, z = 18.2, n = 5, w = (z - a) / n; F.wall(a, z, 0, 3.6, b + .02, P(L.KITCHEN, 0xd9c2a4, warm)); F.box(a, z, 0, .1, b, .5, P(L.TILE, 0x8d5a44), 'bu'); F.box(a, z, 3, 3.6, -.3, .02, P(L.PANEL, 0x3a2a24), 'bt'); for (const u of [a, z - .25]) F.box(u, u + .25, 0, 3.6, b, 0, P(L.BRICK, 0x8d4a38), 'btu'); // the steak house: brick ends, one dark door, tables behind glass
  F.box(a + 2 * w + .1, a + 3 * w - .1, .1, 3, -.32, -.2, WOOD, 'bu'); for (const i of [0, 1, 3, 4]) { const c = a + (i + .5) * w; F.box(c - w / 2 + .2, c + w / 2 - .1, .1, .8, -.3, -.2, P(L.BRICK, 0x8d4a38), 'bu'); F.box(c - .5, c + .5, .82, .88, -1.5, -.9, WOOD, ''); F.box(c - .05, c + .05, .1, .82, -1.25, -1.15, STEEL, 'tu'); F.plain(() => F.box(c - .14, c + .14, 2.3, 2.5, -1.35, -1.05, P(L.METAL, 0xffd9a0, night(1, 1)), '')); if (!lod) F.box(c + w / 2 - .06, c + w / 2, .1, 3, -.28, -.2, STEEL, 'btu'); }
  { const q = [[a, 3.05, 0], [a, 2.8, .46], [z, 2.8, .46], [z, 3.05, 0]]; F.face(q, P(L.CLOTH, 0x9c2a2c)); F.face(q.slice().reverse(), P(L.CLOTH, 0x6e2022), .7); } if (!lod) F.box(a, z, 2.6, 2.81, .42, .46, P(L.CLOTH, 0xe8dcc0), 'u');
}
/** the long block: white boards of car dealers below, yellow bands and louvres above, a blue end */
function yellow(F, lod) {
  const W = 27.3, H = 12, D = 12, Y = P(L.PANEL, 0xf2c21a), B = P(L.PANEL, 0x1d57a5); F.box(-W, W, lod > 1 ? 0 : 3.6, H, -D, 0, P(L.PLASTER, 0xd6d3c8), lod > 1 ? 'u' : '', 1, .85); if (lod < 2) F.box(-W, W, 0, 3.6, -D, -2.3, P(L.PLASTER, 0xb9b4a8), 'ut', 1, .8); F.box(2, W, 4.6, 6.4, 0, .3, Y, 'b'); F.box(2, W, 9.4, H + .5, 0, .3, Y, 'b'); F.box(-14, 2, 4.6, H + .5, 0, .3, B, 'b'); F.box(-W, -14, 3.6, 4.7, 0, .3, P(L.PANEL, 0xf0eee8), 'b');
  const E = F.sub(W, 0, 0, -Math.PI / 2); E.wall(0, D, 4.6, 6.4, .03, Y); E.wall(0, D, 9.4, H, .03, Y); if (lod > 1) return;
  for (let i = 0; i < 12; i++) { const a = -W + i * 4.55; if (!lod && i !== 9) F.box(a - .1, a + .2, i > 2 && i < 7 ? 0 : 3.6, 4.6, 0, .2, P(L.PLASTER, 0xe4e1d6), 'bu'); if (a < -15) F.wall(a + .8, a + 3.6, 5.6, 7.6, .02, GLASS, 1, 1, [1, 1]); if (a < -15) F.wall(a + .8, a + 3.6, 8.8, 10.8, .02, GLASS, 1, 1, [1, 1]); }
  front(F, lod); for (let k = 0; k < (lod ? 3 : 8); k++) { const v = 6.55 + k * (lod ? .95 : .36); F.box(2.2, W - .2, v, v + .16, .02, .2, P(L.METAL, 0xd9dbdc), 'b'); } F.box(-13, 1, 6, 10.4, .3, .33, P(L.WINDOW, 0x8fb4e0), 'b');
  if (lod) return; F.board('steak', 9, 4.65, 6.8, .32, 100); F.board('car1', -25.5, 3.64, 4, .32, 90); F.board('car2', -19.5, 3.64, 4, .32, 90); F.board('bank', -9, 10.75, 5.6, .32, 90); F.paving(-W, W, 0, 6, P(L.CONCRETE, 0xb0a899), .04, 4);
}
const lamp = (u, colour = 0xffe0b0, power = .9) => ({ u, d: 1.6, colour, power, radius: 8 });
export default [
  { id: 'oldQuarter', at: { x: -779.3, z: 620.2, heading: 134.3 }, size: [40.9, 21.2, 9.9], signs: { dream: sg('Dream Homes', '#15323a', '#ffffff', '#ff5a4e', 'خوابوں کا گھر', 2) }, ...forms(quarter), solid: [{ box: [-20.4, 20.4, -.6, 0], y0: 0, y1: 2.8 }, { box: [-11.8, 1.3, -20.2, -11.6], y0: 0, y1: 6.6 }, { box: [5.7, 17.3, -21.2, -12.6], y0: 0, y1: 5.4 }, { box: [-13.8, -13.1, -17.2, -5.7], y0: 5.6, y1: 9.9 }, { box: [-13.2, -12.7, -15.3, -14.7], y0: 0, y1: 5.9 }, { box: [-13.2, -12.7, -8.3, -7.7], y0: 0, y1: 5.9 }], room: [[-20.4, 20.4, -22, 3], [-27, -20.4, -6, 1]], trees: [{ kind: 1, u: -17.4, d: -4.6, size: .78 }, { kind: 0, u: -6, d: -6, size: 1.3 }, { kind: 0, u: 5.6, d: -6.4, size: 1.3 }, { kind: 0, u: 15.9, d: -6, size: 1 }] } /* the film (t026 to t030): dark tree tops over the whole wall */,
  { id: 'guardGate', at: { x: -754.2, z: 594.4, heading: 134.2 }, size: [28.7, 15.8, 8], signs: {}, ...forms(guard), solid: [{ box: [-14.3, 14.3, -.7, 0], y0: 0, y1: 2.8 }, { box: [-2, 3, -5, 0], y0: 0, y1: 3.5 }, { box: [.7, 13.7, -15.7, -7.1], y0: 0, y1: 4.6 }], room: [[-14.3, 14.3, -22, 3]], trees: [{ kind: 0, u: -7, d: -9.5, size: 1.35 }, { kind: 1, u: 9, d: -4, size: .8 }, { kind: 0, u: 6, d: -20.5, size: 1.4 }], lights: [{ u: .5, d: 1, colour: 0xeaf2ff, power: .8, radius: 6 }] },
  belt('paintedWallA', { x: -692.1, z: 581.6, heading: 314.0 }, 23.8, [T('shisham', -6, -6, 1), T('eucalyptus', 4, -7, 1)], true),
  belt('paintedWallB', { x: -675.3, z: 564.2, heading: 314.0 }, 23.8, [T('neem', -8.5, -6.5, 1), T('eucalyptus', 1.5, -7, .95), T('neem', 8.1, -7, .75)], true),
  belt('greenBeltA', { x: -656.6, z: 544.9, heading: 314.0 }, 21.8, [T('eucalyptus', -7, -5.5, 1), T('neem', 3, -6, 1.1)], true),
  belt('greenBeltB', { x: -625.0, z: 512.1, heading: 314.0 }, 35, [...row(-10.5, 10.5, -6, [0, 1], 1.32), ...row(-11, 11, -16.6, [2, 5], 1.2)]),
  belt('greenBeltC', { x: -600.0, z: 486.2, heading: 313.9 }, 35, [...row(-10.5, 10.5, -6, [0, 1], 1.32), ...row(-11, 11, -16.6, [2, 5], 1.2)]),
  belt('greenBeltD', { x: -572.2, z: 456.1, heading: 311.0 }, 21.2, [...row(-5, 5, -6, [0, 1], 1.25)]),
  { id: 'brickGrill', at: { x: -549.3, z: 435.3, heading: 310.8 }, size: [29, 19.6, 13.8], signs: { grill: sg('Lasania', '#c4281f'), cars: sg('City Motors', '#e8e6e0', '#24262a', '#b3202a') }, ...forms(brick, .5), room: [[-14.4, 14.4, 0, 5]], lights: [-9, 0, 9].map(u => lamp(u)) },
  { id: 'yellowBlock', at: { x: -514.7, z: 397.7, heading: 312.3 }, size: [54.9, 12.6, 12.7], signs: { steak: sg('Steak House', '#f2c21a', '#b3202a'), car1: sg('Royal Motors', '#f0eee8', '#1d3f7f'), car2: sg('Pindi Motors', '#f0eee8', '#b3202a'), bank: sg('Banquet Hall', '#1d57a5') }, ...forms(yellow, .5), room: [[-27.4, 27.4, 0, 6]], lights: [-20, -8, 6, 18].map(u => lamp(u, 0xffeed0)) },
];
