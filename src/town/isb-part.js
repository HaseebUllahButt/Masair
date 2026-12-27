// The part of Islamabad that is open: Faizabad to Zero Point with I-8. The roads behind it are drawn, but nobody rides there: rows of
// concrete barriers stand across them, and the slip roads of Zero Point lead back to Faizabad. ?isb=all (tools: --isb=all) opens everything.
import { cellOf } from './net.js';
const LINE = -10440; // north of this line (z) all is shut, except these ways of the interchange
const OPEN = new Set([574613226, 386637925, 129195492, 723381366, 23523322, 203474499]);
// Srinagar Highway behind the last slip road back, the slip roads that lead only there, and Link Road
const SHUT = new Set([1164110035, 386637893, 23046822, 7973914, 386637908, 709496384, 709496385, 878726642, 878726643, 129195834]);
export const shut = S => { const way = Math.abs(S.edges[0][15]); return SHUT.has(way) || (S.a.z + S.b.z) / 2 < LINE && !OPEN.has(way); };

const RED = [.62, .13, .10], PALE = [.86, .84, .78], LONG = 1.9;
/** the rows of a street: for each closed end a line of points [x, z] */
function rows(town, S) {
  const out = [], P = S.path, L = P.length, p = {};
  for (const [N, g] of [[S.a, 1], [S.b, -1]]) {
    const at = m => P.at(g > 0 ? m : L - m, p);
    if (!S.shut) { if (N.join || N.ends.some(e => e.S !== S || e.s > 1 && e.s < L - 1)) continue; at(1.2); const h = p.w / 2 + .3; out.push({ pts: [-h, h].map(l => [p.x + p.rx * l, p.z + p.rz * l]) }); continue; } // the map stops here
    const open = N.ends.map(e => e.S); if (!open.length) continue; // the row follows the edge of the road that stays open
    const h = at(12).w / 2 + .3, { x, z, rx, rz } = p, q = {}; let lat = 0, wide = h; for (const { S: B, s } of N.ends) { B.path.at(s < 1 ? Math.min(20, B.path.length) : s > B.path.length - 1 ? Math.max(0, s - 20) : s, q); wide = Math.max(wide, q.w / 2 + .3); const l = (q.x - x) * rx + (q.z - z) * rz; if (Math.abs(l) > Math.abs(lat)) lat = l; } // which side has the open road? On the other side the row goes on over the verge
    const pts = [], lo = lat > 0 ? -wide - 2.5 : -h, hi = lat > 0 ? h : wide + 2.5, n = Math.ceil((hi - lo) * 2), clear = (x, z) => { for (const q of town.near(x, z)) if (open.includes(q.S) && q.e < 1) return false; return true; };
    for (let i = 0; i <= n; i++) { const l = lo + (hi - lo) * i / n; let m = 1.5; for (; m < Math.min(60, L - 2); m += .5) { at(m); if (clear(p.x + p.rx * l, p.z + p.rz * l)) break; } pts.push([p.x + p.rx * l, p.z + p.rz * l]); }
    out.push({ pts });
  }
  return out;
}
/** the barriers of one cell. They belong to the ground, so wheels and falls meet them like every wall */
export function barriers(hard, town, cell) {
  const seen = new Set();
  for (const [e] of cell.edges) {
    const S = town.streetOf(cell, e); if (!S?.path || seen.has(S) || !town.part) continue; seen.add(S);
    for (const { pts } of rows(town, S)) {
      let len = 0; const far = [0]; for (let i = 1; i < pts.length; i++) far.push(len += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1])); const n = Math.max(1, Math.round(len / LONG));
      const on = m => { let i = 1; while (i < far.length - 1 && far[i] < m) i++; const t = (m - far[i - 1]) / (far[i] - far[i - 1] || 1); return [0, 1].map(k => pts[i - 1][k] + (pts[i][k] - pts[i - 1][k]) * t); };
      for (let i = 0; i < n; i++) { const a = on(len * i / n), b = on(len * (i + 1) / n), x = (a[0] + b[0]) / 2, z = (a[1] + b[1]) / 2; if (town.cells.get(cell.pack + ':' + cellOf(x, z)) !== cell) continue; block(hard, town, S, a, b, i % 2 ? PALE : RED, i % 3 === 1); }
    }
  }
}
function block(hard, town, S, a, b, c, board) {
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, dx = (b[0] - a[0]) / l, dz = (b[1] - a[1]) / l, nx = -dz, nz = dx, x = (a[0] + b[0]) / 2, z = (a[1] + b[1]) / 2, half = Math.max(.3, l / 2 - .03), y = town.height(x, z, S.level) ?? S.a.y;
  const v = (t, o, h, n, col, sky) => hard.v(x + dx * t + nx * o, y + h, z + dz * t + nz * o, [nx * n[0] + dx * n[2], n[1], nz * n[0] + dz * n[2]], t, o + h, col, sky);
  const side = [[.3, -.2], [.3, .1], [.14, .34], [.1, .86]];
  for (const s of [-1, 1]) {
    for (let k = 0; k < 3; k++) { const [o0, h0] = side[k], [o1, h1] = side[k + 1], n = [s * .97, .24, 0]; hard.q(v(-half, s * o0, h0, n, c, .7), v(half, s * o0, h0, n, c, .7), v(half, s * o1, h1, n, c, .9), v(-half, s * o1, h1, n, c, .9)); }
    for (let k = 0; k < 3; k++) { const [o0, h0] = side[k], [o1, h1] = side[k + 1], n = [0, 0, s]; hard.q(v(s * half, -o0, h0, n, c, .7), v(s * half, o0, h0, n, c, .7), v(s * half, o1, h1, n, c, .8), v(s * half, -o1, h1, n, c, .8)); }
  }
  hard.q(v(-half, -.1, .86, [0, 1, 0], c, 1), v(half, -.1, .86, [0, 1, 0], c, 1), v(half, .1, .86, [0, 1, 0], c, 1), v(-half, .1, .86, [0, 1, 0], c, 1));
  if (board) for (const s of [-1, 1]) for (let k = 0; k < 6; k++) { const w = half / 3, t = -half + k * w, n = [s, 0, 0], col = k % 2 ? PALE : RED; hard.q(v(t, s * .03, .98, n, col, .95), v(t + w, s * .03, .98, n, col, .95), v(t + w, s * .03, 1.42, n, col, .95), v(t, s * .03, 1.42, n, col, .95)); }
}
