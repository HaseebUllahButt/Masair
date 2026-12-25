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
  oldcorolla: [1.695, 1.48, 4.53, 0xe5ddcc, 0.301, 2.6, 0.94, 1.09, 0.45, -1.55, -1.02],
  civic: [1.799, 1.433, 4.63, 0x2d3c51, 0.326, 2.7, 1.006, 1.22, 0.28, -2.02, -0.81],
  cultus: [1.6, 1.54, 3.6, 0xa6b2be, 0.286, 2.425, 0.949, 1.02, 0.34, -1.75, -1.38],
  swift: [1.735, 1.52, 3.845, 0x2263ab, 0.306, 2.45, 0.995, 0.91, 0.24, -1.85, -1.53],
  wagonr: [1.475, 1.67, 3.6, 0x9faeba, 0.285, 2.4, 0.98, 1.04, 0.53, -1.76, -1.64],
  every: [1.475, 1.895, 3.395, 0xb2c1c8, 0.271, 2.43, 1.13, 1.49, 1.12, -1.67, -1.61],
  haval: [1.886, 1.724, 4.653, 0x53615e, 0.361, 2.738, 1.136, 1.15, 0.35, -2.22, -1.81],
};
export const cars = Object.fromEntries(
  Object.entries(types).map(([id, d]) => [id, transport(...d.slice(0, 3), (low) => car(id, d, low), d[3], id)]),
);

