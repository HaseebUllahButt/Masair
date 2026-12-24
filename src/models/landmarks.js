import * as T from 'three';
import { entry, kit } from './kit.js';
const cream = 0xffefce,
  slate = 0x454b4d,
  pale = 0xe7ece8,
  roof = 0x983736,
  brass = 0xc9a55a,
  glass = 0x244954;
function serviceWindows(box, w, back, depth, floors, n) {
  for (let j = 0; j < floors; j++) {
    const y = 2.329 + j * 3.411;
    for (let i = 0; i < n; i++) {
      const x = ((i - (n - 1) * 0.5) * 2 * w) / (n + 1);
      box(x, y, back, 1.443, 1.883, 0.101, slate);
      box(x, y, back - 0.06, 0.079, 1.883, 0.066, cream);
      box(x, y - 0.96, back - 0.1, 1.74, 0.14, 0.339, cream);
    }
    for (const s of [-1, 1])
      for (let i = 2; i < depth - 1; i += 3) {
        box(s * w, y, back + i, 0.106, 1.84, 1.331, glass);
        box(s * (w + 0.108), y - 0.926, back + i, 0.347, 0.139, 1.597, cream);
      }
  }
}
function flashmans() {
  const { box, rod, sign, quad, finish } = kit();
  serviceWindows(box, 21, -7.2, 13, 1, 13);
  const sand = 0xf0c384;
  box(0, 3.88, -0.7, 42, 7.76, 13, sand, 0.11);
  box(0, 0.141, 0, 42.5, 0.282, 15, 0xe2ded1, 0.047, 'concrete');
  for (const y of [0.46, 4.37, 7.56]) box(0, y, 5.817, 42.04, 0.259, 0.17, 0xc18359, 0.039);
  quad([-4, 7.74, 5.76], [4, 7.74, 5.76], [0, 9.55, 5.76], [0, 9.55, 5.76], sand);
  for (const s of [-1, 1]) rod([4 * s, 7.78, 5.88], [0, 9.56, 5.88], 0.095, cream);
  rod([0, 6.14, 5.85], [0, 6.14, 6.048], 0.793, brass, 18);
  rod([0, 6.14, 6.054], [0, 6.14, 6.077], 0.618, slate, 18);
  sign(10, 6.26, 5.901, 15, 1.89, "FLASHMAN'S HOTEL", '', '#aa7447');
  for (let i = -5; i <= 5; i++) {
    const x = i * 3.73;
    box(x, 1.96, 5.849, 2.53, 3.31, 0.15, slate);
    for (const s of [-1, 1]) {
      box(x + s * 0.617, 1.996, 5.94, 1.162, 3.124, 0.051, glass, 0, 'glass');
      box(x + s * 1.313, 1.966, 5.989, 0.149, 3.39, 0.357, cream);
      rod([x + s * 1.28, 2.81, 5.99], [x + s * 1.28, 3.419, 6.989], 0.033, slate);
    }
    box(x, 3.696, 6.474, 3.133, 0.131, 1.414, 0x387b62, 0.029, 'body', 0.354);
    for (let j = 0; j < 14; j++)
      box(x - 1.431 + j * 0.219, 3.349, 7.109, 0.205, 0.264, 0.072, j % 2 ? cream : 0x3a8264);
  }
  return finish();
}
function church() {
  const { box, quad, geo, rod, finish } = kit();
  const stone = 0xaaa496;
  const masonry = (x, y, z, w, h, d) => box(x, y, z, w, h, d, stone, 0.061, 'concrete');
  function gable(x, y, z, w, h, d) {
    quad([x - w, y, z], [x + w, y, z], [x, y + h, z], [x, y + h, z], stone, 'concrete');
    quad([x + w, y, z - d], [x - w, y, z - d], [x, y + h, z - d], [x, y + h, z - d], stone, 'concrete');
    for (const s of [-1, 1]) {
      quad(
        [x, y + h, z + 0.19],
        [x + s * w, y, z + 0.19],
        [x + s * w, y, z - d - 0.19],
        [x, y + h, z - d - 0.19],
        roof,
      );
      for (const a of [z + 0.2, z - d - 0.2]) rod([x, y + h, a], [x + s * w, y, a], 0.148, pale);
    }
  }
  function lancet(x, y, z, w, h) {
    box(x, y + h * 0.35, z, w, h * 0.7, 0.09, glass);
    quad(
      [x - w / 2, y + 0.7 * h, z + 0.048],
      [x + w / 2, y + 0.7 * h, z + 0.048],
      [x, y + h, z + 0.048],
      [x, y + h, z + 0.048],
      glass,
    );
    for (const s of [-1, 1]) {
      rod([x + (s * w) / 2, y, z + 0.078], [x + (s * w) / 2, y + 0.7 * h, z + 0.078], 0.079, pale, 6);
      rod([x + (s * w) / 2, y + 0.7 * h, z + 0.078], [x, y + h, z + 0.078], 0.083, pale, 6);
    }
    rod([x, y, z + 0.07], [x, y + h, z + 0.07], 0.037, stone, 5);
  }
  serviceWindows(box, 15, -5, 10, 1, 9);
  masonry(0, 3.602, 0, 30, 7.204, 10);
  for (const s of [-1, 1]) {
    quad([-15, 7.18, 5.2 * s], [15, 7.18, 5.2 * s], [15, 11.92, 0], [-15, 11.92, 0], roof);
    const x = s * 15;
    quad([x, 7.18, -5.2], [x, 7.18, 5.2], [x, 11.92, 0], [x, 11.92, 0], stone, 'concrete');
  }
  for (let i = -4; i <= 4; i++) {
    const x = 3.19 * i;
    lancet(x, 2.11, 5.059, 1.37, 4.263);
    masonry(x - 1.56, 2.872, 5.17, 0.49, 5.744, 0.86);
    box(x - 1.56, 5.795, 5.17, 0.59, 0.188, 1.015, pale);
  }
  masonry(7, 4, 4.91, 7.36, 8, 6.12);
  gable(7, 8, 7.97, 3.68, 4.24, 6.11);
  for (let i = -1; i <= 1; i++) lancet(7 + i * 1.611, 2.49, 8.018, 1.199, i ? 4.786 : 6.49);
  const tx = -11;
  masonry(tx, 7.7, 3.81, 5.441, 15.4, 5.448);
  for (const y of [1, 7.3, 9.73, 15.39]) box(tx, y, 3.81, 5.766, 0.235, 5.773, pale, 0.074);
  for (const x of [-1, 1]) {
    lancet(tx + x * 1.048, 10.17, 6.588, 1.51, 4.56);
    for (const z of [-1, 1]) {
      masonry(tx + x * 2.584, 8, 3.81 + z * 2.584, 0.585, 16, 0.585);
      rod(
        [tx + x * 2.584, 16, 3.81 + z * 2.584],
        [tx + x * 2.584, 18.46, 3.81 + z * 2.584],
        0.525,
        pale,
        4,
        'body',
        0.014,
      );
    }
  }
  lancet(tx, 0.05, 6.587, 3.01, 5.7);
  geo(new T.ConeGeometry(3.161, 12.31, 8).rotateY(Math.PI / 8).translate(tx, 21.58, 3.81), 0x757272);
  rod([tx, 27.37, 3.81], [tx, 29.147, 3.81], 0.058, pale);
  rod([tx - 0.536, 28.617, 3.81], [tx + 0.536, 28.617, 3.81], 0.058, pale);
  return finish();
}

