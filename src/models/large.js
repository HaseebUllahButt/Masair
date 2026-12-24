import * as T from 'three';
import { vehicle, transport, tyre, trim, windowTint, silver, red, white, bus } from './vehicle.js';
const blue = 0x007584,
  green = 0x127549,
  amber = 0xffbb30,
  pink = 0xd82e65;
const motifs = [green, pink, amber, red, white, blue];
function truck(low) {
  const { box, quad, rod, geo, wheel, lights, finish } = vehicle(low, red);
  const b = (x, y, z, w, h, d, c, r = 0, key) => box(x, y, z, w, h, d, c, low ? 0 : r, key);
  b(0, 0.79, 0, 1.74, 0.33, 7.72, trim);
  for (const z of [-2.43, 2.87]) for (const s of [-1, 1]) wheel(s * 1.013, z, 0.529, 0.396);
  b(0, 1.22, -1.35, 2.46, 0.234, 5.73, blue, 0.062);
  b(0, 2.366, -1.35, 2.317, 2.13, 5.71, 0x924625, 0.081);
  b(0, 1.46, 2.06, 2.214, 1.02, 1.61, red, 0.168);
  b(0, 2.355, 2.06, 2.097, 0.873, 1.506, windowTint, 0.115, low ? 'body' : 'glass');
  b(0, 2.812, 2.06, 2.253, 0.185, 1.713, red, 0.074);
  b(0, 1.579, 3.332, 1.286, 0.827, 1.408, red, 0.223);
  b(0, 1.447, 4.027, 1.013, 0.534, 0.091, silver, 0.045);
  b(0, 1.447, 4.064, 0.908, 0.436, 0.064, trim, 0.032);
  b(0, 0.828, 4.032, 2.433, 0.235, 0.258, red, 0.056);
  b(0, 3.429, 2.19, 2.47, 1.035, 1.979, blue, 0.045);
  b(0, 2.356, 2.819, 0.052, 0.921, 0.064, red);
  if (low) {
    for (let i = -3; i <= 3; i++) b(i * 0.34, 3.86, 3.19, 0.349, 0.99 - 0.055 * i * i, 0.085, i % 2 ? green : red);
    for (let i = 0; i < 3; i++) b(0, 1.56 + 0.74 * i, -4.219, 2.34, 0.103, 0.032, motifs[i]);
  } else {
    rod([-0.51, 1.94, 2.133], [-0.51, 2.372, 2.15], 0.166, 0x48636c);
    rod([-0.51, 2.354, 2.153], [-0.51, 2.557, 2.15], 0.117, 0x945632);
    b(0, 0.812, 4.215, 0.477, 0.188, 0.034, white);
    b(0, 1.003, -4.229, 0.446, 0.177, 0.033, amber);
    for (let i = -2; i < 3; i++) b(i * 0.062, 0.813, 4.235, 0.038, 0.093, 0.017, trim);
    b(0, 2.038, 2.535, 1.97, 0.184, 0.458, trim);
    for (const s of [-1, 1]) b(s * 0.497, 2.14, 1.869, 0.596, 0.819, 0.219, tyre);
  }
  for (const s of [-1, 1]) {
    if (low) {
      b(s * 1.179, 2.323, -1.35, 0.061, 2.641, 5.707, blue);
      for (let i = 0; i < 7; i++) b(s * 1.232, 2.312, -3.759 + 0.8 * i, 0.054, 1.911, 0.671, i % 2 ? red : amber);
      b(s * 1.282, 2.386, -1.35, 0.053, 0.219, 5.707, green);
    }
    b(s * 0.878, 1.31, 3.344, 0.691, 0.444, 1.217, red, 0.171);
    b(s * 1.072, 2.337, 2.697, 0.084, 0.851, 0.108, red);
    b(s * 1.075, 2.337, 1.626, 0.084, 0.851, 0.112, red);
    lights(s * 0.828, 1.334, 3.941, 0.251, 0.246);
    lights(s * 0.948, 0.946, -4.201, 0.218, 0.133, true);
    if (!low) {
      rod([s * 1.018, 2.47, 2.6], [s * 1.37, 2.539, 2.47], 0.022, silver);
      b(s * 1.373, 2.442, 2.461, 0.117, 0.334, 0.174, trim);
      rod([s * 0.827, 1.332, 3.925], [s * 0.827, 1.332, 3.963], 0.198, silver, 16);
      b(s * 1.174, 2.3, -1.35, 0.056, 2.016, 5.69, amber);
      for (let i = 0; i < 7; i++) {
        const z = -3.759 + 0.8 * i;
        b(s * 1.208, 2.29, z, 0.049, 1.77, 0.726, blue);
        for (let j = 0; j < 2; j++) {
          const y = 1.89 + 0.788 * j;
          b(s * 1.241, y, z, 0.026, 0.707, 0.679, red);
          for (let a = 0; a < 4; a++) {
            const x = s * (1.255 + 0.006 * a),
              r = 0.328 - 0.085 * a;
            quad([x, y, z + r], [x, y + r, z], [x, y, z - r], [x, y - r, z], [amber, green, white, pink][a]);
          }
        }
      }
      b(s * 1.205, 3.523, -0.44, 0.081, 0.731, 7.561, blue);
      for (let i = 0; i < 5; i++) b(s * 1.254, 3.214 + 0.152 * i, -0.44, 0.039, 0.079, 7.561, motifs[i]);
      for (let i = 0; i < 8; i++)
        rod(
          [s * 1.145, 1.193, -4.156 + 0.231 * i],
          [s * 1.145, 0.77, -4.156 + 0.231 * i],
          0.016,
          i % 2 ? amber : silver,
          5,
        );
    }
  }
  if (!low) {
    for (let j = 0; j < 5; j++) b(0, 1.267 + j * 0.091, 4.102, 0.917, 0.021, 0.024, silver);
    for (let j = 0; j < 3; j++) b(0, 1.467 + 0.891 * j, -4.218, 2.298, 0.144, 0.037, amber);
    for (let i = -8; i <= 8; i++) {
      const x = i * 0.14,
        top = 4.395 - 0.386 * x * x;
      b(x, (top + 3.18) / 2, 3.164, 0.14, top - 3.18, 0.125, red);
      for (let j = 0; j < 4; j++) {
        const h = top - 0.152 * j;
        quad(
          [x - 0.069, h, 3.249],
          [x, h + 0.076, 3.249],
          [x + 0.069, h, 3.249],
          [x, h - 0.076, 3.249],
          motifs[(j + Math.abs(i)) % 6],
        );
      }
      b(x, 0.823, 4.168, 0.092, 0.093, 0.038, i % 2 ? white : green);
      rod([x, 0.692, 4.069], [x, 0.468 + 0.105 * x * x, 4.069], 0.019, i % 2 ? amber : silver, 5);
    }
    for (let i = -1; i <= 1; i++)
      for (let j = 0; j < 3; j++) {
        const radius = 0.368 - 0.118 * j;
        box(
          0.712 * i,
          2.331,
          -4.267 - 0.022 * j,
          radius * 1.41,
          radius * 1.41,
          0.028,
          [red, blue, amber][j],
          0,
          'body',
          0,
          0,
          0.785,
        );
        geo(
          new T.CircleGeometry(radius, 12).translate(0.641 * i, 3.524, 3.285 + j * 0.038),
          [green, amber, pink][j],
        );
      }
  }
  return finish();
}
export const large = {
  bedford: transport(2.54, 4.43, 8.43, truck, red, 'bedford'),
  coach: transport(2.56, 3.93, 12, (low) => bus(low, true), 0xe5e6e0, 'coach'),
};
