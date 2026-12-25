// The rider's own bike: a Honda CD 70 as sold in Pakistan, and the person on it. See docs/BIKE.md for
// the sizes and where they come from. Forward is -Z, x is the rider's right, the origin is on the ground
// halfway between the wheels. Metres and kilograms.
import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { loft, sweep } from '../ride/shapes.js';
import { plainWhite } from '../core/white.js';
import { RECT } from './cd70art.js';
import { painting } from '../core/pictures.js';
const art = typeof document === 'undefined' ? () => null : painting; // the checks in node have no pictures
import { ELBOW, LEVER, fingerBones, gripPoint, leverAxis, skin, wristPoint } from './hands.js';

const V = (...a) => new T.Vector3(...a);

// ---- what the ride and the falls need to know ----
export const HEAD = [0, 0.87, -0.305]; // a point on the steering axis
export const RAKE = 0.394; // the steering axis leans back by this much
export const WHEEL = { front: [0, 0.274, -0.603], rear: [0, 0.281, 0.603], radius: 0.278 };
export const TOP_DIAL = 120; // the last number on the speedometer, km/h
export const DIAL_ANGLE = (kmh) => Math.PI / 2 - (Math.min(TOP_DIAL, Math.max(0, kmh)) / TOP_DIAL) * Math.PI;
/** contact balls of the bike for falls: [point, radius, grip, kind] */
export const BIKE_BALLS = [
  ...[-1, 1].flatMap((s) => [
    [[s * 0.365, 0.98, -0.17], 0.03, 0.55, 'metal'],
    [[s * 0.385, 1.085, -0.225], 0.036, 0.55, 'metal'],
    [[s * 0.205, 0.232, 0.08], 0.024, 0.6, 'metal'],
    [[s * 0.09, 0.32, 0.02], 0.085, 0.55, 'metal'],
    [[s * 0.13, 0.225, 0.45], 0.036, 0.55, 'metal'],
  ]),
  [[0, 0.83, -0.46], 0.08, 0.45, 'metal'],
  [[0, 0.74, -0.12], 0.115, 0.45, 'metal'],
  [[0, 0.75, 0.4], 0.09, 0.6, 'soft'],
  [[0, 0.74, 0.74], 0.09, 0.5, 'metal'],
  [[0, 0.3, -0.05], 0.085, 0.42, 'metal'],
];
export const JOINTS = [];
function joint(name, parent, start, end, radius, mass) {
  JOINTS.push({ name, parent, start, end, length: V(...end).distanceTo(V(...start)), radius, mass });
}
joint('pelvis', null, [0, 0.858, 0.232], [0, 0.992, 0.216], 0.113, 11);
joint('chest', 'pelvis', [0, 0.992, 0.216], [0, 1.36, 0.075], 0.142, 24);
joint('head', 'chest', [0, 1.36, 0.075], [0, 1.634, 0.01], 0.123, 5.5);
for (const s of [-1, 1]) {
  const n = s < 0 ? '_left' : '_right';
  const elbow = [s * ELBOW[0], ELBOW[1], ELBOW[2]], wrist = wristPoint(s).toArray();
  joint('upper_arm' + n, 'chest', [s * 0.16, 1.3, 0.105], elbow, 0.05, 2.1);
  joint('lower_arm' + n, 'upper_arm' + n, elbow, wrist, 0.04, 1.4);
  joint('hand' + n, 'lower_arm' + n, wrist, [s * 0.318, 0.99, -0.212], 0.034, 0.52);
  joint('thigh' + n, 'pelvis', [s * 0.102, 0.863, 0.226], [s * 0.196, 0.622, -0.098], 0.084, 7.4);
  joint('shin' + n, 'thigh' + n, [s * 0.196, 0.622, -0.098], [s * 0.176, 0.306, 0.14], 0.058, 3.62);
  joint('foot' + n, 'shin' + n, [s * 0.176, 0.306, 0.14], [s * 0.178, 0.266, -0.032], 0.052, 1.13);
}
export const RIDING_POSE = Object.fromEntries(JOINTS.map((j) => [j.name, j]));
/** contact balls of the parts of the rider that follow his shape: [point, radius] */
export const BODY_BALLS = {
  pelvis: [-1, 1].map((s) => [[s * 0.09, 0.88, 0.235], 0.108]),
  chest: [
    [[0, 1.03, 0.2], 0.145],
    [[0, 1.2, 0.135], 0.155],
    [[-0.14, 1.295, 0.1], 0.076],
    [[0.14, 1.295, 0.1], 0.076],
  ],
  head: [
    [[0, 1.51, 0.04], 0.155],
    [[0, 1.43, 0.0], 0.11],
  ],
  foot: (s) => [
    [[s * 0.176, 0.25, 0.155], 0.05],
    [[s * 0.178, 0.244, -0.012], 0.044],
    [[s * 0.177, 0.246, 0.07], 0.047],
  ],
};

// ---- colours. finish = [roughness, metal, glow at night, clear coat] ----
export const COATS = { red: 0xd40a14, black: 0x0d0e11, blue: 0x1a2fb0 };
const M = {
  chrome: [0xe3e5e8, 0.13, 1, 0, 0],
  steel: [0xbfc3c6, 0.34, 0.55, 0, 0],
  alu: [0xb4b8ba, 0.42, 0.42, 0, 0],
  dull: [0x85888a, 0.55, 0.45, 0, 0],
  black: [0x131416, 0.46, 0, 0, 0.3],
  pod: [0x18191b, 0.62, 0, 0, 0],
  rubber: [0x101011, 0.86, 0, 0, 0],
  grip: [0x101011, 0.8, 0, 0, 0],
  vinyl: [0x1c1c1e, 0.58, 0, 0, 0],
  amber: [0xd96a08, 0.25, 0, 0.12, 0.6],
  ruby: [0xb3100c, 0.22, 0, 1.3, 0.8],
  brass: [0xb08a3c, 0.35, 0.9, 0, 0],
  button: [0xc22412, 0.45, 0, 0, 0],
  horn: [0xd99a12, 0.45, 0, 0, 0],
  thread: [0xb3202a, 0.9, 0, 0, 0],
  art: [0xffffff, 0.42, 0, 0, 0.42],
  glass: [0xffffff, 0.12, 0.25, 1.6, 0],
  dial: [0xffffff, 0.35, 0, 0.62, 0],
  plate: [0xffffff, 0.45, 0, 0, 0],
};

