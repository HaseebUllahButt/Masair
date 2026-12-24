import * as T from 'three';
import { kit, entry } from './kit.js';
export const tyre = 0x211f20,
  trim = 0x32343a,
  silver = 0xbabec0,
  red = 0xc52026,
  white = 0xeeeae3,
  windowTint = 0x455e68;

export function vehicle(low) {
  const k = kit(),
    group = new T.Group();
  function wheel(x, z, r, width, bike = false, pair = 0) {
    const w = low ? k : kit();
    for (const offset of pair ? [-pair, pair] : [0]) {
      const a = (low ? x : 0) + offset,
        b = low ? r : 0,
        c = low ? z : 0;
      function disc(rad, d, color, n = low ? 10 : 24) {
        w.rod([a - d / 2, b, c], [a + d / 2, b, c], rad, color, n);
      }
      if (bike && low) {
        w.geo(
          new T.TorusGeometry(r - width * 0.5, width * 0.5, 4, 12).rotateY(Math.PI / 2).translate(a, b, c),
          tyre,
        );
        for (let i = 0; i < 3; i++)
          w.box(a, b, c, 0.019, 0.019, 2 * r - width, silver, 0, 'body', (i * Math.PI) / 3);
      } else if (bike) {
        w.geo(
          new T.TorusGeometry(r - width * 0.47, width * 0.47, 8, 24).rotateY(Math.PI / 2).translate(a, b, c),
          tyre,
        );
        w.geo(new T.TorusGeometry(r - width, 0.014, 5, 24).rotateY(Math.PI / 2).translate(a, b, c), silver);
        for (let i = 0; i < 20; i++) {
          const t = (i * Math.PI) / 10;
          w.rod(
            [a + 0.027 * (i % 2 ? 1 : -1), b, c],
            [a, b + (r - width) * Math.sin(t), c + (r - width) * Math.cos(t)],
            0.0035,
            silver,
            4,
          );
        }
      } else disc(r, width, tyre);
      disc(r * (bike ? 0.23 : 0.61), width * 1.03, low ? 0x858686 : silver);
      if (!low && !bike) {
        disc(r * 0.49, width * 1.05, trim);
        disc(r * 0.21, width * 1.13, silver, 12);
        for (let i = 0; i < 8; i++) {
          const t = (i * Math.PI) / 4;
          w.box(
            a,
            b + 0.34 * r * Math.cos(t),
            c + 0.34 * r * Math.sin(t),
            width * 1.07,
            r * 0.38,
            r * 0.12,
            silver,
            0,
            'body',
            t,
          );
        }
      }
    }
    if (!low) {
      const child = w.finish().children[0];
      child.name = 'wheel_' + group.children.length;
      child.position.set(x, r, z);
      group.add(child);
    }
  }
  function lights(x, y, z, w, h, rear = false, rx = 0) {
    k.box(
      x,
      y,
      z,
      w,
      h,
      0.065,
      rear ? 0xdb2424 : 0xfff6cf,
      low ? 0 : h * 0.2,
      low ? 'body' : rear ? 'taillights' : 'headlights',
      rx,
    );
  }
  function finish() {
    return k.finish(group);
  }
  return { ...k, wheel, lights, finish, low };
}
export function transport(width, height, length, make) {
  return entry(
    width,
    height,
    length,
    () => make(false),
    () => make(true),
  );
}

export function bus(low, coach = false) {
  const { box, wheel, lights, finish } = vehicle(low);
  const l = coach ? 12 : 18,
    h = coach ? 3.72 : 3.22,
    c = coach ? 0xe5e6e0 : red;
  const f = l / 2;
  for (const [back, front] of coach
    ? [[-6, 6]]
    : [
        [-9, -2.26],
        [-1.12, 9],
      ]) {
    const z = (back + front) / 2,
      d = front - back;
    if (coach) {
      box(0, 0.692, z, 2.478, 0.859, d - 0.018, 0x1386b8, low ? 0 : 0.116);
      for (const s of [-1, 1]) box(s * 1.236, 1.329, z, 0.035, 0.377, d - 0.27, 0x50b5d9, 0, 'body', -0.061);
    }
    box(0, h / 2 + 0.13, z, 2.46, h - 0.32, d - 0.04, c, low ? 0 : 0.16);
    box(0, h - 0.11, z, 2.49, 0.22, d, c, low ? 0 : 0.1);
    box(0, h - 1.02, z, 2.49, 1.54, d, trim, low ? 0 : 0.09);
    box(0, h - 0.84, z, 2.46, 0.94, d + 0.03, windowTint, low ? 0 : 0.04, low ? 'body' : 'glass');
    if (low) continue;
    box(0, h + 0.09, z, 1.72, 0.23, 3.3, silver, 0.09);
    for (const s of [-1, 1]) {
      box(s * 1.237, h - 1.84, z, 0.033, 0.1, d - 0.14, coach ? 0x1e5675 : white);
      box(s * 1.236, 0.42, z, 0.024, 0.074, d - 0.26, trim);
      for (let a = back + 0.84; a < front - 0.5; a += 1.52) {
        box(1.25 * s, h - 1.06, a, 0.017, 1.34, 1.44, windowTint, 0, 'glass');
        box(1.261 * s, h - 0.66, a, 0.016, 0.03, 1.48, tyre);
        box(1.237 * s, 0.94, a, 0.012, 0.013, 1.44, trim);
        box(1.237 * s, 0.7, a - 0.71, 0.013, 0.65, 0.012, trim);
      }
      for (const a of [front - 0.9, ...(coach ? [] : [back + 1.24])]) {
        box(s * 1.267, 1.49, a, 0.03, 2.38, 1.35, tyre);
        for (const m of [-1, 1]) box(s * 1.286, 1.56, a + m * 0.316, 0.018, 2.09, 0.55, windowTint, 0, 'glass');
      }
    }
  }
  if (!coach)
    for (let i = 0; i < (low ? 1 : 19); i++)
      box(
        0,
        1.64,
        -2.26 + ((i + 0.5) * 1.14) / (low ? 1 : 19),
        i % 2 ? 2.28 : 2.37,
        2.82,
        low ? 1.2 : 0.061,
        i % 2 ? trim : 0x606164,
      );
  for (const z of coach ? [-3.5, 3.45] : [-6.25, 0.96, 6.25]) wheel(0, z, 0.495, 0.32, false, 1.145);
  box(0, h - 1.47, f, 2.24, coach ? 2.04 : 1.68, 0.041, windowTint, low ? 0 : 0.02, low ? 'body' : 'glass');
  box(0, h - 0.53, f + 0.023, 1.77, 0.33, 0.04, tyre);
  box(0, 0.64, f - 0.01, 1.64, 0.29, 0.09, tyre);
  box(0, 0.44, f + 0.037, 0.42, 0.15, 0.02, 0xe2b35b);
  for (const s of [-1, 1]) {
    lights(s * 0.99, 0.68, f, 0.29, 0.23);
    lights(s * 0.99, 0.79, -f, 0.24, 0.42, true);
    if (!low) {
      box(s * 1.32, 2.46, f - 0.18, 0.36, 0.055, 0.15, trim);
      box(s * 1.48, 2.24, f - 0.18, 0.11, 0.44, 0.21, trim, 0.049);
      box(s * 0.47, h - 2.04, f + 0.05, 0.73, 0.035, 0.02, tyre, 0, 'body', 0, 0, 0.14);
    }
  }
  return finish();
}
