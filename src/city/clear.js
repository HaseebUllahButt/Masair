// People keep a circle round a lying rider free: { x, z, r } on the city group, or null. Walkers stop before it, whoever
// is inside steps out along the pavement (never into a lane or a shop), and later everybody goes on from where they stand.
const GAP = 1, BODY = .35;

/** the parts of a walking loop [from, to, cores] that lie inside the circle. sc, oc = its middle along the road and from the kerb.
    cores = where the bike itself stands on a row: nobody goes past that */
export function blocked(l, lanes, arc, sc, oc, r) {
  const half = lanes.map(o => { const k = r * r - (o - oc) ** 2; return k > 0 ? Math.sqrt(k) : 0; }), out = [], base = l.len + arc, [a, b] = half, core = lanes.map(o => Math.abs(o - oc) < .75);
  if (a) out.push([sc - a - l.s0, sc + a - l.s0, core[0] ? [sc - l.s0] : []]); if (b) out.push([base + l.s1 - sc - b, base + l.s1 - sc + b, core[1] ? [base + l.s1 - sc] : []]);
  if (out.length === 2) { const [p, q] = out, e = p[1] > l.len - .2 || q[0] < base + .2, z = p[0] < .2 || q[1] > base + l.len - .2, on = p[2].map(x => x + l.L); if (e && z) return [[0, l.L, [...q[2].map(x => x - l.L), ...p[2], ...q[2], ...on]]]; if (e) return [[p[0], q[1], [...p[2], ...q[2]]]]; if (z) return [[q[0], p[1] + l.L, [...q[2], ...on]]]; } // the circle covers a turning place
  return out.filter(q => q[1] > 0 && q[0] < l.L);
}

/** the place on a walking loop: [along the road, from the kerb], also in the bend at both ends */
export function spotOn(l, lanes, d, e = 0) {
  const T = (lanes[1] - lanes[0]) / 2, arc = Math.PI * T; d = (d % l.L + l.L) % l.L; if (d < l.len) return [d, lanes[0] - e]; if (d < l.len + arc) { const f = (d - l.len) / T; return [l.len + Math.sin(f) * T, lanes[0] + T - Math.cos(f) * (T + e)]; }
  if (d < 2 * l.len + arc) return [2 * l.len + arc - d, lanes[1] + e]; const f = (d - 2 * l.len - arc) / T; return [-Math.sin(f) * T, lanes[1] - T + Math.cos(f) * (T + e)];
}

/** one step of all walkers of a loop. w.lag = how far each is behind the timetable, w.now = own speed.
    bike = { s, o, lanes }: its middle in the measure of the loop. Within NEAR of it nobody takes a step that brings him closer */
const NEAR = 1.15;
export function walkOn(l, now, dt, parts, bike = null) {
  const closer = (i, v) => { if (!bike || !v) return false; const far = d => { const [u, o] = spotOn(l, bike.lanes, d, l.list[i].e); return Math.hypot(u - bike.s, o - bike.o); }, r = far(D[i]); return r < NEAR + Math.abs(v) * dt && far(D[i] + Math.sign(v) * .05) < r; };
  const n = l.list.length, D = l.list.map(w => ((w.d + now * l.v - (w.lag ?? 0)) % l.L + l.L) % l.L), V = new Array(n).fill(l.v), hard = new Array(n).fill(false), pent = [], stop = [];
  for (const [a, b, cores = []] of parts) for (let i = 0; i < n; i++) { let d = D[i]; if (d < a && d + l.L < b) d += l.L; if (d > a && d < b) { let lo = null, hi = null; for (const c of cores) { if (c <= d && (lo === null || c > lo)) lo = c; if (c > d && (hi === null || c < hi)) hi = c; } const back = lo === null && hi === null ? d - a < b - d : lo === null; V[i] = lo !== null && hi !== null ? Math.min(2.4, Math.max(-2.4, ((lo + hi) / 2 - d) * 3)) /* at the end of the pavement: as far away as it goes, and he waits there */ : back ? -Math.min(4.6, Math.max(1.2, (d - a) * 4 + 1)) : Math.min(4.6, Math.max(1.6, (b - d) * 4 + 1)); hard[i] = true; pent[i] = lo !== null && hi !== null; } else { const e = ((a - d) % l.L + l.L) % l.L; if (e < .5) V[i] = Math.min(V[i], Math.max(0, e - .05) * 3); } }
  if (bike) for (let i = 0; i < n; i++) if (closer(i, V[i])) { V[i] = 0; hard[i] = stop[i] = true; }
  if (n > 1) for (let k = 0; k < 4; k++) for (let j = n - 1; j >= 0; j--) { const i = (j + 1) % n, g = ((D[i] - D[j]) % l.L + l.L) % l.L; if (g > GAP + (V[j] - V[i]) * .12) continue; if (V[j] > V[i]) { if (stop[j] || pent[j] && pent[i] && V[j] >= 0 && V[i] <= 0) { V[i] = V[j] = 0; stop[i] = stop[j] = true; } /* they meet at the end of the pavement: both wait there */ else if (hard[j] && V[j] > 0 && !hard[i]) { V[i] = V[j]; hard[i] = true; } else { V[j] = V[i]; if (hard[i]) hard[j] = true; } } } // nobody walks into the one in front
  let busy = parts.length > 0; l.list.forEach((w, i) => { const was = w.now ?? l.v, w_ = was + (V[i] - was) * (1 - Math.exp(-dt * (hard[i] ? 22 : 9))), v = closer(i, w_) ? 0 : w_; w.now = v; w.lag = (w.lag ?? 0) + (l.v - v) * dt; if (Math.abs(v - l.v) > .01) busy = true; else if (!parts.length) w.now = l.v; }); return busy;
}

/** somebody who stands or sits: how far they have stepped along the road (dx, dz). at = { o, v } kept per person */
export function stepAside(at, x, z, c, dx, dz, dt) {
  let to = 0; if (c) { const ax = x - c.x, az = z - c.z, t = ax * dx + az * dz, q = ax * -dz + az * dx, r = c.r + BODY; if (t * t + q * q < r * r || at.side && t * at.side < 0 && Math.abs(q) < r) { /* also when the bike has rolled over their old place: nobody walks home through it */ at.side ??= t < 0 ? -1 : 1; to = at.side * (Math.sqrt(r * r - q * q) + at.rank * .55) - t; } }
  const was = at.o; if (c) at.o += (to - at.o) * (1 - Math.exp(-dt * 5)); else { at.side = undefined; const m = 1.15 * dt; at.o = Math.abs(at.o) < m ? 0 : at.o - Math.sign(at.o) * m; } at.v = dt > 0 ? (at.o - was) / dt : 0; return at.o;
}
export { BODY };