// ---- one mesh out of many shapes ----
const WHITE = [(RECT.white[0] + 0.5 * RECT.white[2]) / 1024, 1 - (RECT.white[1] + 0.5 * RECT.white[3]) / 1024];
const DUST = new T.Color(0x9a8260), WORN = new T.Color(0x4a4744), grain = (x, y, z) => 0.5 + 0.5 * Math.sin(x * 71 + 3 * Math.sin(z * 39)) * Math.sin(y * 83 + 2.2 * Math.sin(x * 47 + z * 61));
/** paint: the colour of the bike. lift: how high the middle of the part sits, for the dust */
export function parts(paint, lift = 0) {
  const P = [], N = [], U = [], C = [], F = [], I = [], tint = new T.Color(), now = new T.Color();
  const look = { ...M, paint: [paint, 0.42, 0, 0, 0.42] };
  /** uv: a function (x, y, z, i) -> [u, v] in the picture; without it the shape has a plain colour */
  function add(g, mat, uv = null) {
    const [color, ...fin] = look[mat], at = P.length / 3, p = g.attributes.position, n = g.attributes.normal; tint.set(color);
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i), shade = 0.84 + 0.16 * n.getY(i);
      const low = T.MathUtils.smoothstep(0.52 - y - lift, 0, 0.34), dust = uv || mat === 'ruby' || mat === 'amber' ? 0 : low * (0.12 + 0.34 * grain(x, y, z)) * ({ chrome: 0.4, rubber: 0.25, black: 0.45, steel: 0.6 }[mat] ?? 1), worn = mat === 'grip' ? 0.75 * grain(x * 0.6, y, z * 0.6) : 0; now.copy(tint).lerp(DUST, dust).lerp(WORN, worn);
      P.push(x, y, z); N.push(n.getX(i), n.getY(i), n.getZ(i)); C.push(now.r * shade, now.g * shade, now.b * shade); F.push(fin[0] + (0.8 - fin[0]) * dust, fin[1] * (1 - dust), fin[2], fin[3]); U.push(...(uv ? uv(x, y, z, i) : WHITE));
    }
    const id = (i) => (g.index ? g.index.getX(i) : i);
    for (let i = 0; i < (g.index?.count ?? p.count); i += 3) { // every face looks the way its points do
      const [a, b, c] = [id(i), id(i + 1), id(i + 2)], q = (e, k) => p.getComponent(e, k) - p.getComponent(a, k), m = (k) => n.getComponent(a, k) + n.getComponent(b, k) + n.getComponent(c, k);
      const x = q(b, 1) * q(c, 2) - q(b, 2) * q(c, 1), y = q(b, 2) * q(c, 0) - q(b, 0) * q(c, 2), z = q(b, 0) * q(c, 1) - q(b, 1) * q(c, 0), turn = x * m(0) + y * m(1) + z * m(2) < 0; if (x * x + y * y + z * z < 1e-18) continue;
      I.push(at + a, at + (turn ? c : b), at + (turn ? b : c));
    }
  }
  const rod = (a, b, r, mat, n = 8, r2 = r, open = false) => {
    const p = V(...a), q = V(...b), d = q.clone().sub(p), g = new T.CylinderGeometry(r2, r, d.length(), n, 1, open);
    add(g.applyQuaternion(new T.Quaternion().setFromUnitVectors(V(0, 1, 0), d.normalize())).translate(...p.lerp(q, 0.5).toArray()), mat);
  };
  const tube = (pts, r, mat, nu = 10, nv = 7, caps = false) => add(sweep(pts, r, { nu, nv, caps }), mat);
  const box = (p, size, mat, r = 0, rx = 0, ry = 0, rz = 0, uv = null) => add((r ? new RoundedBoxGeometry(...size, 1, r) : new T.BoxGeometry(...size)).rotateZ(rz).rotateX(rx).rotateY(ry).translate(...p), mat, uv);
  const ball = (p, r, mat, n = 10) => add(new T.SphereGeometry(1, n, Math.ceil(n * 0.7)).scale(...(Array.isArray(r) ? r : [r, r, r])).translate(...p), mat);
  /** lacquer: only the painted frame has a clear coat. The other parts share its shader, with none on them */
  function mesh(name, material, from = [0, 0, 0], lacquer = false) {
    if (!lacquer) for (let i = 3; i < F.length; i += 4) F[i] = 0;
    const g = new T.BufferGeometry(), f = (a, k) => new T.Float32BufferAttribute(a, k);
    g.setAttribute('position', f(P, 3)); g.setAttribute('normal', f(N, 3)); g.setAttribute('uv', f(U, 2)); g.setAttribute('color', f(C, 3)); g.setAttribute('aFin', f(F, 4)); g.setIndex(I); g.translate(...from.map((v) => -v));
    const m = new T.Mesh(g, material); m.name = name; m.position.set(...from); m.castShadow = m.receiveShadow = true; return m;
  }
  return { add, rod, tube, box, ball, mesh, count: () => P.length / 3 };
}
const inRect = ([x, y, w, h], u, v) => [(x + u * w) / 1024, 1 - (y + (1 - v) * h) / 1024]; // u right, v up inside one part of the picture

/** the shaders of the bike and of its rider, asked for before the shapes are made */
export const heroLooks = () => [[finish(plainWhite(), true)], [glove(), 'skin']];
const glove = () => new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, roughness: 0.82 });
/** each point has its own roughness, metal, clear coat and night glow, so the whole bike needs few draws */
function finish(map, coat) {
  const o = { vertexColors: true, side: T.DoubleSide, roughness: 1, metalness: 1, map };
  const m = coat ? new T.MeshPhysicalMaterial({ ...o, clearcoat: 1, clearcoatRoughness: 0.035 }) : new T.MeshStandardMaterial(o);
  m.name = coat ? 'bike paint' : 'bike metal'; m.tiny = 'SKY ROUND METAL';
  const lights = T.ShaderChunk.lights_fragment_begin.replace('totalEmissiveRadiance += lampLight(', 'totalEmissiveRadiance += 0.42 * lampLight('); // at night the bike sits behind its own headlamp: it takes less of that light
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aFin; varying vec4 vFin;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvFin = aFin;');
    s.fragmentShader = '#define LAMP_PART 0.42\n' + s.fragmentShader
      .replace('#include <lights_fragment_begin>', lights)
      .replace('#include <common>', '#include <common>\nvarying vec4 vFin;')
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = vFin.x;')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = vFin.y;')
      .replace('#include <emissivemap_fragment>', '#ifdef LAMPS_IN\n totalEmissiveRadiance += diffuseColor.rgb * vFin.z * lamps;\n#endif')
      .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\n#ifdef USE_CLEARCOAT\n material.clearcoat *= vFin.w;\n#endif');
  };
  m.customProgramCacheKey = () => m.name; return m;
}

// ---- wheels ----
function wheel(name, at, r, tyre, front, material) {
  const k = parts(0, at[1]), rim = 0.216, around = (g) => g.rotateZ(Math.PI / 2); // lathe axis y -> x
  k.add(new T.TorusGeometry(r - tyre, tyre, 8, 40).rotateY(Math.PI / 2), 'rubber');
  k.add(around(new T.LatheGeometry([[0.222, -0.02], [0.213, -0.0195], [0.206, -0.008], [0.206, 0.008], [0.213, 0.0195], [0.222, 0.02]].map((p) => new T.Vector2(...p)), 40)), 'chrome');
  for (let i = 0; i < 36; i++) { // 36 spokes, crossed
    const s = i % 2 ? 1 : -1, a = (i / 36) * 2 * Math.PI, turn = (Math.floor(i / 2) % 2 ? 1 : -1) * 0.62, h = front ? 0.052 : 0.06;
    k.rod([s * 0.03, h * Math.sin(a + turn), h * Math.cos(a + turn)], [0, (rim - 0.008) * Math.sin(a), (rim - 0.008) * Math.cos(a)], 0.0015, 'chrome', 3, 0.0015, true);
  }
  const drum = front ? [[0.018, -0.062], [0.03, -0.06], [0.052, -0.036], [0.05, -0.03], [0.05, 0.02], [0.076, 0.026], [0.078, 0.036], [0.05, 0.047], [0.016, 0.054], [0, 0.054]]
    : [[0.02, -0.07], [0.06, -0.064], [0.062, -0.034], [0.05, -0.028], [0.05, 0.018], [0.068, 0.024], [0.07, 0.036], [0.045, 0.05], [0.014, 0.056], [0, 0.056]];
  k.add(around(new T.LatheGeometry(drum.map(([a, b]) => new T.Vector2(a, -b)), 20)), 'alu');
  k.rod([-0.082, 0, 0], [0.082, 0, 0], 0.009, 'chrome', 6);
  k.rod([0, -rim + 0.012, 0.02], [0, -rim + 0.034, 0.02], 0.004, 'rubber', 5);
  return k.mesh(name, material, [0, 0, 0]).translateY(at[1]).translateZ(at[2]);
}
/** a mudguard: an arch round an axle from angle a to b (0 = straight ahead, 90 = up), half round across */
function guard(k, at, r, width, a, b, mat, n = 18) {
  const p = [], N = [], idx = [], m = 6, D = Math.PI / 180;
  for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) {
    const t = (a + ((b - a) * i) / n) * D, w = (j / m) * 2 - 1, c = Math.cos(w * 1.25), q = r - 0.018 * (1 - c) * 1.6, nx = Math.sin(w * 0.9), ny = Math.cos(w * 0.9);
    p.push(at[0] + (w * width) / 2, at[1] + Math.sin(t) * q, at[2] - Math.cos(t) * q); N.push(nx, Math.sin(t) * ny, -Math.cos(t) * ny);
    if (i < n && j < m) { const o = i * (m + 1) + j; idx.push(o, o + 1, o + m + 1, o + 1, o + m + 2, o + m + 1); }
  }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setIndex(idx); k.add(g, mat);
}
/** a soft plate between four corners [z, y], bulging out to the side s */
function plate(k, s, x, [A, B, C, D], bulge, mat, rect = null) {
  const g = new T.PlaneGeometry(1, 1, 8, 5), p = g.attributes.position, uv = [];
  for (let i = 0; i < p.count; i++) {
    const u = p.getX(i) + 0.5, v = p.getY(i) + 0.5, at = (q) => (A[q] * (1 - u) + B[q] * u) * v + (D[q] * (1 - u) + C[q] * u) * (1 - v), edge = Math.sin(u * Math.PI) ** 0.5 * Math.sin((0.12 + 0.88 * v) * Math.PI) ** 0.5;
    uv.push([u, v]); p.setXYZ(i, s * (x + bulge * (edge || 0)), at(1), at(0));
  }
  g.computeVertexNormals();
  if (g.attributes.normal.getX(20) * s < 0) { const n = g.attributes.normal; for (let i = 0; i < n.count; i++) n.setXYZ(i, -n.getX(i), -n.getY(i), -n.getZ(i)); }
  k.add(g, mat, rect && ((_x, _y, _z, i) => inRect(rect, s > 0 ? uv[i][0] : 1 - uv[i][0], uv[i][1])));
}
function lampPod(k, p, len, s, back) { // indicator: a black capsule with an amber glass
  k.ball([p[0], p[1], p[2]], [len / 2, 0.019, 0.02], 'pod', 9);
  k.ball([p[0] + s * 0.006, p[1], p[2] + (back ? 0.012 : -0.012)], [len / 2 - 0.005, 0.017, 0.018], 'amber', 9);
}

