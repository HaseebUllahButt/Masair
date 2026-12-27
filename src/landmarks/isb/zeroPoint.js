// Srinagar Highway over Islamabad Expressway. Base y 39.5, riding surface y 46.5.
// The map owns the asphalt. Each span stops at its two surveyed ends.
import { L, mat, night } from '../../city/placekit.js';
import { bulb, landmark, steel, stone } from './stone.js';

const cast = mat(L.CONCRETE, 0xd4cfc2), shade = mat(L.CONCRETE, 0x998d80);
const yellow = stone(0xffbf30), black = stone(0x292b2c);
const colours = [0x31cdab, 0x3987fa, 0xac50cf, 0xef4782, 0x5996ed, 0x32c3a6];
const spans = [
  // OSM way, local centre, half length, turn in radians
  [25497666, -.76358, -26.22613, 49.28907, .004555],
  [129195493, .74583, -7.75512, 50.98095, -.003809],
];
const rows = [-43, -20.45, 3, 26, 45];

function support(F, lod) {
  F.box(-.72, .72, 5.03, 5.74, -6.46, 6.46, cast, 't');
  if (lod === 2) {
    F.box(-.51, .51, 0, 5.03, -5.6, 5.6, shade, 'ut');
    return;
  }
  for (let i = 0; i < colours.length; i++) {
    const z = i * 2.1 - 5.25;
    F.box(-.46, .46, 0, 5.03, z - .47, z + .47, cast, 'ut');
    const lamp = mat(L.METAL, colours[i], night(.95));
    for (const s of [-1, 1]) {
      const P = F.sub(s * .46, 0, z, -s * Math.PI / 2);
      if (!lod) P.box(-.17, .17, 4.3, 4.54, 0, .13, lamp, 'b');
      P.wall(-.46, .46, .3, 4.3, .015, mat(L.CONCRETE, colours[i], night(.26)), .3, .8);
    }
  }
  for (const side of [F.sub(0, 0, 6.46), F.sub(0, 0, -6.46, Math.PI)]) {
    side.wall(-.69, .69, 5.07, 5.7, .015, yellow);
    for (let i = -1; i <= 1; i++) {
      const x = .4 * i;
      side.face([[x - .19, 5.08, .03], [x, 5.08, .03], [x + .19, 5.38, .03], [x, 5.38, .03]], black);
      side.face([[x, 5.38, .03], [x + .19, 5.38, .03], [x, 5.69, .03], [x - .19, 5.69, .03]], black);
    }
  }
}

function bridge(F, half, lod) {
  F.box(-half, half, 5.74, 7, -6.5, 6.5, cast, 'tlr');
  for (const x of rows) support(F.sub(x, 0, 0), lod);
  for (const s of [-1, 1]) {
    const S = F.sub(0, 0, s * 6.5, s < 0 ? Math.PI : 0);
    // The solid 70 cm concrete base follows the asphalt in town/islamabad.js.
    if (lod === 2) {
      for (const x of [-36, 36]) {
        S.bar([x, 7.7, .19], [x, 15.5, .19], .11, steel);
        S.wall(x - .6, x + .6, 15.38, 15.8, .21, bulb);
      }
      continue;
    }
    S.box(-half, half, 7.95, 8.08, .08, .21, black, '');
    for (let x = -48; x <= 48; x += lod ? 12 : 4) {
      S.box(x - .07, x + .07, 7.7, 7.95, .08, .21, yellow, 'ut');
      S.box(x - 1, x + 1, 7.94, 8.09, .07, .22, yellow, 'lr');
      if (!lod) S.box(x - .07, x + .07, 5.82, 6.85, 0, .13, cast);
    }
    for (const x of [-36, -12, 12, 36]) {
      S.tube(x, .29, 7.7, 14.5, .1, .067, 6, steel);
      S.bar([x, 14.5, .29], [x, 15.45, -.25], .085, steel);
      S.bar([x, 15.45, -.25], [x, 15.8, -1.8], .085, steel);
      S.box(x - .17, x + .17, 15.6, 15.84, -2.4, -1.54, bulb, '');
    }
  }
  // Narrow illuminated bands below the deck. Leave the ends clear.
  if (lod < 2) for (let i = 0; i < colours.length; i++) {
    const z = i * 2.1 - 5.25;
    const wash = mat(L.CONCRETE, colours[i], night(.22));
    for (let j = 0; j < rows.length - 1; j++)
      F.box(rows[j] + .72, rows[j + 1] - .72, 5.71, 5.74, z - .94, z + .94, wash, 'tlrfb');
  }
}

function draw(F, lod) {
  for (const [, x, z, half, angle] of spans) bridge(F.sub(x, 0, z, angle), half, lod);
}

const solid = spans.flatMap(([, x, d, half]) => [
  ...rows.map(u => ({ box: [x + u - .78, x + u + .78, d - 6, d + 6], y0: 0, y1: 5.03 })),
  { box: [x - half, x + half, d - 6.8, d + 6.8], y0: 5.03, y1: 7 },
]);
export default landmark('zeroPoint', 41.79, -10368, 148.55, [104, 34, 16], draw, {
  solid,
  lights: spans.flatMap(([, , d]) => [-30, -11].map(u => ({ u, v: 0, d, colour: 0x81baff, power: .6, radius: 9 }))),
});
