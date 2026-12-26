// Small things that several Saddar places share. Sizes in metres, read from the pictures listed in docs/SADDAR.md.
import { L, mat, night } from '../../city/placekit.js';

/** Bank Road as a straight line: along = metres from the kerb of Murree Road, side = metres to the right (north-east) */
export const BANK = { x: -871.3, z: 733.3, fx: -.7258, fz: -.6879, heading: 313.5 };
const r1 = v => Math.round(v * 10) / 10;
export const onBank = (along, side, turn = 180) => ({ x: r1(BANK.x + BANK.fx * along - BANK.fz * side), z: r1(BANK.z + BANK.fz * along + BANK.fx * side), heading: (BANK.heading + turn) % 360 });

export const C = { red: 0xcf1f2c, deepRed: 0x9c1a22, grey: 0xa9a7a2, paleGrey: 0xc6c3bc, dark: 0x2b2d31, black: 0x1b1a1c, white: 0xf1eee6, copper: 0x8a5638, gold: 0xc9a04a, steel: 0xb4b8ba,
  salmon: 0xc87357, stone: 0xb9b0a1, paver: 0xb3aa9c, paverRed: 0xae7a6a, kerb: 0xcdc6b8, leaf: 0x5d7f3c };
const WARM = night(.9, 1), COOL = night(1, 4);

/** a garden wall as at Flashman's: grey panels between darker posts, a low foot, stains below the cap */
export function gardenWall(F, u0, u1, d, h, { panel = 0xc9c5bc, post = 0x8d8a84, bay = 3.3, lod = 0 } = {}) {
  const n = Math.max(1, Math.round((u1 - u0) / bay)), w = (u1 - u0) / n;
  F.box(u0, u1, .0, h, d - .16, d - .04, mat(lod ? L.PLASTER : L.STAIN, panel), 'u', 1, .72);
  if (lod > 1) return;
  F.box(u0, u1, h, h + .1, d - .22, d + .02, mat(L.CONCRETE, 0xb3aea3), 'u');
  if (lod) return;
  F.box(u0, u1, 0, .35, d - .05, d + .01, mat(L.CONCRETE, 0x99958c), 'bu', .9, .65);
  for (let i = 0; i <= n; i++) { const u = Math.min(u1 - .32, Math.max(u0, u0 + i * w - .16)); F.box(u, u + .32, 0, h + .02, d - .1, d + .05, mat(L.PLASTER, post), 'bu', 1, .7); }
}

