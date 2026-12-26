// The shadow of the rider's bike and of the rider: two simple shapes that are drawn into the shadow map only. One point of that map is
// 3 to 4 cm wide, so 41 000 triangles say no more there than these. They follow the same joints as the real shapes (cd70shapes.js):
// after a change of the bike run  node tools/models/shade_check.mjs  which lays both shadows over each other.
import * as T from 'three';
import { boneOf } from '../look/solid.js';
import { ELBOW, LEVER, gripPoint, wristPoint } from './hands.js';
import { FACE, JOINTS, RAKE, WHEEL, mirrorAt, mirrorTurn } from './cd70plan.js';

const V = (...a) => new T.Vector3(...a), D = Math.PI / 180, both = (f) => [-1, 1].forEach(f);
/** what the bike's shadow hangs on, in this order: names in buildHeroBike */
export const SHADE_BONES = ['', 'fork', 'wheel_front', 'wheel_rear'];
const FRAME = 0, FORK = 1, FRONT = 2, REAR = 3;
/** a rod with n sides is on average as wide as a round one of radius 1 when its corners lie this far out */
const wide = (n) => Math.PI / (n * Math.sin(Math.PI / n));

function kit() {
  const P = [], I = [], B = []; let bone = 0;
  const point = (p) => { P.push(p.x, p.y, p.z); B.push(bone); return P.length / 3 - 1; };
  /** rings of points joined to a closed skin */
  function skin(rings, open = false) {
    const at = rings.map((r) => r.map(point)), n = rings[0].length;
    for (let i = 1; i < at.length; i++) for (let j = 0; j < n; j++) { const k = (j + 1) % n, a = at[i - 1], b = at[i]; I.push(a[j], a[k], b[j], a[k], b[k], b[j]); }
    if (!open) for (const [r, turn] of [[at[0], 1], [at.at(-1), 0]]) for (let j = 2; j < n; j++) I.push(r[0], r[turn ? j : j - 1], r[turn ? j - 1 : j]);
  }
  /** along points: r = a radius for all, or for each point a radius or [to the side, the other way] */
  function rod(pts, r, n = 4, side = null, open = false) {
    const p = pts.map((q) => V(...q)), k = wide(n); let S = side && V(...side);
    skin(p.map((q, i) => {
      const d = p[Math.min(p.length - 1, i + 1)].clone().sub(p[Math.max(0, i - 1)]).normalize(); S ??= Math.abs(d.y) < 0.8 ? V(0, 1, 0) : V(1, 0, 0);
      const a = S.clone().addScaledVector(d, -S.dot(d)).normalize(), b = d.clone().cross(a), R = Array.isArray(r) ? r[i] : r, [w, h] = Array.isArray(R) ? R : [R, R]; if (!side) S = a;
      return Array.from({ length: n }, (_, j) => { const q2 = ((j + 0.5) / n) * 2 * Math.PI; return q.clone().addScaledVector(a, Math.cos(q2) * w * k).addScaledVector(b, Math.sin(q2) * h * k); });
    }), open);
  }
  /** a body along z: [z, half width, bottom, top], with n sides */
  const hull = (S, n = 8) => skin(S.map(([z, w, lo, hi]) => Array.from({ length: n }, (_, j) => { const q = ((j + 0.5) / n) * 2 * Math.PI, f = 1.08 / Math.max(Math.abs(Math.cos(q)), Math.abs(Math.sin(q)), 0.76 * (Math.abs(Math.cos(q)) + Math.abs(Math.sin(q)))); return V(Math.cos(q) * w * Math.min(1.08, f), (lo + hi) / 2 + Math.sin(q) * (hi - lo) / 2 * Math.min(1.08, f), z); })));
  /** an outline [z, y] as thick as from x0 to x1 */
  const slab = (list, x0, x1) => skin([x0, x1].map((x) => list.map(([z, y]) => V(x, y, z))));
  const box = ([x, y, z], [w, h, d], turn = 0) => skin([-1, 1].map((s) => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => V(s * w / 2, a * h / 2, b * d / 2).applyAxisAngle(V(1, 0, 0), turn).add(V(x, y, z)))));
  /** a round thing with rings of n points */
  const ball = ([x, y, z], [a, b, c], n = 8, m = 5) => skin(Array.from({ length: m + 1 }, (_, i) => { const u = (i / m) * Math.PI, s = Math.max(0.12, Math.sin(u)) * 1.03; return Array.from({ length: n }, (_, j) => { const q = (j / n) * 2 * Math.PI; return V(x + a * s * Math.cos(q), y - b * Math.cos(u), z + c * s * Math.sin(q)); }); }));
  /** a mudguard: a curved sheet round an axle, from angle a to b */
  function guard(at, r, width, a, b, n) {
    const rows = []; for (let i = 0; i <= n; i++) { const t = (a + ((b - a) * i) / n) * D; rows.push([-1, -0.62, 0.62, 1].map((w) => { const q = (r - 0.0285 * (1 - Math.cos(w * 1.25))) * 1.004; return point(V(at[0] + w * width / 2, at[1] + Math.sin(t) * q, at[2] - Math.cos(t) * q)); })); }
    for (let i = 0; i < n; i++) for (let j = 0; j < 3; j++) I.push(rows[i][j], rows[i][j + 1], rows[i + 1][j], rows[i][j + 1], rows[i + 1][j + 1], rows[i + 1][j]);
  }
  const shape = () => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(B.flatMap((b) => [...boneOf(b, b, 1), 0, 0]), 4)); g.setIndex(I); return g; };
  /** tyre and rim in one ring of n pieces, a few wide spokes for the 36 thin ones, and the hub */
  function wheel([, y, z], tyre, n = 16) {
    const at = Array.from({ length: n }, (_, i) => { const q = (i / n) * 2 * Math.PI; return [[0.208, -0.019], [0.208, 0.019], [0.2745, tyre * 0.88], [0.2745, -tyre * 0.88]].map(([r, x]) => point(V(x, y + Math.sin(q) * r * wide(n), z + Math.cos(q) * r * wide(n)))); });
    for (let i = 0; i < n; i++) for (let j = 0; j < 4; j++) { const a = at[i], b = at[(i + 1) % n], k = (j + 1) % 4; I.push(a[j], b[j], a[k], a[k], b[j], b[k]); }
    for (let i = 0; i < 9; i++) { const a = (i / 9) * 2 * Math.PI, h = a + (i % 2 ? 0.6 : -0.6), s = i % 2 ? 0.024 : -0.024; rod([[s, y + 0.055 * Math.sin(h), z + 0.055 * Math.cos(h)], [0, y + 0.208 * Math.sin(a), z + 0.208 * Math.cos(a)]], 0.006, 3, null, true); }
    rod([[-0.062, y, z], [0.054, y, z]], 0.066, 6);
  }
  /** an outline and how thick it is */
  const plate = (list, by) => skin([list, list.map((p) => p.clone().add(by))]);
  return { rod, hull, slab, box, ball, guard, wheel, plate, shape, on: (b) => { bone = b; } };
}