function car(id, [width, h, length, c, r, base, y, f, tf, b, tb], low) {
  const { wheel, lights, box, quad, rod, geo, finish } = vehicle(low, c);
  const wagon = id === 'wagonr',
    suv = id === 'haval',
    every = id === 'every',
    swift = id === 'swift',
    cultus = id === 'cultus',
    civic = id === 'civic',
    old = id === 'oldcorolla',
    worn = old || id === 'mehran' || id === 'bolan',
    van = h > 1.6 && !wagon && !suv,
    pickup = id === 'ravi',
    sedan = length > 4 && !van && !suv,
    alto = id === 'alto',
    flat = van || wagon || id === 'mehran';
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
  const slope = civic ? 0.065 : old ? 0.012 : sedan ? (id === 'city' ? 0.054 : 0.032)
    : swift || cultus || alto ? 0.048 : suv || wagon ? 0.027 : 0;
  const belt = (z) => y - slope * z;
  const glassWidth = (v) => w * (0.954 - (van ? 0.038 : flat ? 0.094 : 0.165) * v ** 1.4);
  const edgeHeight = (z, v) =>
    belt(z) * (1 - v) +
    (h - (van ? 0.126 : flat ? 0.071 : 0.113)) * v +
    (flat ? 0.006 : 0.029) * Math.sin(v * Math.PI);
  const corner = flat ? 0.081 : 0.145;
  const lampHeight = every ? 0.928 : van ? y - 0.234 : suv ? 0.966 : alto ? 0.699 : sill + 0.068;
  // Separate belt, wheel openings and wraparound bumpers.
  for (const s of sides) {
    const x = w * s;
    let start = -l + corner;
    const skirt = (a, b) =>
      panel((u, v) => {
        const z = a + (b - a) * u;
        // Shallow crease on the kerb side of older cars, below the rear door.
        const dent = worn && s > 0 ? 0.032 * Math.max(0, 1 - Math.abs(z + 0.43) * 2.3) * Math.sin(v * Math.PI) : 0;
        return [x - dent, 0.201 + (sill - 0.201) * v, z];
      }, low ? 1 : 4, low ? 1 : 3, c);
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
        panel((u, v) => arc(u, (suv ? 0.032 : 0.017) * v), 14, 1, suv ? trim : flat ? 0x62615e : 0x727274);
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
        suv || (flat && !wagon && !every && id !== 'hiace') ? trim : c,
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
            p[2] += (u ? 1 : -1) * a * (u && (sedan || swift || suv) ? 0.17 : 0.056);
            return p;
          },
          1,
          5,
          swift && u ? tyre : c,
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
          const widePillar = u && (sedan || cultus || every || suv || swift);
          p[2] += (u ? -1 : 1) * (a - 0.5) * (widePillar ? 0.197 : 0.087);
          return p;
        },
        1,
        low ? 1 : 5,
        swift && u ? tyre : c,
      );
    }
    const count = pickup ? 1 : van ? 3 : 2;
    if (suv || cultus || wagon || civic) {
      panel((u, v) => {
        const p = window(0.78 + 0.06 * v, v);
        p[0] += s * 0.008;
        p[2] += 0.046 * u;
        return p;
      }, 1, low ? 1 : 4, trim);
    }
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
          if (swift && i === 1) box(x * 0.916, y + 0.22, b + 0.225, 0.054, 0.14, 0.044, tyre);
          else box(x, belt(seam) - 0.123, seam + 0.13, 0.033, 0.026, 0.144, flat ? trim : silver);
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
      if (old || wagon || every || suv) {
        box(x, suv ? 0.297 : every ? 0.928 : 0.545, -0.03, 0.019, suv ? 0.109 : 0.035, base - 2 * r - 0.13, trim);
      }
      if (suv || wagon) {
        const rail = (tf - tb) * 0.74;
        box(x * 0.69, h + 0.012, -0.51, 0.049, 0.04, rail, silver);
        for (const d of sides) box(x * 0.69, h - 0.034, -0.51 + d * rail * 0.45, 0.044, 0.083, 0.09, trim);
      }
      if (van && !pickup && !every) {
        box(s * w * 0.77, h + 0.06, -0.197, 0.028, 0.036, length * 0.65, trim);
        for (let j = 0; j < 4; j++) {
          const z = (j / 3 - 0.5) * length * 0.61 - 0.197;
          box(s * w * 0.77, h, z, 0.034, 0.156, 0.045, trim);
          if (s > 0) box(0, h + 0.081, z, width * 0.81, 0.03, 0.034, silver);
        }
      }
    }
    const tall = (van && !pickup && !every) || wagon,
      high = every ? 0.278 : alto || wagon || swift ? 0.214 : civic || suv ? 0.082 : old ? 0.151 : sedan ? 0.104 : 0.145;
    const rearY = every || pickup ? 0.342 : wagon ? 0.958 : tall ? y - 0.09 : alto ? 0.411 : belt(b) - 0.143;
    for (const d of sides) {
      const lx = s * w * (d < 0 && tall ? 0.841 : 0.69),
        ly = d < 0 ? rearY : lampHeight;
      const lw = d < 0 && tall ? 0.124 : every ? 0.211 : w * (sedan ? 0.514 : 0.426),
        lh = d < 0 && tall ? 0.461 : d > 0 ? high : swift || cultus ? 0.243 : civic || suv ? 0.084 : 0.127;
      if (!low) box(lx, ly, d * (l - 0.027), lw + 0.024, lh + 0.021, 0.064, trim);
      lights(lx, ly, d * (l - 0.003), lw, lh, d < 0);
      if (!low) {
        box(lx, ly - 0.019, d * (l + 0.031), lw * 0.8, 0.017, 0.007, d < 0 ? 0xe1b9ad : silver);
        if (sedan || alto || swift || cultus || suv) {
          const key = d < 0 ? 'taillights' : 'headlights';
          panel(
            (u, v) => {
              // Follow the same curve as the bumper so the lens meets the side.
              const t = 0.864 + 0.136 * Math.min(1, 2 * u);
              const reach = Math.max(0, u * 2 - 1) * (old ? 0.091 : 0.162);
              return [
                s * (w * t + 0.004),
                ly + lh * (v - 0.5) * (1 - u * 0.62) + u * (sedan ? 0.077 : 0.048),
                d * (l + 0.009 - corner * t ** 8 - reach),
              ];
            },
            6,
            1,
            d < 0 ? 0xb71022 : 0xeddbac,
            key,
          );
        }
      }
    }
    const py = s < 0 && !pickup && !alto && !swift && !cultus && !every ? y - 0.202 : 0.366;
    const capital = civic || suv || swift;
    box(0, py, s * (l + 0.03), 0.382, 0.139, 0.023, worn ? 0xe1d4b3 : 0xf3f5f2);
    if (!low) {
      if (capital) box(0, py + 0.049, s * (l + 0.043), 0.371, 0.024, 0.006, 0x71aaca);
      else box(-s * 0.153, py, s * (l + 0.043), 0.066, 0.121, 0.006, 0x297458);
      for (let j = 0; j < 6; j++)
        box(s * (j * 0.045 - (capital ? 0.12 : 0.095) + (j >= 3 ? 0.016 : 0)), py, s * (l + 0.044), 0.022, 0.065, 0.006, trim);
      if (s < 0 && !pickup && !every) box(0, py + 0.103, -l - 0.012, width * 0.478, 0.025, 0.041, flat ? trim : silver);
      if (s < 0 && (cultus || swift || wagon || every || suv || sedan)) {
        const floor = every ? 0.486 : swift || cultus ? 0.567 : 0.515;
        const top = belt(b) - 0.049;
        const span = w * (every || wagon ? 0.718 : 0.547);
        // Pressed edge around the boot below the glass.
        for (const side of sides) {
          panel((u, v) => [side * (span * (0.92 + 0.08 * v) + u * 0.008),
            floor + (top - floor) * v, -l - 0.009], 1, 2, 0x575858);
        }
        panel((u, v) => [(u - 0.5) * span * 1.84, floor + 0.009 * v, -l - 0.009], 6, 1, 0x575858);
        if (swift || cultus || suv) {
          box(0, h - 0.097, tb - 0.09, width * 0.697, 0.051, 0.169, c);
          box(0, h - 0.106, tb - 0.179, 0.297, 0.024, 0.015, 0xa60f1e, 0, 'taillights');
        }
      }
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
  // Faces follow the same bend as the painted panels below. Keep trim and lenses
  // in the existing body and lamp draws, including the light bar on the H6.
  const deepGrille = suv || swift;
  const grilleY = deepGrille ? lampHeight - 0.163 : lampHeight;
  const grilleW = (suv ? 1.17 : every ? 1.25 : swift ? 1.012 : 0.911) * w;
  const grilleH = suv ? 0.437 : swift ? 0.31 : every ? 0.077 : 0.133;
  panel((u, v) => [
    (u - 0.5) * grilleW * (deepGrille ? 1 - 0.44 * Math.max(0, Math.abs(v - 0.56) - 0.32) : 1),
    grilleY + grilleH * (v - 0.5), l + 0.019,
  ], low ? 1 : 4, deepGrille ? 4 : 1, tyre);
  box(0, 0.321, l + 0.014, w * 0.93, 0.137, 0.038, tyre);
  if (suv) box(0, belt(b) - 0.135, -l - 0.011, width * 0.55, 0.043, 0.04, 0xa60f1e, 0, low ? 'body' : 'taillights');
  if (every) box(0, 0.577, -l - 0.012, 0.169, 0.081, 0.031, tyre);
  for (const s of sides) {
    if (civic) {
      const tail = belt(b) - 0.143;
      const key = low ? 'body' : 'taillights';
      // Open, inward facing hooks.
      panel((u, v) => [s * w * (0.754 + v * 0.15 + u * 0.082), tail - 0.22 + 0.22 * v, -l - 0.033],
        1, 1, 0xa60f1e, key);
      panel((u, v) => [s * w * (0.76 - u * 0.238), tail - 0.222 + v * 0.045 + u * 0.026, -l - 0.033],
        1, 1, 0xa60f1e, key);
    }
    if (!low) {
      if (old || swift || cultus) {
        // Clear reversing light set in the red cluster.
        box(s * w * 0.635, belt(b) - (old ? 0.14 : 0.197), -l - 0.036, 0.135, old ? 0.054 : 0.074, 0.01, white);
      }
      if (every || wagon) box(s * w * 0.845, lampHeight + 0.053, l + 0.034, 0.077, 0.049, 0.008, 0xffad58);
      if (deepGrille || civic || wagon || cultus) {
        box(s * w * 0.693, 0.433, l + 0.01, w * 0.336, 0.123, 0.038, tyre);
        box(s * w * 0.727, 0.432, l + 0.035, civic ? 0.165 : 0.065, 0.051, 0.018, silver);
      }
      if (civic || suv) box(s * w * 0.691, 0.391, -l - 0.022, 0.224, 0.042, 0.026, 0x982532);
    }
  }
  if (!low) {
    if (suv) {
      for (const s of sides) for (let i = -5; i <= 5; i++) {
        // Crossed diagonal slats. Taper the outside ones away from the corners.
        const ht = 0.394 - Math.max(0, Math.abs(i) - 3) * 0.089;
        panel((u, v) => [i * 0.089 + s * ht * 0.42 * (v - 0.5) + u * 0.015,
          grilleY + ht * (v - 0.5), l + 0.031 + 0.003 * s], 1, 3, silver);
      }
    } else if (old) {
      for (let i = -7; i <= 7; i++) box(i * 0.048, grilleY, l + 0.029, 0.013, 0.127, 0.01, silver);
    } else if (swift || civic || every) {
      box(0, grilleY, l + 0.031, grilleW, civic ? 0.064 : 0.027, 0.019, silver);
    } else for (let i = 0; i < 4; i++)
      box(
        0,
        lampHeight + 0.058 - i * 0.035,
        l + 0.021,
        w * 0.882,
        i === 0 ? 0.022 : 0.007,
        0.011,
        i === 0 ? silver : 0x666666,
      );
    if (!pickup && !swift && !cultus && !suv) box(0, h - 0.098, tb - 0.039, 0.284, 0.029, 0.048, 0xa80713, 0, 'taillights');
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
    if (!pickup) box(0, h - 0.076, tb - 0.037, width * 0.737, 0.032, 0.092, c, 0.012);
    if (sedan) {
      box(0, belt(b) - 0.035, -l + 0.035, width * 0.788, 0.042, 0.087, c, 0.019);
      box(0, lampHeight + 0.086, l - 0.004, w * 1.152, id === 'city' ? 0.047 : 0.019, 0.053, silver);
    }
    if (alto) for (let i = 0; i < 4; i++) box(0.143 + i * 0.043, lampHeight, l + 0.04, 0.024, 0.124, 0.027, tyre);
    if (every) {
      for (let i = 0; i < 3; i++) box(0, 0.502 + 0.069 * i, l + 0.019, 0.847, 0.036, 0.025, tyre);
    } else if (van) for (let i = -2; i <= 2; i++) box(i * 0.186, 0.535, l + 0.017, 0.16, 0.028, 0.02, trim);
    if (worn || wagon || every) {
      // Faded rectangular rear-window sticker and a short diagonal wiper.
      const glassMark = (u, v) => {
        const a = 0.47 + 0.21 * u, t = 0.12 + v * 0.092;
        return [a * glassWidth(t), edgeHeight(b, t) + t * 0.034 * (1 - a * a),
          b + (tb - b) * t - (1 - a * a) * (flat ? 0.028 : 0.075) * Math.sin(t * Math.PI) - 0.008];
      };
      panel(glassMark, 1, 1, worn ? 0xeac26a : 0x71b6bb);
      if (!sedan) rod([0, y + 0.015, b - 0.022], [-0.383, y + 0.107, b - 0.014], 0.011, tyre, 5);
    }
  }
  const group = finish();
  for (const mesh of group.children) {
    if (mesh.name.startsWith('wheel')) continue;
    const g = mesh.geometry,
      { position: p, color: colors } = g.attributes;
    const dust = new T.Color(0xa58b6e), tone = new T.Color();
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
      if (!low && v < 0.459) {
        const a = (worn ? 0.39 : 0.16) * (1 - v / 0.46);
        tone.fromBufferAttribute(colors, i);
        if (tone.getHex() === c) tone.multiplyScalar(1 - a); // preserve the fleet's paint match
        else tone.lerp(dust, a);
        colors.setXYZ(i, tone.r, tone.g, tone.b);
      }
    }
    g.computeVertexNormals();
  }
  return group;
}
