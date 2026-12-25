import * as T from 'three';
import { vehicle, transport, tyre, trim, windowTint, silver, white, red } from './vehicle.js';
const saffron = 0xe9a730,
  teal = 0x187771;
export const bikes = {
  cd70: transport(0.72, 1.68, 1.9, (low) => bike(low, 'cd70'), 0x16171b, 'cd70'),
  delivery: transport(0.72, 1.68, 1.9, (low) => bike(low, 'delivery'), 0x16171b, 'delivery'),
  cg125: transport(0.76, 1.72, 1.94, (low) => bike(low, 'cg125'), red, 'cg125'),
  qingqi: transport(1.43, 1.86, 3.14, (low) => bike(low, 'qingqi'), teal, 'qingqi'),
  auto: transport(1.37, 1.83, 2.72, (low) => bike(low, 'auto'), saffron, 'auto'),
};
function bike(low, id) {
  const {
    box: rawBox,
    wheel,
    lights,
    finish,
    rod,
    geo,
    quad,
  } = vehicle(low, { cd70: 0x16171b, delivery: 0x16171b, cg125: red, qingqi: teal, auto: saffron }[id]);
  const box = (x, y, z, w, h, d, c, r = 0, ...rest) => rawBox(x, y, z, w, h, d, c, low ? 0 : r, ...rest);
  const auto = id === 'auto',
    three = auto || id === 'qingqi',
    cg = id === 'cg125';
  const dz = three ? (auto ? 0.32 : 0.63) : 0;
  const paint = cg || three ? red : 0x16171b;
  const ball = (x, y, z, w, h, d, col) =>
    geo(new T.SphereGeometry(1, low ? 5 : 9, low ? 3 : 7).scale(w, h, d).translate(x, y, z), col);
  const bar = (x, y, z, x2, y2, z2, r, c, n = 8, r2 = r) =>
    rod([x, y, z], [x2, y2, z2], r, c, low ? 4 : n, undefined, r2);
  const front = dz + 0.64,
    r = auto ? 0.264 : 0.314;
  wheel(0, front, r, auto ? 0.128 : 0.081, !auto);
  if (!three) wheel(0, -0.597, r, 0.091, true);
  if (!auto) {
    box(0, 0.739, dz - 0.292, 0.281, 0.131, three ? 0.38 : 0.82, tyre, low ? 0 : 0.06);
    box(0, 0.735, dz + 0.193, 0.285, cg ? 0.265 : 0.224, 0.432, paint, low ? 0 : 0.107, 'body', -0.062);
    box(0, 0.572, dz - 0.121, 0.237, 0.186, 0.303, paint, low ? 0 : 0.052);
    box(0, 0.415, dz + 0.09, 0.241, 0.223, 0.259, silver, low ? 0 : 0.051);
    if (!low) bar(-0.128, 0.403, dz + 0.031, 0.128, 0.403, dz + 0.031, 0.096, 0x999896, 16);
    if (!low) for (let i = 0; i < 6; i++) box(0, 0.491 + i * 0.021, dz + 0.183, 0.214, 0.011, 0.162, trim);
    for (const s of [-1, 1]) {
      bar(s * 0.097, 0.339, dz - 0.59, s * 0.097, 0.325, dz + 0.14, 0.028, trim);
      bar(s * 0.074, 0.315, front, s * 0.074, 0.955, dz + 0.362, 0.023, silver);
      bar(s * 0.06, 0.923, dz + 0.369, s * 0.317, 1.004, dz + 0.25, 0.016, silver);
      if (!low) {
        bar(s * 0.312, 1, dz + 0.246, s * 0.385, 1.22, dz + 0.319, 0.008, trim);
        ball(s * 0.385, 1.22, dz + 0.319, 0.061, 0.049, 0.027, trim);
        for (let j = 0; j < 3; j++)
          bar(
            s * 0.14,
            0.697 + j * 0.029,
            dz + 0.056,
            s * 0.14,
            0.765 + j * 0.019,
            dz + 0.31,
            0.009,
            [teal, saffron, white][j],
          );
      }
      if (!three && !low) bar(s * 0.114, 0.327, -0.605, s * 0.114, 0.679, -0.404, 0.026, silver);
    }
    if (!low) bar(0.155, 0.264, dz - 0.732, 0.155, 0.311, dz + 0.04, 0.056, silver, 12, 0.033);
    if (!low && cg) box(0, 0.907, dz + 0.439, 0.212, 0.169, 0.163, trim, 0.026);
    else if (!low) bar(0, 0.895, dz + 0.381, 0, 0.895, dz + 0.507, 0.098, trim, 12);
    lights(0, 0.903, dz + 0.508, 0.168, 0.119);
    if (!three) lights(0, 0.677, -0.784, 0.164, 0.083, true);
    if (!low)
      for (const z of three ? [front] : [front, -0.597]) {
        const arc = new T.TorusGeometry(0.351, 0.043, 5, 15, 1.93);
        geo(
          arc
            .rotateZ(0.632)
            .rotateY(Math.PI / 2)
            .translate(0, 0.309, z),
          three ? red : silver,
        );
      }
  }
  if (id === 'delivery') {
    // Insulated bag on the pillion, with a bright lid, straps and reflective tape.
    const pink = 0xd11960;
    box(0, 1.044, -0.596, 0.516, 0.481, 0.464, pink, 0.028);
    box(0, 1.29, -0.596, 0.534, 0.065, 0.485, 0xf04285, 0.014);
    box(0, 1.251, -0.596, 0.524, 0.018, 0.47, trim);
    box(0, 0.911, -0.596, 0.52, 0.035, 0.471, white);
    if (!low) {
      box(0, 1.331, -0.596, 0.166, 0.022, 0.044, trim);
      for (const s of [-1, 1]) {
        box(s * 0.179, 1.043, -0.834, 0.03, 0.456, 0.009, 0x7c193d);
        box(s * 0.264, 1.042, -0.578, 0.012, 0.443, 0.033, 0x7c193d);
        bar(s * 0.174, 0.819, -0.67, s * 0.117, 0.709, -0.684, 0.013, trim, 5);
        box(s * 0.078, 1.104, -0.832, 0.147, 0.037, 0.007, white, 0, 'body', 0, 0, s * 0.486);
      }
    }
  }
  // Rider in a long shirt with bent arms and knees.
  const cloth = cg ? 0x5e788e : three ? 0xd0b391 : 0xd1d0bb,
    skin = 0x925933;
  const seat = auto ? 0.765 : 0.82;
  const z = auto ? 0.36 : dz - 0.14;
  bar(0, seat, z, 0, seat + 0.458, z + 0.088, 0.154, cloth, 12, 0.181);
  ball(0, seat + 0.476, z + 0.079, 0.217, 0.132, 0.144, cloth);
  if (!low) {
    bar(0, seat + 0.534, z + 0.098, 0, seat + 0.591, z + 0.105, 0.107, cloth, 10, 0.09);
    for (const s of [-1, 1]) {
      bar(s * 0.167, seat + 0.47, z + 0.05, s * 0.208, seat + 0.393, z + 0.102, 0.065, cloth);
      ball(s * 0.183, seat - (auto ? 0.114 : 0.178), z + 0.32, 0.08, 0.08, 0.08, cloth);
    }
  }
  bar(0, seat + 0.516, z + 0.084, 0, seat + 0.659, z + 0.112, 0.073, skin);
  ball(0, seat + 0.722, z + 0.13, 0.1, 0.141, 0.119, skin);
  ball(0, seat + 0.77, z + 0.106, 0.108, 0.109, 0.119, tyre);
  if (!three) {
    ball(0, seat + 0.752, z + 0.112, 0.148, 0.164, 0.164, id === 'delivery' ? 0xd11960 : cg ? trim : 0x58221f);
    if (!low) {
      const band = new T.TorusGeometry(0.143, 0.009, 5, 18);
      geo(
        band
          .rotateX(Math.PI / 2)
          .scale(1, 1, 1.14)
          .translate(0, seat + 0.784, z + 0.116),
        silver,
      );
      box(0, seat + 0.713, z - 0.046, 0.079, 0.024, 0.013, red);
      for (const s of [-1, 1])
        bar(s * 0.126, seat + 0.748, z + 0.148, s * 0.153, seat + 0.748, z + 0.148, 0.026, tyre);
    }
    ball(0, seat + 0.745, z + 0.178, 0.144, 0.084, 0.134, windowTint);
  }
  for (const s of [-1, 1]) {
    bar(s * 0.093, seat + 0.04, z, s * 0.182, seat - (auto ? 0.114 : 0.178), z + 0.32, 0.105, cloth, 10, 0.079);
    bar(
      s * 0.182,
      seat - (auto ? 0.114 : 0.178),
      z + 0.32,
      s * 0.162,
      seat - (auto ? 0.256 : 0.454),
      z + 0.155,
      0.08,
      cloth,
      10,
      0.058,
    );
    ball(s * 0.158, seat - (auto ? 0.275 : 0.48), z + 0.2, 0.066, 0.045, 0.134, tyre);
    bar(s * 0.163, seat + 0.478, z + 0.083, s * 0.245, seat + 0.26, z + 0.193, 0.073, cloth, 8, 0.054);
    bar(s * 0.245, seat + 0.26, z + 0.193, s * 0.29, seat + 0.187, z + 0.39, 0.053, cloth, 8, 0.04);
    ball(s * 0.29, seat + 0.187, z + 0.39, 0.047, 0.048, 0.063, skin);
  }
  // Silencer tip, chrome luggage rail, springs, rear plate and hand-painted tank flashes.
  if (!low) {
    const plate = three ? (auto ? -1.393 : -1.586) : -0.812;
    box(0, 0.518, plate, 0.244, 0.109, 0.017, 0xede5c7);
    for (let i = 0; i < 5; i++) box(-0.071 + i * 0.036, 0.518, plate - 0.011, 0.019, 0.046, 0.008, trim);
    if (!auto) {
      bar(0.155, 0.264, dz - 0.752, 0.155, 0.264, dz - 0.731, 0.038, tyre, 10);
      for (const s of [-1, 1]) {
        if (!three) {
          bar(s * 0.117, 0.702, -0.468, s * 0.117, 0.718, -0.813, 0.012, silver, 6);
          for (let j = 0; j < 6; j++)
            bar(
              s * 0.114,
              0.362 + j * 0.041,
              -0.582 + j * 0.023,
              s * 0.114,
              0.372 + j * 0.041,
              -0.576 + j * 0.023,
              0.034,
              trim,
              5,
            );
        }
        for (let j = 0; j < 3; j++) {
          const x = s * 0.144,
            z = dz + 0.087 + j * 0.051;
          quad(
            [x, 0.695, z],
            [x, 0.804, z + 0.089],
            [x, 0.799, z + 0.119],
            [x, 0.69, z + 0.044],
            [saffron, teal, white][j],
          );
        }
      }
      if (!three) bar(-0.117, 0.718, -0.813, 0.117, 0.718, -0.813, 0.012, silver);
    }
  }
  if (three) {
    const back = auto ? -1.33 : -1.52,
      end = auto ? 0.94 : 0.14,
      d = end - back,
      m = (end + back) / 2;
    const base = auto ? saffron : teal;
    if (!low) {
      for (const s of [-1, 1]) {
        const x = 0.689 * s;
        for (let i = 0; i < 6; i++) {
          const z = back + 0.079 + i * 0.131;
          for (let j = 0; j < 3; j++) {
            const a = 0.059 - j * 0.017;
            quad(
              [x + s * j * 0.002, 0.931, z - a],
              [x + s * j * 0.002, 0.931 + a, z],
              [x + s * j * 0.002, 0.931, z + a],
              [x + s * j * 0.002, 0.931 - a, z],
              [red, white, teal][j],
            );
          }
        }
        for (let i = 0; i < 9; i++) {
          const x = s * (0.041 + i * 0.071);
          bar(x, 1.703, back - 0.054, x, 1.642 + (i % 2) * 0.034, back - 0.054, 0.018, i % 2 ? red : saffron, 4);
        }
        bar(0.645 * s, 0.445, back, 0.645 * s, 1.711, back, 0.017, silver);
      }
      for (let i = -2; i <= 2; i++)
        for (let j = 0; j < 4; j++) {
          const x = i * 0.236,
            y = 1.053,
            a = 0.114 - 0.025 * j,
            z = back - 0.044 - 0.002 * j;
          quad([x - a, y, z], [x, y + a, z], [x + a, y, z], [x, y - a, z], [saffron, red, white, teal][j]);
        }
    }
    box(0, 0.39, m, 1.32, 0.134, d, base, low ? 0 : 0.042);
    box(0, 1.767, m, 1.377, 0.137, d + 0.112, auto ? 0x473731 : saffron, low ? 0 : 0.063);
    box(0, 1.09, back, 1.33, 1.33, 0.063, auto ? 0x543f34 : teal);
    box(0, 0.63, back + 0.278, 1.29, 0.22, 0.486, trim, 0.036);
    box(0, 0.918, back + 0.09, 1.23, 0.48, 0.112, tyre, 0.036);
    if (auto) {
      box(0, 0.59, 0.32, 0.29, 0.25, 0.41, tyre, 0.056);
      bar(0, 0.264, 0.959, 0, 0.94, 0.762, 0.049, trim);
      box(0, 0.773, 0.956, 1.306, 0.714, 0.225, 0x643e2d, 0.088);
      box(0, 1.078, 0.99, 1.286, 0.21, 0.192, saffron, 0.068);
      box(0, 1.416, 0.953, 1.245, 0.582, 0.031, windowTint, 0, low ? 'body' : 'glass', -0.185);
      box(0, 0.588, 1.141, 0.312, 0.102, 0.425, tyre, 0.046);
      box(0, 1.334, back - 0.038, 0.76, 0.308, 0.026, windowTint);
      bar(-0.344, 0.947, 0.748, 0.344, 0.947, 0.748, 0.026, trim);
      lights(0, 0.841, 1.078, 0.28, 0.163);
    }
    for (const s of [-1, 1]) {
      wheel(s * 0.615, back + 0.49, 0.247, 0.135);
      lights(s * 0.519, 0.557, back - 0.045, 0.094, 0.163, true);
      bar(s * 0.632, 0.401, end, s * 0.632, 1.749, end - 0.1, 0.028, base);
      box(s * 0.651, 0.754, back + 0.417, 0.055, 0.534, 0.842, base);
      if (auto) box(s * 0.651, 1.298, back + 0.39, 0.064, 0.816, 0.82, 0x493a34);
      if (!low)
        for (let j = 0; j < 8; j++) {
          box(s * 0.676, 0.594 + j * 0.038, back + 0.417, 0.024, 0.022, 0.824, [saffron, red, white, teal][j % 4]);
          if (s > 0)
            box(0, 0.472 + j * 0.058, back - 0.041, 1.22, 0.028, 0.021, [red, saffron, white, teal][j % 4]);
          if (!auto) box(s * 0.646, 1.331, back + j * 0.204, 0.033, 0.783, 0.027, silver);
        }
    }
  }
  const g = finish();
  if (auto)
    for (const mesh of g.children) {
      if (mesh.name.startsWith('wheel')) continue;
      const { position: p } = mesh.geometry.attributes;
      for (let i = 0; i < p.count; i++) {
        const x = p.getX(i),
          z = p.getZ(i),
          y = p.getY(i);
        if (z > 0.85) p.setZ(i, z - 0.146 * x * x);
        if (y > 1.52) p.setY(i, y + 0.101 * (0.47 - x * x));
      }
      mesh.geometry.computeVertexNormals();
    }
  return g;
}