/** street light of Bank Road: tall grey pole, one short arm, a flat white lamp */
export function tallLamp(F, u, d, side = 1, h = 8.2) {
  F.tube(u, d, 0, .5, .16, .13, 6, mat(L.METAL, C.dark), false); F.tube(u, d, .5, h, .075, .05, 5, mat(L.METAL, C.steel), false);
  F.bar([u, h - .05, d], [u + side * 1.15, h + .22, d], .035, mat(L.METAL, C.steel)); F.plain(() => F.box(u + side * 1.6 - .5, u + side * 1.6 + .1, h + .16, h + .24, d - .13, d + .13, mat(L.METAL, 0xf4f8ff, COOL), ''));
}
/** the copper-brown lamp posts with a lantern */
export function lantern(F, u, d, h = 3.6) {
  const c = mat(L.METAL, C.copper); F.lathe(u, d, [[.2, 0], [.2, .16], [.11, .3], [.12, .7], [.06, .85], [.045, h - .55], [.09, h - .5], [.05, h - .42]], 7, c);
  F.fine(() => { F.bar([u - .3, h - .75, d], [u + .3, h - .75, d], .018, c); }); F.plain(() => F.lathe(u, d, [[.09, h - .42], [.16, h - .08], [.15, h - .05]], 6, mat(L.METAL, 0xfff0cc, WARM))); F.lathe(u, d, [[.2, h - .05], [.03, h + .12], [.001, h + .22]], 6, c);
}
/** steel post with two red bands: they close the ends of every block */
export function bollard(F, u, d) { F.tube(u, d, 0, .92, .085, .085, 7, mat(L.METAL, C.steel)); F.plain(() => { for (const v of [.5, .72]) F.tube(u, d, v, v + .12, .09, .09, 7, mat(L.METAL, 0xd42a2a), false); }); }
/** dark planter with gold lozenges and a leafy plant */
export function planter(F, u, d, w = .75, h = .62) {
  F.box(u - w / 2, u + w / 2, 0, h, d - w / 2, d + w / 2, mat(L.METAL, 0x2a211d), 'u', 1, .7); F.box(u - w / 2 - .03, u + w / 2 + .03, h - .07, h, d - w / 2 - .03, d + w / 2 + .03, mat(L.METAL, C.copper), 'u');
  F.fine(() => { for (let i = 0; i < 3; i++) { const a = u - w / 2 + (i + .5) * w / 3; F.face([[a, .12, d + w / 2 + .012], [a + .09, .29, d + w / 2 + .012], [a, .46, d + w / 2 + .012], [a - .09, .29, d + w / 2 + .012]], mat(L.METAL, C.gold)); } });
  for (let i = 0; i < 6; i++) { const a = i * 1.047, s = Math.sin(a), c = Math.cos(a); F.face([[u + s * .06, h - .02, d + c * .06], [u + s * .42 - c * .13, h + .38, d + c * .42 + s * .13], [u + s * .5, h + .62, d + c * .5], [u + s * .42 + c * .13, h + .38, d + c * .42 - s * .13]], mat(L.LEAF, i & 1 ? 0x7f9f4a : C.leaf)); }
}
/** flat bench: black iron frame, wooden seat, no back. It runs along u */
export function bench(F, u, d, w = 1.8) { F.box(u, u + w, .4, .47, d - .22, d + .22, mat(L.WOOD, 0xa9713f), ''); F.box(u, u + w, .32, .4, d - .2, d + .2, mat(L.METAL, C.black), 't'); for (const a of [u + .05, u + w - .13]) F.box(a, a + .08, 0, .33, d - .19, d + .19, mat(L.METAL, C.black), 'tu'); }
/** square bed with a stone rim, for the young trees */
export function bed(F, u, d, w = 1.5) { const h = .2, s = mat(L.STONE, 0x9f968a); F.box(u - w / 2, u + w / 2, 0, h, d - w / 2, d + w / 2, s, 'ut', 1, .75); F.box(u - w / 2, u + w / 2, h - .03, h, d - w / 2, d + w / 2, mat(L.ROAD, 0x6a5138), 'ulrfb'); F.fine(() => { for (let i = 0; i < 9; i++) { const a = i * 2.4, r = .18 + i * .05, x = u + Math.cos(a) * r, z = d + Math.sin(a) * r; F.face([[x - .1, h, z], [x + .1, h, z], [x + .07, h + .2, z + .05], [x - .07, h + .2, z + .05]], mat(L.LEAF, i % 3 ? 0x7f9f4a : 0xd9b8c8)); } }); }

