import { vehicle, transport, tyre, trim, windowTint, silver, white } from './vehicle.js';

// Width, height, length, paint, tyre radius, wheelbase, belt line,
// windscreen base, roof front, rear window base and roof back (z).
const types = {
  mehran: [1.405, 1.41, 3.3, 0xb4bfbe, 0.267, 2.175, 0.864, 0.79, 0.33, -1.62, -1.36],
  alto: [1.475, 1.49, 3.395, white, 0.278, 2.46, 0.91, 0.94, 0.32, -1.65, -1.4],
  corolla: [1.775, 1.475, 4.62, 0xb4bbc1, 0.313, 2.7, 0.967, 1.12, 0.35, -1.77, -0.97],
  city: [1.748, 1.49, 4.44, 0x94212c, 0.305, 2.6, 0.994, 1.09, 0.32, -1.65, -0.86],
  bolan: [1.395, 1.845, 3.255, 0xf2e9d9, 0.272, 1.84, 1.05, 1.59, 1.29, -1.6, -1.52],
  ravi: [1.395, 1.65, 3.23, 0xdadfdc, 0.272, 1.84, 1.018, 1.58, 1.28, 0.21, 0.23],
  hiace: [1.88, 2.285, 5.38, 0xd4d4ce, 0.35, 3.11, 1.24, 2.62, 2.03, -2.61, -2.52],
};
export const cars = Object.fromEntries(
  Object.entries(types).map(([id, d]) => [id, transport(...d.slice(0, 3), (low) => car(id, d, low))]),
);

