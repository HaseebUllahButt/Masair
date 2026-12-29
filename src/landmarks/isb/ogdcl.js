// OGDCL House, Jinnah Avenue, beside Shaheed-e-Millat Road. OSM way 23511383: outline 50 x 46 m, front to the avenue. Ground and 16 floors, two basements (owner's tender of 2023).
// Counted on two photos: from the junction in the east (Commons "City Boulevard", 2005; the building is the same) and from the north west (visitor's photo on Google Maps, found December 2026).
// Four eight-sided towers round a square core: right one 14 floors, front one 12, back one 10, left one as high as the core. Two thin blue slits on each side of a tower,
// pale panels with fine joints, a dark glass crown of one and a half floors. The name stands in blue letters one under the other on the front tower, on its side to the junction.
// Estimated: floor height 3.7 m, the ground floor and the door, the same name on the side to the west.
import { L, mat, night } from '../../city/placekit.js';
import { landmark, sides } from './stone.js';
import { tinted, cool, lobby } from './windows.js';
import { letters } from './letters.js';

// The chir pines on the strip before it: seen on the avenue photos of 2005 and May 2016 (Commons "Blue Area, Islamabad"), and the trees still stand on the satellite view of December 2026:
// a loose row from the green tower in the west to here, a thick group on the east side, a gap, then a few before the Secretariat. The spots are estimated to about 5 m, the sizes too.
const PINES = [ // x, z, crown radius
  [1298.4, -13519.2, 2.68], [1312.7, -13529.1, 2.57], [1319.7, -13535.2, 2.97], [1331.2, -13541.4, 2.38], [1336.1, -13545.7, 2.38], [1342.2, -13548.8, 2.44], [1359.8, -13560.6, 2.36], [1370.5, -13567.2, 2.67], [1375.5, -13568.9, 2.42], [1382.5, -13574.8, 2.22],
  [1403.2, -13598.5, 2.41], [1409.1, -13604.3, 2.67], [1409.9, -13593.3, 2.45], [1415.6, -13599.1, 2.91], [1423.3, -13604.6, 2.52], [1426.7, -13611.5, 2.47], [1431.6, -13616.3, 2.67], [1434.5, -13610.6, 3.29], [1436.5, -13620.6, 2.81], [1441.0, -13610.9, 2.75], [1445.4, -13623.3, 2.65], [1446.2, -13614.4, 2.97], [1452.5, -13632.5, 3.24], [1453.2, -13622.3, 2.64], [1459.0, -13624.8, 2.44],
  [1486.6, -13639.4, 2.64], [1492.8, -13642.1, 2.75], [1498.3, -13646.2, 2.36],
];

const H = 3.7, A = 10.1, W = A * Math.tan(Math.PI / 8), CROWN = 5.6;
const PALE = mat(L.PLASTER, 0xe6dcc9), PALE2 = mat(L.PLASTER, 0xdfd4bf), JOINT = mat(L.CONCRETE, 0xb5a891), SLIT = [0x2c4a63, 0x35566f, 0x274056], RIM = mat(L.METAL, 0x9fb6b4), ROOF = mat(L.CONCRETE, 0xb9ae9c), NAME = mat(L.METAL, 0x1f6ea8, night(.7)), DARK = mat(L.METAL, 0x20262b);
const GREEN = [0x4b8f93, 0x5a9fa0, 0x3f7f88, 0x376f7c].map(c => mat(L.METAL, c));

