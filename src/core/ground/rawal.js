// Rawal Chowk (north 12190 to 12800): the lanes to Park Road leave the main road on the right, go down between two walls and
// pass under the crossing. The lanes to Pindi come back on a ramp with a tall dark wall. Owner: SIDES.
// Read from street pictures of April and September 2026 (n_12300, n_12600). The heights and the ends of the trench are guesses.
const smooth = (a, b, x) => { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
export const HALF = 3.5, DEEP = 5.95; // metres: half the width of the two lanes, and how far they lie below the crossing
/** the middle of the lanes: x, z. The points follow OpenStreetMap ways 1529347148, 1127591553 to 1127591556 and 1392199140 */
export const LANE = [[3995.72, -9606.62], [4010.04, -9618.22], [4024.35, -9629.81], [4039.24, -9648.18], [4054.12, -9666.54], [4063.65, -9677.75], [4073.17, -9688.95], [4084.16, -9704.67], [4094.54, -9723.25], [4104.92, -9741.82], [4115.3, -9760.4], [4125.68, -9778.98], [4136.11, -9797.34], [4149.07, -9814.81], [4154.99, -9821.37], [4167.99, -9830.08], [4180.98, -9838.8], [4185.77, -9841.13], [4190.84, -9842.77], [4196, -9843.91], [4208.18, -9845.05], [4220.37, -9846.19], [4232.96, -9847.08], [4245.55, -9847.97], [4266.83, -9849.29], [4284.67, -9850.54], [4302.52, -9851.79], [4324.68, -9853.67], [4346.83, -9855.56], [4368.99, -9857.44]];
const S = [0]; for (let i = 1; i < LANE.length; i++) S.push(S[i - 1] + Math.hypot(LANE[i][0] - LANE[i - 1][0], LANE[i][1] - LANE[i - 1][1]));
export const LENGTH = S.at(-1), DOWN = [118, 268], UP = [S[23], S[23] + 122]; // metres along the lanes: where they go down and come up
export const ROOFS = [[S[14], S[16]], [S[21], S[23]]]; // the crossing passes over the lanes twice
/** metres below the land at s */
export const below = s => DEEP * smooth(...DOWN, s) * (1 - even(...UP, s));
/** from 0 to 1 in one even slope with 16 m of rounding at each end: side roads may rise 6.1 percent at most (tools/map/check.mjs) */
function even(a, b, x) { const R = 16, l = b - a, t = Math.max(0, Math.min(l, x - a)), k = 1 / (l - R); return t < R ? k * t * t / 2 / R : t > l - R ? 1 - k * (l - t) * (l - t) / 2 / R : k * (t - R / 2); }
export function at(s) {
  let i = 1; while (i < S.length - 1 && S[i] < s) i++; const t = (s - S[i - 1]) / (S[i] - S[i - 1]), a = LANE[i - 1], b = LANE[i];
  const dir = (k, l) => { const p = LANE[Math.max(0, k)], q = LANE[Math.min(LANE.length - 1, l)], n = Math.hypot(q[0] - p[0], q[1] - p[1]); return [(q[0] - p[0]) / n, (q[1] - p[1]) / n]; };
  const u = dir(i - 2, i), v = dir(i - 1, i + 1); let dx = u[0] + (v[0] - u[0]) * t, dz = u[1] + (v[1] - u[1]) * t; const l = Math.hypot(dx, dz); dx /= l; dz /= l;
  return { s, x: a[0] + (b[0] - a[0]) * t, z: a[1] + (b[1] - a[1]) * t, dx, dz, rx: -dz, rz: dx };
}
export const isLane = r => /^lake-(1529347148|112759155[3-6]|1392199140)-/.test(r.id);
const FROM = DOWN[0] + 9, TO = UP[1] - 9, WALL = .34; // the walls stand where the lanes lie at least a kerb below the land
const STEP = 4, open = s => !ROOFS.some(([a, b]) => s > a + .01 && s < b - .01);
const marks = [FROM, TO, ...ROOFS.flat()]; for (let s = Math.ceil(FROM / STEP) * STEP; s < TO; s += STEP) if (!marks.some(m => Math.abs(m - s) < 1)) marks.push(s); marks.sort((a, b) => a - b);
const parts = marks.slice(1).map((s, i) => { const a = at(marks[i]), b = at(s); return { a, b, open: open((marks[i] + s) / 2) }; });
const side = (o, d) => [o.x + o.rx * d, o.z + o.rz * d];
export const touches = (x0, z0, S) => LANE.some(([x, z]) => x > x0 - 20 && x < x0 + S + 20 && z > z0 - 20 && z < z0 + S + 20);

/** Takes the open lanes out of a triangle of the land. P: three corners [x, z]. Gives null when nothing is taken, else the rest as polygons */
export function cut(P) {
  const x0 = Math.min(P[0][0], P[1][0], P[2][0]), x1 = Math.max(P[0][0], P[1][0], P[2][0]), z0 = Math.min(P[0][1], P[1][1], P[2][1]), z1 = Math.max(P[0][1], P[1][1], P[2][1]);
  let list = [P], hit = false;
  for (const { a, b, open } of parts) {
    if (!open || Math.max(a.x, b.x) + 6 < x0 || Math.min(a.x, b.x) - 6 > x1 || Math.max(a.z, b.z) + 6 < z0 || Math.min(a.z, b.z) - 6 > z1) continue;
    const w = HALF + WALL - .06, Q = [side(a, -w), side(b, -w), side(b, w), side(a, w)], next = [];
    for (const poly of list) { let rest = poly; const out = [];
      for (let i = 0; i < 4 && rest.length > 2; i++) { const p = Q[i], q = Q[(i + 1) % 4], f = c => (q[0] - p[0]) * (c[1] - p[1]) - (q[1] - p[1]) * (c[0] - p[0]); const far = clip(rest, c => -f(c)); if (far.length > 2) out.push(far); rest = clip(rest, f); }
      if (rest.length > 2 && area(rest) > .002) { hit = true; next.push(...out); } else next.push(poly); }
    list = next;
  }
  return hit ? list : null;
}
const area = p => { let a = 0; for (let i = 0; i < p.length; i++) { const u = p[i], v = p[(i + 1) % p.length]; a += u[0] * v[1] - v[0] * u[1]; } return Math.abs(a) / 2; };
function clip(p, f) { const o = []; for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length], u = f(a), v = f(b); if (u >= 0) o.push(a); if (u > 0 && v < 0 || u < 0 && v > 0) { const t = u / (u - v); o.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); } } return o; }

