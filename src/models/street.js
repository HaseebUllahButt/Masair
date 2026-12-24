import { kit, entry } from './kit.js';
const steel = 0x8c9999,
  black = 0x252a2d,
  amber = 0xffae29,
  pale = 0xe6ebe5;
export function buildGantry(left = ['Faizabad', 'فیض آباد'], right = ['Islamabad', 'اسلام آباد']) {
  const { box, rod, sign, finish } = kit();
  for (const s of [-1, 1]) {
    const x = s * 6.393;
    for (const z of [-0.341, 0.341]) {
      box(x, 1.004, z, 0.413, 0.087, 0.232, black);
      for (const dx of [-0.157, 0.157]) rod([x + dx, 1.021, z], [x + dx, 1.118, z], 0.031, steel, 6);
      for (let j = 0; j < 4; j++)
        rod([x, 1.146 + j * 0.244, z + 0.006], [x, 1.34 + j * 0.244, z + 0.006], 0.133, j % 2 ? amber : black);
    }
    for (let i = 0; i < 5; i++) {
      const px = s * (0.367 + i * 1.33);
      box(px, 6.893, 0.324, 0.066, 2.561, 0.128, steel);
      for (const y of [5.91, 7.854]) box(px, y, 0.11, 0.098, 0.113, 0.638, steel);
    }
    box(x, 0.475, 0, 0.861, 0.95, 0.87, pale, 0.069, 'concrete');
    for (const z of [-0.341, 0.341]) {
      rod([x, 0.941, z], [x, 8.091, z], 0.128, steel, 10);
      for (const y of [5.91, 7.854]) rod([0, y, z], [x, y, z], 0.089, steel);
    }
    for (let i = 0; i < 8; i++) {
      rod(
        [x, i * 0.887 + 0.927, i % 2 ? 0.341 : -0.341],
        [x, (i + 1) * 0.887 + 0.927, i % 2 ? -0.341 : 0.341],
        0.041,
        steel,
        6,
      );
      rod(
        [i * 0.795 * s, i % 2 ? 5.91 : 7.854, -0.341],
        [(i + 1) * 0.795 * s, i % 2 ? 7.854 : 5.91, -0.341],
        0.053,
        steel,
        6,
      );
    }
    box(s * 3.032, 6.893, 0.483, 5.924, 2.592, 0.192, steel, 0.079);
    const [english, urdu] = s < 0 ? left : right;
    sign(s * 3.032, 6.893, 0.591, 5.89, 2.551, (s < 0 ? '↖  ' : '↑  ') + english, urdu);
  }
  return finish();
}
function signal() {
  const { box, rod, finish } = kit();
  for (let j = 0; j < 6; j++)
    rod([-2.314, 0.8 + j * 0.19, 0], [-2.314, 0.99 + j * 0.19, 0], 0.11, j % 2 ? amber : black);
  box(-2.314, 1.37, -0.123, 0.257, 0.42, 0.152, steel, 0.032);
  for (let j = 0; j < 4; j++) box(-2.314, 1.287 + 0.048 * j, -0.202, 0.195, 0.017, 0.011, black);
  box(-2.314, 0.399, 0, 0.49, 0.798, 0.49, pale, 0.028, 'concrete');
  rod([-2.314, 0.69, 0], [-2.314, 6.978, 0], 0.105, steel, 9, 'body', 0.063);
  rod([-2.314, 5.312, 0], [0.51, 6.657, 0], 0.069, steel);
  rod([0.51, 6.657, 0], [2.315, 6.657, 0], 0.069, steel);
  for (const [x, y] of [
    [-2.314, 3.397],
    [0.499, 6.461],
    [2.316, 6.461],
  ]) {
    for (const delta of [-0.413, 0.413]) box(x, y + delta, 0.011, 0.195, 0.085, 0.142, steel);
    box(x, y, 0.162, 0.491, 1.336, 0.262, black, 0.065);
    for (let i = 0; i < 3; i++) {
      const h = y + 0.394 - i * 0.394;
      rod([x, h, 0.286], [x, h, 0.319], 0.18, 0x10141b, 20);
      for (let d = -1; d <= 1; d++) box(x, h + d * 0.074, 0.333, 0.205, 0.009, 0.005, 0x22282a);
      rod([x, h, 0.289], [x, h, 0.331], 0.161, [0x612620, 0x67582c, 0x21eb84][i], 18, i === 2 ? 'green' : 'body');
      box(x, h + 0.178, 0.417, 0.361, 0.044, 0.283, black, 0.019);
      for (const s of [-1, 1]) box(x + s * 0.169, h + 0.081, 0.387, 0.026, 0.209, 0.186, black);
    }
  }
  return finish();
}
function shelter() {
  const { box, rod, sign, finish } = kit();
  box(0, 0.117, 0, 6.28, 0.234, 2.62, pale, 0.055, 'concrete');
  for (let i = 0; i < 16; i++) box(0, 3.03 + i * 0.012 - 0.09, -1.11 + i * 0.144, 6.184, 0.038, 0.05, 0x475151);
  for (const x of [-2.91, 0, 2.91]) {
    box(x, 0.263, -0.716, 0.303, 0.063, 0.406, steel);
    box(x, 2.79, -0.064, 0.096, 0.106, 2.163, steel, 0, 'body', -0.083);
  }
  box(0, 2.946, 0, 6.252, 0.159, 2.463, black, 0.065, 'body', -0.083);
  for (const x of [-2.91, 0, 2.91]) {
    rod([x, 0.214, -0.794], [x, 2.866, -1.079], 0.074, black);
    rod([x, 0.217, -0.642], [x, 3.014, 1.043], 0.076, black);
  }
  for (let i = 0; i < 19; i++) box(0, 0.561 + i * 0.116, -0.794 - i * 0.013, 5.893, 0.059, 0.067, 0x805730);
  for (const s of [-1, 1]) {
    for (const offset of [-1.054, -0.361, 0.361, 1.054]) {
      const x = s * 1.447 + offset;
      rod([x, 0.711, -0.513], [x, 0.861, -0.524], 0.022, black);
      rod([x, 0.861, -0.524], [x, 0.861, -0.036], 0.022, black);
      rod([x, 0.861, -0.036], [x, 0.711, -0.036], 0.022, black);
    }
    for (let j = 0; j < 7; j++) box(s * 1.447, 0.719, -0.481 + j * 0.083, 2.297, 0.016, 0.057, 0xa6b1ab);
    for (const dx of [-0.826, 0.826]) box(s * 1.447 + dx, 0.454, -0.211, 0.078, 0.487, 0.413, black);
    box(s * 1.447, 0.678, -0.231, 2.316, 0.076, 0.591, steel, 0.029);
    box(s * 1.447, 1.057, -0.569, 2.316, 0.459, 0.062, steel, 0.029, 'body', -0.148);
  }
  box(-2.204, 1.817, -0.907, 0.982, 1.196, 0.088, black, 0.026);
  box(-2.204, 1.817, -0.857, 0.913, 1.122, 0.024, pale);
  for (let j = 0; j < 6; j++) {
    box(-2.32, 2.21 - j * 0.154, -0.841, 0.471, 0.029, 0.015, j % 2 ? 0x32545b : 0xa93f32);
  }
  box(0, 2.919, 1.221, 6.278, 0.484, 0.119, black);
  sign(0, 2.919, 1.293, 3.438, 0.474, 'BUS STOP', 'بس اسٹاپ', '#145381');
  return finish();
}
function transformer() {
  const { box, rod, finish } = kit();
  for (const s of [-1, 1]) {
    const x = s * 1.077;
    for (let i = 0; i < 5; i++)
      rod([x, 0.28 + i * 0.197, 0], [x, 0.477 + i * 0.197, 0], 0.193, i % 2 ? amber : black, 9);
    box(x, 1.804, 0.176, 0.333, 0.471, 0.082, 0x644b37, 0.018);
    box(x, 1.804, 0.223, 0.262, 0.293, 0.013, amber);
    rod([x, 3.88, 0.014], [s * 0.216, 5.106, 0.38], 0.048, steel);
    rod([x, 3.88, 0.014], [x, 5.106, 0.91], 0.048, steel);
    rod([x, 0, 0], [x, 11.078, 0], 0.189, pale, 9, 'concrete', 0.095);
    for (const h of [10.471, 9.308, 8.235]) {
      box(x, h, 0, 0.108, 0.094, 2.04, steel);
      for (const z of [-0.89, 0, 0.89]) {
        rod([x, h, z], [x, h + 0.29, z], 0.051, black);
        for (let i = 0; i < 3; i++)
          rod([x, h + 0.063 + i * 0.069, z], [x, h + 0.101 + i * 0.069, z], 0.094, 0x503628, 7);
      }
    }
    const a = s * 0.519;
    rod([a, 5.311, 0.41], [a, 6.936, 0.41], 0.43, 0x3d4844, 16);
    for (const h of [5.373, 6.909]) rod([a, h, 0.41], [a, h + 0.066, 0.41], 0.482, black, 16);
    for (let i = 0; i < 9; i++) box(a + (i - 4) * 0.095, 6.02, 0.873, 0.04, 1.034, 0.298, 0x58605d);
    for (const dx of [-0.212, 0, 0.212]) rod([a + dx, 6.959, 0.41], [a + dx, 7.239, 0.41], 0.054, 0x6b432e);
  }
  box(0, 5.176, 0.32, 2.661, 0.261, 1.32, steel);
  for (let i = 0; i < 15; i++) {
    const s = i % 2 ? 1 : -1,
      h = 8.48 + (i % 3) * 1.127;
    let last = [s * 1.077, h, (i % 3) * 0.885 - 0.885];
    for (let j = 1; j <= 8; j++) {
      const t = j / 8,
        ang = t * 6.28;
      const next =
        i < 9
          ? [
              s * (1.077 - 0.561 * t) + Math.sin(ang) * 0.208,
              h * (1 - t) + 7.192 * t - 1.2 * Math.sin(t * Math.PI),
              last[2] * (1 - 1 / (9 - j)) + 0.41 / (9 - j) + 0.087 * Math.sin(ang + i),
            ]
          : [
              s * (1.077 - 2.154 * t),
              h - 1.16 * Math.sin(t * Math.PI) + 0.126 * Math.sin(i + ang),
              0.693 * Math.cos(ang + i),
            ];
      rod(last, next, 0.023, black, 4);
      last = next;
    }
  }
  return finish();
}
export const street = {
  faizabad: entry(13.67, 8.1, 1.2, () => buildGantry()),
  gantry: entry(13.67, 8.1, 1.2, () => buildGantry(['Saddar', 'صدر'], ['Murree Road', 'مری روڈ'])),
  signal: entry(5.152, 7.14, 0.82, signal),
  shelter: entry(6.28, 3.17, 2.62, shelter),
  transformer: entry(2.67, 11.08, 2.15, transformer),
};
