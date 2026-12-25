// The rider's bare hands, closed round the grips of the CD 70. One smooth skin: bones as round rods that melt into each other,
// measured round the grip. tools/models/hands.mjs makes the skin (hands.data.js). a = along the grip to its end, x = back to the rider, y = up; metres from the middle of the grip.
import * as T from 'three';
import DATA from './hands.data.js';
export const GRIP = { at: [0.3249, 0.9817, -0.2040], r: 0.0177 }; // the right one; the hand sits far out, as in the ride video
const V = (...p) => new T.Vector3(...p); export const D = V(0.787, -0.0286, 0.6163).normalize(), B = V(-0.6163, 0, 0.787).normalize(), U = B.clone().cross(D).normalize(); if (U.y < 0) U.negate();
/** a point of the hand in bike space; s = -1 left, 1 right */
export const gripPoint = (s, a, x, y) => { const p = V(...GRIP.at).addScaledVector(D, a).addScaledVector(B, x).addScaledVector(U, y); p.x *= s; return p; };
/** turning round the grip from "back" to "up" is a turn round this axis by a positive angle */
export const turnAxis = (s) => { const b = V(B.x * s, B.y, B.z), u = V(U.x * s, U.y, U.z); return b.cross(u).normalize(); };

/** the lever turns round this axis; a positive angle brings it to the grip */
export const leverAxis = (s) => V(U.x * s, U.y, U.z).multiplyScalar(-s);
// the lever: ahead of the grip, held at the inner end; it swings to the grip when the fingers pull
export const LEVER = { pivot: [-0.137, -0.026, 0], line: [[-0.137, -0.026, 0], [-0.114, -0.047, -0.001], [-0.067, -0.0595, -0.002], [0.003, -0.0665, -0.004], [0.061, -0.0655, -0.006]], r: 0.0052, swing: 0.105 };
export const leverAt = (a, pull) => { let i = 1; while (i < LEVER.line.length - 1 && LEVER.line[i][0] < a) i++; const [p, q] = [LEVER.line[i - 1], LEVER.line[i]], t = (a - p[0]) / (q[0] - p[0]), x = p[1] + (q[1] - p[1]) * t, y = p[2] + (q[2] - p[2]) * t; return [x + (a - LEVER.pivot[0]) * Math.sin(LEVER.swing * pull), y]; };

export const ELBOW = [0.288, 1.075, 0.118]; // in the riding pose
export const WRIST = [0.031, 0.088, 0.009]; // where the hand meets the arm
export const wristPoint = (s) => gripPoint(s, ...WRIST);
// index, middle, ring, little: the knuckle [a, x, y], lengths of the three bones, thickness at the knuckle and at the tip
export const FINGERS = [
  { at: [-0.0195, -0.0085, 0.0305], len: [0.041, 0.026, 0.0180], r: [0.0104, 0.0086] },
  { at: [0.0020, -0.0115, 0.0315], len: [0.044, 0.028, 0.0175], r: [0.0106, 0.0088] },
  { at: [0.0230, -0.0075, 0.0310], len: [0.041, 0.026, 0.0175], r: [0.0101, 0.0083] },
  { at: [0.0420, 0.0010, 0.0290], len: [0.032, 0.020, 0.0160], r: [0.0090, 0.0074] },
];
export const thick = (f, k) => f.r[0] + (f.r[1] - f.r[0]) * k / 3;
/** bends a finger bone by bone until it lies on what it holds: round things [x, y, radius] */
function curl(f, things, first = null) {
  let [, x, y] = f.at, dir = first ?? 2.75; const out = [];
  for (let k = 0; k < 3; k++) {
    const free = (q) => { let m = 1; for (let i = 0; i <= 8; i++) { const t = i / 8, r = thick(f, k + t) - 0.0009, px = x + Math.cos(q) * f.len[k] * t, py = y + Math.sin(q) * f.len[k] * t; for (const [cx, cy, cr] of things) if (k || t > 0.35) m = Math.min(m, Math.hypot(px - cx, py - cy) - r - cr); } return m; };
    let q = k === 0 && first !== null ? first : dir; if (!(k === 0 && first !== null)) { const most = dir + [1.7, 1.75, 1.2][k]; while (q < most && free(q + 0.01) > 0) q += 0.01; }
    out.push(q); x += Math.cos(q) * f.len[k]; y += Math.sin(q) * f.len[k]; dir = q;
  } return out;
}
const HOLD = FINGERS.map((f) => curl(f, [[0, 0, GRIP.r]]));
// the way of the index and the middle finger, in degrees for each bone: lift, fold, lie on the lever, half pulled, pulled (hands_check.mjs proves it)
const WAY = [[[149, 238, 286], [158, 219, 268], [196.5, 202.5, 231.5], [187.5, 223.5, 237.5], [190.5, 230.5, 259.5]], [[161, 261, 302], [148, 232, 273], [190.5, 218.5, 241.5], [187.5, 233.5, 253.5], [189, 245, 277]]].map((f, i) => [HOLD[i], ...f.map((p) => p.map((v) => v * Math.PI / 180))]);
const WHEN = [0, 0.14, 0.28, 0.42, 0.71, 1];
export const POSES = { HOLD };

