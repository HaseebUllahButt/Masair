// The part of Islamabad that is open: Faizabad to Zero Point with I-8, and from there Faisal Avenue and Jinnah Avenue through Blue Area to D-Chowk,
// and Faisal Avenue to Faisal Mosque. One turns back at the ring of D-Chowk, at the ring before the mosque, at the ring under the Jinnah bridge, and by the slip roads of Zero Point. The other roads are drawn, but
// nobody rides there: rows of concrete barriers stand across them. ?isb=all (tools: --isb=all) opens everything.
import { cellOf } from './net.js';
/** Blue Area is open: its houses and the Red Line load too */
export const BLUE = true;
/** the way on from the Jinnah ring to Faisal Mosque is open */
export const MOSQUE = true;
/** the loop by 7th Avenue and Srinagar Highway. The map lists its new ways in index.loopWays, with their sign: a piece with a minus is a street of its own.
 * index.loopEnds are the side streets where the map stops: they stay closed also when the loop is open */
export const LOOP = true;
const LINE = -10440; // north of this line (z) all is shut, except these ways of the interchange
const OPEN = new Set([574613226, 386637925, 129195492, 723381366, 23523322, 203474499,
  709496387, 709496386, 809715981, 1164110044, 809715979, 279034762, // Faisal Avenue from Zero Point to Jinnah Avenue
  158328960, 279034761, 809715978, 730464143, 730464142, // and back
  158494587, // the ring under the Jinnah bridge
  158494909, 158493317, 477974096, 477974095, 12528359, 406821099, 406821097, 442021458, 326060895, // Jinnah Avenue to D-Chowk, on the level of the shops
  1393065321, 1393065322, 93774524, 450280041, // the ring at D-Chowk
  993254952, 442021538, 406821098, 477974098, 477974097, 13787347, 158494589]); // and back
if (MOSQUE) for (const way of [158494590, 279034763, 158494586, 279034764, // Faisal Avenue from the Jinnah ring to the mosque, and back
  22811965, 288860216, 23657578, 23657583, // Faisal Mosque Road across its end, and the two links to it
  270122789, 288860217, 859086411, 270122790]) OPEN.add(way); // up to the small ring before the mosque, where one turns back
if (LOOP) for (const way of [1164110045, // Srinagar Highway from Zero Point towards 7th Avenue
  159355760, 159355781, 21059195, 708187008, 159728119, 730464132, 564700121, 697522946, 804323422, // 7th Avenue north, Fazlul Haq Road with its two U-turns, Jinnah Avenue
  23865952, 709363741, 477974103, 159355778, 1536189515]) OPEN.add(way); // from D-Chowk back by Fazlul Haq Road to 7th Avenue south
// The loop: these edges of the map begin a street of their own, so that the road can end there, and these pieces are closed:
// the last metres of Fazlul Haq Road behind the slip road to Jinnah Avenue, behind the U-turn in the west and behind the slip road to 7th Avenue,
// 7th Avenue behind the slip road to Fazlul Haq Road, and Srinagar Highway east of the junction with 7th Avenue, both sides
export const CUTS = [395, 400, 407, 442, 526, 531];
/** 20 m of closed road beside the corner from D-Chowk to Fazlul Haq Road: its row stands this far back, for the turn needs the asphalt */
const ROOM = { 93773101: 12 };
const PIECES = new Set([395, 400, 407, 442, 526, 529]);
// Srinagar Highway behind the last slip road back, the slip roads that lead only there, and Link Road
const SHUT = new Set([1164110035, 386637893, 23046822, 7973914, 386637908, 709496384, 709496385, 878726642, 878726643, 129195834,
  1116065432, 1116065433, 159360541, 159360539, 159360536]); // and the ramps at 7th Avenue that lead only south and east
export const shut = (S, { loopWays, loopEnds } = {}, edge = -1, loop = LOOP) => { const id = S.edges[0][15], way = Math.abs(id); if (loopEnds?.includes(id) || loop && (PIECES.has(edge) || SHUT.has(way))) return true; if (loopWays?.includes(id)) return !loop; return SHUT.has(way) || (S.a.z + S.b.z) / 2 < LINE && !OPEN.has(way); };

