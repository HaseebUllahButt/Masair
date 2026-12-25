// Benazir Bhutto Hospital, north 4546, right: dark wall and gate, a row of round trees, the long grey block with the green name band.
// Shape from a street picture of August 2026. The depth of the block behind the gate is worked out from that one picture.
import { L, mat, night, windows } from './parts.js';
const DARK = mat(L.PLASTER, 0x63686c), WALL = mat(L.STAIN, 0x7b7f80), CAP = mat(L.CONCRETE, 0x9a9c9a), GREEN = mat(L.METAL, 0x1f6b43, 45), IRON = mat(L.METAL, 0x2a2e30), RED = mat(L.METAL, 0xc8202a, 60), PALE = mat(L.METAL, 0xf2f2ee, 55), G0 = 7.4, G1 = 14.6;
function cross(F, u, v, d) { F.box(u - .5, u + .5, v - .6, v + .6, d - .06, d, PALE, ''); F.box(u - .12, u + .12, v - .32, v + .38, d, d + .02, RED, 'b'); F.box(u - .33, u + .33, v - .09, v + .13, d, d + .025, RED, 'b'); }
function build(F, lod) {
  const wall = (a, b) => { F.box(a, b, 0, 2.3, -.45, -.1, WALL, 'u', 1, .75); if (lod < 2) F.box(a, b, 2.3, 2.45, -.52, -.03, CAP, 'u'); if (!lod) for (let u = a; u < b - .4; u += 4) F.box(u, u + .45, 0, 2.6, -.55, 0, DARK, 'u', 1, .75); }; wall(-31, G0 - .9); wall(G1 + .9, 32);
  for (const u of [G0 - .5, G1 + .5]) { F.box(u - .5, u + .5, 0, 3.3, -1.1, -.05, DARK, 'u', 1, .75); if (lod < 2) F.box(u - .6, u + .6, 3.3, 3.48, -1.2, 0, CAP, 'u'); }
  // the grey block: two floors, a deep roof edge, the green band with the name
  const a = 8, b = 33, d1 = -23, d0 = -37; F.box(a, b, 0, 8.2, d0, d1, DARK, 'u', 1, .8); F.box(a - .6, b + .4, 8.2, 8.9, d0, d1 + 1.1, mat(L.PLASTER, 0x54595d), ''); F.box(a - .4, b - 4, 8.9, 10.3, d1 + .6, d1 + .75, GREEN, 'u'); if (lod > 1) { F.wall(a + 1, b - 1, 1, 6.8, d1 + .03, mat(L.OFFICE, 0x62727a)); return; }
  F.board('name', a + .6, 8.95, 5.2, d1 + .75, 90); F.board('ur', a + 7.4, 8.95, 5.2, d1 + .75, 90); F.board('city', a + 14.2, 8.95, 5.2, d1 + .75, 90);
  windows(F, a + 7, b - .6, 5.0, 6.9, d1 + .02, lod ? 4 : 9, mat(L.WINDOW, 0xffffff), { sill: CAP }); windows(F, a + 9, b - .6, 1.3, 3.2, d1 + .02, lod ? 4 : 8, mat(L.WINDOW, 0xffffff), { sill: CAP }); F.box(a + .6, a + 7.6, 0, 3.2, d1, d1 + .1, mat(L.OFFICE, 0x87a0a6, night(.8, 4)), 'b'); F.box(a - .2, a + 8.4, 3.3, 3.75, d1, d1 + 3, CAP, 'b'); for (const u of [a + .2, a + 8]) F.box(u - .18, u + .18, 0, 3.3, d1 + 2.5, d1 + 2.86, CAP, 'tu'); F.board('er', a + 1.6, 3.8, 5, d1 + 2.9, 90);
  for (const u of [-8, 4.5, 17.4]) cross(F, u, 3.3, -.3), F.box(u - .06, u + .06, 2.4, 2.8, -.36, -.3, IRON, 'tu'); if (lod) return; F.board('in', -22, .75, 4, -.08, 0); F.board('in', 22, .75, 4, -.08, 0);
  F.fine(() => { for (const [u, t, n] of [[G0, -2.2, 12], [G1, -.94, 12]]) { const H = F.sub(u, 0, -.6, t); for (let i = 0; i <= n; i++) H.box(i * .22, i * .22 + .035, 0, 2.3, -.02, .02, IRON, 'tu'); for (const v of [.2, 2.2]) H.box(0, n * .22 + .02, v, v + .06, -.03, .03, IRON, ''); } });
}
export default {
  id: 'benazirHospital', at: { x: 485.4, z: -3016.6, heading: 296.8 }, size: [67, 37.4, 10.6],
  signs: { name: { en: 'Benazir Bhutto Hospital', ur: '', bg: '#1f6b43', fg: '#ffffff', c2: '#ffffff', shape: 4 }, ur: { en: '', ur: 'بے نظیر بھٹو ہسپتال', bg: '#1f6b43', fg: '#ffffff', c2: '#ffffff', shape: 4 }, city: { en: 'Rawalpindi', ur: 'راولپنڈی', bg: '#1f6b43', fg: '#ffffff', c2: '#ffffff', shape: 4 }, er: { en: 'Emergency', ur: 'ایمرجنسی', bg: '#b3202a', fg: '#ffffff', c2: '#ffffff', shape: 4 }, in: { en: 'No Horn', ur: 'خاموش رہیں', bg: '#e8e6de', fg: '#1f5f86', c2: '#b3202a', shape: 4 } },
  near(F) { build(F, 0); }, middle(F) { build(F, 1); }, far(F) { build(F, 2); },
  solid: [{ box: [-31.2, 7.5, -.7, -.01], y0: 0, y1: 4 }, { box: [14.5, 32.2, -.7, -.01], y0: 0, y1: 4 }, { box: [5.6, 7.5, -2.8, -.01], y0: 0, y1: 3.6 }, { box: [14.5, 16.4, -2.8, -.01], y0: 0, y1: 3.6 }, { box: [7.3, 33.5, -37.1, -19.9], y0: 0, y1: 10.4 }],
  room: [[-30, 6, -9, -.7], [-81, -11, -40, -18.4]],
  // a dense green row in the picture; the kinds and the back row behind the campus lane are a guess
  trees: [...[-28.8, -20.3, -11.8].map(u => ({ kind: 'shisham', u, d: -5.6, size: 1 })), { kind: 'mulberry', u: -4.1, d: -5.6, size: .85 }, ...[-23, -34, -44.5, -55, -65.5, -76].map((u, i) => ({ kind: ['neem', 'shisham', 'mulberry'][i % 3], u, d: i > 2 ? -21.5 : -24, size: 1 }))],
  lights: [{ u: 11, v: 0, d: -1, colour: 0xf0f6ff, power: 1, radius: 8 }, { u: 13, v: 0, d: -19, colour: 0xf0f6ff, power: 1, radius: 9 }], things: [{ t: 'rickshaw', u: -11, d: 1.6, turn: 90 }],
  replaces: ['hospital'],
};
