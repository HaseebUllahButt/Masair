// The skin of the hands, made by tools/models/hands.mjs. Only ride/bike-make.js reads it: 45 kB that the page itself does not need.
import DATA from './hands.data.js';
import { gripPoint } from './hands.js';
/** the skin of one hand in bike space: { pos, normal, color, index, bone, weight }; bone 0 = hand, 1 = arm, 2..7 = the two fingers that pull */
export function skin(s) {
  const b = Uint8Array.from(atob(DATA), (c) => c.charCodeAt(0)), out = { pos: [], normal: [], color: [], index: [], bone: [], weight: [] }, o = gripPoint(s, 0, 0, 0); let at = 0;
  const words = (n) => { const w = []; let last = 0; for (let i = 0; i < n; i++) w.push((last = (last + b[at + i] + b[at + n + i] * 256) & 0xffff)); at += 2 * n; return w; }, small = (n) => b.subarray(at, (at += n)), signed = (v) => (v > 32767 ? v - 65536 : v) / 50000, dir = (v) => (v > 127 ? v - 256 : v) / 63;
  const [n, f] = words(2), p = [0, 1, 2].map(() => words(n)), d = [0, 1, 2].map(() => small(n)), bone = small(n), weight = small(n), knob = small(n), nail = small(n), face = [0, 1, 2].map(() => words(f));
  for (let i = 0; i < n; i++) { out.pos.push(...gripPoint(s, ...p.map((r) => signed(r[i]))).toArray()); out.normal.push(...gripPoint(s, ...d.map((r) => dir(r[i]))).sub(o).normalize().toArray()); const k = knob[i] / 31, l = nail[i] / 31, w = weight[i] / 63; out.color.push(1 - 0.09 * k + 0.1 * l, 1 - 0.15 * k + 0.13 * l, 1 - 0.17 * k + 0.17 * l); out.bone.push(bone[i] & 15, bone[i] >> 4); out.weight.push(1 - w, w); }
  for (let i = 0; i < f; i++) out.index.push(...(s > 0 ? [face[2][i], face[1][i], face[0][i]] : face.map((r) => r[i])));
  return out;
}
