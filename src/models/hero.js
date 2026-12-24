import { loft, sweep } from '../ride/shapes.js';
// The ride camera looks down -Z. Dimensions in metres and masses in kg.
import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { kit, V } from './kit.js';

export const JOINTS = [];
function joint(name, parent, start, end, radius, mass) {
  const length = V(...end).distanceTo(V(...start));
  JOINTS.push({ name, parent, start, end, length, radius, mass });
}
joint('pelvis', null, [0, 0.848, 0.232], [0, 0.984, 0.193], 0.113, 11);
joint('chest', 'pelvis', [0, 0.984, 0.193], [0, 1.34, -0.025], 0.142, 24);
joint('head', 'chest', [0, 1.34, -0.025], [0, 1.614, -0.133], 0.123, 5.5);
for (const s of [-1, 1]) {
  const n = s < 0 ? '_left' : '_right';
  joint('upper_arm' + n, 'chest', [s * 0.19, 1.291, 0.006], [s * 0.365, 1.075, 0.054], 0.063, 2.1);
  joint('lower_arm' + n, 'upper_arm' + n, [s * 0.365, 1.075, 0.054], [s * 0.302, 1.016, -0.249], 0.049, 1.4);
  joint('hand' + n, 'lower_arm' + n, [s * 0.302, 1.016, -0.249], [s * 0.295, 1.025, -0.349], 0.039, 0.52);
  joint('thigh' + n, 'pelvis', [s * 0.102, 0.858, 0.226], [s * 0.199, 0.606, -0.091], 0.084, 7.4);
  joint('shin' + n, 'thigh' + n, [s * 0.199, 0.606, -0.091], [s * 0.176, 0.291, 0.154], 0.058, 3.62);
  joint('foot' + n, 'shin' + n, [s * 0.176, 0.291, 0.154], [s * 0.174, 0.254, -0.02], 0.052, 1.13);
}
export const RIDING_POSE = Object.fromEntries(JOINTS.map((j) => [j.name, j]));
const dark = 0x1b1b20,
  metal = 0xc7c6c0,
  copper = 0xb45a2d,
  hide = 0x49291e,
  denim = 0x35435a;
