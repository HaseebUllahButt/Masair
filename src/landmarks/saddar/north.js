// From Bank Road to the mosque, north 346 to 575. From the ride film of November 2026, footprints from the map.
import { L, mat, night } from '../../city/placekit.js';
import { phones, shop } from './parts.js'; import { disc, round } from '../road/parts.js';
const P = (l, c, g) => mat(l, c, g), sg = (en, bg, fg = '#ffffff', c2 = fg, ur = '', shape = 4) => ({ en, ur, bg, fg, c2, shape }), forms = fn => ({ near: F => fn(F, 0), middle: F => fn(F, 1), far: F => fn(F, 2) });

/** Zarkon Plaza: a low row with tall boards on top. The first part stands back behind the Metro stairs */
const COAL = P(L.PANEL, 0x35373b), PALE = P(L.PLASTER, 0xd8d2c4);
function zarkon(F, lod) {
  // each shop stands at the height of the falling footway. The wall above starts lower, so that no gap opens
  const part = (u0, u1, d, h, list, skin) => { F.box(u0, u1, 3.3, h, -17, d - .04, skin, 'u', 1, .88); F.box(u0, u1, -.8, 3.4, -17, d - 1.65, COAL, 'ut'); if (lod > 1) { F.wall(u0, u1, -.6, 4.4, d, P(L.PANEL, 0x7a6552)); return; } for (const [a, z, o] of list) { const f = F.sub(0, Math.min(F.ground(a, d), F.ground(z, d)) + .06, 0); shop(f, a, z, 4.4, { ...o, d, lod }); if (o.key === 'mob') phones(f, a, z, lod ? d : d - 1.6, lod); } if (!lod) F.paving(u0, u1, d, d < -2 ? 0 : d + .7, P(L.TILE, 0xaaa195), .05, 4); };
  part(-29.4, -11.5, -7.2, 8.2, [[-29.4, -20.5, { goods: L.SHOES, key: 'ecs', band: 0xd9d4c8 }], [-20.5, -11.5, { goods: L.SWEETS, key: 'posh', band: 0xb8242c }]], PALE);
  part(-11, 41, -.7, 12.4, [[-11, -2, { goods: L.CLOTHES, key: 'chen', band: 0x3a2c28 }], [-2, 14, { goods: L.SHOES, key: 'metro', band: 0xf1efe9, kind: 4 }], [14, 27, { goods: L.PANEL, key: 'mob', band: 0x26282c, kind: 4, light: .3, skin: 0x59626c }], [27, 41, { goods: L.KITCHEN, key: 'kfc', band: 0x5b5854 }]], P(L.STAIN, 0xc9c2b2));
  // the boards over the roof
  F.box(-2, 14, 4.6, 12.2, -.75, -.35, P(L.PANEL, 0x1668b8), ''); F.box(28, 40.6, 12.4, 14.1, -1.2, -.9, P(L.PANEL, 0x8f1d22), ''); F.box(29, 38, 5.2, 8.2, -.7, -.45, P(L.PANEL, 0x4c4a48), 'b'); F.box(-28.6, -21.4, 8.2, 12.6, -8.4, -8, P(L.PANEL, 0x8f9296), '');
  if (lod > 1) return; if (!lod) { F.board('kids', -1.6, 6.6, 15.2, -.35, 80); F.board('zark', 30.2, 12.5, 6.2, -.88, 90); for (const [v, c] of [[5, 0xb9b0a4], [8.6, 0x8f8a86]]) F.wall(-10.4, -3, v, v + 3.2, -.67, P(L.POSTERS, c), .95, 1, [2, 1]); // the film: tall prints over the first shop
    F.fine(() => { for (let u = 14.6; u < 38; u += 3.1) for (const v of [5.4, 9.2]) if (u < 27 || v > 6) { F.wall(u, u + 1.7, v, v + 2, -.68, P(L.WINDOW, 0xffffff), 1, 1, [1, 1]); if (v < 6 || u > 27) F.box(u + 1.9, u + 2.7, v, v + .55, -.7, -.35, P(L.PANEL, 0xdad8d2), 'b'); } }); for (let i = 0; i < 6; i++) F.bar([-28.4 + i * 1.3, 8.2, -9.6], [-28.4 + i * 1.3, 12.4, -8.4], .05, P(L.METAL, 0x6a5a50)); }
}
const zark = { id: 'zarkonPlaza', owns: ['wd1jkiv', 'p396', 'nnndasv'], at: { x: -837.4, z: 683.9, heading: 132.6 }, size: [82, 17, 14.4], signs: { zark: sg('Zarkon Plaza', '#8f1d22'), kids: sg('Little People', '#1668b8', '#ffffff', '#ffe14a'), metro: sg('Metro', '#f1efe9', '#c3202c'), kfc: sg('KFC', '#5b5854'), chen: sg('ChenOne', '#3a2c28', '#f1e2c4'), ecs: sg('ECS', '#d9d4c8', '#26262a'), posh: sg('Fresh Juice', '#b8242c'), mob: sg('Mobiles', '#26282c', '#7fd0ff') },
  solid: [{ box: [-29.5, -11.4, -17, -6.3], y0: 0, y1: 14.2 }, { box: [-11.1, 41, -17, 0], y0: 0, y1: 14.2 }], room: [[-41, -11.4, -6.3, 0]], ...forms(zarkon),
  // the open corner before the juice shop is full in the film: bikes, a juice cart, men who wait
  things: [...[-21.4, -20.6, -19.8, -19, -17.4, -16.6, -15.8, -15, -14.2].map((u, i) => ({ t: 'bike', u, d: -3.7 + (i % 3) * .06, turn: [14, 18, 11, 16][i % 4] })), { t: 'chairs', u: -23.4, d: -5.6, turn: 0 }, { t: 'chairs', u: -13.4, d: -4.9, turn: 20 }, { t: 'cartons', u: -28.4, d: -5.6, turn: 0 }, { t: 'juice', u: -26.4, d: -3.7, turn: 0 }],
  people: [[-19.4, -5.7, 90], [-18.6, -5.7, 270], [-19, -5.2, 180], [-15.6, -5.7, 60], [-14.9, -5.4, 240], [-23.2, -3.4, 100], [-22.5, -3.5, 280], [-26.2, -5.3, 0], [-24.7, -2.7, 200], [-12.6, -3.2, 20]].map(([u, d, look], i) => ({ kind: ['man', 'youth', 'elder', 'man', 'vest'][i % 5], pose: ['talk', 'stand', 'talk', 'phone'][i % 4], u, d, look })), lights: [-25, -16].map(u => ({ u, d: -5, colour: 0xffe0b0, power: 1, radius: 7 })).concat([-4, 9, 23, 36].map(u => ({ u, d: 1.6, colour: 0xffe0b0, power: 1, radius: 7 }))) };

