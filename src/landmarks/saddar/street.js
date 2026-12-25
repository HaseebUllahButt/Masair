// Bank Road itself, rebuilt in 2024 and 2025: paving, kerbs, gate, steel posts, lamps, young trees, benches, book tables, food cabins.
import { L, mat, dice } from '../../city/placekit.js';
import { C, onBank, tallLamp, lantern, bollard, planter, bench, bed, kiosk, ringGate } from './parts.js';
// Dull paving stone, not the glossy wall tile: that one mirrored the moon on every block and shimmered at night
const GREY = mat(L.PAVE, 0xaaa296), RED = mat(L.PAVE, 0xa4776a), WALK = mat(L.PAVE, 0x9f978b), YELLOW = mat(L.ROAD, 0xd9b23c);
/** like F.paving, with small blocks of some 20 cm: one picture covers .85 m */
function pave(F, u0, u1, d0, d1, mt, lift, step) {
  const nu = Math.max(1, Math.ceil((u1 - u0) / step)), nd = Math.max(1, Math.ceil((d1 - d0) / step)), S = .85, at = (i, j) => [u0 + (u1 - u0) * i / nu, d0 + (d1 - d0) * j / nd];
  F.plain(() => { for (let i = 0; i < nu; i++) for (let j = 0; j < nd; j++) { const q = [at(i, j + 1), at(i + 1, j + 1), at(i + 1, j), at(i, j)]; F.m.face(q.map(([u, d]) => F.at(u, F.ground(u, d) + lift, d)), q.map(([u, d]) => [u / S, -d / S]), mt.c, 1, mt.l, 0, mt.g); } });
}

/** the floor of one stretch, from d1 (towards Murree Road) back to d0 */
function floor(F, d0, d1, lod) {
  const step = [3, 9, 27][lod], up = [.05, .06, .09][lod], M = 7.6, E = 12.85; pave(F, -M, M, d0, d1, GREY, up, step);
  if (lod < 2) for (const s of [-1, 1]) { const a = s * 4.4, b = s * 5.6; pave(F, Math.min(a, b), Math.max(a, b), d0, d1, RED, up + .012, step); }
  for (const s of [-1, 1]) pave(F, s < 0 ? -E : M, s < 0 ? -M : E, d0, d1, WALK, up + .1, step);
  if (lod > 1) return; const n = Math.ceil((d1 - d0) / step), w = (d1 - d0) / n; F.plain(() => { for (const s of [-1, 1]) for (let i = 0; i < n; i++) { const a = d0 + i * w, m = F.ground(s * M, a + w / 2); F.box(s * M - .14, s * M + .14, m - .05, m + up + .12, a, a + w, mat(L.CONCRETE, C.kerb), 'ufb'); } });
}
/** a folding table full of second-hand books. It runs along the street */
function books(F, u, d, len, R) { const g = F.ground(u, d), Q = F.sub(u, g, d), w = .62; Q.box(-w, w, .74, .8, -len / 2, len / 2, mat(L.WOOD, 0x7a5a3c), ''); for (const s of [-1, 1]) for (const e of [-1, 0, 1]) Q.box(s * (w - .06) - .025, s * (w - .06) + .025, 0, .74, e * (len / 2 - .1) - .025, e * (len / 2 - .1) + .025, mat(L.METAL, 0x3a3432), 'tu');
  Q.plain(() => { const v = .815, s = 1.1; Q.m.face([Q.at(-w + .03, v, len / 2 - .05), Q.at(w - .03, v, len / 2 - .05), Q.at(w - .03, v, -len / 2 + .05), Q.at(-w + .03, v, -len / 2 + .05)], [[0, len / s], [1.1, len / s], [1.1, 0], [0, 0]], 0xffffff, 1, L.POSTERS); }); Q.fine(() => { for (let i = 0; i < len * 1.6; i++) { const a = R.in(-w + .2, w - .2), z = R.in(-len / 2 + .3, len / 2 - .3), h = R.in(.06, .24); Q.box(a - .13, a + .13, .81, .81 + h, z - .1, z + .1, mat(L.PANEL, R.of([0xb8302c, 0x24508c, 0xe8c040, 0x2f7a4c, 0xe9e2d0, 0x6a3a78])), 'u'); } for (let i = 0; i < 3; i++) { const z = R.in(-len / 2 + .5, len / 2 - .5); Q.box(-.3, .3, 0, .34, z - .24, z + .24, mat(L.WOOD, 0xa9855a), 'u'); } }); }
