// Raja Bazaar, the walking street from Fowara Chowk to Dingi Khoi Chowk (open since November 2026): red brick arcades in front of the shops on both sides, boards in one style, planters, benches, lamp posts with two arms, and an iron gate with steel rings at each end. The gates stand open.
// Shape from street pictures of July and August 2026 at both ends. The length and the side lanes follow OpenStreetMap. The number of bays, planters and benches between the ends is a guess.
import { L, mat, night, roll } from '../road/parts.js';
const thin = c => ({ ...mat(L.BRICK, c), s: [1.2, .95] }), BRICK = thin(0xcfb8ae), RING = thin(0xdcc6ba), INNER = thin(0xb9a196), /* pale pinkish brick in courses of 5 to 6 cm (n1 to n3) */ COPE = mat(L.CONCRETE, 0xb58478), BLACK = mat(L.METAL, 0x1b1c1e), STEEL = mat(L.METAL, 0xb9bdbd), POST = mat(L.METAL, 0x8e9294), LAMP = mat(L.METAL, 0xf4f1e6, night(1, 4)), SOIL = mat(L.PLASTER, 0x5a4636), BUSH = mat(L.LEAF, 0x55683c), SLATS = mat(L.WOOD, 0x9a4e34), GAP = mat(L.METAL, 0x3c2620), GREEN = mat(L.METAL, 0x2f8f4a), TILES = mat(L.PAVE, 0xc4b2a2), BAND = mat(L.PAVE, 0xa8705c), DARK = mat(L.METAL, 0x33291f);
import { A, T, N, HALF, DEEP, FROM, TO, GAPS, bays, bare, boardOf } from './bays.js';
// the big old trees behind the low steel roof at Fowara Chowk (fa1): metres from the gate, metres beside the middle (west is below 0). Their number and places are estimated
const OLD = [[17.5, -20.6, 'eucalyptus', 1.15], [29.2, -23.8, 'shisham', 1.8], [39.5, -38, 'shisham', 1.9]];
const PARTS = 4, LONG = (TO - FROM) / PARTS, SHUT = mat(L.SHUTTER, 0x7d8386);
function bay(G, w, h, k, first, last, lod, key, shut) { // front at d 0, the wall goes .9 m back. shut: no house stands behind it, so it has a shutter of its own
  const a = -w / 2, b = w / 2, p = .4, r = b - p, spring = 2.75, top = 4.15, seg = lod ? 3 : 12;
  if (lod > 1) { G.wall(a, b, 0, h, 0, BRICK); G.wall(-r, r, 0, 3.7, .03, mat(L.FARSHOP, 0xb8a894, night(.5, 4))); return; }
  const c = Array.from({ length: seg + 1 }, (_, i) => { const t = Math.PI * (1 - i / seg); return [Math.cos(t) * r, spring + Math.sin(t) * (top - spring)]; });
  G.box(a, a + p, 0, h, 0, 0, BRICK, 'blrtu', 1, .8); G.box(b - p, b, 0, h, 0, 0, BRICK, 'blrtu', 1, .8); for (let i = 0; i < seg; i++) G.face([[c[i][0], c[i][1], 0], [c[i + 1][0], c[i + 1][1], 0], [c[i + 1][0], h, 0], [c[i][0], h, 0]], BRICK);
  const way = [[-r, 0], ...c, [r, 0]]; for (let i = 0; i + 1 < way.length; i++) { const [p0, q] = [way[i], way[i + 1]]; if (Math.hypot(p0[0] - q[0], p0[1] - q[1]) > 1e-3) G.face([[p0[0], p0[1], -DEEP], [p0[0], p0[1], 0], [q[0], q[1], 0], [q[0], q[1], -DEEP]], INNER, .75); }
  G.box(a, b, h, h + .1, -DEEP, .08, COPE, 'blr'); if (first) G.box(a - .02, a, 0, h + .1, -DEEP, 0, BRICK, 'fbrtu', 1, .8); if (last) G.box(b, b + .02, 0, h + .1, -DEEP, 0, BRICK, 'fbltu', 1, .8);
  if (shut) { G.wall(-r, r, 0, 3.05, -DEEP + .03, SHUT, .7, .55); G.wall(-r, r, 3.05, top, -DEEP + .02, INNER, .55); }
  if (key) G.board(key, -Math.min(1.2, r), 4.36, Math.min(2.4, r * 2), .02, 80);
  if (lod) return; G.fine(() => { G.box(a, a + p + .04, 0, .35, 0, .05, RING, 'bu'); G.box(b - p - .04, b, 0, .35, 0, .05, RING, 'bu'); for (let i = 0; i < seg; i++) { const o = (q, s) => [q[0] * s, spring + (q[1] - spring) * s, .035]; G.face([o(c[i], 1), o(c[i + 1], 1), o(c[i + 1], 1.13), o(c[i], 1.13)], RING); } G.box(-.09, .09, top - .02, top + .2, .03, .07, COPE, 'b'); });
}
function planter(F, u, y, d, lod, seed) { // a brick box with bushes
  const G = F.sub(u, y, d); G.box(-1.3, 1.3, 0, .5, -.4, .4, BRICK, 'u', 1, .8); if (lod) { G.box(-1.1, 1.1, .5, .95, -.3, .3, BUSH, 'u'); return; } G.box(-1.36, 1.36, .5, .56, -.46, .46, COPE, 'u'); G.box(-1.2, 1.2, .56, .57, -.3, .3, SOIL, 'fblru');
  for (const [i, x] of [-.8, 0, .8].entries()) { const h = .5 + roll(seed, i) * .35, r = .27 + roll(seed, i + 5) * .06, [a, b, c] = G.at(x, .56, 0); G.box(x - .08, x + .08, .56, .56 + h * .6, -.08, .08, BUSH, 'u', .9, .5); G.m.plant(3, a, b, c, r, h, r, roll(seed, i + 9) * 6.28, roll(seed, i + 13)); } // the page draws the leaves
}
function bench(F, u, y, d, turn) { const G = F.sub(u, y, d, turn); for (const x of [-.7, .7]) G.box(x - .04, x + .04, 0, .44, -.2, .2, BLACK, 'u'); G.fine(() => { for (const z of [-.17, 0, .17]) G.box(-.9, .9, .44, .48, z - .07, z + .07, SLATS, ''); for (const v of [.62, .8]) G.box(-.9, .9, v, v + .12, -.27, -.23, SLATS, ''); for (const x of [-.7, .7]) G.box(x - .03, x + .03, .44, .92, -.3, -.26, BLACK, 'u'); }); }
function lampPost(F, u, y, lod) { // two arms across the street
  const G = F.sub(u, y, -HALF - DEEP); if (lod > 1) { G.tube(0, 0, 0, 8.4, .1, .08, 3, POST, false); G.box(-.05, .05, 8.4, 8.5, -2.4, 2.4, POST, 'uf'); return; } G.tube(0, 0, 0, 8.4, .11, .07, lod ? 4 : 8, POST, false); if (!lod) { G.box(-.26, .26, 0, .3, -.26, .26, POST, 'u'); G.box(-.18, .18, 1, 1.5, .08, .16, mat(L.METAL, 0x4a4e50), 'b'); }
  for (const s of [-1, 1]) { G.bar([0, 8.1, 0], [0, 8.5, s * 1.9], .045, POST); G.box(-.14, .14, 8.42, 8.52, s * 2.15 - .4, s * 2.15 + .4, POST, 'u'); G.box(-.1, .1, 8.4, 8.42, s * 2.15 - .34, s * 2.15 + .34, LAMP, 't'); }
}
function leaf(F, u, y, d, turn, lod) { // one wing of a gate, 4.4 m, hinge at 0
  const G = F.sub(u, y, d, turn), W = 4.4, H = 1.75; G.box(-.2, .2, 0, 2, -.2, .2, BLACK, 'u'); G.box(.25, .37, .15, H, -.05, .05, BLACK, 'u'); if (lod > 1) { G.box(.25, W, .15, H, -.02, .02, BLACK, 'lru'); return; } G.box(W - .1, W, .15, H, -.05, .05, BLACK, 'u'); for (const v of [.15, H - .1]) G.box(.25, W, v, v + .1, -.05, .05, BLACK, 'lr');
  const n = lod ? 5 : 12, R = .36; for (let i = 0; i < 9; i++) for (let j = 0; j < 3; j++) { const x = .72 + i * .425, v = .58 + j * .39; for (let k = 0; k < n; k++) { const p = k / n * 6.2832, q = (k + 1) / n * 6.2832, P = (t, s, z) => [x + Math.cos(t) * s, Math.min(H - .08, Math.max(.24, v + Math.sin(t) * s)), z]; for (const s of [1, -1]) { const f = [P(p, R - .025, s * .02), P(p, R + .02, s * .02), P(q, R + .02, s * .02), P(q, R - .025, s * .02)]; G.face(s > 0 ? f : f.reverse(), STEEL); } } if (lod) break; }
}
function gate(F, u, inward, lod) { // both wings stand open, folded along the street
  for (const s of [-1, 1]) { const d = -HALF - DEEP + s * 5.2; leaf(F, u, F.ground(u, d), d, inward > 0 ? 0 : Math.PI, lod); if (lod > 1) continue; for (let i = 0; i < 4; i++) { const e = -HALF - DEEP + s * (6.1 + i * 1), y = F.ground(u, e); F.tube(u, e, y, y + 1.05, .13, .13, lod ? 5 : 10, STEEL); } }
}
function part(i) {
  const s0 = FROM + i * LONG, mid = s0 + LONG / 2, cx = -HALF - DEEP, mine = s => s >= s0 && s < s0 + LONG, W = bays('west').filter(b => mine(b[0])), E = bays('east').filter(b => mine(b[0]));
  const lamps = [], boxes = [], seats = []; for (let s = 22; s < TO - 6; s += 27) if (mine(s)) lamps.push(s - mid); for (let s = 17, k = 0; s < TO - 8; s += 13.5, k++) if (mine(s)) for (const e of [-1, 1]) { const side = e < 0 ? 'west' : 'east', free = !GAPS[side].some(g => s > g[0] - 4 && s < g[1] + 4); if (!free) continue; ((k + (e > 0)) % 2 ? boxes : seats).push([s - mid, cx + e * 7.6, e]); }
  const build = (F, lod) => {
    for (const [s, w, h, k, a, b] of W) bay(F.sub(s - mid, F.ground(s - mid, cx - HALF), cx - HALF), w, h, k, a, b, lod, boardOf('west', k), bare('west', s));
    for (const [s, w, h, k, a, b] of E) bay(F.sub(s - mid, F.ground(s - mid, cx + HALF), cx + HALF, Math.PI), w, h, k + 4, b, a, lod, boardOf('east', k), bare('east', s));
    if (i === 0) gate(F, FROM + 2 - mid, 1, lod); if (i === PARTS - 1) gate(F, TO - 2 - mid, -1, lod); for (const u of lamps) lampPost(F, u, F.ground(u, cx), lod); if (lod > 1) return;
    boxes.forEach(([u, d, e], k) => { const y = F.ground(u, d); planter(F, u, y, d, lod, k + i * 9); if (k % 3 === 1) F.box(u + 1.8, u + 2.25, y, y + .85, d - .22, d + .22, GREEN, 'u'); });
    seats.forEach(([u, d, e]) => bench(F, u, F.ground(u, d), d, e < 0 ? 0 : Math.PI));
    if (i === PARTS - 1) { const u = 33, d = cx - 9, y = F.ground(u, d); F.box(u - 1.3, u + 1.3, y, y + 2.3, d - .6, d + .6, GAP, 'u'); for (let j = 0; j < 14; j++) F.box(u - 1.36, u + 1.36, y + .08 + j * .16, y + .18 + j * .16, d - .66, d + .66, SLATS, 'u'); }
  };
  const solid = []; for (const [B, d0, d1] of [[W, cx - HALF - DEEP, cx - HALF], [E, cx + HALF, cx + HALF + DEEP]]) { let run = null; const end = () => { if (run) solid.push({ box: [run[0], run[1], d0, d1], y1: +(run[2] + .12).toFixed(2) }); run = null; }; for (const [s, w, h, , , last] of B) { if (run && run[2] !== h) end(); run ??= [s - mid - w / 2, 0, h]; run[1] = s - mid + w / 2; if (last) end(); } end(); }
  for (const u of lamps) solid.push({ box: [u - .3, u + .3, cx - .3, cx + .3], y1: 8.6 }, { box: [u - .3, u + .3, cx - 2.7, cx + 2.7], y0: 7.6, y1: 9.1 }); for (const [u, d] of boxes) solid.push({ box: [u - 1.35, u + 1.35, d - .45, d + .45], y1: 1.4 }); boxes.forEach(([u, d], k) => { if (k % 3 === 1) solid.push({ box: [u + 1.75, u + 2.3, d - .27, d + .27], y1: .9 }); }); for (const [u, d] of seats) solid.push({ box: [u - .9, u + .9, d - .3, d + .3], y1: .95 });
  const end = i === 0 ? FROM + 2 - mid : i === PARTS - 1 ? TO - 2 - mid : null; if (end !== null) for (const s of [-1, 1]) { solid.push({ box: [Math.min(end - .25, i ? end - 4.5 : end), Math.max(end + .25, i ? end : end + 4.5), cx + s * 5.2 - .2, cx + s * 5.2 + .2], y1: 2 }); for (let k = 0; k < 4; k++) { const e = cx + s * (6.1 + k * 1); solid.push({ box: [end - .14, end + .14, e - .14, e + .14], y1: 1.05 }); } }
  if (i === PARTS - 1) solid.push({ box: [31.6, 34.4, cx - 9.67, cx - 8.33], y1: 2.4 }); // the brown box of slats behind the first arches (n3)
  return {
    id: 'rajaWalk' + i, at: { x: +(A[0] + T[0] * mid + N[0] * (HALF + DEEP)).toFixed(2), z: +(A[1] + T[1] * mid + N[1] * (HALF + DEEP)).toFixed(2), heading: 93.93 }, size: [LONG + 4.4, 2 * (HALF + DEEP), 9.2], up: 3,
    signs: SIGNS, near(F) { build(F, 0); }, middle(F) { build(F, 1); }, far(F) { build(F, 2); }, solid, trees: i ? [] : OLD.map(([s, l, kind, size]) => ({ kind, u: s - mid, d: l - HALF - DEEP, size })), onGround: true, /* each arch, planter and gate takes the height of its own ground: no plain foundation */ room: [[-LONG / 2, LONG / 2, -2 * HALF - DEEP, -DEEP]], // nobody sits on the benches: no picture shows it
   
    lights: lamps.flatMap(u => [-1, 1].map(s => ({ u, v: 0, d: cx + s * 3, colour: 0xf2f6ff, power: 1.9, radius: 12 }))),
  };
}
const one = (en, ur, fg) => ({ en, ur, bg: '#151515', fg, c2: fg, shape: 4, res: .4375 });
const SIGNS = {
  dawa: one('HAM DAM DAWAKHANA', '', '#ffd21f'), madina: one('', 'مدینہ کلاتھ مارکیٹ', '#ffffff'), cloth: one('RAJA CLOTH HOUSE', '', '#ff3b30'), bartan: one('', 'برتن بازار', '#ffd21f'), perfume: one('AJMAL PERFUMERY', '', '#ffffff'), shoes: one('SCOUT SHOES', '', '#3fd46a'), cap: one('', 'کراچی کیپ ہاؤس', '#ff5a3c'),
  dari: one('NAGINA DARI HOUSE', '', '#ffd21f'), jewel: one('', 'نیو راجہ جیولرز', '#ffe08a'), toys: one('CITY GENERAL STORE', '', '#ffffff'), dress: one('', 'لہنگا سنٹر', '#ff3b30'), store: one('PAKISTAN STORE', '', '#3fd46a'), khayyam: one('', 'خیام ریسٹورنٹ', '#ffffff'), attar: one('HAMDARD PANSAR', '', '#ffd21f'),
};
export default Array.from({ length: PARTS }, (_, i) => part(i));
