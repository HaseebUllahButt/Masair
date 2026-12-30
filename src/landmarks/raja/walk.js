// Raja Bazaar, the walking street from Fowara Chowk to Dingi Khoi Chowk (open since November 2026): red brick arches in groups on both sides, about half of them open to the shops of the houses behind (town/real-raja.js), the others with closed shutters, a black board over almost every arch, and an iron gate with steel rings at each end. The gates stand open.
// Street pictures of July and August 2026 show both ends (bays.js says how far): arches, black boards with yellow, red, white and green words (one can be read), dark open shops, lamps, the pole with the cameras, a box of slats, a green bin, small plants, the old trees at Fowara Chowk. Between the ends the arches and lamps go on in the same rhythm (estimated). No picture shows benches or brick flower boxes, so there are none.
import { L, mat, night, roll } from '../road/parts.js';
const thin = c => ({ ...mat(L.BRICK, c), s: [1.2, .95] }), BRICK = thin(0xcfb8ae), RING = thin(0xdcc6ba), INNER = thin(0xb9a196), /* pale pinkish brick in courses of 5 to 6 cm (n1 to n3) */ COPE = mat(L.CONCRETE, 0xb58478), BLACK = mat(L.PLASTER, 0x17181a), STEEL = mat(L.METAL, 0xb9bdbd), POST = mat(L.METAL, 0x8e9294), LAMP = mat(L.METAL, 0xf4f1e6, night(1, 4)), SOIL = mat(L.PLASTER, 0x5a4636), BUSH = mat(L.LEAF, 0x55683c), SLATS = mat(L.WOOD, 0x9a4e34), GAP = mat(L.METAL, 0x3c2620), GREEN = mat(L.METAL, 0x2f8f4a), TILES = mat(L.PAVE, 0xc4b2a2), BAND = mat(L.PAVE, 0xa8705c), DARK = mat(L.METAL, 0x33291f);
import { A, T, N, HALF, DEEP, FROM, TO, HIGH, BAY, bays, shopsOf } from './bays.js';
// the big old trees behind the low steel roof at Fowara Chowk (fa1): metres from the gate, metres beside the middle (west is below 0). Their number and places are estimated
const OLD = [[25, -23.9, 'shisham', 1.8], [41.5, -29.6, 'shisham', 2.3]];
// what stands on the street, [metres along it, metres beside the middle (west is below 0)]: lamps before the arches, the high pole with the cameras in the middle, small trees and dry bushes
const LAMPS = [[29, -8.7], [17, 8.7], [38, 8.7], [325, -8.7], [348, -8.7], [337, 8.7], [357, 8.7], /* estimated from here: one side, then the other, every 11.5 m as at the gates, none in the mouth of a lane */
  ...[49.5, 72.5, 95.5, 118.5, 140.5, 164.5, 187, 210, 234.5, 256, 279, 302].map(s => [s, -8.7]), ...[61, 84, 107, 130, 152.5, 175.5, 198.5, 221.5, 244.5, 261.5, 290.5, 315.5].map(s => [s, 8.7])], CAMERAS = 352, PLANTS = [[12.9, -8.4, 1], [17.6, -8.4, 1], [327.2, -9.6, .5], [341.2, -9.6, .5], [353, 8.6, .6]];