/** the bare concrete frame on the right: slabs, columns, some block walls, two boards, a green cloth fence */
const RAW = P(L.CONCRETE, 0xdedad2), BLOCK = P(L.BRICK, 0xb4b2ac);
function frame(F, lod) {
  const W = 12.6, D = -17, d1 = -2.2, n = 5, w = 2 * W / n, H = 3.5, N = 7; for (let f = 1; f <= N; f++) F.box(-W, W, f * H - .28, f * H, D, d1, RAW, lod > 1 ? 'b' : '', 1); const cols = lod > 1 ? 2 : n;
  for (let i = 0; i <= cols; i++) for (const d of lod > 1 ? [d1 - .5] : [d1 - .5, (D + d1) / 2, D + .5]) { const u = -W + .3 + (2 * W - .6) * i / cols; F.box(u - .28, u + .28, 0, N * H - .28, d - .28, d + .28, RAW, 'tu', .95, .8); }
  if (lod < 2) for (let f = 0; f < N; f++) for (let i = 0; i < n; i++) { const k = Math.sin(f * 7.3 + i * 3.1) * .5 + .5; if (k > .62) F.box(-W + i * w + .6, -W + (i + 1) * w - .35, f * H, f * H + (k > .85 ? H - .28 : 1.5), d1 - .62, d1 - .42, BLOCK, 'u'); }
  F.box(-W, W, 0, N * H, D - .02, D + .15, P(L.CONCRETE, 0xb3aea5), 'u', .7); F.box(-W, W, 0, 2.3, -.14, -.04, P(L.CLOTH, 0x2f7a4c), 'u', 1, .8);
  F.box(-12.5, -6.7, 4.4, 13.6, d1, d1 + .2, P(L.PANEL, 0x232c4a), 'b'); for (const [v, c] of [[3.7, 0x5f7f96], [7.2, 0x9a8478]]) F.box(2.4, 10.8, v, v + 3, d1, d1 + .14, P(L.POSTERS, c), 'b'); if (!lod) { F.board('soon', -12.2, 9.6, 5.2, d1 + .2, 40); F.board('rent', 3.5, 4.4, 6.2, d1 + .15, 0); F.fine(() => { for (let i = 0; i <= 12; i++) F.box(-W + i * 2.1 - .03, -W + i * 2.1 + .03, 0, 2.5, -.2, -.14, P(L.METAL, 0x6a665f), 'u'); for (let i = 0; i < 9; i++) { const u = -W + .5 + i * 3; F.bar([u, N * H, d1 - .5], [u + .05, N * H + 1.1, d1 - .5], .02, P(L.METAL, 0x7a4a34)); } }); }
}
const bare = { id: 'bareFrame', at: { x: -791.1, z: 684.2, heading: 313.2 }, size: [25.6, 17.2, 25.8], signs: { soon: sg('Coming Soon', '#232c4a', '#f1d48a'), rent: sg('Space for Rent', '#e9e4d6', '#1f3f6f') }, ...forms(frame) };

