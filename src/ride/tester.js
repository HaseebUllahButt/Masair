// The rider of the tests: looks well ahead, weaves through the gaps like a good player and holds the speed it
// is asked for. Used by ?bench=1 in main.js and by tools/traffic_test.mjs and traffic_live.mjs; not part of the game.
import { H, clamp, latSpeedLimit } from './handling.js';
import { TURN } from './ride.js';

const NX = 25, NK = 45; // places across the road, steps ahead
export class Tester {
  /** clear: traffic leaves the lane beside the median free, and the rider stays in it */
  constructor(ride, drivers, speed, { clear = false } = {}) { Object.assign(this, { ride, D: drivers, speed, clear, line: ride.lat, want: speed, n: 0, cost: new Float64Array(NX), next: new Float64Array(NX), from: Array.from({ length: NK }, () => new Int8Array(NX)), p: {} }); drivers.free = clear; this.a = {}; this.b = {}; if (clear) { this.line = ride.path.at(ride.s, this.p).w / 2 - 1.5; ride.lat = this.line; ride.place(); } }
  /** the line to ride and the speed the road ahead allows */
  plan() {
    const { D, cost, next, from, speed } = this, m = D.me[D.main], R = D.roads[D.main], v = Math.max(speed, 6), w = R.at(m.s, this.p).w; if (this.clear || !m.on) { this.line = m.on ? Math.min(w, R.at(m.s + v * 0.8, this.p).w) / 2 - 1.5 : 0; this.want = speed; return; }
    const hw = w / 2 - 0.8, cell = 2 * hw / (NX - 1), X = i => -hw + cell * i, dz = Math.max(2, v * 0.085), reach = Math.max(1, Math.floor(5.5 * dz / v / cell)), L = D.lists[D.main].filter(c => c.s > m.s - 14 && c.s < m.s + dz * NK + 20), T = []; cost.fill(1e9); cost[clamp(Math.round((m.lat + hw) / cell), 0, NX - 1)] = 0; let rows = 0;
    for (let k = 0; k < NK; k++) {
      const d = (k + 1) * dz, t = d / v, row = from[k]; T.length = 0; for (const c of L) if (Math.abs(c.s + c.v * Math.min(t, 3) - m.s - d) < c.size[2] / 2 + 0.6 + dz / 2) T.push(Math.min(c.lat, c.aim) - c.size[0] / 2 - 0.45, Math.max(c.lat, c.aim) + c.size[0] / 2 + 0.45); next.fill(1e9); let ok = false;
      for (let i = 0; i < NX; i++) { const x = X(i); let shut = false, tight = 0; for (let q = 0; q < T.length; q += 2) { const a = Math.max(T[q] - x, x - T[q + 1]); if (a < 0) shut = true; else if (a < 0.35) tight = Math.max(tight, 0.35 - a); } if (shut) continue; for (let j = Math.max(0, i - reach); j <= Math.min(NX - 1, i + reach); j++) if (cost[j] < 1e8) { const c = cost[j] + Math.abs(i - j) * 0.3 + Math.abs(x) * 0.004 + tight * 2; if (c < next[i]) { next[i] = c; row[i] = j; ok = true; } } }
      if (!ok) break; rows++; cost.set(next);
    }
    let i = 0; for (let k = 1; k < NX; k++) if (cost[k] < cost[i]) i = k; const near = Math.max(1, Math.round(0.5 * v / dz)); for (let k = rows - 1; k >= near; k--) i = from[k][i]; this.line = X(i);
    let lead = 1e9, lv = 0; for (const c of L) { const d = c.s - m.s - c.size[2] / 2 - 1.05; if (d > -0.5 && d < 70 && Math.abs(c.lat - m.lat) < c.size[0] / 2 + 0.6 && d < lead) { lead = d; lv = c.v; } }
    this.want = Math.min(speed, Math.max(3, rows * dz * 0.55), lead < 1e8 ? lv + Math.max(0, lead - 1.5) * 0.9 : 1e9);
  }
  /** steering, throttle and brake for one step of the bike */
  input() {
    if (this.n++ % 3 === 0) this.plan(); const r = this.ride, P = r.path, p = P.at(r.s + 4, this.p), v = Math.max(r.v, 1), m = this.D.me[this.D.main], top = latSpeedLimit(v) * 0.6; let lat = r.lat, side = r.st.latVel, k0 = 0;
    // the line is one of the traffic lanes: beside a lay-by they do not follow the middle of the road, as the bike does by itself
    if (m.on) { const R = this.D.roads[this.D.main], o = R.at(m.s, this.a), h = P.at(r.s, this.b); lat = (r.pos.x - o.x) * o.rx + (r.pos.z - o.z) * o.rz; side += v * Math.sin(h.a - o.a); k0 = R.at(m.s + 4, this.a).k - p.k; }
    const need = (p.k * H.cornerLoad + k0) * v * v / H.leanGrip, want = clamp(1.2 * (this.line - lat) - 0.4 * side, -top, top), steer = clamp(Math.atan(need) / H.maxLean + (want - side) * 0.35, -1, 1);
    let k = 0; for (let d = 0; d <= 60; d += 6) k = Math.max(k, Math.abs(P.at(r.s + d, this.p).k)); const go = Math.min(this.want, Math.sqrt(11 / Math.max(k, 1e-4))), dv = go - r.v, hold = (H.rollDrag * v + 9.81 * Math.sin(r.pitch) * H.gradeFactor) / (H.engineAccel * Math.max(0.05, 1 - (v / H.topSpeed) ** 2));
    return { steer, throttle: dv > -0.3 ? clamp(hold + dv * 1.5, 0.01, 1) : 0, brake: dv < -0.8 ? Math.min(1, -dv * 0.3) : 0 };
  }
}

