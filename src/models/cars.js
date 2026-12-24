import * as T from 'three';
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
  Object.entries(types).map(([id, d]) => [id, transport(...d.slice(0, 3), (low) => car(id, d, low), d[3], id)]),
);

function car(id, [width, h, length, c, r, base, y, f, tf, b, tb], low) {
  const { wheel, lights, box, quad, rod, geo, finish } = vehicle(low, c);
  const van = h > 1.6,
    pickup = id === 'ravi',
    sedan = length > 4 && !van,
    alto = id === 'alto',
    flat = van || id === 'mehran';
  const w = width / 2,
    l = length / 2,
    sill = r * 2 + 0.069;
  const front = base / 2 + (van ? 0.12 : sedan ? 0.08 : 0),
    rear = front - base;
  const sides = [-1, 1],
    segments = low ? 2 : 8;
  // Share vertices within a curved panel so the final bend gives a continuous
  // highlight. Separate grids keep hard edges around trim, lamps and seams.
  function panel(fn, u, v, paint, key) {
    const grid = new T.PlaneGeometry(1, 1, u, v);
    const { position, uv } = grid.attributes;
    for (let i = 0; i < position.count; i++) {
      position.setXYZ(i, ...fn(uv.getX(i), uv.getY(i)));
    }
    grid.computeVertexNormals();
    geo(grid, paint, key);
  }
  const tint = low ? windowTint : 0x495d65,
    glazing = low ? 'body' : 'glass';
  const slope = sedan ? (id === 'city' ? 0.054 : 0.032) : alto ? 0.048 : 0;
  const belt = (z) => y - slope * z;
  const glassWidth = (v) => w * (0.954 - (van ? 0.038 : flat ? 0.094 : 0.165) * v ** 1.4);
  const edgeHeight = (z, v) =>
    belt(z) * (1 - v) +
    (h - (van ? 0.126 : flat ? 0.071 : 0.113)) * v +
    (flat ? 0.006 : 0.029) * Math.sin(v * Math.PI);
  const corner = flat ? 0.081 : 0.145;
  const lampHeight = van ? y - 0.234 : alto ? 0.699 : sill + 0.068;
  // Separate belt, wheel openings and wraparound bumpers.
  for (const s of sides) {
    const x = w * s;
    let start = -l + corner;
    const skirt = (a, b) =>
      panel((u, v) => [x, 0.201 + (sill - 0.201) * v, a + (b - a) * u], low ? 1 : 4, low ? 1 : 3, c);
    for (const z of [rear, front]) {
      const rad = r + 0.031;
      wheel(x - s * 0.078, z, r, 0.172);
      skirt(start, z - rad);
      start = z + rad;
      const arc = (u, d) => [
        x + s * d * 0.23,
        r + (rad + d) * Math.sin(u * Math.PI),
        z - (rad + d) * Math.cos(u * Math.PI),
      ];
      panel((u, v) => (v ? [x, sill, arc(u, 0)[2]] : arc(u, 0)), low ? 5 : 14, 1, c);
      if (!low) {
        panel((u, v) => arc(u, 0.017 * v), 14, 1, flat ? 0x62615e : 0x727274);
        panel(
          (u, v) => {
            let p = arc(u, 0);
            p[0] -= s * v * 0.18;
            return p;
          },
          14,
          1,
          tyre,
        );
      }
    }
    skirt(start, l - corner);
    const side = (u, v) => {
      const z = (2 * u - 1) * (l - corner);
      return [x * (1 - 0.046 * v ** 3), sill + (belt(z) - sill) * v, z];
    };
    panel(side, low ? 1 : 4, low ? 1 : 4, c);
    const bumper = (u, v) => [
      w * (2 * u - 1),
      0.201 + (belt(s * (l - corner)) - 0.201) * v,
      s * (l - corner * (2 * u - 1) ** 8),
    ];
    panel(bumper, segments, low ? 1 : 3, c);
    if (!low) {
      panel(
        (u, v) => [
          w * (2 * u - 1),
          0.207 + v * (flat ? 0.233 : 0.173),
          s * (l + 0.028 * Math.sin(v * Math.PI) - corner * (2 * u - 1) ** 8),
        ],
        10,
        4,
        flat && id !== 'hiace' ? trim : c,
      );
      panel(
        (u, v) => [w * (2 * u - 1), 0.241 + v * 0.034, s * (l + 0.026 - corner * (2 * u - 1) ** 8)],
        10,
        1,
        trim,
      );
    }
    const z0 = s > 0 ? f : b,
      z1 = s > 0 ? tf : tb;
    const pane = (u, v) => {
      const a = 2 * u - 1;
      return [
        glassWidth(v) * a,
        edgeHeight(z0, v) + v * 0.034 * (1 - a * a),
        z0 + (z1 - z0) * v + s * (1 - a * a) * (flat ? 0.028 : 0.075) * Math.sin(v * Math.PI),
      ];
    };
    panel(pane, segments, low ? 1 : 5, tint, glazing);
    // Bonnet and boot run from the outer shell to the windscreen.
    panel(
      (u, v) => {
        const a = 2 * u - 1;
        return [
          a * w * (1 - 0.046 * v),
          belt(s * (l - corner)) * (1 - v) + belt(z0) * v + (1 - a * a) * 0.033 * Math.sin(v * Math.PI),
          s * (l - corner * a ** 8) * (1 - v) + z0 * v,
        ];
      },
      segments,
      low ? 1 : 3,
      c,
    );
    const window = (u, v) => {
      const z = f + (b - f) * u;
      return [
        s * glassWidth(v),
        edgeHeight(z, v) + v * Math.sin(Math.PI * u) * (h - edgeHeight(z, 1) - 0.034) * 0.33,
        z * (1 - v) + (tf + (tb - tf) * u) * v,
      ];
    };
    if (!low) {
      for (const u of [0, 1])
        panel(
          (a, v) => {
            const p = window(u, v);
            p[0] += s * 0.005;
            p[2] += (u ? 1 : -1) * a * (u && sedan ? 0.17 : 0.056);
            return p;
          },
          1,
          5,
          c,
        );
      for (const v of [0, 1])
        panel(
          (a, b) => {
            const p = window(a, v);
            p[0] += s * 0.006;
            p[1] += (v ? -1 : 1) * b * 0.013;
            return p;
          },
          6,
          1,
          trim,
        );
      panel(
        (u, v) => {
          const p = pane(u, 1);
          p[1] -= 0.027 * v;
          p[2] += s * 0.025 * v;
          return p;
        },
        8,
        1,
        c,
      );
    }
    panel(window, low ? 1 : 4, low ? 1 : 4, tint, glazing);
    for (const u of [0, 1]) {
      panel(
        (a, v) => {
          const p = window(u, v);
          p[0] += s * 0.004;
          p[2] += (u ? -1 : 1) * (a - 0.5) * (u && sedan ? 0.197 : 0.087);
          return p;
        },
        1,
        low ? 1 : 5,
        c,
      );
    }
    const count = pickup ? 1 : van ? 3 : 2;
    for (let i = 1; i < count; i++)
      panel(
        (u, v) => {
          const p = window(i / count, v);
          p[0] += s * 0.007;
          p[2] += (u - 0.5) * 0.077;
          return p;
        },
        1,
        low ? 1 : 4,
        trim,
      );
    if (!low) {
      for (let i = 0; i < count; i++) {
        const z = f + ((b - f) * (i + 1)) / count;
        const seam = Math.max(z, rear + 0.345);
        if (i < 2) {
          box(x, belt(seam) - 0.123, seam + 0.13, 0.033, 0.026, 0.144, flat ? trim : silver);
          panel(
            (u, v) => [x * (1.004 - 0.046 * v ** 3), sill + v * (belt(seam) - sill), seam + 0.007 * u],
            1,
            4,
            0x595858,
          );
          if (seam > rear + 0.36) box(x, 0.5 * (sill + 0.231), seam, 0.008, sill - 0.231, 0.007, 0x595858);
        }
        const seat = tf + ((tb - tf) * (i + 0.49)) / count;
        box(x * 0.48, y + 0.032, seat, w * 0.604, 0.41, 0.136, trim);
        box(x * 0.48, y + 0.273, seat, 0.224, 0.158, 0.117, trim);
        if (i === 0 && s < 0) {
          rod([x * 0.48, y - 0.018, seat + 0.118], [x * 0.48, y + 0.186, seat + 0.148], 0.146, 0x586980, 9);
          rod([x * 0.48, y + 0.183, seat + 0.144], [x * 0.48, y + 0.335, seat + 0.152], 0.088, 0x985e41, 9);
          rod([x * 0.48, y + 0.297, seat + 0.144], [x * 0.48, y + 0.359, seat + 0.147], 0.093, tyre, 9);
        }
      }
      box(x + s * 0.055, belt(f) + 0.026, f - 0.134, 0.192, 0.102, 0.139, flat ? trim : c, 0.042);
      box(x + s * 0.055, belt(f) + 0.026, f - 0.207, 0.131, 0.061, 0.014, silver);
      box(x, 0.228, (rear + front) / 2, 0.013, 0.038, base - 2 * r - 0.062, trim);
      rod([s * w * 0.82, belt(f) + 0.019, f], [s * w * 0.09, belt(f) + 0.052, f - 0.026], 0.009, tyre, 5);
      if (van && !pickup) {
        box(s * w * 0.77, h + 0.06, -0.197, 0.028, 0.036, length * 0.65, trim);
        for (let j = 0; j < 4; j++) {
          const z = (j / 3 - 0.5) * length * 0.61 - 0.197;
          box(s * w * 0.77, h, z, 0.034, 0.156, 0.045, trim);
          if (s > 0) box(0, h + 0.081, z, width * 0.81, 0.03, 0.034, silver);
        }
      }
    }
    const tall = van && !pickup,
      high = alto ? 0.214 : sedan ? 0.104 : 0.145;
    const rearY = pickup ? 0.342 : tall ? y - 0.09 : alto ? 0.411 : belt(b) - 0.143;
    for (const d of sides) {
      const lx = s * w * (d < 0 && tall ? 0.841 : 0.69),
        ly = d < 0 ? rearY : lampHeight;
      const lw = d < 0 && tall ? 0.124 : w * (sedan ? 0.514 : 0.426),
        lh = d < 0 && tall ? 0.461 : d < 0 ? 0.127 : high;
      if (!low) box(lx, ly, d * (l - 0.027), lw + 0.024, lh + 0.021, 0.064, trim);
      lights(lx, ly, d * (l - 0.003), lw, lh, d < 0);
      if (!low) {
        box(lx, ly - 0.019, d * (l + 0.031), lw * 0.8, 0.017, 0.007, d < 0 ? 0xe1b9ad : silver);
        if (sedan || alto) {
          const key = d < 0 ? 'taillights' : 'headlights';
          panel(
            (u, v) => [
              s * (w * (0.887 + 0.116 * Math.sin((u * Math.PI) / 2))),
              ly + lh * (v - 0.5) * (1 - u * 0.62) + u * (sedan ? 0.077 : 0.048),
              d * (l - 0.014 - u * 0.309),
            ],
            5,
            1,
            d < 0 ? 0xb71022 : 0xeddbac,
            key,
          );
        }
      }
    }
    const py = s < 0 && !pickup && !alto ? y - 0.202 : 0.366;
    box(0, py, s * (l + 0.03), 0.382, 0.139, 0.023, 0xebe4cd);
    if (!low) {
      box(-0.153, py, s * (l + 0.043), 0.066, 0.121, 0.006, 0x297458);
      for (let j = 0; j < 6; j++) box(-0.092 + j * 0.045, py, s * (l + 0.044), 0.022, 0.065, 0.006, trim);
      if (s < 0 && !pickup) box(0, py + 0.103, -l - 0.012, width * 0.478, 0.025, 0.041, flat ? trim : silver);
    }
  }
  panel(
    (u, v) => {
      const a = 2 * u - 1,
        z = tb + v * (tf - tb);
      return [
        a * glassWidth(1),
        edgeHeight(z, 1) +
          (1 - a * a) * 0.034 +
          (h - edgeHeight(z, 1) - 0.034) * Math.sin(v * Math.PI) * (1 - 0.67 * a * a),
        z,
      ];
    },
    segments,
    low ? 2 : 8,
    c,
  );
  box(0, 0.341, 0, width - 0.41, 0.311, length - 0.214, trim);
  box(0, y - 0.03, (f + b) / 2, width * 0.86, 0.059, f - b, trim);
  box(0, lampHeight, l + 0.005, w * 0.911, 0.133, 0.028, trim);
  box(0, 0.321, l + 0.014, w * 0.93, 0.137, 0.038, tyre);
  if (!low) {
    for (let i = 0; i < 4; i++)
      box(
        0,
        lampHeight + 0.058 - i * 0.035,
        l + 0.021,
        w * 0.882,
        i === 0 ? 0.022 : 0.007,
        0.011,
        i === 0 ? silver : 0x666666,
      );
    if (!pickup) box(0, h - 0.098, tb - 0.039, 0.284, 0.029, 0.048, 0xa80713, 0, 'taillights');
  }
  if (pickup) {
    box(0, y + 0.017, -0.686, width - 0.151, 0.033, 1.703, 0x888987);
    for (const s of sides) box(s * (w - 0.04), y + 0.086, -0.696, 0.069, 0.172, 1.78, c);
    box(0, y + 0.089, -l + 0.04, width, 0.178, 0.073, c);
    if (!low) for (let j = 0; j < 6; j++) box(0, 1.111 + j * 0.081, 0.171, width - 0.12, 0.022, 0.033, trim);
  }
  if (!low) {
    // Windshield seal, boot lip, recessed plate surround and lower air opening.
    box(0, 0.403, l + 0.009, width * 0.71, 0.078, 0.044, trim);
    box(0, 0.395, l + 0.023, 0.387, 0.135, 0.006, 0xeee6cd);
    if (!pickup) box(0, h - 0.076, tb - 0.037, width * 0.737, 0.032, 0.092, c, 0.012);
    if (sedan) {
      box(0, belt(b) - 0.035, -l + 0.035, width * 0.788, 0.042, 0.087, c, 0.019);
      box(0, lampHeight + 0.086, l - 0.004, w * 1.152, id === 'city' ? 0.047 : 0.019, 0.053, silver);
    }
    if (alto) for (let i = 0; i < 4; i++) box(0.143 + i * 0.043, lampHeight, l + 0.04, 0.024, 0.124, 0.027, tyre);
    if (van) for (let i = -2; i <= 2; i++) box(i * 0.186, 0.535, l + 0.017, 0.16, 0.028, 0.02, trim);
  }
  const group = finish();
  for (const mesh of group.children) {
    if (mesh.name.startsWith('wheel')) continue;
    const g = mesh.geometry,
      { position: p, color: colors } = g.attributes;
    const dust = new T.Color(0xa58b6e);
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i),
        z = p.getZ(i),
        v = p.getY(i),
        u = Math.abs(x / w);
      const bend = Math.max(0, 1 - (l - Math.abs(z)) / (van ? 0.28 : 0.539));
      p.setZ(i, z - Math.sign(z) * bend * u * u * (flat ? 0.041 : alto ? 0.115 : 0.144));
      p.setX(i, x * (1 - (flat ? 0.015 : 0.047) * bend) * (1 - 0.041 * Math.max(0, 1 - v / 0.388) ** 2));
      const endRoll = Math.min(1, bend) ** 2 * (flat ? 0.027 : alto ? 0.142 : 0.089);
      const round = Math.min(1, Math.max(0, (v - 0.31) / 0.46));
      p.setY(i, v - endRoll * round * (z > 0 ? 1 : 0.42));
      if (!low && v < 0.459 && new T.Color().fromBufferAttribute(colors, i).getHex() !== c) {
        const a = 0.16 * (1 - v / 0.46);
        const tint = new T.Color().fromBufferAttribute(colors, i).lerp(dust, a);
        colors.setXYZ(i, tint.r, tint.g, tint.b);
      }
    }
    g.computeVertexNormals();
  }
  return group;
}
