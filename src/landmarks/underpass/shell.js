// The covered part of the Committee Chowk underpass: one concrete box for each carriageway below Iqbal Road.
// Shapes and colours are read from a ride video of 6 November 2026 and Street View of August 2026 (docs/UNDERPASS.md).
// It is written into the ground mesh of its chunk, so it costs no draw of its own. Runs in the ground worker.
//
// Surface codes, drawn in look/ground.js: 40 tiled ramp wall, 41 bare concrete in the box, 42 large plates in the box,
// 43 mosaic of the old portal beam, 44 pale panels. In 41 and 42 u = metres from the south end, v = metres above the road
// (on the roof: metres from the nearer wall), which places the glow of the lamps.
export const SPOT = { z0: -1444.5, z1: -1469, lamp: 6, slab: 0.95, wall: 0.3, thick: 0.45 };
// Height of the road in the cut, from route.json: [z, y] in steps of 20 m. The Metro piers in the middle strip stand on it.
const FLOOR = [[-1260, 1.0], [-1280, 0.65], [-1300, 0.0], [-1320, -0.7], [-1340, -1.65], [-1360, -2.55], [-1380, -3.4], [-1400, -4.0], [-1420, -4.3], [-1440, -4.35], [-1460, -4.2], [-1480, -4.0], [-1500, -3.7], [-1520, -3.1], [-1540, -2.2], [-1560, -1.15], [-1580, -0.05], [-1600, 1.05], [-1620, 2.1], [-1640, 2.95], [-1660, 3.45]];
/** the lower of the land and the floor of the cut */
export function footAt(x, z, land) {
  if (z > FLOOR[0][0] || z < FLOOR[FLOOR.length - 1][0] || Math.abs(x - 8.5) > 9) return land;
  const k = Math.min(FLOOR.length - 2, Math.floor((FLOOR[0][0] - z) / 20)), t = (FLOOR[k][0] - z) / 20; return Math.min(land, FLOOR[k][1] + (FLOOR[k + 1][1] - FLOOR[k][1]) * t);
}
const TILE = 40, BOX = 41, PLATE = 42, MOSAIC = 43, PANEL = 44, LIGHT = 128;
const PALE = [1, 0.99, 0.96], CONC = [0.86, 0.82, 0.77], RAIL = [0.40, 0.41, 0.42], DARK = [0.16, 0.16, 0.17], WHITE = [1, 1, 1], DUST = [0.62, 0.55, 0.47];

/** metres along one carriageway where the box begins and ends */
export function covered(P) {
  if (P.box !== undefined) return P.box; const at = z => { let b = 1e9, k = 0; const o = {}, look = (from, to, step) => { for (let s = from; s <= to; s += step) { P.at(s, o); const d = Math.abs(o.z - z); if (d < b && Math.abs(o.x) < 60) { b = d; k = s; } } }; look(0, P.length, 20); if (b > 40) return null; look(Math.max(0, k - 20), Math.min(P.length, k + 20), 0.5); return b < 1 ? k : null; };
  const a = at(SPOT.z0), b = at(SPOT.z1); return (P.box = a == null || b == null ? null : [Math.min(a, b), Math.max(a, b)]);
}