// ---- frame, tank, seat, engine ----
const TANK = [ // z, half width, bottom, top, squareness
  [-0.347, 0.0, 0.7, 0.71, 2], [-0.338, 0.05, 0.645, 0.768, 2.3], [-0.31, 0.09, 0.61, 0.803, 2.5], [-0.24, 0.12, 0.6, 0.828, 2.6], [-0.14, 0.132, 0.6, 0.836, 2.6],
  [-0.03, 0.126, 0.612, 0.826, 2.6], [0.05, 0.11, 0.625, 0.802, 2.6], [0.11, 0.09, 0.635, 0.77, 2.5], [0.165, 0.06, 0.65, 0.73, 2.2], [0.18, 0.0, 0.69, 0.695, 2],
];
/** one side of a shape, cut where its triangles change sides */
function half(g, s) {
  const p = g.attributes.position, idx = []; for (let i = 0; i < g.index.count; i += 3) { const t = [0, 1, 2].map((j) => g.index.getX(i + j)); if (Math.sign(t.reduce((a, v) => a + p.getX(v), 0) || 1) === s) idx.push(...t); }
  const c = g.clone(); c.setIndex(idx); return c;
}
function body(k) {
  const { rod, tube, box, ball, add } = k, both = (f) => [-1, 1].forEach(f);
  const tank = loft(TANK, { nu: 26, nv: 28, shape: (x, y, z) => [x, y, z + 0.05 * Math.exp(-((x / 0.034) ** 2)) * T.MathUtils.smoothstep(-z, 0.2, 0.33)] }); // hollow in front, round the steering head
  for (const s of [1, -1]) add(half(tank, s), 'art', (x, y, z) => inRect(s > 0 ? RECT.tankR : RECT.tankL, T.MathUtils.clamp(s > 0 ? (z - 0.18) / -0.53 : (z + 0.35) / 0.53, 0.004, 0.996), T.MathUtils.clamp((y - 0.596) / 0.244, 0.01, 0.99)));
  // the filler cap: a wide ring and a ribbed chrome lid
  rod([0, 0.824, -0.135], [0, 0.8385, -0.135], 0.04, 'chrome', 22, 0.0385); rod([0, 0.838, -0.135], [0, 0.848, -0.135], 0.034, 'chrome', 12, 0.0315); ball([0, 0.848, -0.135], [0.03, 0.0045, 0.03], 'chrome', 14); rod([0, 0.851, -0.135], [0, 0.8535, -0.135], 0.008, 'dull', 10);
  // seat, long and nearly flat, with the red tail under it
  add(loft([[0.082, 0, 0.72, 0.74, 2], [0.09, 0.055, 0.69, 0.768, 2.6], [0.13, 0.092, 0.67, 0.784, 3], [0.22, 0.115, 0.66, 0.79, 3.2], [0.33, 0.123, 0.657, 0.785, 3.6], [0.43, 0.125, 0.668, 0.791, 3.8], [0.475, 0.125, 0.68, 0.82, 3.8], [0.53, 0.125, 0.695, 0.847, 3.6], [0.62, 0.122, 0.705, 0.858, 3.4], [0.73, 0.114, 0.71, 0.853, 3.2], [0.8, 0.095, 0.715, 0.832, 2.8], [0.832, 0.045, 0.74, 0.805, 2.2], [0.838, 0, 0.765, 0.775, 2]], { nu: 30, nv: 20 }), 'vinyl');
  add(loft([[0.4, 0.0, 0.67, 0.69, 2], [0.41, 0.1, 0.645, 0.705, 3], [0.52, 0.12, 0.64, 0.712, 3.4], [0.7, 0.116, 0.65, 0.722, 3.4], [0.81, 0.098, 0.672, 0.732, 3], [0.845, 0.05, 0.69, 0.728, 2.4], [0.85, 0, 0.705, 0.71, 2]], { nu: 12, nv: 16 }), 'paint');
  // side covers: painted above, black below
  both((s) => {
    plate(k, s, 0.096, [[0.415, 0.652], [-0.012, 0.64], [0.074, 0.462], [0.312, 0.492]], 0.014, 'art', s > 0 ? RECT.panelR : RECT.panelL);
    plate(k, s, 0.09, [[0.312, 0.496], [0.074, 0.466], [0.13, 0.388], [0.262, 0.394]], 0.014, 'black');
    ball([s * 0.104, 0.436, 0.19], [0.004, 0.011, 0.011], 'chrome', 8);
  });
  box([0, 0.53, 0.2], [0.17, 0.23, 0.2], 'pod', 0.03);
  // frame: steering head, backbone, engine hangers, rear loop and swing arm
  rod([0, 0.652, -0.398], [0, 0.842, -0.318], 0.027, 'black', 14); tube([[0, 0.74, -0.35], [0, 0.66, -0.24], [0, 0.61, -0.05], [0, 0.56, 0.09]], 0.032, 'black', 10, 8); tube([[0, 0.56, 0.06], [0, 0.44, 0.13], [0, 0.3, 0.145]], 0.036, 'black', 6, 8);
  both((s) => {
    tube([[s * 0.05, 0.62, 0.1], [s * 0.095, 0.635, 0.36], [s * 0.095, 0.65, 0.6], [s * 0.05, 0.665, 0.79]], 0.012, 'black', 8, 6);
    rod([s * 0.05, 0.3, 0.14], [s * 0.088, 0.283, 0.625], 0.014, 'black', 8); box([s * 0.088, 0.281, 0.615], [0.012, 0.036, 0.075], 'black', 0.005); rod([s * 0.08, 0.281, 0.603], [s * 0.105, 0.281, 0.603], 0.011, 'chrome', 6);
    // rear springs: painted cover above, bright tube below
    rod([s * 0.122, 0.648, 0.452], [s * 0.122, 0.49, 0.522], 0.0245, 'paint', 14, 0.026); rod([s * 0.122, 0.495, 0.52], [s * 0.114, 0.318, 0.6], 0.019, 'steel', 12); rod([s * 0.098, 0.652, 0.45], [s * 0.144, 0.652, 0.45], 0.013, 'chrome', 10); rod([s * 0.09, 0.315, 0.601], [s * 0.134, 0.315, 0.601], 0.01, 'chrome', 8); ball([s * 0.122, 0.65, 0.451], 0.026, 'paint', 10);
    // foot rests, front and rear
    rod([s * 0.06, 0.226, 0.08], [s * 0.15, 0.228, 0.08], 0.009, 'black', 8); rod([s * 0.148, 0.232, 0.08], [s * 0.238, 0.24, 0.08], 0.0165, 'rubber', 10); rod([s * 0.09, 0.3, 0.4], [s * 0.125, 0.33, 0.42], 0.008, 'black', 6); rod([s * 0.13, 0.302, 0.42], [s * 0.13, 0.392, 0.428], 0.014, 'rubber', 8);
    lampPod(k, [s * 0.128, 0.628, 0.882], 0.082, s, true); rod([s * 0.03, 0.636, 0.87], [s * 0.1, 0.63, 0.88], 0.008, 'rubber', 6);
  });
  // engine: a flat single lying forward, all silver
  box([0, 0.306, 0.042], [0.15, 0.152, 0.2], 'alu', 0.045); box([0.066, 0.31, 0.03], [0.062, 0.128, 0.178], 'alu', 0.028); rod([0.09, 0.296, 0.004], [0.106, 0.296, 0.004], 0.051, 'alu', 24, 0.046); rod([0.105, 0.296, 0.004], [0.108, 0.296, 0.004], 0.034, 'steel', 20, 0.031);
  rod([-0.07, 0.296, -0.004], [-0.108, 0.296, -0.004], 0.064, 'alu', 24, 0.054); rod([-0.107, 0.296, -0.004], [-0.111, 0.296, -0.004], 0.04, 'steel', 20, 0.036); box([-0.078, 0.3, 0.1], [0.05, 0.11, 0.12], 'alu', 0.024);
  const up = 0.1, C = (d, x = 0, y = 0) => [x, 0.332 + d * Math.sin(up) + y * Math.cos(up), -0.06 - d * Math.cos(up) + y * Math.sin(up)];
  rod(C(0), C(0.19), 0.045, 'dull', 12); for (let i = 0; i < 7; i++) box(C(0.02 + i * 0.0155), [0.128 - (i % 2) * 0.004, 0.112, 0.0055], i % 2 ? 'dull' : 'alu', 0, up);
  box(C(0.153), [0.108, 0.102, 0.052], 'alu', 0.016, up); rod(C(0.15, 0, 0.045), C(0.15, 0, 0.066), 0.025, 'alu', 12); rod(C(0.15, 0, -0.045), C(0.15, 0, -0.062), 0.022, 'alu', 12); rod(C(0.15, 0.05), C(0.15, 0.064), 0.032, 'steel', 16); rod(C(0.155, -0.05), C(0.16, -0.085), 0.009, 'rubber', 8); tube([C(0.16, -0.083), C(0.1, -0.09, 0.07), [-0.04, 0.6, -0.12]], 0.0035, 'rubber', 8, 5);
  // carburettor and inlet
  rod([0.02, 0.452, -0.052], [0.02, 0.5, -0.05], 0.021, 'steel', 12); rod([0.02, 0.44, -0.052], [0.02, 0.458, -0.052], 0.017, 'dull', 10); rod([0.02, 0.482, -0.08], [0.02, 0.482, -0.018], 0.017, 'alu', 10); tube([[0.02, 0.482, -0.07], [0.015, 0.482, -0.14], [0.005, 0.455, -0.19], [0, 0.41, -0.205]], 0.0145, 'alu', 8, 8); tube([[0.02, 0.482, -0.02], [0.02, 0.5, 0.04], [0.01, 0.52, 0.11]], 0.022, 'rubber', 6, 8);
  // exhaust on the right: thin bend, long straight silencer
  tube([[0.0, 0.29, -0.205], [0.012, 0.235, -0.19], [0.045, 0.192, -0.12], [0.085, 0.18, -0.02], [0.112, 0.186, 0.12], [0.127, 0.198, 0.25]], 0.0175, 'chrome', 16, 8);
  rod([0.127, 0.198, 0.235], [0.132, 0.206, 0.33], 0.019, 'chrome', 16, 0.0345); rod([0.132, 0.206, 0.33], [0.142, 0.236, 0.785], 0.0345, 'chrome', 20, 0.0375); rod([0.142, 0.236, 0.785], [0.1425, 0.238, 0.81], 0.0375, 'chrome', 20, 0.027); rod([0.142, 0.2375, 0.808], [0.1425, 0.239, 0.83], 0.011, 'dull', 10); rod([0.133, 0.21, 0.4], [0.1333, 0.2115, 0.412], 0.0368, 'chrome', 20); box([0.115, 0.27, 0.6], [0.012, 0.08, 0.03], 'black', 0.004);
  // right: brake pedal and kick starter. left: gear pedal for toe and heel, chain case, stand
  tube([[0.1, 0.24, 0.17], [0.13, 0.215, 0.13], [0.15, 0.186, 0.02], [0.155, 0.196, -0.09], [0.168, 0.222, -0.105]], 0.0065, 'chrome', 12, 6); box([0.176, 0.226, -0.106], [0.05, 0.01, 0.03], 'rubber', 0.004);
  tube([[0.1, 0.265, 0.07], [0.125, 0.275, 0.1], [0.128, 0.31, 0.21], [0.13, 0.318, 0.235]], 0.0075, 'chrome', 8, 6); rod([0.125, 0.318, 0.235], [0.185, 0.324, 0.232], 0.011, 'rubber', 8);
  rod([-0.1, 0.252, 0.045], [-0.135, 0.252, 0.045], 0.009, 'chrome', 8); tube([[-0.138, 0.236, 0.165], [-0.138, 0.246, 0.1], [-0.138, 0.246, 0.0], [-0.138, 0.226, -0.085]], 0.006, 'chrome', 8, 6); rod([-0.13, 0.226, -0.088], [-0.18, 0.226, -0.088], 0.0105, 'rubber', 8); rod([-0.13, 0.238, 0.168], [-0.172, 0.24, 0.168], 0.0095, 'rubber', 8);
  const hull = new T.Shape(); hull.absarc(0.603, 0.281, 0.086, -Math.PI / 2 - 0.05, Math.PI / 2 - 0.05, false); hull.absarc(0.16, 0.3, 0.058, Math.PI / 2 - 0.05, (3 * Math.PI) / 2 - 0.05, false);
  add(new T.ExtrudeGeometry(hull, { depth: 0.022, bevelSize: 0.006, bevelThickness: 0.006, bevelSegments: 2, curveSegments: 10 }).rotateY(-Math.PI / 2).translate(-0.076, 0, 0), 'alu'); rod([-0.1, 0.281, 0.603], [-0.112, 0.281, 0.603], 0.032, 'dull', 16);
  both((s) => tube([[s * 0.055, 0.24, 0.17], [s * 0.075, 0.17, 0.21], [s * 0.11, 0.128, 0.33]], 0.0095, 'black', 6, 6)); rod([-0.07, 0.17, 0.21], [0.07, 0.17, 0.21], 0.008, 'black', 6);
  // rear mudguard, flap, carrier rail, tail light, number plate
  guard(k, WHEEL.rear, 0.326, 0.108, 8, 170, 'chrome', 22); box([0, 0.298, 0.96], [0.1, 0.12, 0.006], 'rubber', 0, -0.85);
  tube([[-0.118, 0.622, 0.46], [-0.132, 0.632, 0.62], [-0.136, 0.655, 0.77], [-0.13, 0.74, 0.806], [-0.112, 0.838, 0.82], [-0.07, 0.86, 0.826], [0, 0.862, 0.828], [0.07, 0.86, 0.826], [0.112, 0.838, 0.82], [0.13, 0.74, 0.806], [0.136, 0.655, 0.77], [0.132, 0.632, 0.62], [0.118, 0.622, 0.46]], 0.0075, 'chrome', 34, 6);
  box([0, 0.652, 0.862], [0.075, 0.07, 0.05], 'pod', 0.012); box([0, 0.672, 0.898], [0.098, 0.066, 0.046], 'ruby', 0.014); box([0, 0.56, 0.928], [0.16, 0.1, 0.006], 'pod', 0, -0.12); add(new T.PlaneGeometry(0.156, 0.096).rotateX(-0.12).translate(0, 0.56, 0.9325), 'plate', (x, y) => inRect(RECT.plate, (x + 0.078) / 0.156, (y - 0.512) / 0.096));
}