function gate(id) {
  const { box, sign, rod, geo, finish } = kit();
  const campus = id === 'arid',
    park = id === 'liaquat',
    x = campus ? 6.29 : 5.24,
    z = park ? 13 : campus ? 0 : 1.478;
  const color = campus ? 0x966348 : park ? slate : 0x396b7b;
  for (const s of [-1, 1]) {
    const px = s * x;
    box(
      px,
      campus ? 2.86 : 1.46,
      z,
      campus ? 2.62 : 1.06,
      campus ? 5.72 : 2.92,
      campus ? 3.77 : 1.016,
      color,
      0.076,
      'concrete',
    );
    box(px, campus ? 5.396 : 2.86, z, campus ? 2.78 : 1.24, 0.179, campus ? 3.956 : 1.209, cream);
    if (!campus) {
      geo(new T.SphereGeometry(0.297, 10, 7).translate(px, 3.224, z), pale);
      rod([px, 2, z - 0.298], [px, 6.385, z - 0.298], 0.097, slate);
    }
    const len = 15 - x;
    box(s * (x + len * 0.5), 0.514, z, len, 1.028, 0.39, cream, 0.034, 'concrete');
    for (let j = 0; j < len * 4; j++)
      rod([s * (x + j * 0.25), 1, z], [s * (x + j * 0.25), 2.584, z], 0.032, slate, 5);
    for (const h of [1.143, 2.384]) box(s * (x + len * 0.5), h, z, len, 0.068, 0.068, slate);
    for (let j = 0; j < 16; j++)
      rod([px - s * 0.753, 0.114, z - 0.224 * j], [px - s * 0.753, 2.476, z - 0.224 * j], 0.036, slate, 5);
    for (const h of [0.223, 2.196]) box(px - s * 0.753, h, z - 1.715, 0.069, 0.079, 3.463, slate);
    if (park)
      for (let j = 0; j < 7; j++) {
        const a = s * (6 + j * 1.362),
          b = 8.87 - (j % 3) * 5.073;
        rod([a, 0, b], [a, 4, b], 0.176, 0x584134);
        for (let m = 0; m < 3; m++)
          geo(
            new T.DodecahedronGeometry(1.861).translate(a + Math.sin(m * 2), 4.296 + m * 0.852, b + 0.62 * m),
            [0x446833, 0x2c5828, 0x647c31][m],
          );
      }
  }
  if (campus) {
    box(0, 7.039, z + 1.651, 11.967, 1.843, 0.19, slate);
    box(0, 5.74, z, 17.59, 0.386, 5.094, cream, 0.083);
    for (const s of [-1, 1]) box(0, 6.097, z + s * 1.347, 17.63, 0.238, 2.82, roof, 0.047, 'body', s * 0.264);
    sign(
      0,
      7.039,
      z + 1.751,
      11.967,
      1.843,
      'ARID AGRICULTURE UNIVERSITY RAWALPINDI',
      'پیر مہر علی شاہ',
      '#237b88',
    );
  } else if (park) {
    box(0, 5.79, z - 0.154, 11.519, 1.67, 0.3, slate);
    sign(0, 5.79, z, 11.519, 1.67, 'LIAQUAT BAGH', 'لیاقت باغ', '#21405b');
    box(0, 0.041, 0.43, 29.101, 0.082, 26.1, 0x517031);
    box(0, 0.107, 4.171, 8.34, 0.124, 18.923, 0xbaa783);
    serviceWindows(box, 11.381, -14.175, 8, 2, 7);
    box(0, 4.626, -9.849, 22.762, 9.252, 8.652, 0xd4bb8d, 0.076);
    for (let i = -5; i <= 5; i++) {
      box(i * 1.916, 3.517, -5.501, 1.311, 6.809, 0.116, glass);
      box(i * 1.916 - 0.823, 3.703, -5.113, 0.316, 7.407, 0.964, cream);
    }
    box(0, 7.516, -5.013, 23.69, 0.342, 1.669, cream);
    sign(0, 8.447, -5.467, 9.71, 1.284, 'LIAQUAT HALL', '', '#675443');
  } else {
    box(0, 5.642, z - 0.154, 11.738, 2.51, 0.3, slate);
    sign(0, 5.642, z, 11.738, 2.51, 'BENAZIR BHUTTO HOSPITAL', 'بے نظیر بھٹو ہسپتال', '#145381');
  }
  return finish();
}

