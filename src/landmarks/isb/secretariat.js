// Shaheed-e-Millat Secretariat, Jinnah Avenue, at the corner of Shaheed-e-Millat Road. OSM way 23511360: outline 46.7 x 47.4 m, front to the avenue.
// Counted on a visitor's photo of August 2020 (Google Maps; the building still stands, news of August 2026):
// 14 rows of deep windows, 4 in a row on each side, blank cut corners, a foot that widens over the two lowest floors, a plain block before each cut corner.
// Estimated: floor height 3.5 m, foot 12.5 m, the two sides that the photo does not show, the doors.
import { L, mat } from '../../city/placekit.js';
import { landmark, sides } from './stone.js';
import { tinted, warm } from './windows.js';

const WALL = mat(L.CONCRETE, 0xc9a983), BAND = mat(L.CONCRETE, 0xbf9f7a), FIN = mat(L.CONCRETE, 0xd0b18b), SOFFIT = mat(L.CONCRETE, 0x8a6f55), STAIN = mat(L.CONCRETE, 0x9a7b5e), BLOCK = mat(L.PLASTER, 0xcfb08c);
const GLASS = [0x3b4549, 0x465257, 0x333c42, 0x51595a], AC = mat(L.METAL, 0xd9d6cc), FRAME = mat(L.METAL, 0x4a4138), ROOF = mat(L.CONCRETE, 0x9c8a73);
const ROWS = 14, FLOOR = 3.5, FOOT = 12.5, TOP = FOOT + ROWS * FLOOR, HIGH = TOP + 3, BAY = 5.1, HALF = 2 * BAY, SIDE = 16.9, CUT = (2 * SIDE - (SIDE - HALF)) / Math.SQRT2, DEEP = .95;
const pick = (i, j, k) => (i * 7 + j * 13 + k * 5 + i * j * 3) % 17;
const pane = (i, j, k) => pick(i, j, k) < 2 ? warm : tinted(GLASS[pick(j, i, k) % 4]);

/** one side: windows far behind the grid, a band with a sloping sill under each row, five uprights that run down into the foot */
function grid(S, lod, k) {
  for (let j = 0; j < ROWS; j++) {
    const y = FOOT + j * FLOOR, low = y + .95, sill = y + 1.45, head = y + FLOOR - .3;
    if (lod === 2) { S.wall(-HALF, HALF, sill, head, .02, tinted(GLASS[j % 4]), .6); continue; }
    for (let i = 0; i < 4; i++) {
      const u = -HALF + i * BAY;
      S.wall(u, u + BAY, sill, head, -DEEP, pane(i, j, k), .55, .4, [2, 1]);
      if (!lod) S.fine(P => { for (const m of [1.7, 3.4]) P.box(u + m - .04, u + m + .04, sill, head, -DEEP, -DEEP + .07, FRAME, 'btu'); });
      if (!lod && pick(i + 3, j, k) % 5 < 2) S.fine(P => P.box(u + .65, u + 1.45, sill + .05, sill + .62, -DEEP, -.25, AC, 'bu')); // coolers in the windows
    }
    S.wall(-HALF, HALF, y - .3, low, -.12, BAND, .78, .95);
    S.face([[-HALF, low, -.12], [HALF, low, -.12], [HALF, sill, -DEEP], [-HALF, sill, -DEEP]], FIN);
    if (!lod) S.face([[-HALF, y - .3, -DEEP], [HALF, y - .3, -DEEP], [HALF, y - .3, -.12], [-HALF, y - .3, -.12]], SOFFIT, .6);
  }
  S.box(-HALF, HALF, TOP - .3, HIGH, -DEEP, 0, WALL, 'blr', 1, .9);
  const r = .36, rows = lod === 2 ? [-2, 0, 2] : [-2, -1, 0, 1, 2];
  for (const i of rows) S.box(i * BAY - r, i * BAY + r, FOOT, TOP, -DEEP, lod === 2 ? .1 : 0, FIN, 'btu');
  if (lod === 2) { S.face([[-HALF - 4, 0, 5], [HALF + 4, 0, 5], [HALF, FOOT + 1, 0], [-HALF, FOOT + 1, 0]], STAIN, .7); return; }
  // the foot: a sloping skirt, tall windows below it, and the uprights that lean out to the ground
  S.face([[-HALF, 11.9, 1.15], [HALF, 11.9, 1.15], [HALF, FOOT + .6, 0], [-HALF, FOOT + .6, 0]], STAIN);
  for (let i = 0; i < 4; i++) { const u = -HALF + i * BAY; S.wall(u, u + BAY, 8.3, 11.9, .55, i === (k + 1) % 4 ? warm : tinted(GLASS[(i + k) % 4]), .7, .5, [3, 2]); }
  S.box(-HALF, HALF, 7.5, 8.3, .3, 2.1, STAIN, 'blr', .8);
  S.wall(-HALF, HALF, 3.6, 7.5, .9, STAIN, .55, .5); S.wall(-HALF, HALF, 0, 3.6, .9, tinted(0x2d3336), .5, .5, [8, 1]);
  for (let i = -2; i <= 2; i++) {
    const a = i * BAY - r, b = i * BAY + r, line = [[FOOT + .9, 0], [8.3, 2.4], [0, 5.2]];
    for (let n = 0; n < 2; n++) {
      const [y1, d1] = line[n], [y0, d0] = line[n + 1];
      S.face([[a, y0, d0], [b, y0, d0], [b, y1, d1], [a, y1, d1]], FIN, .85);
      S.face([[b, y0, d0], [b, y0, 0], [b, y1, 0], [b, y1, d1]], STAIN, .7); S.face([[a, y0, 0], [a, y0, d0], [a, y1, d1], [a, y1, 0]], STAIN, .7);
    }
  }
}

