// From Rawal Chowk to the Islamabad Club: the hotels on the left, the police hut, the empty hoardings and the club house.
// Shape, colours and heights are read from street pictures of September 2026, good to about one floor and 10 m along the road.
import { L, mat, night } from '../../city/placekit.js';
const WHITE = mat(L.PLASTER, 0xf0ede6), CREAM = mat(L.PLASTER, 0xe6d9bc), SOFT = mat(L.PLASTER, 0xd9d2c4), RED = mat(L.PLASTER, 0xb4483c), TILE = mat(L.SHEET, 0xa8392f), PINK = mat(L.PLASTER, 0xc7776a), STEEL = mat(L.METAL, 0xc3c7c8), CORAL = mat(L.PLASTER, 0xc87460), TAN = mat(L.PLASTER, 0xb08a66), SLATE = mat(L.SHEET, 0x4c4a4c), WOOD = mat(L.WOOD, 0x8c2f27), CLOTH = mat(L.CLOTH, 0xb9a77f);
const lit = i => mat(L.OFFICE, 0x74858c, night(i % 3 ? .55 : .15, 1));
/** n floors of windows between u0 and u1 */
function floors(F, u0, u1, d, n, h, step, lod) { for (let k = 0; k < n; k++) for (let u = u0 + step / 2, i = k; u < u1; u += step, i++) { F.wall(u - step * .3, u + step * .3, .9 + k * h, 2.5 + k * h, d + .03, lit(i)); if (!lod) F.box(u - step * .34, u + step * .34, .78 + k * h, .9 + k * h, d, d + .16, SOFT, 'b'); } }
/** white and coral, two floors with green arched windows and a round red roof over the door. The map calls this place DreamLand hotel; the board of 2026 reads Legend Palace */
function legend(F, lod) {
  F.box(-17, 17, 0, 7.4, -16, 0, WHITE, 'u', 1, .85); F.box(-17.3, 17.3, 7.4, 7.9, -16.2, .4, CORAL, ''); F.box(-9, 9, 0, 7.4, 0, 1.6, WHITE, 'b', 1, .85); F.box(-9.6, 9.6, 6.9, 8.9, -.2, 2, CORAL, '');
  // the roof goes back in three low steps, with a dark cap
  for (const [w, v, d] of [[11, 8.9, 1], [8, 9.7, -.6], [5, 10.4, -2.4]]) { F.box(-w, w, v - .8, v, -14 + (11 - w), d, CORAL, ''); } F.lathe(0, -7.5, [[4.2, 10.4], [3.4, 11], [1.6, 11.5], [0, 11.7]], lod ? 8 : 16, SLATE);
  if (lod > 1) return; F.board('legend', -6.4, 7.02, 12.8, 2.04, 70);
  const arch = (u, w, v0, v1, d, m) => { const r = w * .5, k = lod ? 4 : 8, P = [[u - r, v0, d], [u + r, v0, d]]; for (let i = 0; i <= k; i++) { const a = i / k * Math.PI; P.push([u + Math.cos(a) * r, v1 - r * .7 + Math.sin(a) * r * .7, d]); } F.face(P, m); };
  for (const [us, d] of [[[-15, -12.6, -10.4, 10.4, 12.6, 15], 0], [[-7, -4.2, -1.4, 1.4, 4.2, 7], 1.6]]) us.forEach((u, i) => { for (const [v0, v1] of d ? [[4.1, 6.5]] : [[.7, 3.1], [4.1, 6.5]]) { arch(u, 2.15, v0 - .12, v1 + .16, d + .03, TAN); arch(u, 1.7, v0, v1, d + .06, mat(L.OFFICE, 0x5f8b78, night(i % 3 ? .6 : .2, 1))); } });
  // the coral awning over the door, on white posts
  const up = [[-8.6, 3.5, 1.6], [8.6, 3.5, 1.6], [8.6, 2.75, 5], [-8.6, 2.75, 5]]; F.face(up, CORAL); F.face(up.slice().reverse(), CORAL, .6); F.box(-8.6, 8.6, 2.45, 2.76, 4.94, 5, CORAL, ''); for (let i = 0; i < 5; i++) F.box(-8.4 + i * 4.15, -8.2 + i * 4.15, 0, 2.6, 4.7, 4.9, WHITE, 'tu');
  F.wall(-7.6, 7.6, .1, 2.9, 1.64, mat(L.OFFICE, 0x5c6f6a, night(.8, 1)));
}
/** a long low white hall with a row of posts, for weddings */
function marquee(F, lod) {
  F.box(-19, 19, 0, 5, -18, -2.4, WHITE, 'u', 1, .85); F.box(-19.4, 19.4, 4.6, 5.7, -18.2, .2, WHITE, ''); const n = lod > 1 ? 4 : 10; for (let i = 0; i <= n; i++) F.box(-19 + i * 38 / n - .3, -19 + i * 38 / n + .3, 0, 4.6, -.6, 0, WHITE, 'tu');
  if (lod < 2) for (let i = 0; i < 10; i++) F.wall(-18.4 + i * 3.8, -15.8 + i * 3.8, .2, 3.9, -2.36, mat(L.OFFICE, 0x6c7d84, night(i % 4 ? .7 : .3, 1)));
}
/** a white block of four floors with a flat roof */
function block(F, lod) {
  F.box(-13, 13, 0, 13.6, -15, 0, WHITE, 'u', 1, .8); F.box(-13.3, 13.3, 13.6, 14.3, -15.2, .3, WHITE, ''); F.box(4, 9, 14.3, 16.6, -9, -4, SOFT, ''); if (lod > 1) { F.wall(-12, 12, 1, 12.6, .03, lit(1)); return; }
  floors(F, -12.4, 12.4, 0, 4, 3.35, 3.1, lod); F.box(-3.4, 3.4, 3, 3.4, 0, 3, SOFT, ''); for (const u of [-3.1, 3.1]) F.box(u - .15, u + .15, 0, 3, 2.6, 2.9, SOFT, 'tu');
}
/** the long cream hotel */
function ramada(F, lod) {
  F.box(-24, 24, 0, 12.6, -17, 0, CREAM, 'u', 1, .8); F.box(-24.3, 24.3, 12.6, 13.2, -17.2, .3, SOFT, ''); F.box(-4.6, 4.6, 0, 14.4, -2, 1.2, CREAM, 'b'); if (lod > 1) { for (const [a, b] of [[-23, -5], [5, 23]]) F.wall(a, b, 1, 11.6, .03, lit(1)); return; }
  for (const [a, b] of [[-23.4, -5], [5, 23.4]]) floors(F, a, b, 0, 4, 3.1, 2.6, lod); F.wall(-3, 3, 3.6, 11.4, 1.24, mat(L.OFFICE, 0x5f7f92, night(.6, 4))); F.board('ramada', -4, 12.2, 8, 1.24, 80); F.box(-5, 5, 3, 3.5, 1.2, 5.6, SOFT, ''); for (const u of [-4.6, 4.6]) F.box(u - .2, u + .2, 0, 3, 5, 5.4, SOFT, 'tu');
}
/** the police post at the kerb: a dark red hut, an awning on poles, cones */
function hut(F, lod) {
  F.box(1, 4, 0, 2.5, -4, -1.6, WOOD, 'u', 1, .8); F.box(.8, 4.2, 2.5, 2.65, -4.2, -1.3, STEEL, ''); F.wall(1.6, 3.2, 1.1, 2, -1.57, mat(L.OFFICE, 0x60706f, night(.8, 1))); for (const [u, d] of [[-4.4, -4], [.4, -4], [-4.4, -1], [.4, -1]]) F.tube(u, d, 0, 2.8, .05, .05, 5, STEEL);
  const up = [[-4.7, 2.75, -.8], [.7, 2.75, -.8], [.7, 3.2, -4.2], [-4.7, 3.2, -4.2]]; F.face(up, CLOTH); F.face(up.slice().reverse(), CLOTH, .7); if (lod > 1) return;
  for (const u of [-3.4, -.6, 2.4]) { F.box(u - .2, u + .2, 0, .05, -.75, -.35, mat(L.METAL, 0x222222), ''); F.tube(u, -.55, .05, .75, .15, .03, 8, mat(L.METAL, 0xd8481f)); F.tube(u, -.55, .34, .5, .115, .085, 8, mat(L.METAL, 0xf2efe6)); }
}
/** two pale empty hoardings on posts in the middle strip */
function hoarding(F, lod) {
  for (const d of [-.5, -13]) { for (const u of [-.95, .95]) F.tube(u, d, 0, 2.7, .07, .07, lod ? 5 : 8, STEEL); F.box(-1.2, 1.2, 2.4, 4.7, d - .08, d + .08, STEEL, ''); if (lod > 1) continue; F.wall(-1.08, 1.08, 2.55, 4.55, d + .09, mat(L.PANEL, 0xdfe5e4, 16)); if (!lod) for (const v of [2.4, 4.6]) F.box(-1.24, 1.24, v, v + .1, d - .11, d + .11, mat(L.METAL, 0x9aa0a2), ''); }
}
/** the club house: two long floors, salmon bands, deep shade below the slabs */
function club(F, lod) {
  F.box(-23, 23, 0, 7.4, -13, -1.6, WHITE, 'u', 1, .8); for (const v of [3.3, 7.1]) F.box(-24, 24, v, v + 1, -13.4, 0, PINK, ''); if (lod > 1) return;
  for (const v of [.6, 4.6]) for (let i = 0; i < 12; i++) F.wall(-22 + i * 3.7, -19 + i * 3.7, v, v + 2.3, -1.56, lit(i)); for (let i = 0; i <= 8; i++) F.box(-23.6 + i * 5.85, -23.2 + i * 5.85, 0, 7.1, -.6, -.2, WHITE, 'tu');
}
/** out = how far the drawing comes before its own front line */
const place = (id, at, size, out, fn, more = {}) => ({ id, at, size, signs: {}, near(F) { fn(F.sub(0, 0, -out), 0); }, middle(F) { fn(F.sub(0, 0, -out), 1); }, far(F) { fn(F.sub(0, 0, -out), 2); }, ...more });
const sign = (en, ur, bg, fg) => ({ en, ur, bg, fg, c2: fg, shape: 4 }), glow = (u, d, power = .9) => ({ u, v: 0, d, colour: 0xffe4b8, power, radius: 10 });
export default [
  place('isbLegend', { x: 4127.1, z: -10022.3, heading: 91 }, [34.8, 22.6, 12], 6.1, legend, { signs: { legend: sign('Legend Palace', 'لیجنڈ پیلس', '#c4533f', '#f3d9a4') }, lights: [glow(-9, 1), glow(9, 1)] }),
  place('isbMarquee', { x: 4132.0, z: -10070.8, heading: 92 }, [39, 18.6, 5.8], .3, marquee, { lights: [glow(-10, 1), glow(10, 1)] }),
  place('isbWhiteHotel', { x: 4116.4, z: -10190.9, heading: 94 }, [26.8, 18.5, 16.8], 3.1, block, { lights: [glow(0, 1)] }),
  place('isbRamada', { x: 4123.8, z: -10302.0, heading: 91 }, [48.8, 23, 14.8], 5.7, ramada, { signs: { ramada: sign('Ramada', 'رمادا', '#b3202c', '#ffffff') }, lights: [glow(-6, 0), glow(6, 0)] }),
  place('isbPoliceHut', { x: 4183.7, z: -10353.8, heading: 92 }, [10, 4.5, 3.4], 0, hut, { people: [{ kind: 'man', pose: 'stand', u: -2, d: -2, look: 0 }, { kind: 'elder', pose: 'talk', u: -1.2, d: -2.6, look: 200 }], lights: [glow(1, 0, .7)] }),
  place('isbHoardings', { x: 4195.4, z: -10214.7, heading: 185 }, [2.6, 13.4, 5.1], 0, hoarding, { solid: [{ box: [-1.25, 1.25, -.8, -.2], y0: 0, y1: 5 }, { box: [-1.25, 1.25, -13.2, -12.8], y0: 0, y1: 5 }] }),
  place('isbClub', { x: 3809.3, z: -11652.1, heading: 63 }, [48.2, 13.8, 8.3], .1, club, { lights: [glow(-12, 2), glow(12, 2)] }),
];
