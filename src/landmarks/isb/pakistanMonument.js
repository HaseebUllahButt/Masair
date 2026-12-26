// Four granite shells turn in above the crescent. Three smaller points
// fill the spaces between them. The open end looks down the entrance walk.
import { L, mat, night } from '../../city/placekit.js';
import { bulb, landmark, stone } from './stone.js';

const granite = mat(L.STONE, 0xae624d), lip = stone(0xb47754, .09);
const carved = mat(L.STONE, 0xe7bf90, night(.42)), inlay = stone(0x926043, .18);
const paving = mat(L.STONE, 0xd8b28e), fountain = mat(L.METAL, 0x253a45);
const silver = mat(L.METAL, 0xadc7cf, night(.17));

function petal(F, small, lod) {
  const rows = [12, 6, 4][lod], cols = [8, 4, 2][lod];
  function point(t, s, outside) {
    const a = t * Math.PI / 2;
    const r = 20 - (small ? 2 : 17.8) * (1 - Math.cos(a)) + (outside ? .85 : 0);
    const angle = (small ? .125 : .40) * s * (1 - .92 * t ** 4);
    const h = (small ? 8.4 : 17.6) * Math.sin(a) + .45;
    return [r * Math.sin(angle), h, -r * Math.cos(angle)];
  }
  for (let i = 0; i < rows; i++) {
    const t = i / rows, next = (i + 1) / rows;
    for (let j = 0; j < cols; j++) {
      const a = 2 * j / cols - 1, b = 2 * (j + 1) / cols - 1;
      const quad = back => [point(t, a, back), point(t, b, back), point(next, b, back), point(next, a, back)];
      const edge = !lod && (j === 0 || j === cols - 1);
      F.face(quad(false), edge ? lip : carved);
      F.face(quad(true).reverse(), granite);
      if (i === rows - 1) F.face([point(next, a), point(next, b), point(next, b, true), point(next, a, true)], lip);
    }
    for (const s of [-1, 1]) {
      const side = [point(t, s), point(t, s, true), point(next, s, true), point(next, s)];
      F.face(s > 0 ? side : side.reverse(), lip);
      if (!lod) for (const u of [.62, .72, .95]) F.bar(point(t, u * s), point(next, u * s), .065, inlay);
    }
  }
}

function draw(frame, lod) {
  const F = frame.sub(0, 0, -29);
  F.tube(0, 0, 0, .45, 28, 27.6, [48, 24, 12][lod], paving);
  for (let i = -3; i <= 3; i++) petal(F.sub(0, 0, 0, i * .556), i % 2 === 0, lod);
  if (lod === 2) return;
  F.tube(0, 0, .45, .82, 5, 5, 24, fountain);
  F.tube(0, 0, .82, 5.6, 1.6, .06, 10, silver);
  for (let i = 0; i < 24; i++) {
    const p = k => {
      const a = (k - 12) * .155;
      return [11 * Math.sin(a), .45 + 3.55 * Math.cos((k - 12) * Math.PI / 24), -11 * Math.cos(a)];
    };
    const a = p(i), b = p(i + 1);
    const face = [[a[0], .45, a[2]], [b[0], .45, b[2]]];
    if (i < 23) face.push(b);
    if (i > 0) face.push(a);
    F.face(face, silver);
    F.face(face.reverse(), silver);
    F.bar(a, b, .08, bulb);
    if (!lod) {
      const S = F.sub(0, 0, 0, i * Math.PI / 12);
      S.tube(0, 23, .45, .49, .22, .22, 6, bulb);
    }
  }
}

export default landmark('pakistanMonument', 332.85, -10311.15, 128, [58, 58, 18.1], draw);