function named(parent, obj, name, p = [0, 0, 0]) {
  obj.name = name;
  obj.position.set(...p);
  parent.add(obj);
  return obj;
}
function ball(k, p, r, c, sy = r, sz = r) {
  k.geo(new T.SphereGeometry(1, 12, 8).scale(r, sy, sz).translate(...p), c);
}
export function buildHeroRider() {
  const root = new T.Group();
  const bones = JOINTS.map((j) => named(root, new T.Bone(), j.name, j.start));
  root.updateMatrixWorld();
  const skeleton = new T.Skeleton(bones);
  for (const part of ['suit', 'gloves']) {
    const geo = [];
    JOINTS.forEach((j, i) => {
      if (/lower_arm|hand/.test(j.name) !== (part === 'gloves')) return;
      const k = kit();
      garment(k, j);
      const m = k.finish().children[0],
        g = m.geometry,
        n = g.attributes.position.count;
      const indices = new T.Uint16BufferAttribute(new Uint16Array(n * 4), 4),
        weights = new T.Float32BufferAttribute(new Float32Array(n * 4), 4);
      for (let v = 0; v < n; v++) {
        indices.setX(v, i);
        weights.setX(v, 1);
      }
      g.setAttribute('skinIndex', indices);
      g.setAttribute('skinWeight', weights);
      geo.push(g);
    });
    const mesh = named(
      root,
      new T.SkinnedMesh(
        mergeGeometries(geo),
        new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, roughness: 0.64 }),
      ),
      part,
    );
    mesh.bind(skeleton);
    mesh.frustumCulled = false;
    mesh.castShadow = mesh.receiveShadow = true;
  }
  return root;
}
const head = V(0, 0.985, -0.4);
function part(parent, k, name, p = [0, 0, 0]) {
  const m = k.finish().children[0];
  m.geometry.translate(...p.map((x) => -x));
  return named(parent, m, name, p);
}
function tube(k, p, r, c, n = 8, m = 7, caps = true, bump = null) {
  k.geo(sweep(p, r, { nu: n, nv: m, caps, bump }), c);
}
function glove(k, s) {
  const P = (a, b, h) => [s * (0.294 + a - 0.25 * b), 1.025 + h - 0.083 * a, -0.336 + 0.257 * a + b];
  // Knuckles sweep over the grip, fingers curl underneath. The thumb opposes them.
  tube(
    k,
    [P(0, 0.087, -0.008), P(0, 0.046, 0.01), P(0, 0.01, 0.024)],
    (t) => [0.034 + 0.01 * t, 0.018],
    0x64371e,
    7,
    10,
  );
  for (let i = 0; i < 4; i++) {
    const a = (i - 1.5) * 0.021,
      r = [0.011, 0.0112, 0.0108, 0.0096][i];
    tube(
      k,
      [
        P(a, 0.034, 0.025),
        P(a, 0.008, 0.032),
        P(a, -0.017, 0.026),
        P(a, -0.029, 0.006),
        P(a, -0.02, -0.019),
        P(a, 0, -0.025),
      ],
      (t) => r * (1.07 - 0.22 * t),
      0x794527,
      10,
      7,
    );
    ball(k, P(a, 0.018, 0.044), 0.0087, 0x39231b, 0.005, 0.012);
  }
  tube(
    k,
    [P(-0.02, 0.064, -0.002), P(-0.04, 0.036, -0.009), P(-0.044, 0.009, -0.025), P(-0.021, -0.01, -0.026)],
    (t) => 0.016 - 0.005 * t,
    0x6e3d23,
  );
  tube(k, [P(0, 0.068, 0.001), P(0, 0.095, -0.009)], () => [0.029, 0.037], 0x301e19, 3, 10);
  ball(k, P(0.017, 0.078, 0.026), 0.005, 0xc09253, 0.003, 0.005);
}
function garment(k, j) {
  const { name, start: a, end: b, radius: r } = j,
    s = name.endsWith('left') ? -1 : 1;
  if (name.startsWith('hand')) return glove(k, s);
  if (name === 'pelvis') {
    ball(k, [0, 0.868, 0.228], 0.179, denim, 0.108, 0.139);
    ball(k, [0, 0.943, 0.21], 0.166, 0x31211b, 0.064, 0.123);
  } else if (name === 'chest') {
    k.geo(
      loft(
        [
          [-0.129, 0, 1.14, 1.14, 2],
          [-0.105, 0.106, 0.931, 1.32, 2.3],
          [-0.052, 0.177, 0.891, 1.337, 2.5],
          [0.025, 0.202, 0.882, 1.322, 2.3],
          [0.108, 0.152, 0.925, 1.31, 2.3],
          [0.142, 0.09, 0.969, 1.24, 2],
          [0.15, 0, 1.13, 1.13, 2],
        ],
        { nu: 24, nv: 22, shape: (x, y, z) => [x, y, z + 0.19 - (y - 0.89) * 0.588] },
      ),
      hide,
    );
    ball(k, [0, 1.313, -0.045], 0.118, 0x301d16, 0.079, 0.121);
    ball(k, [0, 0.978, 0.173], 0.163, hide, 0.084, 0.119);
    tube(
      k,
      [
        [0, 0.936, 0.05],
        [0, 1.125, -0.077],
        [0, 1.323, -0.175],
      ],
      0.004,
      metal,
      10,
      5,
    );
    tube(
      k,
      [
        [-0.151, 1.207, 0.095],
        [0, 1.205, 0.155],
        [0.151, 1.207, 0.095],
      ],
      0.004,
      0x976449,
    );
    for (const d of [-1, 1])
      tube(
        k,
        [
          [d * 0.186, 1.3, 0.026],
          [d * 0.169, 1.256, 0.081],
          [d * 0.143, 1.034, 0.201],
          [d * 0.131, 0.963, 0.232],
        ],
        0.004,
        0x785035,
      );
    tube(
      k,
      [
        [-0.185, 1.29, 0.028],
        [0, 1.28, 0.113],
        [0.185, 1.29, 0.028],
      ],
      0.005,
      0x996344,
    );
    for (const d of [-1, 1]) ball(k, [0.179 * d, 1.287, 0.004], 0.083, hide, 0.073, 0.089);
  } else if (name === 'head') {
    ball(k, a, 0.093, dark);
    ball(k, [0, 1.49, -0.091], 0.151, 0xeee1bc, 0.163, 0.174);
    ball(k, [0, 1.488, -0.161], 0.147, 0x16232b, 0.085, 0.136);
    ball(k, [0, 1.391, -0.165], 0.119, 0xddd2b7, 0.063, 0.113);
    for (const d of [-1, 1]) {
      k.rod([d * 0.139, 1.49, -0.138], [d * 0.155, 1.49, -0.138], 0.028, dark, 12);
      k.rod([d * 0.154, 1.49, -0.138], [d * 0.157, 1.49, -0.138], 0.014, metal, 10);
      tube(
        k,
        Array.from({ length: 11 }, (_, i) => [
          d * 0.03,
          1.49 + 0.161 * Math.sin(i * 0.29),
          -0.091 + 0.173 * Math.cos(i * 0.29),
        ]),
        0.009,
        copper,
        12,
        6,
      );
    }
  } else if (name.startsWith('foot')) {
    ball(k, a, 0.067, 0x291c17, 0.109, 0.075);
    ball(k, [s * 0.176, 0.244, 0.089], 0.061, 0x36221b, 0.059, 0.147);
    ball(k, [s * 0.176, 0.203, 0.089], 0.065, dark, 0.026, 0.152);
  } else {
    const arm = name.includes('arm'),
      lower = name.startsWith('lower'),
      c = arm ? hide : denim;
    const mid = (t) =>
      V(...a)
        .lerp(V(...b), t)
        .toArray();
    tube(
      k,
      [a, mid(0.5), b],
      (t) => r * (1.07 + 0.122 * Math.sin(t * 3.14159) - t * (lower ? 0.31 : 0.176)),
      c,
      13,
      10,
      true,
      (t, w) => 0.039 * Math.sin(t * 32 + 2 * Math.cos(w)),
    );
    ball(k, a, r, c);
    if (arm) tube(k, [mid(0.24), mid(0.298)], r * 1.19, 0x5c3929, 2, 10, false);
    if (name.startsWith('thigh')) tube(k, [mid(0.3), mid(0.34)], r * 1.155, 0x38455d, 2, 10, false);
    if (lower) tube(k, [mid(0.84), mid(0.96)], 0.044, 0x251a17, 3, 10, false);
    if (name.startsWith('shin')) tube(k, [mid(0.79), mid(0.94)], 0.056, 0x38231c, 3, 10, false);
  }
}
function circle(k, p, r, t, c, axle = false, arc = 2 * Math.PI) {
  const g = new T.TorusGeometry(r, t, 7, 32, arc);
  if (axle) g.rotateZ((Math.PI - arc) / 2).rotateY(Math.PI / 2);
  k.geo(g.translate(...p), c);
}
function makeWheel(parent, front) {
  const k = kit(),
    z = front ? -0.66 : 0.62;
  circle(k, [0, 0, 0], 0.262, 0.043, dark, true);
  circle(k, [0, 0, 0], 0.221, 0.015, metal, true);
  for (const s of [-1, 1]) {
    circle(k, [s * 0.023, 0, 0], 0.23, 0.006, metal, true);
    for (let i = 0; i < 16; i++) {
      const a = ((i * 2 + (s > 0 ? 1 : 0)) * Math.PI) / 16;
      k.rod(
        [s * 0.036, 0.045 * Math.sin(a + s * 0.57), 0.045 * Math.cos(a + s * 0.57)],
        [0, 0.22 * Math.sin(a), 0.22 * Math.cos(a)],
        0.0022,
        metal,
        4,
      );
    }
  }
  k.rod([-0.068, 0, 0], [0.068, 0, 0], 0.061, 0x72777a, 16);
  k.rod([-0.054, 0, 0], [-0.047, 0, 0], front ? 0.119 : 0.091, metal, 24);
  const m = named(parent, k.finish().children[0], front ? 'wheel_front' : 'wheel_rear', [0, 0.305, z]);
  if (front) m.position.sub(head);
}
function chassis(k) {
  const { rod, box } = k;
  k.geo(
    loft(
      [
        [-0.36, 0.01, 0.846, 0.858, 2],
        [-0.317, 0.092, 0.779, 0.927, 2.5],
        [-0.173, 0.144, 0.749, 0.966, 2.54],
        [-0.03, 0.135, 0.75, 0.948, 2.55],
        [0.092, 0.093, 0.753, 0.891, 2.27],
        [0.165, 0.054, 0.78, 0.836, 2],
        [0.175, 0, 0.8, 0.801, 2],
      ],
      {
        nu: 24,
        nv: 26,
        shape: (x, y, z) => [
          x * (1 - 0.17 * Math.exp(-(((z - 0.034) / 0.099) ** 2 + ((y - 0.845) / 0.056) ** 2))),
          y,
          z,
        ],
      },
    ),
    copper,
  );
  for (const s of [-1, 1]) {
    tube(
      k,
      [
        [s * 0.036, 0.927, -0.298],
        [s * 0.036, 0.964, -0.178],
        [s * 0.036, 0.949, -0.04],
        [s * 0.036, 0.893, 0.082],
        [s * 0.036, 0.837, 0.151],
      ],
      0.011,
      dark,
      14,
    );
    tube(
      k,
      [
        [s * 0.068, 0.798, -0.308],
        [s * 0.077, 0.309, -0.173],
        [s * 0.097, 0.301, 0.14],
        [s * 0.113, 0.694, 0.25],
        [s * 0.072, 0.739, -0.311],
      ],
      0.022,
      dark,
    );
    rod([s * 0.083, 0.294, 0.614], [s * 0.092, 0.393, 0.097], 0.025, dark);
    rod([s * 0.089, 0.305, 0.615], [s * 0.112, 0.707, 0.47], 0.028, metal);
    for (let i = 0; i < 9; i++)
      rod(
        [s * 0.09, 0.347 + 0.028 * i, 0.603 - 0.01 * i],
        [s * 0.09, 0.357 + 0.028 * i, 0.6 - 0.01 * i],
        0.039,
        dark,
      );
    rod([s * 0.12, 0.722, 0.141], [s * 0.091, 0.722, 0.697], 0.022, dark);
    rod([s * 0.097, 0.222, 0.101], [s * 0.224, 0.222, 0.101], 0.018, dark);
    rod([s * 0.075, 0.558, 0.188], [s * 0.081, 0.721, 0.624], 0.016, dark);
  }
  rod([0, 0.945, -0.149], [0, 0.982, -0.149], 0.043, metal, 24);
  rod([0, 0.982, -0.149], [0, 0.984, -0.149], 0.032, dark, 24);
  box(0, 0.741, 0.411, 0.224, 0.083, 0.586, hide, 0.041);
  for (let i = 0; i < 13; i++) ball(k, [0, 0.778, 0.151 + i * 0.042], 0.117, 0x42261a, 0.03, 0.029);
  ball(k, [0, 0.766, 0.708], 0.121, copper, 0.089, 0.13);
  box(0, 0.736, 0.838, 0.157, 0.042, 0.026, 0xde1a12, 0.012);
  rod([-0.149, 0.42, 0.018], [0.149, 0.42, 0.018], 0.129, 0x747478, 20);
  rod([-0.157, 0.42, 0.018], [0.157, 0.42, 0.018], 0.091, metal, 20);
  box(0, 0.59, -0.055, 0.184, 0.231, 0.193, 0x474648, 0.036);
  for (let i = 0; i < 9; i++) box(0, 0.521 + i * 0.022, -0.059, 0.216, 0.009, 0.211, metal);
  tube(
    k,
    [
      [0, 0.632, -0.148],
      [0.068, 0.569, -0.243],
      [0.126, 0.267, -0.178],
      [0.147, 0.199, 0.04],
      [0.168, 0.257, 0.378],
    ],
    0.026,
    metal,
    16,
    10,
  );
  for (const s of [-1, 1]) {
    rod([s * 0.079, 0.343, 0.616], [s * 0.144, 0.343, 0.616], 0.013, metal, 6);
    rod([s * 0.061, 0.745, 0.711], [s * 0.169, 0.745, 0.711], 0.008, dark);
    ball(k, [s * 0.17, 0.745, 0.711], 0.023, 0xe27619, 0.017, 0.028);
    k.rod([s * 0.072, 0.384, 0.01], [s * 0.163, 0.384, 0.01], 0.012, 0x484647, 6);
    k.box(0.1 * s, 0.622, 0.248, 0.022, 0.121, 0.16, copper, 0.009);
  }
  k.rod([0.169, 0.239, 0.298], [0.178, 0.342, 0.78], 0.042, metal, 16, undefined, 0.066);
  k.rod([0.178, 0.342, 0.777], [0.178, 0.345, 0.79], 0.045, dark, 16);
  for (const d of [-1, 1])
    rod([-0.105, 0.305 + d * 0.09, 0.62], [-0.105, 0.382 + d * 0.042, 0.099], 0.009, 0x625439);
  circle(k, [-0.105, 0.305, 0.62], 0.09, 0.009, dark, true);
  box(0, 0.627, 0.28, 0.183, 0.158, 0.235, dark, 0.028);
}
function instruments(k, fork, lampKit) {
  const tilt = -0.771;
  for (const s of [-1, 1]) {
    const p = [s * 0.061, 1.057, -0.452];
    const disc = (g, c) => k.geo(g.rotateX(tilt).translate(...p), c);
    disc(new T.CylinderGeometry(0.051, 0.042, 0.067, 28).rotateX(Math.PI / 2).translate(0, 0, -0.0335), dark);
    disc(new T.TorusGeometry(0.049, 0.004, 7, 32), metal);
    const dial = named(fork, new T.Group(), 'dial' + s, [s * 0.061, 0.072, -0.052]);
    dial.rotation.x = tilt;
    const needle = kit();
    needle.box(0, 0.015, 0.008, 0.003, 0.047, 0.002, 0xff4018);
    ball(needle, [0, 0, 0.009], 0.005, metal);
    const m = part(dial, needle, s < 0 ? 'needle_speed' : 'needle_rev');
    m.material = new T.MeshBasicMaterial({ vertexColors: true });
    m.rotation.z = 0.75 * Math.PI;
  }
  // The final two discs occupy adjacent regions of one atlas. The rest samples white.
  for (const s of [-1, 1])
    k.geo(
      new T.CircleGeometry(0.046, 32)
        .translate(0, 0, 0.003)
        .rotateX(tilt)
        .translate(s * 0.061, 1.057, -0.452),
      0xffffff,
    );
  // Keep the lamp movable with its own pivot but share one draw with the bars.
  const anchors = [
    named(fork, new T.Bone(), 'steering_mount'),
    named(fork, new T.Bone(), 'lamp', [0, -0.08, -0.2]),
  ];
  const sections = [k, lampKit].map((batch, i) => {
    const geo = batch.finish().children[0].geometry;
    geo.translate(-head.x, -head.y, -head.z);
    const n = geo.attributes.position.count;
    const index = new T.Uint16BufferAttribute(new Uint16Array(n * 4), 4);
    const weight = new T.Float32BufferAttribute(new Float32Array(n * 4), 4);
    for (let j = 0; j < n; j++) {
      index.setX(j, i);
      weight.setX(j, 1);
    }
    geo.setAttribute('skinIndex', index);
    geo.setAttribute('skinWeight', weight);
    return geo;
  });
  const bars = named(
    fork,
    new T.SkinnedMesh(
      mergeGeometries(sections),
      new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, roughness: 0.4, metalness: 0.2 }),
    ),
    'bars',
  );
  fork.updateWorldMatrix(true, true);
  bars.bind(new T.Skeleton(anchors));
  bars.castShadow = bars.receiveShadow = true;
  bars.frustumCulled = false;
  if (typeof document === 'undefined') return;
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 512;
  const c = canvas.getContext('2d');
  c.fillStyle = 'white';
  c.fillRect(0, 0, 1024, 512);
  for (let d = 0; d < 2; d++) {
    c.save();
    c.translate(256 + d * 512, 256);
    c.fillStyle = '#111821';
    c.beginPath();
    c.arc(0, 0, 256, 0, 7);
    c.fill();
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    const n = d ? 10 : 14;
    for (let i = 0; i <= n * 2; i++) {
      const a = (0.75 + (1.5 * i) / (2 * n)) * Math.PI,
        u = Math.cos(a),
        v = Math.sin(a);
      c.fillStyle = c.strokeStyle = d && i >= 17 ? '#fc4020' : '#ffebc7';
      c.lineWidth = i % 2 ? 5 : 10;
      c.beginPath();
      c.moveTo(u * 232, v * 232);
      c.lineTo(u * (i % 2 ? 214 : 190), v * (i % 2 ? 214 : 190));
      c.stroke();
      if (i % 4 === 0) {
        c.font = 'bold 48px sans-serif';
        c.fillText(i * (d ? 0.5 : 5), 147 * u, 147 * v);
      }
    }
    c.font = 'bold 30px sans-serif';
    c.fillText(d ? '×1000' : 'km/h', 0, 107);
    c.restore();
  }
  const uv = bars.geometry.attributes.uv;
  for (let i = 0; i < uv.count; i++) {
    const j = i - sections[0].attributes.position.count + 68;
    if (j < 0 || j >= 68) uv.setXY(i, 0.023, 0.046);
    else uv.setX(i, (uv.getX(i) + Math.floor(j / 34)) * 0.5);
  }
  const tex = new T.CanvasTexture(canvas);
  tex.colorSpace = T.SRGBColorSpace;
  bars.material.map = tex;
}
export function buildHeroBike() {
  const root = new T.Group(),
    fork = named(root, new T.Group(), 'fork', head.toArray());
  const body = kit(),
    k = kit();
  makeWheel(fork, true);
  makeWheel(root, false);
  chassis(body);
  const frame = part(root, body, 'frame');
  frame.material = new T.MeshPhysicalMaterial({
    vertexColors: true,
    side: T.DoubleSide,
    roughness: 0.37,
    metalness: 0.38,
    clearcoat: 0.41,
    clearcoatRoughness: 0.14,
  });
  for (const s of [-1, 1]) {
    const P = (x, y, z) => [s * x, y, z];
    k.rod(P(0.081, 0.305, -0.66), P(0.081, 1.039, -0.38), 0.021, metal, 14);
    k.rod(P(0.081, 0.284, -0.668), P(0.081, 0.57, -0.562), 0.032, dark, 12);
    k.rod(P(0.081, 0.578, -0.555), P(0.081, 0.746, -0.492), 0.028, dark);
    k.rod(P(0, 1.036, -0.39), P(0.231, 1.031, -0.353), 0.012, 0x505056);
    k.rod(P(0.231, 1.031, -0.353), P(0.36, 1.019, -0.319), 0.017, dark, 14);
    k.box(s * 0.212, 1.031, -0.356, 0.048, 0.047, 0.055, dark, 0.009);
    k.box(s * 0.21, 1.052, -0.355, 0.025, 0.012, 0.019, s > 0 ? 0xb52014 : metal);
    k.box(s * 0.081, 1.029, -0.382, 0.057, 0.04, 0.069, dark, 0.01);
    k.rod(P(0.081, 1.048, -0.382), P(0.081, 1.057, -0.382), 0.014, metal, 6);
    tube(
      k,
      [P(0.201, 1.021, -0.365), P(0.22, 1.028, -0.405), P(0.326, 1.023, -0.401), P(0.352, 1.02, -0.395)],
      0.006,
      metal,
    );
    tube(
      k,
      [P(0.199, 1.036, -0.371), P(0.158, 1.097, -0.431), P(0.042, 1.078, -0.483), P(0.041, 0.787, -0.431)],
      0.004,
      dark,
      14,
    );
    const c = V(s * 0.41, 1.06, -0.323),
      n = V(-0.34 * s, 0.3, 1).normalize();
    tube(k, [P(0.354, 1.02, -0.319), P(0.38, 1.023, -0.32), P(0.4, 1.047, -0.336)], 0.006, dark);
    const q = new T.Quaternion().setFromUnitVectors(V(0, 0, 1), n);
    k.geo(new T.TorusGeometry(0.04, 0.004, 6, 26).applyQuaternion(q).translate(...c.toArray()), metal);
    k.geo(
      new T.CircleGeometry(0.041, 28)
        .translate(0, 0, -0.003)
        .applyQuaternion(q)
        .translate(...c.toArray()),
      dark,
    );
    const mirror = named(
      fork,
      new T.Mesh(
        new T.CircleGeometry(0.038, 28),
        new T.MeshStandardMaterial({ color: 0x8dabbc, roughness: 0.085, metalness: 0.72 }),
      ),
      s < 0 ? 'mirror_left' : 'mirror_right',
      c.sub(head).toArray(),
    );
    mirror.quaternion.copy(q);
    mirror.userData.side = s;
  }
  k.rod([-0.103, 0.305, -0.66], [0.103, 0.305, -0.66], 0.015, metal);
  k.box(0, 0.987, -0.393, 0.212, 0.039, 0.097, dark, 0.017);
  k.rod([0, 0.987, -0.372], [0, 1.024, -0.372], 0.024, metal, 8);
  const lampKit = kit();
  lampKit.rod([0, 0.905, -0.437], [0, 0.905, -0.578], 0.102, dark, 28);
  circle(lampKit, [0, 0.905, -0.58], 0.098, 0.008, metal);
  ball(lampKit, [0, 0.905, -0.583], 0.097, 0xffe6ae, 0.097, 0.017);

  circle(k, [0, 0.305, -0.66], 0.346, 0.031, copper, true, 1.86);
  instruments(k, fork, lampKit);
  return root;
}
