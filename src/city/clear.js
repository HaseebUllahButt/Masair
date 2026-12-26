// People keep a circle round a lying rider free: { x, z, r } on the city group, or null. Walkers stop before it, whoever
// is inside steps out along the pavement (never into a lane or a shop), and later everybody goes on from where they stand.
const GAP = 1, BODY = .35;

/** the parts of a walking loop [from, to] that lie inside the circle. sc, oc = its middle along the road and from the kerb */
export function blocked(l, lanes, arc, sc, oc, r) {
  const half = lanes.map(o => { const k = r * r - (o - oc) ** 2; return k > 0 ? Math.sqrt(k) : 0; }), out = [], base = l.len + arc, [a, b] = half;
  if (a) out.push([sc - a - l.s0, sc + a - l.s0]); if (b) out.push([base + l.s1 - sc - b, base + l.s1 - sc + b]);
  if (out.length === 2) { const e = out[0][1] > l.len - .2 || out[1][0] < base + .2, z = out[0][0] < .2 || out[1][1] > base + l.len - .2; if (e && z) return [[0, l.L]]; if (e) return [[out[0][0], out[1][1]]]; if (z) return [[out[1][0], out[0][1] + l.L]]; } // the circle covers a turning place
  return out.filter(q => q[1] > 0 && q[0] < l.L);
}

/** one step of all walkers of a loop. w.lag = how far each is behind the timetable, w.now = own speed */
export function walkOn(l, now, dt, parts) {
  const n = l.list.length, D = l.list.map(w => ((w.d + now * l.v - (w.lag ?? 0)) % l.L + l.L) % l.L), V = new Array(n).fill(l.v), hard = new Array(n).fill(false);
  for (const [a, b] of parts) for (let i = 0; i < n; i++) { let d = D[i]; if (d < a && d + l.L < b) d += l.L; if (d > a && d < b) { V[i] = d - a < b - d ? -Math.min(4.6, Math.max(1.2, (d - a) * 4 + 1)) : Math.min(4.6, Math.max(1.6, (b - d) * 4 + 1)); hard[i] = true; } else { const e = ((a - d) % l.L + l.L) % l.L; if (e < .5) V[i] = Math.min(V[i], Math.max(0, e - .05) * 3); } }
  if (n > 1) for (let k = 0; k < 4; k++) for (let j = n - 1; j >= 0; j--) { const i = (j + 1) % n, g = ((D[i] - D[j]) % l.L + l.L) % l.L; if (g > GAP + (V[j] - V[i]) * .12) continue; if (V[j] > V[i]) { if (hard[j] && V[j] > 0 && !hard[i]) { V[i] = V[j]; hard[i] = true; } else { V[j] = V[i]; if (hard[i]) hard[j] = true; } } } // nobody walks into the one in front
  let busy = parts.length > 0; l.list.forEach((w, i) => { const was = w.now ?? l.v, v = was + (V[i] - was) * (1 - Math.exp(-dt * (hard[i] ? 22 : 9))); w.now = v; w.lag = (w.lag ?? 0) + (l.v - v) * dt; if (Math.abs(v - l.v) > .01) busy = true; else if (!parts.length) w.now = l.v; }); return busy;
}

/** somebody who stands or sits: how far they have stepped along the road (dx, dz). at = { o, v } kept per person */
export function stepAside(at, x, z, c, dx, dz, dt) {
  let to = 0; if (c) { const ax = x - c.x, az = z - c.z, t = ax * dx + az * dz, q = ax * -dz + az * dx, r = c.r + BODY; if (t * t + q * q < r * r || at.side && t * at.side < 0 && Math.abs(q) < r) { /* also when the bike has rolled over their old place: nobody walks home through it */ at.side ??= t < 0 ? -1 : 1; to = at.side * (Math.sqrt(r * r - q * q) + at.rank * .55) - t; } }
  const was = at.o; if (c) at.o += (to - at.o) * (1 - Math.exp(-dt * 5)); else { at.side = undefined; const m = 1.15 * dt; at.o = Math.abs(at.o) < m ? 0 : at.o - Math.sign(at.o) * m; } at.v = dt > 0 ? (at.o - was) / dt : 0; return at.o;
}
export { BODY };