// ---- what turns with the bars ----
export const FACE = { at: [0, 0.94, -0.392], tilt: -0.86, w: 0.152, h: 0.098 }; // the meter box: its glass looks up at the rider
const HUB = [0, -0.004]; // where the needle turns, on the face
const legAt = (y) => WHEEL.front[2] + (y - WHEEL.front[1]) * Math.tan(RAKE);
function steering(k) {
  const { rod, tube, box, ball, add } = k, both = (f) => [-1, 1].forEach(f), leg = (s, y, x = 0.079) => [s * x, y, legAt(y)];
  both((s) => {
    rod(leg(s, 0.262), leg(s, 0.475), 0.0185, 'steel', 14, 0.0175); rod(leg(s, 0.47), leg(s, 0.655), 0.0145, 'chrome', 12); rod(leg(s, 0.468), leg(s, 0.486), 0.02, 'rubber', 12); rod(leg(s, 0.652), leg(s, 0.822), 0.0215, 'paint', 14); rod(leg(s, 0.858), leg(s, 0.868), 0.013, 'dull', 6);
    box([s * 0.107, 0.648, legAt(0.648) - 0.02], [0.012, 0.022, 0.05], 'amber', 0.004); lampPod(k, [s * 0.157, 0.79, -0.43], 0.1, s, false); rod([s * 0.08, 0.79, -0.42], [s * 0.115, 0.79, -0.43], 0.009, 'rubber', 6);
    box([s * 0.088, 0.82, -0.43], [0.006, 0.05, 0.1], 'black', 0.002);
  });
  rod([-0.1, WHEEL.front[1], WHEEL.front[2]], [0.1, WHEEL.front[1], WHEEL.front[2]], 0.008, 'chrome', 6);
  box([0, 0.654, legAt(0.654) + 0.018], [0.2, 0.032, 0.075], 'black', 0.01); box([0, 0.66, legAt(0.66) - 0.03], [0.176, 0.046, 0.02], 'black', 0.008); box([0, 0.848, legAt(0.848) + 0.022], [0.2, 0.02, 0.078], 'steel', 0.008);
  rod([0, 0.857, -0.318], [0, 0.868, -0.313], 0.016, 'dull', 6); rod([0, 0.71, -0.455], [0, 0.705, -0.478], 0.036, 'chrome', 18, 0.033); rod([0, 0.705, -0.477], [0, 0.7045, -0.48], 0.02, 'pod', 14);
  guard(k, WHEEL.front, 0.299, 0.094, 46, 186, 'chrome', 20); box([0, 0.212, -0.283], [0.088, 0.085, 0.005], 'rubber', 0, -0.72);
  // the wide chrome bar with its brace, held by two clamps
  const bar = [[0, 0.888, -0.306], [0.06, 0.888, -0.306], [0.1, 0.9, -0.308], [0.13, 0.938, -0.312], [0.16, 0.975, -0.311], [0.21, 0.985, -0.288], [0.262, 0.984, -0.252], [0.35, 0.981, -0.184]], half = (s) => bar.map(([x, y, z]) => [s * x, y, z]);
  tube([...half(-1).reverse(), ...half(1).slice(1)], 0.0112, 'chrome', 46, 8); rod([-0.148, 0.964, -0.312], [0.148, 0.964, -0.312], 0.0072, 'chrome', 10);
  both((s) => {
    box([s * 0.042, 0.884, -0.306], [0.026, 0.036, 0.034], 'steel', 0.006); rod([s * 0.042, 0.9, -0.296], [s * 0.042, 0.908, -0.294], 0.005, 'dull', 6); rod([s * 0.042, 0.9, -0.316], [s * 0.042, 0.908, -0.316], 0.005, 'dull', 6);
    const A = V(s * 0.262, 0.984, -0.252), B = V(s * 0.372, 0.98, -0.167), g = (t, up = 0, out = 0) => { const p = A.clone().lerp(B, t); return [p.x - s * 0.61 * out, p.y + up, p.z - 0.79 * out]; }; // out = towards the road ahead
    rod(g(0), g(1), 0.0162, 'grip', 14); for (let i = 0; i < 6; i++) rod(g(0.1 + i * 0.15), g(0.15 + i * 0.15), 0.0177, 'grip', 12, 0.0177, true); rod(g(-0.05), g(0), 0.023, 'rubber', 14); rod(g(1), g(1.03), 0.019, 'rubber', 12);
    rod(g(-0.34), g(-0.05), 0.0205, 'pod', 12); box(g(-0.2, -0.004, 0.012), [0.034, 0.034, 0.036], 'pod', 0.008, 0, -s * 0.66); // switches
    if (s < 0) { box(g(-0.34, 0.012, -0.006), [0.026, 0.024, 0.026], 'button', 0.004, 0, -s * 0.66); box(g(-0.17, 0.02, -0.01), [0.02, 0.008, 0.012], 'steel', 0, 0, -s * 0.66); ball(g(-0.24, -0.012, -0.024), [0.011, 0.008, 0.008], 'horn', 8); } else box(g(-0.36, 0.004, 0), [0.02, 0.034, 0.036], 'pod', 0.006, 0, -s * 0.66);
    { const P = gripPoint(s, ...LEVER.pivot).toArray(), Q = gripPoint(s, LEVER.pivot[0] + 0.004, 0, 0).toArray(); rod(Q, P, 0.0105, 'pod', 10); rod([P[0], P[1] - 0.009, P[2]], [P[0], P[1] + 0.009, P[2]], 0.0085, 'steel', 10); } // the lever itself: buildHeroBike
    box(g(-0.42, 0, 0.006), [0.02, 0.026, 0.034], 'steel', 0.005, 0, -s * 0.66);
    // cables: up from the lever, over in front of the meter, down to the engine or the front wheel
    tube([gripPoint(s, -0.143, -0.03, 0).toArray(), [s * 0.17, 1.0, -0.375], [s * 0.1, 0.985, -0.452], [s * 0.035, 0.9, -0.43], [s * 0.055, 0.72, -0.385]], 0.0034, 'rubber', 16, 5);
    if (s > 0) { tube([g(-0.22, -0.018, 0.02), [0.16, 0.95, -0.36], [0.09, 0.9, -0.372], [0.05, 0.78, -0.33]], 0.0032, 'rubber', 14, 6); tube([[0.08, 0.8, -0.44], [0.098, 0.62, -0.5], [0.1, 0.42, -0.5], [0.07, 0.3, -0.56]], 0.0034, 'rubber', 14, 6); } else tube([[-0.02, 0.9, -0.43], [-0.075, 0.76, -0.47], [-0.095, 0.55, -0.53], [-0.07, 0.3, -0.57]], 0.003, 'rubber', 14, 6);
    for (const y of [0.925]) rod([s * 0.113, y - 0.006, -0.3105], [s * 0.121, y + 0.006, -0.3115], 0.0145, 'rubber', 10);
    // mirror: thin black stem, black shell
    const c = mirrorAt(s); tube([g(-0.3, 0.012), g(-0.3, 0.045), [s * 0.268, 1.05, -0.282], [s * 0.325, 1.072, -0.258], [c.x - s * 0.02, c.y - 0.012, c.z - 0.012]], 0.0042, 'pod', 12, 7); ball(g(-0.3, 0.018), 0.011, 'pod', 8); add(mirrorShape(1.1, 0.02).applyQuaternion(mirrorTurn(s)).translate(c.x, c.y, c.z), 'pod');
  });
  // headlamp: a wide box with a chrome lip
  add(loft([[-0.39, 0, 0.8, 0.83, 2], [-0.395, 0.05, 0.775, 0.856, 3], [-0.43, 0.075, 0.762, 0.872, 4.5], [-0.488, 0.084, 0.755, 0.879, 6]], { nu: 6, nv: 24 }), 'pod'); add(loft([[-0.486, 0.087, 0.752, 0.882, 6.5], [-0.506, 0.088, 0.751, 0.883, 6.5], [-0.511, 0.082, 0.757, 0.877, 6.5]], { nu: 4, nv: 28 }), 'chrome');
  add(loft([[-0.507, 0.083, 0.756, 0.878, 6.5], [-0.517, 0.06, 0.776, 0.858, 5], [-0.521, 0.0, 0.816, 0.818, 3]], { nu: 4, nv: 24 }), 'glass', (x, y) => inRect(RECT.lens, 0.5 + x / 0.17, (y - 0.754) / 0.126));
  meter(k);
  // on a thread round the left stem: a small red tassel, as people tie for luck
  const t = [-0.285, 1.054, -0.276]; rod(t, [t[0], t[1] - 0.012, t[2] + 0.001], 0.0046, 'brass', 7); rod([t[0], t[1] - 0.01, t[2] + 0.001], [t[0], t[1] - 0.042, t[2] + 0.004], 0.0042, 'thread', 8, 0.0075);
}
function meter(k) {
  const place = (g) => g.rotateX(FACE.tilt).translate(...FACE.at), { w, h } = FACE, put = (g, mat, uv) => k.add(place(g), mat, uv);
  const rb = (x, y, z, a, b, c, r) => new RoundedBoxGeometry(a, b, c, 1, r).translate(x, y, z);
  put(rb(0, 0, -0.026, w, h, 0.05, 0.012), 'pod'); put(rb(0, 0.004, -0.05, w * 0.82, h * 0.78, 0.03, 0.012), 'pod');
  put(rb(0, h / 2 - 0.0045, 0.006, w, 0.009, 0.026, 0.003), 'pod'); for (const s of [-1, 1]) put(rb(s * (w / 2 - 0.0045), 0.016, 0.004, 0.009, h * 0.66, 0.018, 0.003), 'pod'); // the hood round the glass
  const face = new T.PlaneGeometry(w - 0.012, h - 0.01).translate(0, 0, 0.0008), uv = face.attributes.uv.array.slice(); put(face, 'dial', (_x, _y, _z, i) => inRect(RECT.dial, uv[i * 2], uv[i * 2 + 1]));
  // the key, its ring and a leather tag
  const kx = 0.046, ky = -0.031, cyl = (r, r2, z0, z1, n) => new T.CylinderGeometry(r2, r, z1 - z0, n).rotateX(Math.PI / 2).translate(kx, ky, (z0 + z1) / 2);
  put(cyl(0.0105, 0.0098, 0, 0.004, 18), 'steel'); put(rb(kx, ky, 0.013, 0.0032, 0.0085, 0.02, 0.0012), 'steel'); put(rb(kx, ky, 0.027, 0.0055, 0.018, 0.018, 0.0024), 'rubber');
  put(new T.TorusGeometry(0.0115, 0.0009, 5, 20).rotateY(1.2).translate(kx + 0.002, ky - 0.012, 0.034), 'chrome'); put(rb(kx + 0.006, ky - 0.034, 0.027, 0.013, 0.026, 0.003, 0.0014).rotateZ(0.1), 'thread');
}
function mirrorAt(s) { return V(s * 0.385, 1.085, -0.225); }
function mirrorTurn(s) { return new T.Quaternion().setFromUnitVectors(V(0, 0, 1), V(-0.32 * s, 0.36, 1).normalize()); }
/** the CD 70 mirror: a soft drop, wider at the outer top. depth > 0 gives the shell behind it */
function mirrorShape(scale = 1, depth = 0) {
  const n = 30, ring = Array.from({ length: n }, (_, i) => { const a = (i / n) * 2 * Math.PI, c = Math.cos(a), s = Math.sin(a); return [0.05 * scale * Math.sign(c) * Math.abs(c) ** 0.86, 0.036 * scale * Math.sign(s) * Math.abs(s) ** 0.86 * (1 + 0.1 * c * c)]; });
  const p = [0, 0, depth ? -depth : 0], uv = [0.5, 0.5], idx = [], rows = depth ? [[0.6, -depth * 0.86], [0.92, -depth * 0.45], [1, 0.001]] : [[1, 0]];
  rows.forEach(([q, z], j) => ring.forEach(([x, y], i) => { p.push(x * q, y * q, z); uv.push(0.5 + (x / (0.1 * scale)) * q, 0.5 + (y / (0.08 * scale)) * q); const a = 1 + j * n + i, b = 1 + j * n + ((i + 1) % n); if (!j) idx.push(0, a, b); else idx.push(a - n, a, b, a - n, b, b - n); }));
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(depth ? idx.reverse() : idx); g.computeVertexNormals(); return g;
}