function mall() {
  const { box, rod, sign, finish } = kit();
  serviceWindows(box, 17.085, -8.776, 14, 5, 10);
  box(0, 9.04, -1.689, 34.17, 18.08, 14.173, 0xa5a39b, 0.166, 'concrete');
  box(0, 10.683, 5.491, 33.512, 13.043, 0.598, 0x317781, 0.259);
  for (let i = -14; i <= 14; i++) box(i * 1.145, 10.657, 5.813, 0.059, 13.256, 0.096, slate);
  for (let i = 0; i <= 9; i++) box(0, 4.193 + i * 1.456, 5.815, 33.532, 0.072, 0.104, 0x94a9a8);
  for (const s of [-1, 1]) {
    rod([s * 13.47, 0, 5.164], [s * 13.47, 18.153, 5.164], 2.932, 0x235a67, 18);
    for (let j = 0; j < 6; j++)
      rod([s * 13.47, 3.094 * j + 0.826, 5.164], [s * 13.47, 3.094 * j + 1.11, 5.164], 3.001, 0xbbc1be, 18);
    box(s * 16.34, 9.629, 5.719, 2.085, 19.258, 1.61, 0xabb2b1, 0.136);
  }
  for (let i = -4; i <= 4; i++) {
    box(i * 2.265, 1.881, 5.519, 2.071, 3.631, 0.461, glass);
    box(i * 2.265, 1.813, 5.78, 0.079, 3.626, 0.081, pale);
  }
  box(0, 3.921, 6.73, 21.672, 0.287, 3.691, brass, 0.102);
  sign(0, 4.918, 7.016, 15.559, 1.706, 'RAWALPINDI SHOPPING MALL', '', '#1d4c52');
  return finish();
}

