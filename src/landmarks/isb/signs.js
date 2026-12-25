// Signs and signals of the road from Faizabad to Rawal Chowk, from street pictures of April 2026. In Islamabad they are blue with white letters.
// Places are read from the pictures, good to about 10 m. Where a name could not be read, the comment says so.
import { L, mat, night } from '../../city/placekit.js';
const POST = mat(L.METAL, 0xb9bdbf), BACK = mat(L.METAL, 0x8c9194), BLUE = '#1b4f9c', DARK = mat(L.METAL, 0x24282b);
const name = (en, ur, bg = BLUE, fg = '#ffffff', shape = 4) => ({ en, ur, bg, fg, c2: '#ffffff', shape });
/** two or three boards one above the other on two posts */
export function stack(id, at, rows, { w = 3, foot = 2.1 } = {}) {
  const h = w / 4, top = foot + rows.length * (h + .14), build = (F, lod) => {
    for (const u of [-w * .3, w * .3]) lod > 1 ? F.box(u - .05, u + .05, 0, top, -.1, 0, POST, 'tu') : F.tube(u, -.06, 0, top + .1, .055, .055, 6, POST);
    rows.forEach((r, i) => { const v = top - (i + 1) * (h + .14) + .07; F.board('r' + i, -w / 2, v, w, .02, 22); F.box(-w / 2, w / 2, v, v + h, -.02, .01, BACK, 'f'); });
  };
  return { id, at, size: [w + .3, .6, top + .3], signs: Object.fromEntries(rows.map((r, i) => ['r' + i, name(...r)])), near(F) { build(F.sub(0, 0, -.3), 0); }, middle(F) { build(F.sub(0, 0, -.3), 1); }, far(F) { build(F.sub(0, 0, -.3), 2); } };
}
const text = (F, u, v, w, d, key) => F.board(key, u, v, w, d, 24);
/** the great boards over both lanes before Rawal Chowk: a post in the middle strip with an arm to each side */
const gantry = {
  id: 'isbGantry', at: { x: 3977.2, z: -9564.0, heading: 219 }, size: [15.4, 1.2, 8.6],
  signs: { a: name('Rawal Chowk', 'راول چوک'), b: name('Rawal Lake  Murree', 'راول جھیل  مری'), c: name('Faizabad', 'فیض آباد'), d: name('Rawalpindi', 'راولپنڈی') },
  near(F) { over(F, 0); }, middle(F) { over(F, 1); }, far(F) { over(F, 2); },
  solid: [{ box: [-.4, .4, -1, -.2], y0: 0, y1: 8 }, { box: [-7.6, 7.6, -1.1, -.1], y0: 5.3, y1: 8.5 }],
};
function over(F, lod) {
  F.tube(0, -.6, 0, 7.9, .24, .19, lod ? 6 : 12, POST); if (!lod) F.box(-.42, .42, 0, .35, -1, -.2, mat(L.CONCRETE, 0xb5b0a5), 'u');
  for (const v of [6, 7.4]) F.box(-7.4, 7.4, v, v + .13, -.68, -.55, POST, ''); if (lod < 2) for (let i = 0; i < 9; i++) F.box(-7.2 + i * 1.8 - .03, -7.2 + i * 1.8 + .03, 6, 7.5, -.66, -.58, POST, 'tu');
  for (const [k, u] of [['a', -7.2], ['b', 1]]) text(F, u, 5.9, 6.2, -.5, k); const G = F.sub(0, 0, -1.2, Math.PI); for (const [k, u] of [['c', -7.2], ['d', 1]]) text(G, u, 5.9, 6.2, -.5, k);
}
/** the yellow board with the height limit before the lanes under the crossing */
const limit = {
  id: 'isbLimit', at: { x: 4004, z: -9602.4, heading: 214 }, size: [2.4, .5, 5.2], signs: { n: { en: '16', ur: '', bg: '#f6f4ec', fg: '#1d1d1f', c2: '#c4242b', shape: 2 }, t: { en: '', ur: 'سولہ فٹ سے اونچی گاڑیاں منع ہیں', bg: '#e2a01c', fg: '#1d1d1f', c2: '#1d1d1f', shape: 2 } },
  near(F) { board16(F, 0); }, middle(F) { board16(F, 1); }, far(F) { board16(F, 2); },
};
function board16(F, lod) {
  for (const u of [-.72, .72]) F.box(u - .05, u + .05, 0, 2, -.3, -.2, POST, 'tu'); F.box(-1.05, 1.05, 1.9, 5.1, -.3, -.22, mat(L.METAL, 0xe2a01c, 14), ''); if (lod > 1) return;
  F.board('t', -.95, 2.1, 1.9, -.2, 14); const ring = (r, m, d) => F.face(Array.from({ length: 20 }, (_, i) => [Math.cos(i * .3142) * r, 4.12 + Math.sin(i * .3142) * r, d]), m); ring(.84, mat(L.METAL, 0xb3202a, 16), -.2); ring(.66, mat(L.METAL, 0xf6f4ec, 16), -.19); F.board('n', -.5, 3.87, 1, -.18, 16);
}
/** traffic lights at the crossing of north 11340: a mast with an arm on each side of the lanes. They show green for the road */
function lights(id, at, arm) {
  const head = (F, u, v, d, lod) => { F.box(u - .17, u + .17, v, v + 1, d - .16, d + .1, DARK, ''); if (lod > 1) return; for (const [i, c] of [0x2fd07a, 0x4a3c14, 0x4a1a18].entries()) F.wall(u - .11, u + .11, v + .07 + i * .31, v + .29 + i * .31, d + .11, mat(L.METAL, c, i ? 0 : 200)); };
  const build = (F, lod) => { F.tube(0, -.4, 0, 6.2, .13, .08, lod ? 5 : 9, POST); F.bar([0, 6, -.4], [arm, 6.7, -.4], .055, POST); head(F, arm, 5.75, -.4, lod); head(F, .26, 2.7, -.4, lod); if (!lod) F.box(-.3, .3, 0, .3, -.7, -.1, mat(L.CONCRETE, 0xaaa59a), 'u'); };
  return { id, at, size: [Math.abs(arm) * 2 + .6, .9, 7], signs: {}, near(F) { build(F, 0); }, middle(F) { build(F, 1); }, far(F) { build(F, 2); }, solid: [{ box: [-.45, .5, -.8, -.05], y0: 0, y1: 6.8 }, { box: [Math.min(0, arm - .3), Math.max(0, arm + .3), -.7, -.1], y0: 5.6, y1: 6.9 }] };
}
export default [
  stack('isbSignPolice', { x: 2552.4, z: -7874.4, heading: 205 }, [['Traffic Police', 'ٹریفک پولیس', '#6d3a22'], ['Lake View Park', 'لیک ویو پارک']], { w: 2.4 }), // brown over blue: names not readable, a guess
  stack('isbSignMargalla', { x: 2823.6, z: -8527.1, heading: 200 }, [['Margalla Town', 'مارگلہ ٹاؤن'], ['Orchard Scheme', 'آرچرڈ سکیم']]), // read
  stack('isbSignTown', { x: 3390.8, z: -9010.6, heading: 237 }, [['Shakar Parian', 'شکر پڑیاں', '#1d5a62'], ['Margalla Town', 'مارگلہ ٹاؤن', '#1d5a62']]), // only "Town" is readable
  lights('isbLightLeft', { x: 3399.3, z: -9014.1, heading: 237 }, 3.4), gantry, limit,
];