function car(id, [width, h, length, c, r, base, y, f, tf, b, tb], low) {
  const { wheel, lights, box, quad, rod, finish } = vehicle(low);
  const van = ['ravi', 'bolan', 'hiace'].includes(id),
    flat = id === 'mehran' || van;
  const pickup = id === 'ravi',
    sedan = id === 'city' || id === 'corolla';
  const w = width / 2,
    l = length / 2,
    t = w * (van ? 0.93 : flat ? 0.87 : 0.807);
  const front = base / 2 + (van ? 0.12 : sedan ? 0.08 : 0),
    rear = front - base;
  const roof = h - (van ? 0.116 : flat ? 0.054 : 0.09);
  function ring(x, y, z0, z1, ch) {
    return [
      [-x + ch, y, z1],
      [x - ch, y, z1],
      [x, y, z1 - ch],
      [x, y, z0 + ch],
      [x - ch, y, z0],
      [-x + ch, y, z0],
      [-x, y, z0 + ch],
      [-x, y, z1 - ch],
    ];
  }
  function join(a, b, c, key) {
    a.forEach((p, i) => quad(p, a[(i + 1) % 8], b[(i + 1) % 8], b[i], c, key));
  }
  function lid(a, col) {
    for (const [i, j, k, m] of [
      [0, 1, 2, 7],
      [7, 2, 3, 6],
      [6, 3, 4, 5],
    ])
      quad(a[i], a[j], a[k], a[m], col);
  }
  const ch = flat ? 0.068 : 0.153;
  const sill = r * 2 + 0.044;
  const middle = ring(w, sill, -l + 0.045, l - 0.048, ch);
  const edge = ring(w * 0.972, y - (van ? 0.035 : 0.135), -l + 0.063, l - 0.09, ch);
  const shoulder = ring(w * 0.956, y, -l + 0.103, l - 0.111, ch);
  if (!van)
    for (const p of [...edge, ...shoulder]) {
      if (p[2] > 0) p[1] -= id === 'alto' ? 0.095 : 0.068;
      if (p[2] < 0 && sedan) p[1] += 0.038;
    }
  join(shoulder, ring(w * 0.955, y, b, f, 0.064), c);
  join(middle, edge, c);
  join(edge, shoulder, c);
  const belt = ring(w * 0.955, y, b, f, 0.064),
    rim = ring(t, roof, tb, tf, 0.073);
  join(belt, rim, low ? windowTint : 0x456977, low ? 'body' : 'glass');
  lid(belt, trim);
  const top = ring(t * 0.94, h, tb + 0.057, tf - 0.064, 0.08);
  join(rim, top, c);
  lid(top, c);
  box(0, 0.38, 0, width - 0.37, 0.36, length - 0.26, trim);
  for (const s of [-1, 1]) {
    const x = s * w;
    const end = s > 0 ? l - 0.048 : -l + 0.045;
    box(0, 0.393, end * 0.963, width - 0.07, 0.33, 0.18, flat && id !== 'hiace' ? trim : c, low ? 0 : 0.069);
    box(0, 0.4, end + s * 0.048, 0.383, 0.133, 0.023, 0xe2dfc6);
    if (!low) {
      box(-0.15, 0.4, end + s * 0.062, 0.072, 0.13, 0.009, 0x336947);
      for (let i = 0; i < 5; i++) box(0.019 + i * 0.039 - 0.098, 0.404, end + s * 0.062, 0.021, 0.061, 0.01, trim);
    }
    const lightH = id === 'alto' ? 0.239 : flat ? 0.156 : 0.122;
    lights(s * w * 0.694, van ? y - 0.235 : sill + 0.059, l - 0.073, w * 0.432, lightH, false, -0.087);
    const tall = van && !pickup;
    lights(
      s * w * 0.72,
      pickup ? 0.39 : tall ? 1 : y - 0.133,
      -l + 0.067,
      tall ? 0.14 : w * 0.426,
      tall ? 0.49 : 0.152,
      true,
    );
    if (!low) {
      box(s * w * 0.85, van ? y - 0.23 : sill + 0.061, l - 0.047, 0.066, 0.089, 0.04, 0xe89128, 0.013);
      box(
        s * w * 0.72,
        pickup ? 0.42 : tall ? 1 : y - 0.129,
        -l + 0.029,
        tall ? 0.125 : w * 0.39,
        0.038,
        0.016,
        0xd3c3a7,
      );
      box(s * (w + 0.066), y + 0.054, f - 0.17, 0.176, 0.095, 0.13, flat ? trim : c, 0.041);
      box(s * (w + 0.066), y + 0.054, f - 0.233, 0.125, 0.059, 0.012, silver);
      for (const [z, q] of [
        [b, tb],
        [f, tf],
      ])
        rod(
          [s * (w * 0.955 - 0.031), y, z - 0.032 * Math.sign(z)],
          [s * (t - 0.034), roof, q - 0.03 * Math.sign(q)],
          sedan && z < 0 ? 0.073 : 0.048,
          c,
          6,
        );
      const count = pickup ? 1 : van ? 3 : 2;
      for (let i = 0; i < count; i++) {
        const u = i / count,
          v = (i + 1) / count;
        const z = f + (b - f) * v,
          q = tf + (tb - tf) * v;
        if (i < count - 1) rod([s * w * 0.958, y, z], [s * t, roof, q], 0.044, trim, 5);
        if (i < 2) {
          const door = (z + q) * 0.5;
          box(s * w, y - 0.166, door + 0.166, 0.032, 0.037, 0.15, flat ? trim : silver, 0.012);
          if (door > rear + 0.33) box(s * w, 0.5 * y + 0.29, door, 0.009, y - 0.58, 0.013, trim);
          const seat = tf + (tb - tf) * (u + 0.34 / count);
          box(x * 0.47, y - 0.028, seat, w * 0.62, 0.55, 0.142, trim, 0.065, 'body', -0.11);
          box(x * 0.47, y + 0.286, seat - 0.028, 0.25, 0.17, 0.133, trim, 0.05);
        }
      }
      rod([x * 0.958, y, b], [x * 0.958, y, f], 0.018, trim, 5);
      box(x, sill + 0.022, 0, 0.012, 0.027, length - 0.36, flat ? trim : silver);
    }
    let start = -l + 0.045 + ch;
    for (const z of [rear, front]) {
      wheel(x - s * 0.065, z, r, 0.17);
      const rad = r + 0.025;
      box(
        x * 0.909,
        (sill + 0.213) / 2,
        (start + z - rad) / 2,
        0.18,
        sill - 0.21,
        z - rad - start,
        c,
        low ? 0 : 0.022,
      );
      start = z + rad;
      {
        const segments = low ? 5 : 10;
        for (let i = 0; i < segments; i++) {
          const point = (j) => [
            x,
            r + rad * Math.sin((j * Math.PI) / segments),
            z + rad * Math.cos((j * Math.PI) / segments),
          ];
          const a = point(i),
            b = point(i + 1);
          quad(a, b, [x, sill, b[2]], [x, sill, a[2]], c);
          if (!low) rod(a, b, 0.013, flat ? trim : c, 5);
        }
      }
    }
    box(
      x * 0.909,
      (sill + 0.213) / 2,
      (start + l - 0.048 - ch) / 2,
      0.18,
      sill - 0.21,
      l - 0.048 - ch - start,
      c,
      low ? 0 : 0.025,
    );
  }
  if (!low) {
    if (!pickup) box(0, van ? 0.82 : y - 0.141, -l + 0.043, 0.41, 0.156, 0.034, 0xe2dfc6, 0.015);
    if (!pickup) box(0, van ? 0.938 : y - 0.04, -l + 0.043, width * 0.59, 0.028, 0.037, silver);
    for (const side of [-1, 1]) {
      if (sedan || id === 'alto') {
        const z = l - 0.067;
        quad(
          [side * w * 0.55, sill, z],
          [side * w * 0.918, sill, z + 0.012],
          [side * w * 0.98, sill + 0.147, z - 0.26],
          [side * w * 0.74, sill + 0.124, z - 0.053],
          0xf5edcc,
          'headlights',
        );
        quad(
          [side * w * 0.57, y - 0.2, -z],
          [side * w * 0.935, y - 0.2, -z],
          [side * w * 0.99, y - 0.077, -z + 0.31],
          [side * w * 0.57, y - 0.057, -z],
          0xd82a2b,
          'taillights',
        );
        box(side * w * 0.746, 0.364, l - 0.006, 0.21, 0.081, 0.031, tyre, 0.014);
        box(side * w * 0.746, 0.363, l + 0.011, 0.081, 0.032, 0.016, silver);
      }
      if (id === 'hiace' || id === 'bolan') box(w * side, y - 0.22, -0.64, 0.028, 0.036, 0.97, silver);
      rod([side * w * 0.85, y + 0.03, f - 0.054], [side * w * 0.064, y + 0.068, f - 0.078], 0.012, tyre, 5);
      if (!flat) rod([side * w * 0.56, sill + 0.076, l - 0.122], [side * w * 0.674, y, f], 0.009, silver, 4);
    }
  }
  const grilleY = van ? y - 0.238 : sill + 0.066;
  box(0, grilleY, l - 0.045, w * 0.907, 0.165, 0.052, trim);
  box(0, 0.324, l + 0.003, w * 0.93, 0.11, 0.023, tyre);
  if (!low)
    for (let i = 0; i < 4; i++)
      box(
        0,
        grilleY + 0.066 - i * 0.043,
        l - 0.016,
        w * 0.887,
        i === 0 ? 0.024 : 0.009,
        0.009,
        sedan || i === 0 ? silver : 0x616360,
      );
  if (pickup) {
    box(0, y + 0.02, -0.682, width - 0.15, 0.038, 1.69, 0x87898a);
    for (const s of [-1, 1]) box(s * (w - 0.042), y + 0.105, -0.7, 0.064, 0.215, 1.8, c);
    box(0, y + 0.105, -l + 0.042, width, 0.215, 0.074, c);
    for (let j = 0; j < 6; j++) box(0, 1.12 + j * 0.085, 0.16, width - 0.1, 0.031, 0.031, trim);
  }
  const group = finish();
  // Pull back the corners and crown the roof. Leave wheels circular.
  for (const mesh of group.children) {
    if (mesh.name.startsWith('wheel')) continue;
    const g = mesh.geometry,
      p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i),
        u = Math.min(1, Math.abs(x / w)),
        v = p.getY(i),
        z = p.getZ(i);
      const nearEnd = Math.max(0, 1 - (l - Math.abs(z)) / (van ? 0.24 : 0.52));
      const roofBlend = Math.max(0, (v - y) / (h - y));
      const push = Math.min(0.98, nearEnd) * u * u * (flat ? 0.043 : id === 'alto' ? 0.119 : sedan ? 0.14 : 0.087);
      p.setZ(i, z - Math.sign(z) * push);
      p.setX(i, x * (1 - (flat ? 0.012 : 0.049) * nearEnd));
      const slope = sedan ? (id === 'city' ? 0.052 : 0.032) : id === 'alto' ? 0.048 : 0;
      const beltBlend = Math.min(1, Math.max(0, (v - sill + 0.135) / 0.32));
      p.setY(i, v - (flat ? 0.027 : 0.067) * u * u * roofBlend - slope * z * beltBlend * (1 - roofBlend));
    }
    g.computeVertexNormals();
  }
  return group;
}