/** Bank Road is closed for vehicles. Two shut gate leaves, then steel posts up to the walls on both sides, and a row of posts
 *  behind the kerb (bankPosts). The gaps are 45 cm: people pass, a bike does not */
const LEAF = 5.8, ROW = [...Array(12)].map((_, i) => 6.2 + i * .62), KERB = [...Array(29)].map((_, i) => -8.7 + i * .62);
function shut(F, gate, lod) {
  const G = on(F, 0, gate, .06), k = mat(L.METAL, C.black); if (lod) { for (const s of [-1, 1]) for (const v of [.12, 1.7]) G.box(s < 0 ? -LEAF : .05, s < 0 ? -.05 : LEAF, v, v + .07, -.03, .03, k, 'uf'); return; }
  ringGate(G, -LEAF, -.05, 0); ringGate(G, .05, LEAF, 0); G.box(-.16, .16, .86, 1.1, .04, .1, mat(L.METAL, C.gold), 'b');
  for (const s of [-1, 1]) for (const u of ROW) if (s > 0 || u < 12.5) bollard(on(F, s * u, gate, u > 7.6 ? .13 : .05), 0, 0);
  for (const d of [.6, 1.2]) bollard(on(F, 13.3, gate - d, .13), 0, 0); // back to the corner of the right-hand house
}
/** street furniture of a stretch that begins `from` metres along the road. Each entry stands on the sloping ground */
const on = (F, u, d, lift = .15) => F.sub(u, F.ground(u, d) + lift, d);
/** letters painted on the paving: strokes in a 4 x 6 grid */
const PEN = { R: [[0, 0, 0, 6], [0, 6, 3, 6], [3, 6, 3, 3], [3, 3, 0, 3], [1, 3, 3, 0]], C: [[3, 6, 0, 6], [0, 6, 0, 0], [0, 0, 3, 0]], B: [[0, 0, 0, 6], [0, 6, 2.6, 6], [2.6, 6, 2.6, 3], [0, 3, 3, 3], [3, 3, 3, 0], [3, 0, 0, 0]] };
function paint(F, text, u, d, h) { const k = h / 6, g = (x, z) => F.ground(x, z) + .075; F.plain(() => { [...text].forEach((c, i) => { for (const [x0, y0, x1, y1] of PEN[c]) { const a = [u + (i * 4.4 + x0) * k * .8, d - y0 * k], b = [u + (i * 4.4 + x1) * k * .8, d - y1 * k], l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = [-(b[1] - a[1]) / l * .11, (b[0] - a[0]) / l * .11], e = [(b[0] - a[0]) / l * .1, (b[1] - a[1]) / l * .1], p = (q, s, t) => { const x = q[0] + n[0] * s + e[0] * t, z = q[1] + n[1] * s + e[1] * t; return [x, g(x, z), z]; }; const P = [p(a, 1, -1), p(b, 1, 1), p(b, -1, 1), p(a, -1, -1)]; F.face(P, YELLOW); } }); }); }

