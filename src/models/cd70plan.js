// The rider's own bike: a Honda CD 70 as sold in Pakistan, and the person on it. See docs/BIKE.md for
// the sizes and where they come from. Forward is -Z, x is the rider's right, the origin is on the ground
// halfway between the wheels. Metres and kilograms.
// This file has the sizes and places that the ride, the falls and the shapes all need. The shapes are made in cd70shapes.js, the bike that moves in cd70hero.js.
import * as T from 'three';
import { ELBOW, wristPoint } from './hands.js';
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
// the colours it is sold in
export const COATS = { red: 0xd40a14, black: 0x0d0e11, blue: 0x1a2fb0 };
/** a place inside one part of the picture (cd70art.js): u right, v up */
export const inRect = ([x, y, w, h], u, v) => [(x + u * w) / 1024, 1 - (y + (1 - v) * h) / 1024];
export const FACE = { at: [0, 0.94, -0.392], tilt: -0.86, w: 0.152, h: 0.098 }; // the meter box: its glass looks up at the rider
export const HUB = [0, -0.004]; // where the needle turns, on the face
export function mirrorAt(s) { return V(s * 0.385, 1.085, -0.225); }
export function mirrorTurn(s) { return new T.Quaternion().setFromUnitVectors(V(0, 0, 1), V(-0.32 * s, 0.36, 1).normalize()); }
/** the CD 70 mirror: a soft drop, wider at the outer top. depth > 0 gives the shell behind it */
export function mirrorShape(scale = 1, depth = 0) {
  const n = 30, ring = Array.from({ length: n }, (_, i) => { const a = (i / n) * 2 * Math.PI, c = Math.cos(a), s = Math.sin(a); return [0.05 * scale * Math.sign(c) * Math.abs(c) ** 0.86, 0.036 * scale * Math.sign(s) * Math.abs(s) ** 0.86 * (1 + 0.1 * c * c)]; });
  const p = [0, 0, depth ? -depth : 0], uv = [0.5, 0.5], idx = [], rows = depth ? [[0.6, -depth * 0.86], [0.92, -depth * 0.45], [1, 0.001]] : [[1, 0]];
  rows.forEach(([q, z], j) => ring.forEach(([x, y], i) => { p.push(x * q, y * q, z); uv.push(0.5 + (x / (0.1 * scale)) * q, 0.5 + (y / (0.08 * scale)) * q); const a = 1 + j * n + i, b = 1 + j * n + ((i + 1) % n); if (!j) idx.push(0, a, b); else idx.push(a - n, a, b, a - n, b, b - n); }));
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(depth ? idx.reverse() : idx); g.computeVertexNormals(); return g;
}