/** one cut corner: a blank wall with rain marks, its own small skirt, and the plain block in front of it */
function corner(S, lod) {
  const w = (SIDE - HALF) / Math.SQRT2;
  S.wall(-w, w, FOOT + 1, HIGH, 0, WALL, .92, 1);
  if (lod < 2) {
    for (const s of [-1, 1]) S.box(s * (w - .3) - .3, s * (w - .3) + .3, FOOT + 1, HIGH + .25, 0, .22, FIN, 'bu');
    S.wall(-w + .7, w - .7, HIGH - 5, HIGH - .1, .02, mat(L.STAIN, 0xb8977a), .9);
    S.face([[-w - .5, FOOT, .9], [w + .5, FOOT, .9], [w, FOOT + 1.1, 0], [-w, FOOT + 1.1, 0]], STAIN);
    S.wall(-w, w, 11.2, FOOT, -.6, mat(L.METAL, 0x2a2522), .5);
  }
  S.box(-w, w, 0, 11.2, 0, 5.4, BLOCK, 'bu', 1, .72);
  if (lod < 2) S.box(-w - .08, w + .08, 11.2, 11.55, -.1, 5.5, FIN, 'bu');
}

function draw(F, lod) {
  const C = F.sub(0, 0, -23.7), o = SIDE, h = HALF;
  sides(C, 2 * SIDE, 2 * SIDE, (S, w, k) => grid(S, lod, k));
  for (let k = 0; k < 4; k++) corner(C.sub(0, 0, 0, -(k + .5) * Math.PI / 2).sub(0, 0, CUT), lod);
  C.face([[-h, HIGH - .8, o], [h, HIGH - .8, o], [o, HIGH - .8, h], [o, HIGH - .8, -h], [h, HIGH - .8, -o], [-h, HIGH - .8, -o], [-o, HIGH - .8, -h], [-o, HIGH - .8, h]], ROOF);
  if (lod < 2) { C.box(-5, 5, HIGH - .8, HIGH + 2.4, -4, 4, WALL, 'u'); C.box(-3.2, -1.2, HIGH + 2.4, HIGH + 4, -1, 1, BLOCK, 'u'); }
  if (!lod) F.fine(() => { for (const [u, d, v] of [[-13, 12, 4], [9, 15, 2.6], [14, -11, 3.4]]) C.bar([u, HIGH - .8, d], [u, HIGH + v, d], .04, FRAME); });
}

export default landmark('millatSecretariat', 1501.4, -13670.5, 148.2, [46.7, 47.4, 69], draw, {
  clears: [46.7, 47.4],
  lights: [{ u: 0, v: 0, d: 2, colour: 0xffdfab, power: .7, radius: 9 }],
});