/** white cabin of the food row: panels, pitched metal roof, a wide hatch with light. It looks towards +d, u = middle */
export function kiosk(F, u, d, { w = 3.6, deep = 2.6, key, col = C.red, side = 0xe4742c, lod = 0 } = {}) {
  const a = u - w / 2, z = u + w / 2, b = d - deep, h = 2.55, top = 3.25, white = mat(L.SHEET, 0xf4f2ec), wall = mat(L.PANEL, 0xf0eee8);
  if (lod) { F.box(a, z, 0, h, b, d, wall, 'utb'); roof(); F.plain(() => F.wall(a + .5, z - .5, 1.02, 2.0, d + .01, mat(L.KITCHEN, 0xffffff, night(.9, 1)))); return; }
  F.box(a, z, 0, .14, b, d, mat(L.CONCRETE, 0x8a857c), 'ut'); F.box(a, z, .14, 1.0, b, d, wall, 'ut'); F.box(a, a + .5, 1.0, h, b, d, wall, 'ut'); F.box(z - .5, z, 1.0, h, b, d, wall, 'ut'); F.box(a, z, 1.0, h, b, b + .08, wall, 'ut'); F.box(a, z, 2.02, h, d - .08, d, wall, 'ut');
  F.plain(() => { F.wall(a + .5, z - .5, 1.0, 2.05, b + .5, mat(L.KITCHEN, 0xffffff, night(1, 1)), 1, 1, [1, .6]); F.box(a + .5, z - .5, 2.03, 2.06, b + .4, d - .1, mat(L.METAL, 0xfff2d8, night(1, 1)), 'tflrb'); });
  F.box(a + .4, z - .4, .96, 1.03, d - .1, d + .3, mat(L.METAL, C.steel), ''); // the counter
  F.plain(() => { F.wall(a + .04, a + .46, .3, 2.3, d + .012, mat(L.POSTERS, side)); F.wall(z - .46, z - .04, .3, 2.3, d + .012, mat(L.POSTERS, col)); });
  roof(); if (key) F.board(key, u - 1.15, 2.1, 2.3, d + .03, 90);
  F.fine(() => { for (let i = 0; i <= 8; i++) { const t = i / 8, x = a - .15 + t * (w + .3), y = i < 4 ? h + (top - h) * t * 2 : top - (top - h) * (t * 2 - 1); F.box(x - .035, x + .035, y - .1, y - .03, d + .33, d + .4, mat(L.METAL, 0xffe0a0, night(1, 1)), ''); } });
  function roof() { const e = .18, o = .35; // the ridge runs front to back, the gable looks at the street
    F.face([[a - e, h - .05, b - .1], [a - e, h - .05, d + o], [u, top, d + o], [u, top, b - .1]], white); F.face([[u, top, b - .1], [u, top, d + o], [z + e, h - .05, d + o], [z + e, h - .05, b - .1]], white);
    F.face([[a - e, h - .11, b - .1], [u, top - .06, b - .1], [u, top - .06, d + o], [a - e, h - .11, d + o]], mat(L.METAL, 0xd9d6cf)); F.face([[u, top - .06, b - .1], [z + e, h - .11, b - .1], [z + e, h - .11, d + o], [u, top - .06, d + o]], mat(L.METAL, 0xd9d6cf));
    F.face([[a, h - .02, d], [z, h - .02, d], [u, top - .08, d]], wall); F.face([[z, h - .02, b], [a, h - .02, b], [u, top - .08, b]], wall); }
}

/** the block gates: black posts, black frame, white rings */
export function ringGate(F, u0, u1, d, h = 1.7) {
  const k = mat(L.METAL, C.black), w = mat(L.METAL, C.white), n = Math.round((u1 - u0) / .6), s = (u1 - u0) / n;
  for (const v of [.12, h]) F.box(u0, u1, v, v + .07, d - .03, d + .03, k, ''); for (const u of [u0, (u0 + u1) / 2, u1]) F.box(u - .05, u + .05, 0, h + .07, d - .05, d + .05, k, 'u');
  F.plain(() => { for (let i = 0; i < n; i++) for (let j = 0; j < 3; j++) { const m = 10, r = .27, x = u0 + (i + .5) * s, y = .46 + j * .5; for (let q = 0; q < m; q++) { const a = q / m * 6.2832, b = (q + 1) / m * 6.2832; F.bar([x + Math.cos(a) * r, y + Math.sin(a) * r, d], [x + Math.cos(b) * r, y + Math.sin(b) * r, d], .018, w); } } });
}

/** a poster on a steel frame, seen from the front only */
export function poster(F, u0, u1, v0, v1, d, paint) { F.box(u0 - .12, u1 + .12, v0 - .12, v1 + .12, d - .18, d, mat(L.METAL, 0x55524e), ''); F.plain(() => paint(u0, u1, v0, v1, d + .02)); }