const LIGHT = [.80, .71, .58], DARK = [.125, .135, .145], SEAM = [.20, .21, .22], CAP = [.62, .60, .56], ROOF = [.36, .36, .36];
/** the walls, the roofs under the crossing and their faces, as far as they lie in one tile */
export function walls({ hard, T, inside, sky, lamps }) {
  const ground = o => T.height(o.x, o.z), y = o => ground(o) - below(o.s);
  for (const { a, b, open } of parts) {
    if (!inside((a.x + b.x) / 2, (a.z + b.z) / 2)) continue;
    for (const sg of [-1, 1]) {
      const c = sg < 0 ? LIGHT : DARK, high = o => ground(o) + (sg < 0 ? .16 + .8 * smooth(FROM, FROM + 14, o.s) : .16 + 2.1 * smooth(FROM, FROM + 40, o.s)) * (1 - .9 * smooth(TO - 20, TO, o.s)), top = o => open ? high(o) : y(o) + 5;
      const v = (o, d, h, nx, ny, nz, c, k = 1) => { const [x, z] = side(o, (HALF + d) * sg); return hard.v(x, h, z, nx, ny, nz, o.s, h - ground(o) + 8 + (ny ? d : 0), c, Math.min(1, sky(x, ground(o) + .4, z) * k), 0, 0, 0, 0); };
      const face = (d, lo, hi, n, c, k) => hard.q(v(a, d, lo(a), a.rx * sg * n, 0, a.rz * sg * n, c, k), v(b, d, lo(b), b.rx * sg * n, 0, b.rz * sg * n, c, k), v(b, d, hi(b), b.rx * sg * n, 0, b.rz * sg * n, c, k), v(a, d, hi(a), a.rx * sg * n, 0, a.rz * sg * n, c, k));
      const mid = o => Math.min(top(o), ground(o) - .1); face(0, o => y(o) - .12, mid, -1, c, open ? .8 : .42);
      if (!open) continue; if (sg < 0) face(0, mid, top, -1, c, .95); else { const line = o => Math.min(top(o), mid(o) + .07); face(0, mid, line, -1, SEAM, .95); face(0, line, top, -1, c, .95); } face(WALL, o => ground(o) - .4, top, 1, c, 1);
      hard.q(v(a, 0, top(a), 0, 1, 0, CAP), v(b, 0, top(b), 0, 1, 0, CAP), v(b, WALL, top(b), 0, 1, 0, CAP), v(a, WALL, top(a), 0, 1, 0, CAP));
      for (const [o, g] of [[a, -1], [b, 1]]) if (o.s === FROM || o.s === TO) hard.q(v(o, 0, y(o) - .1, o.dx * g, 0, o.dz * g, c), v(o, WALL, y(o) - .1, o.dx * g, 0, o.dz * g, c), v(o, WALL, top(o), o.dx * g, 0, o.dz * g, c), v(o, 0, top(o), o.dx * g, 0, o.dz * g, c));
    }
    const p = (o, d, h, ny, k, c = ROOF) => { const [x, z] = side(o, d); return hard.v(x, h, z, 0, ny, 0, o.s, d, c, k, 0, 0, 0, 0); }, w = HALF + WALL;
    hard.q(p(a, -w, y(a) - .07, 1, .5), p(a, w, y(a) - .07, 1, .5), p(b, w, y(b) - .07, 1, .5), p(b, -w, y(b) - .07, 1, .5)); // a floor below the asphalt: no crack where two pieces of the map meet
    if (!open) hard.q(p(a, -w, y(a) + 5, -1, .3), p(a, w, y(a) + 5, -1, .3), p(b, w, y(b) + 5, -1, .3), p(b, -w, y(b) + 5, -1, .3));
  }
  // the faces over the two roofs, with a low wall above the grass
  for (const [s0, s1] of ROOFS) for (const [s, g] of [[s0, -1], [s1, 1]]) {
    const o = at(s); if (!inside(o.x, o.z)) continue; const w = HALF + WALL, lo = y(o) + 5, hi = ground(o) + .95;
    const q = (d, h, l, n, c) => { const [x, z] = side(o, d); return hard.v(x - o.dx * g * l, h, z - o.dz * g * l, n ? 0 : o.dx * g, n, n ? 0 : o.dz * g, d, h, c, .9, 0, 0, 0, 0); };
    hard.q(q(-w, lo, 0, 0, LIGHT), q(w, lo, 0, 0, LIGHT), q(w, hi, 0, 0, LIGHT), q(-w, hi, 0, 0, LIGHT)); hard.q(q(-w, hi, 0, 1, CAP), q(w, hi, 0, 1, CAP), q(w, hi, .3, 1, CAP), q(-w, hi, .3, 1, CAP));
    const back = (d, h) => { const [x, z] = side(o, d); return hard.v(x - o.dx * g * .3, h, z - o.dz * g * .3, -o.dx * g, 0, -o.dz * g, d, h, LIGHT, .9, 0, 0, 0, 0); }; hard.q(back(-w, ground(o) - .3), back(w, ground(o) - .3), back(w, hi), back(-w, hi));
  }
  for (let s = FROM + 34; s < ROOFS[0][0] - 8; s += 34) { const o = at(s), [x, z] = side(o, HALF + WALL + .5); if (inside(x, z)) lamps.push(x, ground(o), z, Math.atan2(o.rx, o.rz), 0); }
}

