// Fortune Plaza with Savour Foods, 2 Jinnah Avenue, Block H: the last block of the row before the car park. OSM building 564698830, restaurant 1732632465.
// Proof of the front: the pins of Savour Foods, Fortune Plaza and D1 Capital stand on this block, and the map draws the same round glass corner that the photos show left of the restaurant.
// Seen on visitors' photos (Google Maps; board photo of December 2026): brown marble columns with rings, a ceiling of deep squares, dark board with violet letters, palms before the steps;
// right of it La Fabrica with a blue board and lit windows; above both a stone front that stands out with cut corners; on the side to the car park a second board and a yellow awning.
// Estimated: six floors (as on our map), the floors above the first, the back. Left out: the emblems, the drink advert, the second brand of La Fabrica.
import { L, mat, night } from '../../city/placekit.js';
import { landmark } from './stone.js';
import { tinted, cool, warm, lobby } from './windows.js';
import { hand, letters } from './letters.js';

const SAND = mat(L.PLASTER, 0xd2ae88), SAND2 = mat(L.PLASTER, 0xc7a47f), MARBLE = mat(L.STONE, 0x7a5344), RING = mat(L.STONE, 0xc6ab8f), COFFER = mat(L.PLASTER, 0xc9bfae), HOLE = mat(L.PLASTER, 0x8d8475), STEP = mat(L.STONE, 0xb9afa1);
const BOARD = mat(L.METAL, 0x39332f), VIOLET = mat(L.METAL, 0x6a63c4, night(.8)), PALE = mat(L.METAL, 0xe6e2f0, night(.5)), BLUE = mat(L.METAL, 0x1f6cae, night(.35)), WHITE = mat(L.METAL, 0xf4f1e6, night(.8)), GOLD = mat(L.METAL, 0xf0c531, night(.8));
const FRAME = mat(L.METAL, 0xd2d6d4), DARK = mat(L.METAL, 0x2c3032), YELLOW = mat(L.CLOTH, 0xe8b81c), BRICK = mat(L.BRICK, 0x8e3f33), RAIL = mat(L.METAL, 0xb9bdbd), LAMP = mat(L.METAL, 0xfff0d0, night(.95));
const SEA = [0x2f7f86, 0x3b8d92, 0x276e78, 0x4a99a0], AIR = [0x6fb0c8, 0x86c0d4, 0x5b9fb9];
const FRONT = -2.8, U0 = -10.05, BAY = 27.7 / 8, SHOP = -5.4, FLOOR = .9, UP = 7.4, NEXT = 3.3, TOP = UP + 1.5 + 4 * NEXT, BACK = -20.9;
const PALM = mat(L.LEAF, 0x7fa04a), PALM2 = mat(L.LEAF, 0x5f8238), BARK = mat(L.BARK, 0x8a7358);
const pane = (list, n) => n % 7 === 0 ? warm : n % 11 === 0 ? cool : tinted(list[n % list.length]);