/** A hand that follows a line of points on the ground [[x, z], ...] at low speed, by steering only. */
export class Hand {
  constructor(ride, points, { speed = 4.2, reach = 2.8 } = {}) { Object.assign(this, { ride, pts: points, speed, reach, i: 0, done: false }); }
  input() {
    const { ride, pts, reach } = this, { x, z } = ride.pos; const far = i => Math.hypot(pts[i][0] - x, pts[i][1] - z); for (let i = this.i + 1; i < Math.min(pts.length, this.i + 7); i++) if (far(i) < far(this.i)) this.i = i; /* never back to a point that already lies behind */ while (this.i < pts.length - 1 && far(this.i) < reach) this.i++; const p = pts[this.i], d = Math.hypot(p[0] - x, p[1] - z); if (this.i === pts.length - 1 && d < reach) this.done = true;
    let a = Math.atan2(p[1] - z, p[0] - x) - ride.heading; a -= 2 * Math.PI * Math.round(a / (2 * Math.PI)); const v = ride.v, kmax = Math.min(1 / TURN.radius, TURN.grip / Math.max(v * v, 0.1)), k = Math.abs(a) > 1.5 ? Math.sign(a) * kmax : 2 * Math.sin(a) / Math.max(d, 1); let steer = Math.sign(k) * Math.min(1, Math.abs(k) / kmax) ** 0.8; if (!ride.loose && Math.abs(a) > 0.3) steer = Math.sign(a);
    const go = Math.abs(a) > 0.5 ? Math.min(this.speed, 3.6) : this.speed, dv = go - v; return { steer, throttle: dv > 0 ? Math.min(1, 0.25 + dv * 0.5) : 0, brake: dv < -0.6 ? Math.min(1, -dv * 0.3) : 0 };
  }
}
/** the line through a median opening (src/core/ground/turns.js) from one carriageway to the other one, coming from side 'north' or 'south' */
export function through(route, turn, from) {
  const to = from === 'north' ? 'south' : 'north', A = route[from], B = route[to], a = turn[from], b = turn[to], p = A.at(a.s, {}), q = B.at(b.s, {}), gap = Math.hypot(b.x - a.x, b.z - a.z), in_ = Math.min(2.6, Math.max(1.2, (6.6 - gap) / 2)), out = []; const lane = (P, s) => { const r = P.at(Math.max(0, Math.min(P.length - 1, s)), {}), l = r.w / 2 - in_; return [r.x + r.rx * l, r.z + r.rz * l]; }; void p; void q;
  const cut = gap + in_ * 2 > 11 ? 0 : -Math.min(turn.width / 2 - 1.2, 2.75); for (let s = -24; s <= cut; s += 1.5) out.push(lane(A, a.s + s)); if (cut === 0) { const u = lane(A, a.s), w = lane(B, b.s), n = Math.max(2, Math.round(Math.hypot(w[0] - u[0], w[1] - u[1]) / 1.5)); for (let i = 1; i < n; i++) out.push([u[0] + (w[0] - u[0]) * i / n, u[1] + (w[1] - u[1]) * i / n]); }
  for (let s = 1; s <= 40; s += 1.5) out.push(lane(B, b.s + s)); return out;
}