const MIRROR = Array.from({ length: 8 }, (_, i) => { const a = ((i + 0.5) / 8) * 2 * Math.PI, soft = (v) => Math.sign(v) * Math.abs(v) ** 0.86; return [0.057 * soft(Math.cos(a)), 0.043 * soft(Math.sin(a))]; });
const legAt = (y) => WHEEL.front[2] + (y - WHEEL.front[1]) * Math.tan(RAKE);
function bikeShade() {
  const k = kit(), { rod, hull, slab, box, guard } = k;
  k.on(FRONT); k.wheel(WHEEL.front, 0.0285); k.on(REAR); k.wheel(WHEEL.rear, 0.0315);
  k.on(FRAME);
  hull([[-0.344, 0.03, 0.665, 0.745], [-0.31, 0.09, 0.61, 0.803], [-0.2, 0.128, 0.598, 0.834], [-0.03, 0.126, 0.612, 0.828], [0.09, 0.098, 0.63, 0.782], [0.176, 0.045, 0.665, 0.72]]); // tank
  rod([[0, 0.824, -0.135], [0, 0.852, -0.135]], 0.037, 5);
  hull([[0.082, 0.04, 0.7, 0.755], [0.14, 0.096, 0.668, 0.786], [0.4, 0.127, 0.655, 0.789], [0.53, 0.127, 0.676, 0.85], [0.64, 0.123, 0.695, 0.863], [0.8, 0.095, 0.715, 0.832], [0.838, 0.03, 0.75, 0.795]]); // seat
  hull([[0.402, 0.08, 0.652, 0.7], [0.52, 0.122, 0.634, 0.712], [0.7, 0.118, 0.644, 0.722], [0.848, 0.04, 0.692, 0.725]], 6); // red tail
  slab([[0.415, 0.652], [-0.012, 0.64], [0.074, 0.464], [0.13, 0.388], [0.262, 0.394], [0.312, 0.494]], -0.103, 0.103); // side covers and what is between them
  rod([[0, 0.652, -0.398], [0, 0.842, -0.318]], 0.027, 5); rod([[0, 0.74, -0.35], [0, 0.61, -0.05], [0, 0.56, 0.09]], 0.032, 5); rod([[0, 0.56, 0.06], [0, 0.44, 0.13], [0, 0.3, 0.145]], 0.036, 5);
  slab([[-0.066, 0.272], [-0.03, 0.234], [0.1, 0.23], [0.158, 0.262], [0.16, 0.35], [0.12, 0.38], [-0.02, 0.38], [-0.066, 0.33]], -0.098, 0.098); // engine
  { const up = 0.1, C = (d, y = 0) => [0, 0.332 + d * Math.sin(up) + y * Math.cos(up), -0.06 - d * Math.cos(up) + y * Math.sin(up)]; box(C(0.085), [0.127, 0.112, 0.17], up); box(C(0.166), [0.108, 0.102, 0.03], up); rod([C(0.15, -0.062), C(0.15, 0.066)], 0.024); }
  rod([[0, 0.41, -0.205], [0.012, 0.478, -0.15], [0.02, 0.482, -0.05], [0.01, 0.52, 0.11]], [0.0145, 0.016, 0.022, 0.022], 4);
  rod([[0, 0.29, -0.205], [0.012, 0.235, -0.19], [0.045, 0.192, -0.12], [0.085, 0.18, -0.02], [0.127, 0.198, 0.24], [0.132, 0.206, 0.33], [0.142, 0.236, 0.785], [0.1425, 0.238, 0.812], [0.1425, 0.239, 0.83]], [0.0175, 0.0175, 0.0175, 0.0175, 0.019, 0.0345, 0.0375, 0.026, 0.011], 6); // exhaust
  rod([[0.1, 0.24, 0.17], [0.15, 0.186, 0.02], [0.168, 0.222, -0.105]], 0.0065, 3); box([0.176, 0.226, -0.106], [0.05, 0.01, 0.03]); rod([[0.1, 0.265, 0.07], [0.128, 0.31, 0.21], [0.185, 0.324, 0.232]], [0.0075, 0.0075, 0.011], 3); // brake pedal, kick starter
  rod([[-0.138, 0.236, 0.165], [-0.138, 0.246, 0.05], [-0.138, 0.226, -0.085]], 0.006, 3); rod([[-0.13, 0.226, -0.088], [-0.18, 0.226, -0.088]], 0.0105, 3); rod([[-0.13, 0.238, 0.168], [-0.172, 0.24, 0.168]], 0.0095, 3); // gear pedal
  slab([[0.16, 0.237], [0.6, 0.189], [0.67, 0.216], [0.697, 0.281], [0.67, 0.346], [0.6, 0.373], [0.16, 0.364], [0.101, 0.3]], -0.104, -0.07); // chain case
  rod([[-0.238, 0.24, 0.08], [-0.148, 0.232, 0.08], [0.148, 0.232, 0.08], [0.238, 0.24, 0.08]], [0.0165, 0.0125, 0.0125, 0.0165]); // foot rests
  both((s) => {
    rod([[s * 0.05, 0.3, 0.14], [s * 0.088, 0.283, 0.65]], 0.0155); rod([[s * 0.122, 0.665, 0.448], [s * 0.122, 0.495, 0.52], [s * 0.114, 0.305, 0.604]], [0.026, 0.0235, 0.018], 5); // swing arm, spring
    rod([[s * 0.13, 0.302, 0.42], [s * 0.13, 0.392, 0.428]], 0.014, 3); rod([[s * 0.055, 0.24, 0.17], [s * 0.075, 0.17, 0.21], [s * 0.11, 0.128, 0.33]], 0.0095, 3); // rear rest, stand
    rod([[s * 0.09, 0.63, 0.88], [s * 0.128, 0.628, 0.884], [s * 0.168, 0.628, 0.882]], [0.015, 0.0205, 0.012]); rod([[s * 0.03, 0.636, 0.87], [s * 0.1, 0.63, 0.88]], 0.008, 3);
  });
  guard(WHEEL.rear, 0.326, 0.108, 8, 170, 8); box([0, 0.298, 0.96], [0.1, 0.12, 0.008], -0.85);
  rod([[-0.118, 0.622, 0.46], [-0.136, 0.66, 0.775], [-0.112, 0.838, 0.82], [-0.07, 0.861, 0.826], [0.07, 0.861, 0.826], [0.112, 0.838, 0.82], [0.136, 0.66, 0.775], [0.118, 0.622, 0.46]], 0.0075, 3); // rail
  box([0, 0.665, 0.882], [0.092, 0.075, 0.08]); box([0, 0.56, 0.929], [0.16, 0.1, 0.009], -0.12);
  // what turns with the bars
  k.on(FORK); const leg = (s, y, x = 0.079) => [s * x, y, legAt(y)];
  both((s) => {
    rod([leg(s, 0.262), leg(s, 0.475), leg(s, 0.485), leg(s, 0.65), leg(s, 0.655), leg(s, 0.822), leg(s, 0.866)], [0.0185, 0.018, 0.0145, 0.0145, 0.0215, 0.0215, 0.013], 4); rod([[s * 0.08, 0.79, -0.42], [s * 0.115, 0.79, -0.43], [s * 0.157, 0.79, -0.43], [s * 0.205, 0.79, -0.43]], [0.009, 0.013, 0.021, 0.012]);
    const A = V(s * 0.262, 0.984, -0.252), B = V(s * 0.372, 0.98, -0.167), g = (t, up = 0, out = 0) => { const p = A.clone().lerp(B, t); return [p.x - s * 0.61 * out, p.y + up, p.z - 0.79 * out]; };
    rod([g(-0.43), g(-0.05), g(0), g(1.03)], [0.0205, 0.021, 0.0175, 0.0178], 5); // switches and grip
    rod(LEVER.line.map((p) => gripPoint(s, ...p).toArray()), 0.0056, 3); const c = mirrorAt(s); rod([g(-0.3, 0.012), [s * 0.268, 1.05, -0.282], [s * 0.325, 1.072, -0.258], [c.x - s * 0.02, c.y - 0.012, c.z - 0.012]], 0.0042, 3); // lever, stem of the mirror
    const turn = mirrorTurn(s); k.plate(MIRROR.map(([x, y]) => V(x, y, 0).applyQuaternion(turn).add(c)), V(0, 0, 0.018).applyQuaternion(turn));
  });
  box([0, 0.654, legAt(0.654) + 0.008], [0.2, 0.034, 0.09]); box([0, 0.848, legAt(0.848) + 0.022], [0.2, 0.02, 0.078]); box([0, 0.884, -0.306], [0.11, 0.036, 0.034]); rod([[0, 0.71, -0.455], [0, 0.7045, -0.48]], 0.035, 5);
  guard(WHEEL.front, 0.299, 0.094, 46, 186, 7); box([0, 0.212, -0.283], [0.088, 0.085, 0.007], -0.72);
  const bar = [[0.1, 0.9, -0.308], [0.13, 0.938, -0.312], [0.16, 0.975, -0.311], [0.21, 0.985, -0.288], [0.25, 0.984, -0.262]], half = (s) => bar.map(([x, y, z]) => [s * x, y, z]);
  rod([...half(-1).reverse(), [-0.06, 0.888, -0.306], [0.06, 0.888, -0.306], ...half(1)], 0.0112, 4); rod([[-0.148, 0.964, -0.312], [0.148, 0.964, -0.312]], 0.0072, 3);
  hull([[-0.392, 0.03, 0.79, 0.84], [-0.43, 0.075, 0.762, 0.872], [-0.507, 0.087, 0.752, 0.882], [-0.52, 0.045, 0.785, 0.848]]); // headlamp
  { const [x, y, z] = FACE.at, a = FACE.tilt, at = (d, u = 0) => [x, y + u * Math.cos(a) - d * Math.sin(a), z + u * Math.sin(a) + d * Math.cos(a)]; box(at(-0.017), [FACE.w, FACE.h, 0.066], a); }
  return k.shape();
}