/** lamps on the grass at the foot of the ramp, on the side of the lanes to the lake */
export function foot({ T, inside, lamps, south }) { for (let s = 8762; s < 8930; s += 40) { const p = south.at(s), d = p.w / 2 + 3.4, x = p.x + p.rx * d, z = p.z + p.rz * d; if (inside(x, z)) lamps.push(x, T.height(x, z), z, Math.atan2(p.rx, p.rz), 0); } }

// ---- the ramp of the lanes to Pindi, in metres of the south line
const RAMP = [8744, 9356], FULL = [[8744, 8938], [9208, 9356]]; // FULL: earth behind a wall down to the land. Between them the ramp is a bridge
export const dark = (rib, s) => rib.route === 2 && s >= RAMP[0] && s <= RAMP[1] ? DARK : null;
export const full = (rib, s) => rib.route === 2 && FULL.some(([a, b]) => s >= a && s < b);
/** the closed end of the earth where the bridge begins */
export function rampEnd({ hard, T, sky }, a, b) {
  for (const [s, g] of [[FULL[0][1], 1], [FULL[1][0], -1]]) { if (a.rib.route !== 2 || !(a.s <= s && b.s > s)) continue;
    const o = a.s === s ? a : b, w = o.hw + .42, p = o.p, f = (d, h) => { const x = p.x + p.rx * d, z = p.z + p.rz * d; return hard.v(x, h ?? T.height(x, z) - .4, z, p.dx * g, 0, p.dz * g, d, h ?? 0, DARK, .55, 0, 0, 0, 0); };
    hard.q(f(-w), f(w), f(w, p.y - .05), f(-w, p.y - .05)); }
}