const PARTS = 4, LONG = (TO - FROM) / PARTS, SHUT = mat(L.SHUTTER, 0x7d8386), ROOM = mat(L.PLASTER, 0x3a322a, night(.3, 4)), BOARD = mat(L.METAL, 0x141414);
function bay(G, first, last, lod, key, open) { // front at d 0, the wall goes .9 m back. Behind an open arch stands the open shop of the house, with all its goods inside
  const h = HIGH, a = -BAY / 2, b = BAY / 2, p = .4, r = b - p, spring = 2.75, top = 4.15, seg = lod ? 3 : 12;
  if (lod > 1) { G.wall(a, b, 0, h, 0, BRICK); G.wall(-r, r, 0, 3.7, .03, open ? ROOM : SHUT, .7, .55); if (key) G.wall(-1.2, 1.2, 4.36, 4.96, .03, BOARD); return; }
  const c = Array.from({ length: seg + 1 }, (_, i) => { const t = Math.PI * (1 - i / seg); return [Math.cos(t) * r, spring + Math.sin(t) * (top - spring)]; });
  G.box(a, a + p, 0, h, 0, 0, BRICK, 'blrtu', 1, .8); G.box(b - p, b, 0, h, 0, 0, BRICK, 'blrtu', 1, .8); for (let i = 0; i < seg; i++) G.face([[c[i][0], c[i][1], 0], [c[i + 1][0], c[i + 1][1], 0], [c[i + 1][0], h, 0], [c[i][0], h, 0]], BRICK);
  const way = [[-r, 0], ...c, [r, 0]]; for (let i = 0; i + 1 < way.length; i++) { const [p0, q] = [way[i], way[i + 1]]; if (Math.hypot(p0[0] - q[0], p0[1] - q[1]) > 1e-3) G.face([[q[0], q[1], -DEEP], [q[0], q[1], 0], [p0[0], p0[1], 0], [p0[0], p0[1], -DEEP]], INNER, .75); }
  G.box(a, b, h, h + .1, -DEEP, .08, COPE, 'blr'); if (first) G.box(a - .02, a, 0, h + .1, -DEEP, 0, BRICK, 'fbrtu', 1, .8); if (last) G.box(b, b + .02, 0, h + .1, -DEEP, 0, BRICK, 'fbltu', 1, .8);
  if (!open) { G.wall(-r, r, 0, 3.05, -DEEP + .03, SHUT, .7, .55); G.wall(-r, r, 3.05, top, -DEEP + .02, INNER, .55); }
  if (key) G.board(key, -Math.min(1.2, r), 4.36, Math.min(2.4, r * 2), .02, 80);
  if (lod) return; G.fine(() => { G.box(a, a + p + .04, 0, .35, 0, .05, RING, 'bu'); G.box(b - p - .04, b, 0, .35, 0, .05, RING, 'bu'); for (let i = 0; i < seg; i++) { const o = (q, s) => [q[0] * s, spring + (q[1] - spring) * s, .035]; G.face([o(c[i], 1), o(c[i + 1], 1), o(c[i + 1], 1.13), o(c[i], 1.13)], RING); } G.box(-.09, .09, top - .02, top + .2, .03, .07, COPE, 'b'); });
}
function plant(F, u, y, d, size, seed) { // a small tree on a thin stem, or a bush
  const [a, b, c] = F.at(u, y, d), tree = size >= 1; if (tree) F.tube(u, d, y, y + 1.6, .035, .025, 4, SOIL, false); F.m.plant(3, a, b + (tree ? 1.1 : 0), c, tree ? .55 : .35, tree ? 1.5 : 1.5 * size, tree ? .55 : .35, roll(seed, 9) * 6.28, roll(seed, 13)); // the page draws the leaves
}
function lampPost(F, u, y, d, lod) { // before the arches, a long arm over the street and a short one to the houses
  const G = F.sub(u, y, d), s = d < -HALF - DEEP ? 1 : -1; if (lod > 1) { G.tube(0, 0, 0, 8.2, .1, .08, 3, POST, false); return; } G.tube(0, 0, 0, 8.2, .1, .06, lod ? 4 : 8, POST, false); if (!lod) G.box(-.2, .2, 0, .25, -.2, .2, POST, 'u');
  for (const [k, r] of [[s, 1.9], [-s, .8]]) { G.bar([0, 7.8, 0], [0, 8.3, k * r], .04, POST); const e = k * (r + .22); G.box(-.13, .13, 8.24, 8.33, e - .32, e + .32, POST, 'u'); G.box(-.09, .09, 8.22, 8.24, e - .27, e + .27, LAMP, 't'); }
}
function cameras(F, u, y, d, lod) { // the high steel pole behind the Dingi Khoi gate (n1 to n4): a cross bar with cameras, a steel box and a ring of cable
  const G = F.sub(u, y, d); G.tube(0, 0, 0, 10.4, .15, .1, lod ? 4 : 8, POST, false); G.box(-.05, .05, 8.5, 8.6, -2.2, 2.2, POST, lod > 1 ? 'uf' : ''); if (lod) return;
  G.fine(() => { for (const v of [-1.5, -.35, 1.2]) G.box(-.09, .09, 8.6, 8.76, v - .16, v + .16, BLACK, 'u'); G.tube(0, 2.1, 7.95, 8.5, .15, .17, 8, STEEL); G.box(-.2, .2, 6.3, 7.1, .14, .38, STEEL, 'b'); for (let i = 0; i < 12; i++) { const a = i / 12 * 6.2832, b = (i + 1) / 12 * 6.2832; G.bar([Math.cos(a) * .34, 5.4 + Math.sin(a) * .34, -.2], [Math.cos(b) * .34, 5.4 + Math.sin(b) * .34, -.2], .04, BLACK); } });
}
function leaf(F, u, y, d, turn, lod) { // one wing of a gate, 4.4 m, hinge at 0
  const G = F.sub(u, y, d, turn), W = 4.4, H = 1.75; G.box(-.2, .2, 0, 2, -.2, .2, BLACK, 'u'); G.box(.25, .37, .15, H, -.05, .05, BLACK, 'u'); if (lod > 1) { G.box(.25, W, .15, H, -.02, .02, BLACK, 'lru'); return; } G.box(W - .1, W, .15, H, -.05, .05, BLACK, 'u'); for (const v of [.15, H - .1]) G.box(.25, W, v, v + .1, -.05, .05, BLACK, 'lr');
  const n = lod ? 5 : 12, R = .36; for (let i = 0; i < 9; i++) for (let j = 0; j < 3; j++) { const x = .72 + i * .425, v = .58 + j * .39; for (let k = 0; k < n; k++) { const p = k / n * 6.2832, q = (k + 1) / n * 6.2832, P = (t, s, z) => [x + Math.cos(t) * s, Math.min(H - .08, Math.max(.24, v + Math.sin(t) * s)), z]; for (const s of [1, -1]) { const f = [P(p, R - .025, s * .02), P(p, R + .02, s * .02), P(q, R + .02, s * .02), P(q, R - .025, s * .02)]; G.face(s > 0 ? f : f.reverse(), STEEL); } } if (lod) break; }
}
function gate(F, u, inward, lod) { // both wings stand open, folded along the street
  for (const s of [-1, 1]) { const d = -HALF - DEEP + s * 5.2; leaf(F, u, F.ground(u, d), d, inward > 0 ? 0 : Math.PI, lod); if (lod > 1) continue; for (let i = 0; i < 4; i++) { const e = -HALF - DEEP + s * (6.1 + i * 1), y = F.ground(u, e); F.tube(u, e, y, y + 1.05, .13, .13, lod ? 5 : 10, STEEL); } }
}
function part(i) {
  const s0 = FROM + i * LONG, mid = s0 + LONG / 2, cx = -HALF - DEEP, mine = s => s >= s0 && s < s0 + LONG, [W, E] = ['west', 'east'].map(side => { const S = shopsOf(side); return bays(side).map((b, k) => [...b, S[k].open, b[0] > TO - BAY && side === 'west' ? 'dawa' : S[k].ink && S[k].kind + k % 2 + S[k].ink]).filter(b => mine(b[0])); });
  const own = l => l.filter(q => mine(q[0])).map(([s, l, ...more]) => [s - mid, cx + l, ...more]), lamps = own(LAMPS), plants = own(PLANTS), high = own([[CAMERAS, 0]]);
  const build = (F, lod) => {
    for (const [s, a, b, open, key] of W) bay(F.sub(s - mid, F.ground(s - mid, cx - HALF), cx - HALF), a, b, lod, key, open);
    for (const [s, a, b, open, key] of E) bay(F.sub(s - mid, F.ground(s - mid, cx + HALF), cx + HALF, Math.PI), b, a, lod, key, open);
    if (i === 0) gate(F, FROM + 2 - mid, 1, lod); if (i === PARTS - 1) gate(F, TO - 2 - mid, -1, lod); for (const [u, d] of lamps) lampPost(F, u, F.ground(u, d), d, lod); for (const [u, d] of high) cameras(F, u, F.ground(u, d), d, lod); if (lod > 1) return;
    if (!lod) plants.forEach(([u, d, size], k) => plant(F, u, F.ground(u, d), d, size, k + i * 9));
    if (i === PARTS - 1) { const u = 33, d = cx - 9, y = F.ground(u, d); F.box(u - 1.3, u + 1.3, y, y + 2.3, d - .6, d + .6, GAP, 'u'); for (let j = 0; j < 14; j++) F.box(u - 1.36, u + 1.36, y + .08 + j * .16, y + .18 + j * .16, d - .66, d + .66, SLATS, 'u'); const b = F.ground(35.6, d); F.box(35.35, 35.85, b, b + .9, d - .25, d + .25, GREEN, 'u'); }
  };
  const solid = []; for (const [B, d0, d1] of [[W, cx - HALF - DEEP, cx - HALF], [E, cx + HALF, cx + HALF + DEEP]]) { let run = null; const end = () => { if (run) solid.push({ box: [run[0], run[1], d0, d1], y1: HIGH + .12 }); run = null; }; for (const [s, , last] of B) { run ??= [s - mid - BAY / 2, 0]; run[1] = s - mid + BAY / 2; if (last) end(); } end(); }
  for (const [u, d] of lamps) { const s = d < cx ? 1 : -1, a = d + s * 2.5, b = d - s * 1.2; solid.push({ box: [u - .22, u + .22, d - .22, d + .22], y1: 8.2 }, { box: [u - .2, u + .2, Math.min(a, b), Math.max(a, b)], y0: 7.6, y1: 8.5 }); }
  for (const [u, d] of high) solid.push({ box: [u - .25, u + .25, d - .4, d + .4], y1: 10.5 }, { box: [u - .3, u + .3, d - 2.4, d + 2.4], y0: 7.8, y1: 8.9 });
  for (const [u, d, size] of plants) { const r = size >= 1 ? .3 : .35; solid.push({ box: [u - r, u + r, d - r, d + r], y1: size >= 1 ? 2.6 : 1 }); }
  const end = i === 0 ? FROM + 2 - mid : i === PARTS - 1 ? TO - 2 - mid : null; if (end !== null) for (const s of [-1, 1]) { solid.push({ box: [Math.min(end - .25, i ? end - 4.5 : end), Math.max(end + .25, i ? end : end + 4.5), cx + s * 5.2 - .2, cx + s * 5.2 + .2], y1: 2 }); for (let k = 0; k < 4; k++) { const e = cx + s * (6.1 + k * 1); solid.push({ box: [end - .14, end + .14, e - .14, e + .14], y1: 1.05 }); } }
  if (i === PARTS - 1) solid.push({ box: [31.6, 34.4, cx - 9.67, cx - 8.33], y1: 2.4 }, { box: [35.3, 35.9, cx - 9.3, cx - 8.7], y1: .95 }); // the brown box of slats behind the first arches (n3)
  return {
    id: 'rajaWalk' + i, at: { x: +(A[0] + T[0] * mid + N[0] * (HALF + DEEP)).toFixed(2), z: +(A[1] + T[1] * mid + N[1] * (HALF + DEEP)).toFixed(2), heading: 93.93 }, size: [LONG + 4.4, 2 * (HALF + DEEP), i === PARTS - 1 ? 10.6 : 9.2], up: 3,
    signs: Object.fromEntries([...W, ...E].filter(b => b[4]).map(b => [b[4], SIGNS[b[4]]])), near(F) { build(F, 0); }, middle(F) { build(F, 1); }, far(F) { build(F, 2); }, solid, trees: i ? [] : OLD.map(([s, l, kind, size]) => ({ kind, u: s - mid, d: l - HALF - DEEP, size })), onGround: true, /* each arch, lamp and gate takes the height of its own ground: no plain foundation */ room: [[-LONG / 2, LONG / 2, -2 * HALF - DEEP, -DEEP]],
    lights: lamps.map(([u, d]) => ({ u, v: 0, d: d + (d < cx ? 2.4 : -2.4), colour: 0xf2f6ff, power: 1.9, radius: 12 })),
  };
}
const one = (en, ur, fg, res = .4375) => ({ en, ur, bg: '#151515', fg, c2: fg, shape: 4, res });
// the other boards at both ends cannot be read: they say only what the shop sells, in Urdu. Two wordings for each kind, four colours of the words
const WORDS = { c: ['کپڑے کی دکان', 'زنانہ مردانہ کپڑا'], s: ['جوتے اور چپل', 'جوتوں کی دکان'], k: ['کراکری', 'کراکری اور برتن'], d: ['خشک میوہ جات', 'ڈرائی فروٹ'], p: ['مصالحہ جات', 'گرم مصالحہ'] }, INKS = { Y: '#ffd21f', R: '#ff4a38', W: '#f4f2ea', G: '#3ad07c' };
const SIGNS = { dawa: one('HAM DAM DAWAKHANA', '', '#ffd21f') }; for (const [k, two] of Object.entries(WORDS)) two.forEach((ur, i) => { for (const [c, ink] of Object.entries(INKS)) SIGNS[k + i + c] = { ...one('', ur, ink, .375), full: 1 }; });
export default Array.from({ length: PARTS }, (_, i) => part(i));