function portal() {
  const { box, quad, finish } = kit();
  const colors = [0x3b4957, 0x79889a, 0xd8d4bd, 0xb59a56, 0xeee7da];
  for (const s of [-1, 1]) {
    box(s * 9.377, 2.832, 0, 0.779, 5.664, 14, 0xd2d2cc, 0.073, 'concrete');
    box(s * 9.377, 5.941, 0, 0.87, 0.623, 14, cream, 0.061, 'concrete');
    for (let j = 0; j < 9; j++)
      for (let i = 0; i < 22; i++) {
        const y = j * 0.512 + 0.599,
          z = i * 0.63 - 6.956,
          x = s * 8.977;
        const index = Math.max(0, Math.min(4, Math.floor(j * 0.485 + 1.48 * Math.sin(i * 73 + j * 47))));
        quad([x, y, z], [x, y, z + 0.617], [x, y + 0.502, z + 0.617], [x, y + 0.502, z], colors[index]);
      }
  }
  box(0, 5.399, -1.374, 18.11, 0.856, 11.216, 0xe3dfd5, 0.046, 'concrete');
  box(0, 6.237, 3.987, 18.11, 0.906, 0.417, 0xe2ddd4, 0.039, 'concrete');
  for (let i = -7; i <= 7; i++) box(i * 1.209, 5.593, 4.249, 1.201, 0.402, 0.069, i % 2 ? 0xf8bd2f : slate);
  for (const z of [-5, -2, 1, 3.844]) box(0, 4.959, z, 18.058, 0.253, 0.276, 0xdcd8ca);
  return finish();
}
function chandni() {
  const { box, geo, finish } = kit();
  box(0, 0.56, 0, 0.632, 1.12, 7.998, pale, 0.073, 'concrete');
  box(0, 1.241, 0, 0.816, 0.269, 7.998, cream, 0.05);
  for (let j = 0; j < 64; j++) {
    const x = Math.sin(j * 1.7) * 0.187,
      z = j * 0.12 - 3.78,
      y = 1.479 + (j % 4) * 0.037;
    geo(new T.IcosahedronGeometry(0.218).translate(x, y, z), j % 2 ? 0x3e692c : 0x6e8736);
    geo(new T.IcosahedronGeometry(0.096).translate(x, y + 0.207, z), j % 3 ? 0xcb2861 : 0xf55e87);
  }
  return finish();
}
export const landmarks = {
  flashmans: entry(42.5, 9.61, 15, flashmans),
  stpauls: entry(30, 29.2, 16, church),
  liaquat: entry(30, 9.26, 28, () => gate('liaquat')),
  committee: entry(19.63, 6.71, 14, portal),
  hospital: entry(30, 6.91, 5, () => gate('hospital')),
  mall: entry(34.8, 19.26, 17.4, mall),
  chandni: entry(0.84, 1.91, 8, chandni),
  arid: entry(30, 7.97, 6, () => gate('arid')),
};