export const chain = (f, angles) => { let [a, x, y] = f.at; const p = [[a, x, y]]; angles.forEach((q, k) => { x += Math.cos(q) * f.len[k]; y += Math.sin(q) * f.len[k]; p.push([a, x, y]); }); return p; };
/** the two fingers between resting (0) and a pulled lever (1): first they go out to the lever, then they pull it */
export const mixed = (i, use) => { let k = 1; while (k < 5 && use > WHEN[k]) k++; const t = Math.min(1, Math.max(0, (use - WHEN[k - 1]) / (WHEN[k] - WHEN[k - 1]))); return { pull: Math.max(0, (use - WHEN[3]) / (1 - WHEN[3])), angles: WAY[i][k - 1].map((v, j) => v + (WAY[i][k][j] - v) * t) }; };
/** finger bones of one hand, hung on the hand: [index 1..3, middle 1..3] with the way to move them */
export function fingerBones(s) {
  const axis = turnAxis(s), bones = [], rest = []; for (const i of [0, 1]) { const line = chain(FINGERS[i], HOLD[i]); for (let k = 0; k < 3; k++) { const b = new T.Bone(); b.name = `finger${i}${k}${s < 0 ? '_left' : '_right'}`; b.position.copy(gripPoint(s, ...line[k])); bones.push(b); rest.push(HOLD[i][k]); } }
  const pull = (use) => { let p = 0; for (const i of [0, 1]) { let before = 0; const m = mixed(i, use); p = m.pull; for (let k = 0; k < 3; k++) { const q = m.angles[k] - HOLD[i][k]; bones[i * 3 + k].quaternion.setFromAxisAngle(axis, q - before); before = q; } } return p; };
  return { bones, pull, axis };
}
/** the skin of one hand in bike space: { pos, normal, color, index, bone, weight }; bone 0 = hand, 1 = arm, 2..7 = the two fingers that pull */
export function skin(s) {
  const b = Uint8Array.from(atob(DATA), (c) => c.charCodeAt(0)), out = { pos: [], normal: [], color: [], index: [], bone: [], weight: [] }, o = gripPoint(s, 0, 0, 0); let at = 0;
  const words = (n) => { const w = []; let last = 0; for (let i = 0; i < n; i++) w.push((last = (last + b[at + i] + b[at + n + i] * 256) & 0xffff)); at += 2 * n; return w; }, small = (n) => b.subarray(at, (at += n)), signed = (v) => (v > 32767 ? v - 65536 : v) / 50000, dir = (v) => (v > 127 ? v - 256 : v) / 63;
  const [n, f] = words(2), p = [0, 1, 2].map(() => words(n)), d = [0, 1, 2].map(() => small(n)), bone = small(n), weight = small(n), knob = small(n), nail = small(n), face = [0, 1, 2].map(() => words(f));
  for (let i = 0; i < n; i++) { out.pos.push(...gripPoint(s, ...p.map((r) => signed(r[i]))).toArray()); out.normal.push(...gripPoint(s, ...d.map((r) => dir(r[i]))).sub(o).normalize().toArray()); const k = knob[i] / 31, l = nail[i] / 31, w = weight[i] / 63; out.color.push(1 - 0.09 * k + 0.1 * l, 1 - 0.15 * k + 0.13 * l, 1 - 0.17 * k + 0.17 * l); out.bone.push(bone[i] & 15, bone[i] >> 4); out.weight.push(1 - w, w); }
  for (let i = 0; i < f; i++) out.index.push(...(s > 0 ? [face[2][i], face[1][i], face[0][i]] : face.map((r) => r[i])));
  return out;
}