/** round glass corner with a pale ring at each floor */
function round(F, u, d, r, lod, seed) {
  const n = lod === 2 ? 5 : 12, at = (i, y) => [u + Math.cos(i * 6.2832 / n) * r, y, d + Math.sin(i * 6.2832 / n) * r];
  for (let i = 0; i < n; i++) for (let y = .4, j = 0; y < TOP - .1; y += [3.5, 7, TOP][lod], j++) { const e = Math.min(TOP, y + [3.5, 7, TOP][lod]); F.face([at(i + 1, y), at(i, y), at(i, e), at(i + 1, e)], mat(L.METAL, [0x54707c, 0x5f7f8c, 0x4a6470][(i * 3 + j + seed) % 3], (i + j * 5 + seed) % 13 === 0 ? night(.4) : 0), .9); }
  if (lod < 2) for (let y = .4; y < TOP; y += 3.5) F.tube(u, d, y, y + .16, r + .07, r + .07, n, FRAME); F.tube(u, d, TOP, TOP + .5, r + .1, r + .1, n, SAND);
}
/** what stands under the ceiling of one shop: four openings */
function shop(F, u, food, lod) {
  for (let i = 0; i < 4; i++) {
    const a = u + i * BAY + .35, b = a + BAY - .7, door = i === (food ? 0 : 2);
    F.wall(a, b, FLOOR, 3.75, SHOP + .02, food ? (i === 3 ? SAND2 : door ? lobby : warm) : mat(L.CLOTHES, 0xffffff, night(.9)), .8, 1); if (food && i && i < 3) F.wall(a + .1, b - .1, 2.6, 3.6, SHOP + .05, mat(L.KITCHEN, 0xffffff, night(.7)));
    F.wall(a, b, 5.2, UP - .1, SHOP + .02, pane(SEA, i * 3 + (food ? 1 : 5)), .7, .45); if (lod) continue;
    F.fine(P => { for (const x of [a, (a + b) / 2, b]) P.box(x - .05, x + .05, 5.2, UP - .1, SHOP, SHOP + .1, FRAME, 'btu'); P.box(a, b, 6.1, 6.2, SHOP, SHOP + .1, FRAME, 'blr'); for (const x of door ? [a, (a + b) / 2 - .04, b] : [a, b]) P.box(x - .05, x + .05, FLOOR, 3.75, SHOP, SHOP + .12, door ? DARK : FRAME, 'btu'); P.box(a + .3, b - .3, 3.72, 3.78, SHOP + .7, SHOP + 1.3, LAMP, 't'); });
  }
}
/** a low fan palm as in the bed before the restaurant */
function palm(F, u, d, h, seed) {
  F.tube(u, d, 0, h, .13, .1, 5, BARK);
  for (let i = 0; i < 13; i++) {
    const a = i * 2.4 + seed, up = .75 - (i % 5) * .32, r = 1.25 + (i * 7 % 4) * .12, c = Math.cos(a), s = Math.sin(a), at = (l, side, lift) => [u + c * l - s * side, h + lift, d + s * l + c * side];
    const m = i % 3 ? PALM : PALM2, P = [at(.35, 0, up * .3), at(r * .8, -.5, up * .8 - .1), at(r + .15, 0, up * .75), at(r * .8, .5, up * .8 - .1)];
    F.bar([u, h, d], P[0], .02, PALM2); F.face(P, m, .95); F.face(P.slice().reverse(), m, .7);
  }
}
function draw(F, lod) {
  const R = U0 + 8 * BAY, L0 = -17.65;
  // the body, the recess of the two shop floors, and the narrow part with the round corners
  F.box(U0, R, 0, TOP, BACK, SHOP, SAND, lod === 2 ? 'u' : 'u'); F.box(L0, U0, 0, TOP, BACK, FRONT - .9, SAND2, 'ru'); F.box(U0, R, TOP, TOP + .55, BACK, SHOP + 1, SAND2, 'u');
  F.box(U0, R, 0, FLOOR, SHOP, FRONT, STEP, 'bu'); round(F, -12.05, FRONT - .1, 1.7, lod, 1); round(F, -15.4, FRONT - .55, 2.15, lod, 5);
  for (const u of [U0, R]) F.box(u - .12, u + .12, 0, UP, SHOP, FRONT - .1, SAND, 'bu');
  if (lod < 2) { shop(F, U0, true, lod); shop(F, U0 + 4 * BAY, false, lod); for (let s = 0; s < 3; s++) for (const u of [U0 + .4, U0 + 6 * BAY]) F.box(u, u + 2.8, 0, FLOOR - .3 * (s + 1) + .001 * s, FRONT, FRONT + .32 * (s + 1), STEP, 'bu'); }
  else for (const [u, m] of [[U0, warm], [U0 + 4 * BAY, lobby]]) F.wall(u, u + 4 * BAY, FLOOR, 3.75, SHOP + .02, m);
  // columns with their rings
  if (lod < 2) for (let i = 0; i <= 8; i++) { const u = U0 + i * BAY + (i ? i === 8 ? -.4 : 0 : .4), d = FRONT - .42; F.tube(u, d, FLOOR, UP, .33, .33, lod ? 6 : 10, MARBLE, false); for (const y of [6.1, 6.4]) F.tube(u, d, y, y + .13, .42, .42, lod ? 6 : 10, RING); F.tube(u, d, 6.75, UP, .34, .55, lod ? 6 : 10, MARBLE, false); }
  // two boards
  const h = 1.02, name = 'Savour Foods', mid = U0 + 4 * BAY;
  F.box(U0 - .35, mid - .08, 3.75, 5.1, FRONT - .15, FRONT + .12, BOARD, 'b'); F.box(mid + .02, R, 3.75, 5.1, FRONT - .15, FRONT + .12, BLUE, 'b');
  if (lod < 2) hand(F, name, U0 + .9, 3.95, FRONT + .12, h, VIOLET, lod < 2 ? PALE : null, lod ? .03 : .14);
  if (lod < 2) letters(F, 'LA FABRICA', mid + 1.1, 4.12, FRONT + .13, .85, WHITE, { thick: lod ? 0 : .1, step: 1.02, wide: .55 });
  // the stone front above: it stands out over the columns with cut corners, deep squares below
  for (const [i, a] of [[0, U0], [1, mid]]) {
    const b = a + 4 * BAY, c = 2.3, out = FRONT + 1.5, P = [[a, FRONT - .8], [a + .1, FRONT], [a + c, out], [b - c, out], [b - .1, FRONT], [b, FRONT - .8]], low = [[a, SHOP], [a, FRONT], [a + c, out], [b - c, out], [b, FRONT], [b, SHOP]];
    F.face(low.map(([u, d]) => [u, UP, d]).reverse(), COFFER, .75); F.face(low.map(([u, d]) => [u, TOP, d]), SAND2);
    if (!lod) F.fine(Q => { for (let x = a + .8; x < b - .7; x += .86) for (let z = SHOP + .4; z < out - .3; z += .86) if (z < FRONT - .3 || x > a + c && x < b - c - .5) Q.face([[x, UP - .012, z], [x + .6, UP - .012, z], [x + .6, UP - .012, z + .6], [x, UP - .012, z + .6]], HOLE, .55); });
    for (let k = 0; k < 5; k++) {
      const [u0, d0] = P[k], [u1, d1] = P[k + 1], w = Math.hypot(u1 - u0, d1 - d0), S = F.sub((u0 + u1) / 2, 0, (d0 + d1) / 2, Math.atan2(d1 - d0, u1 - u0)); if (w < .3) continue;
      S.wall(-w / 2, w / 2, UP, UP + 1.5, 0, SAND, .9, 1);
      if (lod === 2) { if (k === 2) for (let f = 0; f < 4; f++) S.wall(-w / 2, w / 2, UP + 1.5 + f * NEXT, UP + 3.6 + f * NEXT, 0, tinted(AIR[f % 3])); S.wall(-w / 2, w / 2, UP + 1.5, TOP, -.02, SAND); continue; }
      for (let f = 0; f < 4; f++) { const y = UP + 1.5 + f * NEXT, n = Math.max(1, Math.round(w / 1.6)); for (let q = 0; q < n; q++) S.wall(-w / 2 + q * w / n, -w / 2 + (q + 1) * w / n, y, y + 2.1, -.06, pane(AIR, f * 5 + q * 3 + k * 7 + i * 4), .8, 1); S.wall(-w / 2, w / 2, y + 2.1, y + NEXT, 0, SAND, 1, .95); if (!lod) S.fine(Q => { for (let q = 0; q <= n; q++) Q.box(-w / 2 + q * w / n - .04, -w / 2 + q * w / n + .04, y, y + 2.1, -.06, .02, FRAME, 'btu'); }); }
    }
    if (i) continue; // the office board over the restaurant; only its first words can be read on the photo
    F.box(a + c + .1, b - c - .1, UP + .12, UP + 1.42, out, out + .12, BOARD, 'b'); if (lod === 2) continue; letters(F, 'D1', a + c + 1.2, UP + .4, out + .12, .8, GOLD, { thick: lod ? 0 : .08, wide: .55 }); letters(F, 'CAPITAL', a + c + 2.8, UP + .4, out + .12, .8, WHITE, { thick: lod ? 0 : .08, wide: .5 });
  }
  // the side to the car park: green glass of two floors, the second board, a yellow awning over a brick arch
  const S = F.sub(L0, 0, (BACK + FRONT) / 2 - .5, Math.PI / 2), w = 8;
  for (let i = 0; i < 4; i++) for (const [y, e] of [[.8, 3.1], [3.5, 5.6], [7.2, 8.9], [10.6, 12.6], [13.9, 15.9], [17.2, 19.2]]) { if (y < 1 && i === 3) continue; S.wall(-w + .4 + i * 3.7, -w + 3.8 + i * 3.7, y, e, .03, pane(y < 9 ? SEA : AIR, i * 3 + (y | 0) + 2)); }
  S.box(-w + .2, 6.6, 5.75, 7, 0, .2, BOARD, 'b');
  if (lod < 2) { hand(S, name, -w + 1.2, 5.94, .2, .92, VIOLET, PALE, lod ? .03 : .14); S.box(3.4, 6.6, 0, 3, 0, .12, BRICK, 'b'); S.wall(4.1, 5.9, .1, 2.1, .14, DARK); S.face([[2.6, 3.3, 2], [7, 3.3, 2], [7, 4.5, .05], [2.6, 4.5, .05]], YELLOW); S.face([[7, 3.26, 2], [2.6, 3.26, 2], [2.6, 4.46, .05], [7, 4.46, .05]], YELLOW, .6); for (const x of [2.7, 6.9]) S.bar([x, 3.3, 1.95], [x, 2.6, .05], .04, DARK); }
  if (lod < 2) for (const [u, d, h] of [[-5.6, -1.65, 1.15], [-4.1, -1.8, 1.5], [-2.7, -1.6, 1], [5.6, -1.7, .9], [12.6, -1.75, .8]]) palm(F, u, d, h, u);
  // the back and the other end
  const B = F.sub(0, 0, BACK, Math.PI); for (let f = 0; f < 6; f++) for (let i = 0; i < (lod === 2 ? 1 : 9); i++) { const y = 1.2 + f * 3.4, a = lod === 2 ? -16 : -16.6 + i * 3.8, b = lod === 2 ? 16 : a + 1.9; B.wall(a, b, y, y + 1.6, .03, pane(SEA, f * 4 + i * 3 + 1)); }
  if (!lod) F.fine(() => { // rail at the steps, coolers on the plinth
    for (const u of [U0 + 3.3, U0 + 6 * BAY - .1]) { F.bar([u, 1.85, FRONT - .1], [u, .95, FRONT + 1], .03, RAIL); F.bar([u, .9, FRONT - .1], [u, 1.85, FRONT - .1], .03, RAIL); F.bar([u, 0, FRONT + 1], [u, .95, FRONT + 1], .03, RAIL); }
    for (const u of [mid - 1.6, mid + 1, mid + 3.4, R - 1.4]) { F.box(u - .42, u + .42, 0, .72, FRONT + .1, FRONT + .42, WHITE, 'bu'); F.tube(u, FRONT + .43, .05, .06, .01, .01, 4, DARK); }
  });
}

export default landmark('fortunePlaza', -152.4, -12525.5, 328.1, [39.4, 21.2, 23.2], draw, {
  clears: [35.6, 21.2],
  lights: [{ u: -4, v: 0, d: -.6, colour: 0xffe0b0, power: 1.1, radius: 9 }, { u: 11, v: 0, d: -.6, colour: 0xf4f0ff, power: 1.1, radius: 9 }],
});