/** one modern shop: a lit room behind glass, posts, a sign band. goods = a picture layer */
/** the back wall of a shop in sections of different width: goods, a plain panel with a poster, a second kind of goods, a door to the store */
const PAIR = { [L.SHOES]: L.CLOTHES, [L.CLOTHES]: L.ROLLS, [L.SWEETS]: L.GROCERY, [L.KITCHEN]: L.SWEETS, [L.PHONES]: L.GOLD, [L.BOOKS]: L.GROCERY, [L.GROCERY]: L.KITCHEN, [L.TOOLS]: L.SHEET };
function sections(F, u0, u1, hh, d, goods, light, kind, lod, skin = 0xffffff) {
  const bright = night(light * .48, kind), dim = night(light * .17, kind), low = night(light * .22, kind), W = u1 - u0, n = Math.max(2, Math.round(W / 2.3)), seed = Math.abs(Math.round(u0 * 7.3)), r = i => { const s = Math.sin(i * 91.7 + seed * 12.9) * 43758.5; return s - Math.floor(s); }, ws = Array.from({ length: n }, (_, i) => .75 + r(i) * .7), all = ws.reduce((a, b) => a + b), wall = mat(L.PLASTER, [0xd9cdb8, 0xb9c4c6, 0xcdb7a4][seed % 3], low), wood = mat(L.WOOD, 0x7d5a3c); let u = u0;
  ws.forEach((w, i) => { const z = u + w / all * W, k = (i + seed) % 4, m = (u + z) / 2, half = Math.min(.62, (z - u) / 2 - .22), g = r(i + 7) < .45 ? dim : bright; // some bays stand in the shade between two lamps
    if (k === 1) { F.wall(u, z, 0, hh, d, wall); F.plain(() => { F.wall(m - half, m + half, hh - 1.95, hh - .5, d + .03, mat(L.POSTERS, 0xffffff, low)); if (!lod) F.box(u + .1, z - .1, 0, .9, d, d + .45, wood, 'bu'); }); }
    else if (k === 3 && !lod) { F.wall(u, z, 0, hh, d, mat(PAIR[goods] ?? goods, skin, g)); F.box(u + .05, z - .05, hh - .62, hh - .3, d, d + .16, mat(L.PANEL, [0x8a2f34, 0x2f5d7a, 0x5c6b3a][(seed + i) % 3], low), 'b'); }
    else { F.wall(u, z, k ? .75 : 0, hh, d, mat(k === 3 ? PAIR[goods] ?? goods : goods, k && skin === 0xffffff ? 0xe9e2d6 : skin, g)); if (k) F.wall(u, z, 0, .75, d, wood); }
    if (!lod && i) F.box(u - .05, u + .05, 0, hh, d, d + .28, mat(L.PANEL, 0xe2ddd2), 'bu'); u = z; });
}
export function shop(F, u0, u1, h, { goods = L.CLOTHES, key, band = C.dark, post = C.dark, light = 1, kind = 1, lod = 0, signH = .95, d = 0, skin } = {}) {
  const b = d - 1.6, hh = h - signH - .15;
  if (lod) { sections(F, u0, u1, hh, d, goods, light, kind, lod, skin); F.wall(u0, u1, hh, h, d + .02, mat(L.PANEL, band)); return; }
  sections(F, u0, u1, hh, b, goods, light, kind, 0, skin); { const c = u0 + (u1 - u0) * .6, q = Math.min(1.7, (u1 - u0) * .32); F.box(c, c + q, .06, .98, b + .55, b + 1, mat(L.PANEL, 0xd2cabb), 'bu', 1, .8); F.box(c - .05, c + q + .05, .98, 1.04, b + .5, b + 1.05, mat(L.WOOD, 0x6e4c33), 'bu'); }
  F.box(u0, u1, 0, .06, b, d + .05, mat(L.TILE, 0xd8d2c6), 'ub'); F.box(u0, u1, hh, h, b, d, mat(L.PANEL, band), 'b');
  F.plain(() => { const k = Math.max(1, Math.round((u1 - u0) / 3)), w = (u1 - u0) / k; for (let i = 0; i < k; i++) { const c = u0 + (i + .5) * w; F.box(c - .75, c + .75, hh - .04, hh - .005, b + .5, b + .8, mat(L.METAL, 0xfff4e0, night(1, kind)), 'tflrb'); } });
  for (const u of [u0, u1 - .16]) F.box(u, u + .16, 0, hh, b, d, mat(L.PANEL, post), 'b');
  const n = Math.max(1, Math.round((u1 - u0) / 1.7)); F.fine(() => { for (let i = 1; i < n; i++) { const u = u0 + (u1 - u0) * i / n; F.box(u - .025, u + .025, .06, hh, d - .08, d - .02, mat(L.METAL, C.steel), 'tu'); } F.box(u0, u1, 2.25, 2.3, d - .08, d - .02, mat(L.METAL, C.steel), ''); });
  if (key) { const w = Math.min(u1 - u0 - .3, signH * 4 - .2), s = w / 4; F.board(key, (u0 + u1) / 2 - w / 2, hh + (h - hh - s) / 2, w, d, 110); }
}
/** paving that follows the slope of the street: y0 at the front edge, falling or rising by k per metre of depth and c per metre of u */
export function slab(F, u0, u1, d0, d1, v, k, c, m) { const y = (u, d) => v - d * k + u * c; F.face([[u0, y(u0, d1), d1], [u1, y(u1, d1), d1], [u1, y(u1, d0), d0], [u0, y(u0, d0), d0]], m); }
/** a row of street trees from u0 to u1, d metres behind the wall. kinds are numbers of SPECIES in src/city/layout.js. 7.9 m keeps the crowns apart */
export const row = (u0, u1, d, kinds = [0, 1], size = 1, step = 7.9) => { const n = Math.max(1, Math.floor((u1 - u0) / (step * size)) + 1), a = (u0 + u1) / 2 - (n - 1) * step * size / 2; return Array.from({ length: n }, (_, i) => ({ kind: kinds[i % kinds.length], u: +(a + i * step * size).toFixed(1), d, size })); };

