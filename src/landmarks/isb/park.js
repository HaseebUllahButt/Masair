// The gate of Ankara Park, the gate of the Islamabad Club and the "Kashmir" letters on the middle strip.
// The places come from the map. No picture shows their fronts, so the shapes are kept plain.
import { L, mat, night } from '../../city/placekit.js';
const WHITE = mat(L.PLASTER, 0xf0ede6), STONE = mat(L.STONE, 0xb9ac98), BRICK = mat(L.BRICK, 0xa05a42), RED = mat(L.PLASTER, 0xb3262e), IRON = mat(L.METAL, 0x2c3a33), CAP = mat(L.CONCRETE, 0xd8d2c4), PATH = mat(L.PAVE, 0xb8a58c), GREEN = mat(L.PANEL, 0x24483a);
/** a low iron railing on a stone foot */
function rail(F, u0, u1, d, lod) { F.box(u0, u1, -.3, .5, d - .16, d + .16, STONE, '', 1, .8); if (lod > 1) return; for (const v of [.7, 1.5]) F.box(u0, u1, v, v + .05, d - .02, d + .02, IRON, ''); const n = Math.round((u1 - u0) / (lod ? 1.5 : .3)); for (let i = 0; i <= n; i++) { const u = u0 + (u1 - u0) * i / n; F.box(u - .015, u + .015, .5, 1.62, d - .015, d + .015, IRON, 'tu'); } }
function ankara(F, lod) {
  F.paving(-2.6, 2.6, -4, 1.4, PATH);
  for (const s of [-1, 1]) { F.box(s * 3.4 - .7, s * 3.4 + .7, -.3, 5, -1.5, -.1, WHITE, '', 1, .8); F.box(s * 3.4 - .82, s * 3.4 + .82, 5, 5.3, -1.62, .02, CAP, ''); F.box(s * 3.4 - .74, s * 3.4 + .74, .5, .8, -1.54, -.06, RED, 'tu'); rail(F, s < 0 ? -11 : 4.1, s < 0 ? -4.1 : 11, -.8, lod); }
  F.arch(-2.7, 2.7, 2.6, 4.9, -1.25, -.35, { a0: -2.5, a1: 2.5, spring: 2.7, top: 3.7, seg: lod ? 4 : 10 }, WHITE); F.box(-2.9, 2.9, 4.9, 6.1, -1.1, -.5, RED, ''); if (lod < 2) F.board('ankara', -2.7, 4.98, 5.4, -.46, 50);
  if (lod < 2) for (const s of [-1, 1]) F.wall(s * 3.4 - .3, s * 3.4 + .3, 2.2, 3.4, -.08, mat(L.OFFICE, 0xffe2b0, night(.9, 1)));
}
function clubGate(F, lod) {
  for (const s of [-1, 1]) {
    const lo = s < 0 ? -9 : 4.6, hi = s < 0 ? -4.6 : 9; F.box(s * 4 - .6, s * 4 + .6, -.3, 3.6, -1.2, 0, BRICK, '', 1, .8); F.box(s * 4 - .72, s * 4 + .72, 3.6, 3.85, -1.32, .12, CAP, ''); F.box(lo, hi, -.3, 2.3, -.9, -.3, BRICK, '', 1, .8); F.box(lo, hi, 2.3, 2.45, -1, -.2, CAP, '');
    if (lod < 2) { F.lathe(s * 4, -.6, [[.12, 3.85], [.26, 4.05], [.26, 4.2], [.05, 4.4]], lod ? 6 : 10, mat(L.OFFICE, 0xffe9c4, night(1, 1)));
      // the leaves of the iron gate stand open, back along the drive
      F.box(s * 3.4 - .03, s * 3.4 + .03, .15, 2.2, -4.3, -1.2, IRON, '') } }
  if (lod < 2) { F.board('club', 5, .75, 3.8, -.26, 40); F.board('clubU', -8.8, .75, 3.8, -.26, 40); }
  // the guard's room behind the right wing
  F.box(5.2, 7.6, 0, 2.7, -4.6, -2.2, WHITE, 'u', 1, .8); F.box(4.9, 7.9, 2.7, 2.95, -4.9, -1.9, CAP, ''); if (lod < 2) F.wall(5.6, 7.2, 1, 2.2, -2.17, mat(L.OFFICE, 0x74858c, night(.8, 1)));
}
/** KASHMIR in thick white letters on a low stone foot. Every letter is a list of strokes in a box of 4 by 6 */
const LETTERS = { K: [[0, 0, 0, 6], [.4, 2.6, 4, 6], [1.2, 3.4, 4, 0]], A: [[0, 0, 2, 6], [4, 0, 2, 6], [.9, 2, 3.1, 2]], S: [[4, 6, 0, 6], [0, 6, 0, 3], [0, 3, 4, 3], [4, 3, 4, 0], [4, 0, 0, 0]], H: [[0, 0, 0, 6], [4, 0, 4, 6], [0, 3, 4, 3]], M: [[0, 0, 0, 6], [0, 6, 2, 2.6], [2, 2.6, 4, 6], [4, 6, 4, 0]], I: [[2, 0, 2, 6]], R: [[0, 0, 0, 6], [0, 6, 3.6, 5.6], [3.6, 5.6, 3.6, 3.2], [3.6, 3.2, 0, 3], [1.4, 3, 4, 0]] };
function kashmir(F, lod) {
  F.box(-3.7, 3.7, -.4, .35, -.8, 0, STONE, '', 1, .8); if (lod > 1) { F.box(-3.4, 3.4, .5, 1.5, -.5, -.3, WHITE, ''); return; }
  [...'KASHMIR'].forEach((c, i) => { const u0 = -3.4 + i * .99, k = .185, w = .15, t = .1; for (const [a, b, x, y] of LETTERS[c]) { const A = [u0 + a * w, .5 + b * k], B = [u0 + x * w, .5 + y * k], l = Math.hypot(B[0] - A[0], B[1] - A[1]), ux = (B[0] - A[0]) / l * t, uy = (B[1] - A[1]) / l * t, P = [[A[0] - ux + uy, A[1] - uy - ux], [B[0] + ux + uy, B[1] + uy - ux], [B[0] + ux - uy, B[1] + uy + ux], [A[0] - ux - uy, A[1] - uy + ux]];
    F.face(P.map(p => [...p, -.26]), WHITE); F.face(P.slice().reverse().map(p => [...p, -.54]), WHITE); P.forEach((p, n) => { const q = P[(n + 1) % 4]; F.face([[...p, -.54], [...q, -.54], [...q, -.26], [...p, -.26]], RED); }); } });
}
const place = (id, at, size, out, fn, more = {}) => ({ id, at, size, signs: {}, near(F) { fn(F.sub(0, 0, -out), 0); }, middle(F) { fn(F.sub(0, 0, -out), 1); }, far(F) { fn(F.sub(0, 0, -out), 2); }, ...more });
const sign = (en, ur, bg, fg) => ({ en, ur, bg, fg, c2: fg, shape: 4 }), glow = (u, d, power = .8) => ({ u, v: 0, d, colour: 0xffe4b8, power, radius: 9 });
export default [
  place('isbAnkaraPark', { x: 4231.6, z: -10568.8, heading: 272 }, [22.4, 5.8, 6.3], 1.5, ankara, { signs: { ankara: sign('Ankara Park', 'انقرہ پارک', '#b3262e', '#ffffff') }, lights: [glow(0, 1)] }),
  place('isbClubGate', { x: 3846.2, z: -11706.5, heading: 66 }, [18.4, 5.2, 4.5], .2, clubGate, { signs: { club: sign('Islamabad Club', '', '#24483a', '#f0e2b8'), clubU: sign('', 'اسلام آباد کلب', '#24483a', '#f0e2b8') }, solid: [{ box: [-9.1, -3.2, -4.6, 0], y0: -.3, y1: 4.5 }, { box: [3.2, 9.1, -5.1, 0], y0: -.3, y1: 4.5 }], lights: [glow(-4, .5), glow(4, .5)] }),
  place('isbKashmir', { x: 3813.5, z: -11935.1, heading: 181 }, [7.6, 1, 2.1], .1, kashmir, { lights: [glow(0, 1.5, .7)] }),
];
