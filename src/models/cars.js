import * as T from 'three';

import { kit } from './kit.js';
import { silver, transport, trim, tyre, vehicle, white } from './vehicle.js';

const pi = Math.PI, sides = [-1, 1], black = 0x151b22, rubber = 0x171d24;
const mix = (a, b, t) => a + (b - a) * t;
const clamp = x => Math.max(0, Math.min(1, x));
const grid = (n, a = 0, b = 1) => Array.from({ length: n + 1 }, (_, i) => mix(a, b, i / n));
const shift = ([x, y, z], dx, dy, dz) => [x + dx, y + dy, z + dz];

// Each strip shares normals across its own bends. Keep hard edges between stamped panels.
function surface(k, us, vs, point, color, key = 'body', edgeNormal, reverse = false) {
  if (typeof us === 'number') us = grid(us);
  if (typeof vs === 'number') vs = grid(vs);
  const cols = us.length, g = new T.PlaneGeometry(1, 1, cols - 1, vs.length - 1);
  const p = g.attributes.position;
  for (let j = 0; j < vs.length; j++)
    for (let i = 0; i < cols; i++) p.setXYZ(j * cols + i, ...point(us[i], vs[j]));
  // A double-sided material turns the visible normal towards the eye.
  // The shadow lookup uses the original normal. Wind mirrored panels
  // outwards so the shadow offset clears the paint on both sides.
  if (reverse) {
    const a = g.index.array;
    for (let i = 0; i < a.length; i += 3) {
      const t = a[i];
      a[i] = a[i + 1];
      a[i + 1] = t;
    }
  }
  g.computeVertexNormals();
  if (edgeNormal) {
    const normals = g.attributes.normal, original = new T.Vector3();
    for (let j = 0; j < vs.length; j++)
      for (let i = 0; i < cols; i++) {
        const normal = edgeNormal(us[i], vs[j]);
        if (!normal) continue;
        const index = j * cols + i;
        if (original.fromBufferAttribute(normals, index).dot(normal) < 0) normal.negate();
        normals.setXYZ(index, normal.x, normal.y, normal.z);
      }
  }
  if (key === 'glass') {
    // Keep the environment reflection. Tint the top of the window more
    // like open sky, and the lower edge more like the shaded interior.
    const tint = new T.Color(color), haze = new T.Color(0x9ac1d4);
    const attr = new T.BufferAttribute(new Float32Array(p.count * 3), 3);
    for (let j = 0; j < vs.length; j++) {
      const v = vs[j];
      const c = tint.clone().lerp(haze, 0.075 + 0.65 * v * v);
      for (let i = 0; i < cols; i++) attr.setXYZ(j * cols + i, c.r, c.g, c.b);
    }
    color = attr;
  }
  k.geo(g, color, key);
}

function roadWheel(x, z, r, depth, spokes, simple) {
  const k = kit(), s = Math.sign(x);
  const polar = (t, u, v) => [s * depth * v, r * u * Math.cos(t), r * u * Math.sin(t)];
  const ring = (rows, color, n) => surface(k, grid(n, 0, pi * 2), rows, (t, [u, v]) => polar(t, u, v), color);
  ring([[0, -0.49], [0.99, -0.49]], tyre, 12);
  ring([[0.99, -0.49], [1, 0.30], [0.952, 0.5], [0.68, 0.513]], tyre, simple ? 16 : 24);
  ring([[0.69, 0.51], [0.58, 0.54]], 0xbfc5c8, simple ? 12 : 24);
  ring([[0.59, 0.53], [0, 0.53]], 0x26282c, simple ? 12 : 24);
  ring([[0.31, 0.59], [0, 0.61]], 0xbfc5c8, 10);
  for (let j = 0; j < spokes; j++) {
    const step = 2 * pi / spokes;
    const edge = (u, v) =>
      polar(step * (j + (u - 0.5) * (0.99 - v * 0.32) + 0.19 * v), 0.26 + 0.36 * v, 0.598 - 0.05 * v);
    surface(k, 1, 1, edge, 0xd1d5d9);
  }
  const m = k.finish().children[0];
  m.name = 'wheel_' + (x < 0 ? 'r' : 'l') + (z < 0 ? 'b' : 'f');
  m.position.set(x, r, z);
  return m;
}

// Width, height, length, paint, tyre radius, wheelbase, belt line,
// windscreen base, roof front, rear window base and roof back (z).
const types = {
  mehran: [1.405, 1.41, 3.3, 0xb4bfbe, 0.267, 2.175, 0.899, 0.762, 0.222, -1.479, -1.193],
  alto: [1.475, 1.49, 3.395, white, 0.278, 2.46, 0.947, 0.94, 0.32, -1.56, -1.306],
  corolla: [1.775, 1.475, 4.62, 0xb4bbc1, 0.313, 2.7, 0.967, 1.12, 0.35, -1.77, -0.97],
  city: [1.748, 1.49, 4.44, 0x94212c, 0.305, 2.6, 0.994, 1.09, 0.32, -1.65, -0.86],
  bolan: [1.395, 1.845, 3.255, 0xf2e9d9, 0.272, 1.84, 1.05, 1.549, 1.155, -1.562, -1.464],
  ravi: [1.395, 1.65, 3.23, 0xdadfdc, 0.272, 1.84, 1.018, 1.58, 1.28, 0.21, 0.23],
  hiace: [1.88, 2.285, 5.38, 0xd4d4ce, 0.35, 3.11, 1.24, 2.583, 1.876, -2.604, -2.423],
  oldcorolla: [1.695, 1.48, 4.53, 0xe5ddcc, 0.301, 2.6, 0.953, 1.11, 0.375, -1.568, -0.95],
  civic: [1.799, 1.433, 4.63, 0x2d3c51, 0.326, 2.7, 0.952, 1.22, 0.28, -1.902, -0.972],
  cultus: [1.6, 1.54, 3.6, 0x929eac, 0.301, 2.425, 1.023, 0.938, 0.18, -1.590, -1.337],
  swift: [1.735, 1.52, 3.845, 0x2263ab, 0.306, 2.45, 0.995, 0.91, 0.24, -1.693, -1.458],
  wagonr: [1.475, 1.67, 3.6, 0x9faeba, 0.285, 2.4, 0.98, 1.04, 0.53, -1.709, -1.516],
  every: [1.475, 1.895, 3.395, 0xb2c1c8, 0.271, 2.43, 1.13, 1.516, 1.179, -1.614, -1.524],
  haval: [1.886, 1.724, 4.653, 0x53615e, 0.389, 2.738, 1.183, 1.15, 0.35, -2.09, -1.754],
};
export const cars = Object.fromEntries(
  Object.entries(types).map(([id, d]) => [id, transport(...d.slice(0, 3), (low) => car(id, d, low), d[3], id)]),
);

const plateHeights = {
  haval: 0.879,
  bolan: 0.673,
  every: 0.371,
  hiace: 0.906,
  mehran: 0.721,
  wagonr: 0.796,
  civic: 0.756
};