const RED = [.62, .13, .10], PALE = [.86, .84, .78], LONG = 1.9;
/** where a street begins, ends, and crosses an open one: [node, metres along the street, direction away from it, metres to the next such place] */
function gates(town, S) {
  const L = S.path.length, mid = !S.shut ? [] : S.edges.slice(1).map((e, i) => [town.nodes[e[1]], S.at[i + 1]]).filter(([N]) => N.ends.length), at = [0, ...mid.map(m => m[1]), L];
  return [[S.a, 0, 1, at[1]], ...mid.flatMap(([N, s], i) => [[N, s, -1, s - at[i]], [N, s, 1, at[i + 2] - s]]), [S.b, L, -1, L - at.at(-2)]];
}
/** Beside these rows lies open grass, and a rider could go round their end. There the blocks go on beside the open road:
 * [x and z of the row's end, metres, about this way in x and z] */
const TAILS = [[-1959.4, -13548.4, 20, -.5, -.85], [305.4, -10574.7, 35, -.85, .5], [1652.9, -13538.6, 20, -.85, .5],
  [1302.7, -11180.7, 15, -.9, .4], [1312.8, -11185.3, 58, .9, -.45] /* on to the row of the next slip road */, [1699.8, -11285.9, 35, 0, 1]];
/** a line that keeps 1.5 m beside the asphalt of the open roads, from the point a on, about the way hx, hz */
function tail(town, a, metres, hx, hz, y) {
  const off = (x, z) => { let e = 9; for (const q of town.near(x, z)) if (!q.S.shut && Math.abs(q.y - y) < 3) e = Math.min(e, q.e); return e; }, pts = [a];
  let [x, z] = a;
  for (let i = 0; i < metres; i++) {
    const e = off(x, z), gx = off(x + .4, z) - off(x - .4, z), gz = off(x, z + .4) - off(x, z - .4), g = Math.hypot(gx, gz); if (e > 8 || g < .1) break;
    const nx = gx / g, nz = gz / g, way = -nz * hx + nx * hz >= 0 ? 1 : -1, back = Math.max(-.6, Math.min(.6, 1.5 - e));
    hx = -nz * way; hz = nx * way; x += hx + nx * back; z += hz + nz * back; pts.push([x, z]);
  }
  return pts;
}
/** the rows of a street: for each closed end a line of points [x, z] */
export function rows(town, S) {
  const out = [], P = S.path, p = {};
  for (const [N, s0, g, L] of gates(town, S)) {
    const at = m => P.at(s0 + g * m, p);
    if (!S.shut) { if (N.join || N.ends.length !== 1) continue; at(1.2); const h = p.w / 2 + .3; out.push({ pts: [-h, h].map(l => [p.x + p.rx * l, p.z + p.rz * l]) }); continue; } // the map stops here
    if (!N.ends.length) continue; // the row follows the edge of the road that stays open
    if (N.ends.length === 1 && N.ends[0].S.edges[0][15] === -S.edges[0][15]) continue; // the closed rest of the same road: the open part has its own row at its end
    const h = at(12).w / 2 + .3, { rx, rz } = p, dx = (p.x - N.x) / 12, dz = (p.z - N.z) / 12, q = {}; let lat = 0, wide = h; for (const { S: B, s } of N.ends) for (const m of [s - 20, s + 20]) { if (m < 0 || m > B.path.length) continue; B.path.at(m, q); if (s < 1 || s > B.path.length - 1) wide = Math.max(wide, q.w / 2 + .3); const x = q.x - N.x, z = q.z - N.z, l = x * rx + z * rz; if (x * dx + z * dz > 2 && Math.abs(l) > Math.abs(lat)) lat = l; } // which side has the open road? On the other side the row goes on over the verge
    const pts = [], lo = lat > 0 ? -wide - 2.5 : -h, hi = lat > 0 ? h : wide + 2.5, n = Math.ceil((hi - lo) * 2), clear = (x, z) => { for (const q of town.near(x, z)) if (!q.S.shut && q.e < 1.3 && Math.abs(q.y - p.y) < 3) return false; return true; };
    for (let i = 0; i <= n; i++) { const l = lo + (hi - lo) * i / n; let m = Math.min(80, L - 2); at(m); if (!clear(p.x + p.rx * l, p.z + p.rz * l)) continue; for (; m > (ROOM[S.edges[0][15]] ?? 1.5); m -= .5) { at(m - .5); if (!clear(p.x + p.rx * l, p.z + p.rz * l)) break; } at(m); pts.push([p.x + p.rx * l, p.z + p.rz * l]); } // from far away towards the crossing, so it never comes out on the other side of the slip road
    if (pts.length > 1) out.push({ pts, N, g, dx, dz }); // none in the short gap between two open carriageways
    if (pts.length > 1) for (const a of [pts[0], pts.at(-1)]) for (const [x, z, m, hx, hz] of TAILS) if (Math.hypot(a[0] - x, a[1] - z) < 1.5) out.push({ pts:tail(town, a, m, hx, hz, p.y) });
  }
  return out;
}
/** the closed ends that need a sign: [x, z, street]. They come from the index, before any street is loaded */
export function doors(town) {
  const open = new Set(town.edges.flatMap(e => town.by[e[0]].shut ? [] : [e[1], e[2]]));
  return town.streets.filter(S => S.shut).flatMap(S => S.edges.flatMap(e => [[e[1], 1], [e[2], -1]]).filter(([n]) => open.has(n)).map(([n, g]) => [town.nodes[n].x, town.nodes[n].z, S, n, g]));
}
/** where the sign of such an end stands: behind the middle of the barriers, turned to the open road. [x, z, angle] or null */
export function signAt(town, S, n, g) {
  const r = S.path && rows(town, S).find(r => r.N.id === n && r.g === g); if (!r?.pts.length) return null; const [x, z] = r.pts[r.pts.length >> 1], l = Math.hypot(r.dx, r.dz) || 1, dx = r.dx / l, dz = r.dz / l;
  return [x + dx * .9, z + dz * .9, Math.atan2(dx, -dz)];
}
/** the barriers of one cell. They belong to the ground, so wheels and falls meet them like every wall */
export function barriers(hard, town, cell) {
  const seen = new Set(), prefix = cell.pack ? cell.pack + ':' : '';
  for (const [e] of cell.edges) {
    if (cell.pack ? !town.part : !town.index.stops?.includes(e)) continue;
    const S = town.streetOf(cell, e); if (!S?.path || seen.has(S)) continue; seen.add(S);
    // Pindi stops at the last surveyed point. Do not depend on which
    // streets at the other end of the road have loaded in this worker.
    const end = () => {
      const p = S.path.at(S.path.length), h = p.w / 2 + .3;
      return [{ pts: [-h, h].map(l => [S.b.x + p.rx * l, S.b.z + p.rz * l]) }];
    };
    for (const { pts } of cell.pack ? rows(town, S) : end()) {
      let len = 0; const far = [0]; for (let i = 1; i < pts.length; i++) far.push(len += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1])); const n = Math.max(1, Math.round(len / LONG));
      const on = m => { let i = 1; while (i < far.length - 1 && far[i] < m) i++; const t = (m - far[i - 1]) / (far[i] - far[i - 1] || 1); return [0, 1].map(k => pts[i - 1][k] + (pts[i][k] - pts[i - 1][k]) * t); };
      for (let i = 0; i < n; i++) { const a = on(len * i / n), b = on(len * (i + 1) / n), x = (a[0] + b[0]) / 2, z = (a[1] + b[1]) / 2; if (town.cells.get(prefix + cellOf(x, z)) !== cell) continue; block(hard, town, S, a, b, i % 2 ? PALE : RED, i % 3 === 1); }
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