// side lanes of the map that end in the right footway, metres along the road
const LANES = [54, 89, 145];
const LEN = 52, spots = { trees: [-6, -19, -32, -45], lamps: [-3, -29], lanterns: [-13, -39] };
function stretch(k, from, { gate, tables = [], posts, deep = LEN } = {}) {
  const U = 9.7, free = (s, d, r) => d > -deep + 1 && !(s > 0 && LANES.some(a => Math.abs(from - d - a) < 2.6 + r)) && !(s < 0 && from - d > 139 - r) && !(from - d < 19 && r > 2);
  const row = (list, s, shift, r) => list.map(d => d - (s > 0 ? 0 : shift)).filter(d => free(s, d, r)), bedsAt = s => row(spots.trees, s, 6, 2.6), lampsAt = s => row(spots.lamps, s, 13, .4), postsAt = s => row(spots.lanterns, s, 8, .4), potsAt = s => row([-10, -36], s, 4, .6), seats = s => bedsAt(s).map(d => d - 3.6).filter((d, i) => i % 2 === 0 && free(s, d, 1));
  // everything that stands: the city keeps walkers and stalls off it, and the checks test it
  const solid = []; const stands = (u0, u1, d0, d1, h) => solid.push({ box: [u0, u1, d0, d1], y0: 0, y1: h });
  for (const s of [-1, 1]) { for (const d of lampsAt(s)) s > 0 ? stands(6.1, 8.4, d - .2, d + .2, 9) : stands(-8.4, -6.1, d - .2, d + .2, 9); for (const d of postsAt(s)) stands(s * 11.4 - .32, s * 11.4 + .32, d - .25, d + .25, 4.2); for (const d of potsAt(s)) stands(s * 8.5 - .55, s * 8.5 + .55, d - .55, d + .55, 1.7); for (const d of bedsAt(s)) stands(s * U - .75, s * U + .75, d - .75, d + .75, .6); for (const d of seats(s)) stands(s * U - .9, s * U + .9, d - .25, d + .25, .8); }
  for (const [u, d, l] of tables) stands(u - .65, u + .65, d - l / 2, d + l / 2, 1.3); if (gate !== undefined) { stands(-12.6, 13.1, gate - .15, gate + .15, 1.8); stands(13.2, 13.4, gate - 1.3, gate - .5, 1.3); } for (const d of posts ?? []) stands(-11.8, 11.8, d - .15, d + .15, 1.3);
  return { id: 'bankRoad' + k, at: onBank(from, 0, 180), size: [k === 1 ? 27 : 26, deep, 9.4], solid, room: [[-12.9, 12.9, -deep, 0], ...k === 1 ? [[-24, 17, -3, 5]] : []],
    near(F) { const R = dice('bank' + k); floor(F, -deep, 0, 0);
      for (const s of [-1, 1]) { for (const d of bedsAt(s)) bed(on(F, s * U, d), 0, 0); for (const d of seats(s)) bench(on(F, s * U - .9, d), 0, 0);
        for (const d of lampsAt(s)) tallLamp(on(F, s * 8.2, d), 0, 0, -s); for (const d of postsAt(s)) lantern(on(F, s * 11.4, d), 0, 0); for (const d of potsAt(s)) planter(on(F, s * 8.5, d), 0, 0); }
      for (const [u, d, l] of tables) books(F, u, d, l, R);
      if (gate !== undefined) { shut(F, gate, 0); paint(F, 'RCB', -2.4, gate - 3.2, 1.9); }
      for (const d of posts ?? []) for (let i = 0; i < 20; i++) { const u = -11.59 + i * 1.22; bollard(on(F, u, d, Math.abs(u) > 7.6 ? .13 : .05), 0, 0); } },
    middle(F) { floor(F, -deep, 0, 1); for (const s of [-1, 1]) for (const d of lampsAt(s)) tallLamp(on(F, s * 8.2, d), 0, 0, -s); for (const [u, d, l] of tables) { const Q = on(F, u, d, 0); Q.box(-.6, .6, .7, .85, -l / 2, l / 2, mat(L.POSTERS, 0xffffff), 'u'); } if (gate !== undefined) shut(F, gate, 1); },
    far(F) { floor(F, -deep, 0, 2); },
    trees: [-1, 1].flatMap(s => bedsAt(s).map((d, i) => ({ kind: [0, 1][i % 2], u: s * U, d, size: .56 }))),
    lights: [-1, 1].flatMap(s => lampsAt(s).map(d => ({ u: s * 6.6, d, v: .1, colour: 0xeef3ff, power: 1.25, radius: 13 }))) };
}
const folk = (list) => list.map(([kind, pose, u, d, look, seat]) => ({ kind, pose, u, d, look, ...(seat ? { seat } : {}) }));
const s1 = stretch(1, 6, { gate: -11, tables: [[8.9, -40.5, 3.6], [-8.9, -46.8, 2.8]] }), s2 = stretch(2, 58, { tables: [[8.7, -3.2, 3], [8.7, -23.6, 4.4], [8.7, -39.2, 3], [-8.9, -22, 3.6]] }), s3 = stretch(3, 110, { tables: [[8.7, -9.4, 3.2], [8.7, -23, 3.6]] }), s4 = stretch(4, 162, { deep: 50, posts: [-48] });
s1.people = folk([['man', 'talk', -5.4, -18, 40], ['vest', 'stand', -4.7, -17.4, 215], ['woman', 'stand', -3.4, -23, 160], ['girl', 'stand', -2.8, -23.3, 175], ['chadar', 'talk', 5.1, -29, 70], ['woman', 'stand', 5.9, -28.7, 250], ['youth', 'phone', -6.4, -31, 60], ['man', 'sit', 9.3, -9.6, 0, .6], ['elder', 'sit', 10.1, -9.6, 0, .6], ['boy', 'stand', .4, -36, 10], ['man', 'stand', 7.9, -40, 90], ['youth', 'stand', 7.9, -41.3, 100], ['man', 'talk', -1.6, -44, 120], ['man', 'stand', -.8, -44.5, 300]]);
s2.people = folk([['man', 'stand', 7.7, -23, 90], ['youth', 'stand', 7.7, -24.6, 90], ['woman', 'stand', -4.2, -12, 20], ['chadar', 'talk', -3.4, -12.3, 330], ['man', 'phone', 3.2, -18, 200], ['youth', 'talk', 1, -30, 90], ['youth', 'stand', 1.9, -30.1, 270], ['man', 'sit', -10, -15.6, 0, .6], ['man', 'stand', -7.9, -22.4, 270], ['woman', 'stand', 5, -41, 30], ['boy', 'stand', 5.6, -40.6, 200]]);
s3.people = folk([['man', 'stand', -7.4, -20, 270], ['youth', 'stand', -7.3, -21.2, 270], ['woman', 'stand', -7.2, -27, 260], ['girl', 'stand', -6.6, -27.5, 280], ['man', 'talk', -3, -36, 40], ['vest', 'stand', -2.2, -35.4, 220], ['chadar', 'stand', 3.4, -14, 10], ['man', 'stand', 5.2, -44, 30]]);
s4.people = folk([['man', 'stand', -7.4, -8, 270], ['youth', 'talk', -6.8, -14, 250], ['man', 'stand', 2, -20, 20]]);