// Each row gives the height and the two edges of a lamp on a body section.
// Across the bumper, 0 is the centre and 1 is where the side starts.
const tails = {
  ravi: [[0.323, 0.408, 0.88], [0.35, 0.399, 0.89], [0.418, 0.4, 0.89], [0.447, 0.423, 0.866]],
  swift: [
    [0.713, 0.654, 0.865], [0.74, 0.632, 0.92], [0.817, 0.605, 0.96], [0.886, 0.577, 0.974],
    [0.943, 0.631, 0.941], [0.982, 0.755, 0.888], [0.989, 0.79, 0.848]
 ],
  haval: [
    [0.829, 0.752, 0.814], [0.903, 0.698, 0.928], [0.993, 0.642, 0.978], [1.043, 0.493, 0.951],
    [1.084, 0.581, 0.905], [1.094, 0.744, 0.828]
 ],
  civic: [
    [0.714, 0.62, 0.659], [0.738, 0.598, 0.788], [0.787, 0.636, 0.9], [0.868, 0.693, 0.966],
    [0.935, 0.658, 0.96], [0.967, 0.435, 0.905], [0.981, 0.411, 0.806], [1.009, 0.548, 0.728],
    [1.027, 0.657, 0.689]
 ],
  bolan: [
    [0.474, 0.743, 0.972], [0.52, 0.742, 0.984], [0.579, 0.75, 0.984], [0.674, 0.75, 0.984],
    [0.77, 0.751, 0.984], [0.815, 0.758, 0.979]
 ],
  every: [
    [0.317, 0.608, 0.861], [0.341, 0.603, 0.894], [0.449, 0.61, 0.884], [0.471, 0.626, 0.871],
    [0.483, 0.683, 0.83]
 ],
  hiace: [
    [0.73, 0.776, 0.967], [0.815, 0.769, 0.984], [0.916, 0.762, 0.983], [1.015, 0.756, 0.978],
    [1.121, 0.75, 0.969], [1.229, 0.761, 0.964], [1.325, 0.796, 0.95], [1.382, 0.844, 0.929]
 ],
  wagonr: [
    [0.621, 0.642, 0.934], [0.65, 0.62, 0.969], [0.722, 0.62, 0.984], [0.773, 0.635, 0.991],
    [0.862, 0.659, 0.996], [0.934, 0.691, 0.98], [1.002, 0.725, 0.975], [1.079, 0.764, 0.95],
    [1.133, 0.817, 0.921], [1.159, 0.86, 0.884]
 ],
  city: [
    [0.735, 0.47, 0.637], [0.758, 0.458, 0.779], [0.837, 0.367, 0.938], [0.867, 0.351, 0.958],
    [0.923, 0.589, 0.908], [0.965, 0.66, 0.82], [0.979, 0.704, 0.771]
 ],
  corolla: [
    [0.768, 0.492, 0.598], [0.796, 0.46, 0.78], [0.835, 0.393, 0.955], [0.873, 0.357, 0.99],
    [0.915, 0.426, 0.986], [0.957, 0.783, 0.963], [0.975, 0.89, 0.932]
 ],
  mehran: [
    [0.548, 0.635, 0.877], [0.573, 0.628, 0.895], [0.692, 0.628, 0.895], [0.803, 0.628, 0.89],
    [0.82, 0.657, 0.871]
 ],
  oldcorolla: [
    [0.748, 0.548, 0.61], [0.766, 0.491, 0.733], [0.81, 0.441, 0.864], [0.868, 0.417, 0.964],
    [0.891, 0.464, 0.956], [0.934, 0.558, 0.885], [0.964, 0.647, 0.801], [0.971, 0.706, 0.747]
 ],
  alto: [
    [0.316, 0.473, 0.852], [0.354, 0.465, 0.872], [0.413, 0.477, 0.859], [0.446, 0.498, 0.839],
    [0.456, 0.552, 0.77]
 ],
  cultus: [
    [0.755, 0.683, 0.772], [0.765, 0.683, 0.826], [0.775, 0.682, 0.854], [0.836, 0.68, 0.93],
    [0.874, 0.686, 0.976], [0.926, 0.696, 1.002], [0.982, 0.721, 1.026], [1.011, 0.736, 0.993],
    [1.039, 0.753, 0.952], [1.077, 0.808, 0.913], [1.093, 0.84, 0.895], [1.095, 0.857, 0.88]
 ],
};
const heads = {
  bolan: [[0.608, 0.636, 0.722], [0.633, 0.591, 0.757], [0.774, 0.591, 0.757], [0.798, 0.633, 0.735]],
  hiace: [[0.659, 0.456, 0.772], [0.698, 0.453, 0.869], [0.808, 0.49, 0.924], [0.862, 0.579, 0.909], [0.881, 0.812, 0.874]],
  haval: [
    [0.771, 0.591, 0.879], [0.831, 0.477, 0.931], [0.884, 0.463, 0.984], [0.921, 0.684, 0.969],
    [0.942, 0.85, 0.916]
 ],
  swift: [
    [0.554, 0.536, 0.625], [0.569, 0.486, 0.719], [0.612, 0.475, 0.812], [0.667, 0.518, 0.917],
    [0.737, 0.641, 0.97], [0.804, 0.763, 0.972], [0.843, 0.853, 0.951], [0.853, 0.906, 0.927]
  ],
  alto: [
    [0.557, 0.502, 0.691], [0.572, 0.449, 0.806], [0.604, 0.42, 0.911], [0.671, 0.417, 0.964],
    [0.745, 0.467, 0.953], [0.796, 0.565, 0.892], [0.827, 0.701, 0.829], [0.834, 0.743, 0.786]
  ],
  van: [
    [0.598, 0.532, 0.927], [0.677, 0.515, 0.968], [0.802, 0.531, 0.955], [0.912, 0.576, 0.919],
    [0.937, 0.692, 0.861]
 ],
  wagonr: [
    [0.558, 0.542, 0.854], [0.605, 0.491, 0.948], [0.779, 0.46, 0.943], [0.837, 0.717, 0.895],
    [0.849, 0.765, 0.818]
 ],
  saloon: [
    [0.617, 0.425, 0.639], [0.672, 0.381, 0.871], [0.731, 0.391, 0.981], [0.757, 0.521, 1],
    [0.809, 0.897, 0.962]
 ],
  mehran: [[0.586, 0.502, 0.774], [0.601, 0.493, 0.802], [0.734, 0.493, 0.802], [0.749, 0.502, 0.774]],
  oldcorolla: [
    [0.55, 0.413, 0.631], [0.629, 0.367, 0.793], [0.711, 0.408, 0.95], [0.773, 0.599, 0.962],
    [0.79, 0.672, 0.884]
 ],
  cultus: [
    [0.591, 0.553, 0.641], [0.605, 0.486, 0.714], [0.641, 0.448, 0.824], [0.704, 0.457, 0.937],
    [0.777, 0.566, 0.966], [0.822, 0.695, 0.948], [0.854, 0.788, 0.904], [0.86, 0.822, 0.86]
  ],
};