function riderShade() {
  const k = kit(), { rod } = k, on = (name) => k.on(JOINTS.findIndex((j) => j.name === name)), J = Object.fromEntries(JOINTS.map((j) => [j.name, j]));
  const SPINE = [[0, 0.88, 0.241], [0, 1.0, 0.212], [0, 1.115, 0.168], [0, 1.23, 0.124], [0, 1.345, 0.082]];
  on('pelvis'); rod([[0, 1.0, 0.214], [0, 0.91, 0.232], [0, 0.815, 0.262]], [[0.158, 0.122], [0.181, 0.155], [0.204, 0.188]], 8, [1, 0, 0]);
  on('chest'); rod(SPINE, [[0.206, 0.186], [0.176, 0.142], [0.172, 0.126], [0.167, 0.112], [0.135, 0.075]], 8, [1, 0, 0]); rod([[-0.17, 1.288, 0.106], [-0.085, 1.332, 0.092], [0.085, 1.332, 0.092], [0.17, 1.288, 0.106]], [0.045, 0.06, 0.06, 0.045], 6, [0, 0, 1]); rod([[0, 1.335, 0.082], [0, 1.44, 0.05]], 0.056, 5);
  on('head'); k.ball([0, 1.511, 0.02], [0.128, 0.148, 0.156], 8, 6);
  for (const [s, n] of [[-1, '_left'], [1, '_right']]) {
    const w = wristPoint(s).toArray(), e = V(s * ELBOW[0], ELBOW[1], ELBOW[2]), d = e.clone().sub(V(...w)).normalize(), at = (u) => e.clone().addScaledVector(d, u).toArray();
    const { start: a, end: b } = J['upper_arm' + n]; on('upper_arm' + n); rod([a, b], [0.056, 0.0505], 6);
    on('lower_arm' + n); rod([w, at(-0.14)], [[0.019, 0.025], [0.026, 0.031]], 5); rod([at(-0.147), at(-0.102), at(-0.1), at(0.03)], [[0.043, 0.046], [0.043, 0.046], [0.041, 0.043], [0.049, 0.05]], 6, [0, 1, 0]);
    k.on(JOINTS.length + (s < 0 ? 0 : 1)); rod([at(-0.02), at(0.25), at(0.52)], [[0.048, 0.05], [0.054, 0.057], [0.058, 0.064]], 6, [0, 1, 0]); // the end of the sleeve, see bike.js
    on('hand' + n); const g = (...p) => gripPoint(s, ...p).toArray(); rod([g(-0.03, -0.002, 0.002), g(0.03, -0.002, 0.003), g(0.052, 0.002, 0.002)], [[0.042, 0.037], [0.041, 0.036], [0.034, 0.028]], 6); rod([g(0.01, 0.025, 0.022), g(0.031, 0.093, 0.009)], [[0.017, 0.036], [0.018, 0.026]], 6, [0, 1, 0]);
    const T1 = J['thigh' + n], m = (j, t) => V(...j.start).lerp(V(...j.end), t).toArray(); on('thigh' + n); rod([m(T1, -0.06), m(T1, 0.02), m(T1, 0.69), m(T1, 0.71), m(T1, 1.04)], [0.09, 0.106, 0.125, 0.092, 0.08], 7, [1, 0, 0]);
    const S = J['shin' + n]; on('shin' + n); rod([m(S, -0.05), m(S, 0.3), m(S, 0.65), m(S, 0.98)], [0.074, 0.086, 0.08, 0.055], 6, [1, 0, 0]);
    const x = s * 0.177; on('foot' + n); rod([[x, 0.24, 0.19], [x, 0.24, 0.13], [x, 0.23, 0.05], [x, 0.22, -0.066]], [[0.032, 0.026], [0.038, 0.044], [0.045, 0.03], [0.036, 0.014]], 6, [1, 0, 0]); rod([[x, 0.31, 0.142], [x, 0.25, 0.15]], 0.036, 5);
  }
  return k.shape();
}

/** { shade_bike, shade_rider }: only places and joints, a shadow needs no more */
export const shadeShapes = () => ({ shade_bike: bikeShade(), shade_rider: riderShade() });
