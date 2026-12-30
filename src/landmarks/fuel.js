// The fuel stations of Murree Road: a wide roof on posts, pumps, a small shop and a tall price board. Names, sides and
// places are from public/map/shops.json. The shape is the usual one in Pindi; how each lot is laid
// out is a guess, and each stands at the nearest free ground to its map point (up to 20 m along the road).
import { L, mat, night } from '../city/placekit.js';
const WHITE = mat(L.PANEL, 0xf1eee6), GREY = mat(L.CONCRETE, 0xaaa398), DARK = mat(L.METAL, 0x24272a), STEEL = mat(L.METAL, 0xc4c7c6);
function station(shop, en, ur, x, z, heading, bg, fg, c2, W = 24) {
  const c = parseInt(bg.slice(1), 16), c1 = parseInt(c2.slice(1), 16), D = 17, a = W / 2 - 3.2, brand = mat(L.PANEL, c), trim = mat(L.PANEL, c1), k0 = -a + .4, kiosk = Math.min(10, W - 9);
  const roof = (F, lod) => {
    F.box(-a, a, 4.9, 5.85, -10.6, -2.2, brand, 'bu', 1); F.box(-a, a, 4.9, 5.85, -10.6, -10.59, brand, 'fu', .8); F.face([[-a, 4.9, -10.6], [a, 4.9, -10.6], [a, 4.9, -2.2], [-a, 4.9, -2.2]], WHITE, .75); if (lod < 2) F.box(-a - .02, a + .02, 4.98, 5.14, -10.62, -2.17, trim, 'bu');
    for (const u of [-a + 1.6, a - 1.6]) for (const d of [-9.1, -3.7]) F.box(u - .2, u + .2, 0, 4.9, d - .2, d + .2, WHITE, 'tu', .9, .7);
    if (lod < 2) F.plain(() => { for (let i = 0, n = Math.round(a / 1.6); i < n; i++) for (const d of [-8, -4.8]) { const u = -a + (i + .5) * 2 * a / n; F.face([[u - .4, 4.88, d - .2], [u + .4, 4.88, d - .2], [u + .4, 4.88, d + .2], [u - .4, 4.88, d + .2]], mat(L.METAL, 0xf2f6ff, night(1, 4))); } });
  };
  const shopBox = (F, lod) => {
    F.box(k0, k0 + kiosk, 0, 3.7, -D + .3, -12.4, WHITE, lod ? 'bu' : 'bfu', .95, .75); if (lod > 1) return;
    if (!lod) { F.wall(k0, k0 + kiosk, 3, 3.7, -12.4, WHITE); F.wall(k0, k0 + .3, 0, 3, -12.4, WHITE, .8); F.wall(k0 + kiosk - .3, k0 + kiosk, 0, 3, -12.4, WHITE, .8); }
    F.wall(k0 + .3, k0 + kiosk - .3, 0, 3, -12.6, mat(L.GROCERY, 0xffffff, 70), .7, 1); F.box(k0 - .1, k0 + kiosk + .1, 3.05, 3.75, -12.4, -12.2, brand, 'b'); F.box(k0 - .3, k0 + kiosk + .3, 3.75, 3.9, -D + .2, -11.7, GREY, 'b');
    if (!lod) F.fine(() => { for (let i = 0; i <= 5; i++) { const u = k0 + .3 + (kiosk - .66) * i / 5; F.box(u, u + .06, 0, 3, -12.5, -12.4, STEEL, 'btu'); } F.box(k0 + kiosk + .8, k0 + kiosk + 1.5, 0, 1.3, -13, -12.4, mat(L.METAL, 0xb3202a), 'b'); }); // air pump
  };
  const pump = (F, u, d, lod) => { F.box(u - 1.5, u + 1.5, 0, .2, d - .45, d + .45, mat(L.CONCRETE, 0xd9c23a), 'u'); for (const x of lod ? [0] : [-.75, .75]) { F.box(u + x - .36, u + x + .36, .2, 1.65, d - .24, d + .24, WHITE, 'u', 1, .85); F.box(u + x - .37, u + x + .37, 1.3, 1.8, d - .25, d + .25, brand, 'u');
    if (!lod) F.fine(() => { for (const s of [1, -1]) { F.box(u + x - .24, u + x + .24, .98, 1.24, s > 0 ? d + .24 : d - .255, s > 0 ? d + .255 : d - .24, mat(L.METAL, 0x1b2024), ''); F.bar([u + x + .3, 1.2, d + s * .27], [u + x + .34, .5, d + s * .34], .02, DARK); } }); } };
  const pylon = (F, lod) => { const u = W / 2 - 1.5; for (const x of [u - .8, u + .66]) F.box(x, x + .14, 0, 5.4, -1.3, -1.16, STEEL, 'tu'); F.box(u - .85, u + .85, 2.1, 5.5, -1.36, -1.1, WHITE, 'u'); if (lod > 1) return; F.box(u - .85, u + .85, 4.3, 5.5, -1.38, -1.08, brand, 'u'); F.board('short', u - .8, 4.45, 1.6, -1.09, 90);
    F.plain(() => { for (let i = 0; i < 3; i++) F.box(u - .7, u + .7, 2.4 + i * .6, 2.8 + i * .6, -1.1, -1.08, mat(L.METAL, [0x1b2024, 0x1f5a3a, 0x7d1410][i], 26), 'b'); }); };
  const wide = 4.8;
  return { id: 'fuel-' + shop, at: { x, z, heading }, size: [W, D, 6.6], owns: [shop], signs: { name: { en, ur, bg, fg, c2, shape: 4 }, short: { en: en.split(' ')[0], ur: '', bg, fg, c2, shape: 2 } },
    near(F) { F.paving(-W / 2, W / 2, -D, 0, mat(L.CONCRETE, 0x9a948a), .04); roof(F, 0); shopBox(F, 0); for (const d of [-8.2, -4.6]) for (const u of [-a * .42, a * .42]) pump(F, u, d, 0); pylon(F, 0); F.board('name', -wide / 2, 4.78, wide, -2.2, 90); F.board('name', k0 + kiosk / 2 - 1.5, 3.06, 3, -12.2, 60); },
    middle(F) { F.paving(-W / 2, W / 2, -D, 0, mat(L.CONCRETE, 0x9a948a), .04, 6); roof(F, 1); shopBox(F, 1); for (const d of [-8.2, -4.6]) for (const u of [-a * .42, a * .42]) pump(F, u, d, 1); pylon(F, 1); F.board('name', -wide / 2, 4.78, wide, -2.2, 90); },
    far(F) { roof(F, 2); shopBox(F, 2); pylon(F, 2); },
    solid: [{ box: [-a, a, -10.6, -2.2], y0: 4.7, y1: 6.6 }, { box: [k0 - .3, k0 + kiosk + .3, -D + .1, -11.7], y0: 0, y1: 3.95 }, ...[-a + 1.6, a - 1.6].flatMap(u => [-9.1, -3.7].map(d => ({ box: [u - .25, u + .25, d - .25, d + .25], y0: 0, y1: 4.7 }))), ...[-8.2, -4.6].flatMap(d => [-a * .42, a * .42].map(u => ({ box: [u - 1.5, u + 1.5, d - .45, d + .45], y0: 0, y1: 1.9 }))), { box: [k0 + kiosk + .7, k0 + kiosk + 1.6, -13.1, -12.3], y0: 0, y1: 1.4 }, { box: [W / 2 - 2.4, W / 2 - .6, -1.4, -1.0], y0: 0, y1: 5.6 }],
    room: [[-W / 2, W / 2, -D, 0]],
    lights: [{ u: -a / 2, v: 0, d: -5, colour: 0xeaf2ff, power: 1.1, radius: 9 }, { u: a / 2, v: 0, d: -5, colour: 0xeaf2ff, power: 1.1, radius: 9 }, { u: k0 + kiosk / 2, v: 0, d: -11, colour: 0xffe2b0, power: .7, radius: 7 }],
    things: [{ t: 'car', u: -a * .42, d: -6.4, turn: 0 }, { t: 'bike', u: a * .42 - 1, d: -3.2, turn: 90 }, { t: 'bike', u: a * .42 + 1.3, d: -3.2, turn: 90 }],
    people: [{ kind: 'youth', pose: 'stand', u: -a * .42 + 1.9, d: -5.3, look: 200 }, { kind: 'man', pose: 'talk', u: a * .42 + .1, d: -3.4, look: 180 }, { kind: 'man', pose: 'stand', u: k0 + kiosk + .4, d: -11.5, look: 20 }] };
}
export default [
  station('gyq-bv-i8', 'Attock', 'اٹک', -297.7, 118.6, 134, '#b3c42f', '#b3202a', '#ffffff', 18),
  station('n40zpve', 'Safeway CNG', 'سیف وے سی این جی', -264.2, 84.3, 134, '#d2452b', '#ffffff', '#ffffff', 18),
  station('marir-shell', 'Shell', 'شیل', 71, -492.8, 87.4, '#ffd633', '#b7191c', '#b7191c', 24), // north 1920, left: open map and street photos of June 2024
  station('murree-hascol', 'HASCOL', 'ہیسکول', 42.0, -845.3, 85.5, '#e2632c', '#ffffff', '#1f3a6e', 32), // north 2270, left: street photo 1999554265 of June 2024 and film frames f002, f003
  station('n29263gd', 'Total PARCO', 'ٹوٹل پارکو', 187.6, -2537.5, 118.3, '#edeae0', '#b31f29', '#157ba2'),
  station('n290vxvv', 'PSO', 'پی ایس او', 1586.6, -6148.4, 109, '#123a72', '#ffffff', '#78b730', 23),
  station('g1qi-j7-tj', 'PSO', 'پی ایس او', 106.4, -574.4, 265.7, '#156643', '#fff7e3', '#f0c030', 22),
  station('osm-249166537', 'Shell', 'شیل', 3693.8, -12015.7, 86, '#ffd633', '#b7191c', '#b7191c', 26), // Club Road, north 14735: seen from Kashmir Chowk
  station('osm-263824917', 'Shell', 'شیل', 4250, -9746.2, 345, '#ffd633', '#b7191c', '#b7191c', 18), // Rawal Chowk, north 12421: seen from the ramp to Pindi
  station('g6r2-e6-px', 'Shell', 'شیل', 1852.9, -6808.7, 290.9, '#ffd633', '#b7191c', '#b7191c', 26),
];