export function workingVan(id, low, load, parked) { return car(id, types[id], low, load, parked); }

function car(id, [width, h, length, paint, r, base, waist, f, tf, b, tb], low, load, parked) {
  const k = vehicle(low, paint), { box, rod } = k;
  const panel = (...a) => surface(k, ...a);
  const reversed = (u, v, point, color, key, normal) => surface(k, u, v, point, color, key, normal, true);
  // The default grid faces +X on a flank and -Z on an end.
  const flank = s => s < 0 ? reversed : panel;
  const endPanel = d => d > 0 ? reversed : panel;
  const mehran = id === 'mehran', old = id === 'oldcorolla', alto = id === 'alto';
  const city = id === 'city', corolla = id === 'corolla', wagon = id === 'wagonr';
  const civic = id === 'civic', bolan = id === 'bolan', every = id === 'every', hiace = id === 'hiace';
  const pickup = id === 'ravi', swift = id === 'swift', suv = id === 'haval';
  const sedan = old || city || corolla || civic, van = bolan || every || hiace;
  const worn = old || mehran || bolan, flat = mehran || van || wagon || pickup;
  // Leave room for the projecting bumpers at each end of the shell.
  const w = width / 2, l = length / 2 - (mehran ? 0.04 : van ? 0.033 : 0);
  const axleOffset = sedan ? 0.086 : every ? 0.025 : van ? 0.11 : 0;
  const back = -base / 2 + axleOffset, front = back + base;
  const sill = suv ? 0.254 : mehran ? 0.256 : flat ? 0.195 : 0.217;
  const lip = r + 0.039, ledge = r + lip + 0.045;
  const tread = flat ? 0.148 : sedan ? 0.195 : 0.17;
  const frontTurn = Math.min(van ? 0.344 : 0.256, l - front - lip - 0.021);
  const rearTurn = Math.min(van ? 0.246 : sedan ? 0.386 : 0.305, l + back - lip - 0.021);
  const slope = van || pickup ? 0.002 : flat ? 0.012 : civic ? 0.024 : sedan ? 0.036 : 0.068;
  const belt = z => waist - z * slope;
  const plateY = plateHeights[id] ?? (sedan ? 0.741 : 0.388);
  const ledgeY = mehran ? 0.535 : bolan ? 0.425 : suv ? 0.645 : 0.57;
  const zEnd = d => d * (l - (d < 0 ? rearTurn : frontTurn));
  // Horizontal sections. The shoulder rolls in under the window. The lower door
  // is hollow below the crease and full again just above the sill.
  const band = [0, 0.25, 0.45, 0.6, 0.76, 0.89, 1];
  const sideX = (y, z) => {
    if (van) return w - 0.016 - 0.032 * (1 - clamp((y - sill) / (belt(z) - sill))) ** 5;
    if (y < ledge) {
      const t = clamp((y - sill) / (ledge - sill));
      return w - 0.02 - 0.025 * (1 - t) ** 3 - 0.017 * Math.sin(pi * t);
    }
    const t = clamp((y - ledge) / (belt(z) - ledge));
    return w - 0.02 +
      (flat ? 0.56 : 1) *
      (0.027 * Math.sin(pi * t * 0.89) - 0.073 * t ** 4 + 0.011 * Math.exp(-(((t - 0.615) / 0.153) ** 2)));
  };
  const side = (s, z, y, offset = 0) => {
    const dent = worn && s > 0 ?
      0.019 * clamp(1 - Math.abs(z + 0.43) * 2) * Math.sin(pi * clamp((y - sill) / (ledge - sill))) :
      0;
    return [s * (sideX(y, z) + offset - dent), y, z];
  };
  // q starts on the centreline and ends where the bumper meets the flank.
  const nose = (d, q, y, out = 0) => {
    const corner = d < 0 ? rearTurn : frontTurn;
    const a = Math.abs(q), t = clamp((a - 0.58) / 0.42) * pi / 2;
    const ratio = a < 0.58 ? a : 0.58 + 0.42 * Math.sin(t);
    const u = clamp((y - sill) / (belt(zEnd(d)) - sill));
    const tuck = 0.097 * (1 - u) ** 5 + (van ? 0.011 : 0.047) * u ** 4 + 0.011 * Math.sin(pi * 2 * u);
    // The tailgate sits behind the bumper shelf. Press a well for the plate.
    const tail = d < 0 ? (van ? 0.019 : flat ? 0.047 : 0.092) * clamp((y - ledgeY + 0.019) / 0.039) + 0.011 : 0;
    const recess = d < 0 ? 0.053 * clamp((0.427 - a) * 9) * clamp((0.143 - Math.abs(y - plateY)) * 28) : 0;
    const depth = l - corner + Math.cos(t) * Math.max(0.052, corner + 0.021 * (1 - a * a) - tuck - tail - recess);
    const lift = mehran && d < 0 ? 0.087 * (1 - clamp((y - sill) / 0.243)) ** 2 : 0;
    return [
      Math.sign(q) * (ratio * sideX(y, zEnd(d)) + Math.sin(t) * out), y + lift, d * (depth + out * Math.cos(t))
   ];
  };
  // Join the last column of each bumper to the wing with the normal
  // of the side panel. Both panels then reflect the same strip of sky.
  const sideNormal = (s, y, z) => {
    const m = (sideX(y + 0.003, z) - sideX(y - 0.003, z)) / 0.006;
    const n = (sideX(y, z + 0.003) - sideX(y, z - 0.003)) / 0.006;
    return new T.Vector3(s, -m, -n).normalize();
  };
  const crown = (d, q) => nose(d, q, belt(zEnd(d)));
  const seam = 0x363b40;
  const stations = low ?
    [-1, -0.82, -0.58, 0, 0.58, 0.82, 1] :
    [-1, -0.945, -0.872, -0.774, -0.657, -0.427, -0.309, 0, 0.309, 0.427, 0.657, 0.774, 0.872, 0.945, 1];
  for (const d of sides) {
    if (pickup && d < 0) continue;
    const panel = endPanel(d);
    const top = belt(zEnd(d));
    const levels = low ? [sill, 0.32, 0.493, ledgeY - 0.018, ledgeY + 0.018, top] : [
      sill, sill + 0.041, 0.292, 0.475, 0.524, ledgeY - 0.018, ledgeY + 0.018, ledge,
      ...[0.43, 0.73, 0.93, 1].map(t => mix(ledge, top, t))
   ];
    if (d < 0 && plateY > 0.6 && !low) levels.push(plateY - 0.142, plateY - 0.09, plateY + 0.085, plateY + 0.126);
    panel(
      stations, levels.sort((a, b) => a - b), (q, y) => nose(d, q, y), paint, 'body',
      (q, y) => Math.abs(q) === 1 ? sideNormal(q, y, zEnd(d)) : null);
    const edge = bolan ? 0.397 : hiace ? 0.515 : ledgeY - 0.013;
    if (mehran || bolan || hiace) {
      panel(
        stations, low ? 2 : 5, (q, v) => nose(d, q, mix(sill, edge, v), 0.021 + 0.018 * Math.sin(pi * v)), tyre,
        'body', (q, v) => Math.abs(q) === 1 ? sideNormal(q, mix(sill, edge, v), zEnd(d)) : null);
    }
    if (!low) {
      if (mehran || bolan || hiace) {
        panel(stations, 1, (q, v) => nose(d, q, edge - 0.043 + 0.013 * v, 0.043), 0x4b4b50);
        for (const sign of sides) {
          const length = Math.min(d < 0 ? 0.245 : 0.106, Math.abs(zEnd(d) - (d < 0 ? back : front)) - lip - 0.018);
          flank(-sign * d)(
            2, 5,
            (u, v) => side(
              sign, zEnd(d) - d * u * length, mix(sill, edge, v), 0.021 + 0.018 * Math.sin(pi * v) - 0.017 * u ** 3),
            tyre);
        }
      } else if (suv) {
        panel(stations, 3, (q, v) => nose(d, q, sill + 0.139 * v + 0.029 * (1 - q * q) * v, 0.011), tyre);
      } else if (d > 0 || !(city || corolla || wagon))
        panel(stations, 1, (q, v) => nose(d, q, sill + 0.03 * v, 0.003), trim);
    }
  }
  // Arch lip, recessed well, then the rolled outer surface of each wing.
  for (const s of sides) {
    const panel = flank(s);
    let start = pickup ? -l + 0.08 : zEnd(-1);
    const solid = (a, b) => panel(
      low ? 1 : 2, low ? 1 : 4, (u, v) => side(s, mix(a, b, u), mix(sill, ledge, v)), paint, 'body',
      (u, v) => sideNormal(s, mix(sill, ledge, v), mix(a, b, u)));
    for (const z of [back, front]) {
      if (low) {
        // Only the outer side of a wheel is visible inside a wheel well.
        const disc = (a, v, depth) => [s * (w - 0.002 - depth), r * (1 + v * Math.cos(a)), z + r * v * Math.sin(a)];
        const rim = grid(parked ? 20 : load ? 8 : 12, 0, pi * 2);
        panel(rim, 1, (a, v) => disc(a, 1, tread * v), tyre);
        panel(rim, 1, (a, v) => disc(a, v, 0), tyre);
        panel(grid(parked ? 16 : load ? 5 : 8, 0, pi * 2), 1, (a, v) => disc(a, 0.607 * v, -0.006), silver);
        if (parked) panel(grid(10, 0, pi * 2), 1, (a, v) => disc(a, 0.254 * v, -0.009), black);
      }
      const arc = (u, extra = 0) => {
        const theta = u * pi, rad = lip + extra;
        return [z - rad * Math.cos(theta), r + rad * Math.sin(theta)];
      };
      const n = low ? 6 : 14, angles = grid(n);
      const bend = (u, off = 0) => {
        const [zz, y] = arc(u, off);
        return side(
          s, zz, y, 0.022 - 0.006 * (off > 0) - 0.016 * (off > 0) * (1 - Math.min(1, 10 * u, 10 * (1 - u))));
      };
      const end = low ? 0 : suv ? 0.039 : hiace ? 0.028 : 0.016;
      if (pickup && z === front) {
        solid(start, b - 0.094);
        start = b;
      }
      solid(start, z - lip - end);
      start = z + lip + end;
      panel(angles, low ? 1 : 2, (u, v) => {
        const [zz, y] = arc(u, end);
        return side(s, zz, mix(y, ledge, v), 0.016 * (1 - v) ** 2 * Math.min(1, 10 * u, 10 * (1 - u)));
      }, paint);
      for (const d of sides) {
        const at = z + d * (lip + end);
        flank(-d * s)(1, 2, (u, v) => side(s, at - d * (end + 0.019 * (1 - v)) * u, mix(sill, r, v), 0.022 * u * v), paint);
        if (!low)
          panel(
            1, 2, (u, v) => side(s, at - d * (end + 0.019 * (1 - v)), mix(sill, r, v), 0.022 * v - 0.17 * u), rubber);
      }
      if (!low) {
        panel(angles, 1, (u, v) => bend(u, v * end), suv ? trim : hiace ? 0xb6b6b3 : paint);
        panel(angles, 1, (u, v) => shift(bend(u), -s * 0.17 * v, 0, 0), rubber);
        panel(angles, 1, (u, v) => side(s, arc(u)[0], mix(sill, arc(u)[1], v), -0.168), black);
      }
    }
    solid(start, zEnd(1));
    panel(
      low ? 3 : 7, low ? [0, 0.65, 1] : band,
      (u, v) => {
        const z = mix(pickup ? b : zEnd(-1), zEnd(1), u);
        return side(s, z, mix(ledge, belt(z), v));
      },
      paint, 'body',
      (u, v) => {
        const z = mix(pickup ? b : zEnd(-1), zEnd(1), u);
        return sideNormal(s, mix(ledge, belt(z), v), z);
      });
    if (!low) {
      panel(
        6, 2, (u, v) => side(s, mix(pickup ? b : back + lip, front - lip, u), sill + (suv ? 0.14 : 0.047) * v, 0.008),
        suv ? tyre : trim);
      panel(
        6, 1, (u, v) => side(s, mix(pickup ? b : back + lip, front - lip, u), sill + (suv ? 0.108 : 0.051) + 0.013 * v, 0.004),
        silver);
    }
  }
  box(0, mehran ? 0.327 : 0.307, 0, width - 0.404, mehran ? 0.122 : 0.236, length - 0.62, black);

  // A rounded roof and four panes share the same corners. Expand the rear pillar
  // behind the third window. Roof turns down towards both screens.
  const rise = van ? 0.021 : flat ? 0.024 : civic ? 0.018 : sedan ? 0.05 : 0.046;
  const widthRatio = van ? 0.946 : mehran ? 0.818 : flat ? 0.862 : civic ? 0.834 : 0.79;
  const roofH = (t, x) => h - (flat ? 0.048 : 0.039) * x * x - rise * (2 * t - 1) ** 2;
  const roofW = t => w * (widthRatio - 0.047 * (2 * t - 1) ** 2);
  const rearCurve = x => crown(-1, x)[2] - zEnd(-1);
  const roofZ = (t, x) => van ? mix(zEnd(-1) + 0.081 + 0.82 * rearCurve(x), tf + 0.072 * (1 - x * x), t) :
                                mix(tb, tf, t) + 0.072 * (2 * t - 1) * (1 - x * x);
  const roof = (t, x) => [x * roofW(t), roofH(t, x), roofZ(t, x)];
  panel(low ? 3 : 7, low ? 2 : 6, (u, t) => roof(t, 2 * u - 1), paint);
  const rail = (s, t, v) => {
    const z = mix(van ? zEnd(-1) : b, van ? zEnd(1) : f, t), y = belt(z);
    return [
      s * (mix(sideX(y, z), roofW(t), v) + (van ? 0.013 : 0.036) * Math.sin(pi * v)), mix(y, roofH(t, 1), v),
      mix(z, roofZ(t, 1), v)
   ];
  };
  const screen = (d, x, v) => {
    const t = d > 0 ? 1 : 0, foot = rail(1, t, 0);
    if (van) {
      const end = crown(d, x);
      return [
        mix(end[0] / foot[0], x, v) * rail(1, t, v)[0],
        mix(end[1], roofH(t, x), v),
        mix(end[2], roofZ(t, x), v),
      ];
    }
    return [
      x * rail(1, t, v)[0], mix(foot[1] - (d < 0 && !flat && !sedan ? 0.092 * (1 - x ** 4) : 0), roofH(t, x), v),
      mix(foot[2] + d * 0.028 * (1 - x * x), roofZ(t, x), v) + d * 0.027 * (1 - x * x) * Math.sin(v * pi)
   ];
  };
  // The backing follows the window. Extend its outline by 20 mm and
  // lift the glass 3 mm above it. No separate strips at the corners.
  function pane(fn, axis, width, height) {
    const lateral = axis[0] !== 0;
    const face = sign => lateral ? flank(sign * axis[0]) : endPanel(sign * axis[2]);
    const rows = low ? [0, 0.5, 1] : [0, 0.056, 0.217, 0.5, 0.783, 0.944, 1];
    const span = (p, q) => Math.hypot(...p.map((v, i) => v - q[i]));
    const dx = 0.02 / span(fn(0, 0.5), fn(1, 0.5)), dy = 0.02 / span(fn(0.5, 0), fn(0.5, 1));
    const edge = (v, i) => {
      const round = 1 - Math.sqrt(Math.max(0, 1 - clamp((Math.abs(2 * v - 1) - 0.56) / 0.44) ** 2));
      return i + (i ? -1 : 1) * ((lateral && i ? 0.045 : width) + (lateral ? 0.024 : 0.043) * round);
    };
    const at = (u, v, pad = 0) => {
      const a = mix(edge(v, 0), edge(v, 1), u) + (2 * u - 1) * pad * dx;
      const b = mix(height, 1 - height, v) + (2 * v - 1) * pad * dy;
      return fn(a, b);
    };
    const n = low ? 4 : 6, pad = low ? 0 : 1;
    if (!low) {
      // Keep the two meshes on identical grid lines. Rescaling the whole
      // backing can make it cross the glass on a tightly curved corner.
      face(1)(n, rows, (u, v) => at(u, v), black);
      for (const edge of [0, 1]) {
        face(2 * edge - 1)(1, rows, (u, v) => at(edge, v, u), black);
        face(2 * edge - 1)(n, 1, (u, v) => at(u, edge, v), black);
      }
    }
    face(1)(n, rows, (u, v) => {
      const p = at(u, v);
      return low ? p : p.map((value, i) => value + 0.003 * axis[i]);
    }, 0x293e49, low ? 'body' : 'glass');
    for (const i of [0, 1]) {
      const ex = v => edge(v, i) + (2 * i - 1) * pad * dx;
      const ey = v => mix(height - pad * dy, 1 - height + pad * dy, v);
      const color = swift && (lateral && i === 0 || axis[2] === -1) ? black : paint;
      face(2 * i - 1)(1, rows, (u, v) => fn(mix(ex(v), i, u), ey(v)), color);
      face(2 * i - 1)(n, 1, (u, v) => fn(mix(edge(i, 0) - pad * dx, edge(i, 1) + pad * dx, u), mix(ey(i), i, v)), paint);
      for (const j of [0, 1]) face(i === j ? 1 : -1)(1, 1, (u, v) => fn(mix(ex(j), i, u), mix(ey(j), j, v)), color);
    }
  }
  for (const d of sides) {
    // Bonnet or hatch top. Match the body edge to the lower screen seal.
    if (pickup && d < 0) {
      // The cab ends at b. The bed and its guard sit behind a gap.
      const tail = -l + 0.08, head = b - 0.094, span = head - tail, mid = (tail + head) / 2;
      const deck = ledge + 0.031, board = 0.323, outer = w - 0.022;
      panel(low ? 2 : 8, low ? 1 : 4, (u, v) => {
        const y = mix(sill, belt(b), v), x = 2 * u - 1;
        return [x * sideX(y, b), y, b - 0.028 * (1 - x * x) * v];
      }, paint);
      box(0, ledge, mid, outer * 2, 0.062, span, trim);
      box(0, deck + board / 2, tail + 0.017, outer * 2, board, 0.034, paint);
      box(0, deck + board / 2, head - 0.017, outer * 2, board, 0.034, paint);
      box(0, 0.417, tail + 0.04, width - 0.145, 0.382, 0.094, black);
      box(0, 0.372, -l + 0.047, width - 0.038, 0.191, 0.094, tyre);
      for (const s of sides) {
        box(s * (outer - 0.018), deck + board / 2, mid, 0.036, board, span - 0.068, paint);
        if (!low) {
          box(s * (outer - 0.049), 1.123, head - 0.033, 0.033, 0.94, 0.034, trim);
          box(s * 0.435, deck, tail - 0.014, 0.097, 0.036, 0.03, silver);
          box(s * 0.577, deck + 0.231, tail - 0.009, 0.036, 0.103, 0.017, trim);
          box(s * (outer - 0.016), deck + board, mid, 0.043, 0.021, span, silver);
        }
      }
      if (!low) {
        for (let j = 0; j < 4; j++)
          box(0, 1.061 + j * 0.172, head - 0.033, 2 * outer - 0.091, 0.024, 0.033, trim);
        for (let j = -4; j <= 4; j++) box(j * 0.13, deck + 0.005, mid, 0.025, 0.01, span - 0.076, 0x4d4e50);
        box(0, deck + board - 0.012, tail - 0.006, outer * 2, 0.017, 0.016, silver);
      }
    } else if (!van)
      endPanel(d)(stations, low ? 1 : 2, (q, v) => {
        const a = crown(d, q), end = screen(d, q, 0);
        return [
          mix(a[0], end[0], v), mix(a[1], end[1], v) + 0.016 * (1 - q * q) * Math.sin(v * pi), mix(a[2], end[2], v)
       ];
      }, swift && d < 0 ? black : paint);
    pane(
      (u, v) => screen(d, 2 * u - 1, v), [0, 0, d],
      van               ? 0.106 :
        mehran && d < 0 ? 0.071 :
                          0.056,
      van ? 0.149 : 0.079);
  }
  for (const s of sides) {
    const panel = flank(s);
    const begin = van || pickup ? 0.047 : mehran ? 0.136 : sedan ? 0.17 : 0.111;
    const frame = (t, v, off = 0.009) => shift(rail(s, t, v), s * (off + (low ? 0.017 : 0)), 0, 0);
    pane((t, v) => rail(s, t, v), [s, 0, 0], begin, 0.069);
    for (const [t, span] of (
           pickup ? [] :
             van  ? [[0.317, 0.024], [0.639, 0.032], [0.753, 0.015]] :
                    [[0.254, 0.01], [0.596, 0.039]])) {
      panel(1, low ? 2 : 6, (u, v) => frame(t + (u - 0.5) * span, 0.035 + 0.89 * v, 0.01), black);
      if (t > 0.5 && !low && (t < 0.7))
        panel(1, 6, (u, v) => frame(t + (u - 0.5) * 0.025, 0.031 + 0.91 * v, 0.014), paint);
    }
    if (!low) {
      const handle = (z) => {
        const y = belt(z) - 0.097;
        const at = (u, v, offset) => side(s, z + u * 0.094, y + v * 0.043, offset);
        flank(-s)(8, 1, (u, v) => at(0.59 * v * Math.cos(2 * pi * u), v * Math.sin(2 * pi * u), 0.007), 0x444850);
        panel(
          3, 2,
          (u, v) => at(
            2 * u - 1, (2 * v - 1) * 0.54 * (0.96 - (2 * u - 1) ** 6 * 0.57),
            0.012 + 0.018 * Math.sin(pi * u) + 0.009 * Math.sin(pi * v)),
          silver);
      };
      for (const z of pickup ? [b + 0.18] :
             swift           ? [mix(b, f, 0.596) + 0.172] :
             van             ? [mix(b, f, 0.568), mix(b, f, 0.716)] :
                               [mix(b, f, begin) + 0.241, mix(b, f, 0.596) + 0.181])
        handle(z);
      if (swift) {
        panel(3, 6, (u, v) => frame(0.21 + u * 0.054, 0.414 + 0.47 * v, 0.024), black);
        panel(1, 3, (u, v) => frame(0.226 + u * 0.02, 0.501 + 0.276 * v, 0.027), trim);
      }
      if (suv || wagon) {
        box(s * w * 0.655, h - 0.003, (tf + tb) * 0.5, 0.04, 0.04, (tf - tb) * 0.91, silver);
        if (suv) panel(8, 1, (u, v) => side(s, mix(zEnd(-1), zEnd(1), u), 0.941 + v * 0.022, 0.008), silver);
      }
      if (van) {
        panel(4, 1, (u, v) => side(s, mix(b + 0.04, mix(b, f, 0.53), u), waist - 0.153 + 0.042 * v, 0.009), trim);
        panel(4, 1, (u, v) => side(s, mix(b + 0.04, mix(b, f, 0.53), u), waist - 0.13 + 0.012 * v, 0.012), silver);
        if (bolan) {
          const rack = h + 0.056;
          box(s * w * 0.741, rack, (tf + tb) * 0.5, 0.027, 0.036, tf - tb, trim);
          for (const t of [0.09, 0.5, 0.91]) {
            const z = mix(tb, tf, t);
            box(s * w * 0.741, h - 0.012, z, 0.042, 0.124, 0.063, black);
            if (s === 1) box(0, rack, z, width * 0.765, 0.021, 0.034, silver);
          }
        }
      }
      if (worn && !bolan)
        panel(10, 1, (u, v) => side(s, mix(back + lip, front - lip, u), 0.478 + v * 0.041, 0.024), trim);
      for (const z of pickup ? [b] :
             van             ? [mix(b, f, 0.639), mix(b, f, 0.317)] :
                               [mix(b, f, 0.596), mix(b, f, begin)]) {
        const first = !pickup && !van && z < back + lip;
        panel(1, [-1, -0.66, -0.33, ...band], (u, v) => {
          const t = v + 1;
          const a = z + (first ? Math.min(0.574, back + lip - z + 0.06) : 0.031) * (1 - t * 0.5) + u * 0.006;
          const y = v < 0 ? mix(sill + 0.055, ledge, t) : mix(ledge, belt(a), v);
          return side(s, a, y, 0.008);
        }, seam);
      }
      const mirrorZ = f - 0.176, my = belt(mirrorZ) + 0.069;
      if (load) {
        // Fold the mirrors against the cab for the narrow lanes.
        box(s * (w-.014),my,mirrorZ,.05,.129,.171,black);
        box(s * (w-.014),my,mirrorZ-.089,.042,.111,.009,silver);
        continue;
      }
      box(s * w, my - 0.031, mirrorZ, 0.168, 0.032, 0.075, black);
      flank(-s)(grid(8, 0, 2 * pi), [-1, -0.74, 0.48, 1], (a, t) => {
        const radius = 1 - 0.32 * t ** 4;
        return [
          s * (w + 0.076 + 0.093 * Math.cos(a) * radius), my + 0.062 * Math.sin(a) * radius, mirrorZ + 0.066 * t
       ];
      }, paint);
      box(s * (w + 0.076), my, mirrorZ + 0.029, 0.115, 0.069, 0.077, paint);
      box(s * (w + 0.076), my, mirrorZ - 0.063, 0.143, 0.075, 0.021, black);
      box(s * (w + 0.076), my, mirrorZ - 0.075, 0.124, 0.059, 0.007, 0x677f8b);
    }
  }

  const rearRows = tails[id];
  const headRows = heads[id] ?? (van || pickup ? heads.van : sedan ? heads.saloon : heads.cultus);
  const wrap = (d, s, q, y, offset) => {
    if (pickup && d < 0) return [s * q * w, y, -l - offset];
    const top = belt(zEnd(-1));
    if (d > 0 || y <= top || !(wagon || hiace)) return nose(d, s * q, y, offset);
    if (hiace) return shift(screen(-1, s * q, (y - top) / (h - top)), 0, 0, -offset);
    const p = nose(d, s * q, top, offset);
    const v = clamp((y - top) / (h - top));
    return [mix(p[0], s * roofW(0), v), y, mix(p[2], tb, v)];
  };
  // Lens outline in coordinates along the rounded corner. Red, clear and
  // amber sections occupy the same curved shell, above a recessed black seal.
  for (const s of sides) {
    for (const d of sides) {
      const rows = d < 0 ? rearRows : headRows;
      const light = (color, key, start, end, left, right, out) => {
        const range = rows.slice(start, end);
        const samples = low ? [rows[0], rows[Math.floor(rows.length / 2)], rows.at(-1)] : range;
        panel(
          low                      ? 2 :
            city || corolla || suv ? 5 :
                                     3,
          samples, (u, [y, a, b]) => {
            const q = mix(a, b, mix(left, right, u));
            return wrap(d, s, q, y, out + 0.006 * Math.sin(u * pi));
          }, color, low ? 'body' : key);
      };
      const key = d < 0 ? 'taillights' : 'headlights', color = d < 0 ? 0xa60f1e : 0xc5ceca;
      if (d > 0 && !low && (bolan || mehran || alto || swift || id === 'cultus')) {
        // Form the face and the turn lamp on one curve. A second sheet
        // above the face would leave a gap in the view from the side.
        const lamp = (u, [y, a, b]) => {
          const depth = (bolan ? 0.022 : 0.014) + 0.012 * Math.sin(pi * u);
          return wrap(1, s, mix(a, b, u), y, depth);
        };
        const edge = (u, row) => lamp(u * 0.035, row);
        panel(1, rows, edge, trim);
        panel([0.035, 0.247, 0.49, 0.68, 0.815], rows, lamp, 0xd8e1e1, key);
        panel(1, rows, (u, row) => lamp(0.815 + u * 0.15, row), 0xc97a21, 'indicator');
        panel(1, rows, (u, row) => lamp(0.965 + u * 0.035, row), trim);
      } else if (d < 0 && (corolla || city) && !low) {
        // Split the lens along shared edges. The clear band ends exactly
        // where the red face begins, even at the tight outside bend.
        const cols = [0, 0.17, 0.32, 0.48, 0.65, 0.78, 0.9, 1];
        for (let j = 0; j < rows.length - 1; j++) {
          const clear = j === 2;
          for (let i = 0; i < cols.length - 1; i++) {
            const orange = clear && i === 5, white = clear && i < (city ? 2 : 5);
            panel(
              [cols[i], cols[i + 1]], [rows[j], rows[j + 1]],
              (u, [y, a, b]) => {
                const q = mix(a, Math.min(b, 0.923), u);
                return wrap(d, s, q, y, 0.011 + 0.006 * Math.sin(pi * u));
              },
              orange  ? 0xae5e15 :
                white ? 0xd9d9cd :
                        0x970c18,
              orange  ? 'indicator' :
                white ? 'body' :
                        key);
          }
        }
      } else if (low)
        light(color, key, 0, rows.length, 0, 1, d > 0 && bolan ? 0.031 : 0.017);
      else {
        light(black, 'body', 0, rows.length, -0.04, 1.04, 0.005);
        light(d < 0 ? 0xaa061c : 0xd3dfdf, key, 0, rows.length, 0, 1, 0.014);
        if (d < 0 && (suv || swift || pickup)) {
          light(0xe6e4e1, 'body', 1, 3, 0.21, 0.85, 0.022);
          light(0xb85516, 'indicator', 1, 3, 0.62, 0.916, 0.026);
          if (swift) light(0xf14931, key, 3, 5, 0.056, 0.957, 0.026);
        } else if (d < 0 && civic) {
          light(0xc50e23, key, 0, 4, 0.12, 0.51, 0.024);
          light(0x75635d, 'body', 2, 5, 0.06, 0.43, 0.026);
          light(0xb86d26, 'indicator', 3, 5, 0.14, 0.32, 0.032);
        } else if (d < 0 && (bolan || every || hiace)) {
          if (every) {
            light(0xe8e6dc, 'body', 0, 4, 0, 0.32, 0.023);
            light(0xd39634, 'indicator', 1, 3, 0, 0.26, 0.029);
          } else {
            light(0xc5ced1, 'body', 1, 3, 0, 0.92, 0.025);
            light(0xc57924, 'indicator', 3, 5, 0, 0.94, 0.025);
          }
        } else if (d < 0 && wagon) {
          light(0xc81324, key, 0, 3, 0.05, 0.93, 0.022);
          light(0xdededa, 'body', 2, 6, 0.034, 0.731, 0.023);
          light(0xce7b2b, 'indicator', 3, 5, 0.12, 0.49, 0.026);
        } else if (d < 0 && old) {
          light(0x850d17, key, 0, 4, 0.13, 0.985, 0.017);
          light(0xdb2332, key, 3, 7, 0.49, 0.852, 0.02);
          light(0xd9cfb6, 'body', 2, 5, 0.04, 0.27, 0.021);
          light(0xbd7223, 'indicator', 2, 4, 0.098, 0.22, 0.025);
        } else if (d < 0 && mehran) {
          light(0xe1dfd8, 'body', 2, 5, 0.02, 0.99, 0.023);
          light(0xc77a30, 'indicator', 2, 4, 0.61, 0.98, 0.028);
        } else if (d < 0 && alto) {
          light(0xf1eee2, 'body', 1, 3, 0.09, 0.87, 0.022);
          light(0xd18c3c, 'indicator', 1, 3, 0.15, 0.38, 0.026);
        } else if (d < 0) {
          light(0xe3142b, key, 6, 10, 0.61, 0.92, 0.02);
          light(0xd5dad7, 'body', 1, 6, 0.04, 0.409, 0.022);
          light(0xa77b46, 'indicator', 4, 6, 0.16, 0.272, 0.026);
        } else
          light(0xed7f1d, 'indicator', 1, 4, 0.81, 0.97, 0.032);
      }
    }
  }
  // Seven short strokes form each character. The plate numbers are fictional.
  const strokes = [
    [0, 1, 1, 1], [1, 0.5, 1, 1], [1, 0, 1, 0.5], [0, 0, 1, 0], [0, 0, 0, 0.5], [0, 0.5, 0, 1],
    [0, 0.5, 1, 0.5]
 ];
  for (const d of sides) {
    const y = d < 0 ? plateY : 0.392, z = pickup && d < 0 ? -l - 0.011 : nose(d, 0, y, d > 0 ? 0.051 : 0.025)[2];
    box(0, y, z, 0.39, 0.14, 0.02, worn ? 0xdddacf : 0xe8e7de);
    if (!low) {
      box(-d * 0.154, y, z + d * 0.011, 0.063, 0.132, 0.006, worn ? 0x40784b : 0x4385ab);
      const digits = ['012345', '12', '01346', '01236', '1256', '02356', '023456', '012', '0123456', '012356'];
      const number = Object.keys(types).indexOf(id) * 53 + 128;
      const glyphs = ['01456', '012456', '012356', ...String(number).split('').map(n => digits[n])];
      glyphs.forEach((glyph, j) => {
        for (const stroke of glyph) {
          const [a, b, c, e] = strokes[stroke];
          panel(
            1, 1,
            (u, v) =>
              [d * (j * 0.044 - 0.105 + (j > 2 ? 0.021 : 0) + mix(a, c, u) * 0.026 + 0.008 * u),
               y - 0.043 + 0.076 * mix(b, e, v) + v * 0.008, z + d * 0.012],
            black);
        }
      });
    }
  }
  const grille = (a, b, width) =>
    panel(low ? 2 : 10, low ? 1 : 3, (u, v) => nose(1, (u - 0.5) * width, mix(a, b, v), 0.018), black);
  if (suv) {
    panel(
      low ? 4 : 14, 1, (u, v) => nose(-1, (u - 0.5) * 1.18, 1.035 + v * 0.063, 0.028), low ? 0xa60f1e : 0xdd1029,
      low ? 'body' : 'taillights');
    grille(0.436, 0.918, 1.023);
    if (!low)
      for (const s of sides)
        for (let j = -3; j <= 3; j++) {
          panel(
            1, 4, (u, v) => nose(1, j * 0.124 + s * (0.235 * (v - 0.5) + u * 0.013), 0.46 + 0.436 * v, 0.031),
            silver);
        }
    if (!low)
      for (let i = 0; i < 5; i++)
        panel(8, 1, (u, v) => nose(1, u - 0.5, 0.51 + 0.083 * i + 0.013 * v, 0.03), 0x676b72);
  } else if (swift) {
    panel(8, 4, (u, v) => nose(1, (u - 0.5) * (0.83 + 0.203 * Math.sin(v * pi)), 0.365 + v * 0.355, 0.018), black);
  } else if (mehran) {
    grille(0.578, 0.751, 0.99);
    if (!low) for (let i = 0; i < 5; i++)
      panel(6, 1, (u, v) => nose(1, (u - 0.5) * 0.974, 0.589 + i * 0.034 + v * 0.008, 0.024), 0x3e4447);
  } else if (bolan) {
    panel(low ? 6 : 16, low ? 1 : 3, (u, v) => nose(1, (u - 0.5) * (1.682 - 0.071 * (2*v-1)**2), 0.541 + v * 0.314, 0.007), black);
  } else if (hiace) {
    grille(0.659, 0.866, 0.948);
    if (!low) {
      for (const y of [0.673, 0.787, 0.842])
        panel(9, 1, (u, v) => nose(1, (u - 0.5) * 0.98, y + 0.021 * v, 0.025), 0xdde1e5);
    }
  } else if (!alto)
    grille(0.574, sedan ? 0.717 : 0.761, sedan ? 0.809 : 1.04);
  grille(0.259, 0.424, 1.12);
  if (!low) {
    if (alto) {
      for (let j = 0; j < 4; j++)
        panel(1, 2, (u, v) => nose(1, 0.197 + 0.073 * j + 0.031 * u, 0.608 + 0.134 * v, 0.027), black);
    }
    if (civic) {
      for (const s of sides) {
        panel(6, 2, (u, v) => nose(-1, s * (0.54 + 0.36 * u), 0.339 + v * 0.112 + 0.047 * u, 0.008), black);
        panel(4, 1, (u, v) => nose(-1, s * (0.706 + 0.109 * u), 0.359 + v * 0.079 + 0.04 * u, 0.017), 0x891022);
      }
    }
    if (van) {
      for (const sign of sides) {
        panel(5, 1, (u, v) => shift(screen(1, sign * (0.05 + u * 0.537), 0.193 + 0.017*v + 0.027*u), 0, 0, 0.012), black);
        panel(4, 1, (u, v) => nose(1, sign * (0.53 + 0.156*u), 0.264 + 0.059*v, 0.054), 0x997543);
      }
      panel(6, 1, (u, v) => nose(-1, (u - 0.5) * 1.41, waist - 0.061 + v * 0.017, 0.013), silver);
      if (bolan) panel(8, 1, (u, v) => nose(-1, (u - 0.5) * 1.11, 0.768 + v * 0.059, 0.056), black);
    }
    if (city || corolla || wagon) {
      panel(
        12, 1,
        (u, v) => nose(
          -1, (u - 0.5) * (wagon ? 1.188 : 0.75),
          plateY + 0.103 + v * (wagon ? 0.065 : 0.036) + 0.009 * (2 * u - 1) ** 2, 0.027),
        0xdbe2e3);
      panel(
        8, 1, (u, v) => nose(1, (u - 0.5) * 1.34, 0.696 + v * (city ? 0.05 : 0.023) + 0.04 * (2 * u - 1) ** 2, 0.029),
        silver);
      panel(14, 3, (u, v) => nose(-1, (u - 0.5) * 1.537, sill + v * (0.09 + 0.047 * (2 * u - 1) ** 4), 0.006), tyre);
    } else if (old) {
      for (let i = -4; i <= 4; i++)
        panel(1, 2, (u, v) => nose(1, i * 0.079 + u * 0.014, 0.58 + 0.133 * v, 0.024), silver);
    } else if (!suv && !swift && !alto && !bolan && !hiace && !mehran)
      for (let i = 0; i < 3; i++)
        panel(10, 1, (u, v) => nose(1, u - 0.5, 0.618 + i * 0.055 + v * 0.012, 0.024), silver);
    if (!pickup) panel(
      stations.filter(q => Math.abs(q) <= 0.657), 1, (q, v) => nose(-1, q, ledgeY + 0.02 + 0.009 * v, 0.012), seam);
    if (!pickup) for (const s of sides) {
      panel(
        1, 8, (u, v) => nose(-1, s * (0.651 + 0.023 * v + 0.008 * u), mix(ledgeY + 0.023, belt(zEnd(-1)), v), 0.005),
        seam);
      panel(1, 5, (u, v) => nose(-1, s * (0.67 + 0.33 * v), ledgeY + 0.02 + 0.009 * u + v * 0.065, 0.005), seam);
    }
    if (!city && !corolla && !wagon && !pickup && !bolan && !civic)
      panel(
        5, 3,
        (u, v) => nose(
          -1, 0.214 * (u - 0.5), (plateY > 0.6 ? plateY + 0.104 : 0.754) + 0.054 * v * (1 - (2 * u - 1) ** 6),
          0.011 + 0.014 * Math.sin(v * pi)),
        trim);
    if (!sedan && !flat)
      panel(10, 3, (u, v) => {
        const x = 2 * u - 1;
        return shift(roof(0, x), 0, -v * (0.061 - 0.024 * x * x), -0.066 * v * (1 - x ** 6));
      }, paint);
    if (!mehran && !bolan && !pickup)
      panel(
        4, 1, (u, v) => shift(screen(-1, (u - 0.5) * 0.411, (van ? 0.878 : 0.887) + v * 0.045), 0, 0, -0.018),
        0xb40f21, 'taillights');
    if (worn) panel(2, 1, (u, v) => shift(screen(-1, 0.41 + 0.218 * u, 0.21 + 0.099 * v), 0, 0, -0.007), 0xd6ac52);
    if (!sedan && !mehran && !bolan && !pickup)
      rod(
        shift(screen(-1, -0.55, 0.157), 0, 0, -0.025), shift(screen(-1, 0.08, 0.189), 0, 0, -0.028), 0.012, black, 6);
    const exhaustY = mehran ? 0.294 : suv ? 0.259 : 0.221;
    rod([w * 0.52, exhaustY + 0.044, -l + 0.394], [w * 0.52, exhaustY, -l + 0.164], 0.034, 0x575350, 8);
    rod([w * 0.52, exhaustY, -l + 0.166], [w * 0.52, exhaustY, -l + 0.161], 0.025, black, 8);
  }
  load?.(k, low);
  const group = k.finish();
  const body = group.getObjectByName('body').geometry.attributes;
  const tone = new T.Color(), sand = new T.Color(0x918275);
  for (let i = 0; !low && i < body.position.count; i++) {
    const y = body.position.getY(i);
    if (y > 0.56) continue;
    const fade = (worn ? 0.42 : 0.21) * clamp(1 - y / 0.56);
    tone.fromBufferAttribute(body.color, i);
    if (tone.getHex() === paint) tone.multiplyScalar(1 - fade);
    else tone.lerp(sand, fade);
    body.color.setXYZ(i, tone.r, tone.g, tone.b);
  }
  if (!low)
    for (const s of sides)
      for (const z of [back, front])
        group.add(roadWheel(s * (w - tread * 0.5 + 0.001), z, r, tread, mehran ? 6 : old ? 10 : 8, !!load));
  return group;
}