// The food row on the left, before Canning Road. u grows away from Murree Road
const CAB = [['burger', C.red, 0xe4742c], ['point', 0xe0a020, 0x2f7a4c], ['ench', 0x7a3a8c, 0xd03a6a], ['soda', 0xd0342c, 0xe8b820], ['slush', 0x2a6fb0, 0xc3202c], ['chaat', 0x2f7a4c, 0xe4742c]], X = i => -14.5 + i * 6.4;
const sign = (en, bg, fg = '#ffffff', c2 = '#ffd23f', ur = '') => ({ en, ur, bg, fg, c2, shape: 4 });
const cabins = lod => F => { CAB.forEach(([key, col, side], i) => { const Q = F.sub(X(i), F.ground(X(i), -1.6), -.5); kiosk(Q, 0, 0, { key, col, side, lod }); if (lod || i % 2) return; bench(Q, 2.2, .1, 1.6); });
  const g = F.ground(-23, -3), Q = F.sub(-23, g, -.6), brown = mat(L.PANEL, 0x6e5140); Q.box(-4, 4, 0, 3.3, -6, 0, brown, 'u', 1, .8); Q.box(-4.2, 4.2, 3.3, 3.55, -6.2, .4, mat(L.PLASTER, 0xb9aa94), ''); Q.wall(-3, -1.4, 0, 2.2, .02, mat(L.WOOD, 0xb58a58)); Q.wall(1.4, 3, 0, 2.2, .02, mat(L.WOOD, 0xb58a58)); };