/** a row of n painted pictures on a wall with its face at d = -.05, from u = from */
export function pictures(F, from, n, lod) {
  const col = c => P(L.PLASTER, c), W = 0xf0ead8, K = 0x3a332c, one = (k, a, z, e, c) => { // nine different things to paint
    const m = (a + z) / 2, D = -.028, tri = (x, y, w, h, m2, d = D) => F.face([[x - w, y, d], [x + w, y, d], [x, y + h, d]], col(m2)), sq = (x, y, w, h, m2, d = D) => F.wall(x, x + w, y, y + h, d, col(m2));
    if (k === 0) { tri(m - .25, 1.4, .34, .36, 0x6d7f8c); tri(m - .25, 1.62, .13, .14, W, -.022); tri(m + .28, 1.4, .3, .25, 0x566a78, -.025); }
    else if (k === 1) { disc(F, m + .2, 1.62, D, .19, col(0xe8983a), 12); for (const y of [1.14, 1.26, 1.37]) sq(a + .16 + (y * 7 % .3), y, .62, .035, W); }
    else if (k === 2) { sq(m - .04, 1.2, .08, .35, 0x6b4a30); for (const [x, y, r] of [[-.16, 1.62, .17], [.16, 1.6, .16], [0, 1.74, .17]]) disc(F, m + x, y, D + x * .01, r, col(0x3f7a3c), 9); }
    else if (k === 3) { sq(m - .3, 1.24, .6, .24, W); disc(F, m, 1.5, D - .003, .2, col(0x3f8f86), 12); for (const x of [-.44, .38]) { sq(m + x, 1.24, .07, .5, W); tri(m + x + .035, 1.74, .05, .1, 0x3f8f86); } sq(m - .07, 1.24, .14, .16, K, -.022); }
    else if (k === 4) { F.face([[m, 1.36, D], [m + .2, 1.62, D], [m, 1.88, D], [m - .2, 1.62, D]], col(e)); F.face([[m, 1.62, -.022], [m + .2, 1.62, -.022], [m, 1.88, -.022]], col(W)); for (let i = 0; i < 4; i++) sq(m - .06 + (i & 1) * .08, 1.12 + i * .06, .05, .05, e); }
    else if (k === 5) { sq(m - .02, 1.12, .04, .4, 0x3f7a3c); for (let i = 0; i < 6; i++) disc(F, m + Math.cos(i * 1.047) * .13, 1.6 + Math.sin(i * 1.047) * .13, D, .085, col(e), 8); disc(F, m, 1.6, -.02, .08, col(0xe8c23a), 8); }
    else if (k === 6) { F.face([[m - .26, 1.26, D], [m + .26, 1.26, D], [m + .38, 1.42, D], [m - .38, 1.42, D]], col(0x7a4a2c)); F.face([[m - .02, 1.45, D], [m + .32, 1.45, D], [m - .02, 1.88, D]], col(W)); F.face([[m - .26, 1.45, D], [m - .06, 1.45, D], [m - .06, 1.76, D]], col(e)); }
    else if (k === 7) { disc(F, m - .06, 1.58, D, .24, col(W), 14); disc(F, m + .03, 1.62, -.022, .2, col(c), 14); disc(F, m + .16, 1.7, -.016, .045, col(W), 5); }
    else { sq(m - .32, 1.2, .5, .32, 0xd8b48a); F.face([[m - .4, 1.52, D], [m + .26, 1.52, D], [m + .1, 1.76, D], [m - .24, 1.76, D]], col(0x9c4632)); sq(m - .14, 1.2, .13, .22, K, -.022); disc(F, m + .42, 1.42, D, .14, col(0x4f8a44), 9); }
  };
  const shift = Math.abs(Math.round(F.o[0] * 3.1)) % 9; // each wall starts with another picture
  F.plain(() => { for (let i = 0; i < n; i++) { const a = from + i * 1.93, k = (i * 5 + shift) % 9, c = ART[(i * 5) % 8], e = [0xb8503c, 0xd8b45a, 0x6f5a8c, 0xc9854a][(i * 3 + 1) % 4], z = a + 1.35, sky = k === 7 ? 0x2f4a78 : k === 1 ? 0xf0c890 : [0x9cc3da, 0xb9d3cf, 0xe6cfa6][i % 3];
    F.wall(a, z, 1.0, 2.0, -.045, P(L.PLASTER, 0xe9e2d0)); F.wall(a + .06, z - .06, 1.06, 1.94, -.035, col(sky)); if (k !== 7) F.wall(a + .06, z - .06, 1.06, k === 1 || k === 6 ? 1.42 : 1.3, -.032, col(k === 1 || k === 6 ? 0x4f86b0 : k === 0 || k === 2 ? 0x7f9a58 : c)); if (!lod) one(k, a, z, e, sky); } });
}
/** the long salmon building behind a wall that carries a row of paintings */
const SAL = P(L.PLASTER, 0xcb7a5e), DEEP = P(L.PLASTER, 0xa85a44), SAND = P(L.PLASTER, 0xc7ad85), ART = [0x4f86b0, 0xc9854a, 0x5f8f56, 0xb8503c, 0xd8b45a, 0x6f5a8c, 0x3f7f86, 0xa86a3a];
function defence(F, lod) {
  const W = 22.5, d1 = -8, D = -21, n = 9, w = 2 * W / n; F.box(-W, W, 0, 2.5, -.32, -.06, SAND, 'u', 1, .75); F.box(-W, W, 2.5, 2.66, -.4, 0, DEEP, 'u');
  F.box(-W, W, 0, 11.4, D, d1, SAL, 'ub', 1, .82); F.box(-W - .0, W, 7.6, 7.85, d1, d1 + .35, DEEP, 'b'); F.box(-W, W, 11.2, 11.6, D, d1 + .3, DEEP, 'b'); if (lod > 1) { F.wall(-W + 1, W - 1, 8.6, 10.2, d1 + .02, P(L.METAL, 0x5a332c)); F.wall(-W + 1, W - 1, 4.6, 6.4, d1 + .02, P(L.METAL, 0x5a332c)); return; }
  for (let i = 0; i < n; i++) { const a = -W + i * w, m = a + w / 2; // arches above, plain windows below
    if (lod) { F.wall(m - 1.4, m + 1.4, 8.2, 10.4, d1 + .02, P(L.METAL, 0x4a2c28)); F.wall(m - 1.1, m + 1.1, 4.4, 6.4, d1 + .02, P(L.WINDOW, 0xffffff)); continue; }
    const c = [], r = 1.4; for (let k = 0; k <= 8; k++) { const t = Math.PI * k / 8; c.push([m + Math.cos(t) * r, 9.3 + Math.sin(t) * 1.15, d1 + .03]); } F.plain(() => F.face([[m - r, 8, d1 + .03], [m + r, 8, d1 + .03], ...c], P(L.METAL, 0x3d2826, night(.3, 1)))); F.plain(() => { for (let k = 0; k < 8; k++) F.bar(c[k], c[k + 1], .1, P(L.PLASTER, 0xe09a7a)); F.wall(m - 1.1, m + 1.1, 4.4, 6.4, d1 + .02, P(L.WINDOW, 0xffffff), 1, 1, [2, 1]); });
    F.box(a - .18, a + .18 + (i ? 0 : .18), 0, 11.2, d1, d1 + .16, DEEP, 'btu'); F.fine(() => F.box(m - 1.4, m + 1.4, 8.45, 8.52, d1 + .05, d1 + .12, P(L.METAL, 0x2c2422), '')); }
  // paintings: sky, land, one bright thing. All drawn by us
  pictures(F, -W + .5, 23, lod);
  // the hedge behind the wall: round bushes of different size, with loose twigs on top
  for (let i = 0, u = -W + .7; u < W - .6; i++) { const q = Math.sin(i * 5.3 + W) * .5 + .5, r = .62 + q * .42, h = .75 + (Math.sin(i * 2.9) * .5 + .5) * .75, m = P(L.LEAF, [0x58773c, 0x6c8c46, 0x4c6c38, 0x7a9250][i * 3 % 4]), x = Math.min(u, W - r); round(F, x, -1.2 - q * .3, [[r * .8, 2.2], [r, 2.2 + h * .45], [r * .72, 2.2 + h * .85], [.03, 2.2 + h]], lod ? 5 : 8, m);
    if (!lod) F.fine(() => { for (let k = 0; k < 9; k++) { const g = k * 2.4 + i, s = r * (.25 + k % 3 * .25), px = x + Math.cos(g) * s, pd = -1.2 - q * .3 + Math.sin(g) * s, y = 2.2 + h * (1.02 - s / r * .28); F.face([[px - .1, y - .12, pd], [px + .1, y - .12, pd], [px + .07 + Math.cos(g) * .1, y + .06, pd + .06], [px - .05 + Math.cos(g) * .1, y + .1 + k % 2 * .05, pd + .03]], m); } }); u += r * (lod ? 1.7 : 1.25); }
}
const wing = (id, x, z, tree) => ({ id, at: { x, z, heading: 314.7 }, size: [45.6, 21.2, 12], ...forms(defence), solid: [{ box: [-22.55, 22.55, -2.7, 0], y0: 0, y1: 4 }, { box: [-22.55, 22.55, -21.2, -7.5], y0: 0, y1: 12 }], room: [[-22.5, 22.5, -7.5, -2.7]], lights: [-15, 0, 15].map(u => ({ u, d: 1, colour: 0xffd9a0, power: .8, radius: 8 })), trees: [{ kind: 5, u: tree, d: -4.6, size: .62 }] });
// 90 m long in the map. Two halves, so that each floor follows the falling road
const mod = wing('defenceSouth', -750.8, 641.3, -6), mod2 = wing('defenceNorth', -718.9, 609.1, 8);