/** one tower with its middle at u 0, d 0 of C */
function tower(C, floors, lod, seed, name = []) {
  const top = floors * H, y = top - CROWN, half = A + .35, wide = half * Math.tan(Math.PI / 8), lid = [];
  for (let i = 0; i < 8; i++) {
    const S = C.sub(0, 0, 0, -i * Math.PI / 4).sub(0, 0, A);
    S.wall(-W, W, 0, y, 0, i % 2 ? PALE : PALE2, .82, 1);
    for (const s of [-1, 1]) {
      const u = s * (W - 1.3);
      if (lod === 2) { S.wall(u - .4, u + .4, 4, y - .4, .03, tinted(SLIT[1]), .8); continue; }
      for (let j = 0; j < floors - 2; j++) { const v = 4 + j * H, e = Math.min(y - .4, v + H); if (e <= v) break; S.wall(u - .38, u + .38, v, e - .22, .03, (j * 5 + i * 3 + seed + (s > 0 ? 4 : 0)) % 11 === 0 ? cool : tinted(SLIT[(j + i) % 3]), .8, .8, [1, 2]); }
      S.plain(() => S.box(u - .47, u + .47, y - .4, y - .28, 0, .06, JOINT, 'blr'));
    }
    if (!lod) S.fine(P => { for (let v = H + .3; v < y; v += H) P.box(-W, W, v - .03, v + .03, 0, .012, JOINT, 'blrtu'); for (const u of [-W + 2.3, 0, W - 2.3]) P.box(u - .03, u + .03, 0, y, 0, .012, JOINT, 'blrtu'); });
    // the crown stands out a little: two rows of glass with a rim
    const K = C.sub(0, 0, 0, -i * Math.PI / 4).sub(0, 0, half);
    if (lod < 2) K.face([[-W, y - .45, -.35], [W, y - .45, -.35], [wide, y, 0], [-wide, y, 0]], DARK, .6);
    if (lod === 2) K.wall(-wide, wide, y, top, 0, GREEN[i % 4]);
    else for (let r = 0; r < 2; r++) for (let n = 0; n < 2; n++) { const h = (CROWN - .5) / 2, a = -wide + n * wide; K.wall(a, a + wide, y + r * h, y + (r + 1) * h, 0, (i * 7 + r * 3 + n * 5 + seed) % 9 === 0 ? cool : GREEN[(i + r * 2 + n) % 4], r ? 1 : .8); }
    if (lod < 2) K.box(-wide, wide, top - .5, top, -.4, .08, RIM, 'blr'); if (lod < 2) K.box(-wide, wide, y + (CROWN - .5) / 2 - .08, y + (CROWN - .5) / 2 + .08, 0, .07, RIM, 'blr');
    if (!lod) K.fine(P => { for (let n = 1; n < 6; n++) { const u = -wide + n * wide / 3; P.box(u - .04, u + .04, y, top - .5, 0, .07, RIM, 'btu'); } });
    if (lod < 2 && name.includes(i)) letters(S, 'OGDCL', -.75, y - 5.2, 0, 2.1, NAME, { down: true, step: 1.76, thick: lod ? .04 : .2, wide: .55 });
    lid.push(K.at(-wide, top, 0), K.at(wide, top, 0));
  }
  const ring = lid.filter((_, i) => i % 2 === 0); C.m.face(ring, ring.map(p => [p[0] / 3, p[2] / 3]), ROOF.c, 1, ROOF.l);
  if (lod < 2) C.tube(0, 0, top, top + 1.1, A * .72, A * .62, 8, PALE2);
}

function draw(F, lod) {
  const C = F.sub(0, 0, -23), u = 14.6, d = 12.5;
  tower(C.sub(0, 0, d), 12, lod, 1, [1, 7]); tower(C.sub(u, 0, 0), 14, lod, 5); tower(C.sub(0, 0, -d), 10, lod, 8); tower(C.sub(-u, 0, 0), 16.5, lod, 3);
  // the core, and lower blocks in the corners between the towers; each has one column of small square windows
  C.box(-8.2, 8.2, 0, 62.5, -8.2, 8.2, PALE2, 'u'); C.box(-6, -1, 62.5, 65.2, -3, 4, PALE, 'u');
  for (const [a, b, top] of [[1, 1, 41], [1, -1, 54.5], [-1, 1, 54.5], [-1, -1, 41]]) {
    const w = 12.4, Q = C.sub(a * w / 2, 0, b * 5.9); Q.box(-w / 2, w / 2, 0, top, -5.7, 5.7, PALE, 'u');
    sides(Q, w, 11.4, (S, h, i) => { if (i === (b > 0 ? 0 : 2)) S.box(h * a * (b > 0 ? 1 : -1) - .9 * a * (b > 0 ? 1 : -1) - .1, h * a * (b > 0 ? 1 : -1) - .9 * a * (b > 0 ? 1 : -1) + .1, 0, top, 0, .05, JOINT, 'btu');
      if (i !== (a > 0 ? 1 : 3) && i !== (b > 0 ? 0 : 2)) return; const x = (a > 0) === (b > 0) ? (i % 2 ? -1 : 1) : (i % 2 ? 1 : -1);
      if (lod === 2) { S.wall(x * (h - 1.6) - .6, x * (h - 1.6) + .6, 6, top - 3, .03, tinted(SLIT[0])); return; }
      for (let v = 5.6; v < top - 3; v += H) S.wall(x * (h - 1.6) - .65, x * (h - 1.6) + .65, v, v + 1.9, .03, (v * 3 | 0) % 7 === 0 ? cool : tinted(SLIT[(v | 0) % 3])); });
  }
  if (!lod) F.fine(() => { for (const [x, z, h] of [[-3, 6, 5], [5, -4, 3.6], [6.5, 5, 2.8]]) C.bar([x, 62.4, z], [x, 62.4 + h, z], .05, DARK); });
  // the door: a glazed hall between the front tower and its neighbours, with a flat roof on round posts (estimated)
  if (lod === 2) return;
  const T = C.sub(0, 0, d + A); T.wall(-W + .4, W - .4, .2, 3.9, .06, lobby, .8, 1, [4, 2]); for (const x of [-W + .4, -1.3, 1.3, W - .4]) T.box(x - .06, x + .06, .1, 3.9, .06, .14, DARK, 'btu');
  T.box(-W - .4, W + .4, 4, 4.45, 0, .36, PALE, 'b');
}

export default landmark('ogdclHouse', 1374.05, -13592.4, 148.8, [50.2, 46.2, 68], draw, {
  clears: [50.2, 46.2], pines: PINES,
  lights: [{ u: 0, v: 0, d: 2, colour: 0xffdfab, power: .8, radius: 10 }],
});
