// Qasr-e-Namkeen, north 3197, left: a front of rough grey stone with gold letters, a brown cloth awning and two shutters; the bakery with the red board beside it.
// Sizes are measured in one street picture of August 2026, the place follows two maps. The bakery's name and the back are a guess.
import { L, mat, night, sideOf, sideWall } from './parts.js';
const STONE = mat(L.STONE, 0x7f837e), LEDGE = mat(L.CONCRETE, 0xa9a59a), DARK = mat(L.OFFICE, 0x30302e, night(.3, 1)), CLOTH = mat(L.CLOTH, 0x9c8468), HOOD = mat(L.METAL, 0x2a2826), RUST = mat(L.SHUTTER, 0x7a4a36), PALE = mat(L.SHUTTER, 0xa8897a), CREAM = mat(L.PLASTER, 0xc4b79e), RED = mat(L.METAL, 0xb52430, 80), WHITE = mat(L.METAL, 0xc9cdcb), GOLDS = mat(L.METAL, 0xd2b23c, 40), PIPE = mat(L.METAL, 0xb8b4aa);
const A = -.9, E = 6.5, W = -6.5, D = -1.1;
function build(F, lod) {
  F.box(A, E, 3.2, 7.9, -10, D, STONE, 'b', 1, .92); F.box(A, E, 0, 3.2, -10, D - .5, CREAM, 'u', 1, .85); F.box(A - .05, E + .05, 7.9, 8.35, -10, D + .25, LEDGE, ''); F.box(W, A, 2.9, 7.2, -10, D - .1, CREAM, 'b', 1, .92); F.box(W, A, 0, 2.9, -10, D - 3, CREAM, 'u', 1, .85); F.box(W, A, 7.2, 7.4, -10, D + .1, LEDGE, '');
  F.box(W + .1, A - .1, 3.3, 5, D - .1, D + .25, RED, 'b'); if (lod > 1) { F.wall(A + .3, E - .3, .1, 3, D - .45, RUST); F.wall(W + .1, A - .1, .1, 2.9, D - 2, mat(L.FARSHOP, 0xffffff, 60)); F.box(A + 1.2, E - 1, 4.4, 5.2, D, D + .05, GOLDS, 'b'); return; }
  F.board('name', A + 1.1, 4.05, 5.2, D - .06, 60); for (const [a, b] of [[A + .9, A + 2.9], [E - 2.4, E - .7]]) { F.box(a, b, 5.8, 7.2, D, D + .04, DARK, 'b'); F.box(a - .1, b + .1, 7.2, 7.32, D, D + .4, HOOD, 'b'); } F.box(A + 3.4, A + 4.8, 5.9, 6.5, D, D + .12, mat(L.PANEL, 0x8c8f8c, 25), 'b');
  const awn = (a, b, m, v) => { F.face([[a, 2.7, -.15], [b, 2.7, -.15], [b, v, D], [a, v, D]], m); F.face([[b, 2.68, -.15], [a, 2.68, -.15], [a, v - .02, D], [b, v - .02, D]], m, .6); F.box(a, b, 2.45, 2.7, -.17, -.15, m, 'tb'); }; awn(A + .2, E - .2, CLOTH, 3.7); if (!lod) for (let i = 0; i < 4; i++) F.box(A + .5 + i * .55, A + 1.05 + i * .55, 2.3, 2.55, -.18, -.14, mat(L.CLOTH, i % 2 ? 0xc4553a : 0x5a8a50), 'tb');
  F.box(A, E, 0, .18, D - .5, -.3, LEDGE, 'b'); F.wall(A + .4, A + 3.7, .18, 3, D - .45, RUST, .85); F.wall(A + 4, E - 1, .18, 3, D - .45, PALE, .85); F.box(E - .9, E - .15, .18, 2.7, D - .5, D - .4, mat(L.METAL, 0x9a8436), 'b'); for (const u of [A + .2, A + 3.85, E - .95]) F.box(u - .13, u + .13, 0, 3.2, D - .5, D - .05, LEDGE, 'btu');
  F.board('bakery', W + .2, 3.5, 5.2, D + .16, 90); F.wall(W + .1, A - .1, .15, 2.9, D - 2.98, mat(L.SWEETS, 0xc8bfae, night(.1, 1)), .85); for (const u of [W + .1, A - .1]) { F.box(u - .12, u + .12, 0, 2.9, D - 3, D - .1, CREAM, 'btu'); } F.box(W + 1.2, A - 1.6, .15, 1.15, D - 1.1, D - .4, mat(L.SWEETS, 0xd8d0c0, night(.1, 1)), 'b'); F.box(W, A, 0, .15, D - 3, -.3, LEDGE, 'b'); awn(W + .1, A - .2, WHITE, 3.25); F.box(A - 1.3, A - .4, .15, 1.75, D - .3, D + .3, mat(L.METAL, 0xa82a2c, 40), 'u'); F.box(W + .3, A - .3, 5.5, 6.8, D - .1, D - .05, mat(L.GRILLE, 0xffffff), 'b'); F.box(A - .35, A - .2, 0, 7.9, D - .1, D + .08, PIPE, 'tu'); if (!lod) F.box((W + A) / 2 - .6, (W + A) / 2 + .6, 2.78, 2.84, D - 1.6, D - 1.48, mat(L.METAL, 0xffffff, night(1, 4)), 't');
  const [N, n] = sideOf(F, [E, D], [E, -10]); sideWall(N, n, 7.9, 2, 0x9f9a8e, lod, { seed: 1 }); const [S, s] = sideOf(F, [W, -10], [W, D - .1]); sideWall(S, s, 7.2, 2, 0xb8ac94, lod, { seed: 5 });
}
export default {
  id: 'qasrNamkeen', at: { x: 13.9, z: -1768.4, heading: 98.5 }, size: [14.2, 10.2, 8.5],
  signs: { name: { en: 'Qasr-e-Namkeen', ur: '', bg: '#7f837e', fg: '#e8bf3a', c2: '#e8bf3a', shape: 4 }, bakery: { en: 'BAKERS & PIZZA', ur: '', bg: '#b52430', fg: '#ffffff', c2: '#ffffff', shape: 4 } },
  near(F) { build(F, 0); }, middle(F) { build(F, 1); }, far(F) { build(F, 2); },
  things: [{ t: 'bike', u: 1, d: 1.1, turn: 70 }, { t: 'bike', u: 4, d: 1.1, turn: 60 }], people: [{ kind: 'man', pose: 'stand', u: -3.2, d: .5, look: 180 }],
  lights: [{ u: -3.7, v: 0, d: -.4, colour: 0xfff0d8, power: .75, radius: 8 }],
};