export function shell({ hard, road, P, T, gap, street = () => null, middle = null }) {
  const [c0, c1] = covered(P), len = c1 - c0, frames = new Map(), F = s => { let p = frames.get(s); if (!p) frames.set(s, p = { ...P.at(s) }); return p; };
  const land = s => { const p = F(s); return T.height(p.x, p.z); }, y0 = land(c0), y1 = land(c1), top = s => y0 + (y1 - y0) * (s - c0) / len, soffit = s => top(s) - SPOT.slab;
  const south = P.tag === 'north' ? c0 : c1, u = s => Math.abs(s - south); // metres from the south end
  // daylight comes in at both ends and fades in a few metres
  const day = s => Math.min(1, 0.10 + 0.62 * (Math.exp(-Math.max(0, s - c0) / 4.6) + Math.exp(-Math.max(0, c1 - s) / 4.6)));
  const V = (s, l, y, n, uu, vv, c, sk, lay = 0, f = 0) => { const p = F(s); return hard.v(p.x + p.rx * l, y, p.z + p.rz * l, p.rx * n[0] + p.dx * n[2], n[1], p.rz * n[0] + p.dz * n[2], uu, vv, c, sk, lay, lay, 0, f); };
  /** a box between s0 s1, l0 l1 and y0 y1; tops and feet may slope along the road */
  function block(s0, s1, l0, l1, ya, yb, c, sk, lay = 0, { faces = 'lrbtse', f = 0 } = {}) {
    const lo = typeof ya === 'function' ? ya : () => ya, hi = typeof yb === 'function' ? yb : () => yb, has = k => faces.includes(k), K = (s, l, y, n, a, b) => V(s, l, y, n, a, b, c, sk, lay, f);
    for (const [k, l, n] of [['l', l0, -1], ['r', l1, 1]]) if (has(k)) hard.q(K(s0, l, lo(s0), [n, 0, 0], u(s0), 0), K(s1, l, lo(s1), [n, 0, 0], u(s1), 0), K(s1, l, hi(s1), [n, 0, 0], u(s1), hi(s1) - lo(s1)), K(s0, l, hi(s0), [n, 0, 0], u(s0), hi(s0) - lo(s0)));
    for (const [k, y, n] of [['b', lo, -1], ['t', hi, 1]]) if (has(k)) hard.q(K(s0, l0, y(s0), [0, n, 0], u(s0), l0), K(s1, l0, y(s1), [0, n, 0], u(s1), l0), K(s1, l1, y(s1), [0, n, 0], u(s1), l1), K(s0, l1, y(s0), [0, n, 0], u(s0), l1));
    for (const [k, s, n] of [['s', s0, -1], ['e', s1, 1]]) if (has(k)) hard.q(K(s, l0, lo(s), [0, 0, n], l0, 0), K(s, l1, lo(s), [0, 0, n], l1, 0), K(s, l1, hi(s), [0, 0, n], l1, hi(s) - lo(s)), K(s, l0, hi(s), [0, 0, n], l0, hi(s) - lo(s)));
  }

  const steps = []; for (let s = c0; s < c1 - 0.01; s += len / 12) steps.push([s, Math.min(c1, s + len / 12)]);
  const hw = s => F(s).w / 2, L = s => -hw(s) - 0.3 /* room for the ledge, so that it stays out of the lane */, R = s => hw(s) + SPOT.wall, half = s => hw(s) + gap(s) / 2 + 0.03;
  for (const [a, b] of steps) {
    const h = s => soffit(s) - F(s).y, q = (e, lay, c) => hard.q(...[[a, 0], [b, 0], [b, 1], [a, 1]].map(([s, k]) => e(s, k, lay, c)));
    // outer wall: large plates up to the roof, with a chamfer below the slab
    q((s, k) => V(s, L(s), F(s).y - 0.1 + (h(s) - 0.15) * k, [1, 0, 0], u(s), -0.1 + (h(s) - 0.15) * k, WHITE, day(s), PLATE));
    q((s, k) => V(s, L(s) + 0.25 * k, soffit(s) - 0.25 + 0.25 * k, [0.707, -0.707, 0], u(s), h(s) - 0.25, CONC, day(s) * 0.8, BOX));
    // roof in three strips, so that the soot and the glow have points to change at
    for (const [l0, l1] of [[s => L(s) + 0.25, () => -1.7], [() => -1.7, () => 1.7], [() => 1.7, s => R(s) - 0.25]]) q((s, k) => { const l = k ? l1(s) : l0(s); return V(s, l, soffit(s), [0, -1, 0], u(s), Math.min(l - L(s), R(s) - l), CONC, day(s) * 0.8, BOX); });
    q((s, k) => V(s, R(s) - 0.25 * (1 - k), soffit(s) - 0.25 * k, [-0.707, -0.707, 0], u(s), h(s) - 0.25, CONC, day(s) * 0.8, BOX));
    // inner wall: bare concrete, both faces
    q((s, k) => V(s, R(s), F(s).y - 0.1 + (h(s) - 0.15) * k, [-1, 0, 0], u(s), -0.1 + (h(s) - 0.15) * k, CONC, day(s), BOX));
    q((s, k) => V(s, R(s) + SPOT.thick, F(s).y - 0.1 + (h(s) + 0.1) * k, [1, 0, 0], u(s), -0.1 + (h(s) + 0.1) * k, CONC, day(s) * 0.7, BOX));
    // roof above the planted strip, and the narrow ledge at the foot of the plates
    q((s, k) => V(s, k ? half(s) : R(s) + SPOT.thick, soffit(s), [0, -1, 0], u(s), 2, CONC, day(s) * 0.5, BOX));
    q((s, k) => V(s, L(s) + 0.3 * k, F(s).y + 0.15, [0, 1, 0], u(s), 0.3 * k, DUST, day(s), 0)); q((s, k) => V(s, L(s) + 0.3, F(s).y - 0.04 + 0.19 * k, [1, 0, 0], u(s), 0.1 * k, CONC, day(s) * 0.8, 0));
    // the street on top, out to the walkways on the open side
    // or up to the asphalt of the street beside the cut
    const t = (s, l, y = top(s) + 0.035) => { const p = F(s); return road.r(p.x + p.rx * l, y, p.z + p.rz * l, 0, 1, 0, l, s, 30, 1, 0, 0, 0.85, 4); }, side = s => { const w = street(s); return w ? t(s, w.l, w.y) : t(s, L(s) - 2.4); };
    const mid = s => t(s, half(s), middle ? middle(s) + 0.035 : undefined); road.q(side(a), mid(a), mid(b), side(b)); // both halves meet at one height
  }
  for (const s of [c0, c1]) { const n = s === c0 ? -1 : 1, e = s - n * 0.01; block(Math.min(s, e), Math.max(s, e), L(s), L(s) + 0.3, () => F(s).y - 0.1, () => F(s).y + 0.15, DUST, 0.8, 0, { faces: n < 0 ? 's' : 'e' }); }

  // round ends of the inner wall, a little in front of the beam
  for (const s of [c0, c1]) { const n = s === c0 ? -1 : 1, r = 0.34, p = F(s), l = R(s) + SPOT.thick / 2, N = 12, y = F(s).y, hh = soffit(s) - y, w = (i, k) => { const a = i / N * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a), l1 = l + r * ca, d = n * 0.12 + r * sa; return hard.v(p.x + p.rx * l1 + p.dx * d, y - 0.1 + (hh + 0.1) * k, p.z + p.rz * l1 + p.dz * d, p.rx * ca + p.dx * sa, 0, p.rz * ca + p.dz * sa, i * 0.18, (hh + 0.1) * k, CONC, 0.62 + 0.3 * Math.max(0, sa * n), 0, 0, 0, 0); }; for (let i = 0; i < N; i++) hard.q(w(i, 0), w(i + 1, 0), w(i + 1, 1), w(i, 1)); }

  // small floodlights in a row on both walls, opposite each other
  for (let k = SPOT.lamp / 2; k < len; k += SPOT.lamp) { const s = P.tag === 'north' ? c0 + k : c1 - k, y = soffit(s) - 0.62; for (const [l, n] of [[L(s), 1], [R(s), -1]]) {
    const a = l + n * 0.08, b = l + n * 0.27; block(s - 0.17, s + 0.17, Math.min(a, b), Math.max(a, b), y, y + 0.24, DARK, 0.5); block(s - 0.04, s + 0.04, Math.min(l, a), Math.max(l, a), y + 0.06, y + 0.18, DARK, 0.5, 0, { faces: 'tbse' });
    const e = l + n * 0.28; hard.q(...[[-0.14, 0.03], [0.14, 0.03], [0.14, 0.21], [-0.14, 0.21]].map(([d, h]) => V(s + d, e, y + h, [n, 0, 0], d, h, WHITE, 1, 0, LIGHT))); } }

  // ---------- the two faces ----------
  for (const s of [c0, c1]) {
    const n = s === c0 ? -1 : 1, isSouth = s === south, at = d => s + n * d, lo = soffit(s), hi = top(s) + 0.45, l0 = L(s) - 0.35, l1 = half(s), span = (d0, d1) => [Math.min(at(d0), at(d1)), Math.max(at(d0), at(d1))], out = n < 0 ? 's' : 'e', back = n < 0 ? 'e' : 's';
    // the old beam: grey mosaic of stars and flowers, a concrete lip above and below, thickness you can see from below
    const [a0, a1] = span(-0.22, 0.10); block(a0, a1, l0, l1, lo, hi, PALE, 0.95, MOSAIC, { faces: out }); block(a0, a1, l0, l1, lo - 0.001, hi, CONC, 0.7, 0, { faces: 'b' + back });
    const [b0, b1] = span(-0.26, 0.16); block(b0, b1, l0, l1, hi, hi + 0.10, CONC, 0.95); const [d0, d1] = span(0.04, 0.15); block(d0, d1, l0, l1, lo - 0.02, lo + 0.09, CONC, 0.8, 0, { faces: 'bt' + out });
    if (isSouth && P.tag === 'north') { // northbound the old beam hides behind two pale concrete panels
      const [e0, e1] = span(0.12, 0.40), from = L(s) - 0.1, to = R(s) + SPOT.thick + 0.15, mid = (from + to) / 2 - 0.4; for (const [m0, m1] of [[from, mid - 0.02], [mid + 0.02, to]]) block(e0, e1, m0, m1, lo + 0.52, lo + 2.75, PALE, 1, PANEL);
      const [f0, f1] = span(0.12, 0.20); block(f0, f1, mid - 0.1, mid + 0.1, lo + 0.56, lo + 2.7, DARK, 0.6); // closes the joint from behind
    } else { // steel rail with round corners, three bars
      const p = F(s), step = 2.35, m = Math.floor((l1 - l0 - 0.4) / step), y = hi + 0.10, [r0, r1] = span(-0.10, -0.05), bar = (m0, m1, h0, h1) => block(r0, r1, m0, m1, y + h0, y + h1, RAIL, 1); void p;
      for (let i = 0; i < m; i++) { const m0 = l0 + 0.3 + i * step, m1 = m0 + step - 0.16; for (const x of [m0, m1 - 0.05]) bar(x, x + 0.05, 0, 0.78); bar(m0 + 0.05, m1 - 0.05, 0.80, 0.85); bar(m0 + 0.05, m1 - 0.05, 0.50, 0.54); bar(m0 + 0.05, m1 - 0.05, 0.22, 0.26); }
    }
  }
}