export function buildHeroBike({ colour = 'red' } = {}) {
  const root = new T.Group(), fork = new T.Group(), paint = COATS[colour] ?? COATS.red, map = art('bike', { colour, coat: paint }), coat = finish(map, true);
  fork.name = 'fork'; fork.position.set(...HEAD); root.add(fork);
  const front = wheel('wheel_front', WHEEL.front, WHEEL.front[1], 0.0285, true, coat), rear = wheel('wheel_rear', WHEEL.rear, WHEEL.rear[1], 0.0315, false, coat); front.position.sub(fork.position); fork.add(front); root.add(rear);
  const frame = parts(paint); body(frame); root.add(frame.mesh('frame', coat, undefined, true));
  // the bar; the clutch lever and the brake lever ahead of the grips are a part of it: only their few points move, so they need no draw of their own
  const bars = parts(paint), span = []; steering(bars);
  for (const s of [-1, 1]) { const from = bars.count(), pts = LEVER.line.map((p) => gripPoint(s, ...p).toArray()); bars.tube(pts, (t) => [LEVER.r * 0.85, LEVER.r * (1.25 - 0.25 * t)], 'steel', 10, 6); bars.ball(pts.at(-1), 0.0078, 'steel', 7); span.push([s, from, bars.count()]); }
  const b = bars.mesh('bars', coat, HEAD); b.position.set(0, 0, 0); fork.add(b);
  root.userData.levers = span.map(([s, from, to]) => { // pull(0..1) swings one lever to its grip
    const at = b.geometry.attributes.position, rest = at.array.slice(from * 3, to * 3), pivot = gripPoint(s, ...LEVER.pivot).sub(fork.position), axis = leverAxis(s), p = V(0, 0, 0);
    return (k) => { for (let i = 0; i < rest.length; i += 3) { p.fromArray(rest, i).sub(pivot).applyAxisAngle(axis, LEVER.swing * k).add(pivot).toArray(at.array, from * 3 + i); } at.addUpdateRange(from * 3, rest.length); at.needsUpdate = true; };
  });
  const dial = new T.Group(); dial.name = 'dial'; dial.position.set(...FACE.at).sub(fork.position); dial.rotation.x = FACE.tilt; fork.add(dial);
  const n = parts(0xff6a10); n.box([0, 0.0185, 0.0042], [0.0022, 0.043, 0.0012], 'paint'); n.rod([0, 0, 0.002], [0, 0, 0.007], 0.0062, 'pod', 14); const needle = n.mesh('needle_speed', coat); needle.position.set(...HUB, 0); needle.rotation.z = DIAL_ANGLE(0); needle.castShadow = false; dial.add(needle);
  const [x, y, w, h] = RECT.neutral, U = (v) => (v - RECT.dial[0]) / RECT.dial[2] - 0.5, W = (v) => 0.5 - (v - RECT.dial[1]) / RECT.dial[3], N = new T.PlaneGeometry((w / RECT.dial[2]) * (FACE.w - 0.012), (h / RECT.dial[3]) * (FACE.h - 0.01)), nuv = N.attributes.uv; for (let i = 0; i < 4; i++) nuv.setXY(i, ...inRect(RECT.green, nuv.getX(i), nuv.getY(i)));
  const lamp = new T.Mesh(N, new T.MeshBasicMaterial({ map, fog: false, toneMapped: false })); lamp.name = 'lamp_neutral'; lamp.position.set(U(x + w / 2) * (FACE.w - 0.012), W(y + h / 2) * (FACE.h - 0.01), 0.0014); lamp.visible = false; dial.add(lamp); // the ride turns it on in neutral
  const still = art('mirror'); if (map) map.anisotropy = 4;
  for (const s of [-1, 1]) {
    const m = new T.Mesh(mirrorShape(), new T.MeshStandardMaterial({ map: still, roughness: 0.5, metalness: 0 }));
    m.name = s < 0 ? 'mirror_left' : 'mirror_right'; m.position.copy(mirrorAt(s)).sub(fork.position); m.quaternion.copy(mirrorTurn(s)); m.position.add(V(0, 0, 0.0025).applyQuaternion(m.quaternion)); m.userData.side = s; fork.add(m);
  }
  return root;
}