const food = { id: 'bankFood', at: onBank(170, -9.4, 90), size: [56, 8, 4], signs: { burger: sign('Burgerizza', '#5a2418'), point: sign('Fries Point', '#1f1f22'), ench: sign('Enchanto', '#5a2a6c'), soda: sign('Soda Spot', '#8c1f1c'), slush: sign('Slush & Soda', '#1f4f80'), chaat: sign('Pindi Chaat', '#1f5a38', '#ffffff', '#ffd23f', 'پنڈی چاٹ') }, solid: [{ box: [-28, 21, -8, 0], y0: 0, y1: 4 }], room: [[-28, 24, -20, -8]],
  near: cabins(0), middle: cabins(1), far(F) { for (let i = 0; i < 6; i++) { const u = X(i), g = F.ground(u, -1.6); F.box(u - 1.8, u + 1.8, g, g + 2.9, -3.1, -.5, mat(L.PANEL, 0xf0eee8), 'u'); } F.box(-27, -19, 0, 3.5, -6.6, -.6, mat(L.PANEL, 0x6e5140), 'u'); },
  lights: CAB.map((c, i) => ({ u: X(i), d: 1.4, colour: 0xffc070, power: 1.5, radius: 6.5 })), trees: [{ kind: 6, u: -7, d: -13.5, size: .8 }, { kind: 1, u: 6, d: -13, size: 1.1 }, { kind: 6, u: 17, d: -14, size: .8 }] };
// the car park behind it: Potohar parking
/** the brown board at the kerb, 80 m before the gate: name in two scripts and an arrow to the left */
const board = { id: 'bankBoard', at: { x: -938.6, z: 794.0, heading: 222.5 }, size: [2.7, .3, 3.3], signs: { name: { en: 'Bank Road', ur: 'بینک روڈ', bg: '#5c3a1e', fg: '#fff6e0', c2: '#ffe2a0', shape: 4 } }, solid: [{ box: [-1.35, 1.35, -.3, 0], y0: 0, y1: 3.3 }],
  near(F) { for (const u of [-1, 1]) F.box(u - .05, u + .05, 0, 3.1, -.24, -.16, mat(L.METAL, 0x8f9396), 'u'); F.board('name', -1.2, 2.5, 2.4, -.13, 90); F.box(-1.25, 1.25, 1.85, 2.45, -.13, -.03, mat(L.METAL, 0x5c3a1e), ''); F.plain(() => { const w = mat(L.METAL, 0xfff6e0, 90); F.face([[-.9, 2.15, -.02], [-.5, 1.92, -.02], [-.5, 2.38, -.02]], w); F.face([[-.5, 2.09, -.02], [.8, 2.09, -.02], [.8, 2.21, -.02], [-.5, 2.21, -.02]], w); }); },
  middle(F) { F.box(-1.2, 1.2, 1.85, 3.1, -.24, -.03, mat(L.METAL, 0x5c3a1e), 'u'); F.box(-.05, .05, 0, 1.85, -.24, -.16, mat(L.METAL, 0x8f9396), 'tu'); }, far(F) { F.box(-1.2, 1.2, 1.85, 3.1, -.24, -.03, mat(L.METAL, 0x5c3a1e), 'u'); } };
/** the row behind the kerb of Murree Road, across the whole mouth */
const posts = { id: 'bankPosts', at: onBank(5.7, 0, 180), size: [18, .3, 1.3], signs: {}, solid: [{ box: [-8.8, 8.8, -.3, 0], y0: .1, y1: 1.2 }], // walkers pass behind it, on the wide paving
  near(F) { for (const u of KERB) bollard(on(F, u, -.15, .14), 0, 0); }, middle(F) { for (const u of KERB) { const g = F.ground(u, -.15); F.box(u - .08, u + .08, g, g + 1.06, -.23, -.07, mat(L.METAL, C.steel), 'uf'); } }, far() {} };
export default [board, posts, s1, s2, s3, s4, food];