/** the inside of a phone shop: boxed phones with space between them, two big posters, hanging covers, a glass counter. d = the back wall */
export function phones(F, u0, u1, d, lod) {
  const S = [0x4fb3e8, 0xf0a23c, 0x57c48f, 0xe8648c, 0xf4f6f8], BODY = mat(L.METAL, 0x17191d), lit = c => mat(L.METAL, c, night(.5, 4)), one = (u, v, w, h, c) => { F.wall(u, u + w, v, v + h, d + .03, BODY); F.wall(u + w * .07, u + w * .93, v + h * .05, v + h * .95, d + .04, lit(c)); F.wall(u + w * .42, u + w * .58, v + h * .9, v + h * .93, d + .05, BODY); };
  const w = u1 - u0; F.plain(() => {
    for (const [k, c] of [[.2, 0], [.8, 3]]) one(u0 + w * k - .5, .95, 1, 2.05, S[c]); if (lod) return;
    for (const v of [1.15, 1.95, 2.72]) { F.box(u0 + w * .29, u0 + w * .71, v - .05, v, d, d + .3, mat(L.METAL, 0xc9ced2), 'b'); for (let i = 0; i < 6; i++) { const u = u0 + w * (.3 + i * .068), c = S[(i * 3 + Math.round(v * 5)) % 5]; F.box(u, u + .34, v, v + .5, d + .02, d + .2, mat(L.METAL, i & 1 ? 0xffffff : 0xe3e7ea), 'b'); F.wall(u + .09, u + .25, v + .08, v + .42, d + .21, BODY); F.wall(u + .105, u + .235, v + .1, v + .4, d + .22, lit(c)); } }
    for (const a of [.03, .9]) for (let i = 0; i < 3; i++) for (let j = 0; j < 5; j++) { const u = u0 + w * a + i * .27, v = 1.05 + j * .4; F.wall(u, u + .19, v, v + .32, d + .03, mat(L.METAL, S[(i + j * 2) % 5])); F.wall(u + .05, u + .14, v + .05, v + .2, d + .04, BODY); }
    F.box(u0 + w * .1, u0 + w * .9, 0, .82, d + .62, d + 1.12, mat(L.PANEL, 0xdfe4e8), 'ub'); F.box(u0 + w * .1, u0 + w * .9, .82, .98, d + .62, d + 1.12, mat(L.METAL, 0xf2f7fa, night(.3, 4)), 'b');
    for (let i = 0; i < 14; i++) { const u = u0 + w * .12 + i * w * .055; F.face([[u, .99, d + 1.02], [u + .16, .99, d + 1.02], [u + .16, .99, d + .72], [u, .99, d + .72]], i % 3 ? BODY : lit(S[i % 5])); }
  });
}