const HANG = [[2822, 2.2], [2838, 1.4], [2846, 3.0], [2858, 4.2], [2866, 2.4], [2903, 2.0], [2917, 1.2], [2936, 2.6], [2951, 1.6], [2975, 2.8], [2990, 1.4]]; // north metres and length, read from the ride video to about 5 m
/** bushes that grow on the walkway and hang over the coping of a ramp wall. Called for each two metres of wall */
export function hanging(hard, a, b, A, sa, topOf, line) {
  for (const [i, [at, long]] of HANG.entries()) {
    const s = line === 'north' ? at : 21540 - at - 7 + (i % 3) * 9; if (s < a.s || s >= b.s) continue; const top = topOf(a), rnd = k => { const x = Math.sin((i * 37.7 + k * 12.9898 + (line === 'north' ? 0 : 91)) * 7.13) * 43758.5453; return x - Math.floor(x); }, N = Math.round(long * 26);
    for (let k = 0; k < N; k++) {
      const q = rnd(k), along = (rnd(k + 300) - 0.5) * long, edge = 1 - (2 * along / long) ** 2, drop = Math.min(q * q * 1.15 * edge, Math.max(0, top - 4.8)) /* never lower than 4.5 m above the lane */, out = drop > 0.05 ? -0.08 - 0.12 * rnd(k + 600) : 0.25 * rnd(k + 600), y = top + 0.02 + (drop > 0.05 ? -drop : 0.42 * edge * rnd(k + 900)), r = 0.13 + 0.14 * rnd(k + 1200), t = rnd(k + 1500) * 6.28, tilt = 0.35 + 0.5 * rnd(k + 1800);
      const C = [a.p.x + a.p.dx * along + A.ox * (a.hw + out), a.p.y + y, a.p.z + a.p.dz * along + A.oz * (a.hw + out)], g = 0.75 + 0.7 * rnd(k + 2100), col = [0.50 * g, 0.72 * g, 0.30 * g], n = [-A.ox * 0.75, 0.66, -A.oz * 0.75];
      const P = (u, v) => { const c = Math.cos(t), w = Math.sin(t), x = u * c - v * w, h = u * w + v * c; return hard.v(C[0] + a.p.dx * x * r - A.ox * h * r * tilt * 0.5, C[1] + h * r, C[2] + a.p.dz * x * r - A.oz * h * r * tilt * 0.5, n[0], n[1], n[2], C[0] + u, C[2] + v, col, Math.max(0.5, sa), 3, 3, 0, 0); };
      hard.q(P(-0.6, 0), P(0, -1), P(0.6, 0), P(0, 1));
    }
  }
}