// ---- the rider: kameez, waistcoat, shalwar, chappal and a helmet ----
const CLOTH = 0x9fb0bb, FOLD = 0x8496a3, COAT = 0x3b3029, SKIN = 0xb47f58, SOLE = 0x1c1512, SHELL = 0x141518, TRIM = 0xb3141a, VISOR = 0x0a1118;
/** a limb with a fixed side: points, the side it is wide to, size(t) -> [half width, half height], and folds */
function limb(pts, side, size, { nu = 12, nv = 10, fold = 0, waves = 26, open = false, arc = null, swell = null } = {}) {
  const c = new T.CatmullRomCurve3(pts.map((p) => V(...p)), false, 'centripetal'), P = [], idx = [], S = V(...side).normalize(), m = nv + 1, row = nu + 5;
  for (let i = 0; i < row; i++) {
    const e = i === 0 || (i === row - 1 && !open) ? 0.02 : i === 1 || (i === row - 2 && !open) ? 0.72 : 1, t = Math.min(1, Math.max(0, (i - 2) / nu)), p = c.getPointAt(t), d = c.getTangentAt(t), a = S.clone().addScaledVector(d, -S.dot(d)).normalize(), b = d.clone().cross(a), [w, h] = size(t), cap = (i < 2 ? -1 : i > row - 3 && !open ? 1 : 0) * Math.min(w, h) * (e < 0.1 ? 0.7 : 0.45);
    p.addScaledVector(d, cap); for (let j = 0; j <= nv; j++) { const q = arc ? arc(t)[0] + (j / nv) * (arc(t)[1] - arc(t)[0]) : (j / nv) * 2 * Math.PI, f = e * (swell ? swell(t, q) : 1) * (1 + fold * (1 - 2.6 * Math.abs(Math.sin(t * waves * 0.5 + 1.7 * Math.cos(q + 0.7))) ** 6 - 1.4 * Math.abs(Math.sin(t * waves * 0.83 + 1.3 * Math.sin(q) + 1.1)) ** 8)); const x = Math.cos(q) * w * f, y = Math.sin(q) * h * f; P.push(p.x + a.x * x + b.x * y, p.y + a.y * x + b.y * y, p.z + a.z * x + b.z * y); if (i < row - 1 && j < nv) { const o = i * m + j; idx.push(o, o + 1, o + m, o + 1, o + m + 1, o + m); } }
  }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setIndex(idx); g.computeVertexNormals();
  const n = g.attributes.normal; if (!arc) for (let i = 0; i < row; i++) { const a = i * m, b = a + nv, v = V(n.getX(a) + n.getX(b), n.getY(a) + n.getY(b), n.getZ(a) + n.getZ(b)).normalize(); n.setXYZ(a, ...v); n.setXYZ(b, ...v); } return g;
}
/** a value between the steps of a list, t = 0..1 */
const step = (list, t) => { const p = t * (list.length - 1), i = Math.min(list.length - 2, Math.floor(p)); return list[i].map((v, k) => v + (list[i + 1][k] - v) * (p - i)); };
const SPINE = [[0, 0.9, 0.236], [0, 1.0, 0.212], [0, 1.115, 0.168], [0, 1.23, 0.124], [0, 1.335, 0.086]], TRUNK = [[0.16, 0.13], [0.154, 0.118], [0.162, 0.116], [0.16, 0.106], [0.128, 0.07]], VEST = [[0.206, 0.186], [0.176, 0.142], [0.172, 0.126], [0.169, 0.115], [0.136, 0.079]];
function dress(add, j) {
  const { name, start: a, end: b } = j, s = name.endsWith('left') ? -1 : 1, mid = (t) => V(...a).lerp(V(...b), t).toArray(), ball = (p, r, c, n = 12) => add(new T.SphereGeometry(1, n, Math.ceil(n * 0.7)).scale(...(Array.isArray(r) ? r : [r, r, r])).translate(...p), c);
  if (name.startsWith('hand')) return; // hands.js
  if (name === 'pelvis') {
    add(limb([[0, 1.0, 0.214], [0, 0.91, 0.232], [0, 0.815, 0.262]], [1, 0, 0], (t) => [0.158 + 0.046 * t, 0.122 + 0.066 * t], { nu: 8, nv: 22, fold: 0.045, waves: 9, open: true }), CLOTH); // the shirt falls open over the seat
    ball([0, 0.87, 0.236], [0.15, 0.075, 0.13], FOLD, 12);
  } else if (name === 'chest') {
    const bow = T.MathUtils.smoothstep, hole = (t, q) => bow(t, 0.52, 0.66) * bow(Math.abs(Math.cos(q)), 0.7, 0.9), gap = (t) => 0.1 + 0.5 * bow(t, 0.3, 1);
    add(limb(SPINE, [1, 0, 0], (t) => step(TRUNK, t), { nu: 7, nv: 16, fold: 0.012, waves: 7 }), CLOTH);
    // the waistcoat: open in front, armholes at the shoulders, a loose hem on the hips
    add(limb(SPINE, [1, 0, 0], (t) => step(VEST, t), { nu: 16, nv: 34, fold: 0.012, waves: 5, open: true, arc: (t) => [Math.PI / 2 + gap(t), 2.5 * Math.PI - gap(t)], swell: (t, q) => 1.02 - 0.2 * hole(t, q) }), COAT);
    for (const d of [-1, 1]) add(limb([[d * 0.05, 1.34, 0.086], [d * 0.085, 1.331, 0.092], [d * 0.122, 1.313, 0.099]], [0, 0, 1], () => [0.0645, 0.0505], { nu: 4, nv: 14, open: true }), COAT);
    add(limb([[-0.162, 1.292, 0.105], [-0.085, 1.332, 0.092], [0, 1.346, 0.082], [0.085, 1.332, 0.092], [0.162, 1.292, 0.105]], [0, 0, 1], (t) => [0.06 - 0.01 * Math.abs(t * 2 - 1), 0.046], { nu: 12, nv: 12 }), CLOTH);
    const front = (t) => { const [, y, z] = step(SPINE, t), [, h] = step(TRUNK, t); return [0, y - h * 0.34, z - h * 0.945]; }; // the button strip of the shirt
    add(limb([front(0.12), front(0.4), front(0.65), front(0.9)], [1, 0, 0], () => [0.013, 0.0045], { nu: 8, nv: 6 }), FOLD); for (const t of [0.35, 0.52, 0.69, 0.86]) { const [x, y, z] = front(t); ball([x, y, z - 0.005], 0.0048, 0xe6e2d6, 6); }
    add(limb([[0, 1.335, 0.082], [0, 1.4, 0.06]], [1, 0, 0], () => [0.057, 0.058], { nu: 2, nv: 14, open: true }), FOLD); add(limb([[0, 1.35, 0.076], [0, 1.44, 0.05]], [1, 0, 0], () => [0.047, 0.05], { nu: 2, nv: 10 }), SKIN);
  } else if (name === 'head') {
    // one smooth shell with a chin bar, and a wide dark visor that follows it
    const shell = (g, k) => { const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), chin = T.MathUtils.smoothstep(-z, 0.1, 0.8) * T.MathUtils.smoothstep(-y, -0.1, 0.6), low = Math.max(0, -y - 0.72); p.setXYZ(i, x * k * (0.126 - 0.012 * chin), 1.508 + y * k * 0.144 + low * 0.1, 0.03 + z * k * 0.148 - 0.03 * chin); } g.computeVertexNormals(); return g; };
    add(shell(new T.SphereGeometry(1, 20, 14), 1), SHELL); add(shell(new T.SphereGeometry(1, 20, 6, 1.5 * Math.PI - 1.32, 2.64, 1.16, 0.62), 1.018), VISOR); add(shell(new T.SphereGeometry(1, 20, 1, 1.5 * Math.PI - 1.36, 2.72, 1.77, 0.05), 1.022), TRIM);
    add(limb([[0.0, 1.652, -0.02], [0, 1.656, 0.06], [0, 1.6, 0.155], [0, 1.5, 0.182]], [1, 0, 0], () => [0.02, 0.0025], { nu: 10, nv: 6 }), TRIM);
  } else if (name.startsWith('foot')) { // chappal: a sole, two crossed bands, bare toes
    const x = s * 0.177, f = (y, z) => [x, y, z]; add(limb([f(0.216, 0.185), f(0.213, 0.09), f(0.214, 0.0), f(0.222, -0.062)], [1, 0, 0], (t) => [0.034 + 0.012 * Math.sin(t * 2.6), 0.0095], { nu: 8, nv: 8 }), SOLE);
    add(limb([f(0.262, 0.172), f(0.258, 0.11), f(0.244, 0.03), f(0.232, -0.045)], [1, 0, 0], (t) => [0.031 + 0.009 * t, 0.034 - 0.022 * t], { nu: 8, nv: 10 }), SKIN); add(limb([[x, 0.305, 0.142], [x, 0.262, 0.15]], [1, 0, 0], () => [0.034, 0.036], { nu: 2, nv: 10 }), SKIN);
    for (const d of [-1, 1]) add(limb([[x + d * 0.04, 0.222, 0.055], [x, 0.268, 0.03], [x - d * 0.043, 0.222, -0.012]], [0, 0, 1], () => [0.013, 0.005], { nu: 8, nv: 6 }), SOLE); add(limb([[x - 0.036, 0.24, 0.16], [x, 0.27, 0.205], [x + 0.036, 0.24, 0.16]], [0, 1, 0], () => [0.009, 0.004], { nu: 8, nv: 6 }), SOLE);
  } else if (name.startsWith('upper')) add(limb([a, mid(0.5), b], [0, 0, 1], (t) => [0.055 - 0.006 * t + 0.006 * Math.sin(t * 3.1), 0.052 - 0.002 * t], { nu: 11, nv: 10, fold: 0.05, waves: 13 }), CLOTH);
  else if (name.startsWith('lower')) { // the sleeve is rolled up; the bare forearm belongs to the skin of the hand
    const side = [0, 1, 0]; add(limb([mid(0.47), mid(0.53), mid(0.59)], side, () => [0.0432, 0.0457], { nu: 3, nv: 14, open: true }), CLOTH);
  } else if (name.startsWith('thigh')) add(limb([a, mid(0.5), b], [1, 0, 0], (t) => [0.098 - 0.012 * t, 0.092 - 0.012 * t + 0.012 * Math.sin(t * 3.1)], { nu: 10, nv: 10, fold: 0.04, waves: 11 }), FOLD), add(limb([a, mid(0.3), mid(0.7)], [1, 0, 0], (t) => [0.104 + 0.022 * t, 0.104 + 0.022 * t], { nu: 10, nv: 14, fold: 0.05, waves: 10, open: true }), CLOTH); // the shirt lies over the legs
  else if (name.startsWith('shin')) add(limb([a, mid(0.35), mid(0.75), mid(0.95)], [1, 0, 0], (t) => [0.084 - 0.024 * t, 0.082 + 0.016 * Math.sin(t * 3.1) - 0.03 * t], { nu: 12, nv: 10, fold: 0.055, waves: 12 }), FOLD);
}
export function buildHeroRider() {
  const root = new T.Group(), bones = JOINTS.map((j) => { const b = new T.Bone(); b.name = j.name; b.position.set(...j.start); root.add(b); return b; }); root.updateMatrixWorld();
  // the sleeve is one piece from the cuff over the elbow: behind the elbow it follows its own bone, which bike.js points at a shoulder
  const arm = [-1, 1].map((s) => { const a = V(s * ELBOW[0], ELBOW[1], ELBOW[2]), w = wristPoint(s); return { a, w, d: a.clone().sub(w).normalize() }; });
  const reach = ['_left', '_right'].map((n, i) => { const b = new T.Bone(); b.name = 'reach' + n; b.position.copy(arm[i].a); b.quaternion.setFromUnitVectors(V(0, 0, 1), arm[i].d); root.add(b); return b; });
  // two fingers of each hand can leave the grip and pull the lever
  const fingers = [-1, 1].map((s) => { const f = fingerBones(s), h = bones[JOINTS.findIndex((j) => j.name === (s < 0 ? 'hand_left' : 'hand_right'))]; f.bones.forEach((b, i) => { b.updateMatrixWorld(); (i % 3 ? f.bones[i - 1] : h).attach(b); }); return f; }); root.updateMatrixWorld(true);
  const list = [...bones, ...reach, ...fingers.flatMap((f) => f.bones)]; root.userData.fingers = fingers.map((f) => f.pull);
  const skeleton = new T.Skeleton(list, list.map((b) => b.matrixWorld.clone().invert())), tint = new T.Color();
  for (const part of ['suit', 'gloves']) {
    const P = [], N = [], C = [], F = [], SI = [], SW = [], I = [], suit = part === 'suit';
    const put = (bone) => (g, color) => { const at = P.length / 3, p = g.attributes.position, n = g.attributes.normal; tint.set(color); for (let i = 0; i < p.count; i++) { const k = 0.86 + 0.14 * n.getY(i); P.push(p.getX(i), p.getY(i), p.getZ(i)); N.push(n.getX(i), n.getY(i), n.getZ(i)); C.push(tint.r * k, tint.g * k, tint.b * k); if (suit) F.push(color === SHELL || color === TRIM ? 0.2 : color === VISOR ? 0.06 : 0.84, color === VISOR ? 0.4 : 0, 0, 0); SI.push(bone, 0, 0, 0); SW.push(1, 0, 0, 0); } for (let i = 0; i < (g.index?.count ?? p.count); i++) I.push(at + (g.index ? g.index.getX(i) : i)); };
    JOINTS.forEach((j, bone) => {
      if (/lower_arm|hand/.test(j.name) !== (part === 'gloves')) return;
      dress(put(bone), j);
    });
    if (!suit) [-1, 1].forEach((s, side) => {
      const h = skin(s), at = P.length / 3, to = (b) => (b === 0 ? JOINTS.findIndex((j) => j.name === (s < 0 ? 'hand_left' : 'hand_right')) : b === 1 ? JOINTS.findIndex((j) => j.name === (s < 0 ? 'lower_arm_left' : 'lower_arm_right')) : JOINTS.length + 2 + side * 6 + b - 2); tint.set(SKIN);
      P.push(...h.pos); N.push(...h.normal); for (let i = 0; i < h.pos.length / 3; i++) { const k = 0.86 + 0.14 * h.normal[i * 3 + 1]; C.push(tint.r * k * h.color[i * 3], tint.g * k * h.color[i * 3 + 1], tint.b * k * h.color[i * 3 + 2]); SI.push(to(h.bone[i * 2]), to(h.bone[i * 2 + 1]), 0, 0); SW.push(h.weight[i * 2], h.weight[i * 2 + 1], 0, 0); } for (const i of h.index) I.push(at + i);
    });
    if (!suit) arm.forEach(({ a, w, d }, k) => {
      const half = w.clone().lerp(a, 0.5), long = half.distanceTo(a), at = P.length / 3, on = (u) => a.clone().addScaledVector(d, u).toArray(); // u = metres behind the elbow
      put(JOINTS.findIndex((j) => j.name === (k ? 'lower_arm_right' : 'lower_arm_left')))(limb([half.toArray(), on(-0.05), on(0), on(0.05), on(0.25), on(0.5)], [0, 1, 0], (t) => { const u = t * (long + 0.5) - long, m = T.MathUtils.smoothstep(u, -long, 0.06); return [0.040 + 0.010 * m + 0.012 * Math.max(0, u), 0.0425 + 0.0085 * m + 0.018 * Math.max(0, u)]; }, { nu: 26, nv: 14, fold: 0.04, waves: 34 }), CLOTH);
      for (let i = at; i < P.length / 3; i++) { const u = V(P[i * 3], P[i * 3 + 1], P[i * 3 + 2]).sub(a).dot(d), m = T.MathUtils.smoothstep(u, -0.055, 0.055); SI[i * 4 + 1] = JOINTS.length + k; SW[i * 4] = 1 - m; SW[i * 4 + 1] = m; }
    });
    const g = new T.BufferGeometry(); for (const [n, a, k] of [['position', P, 3], ['normal', N, 3], ['color', C, 3], ['skinWeight', SW, 4]]) g.setAttribute(n, new T.Float32BufferAttribute(a, k)); if (suit) g.setAttribute('aFin', new T.Float32BufferAttribute(F, 4)); g.setAttribute('skinIndex', new T.Uint16BufferAttribute(SI, 4)); g.setIndex(I);
    const m = new T.SkinnedMesh(g, suit ? finish(plainWhite(), false) : glove()); m.name = part; root.add(m); m.bind(skeleton, new T.Matrix4()); m.frustumCulled = false; m.castShadow = m.receiveShadow = true;
  }
  return root;
}
