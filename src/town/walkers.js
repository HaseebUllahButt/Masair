// People who walk on the road itself in the crowded streets, and cross it between the vehicles. Numbers only: city/life.js draws them,
// tools/town_traffic.mjs tests them. Everybody walks along one edge, steps aside for whoever comes, looks before he crosses, and may
// wait in the middle of the road for the other half. The rider always goes first; a driver has to brake for them.
import { busy } from './busy.js';
const LIVE = 165, GONE = 200, R = .22, LEVEL = { quiet: [.5, 30], normal: [1, 80], rush: [1.2, 96] }; // metres round the rider; radius of a body; part of the people in busy.js and the most at once
const KIND = [0, 0, 0, 1, 1, 2, 2, 3, 3, 4, 4, 5, 6, 7], clamp = (x, a, b) => (x < a ? a : x > b ? b : x), wrap = a => a - 2 * Math.PI * Math.round(a / (2 * Math.PI));

export class Walkers {
  /** locals: traffic.js of the town, it knows the streets, the vehicles and the rider */
  constructor(locals, seed = 5) { Object.assign(this, { T: locals, seed, list: [], t: 0, tick: 0, acc: 0, f: 0, id: 1, fresh: true, p: {}, gaps: null }); }
  rnd(a = 0, b = 1) { this.seed = (Math.imul(this.seed, 1664525) + 1013904223) >>> 0; return a + this.seed / 4294967296 * (b - a); }
  reset() { this.list.length = 0; this.fresh = true; }
  /** metres to the next crossing or the end of the street, on the way d */
  left(S, s, d) { let m = d > 0 ? S.path.length - s : s; for (const o of this.T.stops.get(S) ?? []) if (o.N.ends.length > 1 || o.N.join) { const k = (o.s - s) * d; if (k > -9 && k < m) m = Math.max(0, k); } return m; }
  /** where on the street: the outer row goes one way, the inner row the other way. A tight lane has one row */
  row(w, width) { return width < 3.3 ? .26 : (w.d > 0) === (w.side > 0) ? .28 : .76; }
  add(S, s, side, d, like = null) {
    if (this.left(S, s, 1) < 12 || this.left(S, s, -1) < 12) return null; const q = S.path.at(s, this.p), r0 = this.rnd(), w = { id: this.id++, S, s, side, d: q.w < 3.3 ? -side : d, lat: 0, mode: 'walk', wait: 0, v: 0, pace: 1.22, next: this.rnd(3, 45), kind: KIND[this.rnd() * KIND.length | 0], r: r0, q: this.rnd(), ph: this.rnd(), age: 0, go: 0 };
    if (w.kind === 5) w.pace = 1.05; w.lat = side * (q.w / 2 - this.row(w, q.w)); this.put(w); w.px = w.x; w.pz = w.z; w.py = w.y; w.h = w.ph0 = q.a + (w.d < 0 ? Math.PI : 0); for (const o of this.list) if ((o.x - w.x) ** 2 + (o.z - w.z) ** 2 < .9) return null; for (const b of this.T.cars) if ((b.x - w.x) ** 2 + (b.z - w.z) ** 2 < (b.hl + 1) ** 2) return null; void like; this.list.push(w); return w;
  }
  put(w) { const q = w.S.path.at(w.s, this.p); w.x = q.x + q.rx * w.lat; w.z = q.z + q.rz * w.lat; const over = Math.abs(w.lat) - q.w / 2; w.y = (this.T.town.height(w.x, w.z) ?? w.y ?? 0) + (over > -.06 && w.S.walk ? Math.min(.15, (over + .06) * 1.9) : 0) + .015; return q; }
  crowd() {
    const T = this.T, D = T.D, r = D.rider, [per, most] = LEVEL[D.level] ?? LEVEL.normal, near = []; let m = 0; for (const o of T.spots) if (o.folk > 0) { const d = Math.hypot(o.x - r.x, o.z - r.z); if (d < LIVE) { m += o.folk * .01; near.push([d, o]); } }
    const want = this.want = Math.min(most, Math.round(m * per * (D.night ? .8 : 1))); let cut = 0; this.list = this.list.filter(w => { const d = Math.hypot(w.x - r.x, w.z - r.z); if (d > GONE || !cut && d > 85 && this.list.length > want * .85 && m * per > most && T.hidden(w.x, w.z)) { cut++; return false; } return true; });
    if (!near.length) { this.fresh = true; return; } for (let i = 0; i < (this.fresh ? 400 : 16) && this.list.length < want; i++) { const [d, o] = near[this.rnd() * near.length | 0]; if (this.rnd() > o.folk / 150 * (this.fresh ? clamp(1.35 - d / 110, .15, 1) : 1) || !this.fresh && (d < 50 || d < 140 && !T.hidden(o.x, o.z)) || this.fresh && d < 5) continue; const side = this.rnd() < .5 ? 1 : -1, way = this.rnd() < .5 ? 1 : -1, a = this.add(o.S, clamp(o.s + this.rnd(-5, 5), 2, o.S.path.length - 2), side, way); if (a && this.rnd() < .4) { const b = this.add(o.S, clamp(a.s - a.d * .95, 1, o.S.path.length - 1), side, a.d); if (b) { b.next = a.next + .2; } } }
    this.fresh = false;
  }
  /** everybody who moves near w, seen along its street: a = metres ahead on the street (+ is up the street), lat = sideways, va = speed up the street */
  look(w, q, B, n) {
    const O = this.o ??= []; let k = 0; const c = Math.cos(q.a), s = Math.sin(q.a); for (let i = 0; i < n; i++) { const b = B[i]; if (b.soft === 2) continue; const dx = b.x - w.x, dz = b.z - w.z; if (dx * dx + dz * dz > 1400) continue; const o = O[k++] ??= {}, C = Math.abs(b.ch * c + b.sh * s), S = Math.sqrt(Math.max(0, 1 - C * C)); o.a = dx * c + dz * s; o.lat = w.lat + dx * q.rx + dz * q.rz; o.va = b.v * (b.ch * c + b.sh * s); o.vl = b.v * (b.ch * q.rx + b.sh * q.rz); o.hl = b.hl * C + b.hw * S; o.hw = b.hw * C + b.hl * S; o.rider = b.soft === 1; } this.k = k; return O;
  }
  /** may w go from one sideways place to another now? */
  free(w, O, from, to) {
    const lo = Math.min(from, to) - R - .12, hi = Math.max(from, to) + R + .12, need = (Math.abs(to - from) + .3) / 1.3; for (let i = 0; i < this.k; i++) { const o = O[i], away = o.a * o.va > 0, gap = Math.abs(o.a) - o.hl - R; if (o.lat + o.hw < lo || o.lat - o.hw > hi) continue; if (gap < .35) return false; if (away || Math.abs(o.va) < .35) continue; const v = Math.abs(o.va), time = gap / v; if (time > need + (o.rider ? 1.5 : .6)) continue; if (!o.rider && w.wait > 3 && gap > v * v / 3.2 + 2.2 + v * .5) continue; /* after a while he steps out, and the driver has to brake */ return false; } return true;
  }
  one(w, dt, B, n) {
    w.px = w.x; w.pz = w.z; w.py = w.y; w.ph0 = w.h; w.age += dt; const q = w.S.path.at(w.s, this.p), W = q.w, half = W / 2, a = q.a, O = this.look(w, q, B, n), rows = this.row(w, W), base = w.side * (half - rows); let goal = 0, lat = 0, face = null;
    if (w.mode === 'walk') {
      let aside = false, stop = false; for (let i = 0; i < this.k; i++) { const o = O[i], v = o.va - w.d * w.v * .5, gap = Math.abs(o.a) - o.hl - R, side = Math.abs(o.lat - w.lat) - o.hw - R; if (o.a * w.d > 0 && gap < .9 && side < .06 && Math.abs(o.va) < 1.5) { stop = true; if (w.wait > .8 && Math.abs(o.va) < .35 && w.over == null) { const to = o.lat - w.side * (o.hw + R + .2); if (Math.abs(to) < half - .2 && this.free(w, O, w.lat - w.side * .3, to)) w.over = to; } } if (side < .32 && (gap < .4 || o.a * v < 0 && gap / Math.max(.3, Math.abs(v)) < 2.4)) aside = true; }
      let v = w.pace; const next = this.left(w.S, w.s, w.d); if (next < 11) { w.mode = 'turn'; w.wait = this.rnd(1, 6); } if (stop) v = 0; for (const o of this.list) if (o !== w && o.S === w.S && Math.abs(o.lat - w.lat) < R * 2) { const g = (o.s - w.s) * w.d; if (g > 0 && g < 1.05) v = Math.min(v, o.d === w.d && o.mode === 'walk' ? Math.max(0, o.v - (g < .8 ? .4 : 0)) : 0); }
      if (w.over != null) { let by = false; for (let i = 0; i < this.k; i++) { const o = O[i]; if (Math.abs(o.va) < .6 && Math.abs(o.a) < o.hl + 1.5 && Math.abs(o.lat - base) < o.hw + R + .15) by = true; } if (!by) w.over = null; else if (Math.abs(w.lat - w.over) > .12) v = Math.min(v, stop ? 0 : .5); }
      goal = v; lat = w.over != null ? w.over : aside ? w.side * (half + .08 - (rows > .5 ? .46 : 0)) : base; w.next -= dt; w.wait = v < .1 ? w.wait + dt : 0; if ((w.next < 0 || w.wait > 5) && Math.abs(w.lat - base) < .2 && w.over == null && next > 13) { w.mode = 'edge'; w.wait = 0; } w.lat += clamp(lat - w.lat, -.95 * dt, .95 * dt); face = a + (w.d < 0 ? Math.PI : 0);
    } else if (w.mode === 'turn') { lat = w.side * (half - .1); w.lat += clamp(lat - w.lat, -.5 * dt, .5 * dt); w.wait -= dt; if (w.wait < 0) { w.d = -w.d; w.mode = 'walk'; w.wait = 0; if (W < 3.3) { w.mode = 'edge'; w.next = 0; } } }
    else if (w.mode === 'edge') { w.wait += dt; face = a - w.side * Math.PI / 2; const half1 = W > 5 ? 0 : -w.side * (half - .26); w.lat += clamp(w.side * (half - .12) - w.lat, -.5 * dt, .5 * dt); if (this.free(w, O, w.lat, half1)) { w.mode = 'cross'; w.go = 0; w.wait = 0; } else if (w.wait > 14) { w.mode = 'walk'; w.next = this.rnd(4, 12); w.wait = 0; } }
    else if (w.mode === 'cross') { const mid = W > 5 && w.lat * w.side > .05, to = mid ? 0 : -w.side * (half - .28); let v = w.pace * 1.12; for (let i = 0; i < this.k; i++) { const o = O[i]; if (o.a * o.va > 0) continue; const gap = Math.abs(o.a) - o.hl - R, in1 = (o.lat - w.lat) * -w.side - o.hw - R; /* metres to its path */ if (gap / Math.max(.4, Math.abs(o.va)) < 1.5 || gap < .3) { if (in1 > 0 && in1 < .9) { v = 0; if (Math.abs(o.va) < .35) w.s = clamp(w.s - (Math.sign(o.a) || 1) * .8 * dt, 4, w.S.path.length - 4); } else if (in1 <= 0 && in1 > -2 * o.hw - 2 * R) v = Math.max(v, 2.3); } }
      for (const o of this.list) if (o !== w && (o.x - w.x) ** 2 + (o.z - w.z) ** 2 < .42 && (o.lat - w.lat) * -w.side > .1) v = Math.min(v, .25); w.go += clamp(v - w.go, -6 * dt, 4 * dt); w.lat -= w.side * w.go * dt; goal = w.go; face = a - w.side * Math.PI / 2; w.wait = w.go < .1 ? w.wait + dt : 0;
      if (mid && w.lat * w.side < .12) { if (!this.free(w, O, w.lat, -w.side * (half - .28))) { w.mode = 'mid'; w.wait = 0; } } else if (!mid && -w.lat * w.side > half - .34) { w.side = -w.side; w.mode = 'walk'; w.next = this.rnd(14, 70); w.d = W < 3.3 ? -w.side : this.rnd() < .5 ? 1 : -1; w.wait = 0; } void to; }
    else if (w.mode === 'mid') { w.wait += dt; w.go = 0; face = a - w.side * Math.PI / 2; if (this.free(w, O, w.lat, -w.side * (half - .28))) { w.mode = 'cross'; w.lat = Math.min(w.lat * w.side, .049) * w.side; } }
    if (w.mode !== 'walk') for (const o of this.list) if (o !== w && Math.abs(o.x - w.x) < .62 && Math.abs(o.z - w.z) < .62 && (o.x - w.x) ** 2 + (o.z - w.z) ** 2 < .38) { const e = (w.s - o.s || (w.id - o.id) * .01) > 0 ? 1 : -1; w.s = clamp(w.s + e * .7 * dt, 1, w.S.path.length - 1); }
    const walks = w.mode === 'walk'; w.v += clamp((walks ? goal : 0) - w.v, -5 * dt, 2.5 * dt); if (walks) w.s = clamp(w.s + w.d * w.v * dt, .5, w.S.path.length - .5); w.speed = w.mode === 'cross' ? w.go : w.v; this.put(w); if (face !== null) w.h += clamp(wrap(face - w.h), -5 * dt, 5 * dt);
  }
  /** once per picture-independent step of the traffic; B, n = all bodies on the road */
  step(dt, B, n) {
    this.t += dt; this.acc += dt; if ((this.tick -= dt) <= 0 || this.fresh) { this.tick = .5; this.crowd(); } if (this.acc < .05 - 1e-6) { this.f = this.acc / .05; return; } const h = this.acc; this.acc = 0; this.f = 0; for (const w of this.list) this.one(w, h, B, n);
  }
  /** the list that city/life.js draws */
  shown(extra = 0) { const f = clamp(this.f + extra / .05, 0, 1), out = this.out ??= []; out.length = this.list.length; this.list.forEach((w, i) => { const o = w.show ??= { kind: w.kind, r: w.r, q: w.q, ph: w.ph * 6.28, id: w.id }; o.x = w.px + (w.x - w.px) * f; o.y = w.py + (w.y - w.py) * f; o.z = w.pz + (w.z - w.pz) * f; const h = w.ph0 + wrap(w.h - w.ph0) * f; o.face = Math.atan2(Math.cos(h), Math.sin(h)); o.walk = (w.speed ?? 0) > .25; o.speed = w.speed ?? 0; out[i] = o; }); return out; }
}