/** Jamia Masjid Awaisia: rough stone, pairs of pointed windows, a green cornice, one white minaret at the far end */
const STONE = P(L.BRICK, 0xd9e0bf), LIME = P(L.PLASTER, 0xe9e2d2), GREEN = P(L.TILE, 0x2f7d76);
function masjid(F, lod) {
  const W = 14.3, A = -8.2; F.box(-W, A, 0, 7.6, -11, -.6, STONE, 'u', 1, .82); F.box(-W, A, 7.6, 7.95, -11, -.5, LIME, ''); F.box(A, W, 0, 11, -11, -.8, STONE, 'ub', 1, .82); { const rows = (G, a, z, v0, v1, d) => G.wall(a, z, v0, v1, d, STONE, .9, 1, [(z - a) / 3.4, (v1 - v0) / 3.1]), E = F.sub(A, 0, 0, Math.PI / 2); if (lod < 2) { rows(F, -W, A, 0, 7.6, -.58); rows(F, A, W, 0, 11, -.78); } E.wall(-10.9, -.85, 7.95, 11, .03, LIME, 1, 1); if (lod < 2) E.box(-4.6, -1.4, 11.35, 12.85, 1.62, 1.72, P(L.PANEL, 0xe6e8e4), 'b'); } // rubble stone in rows of 17 cm; above the low corner the side wall is cream (t031)
  // south corner: lower, with a brown door. The film (t031, t032) shows about 29 m of front
  F.box(A, W, 11, 13, -10.4, -1.6, LIME, 'u'); F.box(A, W, 6.6, 7.2, -.8, 0, LIME, 'b'); F.box(A, W, 7.2, 7.4, -.85, .05, GREEN, 'b'); F.box(A, W, 10.9, 11.3, -11, -.35, LIME, ''); F.box(A, W, 11.7, 12.7, -1.6, -1.2, P(L.PANEL, 0xe6e8e4), 'b'); F.box(A, W + .05, 13, 13.25, -10.8, -.7, P(L.SHEET, 0x4a4742), 'b');
  const M = [W - 1.4, -2.4]; F.lathe(...M, lod > 1 ? [[.9, 11], [.7, 22]] : [[1, 11], [1, 13], [.8, 13.2], [.75, 17.4], [1.15, 17.7], [1.15, 18], [.68, 18.1], [.62, 21], [.95, 21.2], [.95, 21.5], [.5, 21.6], [.5, 22.8]], lod ? 6 : 10, P(L.PLASTER, 0xf2eee4)); F.dome(...M, lod > 1 ? 22 : 22.8, .62, 1.3, GREEN, { n: lod ? 6 : 10, rings: lod ? 2 : 5, bulge: .18 }); if (lod > 1) return; F.bar([M[0], 24, M[1]], [M[0], 25.2, M[1]], .04, P(L.METAL, 0xd9b45a));
  for (let i = 0; i < 7; i++) for (const v of [3.4, 8]) for (const s of [-.62, .62]) { const m = A + 1.6 + i * 3.2 + s, r = .42, c = [[m + r, v + 1.4], [m + r * .75, v + 1.85], [m, v + 2.3], [m - r * .75, v + 1.85], [m - r, v + 1.4]].map(p => [...p, -.76]); F.plain(() => { F.face([[m - r - .12, v - .1, -.78], [m + r + .12, v - .1, -.78], [m + r + .12, v + 1.5, -.78], [m, v + 2.55, -.78], [m - r - .12, v + 1.5, -.78]], LIME); F.face([[m - r, v, -.76], [m + r, v, -.76], ...c], P(L.OFFICE, 0x86b0a8, night(.6, 1))); }); }
  F.box(A, W, 2.6, 2.8, -.8, .0, LIME, 'b'); F.wall(5.4, 8.2, 0, 2.5, -.77, P(L.WOOD, 0x6a4226)); F.wall(-12.6, -11.1, 0, 2.7, -.57, P(L.WOOD, 0x6a4226)); if (!lod) for (const u of [-6.9, -.5, 5.9]) F.box(u, u + .85, 5.2, 5.75, -.8, -.42, P(L.PANEL, 0xdad8d2), 'b'); if (!lod) F.board('name', 8.9, 1.5, 2.2, -.78, 60); if (!lod) F.board('name', 1.2, 11.72, 3.8, -1.18, 60);
}
const MASJID = { x: -732.7, z: 568.9, heading: 134.3 };
const mosque = { id: 'masjidAwaisia', at: MASJID, size: [28.8, 11.2, 25.4], signs: { name: sg('Jamia Masjid Awaisia', '#1f6f68', '#ffffff', '#f2dc9a', 'جامع مسجد اویسیہ') }, ...forms(masjid), lights: [-5, 3, 11].map(u => ({ u, d: 1.4, colour: 0xd8ffe8, power: .9, radius: 8 })) };
export default [zark, bare, mod, mod2, mosque];
