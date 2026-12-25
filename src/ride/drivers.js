// Who drives where. The traffic of both carriageways as numbers only: no drawing, so tools/traffic_test.mjs can
// run hours of it. A place on a road is s (metres along it) and lat (metres right of the middle).
// Everybody follows the one in front, looks for a freer line and shows it before moving. Two rules are checked
// in every step and not left to luck: nobody moves into a taken place, and a row never closes the whole road.
const clamp = (x, a, b) => (x < a ? a : x > b ? b : x);
export const KINDS = { // share, lane it likes (0 = kerb, 1 = median), speed m/s, size w h l, habits
  cd70: { share: 25, like: 0.35, v: 12.5, size: [0.72, 1.68, 1.9], bike: true, stop: 0.03 }, cg125: { share: 11, like: 0.55, v: 14.5, size: [0.76, 1.72, 1.94], bike: true, stop: 0.02 },
  auto: { share: 12, like: 0.12, v: 9.5, size: [1.37, 1.83, 2.72], stop: 0.9 }, qingqi: { share: 6, like: 0.05, v: 8, size: [1.43, 1.86, 3.14], stop: 0.6 },
  mehran: { share: 9, like: 0.5, v: 12.5, size: [1.41, 1.41, 3.3] }, alto: { share: 8, like: 0.6, v: 13.5, size: [1.48, 1.49, 3.4] }, corolla: { share: 8, like: 0.95, v: 16, size: [1.78, 1.48, 4.62] }, city: { share: 6, like: 0.9, v: 15.5, size: [1.75, 1.49, 4.44] },
  bolan: { share: 7, like: 0.3, v: 11.5, size: [1.4, 1.85, 3.26], bus: 0.2 }, ravi: { share: 4, like: 0.15, v: 10.5, size: [1.4, 1.65, 3.23] }, hiace: { share: 6, like: 0.4, v: 13, size: [1.88, 2.29, 5.38], bus: 0.6 },
  coach: { share: 1.8, like: 0.35, v: 11.5, size: [2.56, 3.93, 12], bus: 0.75, big: true }, bedford: { share: 1.2, like: 0.1, v: 9, size: [2.54, 4.43, 8.43], big: true },
};
export const LEVELS = { // vehicles in a group, metres between them, metres between groups, speed
quiet: { group: [2, 5], head: [12, 30], gap: [60, 125], pace: 1.04 }, normal: { group: [4, 9], head: [7, 17], gap: [30, 70], pace: 0.98 }, rush: { group: [7, 14], head: [6, 13], gap: [14, 34], pace: 0.95 },
};
export const AHEAD = 460, BEHIND = 200, WAY = 1.9; // the stretch that is alive, and the free width a row must leave

export class Drivers {
  constructor(roads, { stops = [[], []], sizes = {}, seed = 9, thin = 1 } = {}) {
    this.roads = roads; this.stops = stops; this.thin = thin; this.cars = []; this.lists = [[], []]; this.level = 'normal'; this.seed = seed; this.id = 1; this.t = 0; this.blocks = []; this.staged = false; this.edge = [{}, {}]; this.p = {}; this.q = {}; this.onTap = null; this.gone = null; this.free = false; /* tests: the lane beside the median stays empty on the rider's road */ this.lastTap = -9;
    this.me = [{ s: 0, lat: 0, v: 0, on: false }, { s: 0, lat: 0, v: 0, on: false }]; this.main = 0; this.total = 0; this.lim = roads.map((R, i) => this.ends(R, roads[1 - i])); this.kinds = Object.entries(KINDS).map(([id, k]) => { this.total += k.share; return { id, ...k, size: sizes[id] ?? k.size }; });
  }
  /** the two roads run into each other at the turning places: the stretch of R where a vehicle has the road to itself */
  ends(R, O) { const shut = s => { const p = R.at(s, {}), q = O.nearest(p.x, p.z); return q.d < (p.w + O.at(q.s, {}).w) / 2 + 0.5; }; let lo = 6, hi = R.length - 10; for (let s = 0; s < 400; s += 2) { if (shut(s)) lo = s + 8; if (shut(R.length - s)) hi = R.length - s - 8; } return [lo, hi]; }
  rnd(a = 0, b = 1) { this.seed = (Math.imul(this.seed, 1664525) + 1013904223) >>> 0; return a + this.seed / 4294967296 * (b - a); }
  pick() { let r = this.rnd() * this.total; for (const k of this.kinds) if ((r -= k.share) < 0) return k; return this.kinds[0]; }
  static lane(p, i) { return -p.w / 2 + 0.25 + (p.w - 0.5) / p.lanes * (clamp(i, 0, p.lanes - 1) + 0.5); }
  home(c, p) { return Drivers.lane(p, Math.round(c.like * (p.lanes - 1))); }
  /** where on each road the rider is; found again from scratch after a jump */
  locate(x, z, v, heading, jump = false) {
    for (const i of [0, 1]) { const R = this.roads[i], m = this.me[i], p = this.p; if (jump) m.s = R.nearest(x, z).s; for (let k = 0; k < 3; k++) { R.at(m.s, p); m.s = clamp(m.s + (x - p.x) * p.dx + (z - p.z) * p.dz, 0, R.length - 1); } R.at(m.s, p); m.lat = (x - p.x) * p.rx + (z - p.z) * p.rz; m.along = Math.cos(heading) * p.dx + Math.sin(heading) * p.dz; m.v = v * m.along; m.on = Math.abs(m.lat) < p.w / 2 + 0.8 && Math.hypot(x - p.x, z - p.z) < p.w; }
    const a = Math.abs(this.me[0].lat), b = Math.abs(this.me[1].lat); if (a < b - 1.5) this.main = 0; else if (b < a - 1.5) this.main = 1;
  }
  /** road coordinates of a place in the world, looking from place s on */
  where(road, x, z, s) { const R = this.roads[road], p = this.p; for (let k = 0; k < 3; k++) { R.at(s, p); s = clamp(s + (x - p.x) * p.dx + (z - p.z) * p.dz, 0, R.length - 1); } R.at(s, p); return { s, lat: (x - p.x) * p.rx + (z - p.z) * p.rz, w: p.w }; }
  remove(c) { const L = this.lists[c.road], i = L.indexOf(c), j = this.cars.indexOf(c); if (i >= 0) L.splice(i, 1); if (j >= 0) { this.cars.splice(j, 1); this.gone?.(c); } }
  /** another level: everything further than d from the rider is laid out anew */
  refill(d) { for (const c of this.cars.slice()) if (Math.abs(c.s - this.me[c.road].s) > d || !this.me[c.road].on && c.road !== this.main) this.remove(c); this.keep = d; this.fresh = true; this.edge = [{}, {}]; }
  reset() { for (const c of this.cars.slice()) this.remove(c); this.keep = 0; this.lists = [[], []]; this.edge = [{}, {}]; this.fresh = true; }

  // ---- coming and going, always far from the rider ----
  /** a new vehicle; null when there is no safe place for it */
  add(road, s, kind = this.pick(), lat = null, v = null) {
    const R = this.roads[road]; if (!kind || s < this.lim[road][0] || s > this.lim[road][1]) return null; const p = R.at(s, this.p), k = kind, like = clamp(k.like + this.rnd(-0.3, 0.3), 0, 1), pace = LEVELS[this.level].pace * this.rnd(0.88, 1.16);
    const c = { id: this.id++, kind: k, bike: !!k.bike, size: k.size, road, s, ps: s, lat: 0, plat: 0, aim: 0, latV: 0, yaw: 0, v0: k.v * pace, v: 0, acc: 0, like, off: this.rnd(-0.22, 0.22) * (k.big ? 0.3 : 1), phase: this.rnd(0, 6.28), think: this.rnd(0.2, 1), ind: 0, turnT: 0, want: null, still: 0, slow: 0, stopAt: null, dwell: 0, age: 0, hazard: 0, halt: false, hit: 0, braking: false, trip: this.rnd(150, 900), yieldT: 0, cd: 0, fixed: false, flip: false };
    const L = this.lists[road], places = lat != null ? [lat] : [this.home(c, p) + c.off, ...[0, 1, 2].slice(0, p.lanes).map(i => Drivers.lane(p, i) + c.off)]; let ok = false;
    for (const l of places) { c.lat = clamp(l, -p.w / 2 + k.size[0] / 2 + 0.3, p.w / 2 - k.size[0] / 2 - (this.free && road === this.main ? 3 : 0.3)); if (lat != null || (!L.some(o => Math.abs(o.s - s) < (o.size[2] + k.size[2]) / 2 + 5 && Math.abs(o.lat - c.lat) < (o.size[0] + k.size[0]) / 2 + 0.4) && this.open(c, c.lat))) { ok = true; break; } } if (!ok) return null;
    c.plat = c.aim = c.lat; let lead = null; for (const o of L) if (o.s > s && o.s - s < 60 && Math.abs(o.lat - c.lat) < (o.size[0] + k.size[0]) / 2 + 0.3 && (!lead || o.s < lead.s)) lead = o; c.v = v ?? Math.min(c.v0, lead ? lead.v : 99);
    this.route(c); L.push(c); this.cars.push(c); return c;
  }
  /** picks the next bus stop, or a passenger at the kerb */
  route(c) { c.stopAt = null; c.letT ??= 0; if (c.kind.bus && this.rnd() < c.kind.bus) { const S = this.stops[c.road].filter(s => s > c.s + 70); if (S.length) c.stopAt = S[0] + this.rnd(-3, 3) - c.size[2] / 2; } }
  between([a, b]) { return this.rnd(a, b) / 1; }
  /** metres to the next vehicle at an edge: short inside a group, long after it */
  gapFor(e) { const L = LEVELS[this.level]; if (!(e.left > 0)) { e.left = Math.round(this.between(L.group)); return (e.gap = this.between(L.gap) / this.thin); } e.left--; return (e.gap = this.between(L.head)); }
  flow() {
    if (this.staged || !this.kinds.length) return; const first = this.fresh !== false; this.fresh = false;
    for (const road of [0, 1]) {
      const m = this.me[road], L = this.lists[road], own = road === this.main, lo = m.s - (own ? BEHIND : AHEAD), hi = m.s + (own ? AHEAD : BEHIND), E = this.edge[road], [first0, last0] = this.lim[road]; E.a ??= {}; E.b ??= {};
      for (let i = L.length - 1; i >= 0; i--) { const c = L[i]; if (c.s < lo - 45 || c.s > hi + 45 || c.s > last0 + 2 || c.s < first0 - 3) this.remove(c); }
      const dens = own ? 0.82 : 1.25; // the other side is a little calmer
      if (first) { for (let s = Math.max(first0, lo); s < Math.min(hi, last0); s += this.gapFor(E.a) * dens) if (!own || Math.abs(s - m.s) > Math.max(16, this.keep ?? 0)) { const c = this.add(road, s); if (c) c.age = 9; } continue; }
      let min = 1e9, max = -1e9; for (const c of L) { const a = c.s - c.size[2] / 2, b = c.s + c.size[2] / 2; if (a < min) min = a; if (b > max) max = b; }
      E.a.gap ??= this.gapFor(E.a); E.b.gap ??= this.gapFor(E.b); const low = Math.max(first0, lo), high = Math.min(hi, last0);
      // from behind only those come in who are quick enough to stay
      if (min - low > E.a.gap * dens) { const k = this.pick(); if (!own || k.v * 0.9 > m.v || lo < first0) { if (this.add(road, low, k)) this.gapFor(E.a); } }
      if (high - max > E.b.gap * dens && hi < last0) { const k = this.pick(); if (this.add(road, high, k)) this.gapFor(E.b); }
    }
  }

  // ---- the free width of the road ----
  /** widest free strip across the road beside place (s, lat, size), when a vehicle stood at lat there */
  open(c, lat, ahead = 0) {
    const p = this.roads[c.road].at(c.s + ahead, this.q), hw = p.w / 2, T = (this.row ??= []); T.length = 0; T.push(lat - c.size[0] / 2, lat + c.size[0] / 2); for (const o of this.lists[c.road]) if (o !== c && Math.abs(o.s - c.s - ahead) < (o.size[2] + c.size[2]) / 2 + 2.5) T.push(Math.min(o.lat, o.aim) - o.size[0] / 2, Math.max(o.lat, o.aim) + o.size[0] / 2);
    return this.widest(T, hw) >= WAY;
  }
  widest(T, hw) { let best = 0, x = -hw + 0.05; for (;;) { let next = hw - 0.05, jump = x; for (let i = 0; i < T.length; i += 2) { if (T[i] <= x + 1e-6 && T[i + 1] > jump) jump = T[i + 1]; } if (jump > x) { x = jump; if (x >= hw - 0.05) break; continue; } for (let i = 0; i < T.length; i += 2) if (T[i] > x && T[i] < next) next = T[i]; if (next - x > best) best = next - x; if (next >= hw - 0.05) break; x = next; } return best; }

  // ---- one step ----
  step(dt) {
    this.t += dt; this.flow();
    for (const road of [0, 1]) { const L = this.lists[road]; L.sort((a, b) => a.s - b.s); for (let i = L.length - 1; i >= 0; i--) this.drive(L[i], i, L, dt); }
    for (const c of this.cars) this.move(c, dt);
  }
  side(c) { return c.bike ? 0.24 : 0.32; }
  /** half the width a vehicle needs, turned as it is */
  half(o) { return o.size[0] / 2 + o.size[2] / 2 * Math.abs(o.yaw); }
  drive(c, i, L, dt) {
    const R = this.roads[c.road], p = R.at(c.s, this.p), hw = p.w / 2, m = this.me[c.road], w = c.size[0] / 2, l = c.size[2] / 2, sd = this.side(c); c.age += dt; c.think -= dt; c.yieldT -= dt; c.hit -= dt; if (c.hazard > 0) c.hazard -= dt;
    if (c.flip) { c.acc = 0; return; }
    // the way ahead
    const T = c.bike ? 0.65 : 1.0, s0 = c.bike ? 1.1 : 1.9, B = 2.4, A = c.kind.big ? 0.9 : c.bike ? 2.0 : 1.5; let v0 = c.v0; const bend = Math.abs(R.at(c.s + 8 + c.v, this.q).k); if (bend > 1e-3) v0 = Math.min(v0, Math.sqrt(2.6 / bend)); if (c.yieldT > 0) v0 = Math.min(v0, Math.max(c.v0 * 0.3, c.yieldV));
    let a = A * (1 - (c.v / Math.max(v0, 0.5)) ** 4), room = 1e9, lead = null; const out = Math.abs(c.aim - c.lat) > 0.12 && !c.barred, far = c.bike ? 2.2 : c.kind.big ? 7.5 : 4.4; // behind something that stands: room to steer out
    const follow = (gap, v, s1 = s0) => { const want = s1 + Math.max(0, c.v * T + c.v * (c.v - v) / (2 * Math.sqrt(A * B))), k = A * (1 - (c.v / Math.max(v0, 0.5)) ** 4 - (want / Math.max(gap, 0.3)) ** 2); if (k < a) a = k; if (gap < room) room = gap; };
    for (let j = i + 1; j < L.length; j++) { const o = L[j], gap = o.s - c.s - l - o.size[2] / 2; if (gap > 85) break; if (gap < -0.2 && o.s - c.s < l) { /* beside */ } const reach = w + this.half(o) + sd; if (Math.abs(o.lat - c.lat) < reach || (Math.abs(c.aim - c.lat) > 0.3 && Math.abs(o.lat - c.aim) < reach && gap < 14)) { if (gap > -l) { follow(gap, o.v, out ? 0.7 : o.dwell > 0 || o.halt ? far : s0); if (!lead || gap < lead.gap) lead = { gap, v: o.v, o }; } } }
    if (m.on && m.s > c.s) { const gap = m.s - c.s - l - 1.05; if (gap < 85 && gap > -1.5 && Math.abs(m.lat - c.lat) < w + 0.43 + 0.4) { follow(gap, Math.max(0, m.v), out ? 0.7 : m.v < 1 ? far : s0); if (!lead || gap < lead.gap) lead = { gap, v: m.v, me: true }; } }
    for (const b of this.blocks) if (b.road === c.road) { const gap = b.s - c.s - l - 1.6; if (gap < 80 && gap > -2 && Math.abs(b.lat - c.lat) < w + 1.1) { follow(Math.max(gap, 0.1), 0); if (gap < c.v * c.v / 9 + 3) a = Math.min(a, -8); } }
    c.noLet = (c.noLet ?? 0) - dt; if (c.letT > 0) { c.letT -= dt; c.gave = c.v < 0.5 ? (c.gave ?? 0) + dt : 0; if (c.gave > 5) { c.gave = c.letT = 0; c.noLet = 12; } /* polite, but not for ever */ const o = c.letIn, gap = o.s - c.s - l - o.size[2] / 2; if (o.road === c.road && gap > 1) follow(gap, o.v, 3.4); } // lets somebody in
    // bus stops and passengers at the kerb
    c.trip -= c.v * dt; if (c.stopAt == null && c.trip < 0) { c.trip = this.rnd(350, 1200); if (this.rnd() < (c.kind.stop ?? 0) && p.kind === 'road' && R.at(c.s + 60, this.q).kind === 'road') c.stopAt = c.s + 48 + c.v * 1.2; }
    let kerb = false; if (c.stopAt != null) { const d = c.stopAt - c.s; const off = c.lat + hw - w - 0.3; if (d < -6 || (d < 5 && off > 0.8 && c.dwell <= 0)) { this.route(c); if (c.stopAt != null && c.stopAt - c.s < 60) c.stopAt = null; c.ind = 0; } /* never stops in the middle of the road */ else if (d < 80) { kerb = true; if (c.dwell <= 0) { if (off < 0.8 || d < 25) follow(Math.max(0.35, d + 1.9), 0); if (c.v < 0.35 && off < 0.8 && (d < 16 || c.still > 1.5)) c.dwell = this.rnd(c.kind.bus ? 5 : 3.5, c.kind.bus ? 11 : 8); } else { c.dwell -= dt; a = -6; if (c.dwell <= 0) { this.route(c); if (c.stopAt != null && c.stopAt - c.s < 60) c.stopAt = null; c.think = 0.1; kerb = false; } } } }
    if (c.halt) a = -7; if (c.hit > 0) a = Math.min(a, -2.5); a = clamp(a, -8.5, A); c.acc = a; c.braking = a < -0.9 || c.v < 0.25; c.room = room; c.still = c.v < 0.3 && c.dwell <= 0 && !c.halt ? c.still + dt : 0;
    // slow behind somebody: a light tap on the horn now and then
    c.slow = lead && lead.gap < 9 && c.v < c.v0 * 0.8 && c.v > 0.4 ? c.slow + dt : 0; if (c.slow > 1.6 && this.t - this.lastTap > 8 && this.rnd() < dt * 0.25) { this.lastTap = this.t; c.slow = 0; this.onTap?.(c); }
    if (c.think < 0 && !c.fixed && !(c.cd > 50)) { c.think = this.rnd(0.35, 0.8) * (c.bike ? 0.7 : 1); this.decide(c, i, L, p, lead, kerb); }
    if (c.want != null) { c.turnT -= dt; if (c.turnT <= 0) { if (this.safe(c, c.want, i, L)) { c.aim = c.want; c.want = null; } else if (c.turnT < (c.v < 3 ? -9 : -2.5)) { c.want = null; c.ind = 0; } else if (c.v < 3) this.ask(c, i, L); } }
    if (c.v < 1.5 && c.dwell <= 0 && Math.abs(c.aim - c.lat) > 0.4) this.ask(c, i, L, c.aim);
    // no room beside: give the move up instead of blocking everybody
    c.held = (c.barred || (c.v < 0.5 && !c.halt)) && Math.abs(c.aim - c.lat) > 0.45 && c.dwell <= 0 ? (c.held ?? 0) + dt : 0; if (c.held > (kerb ? 4 : c.barred ? 1.1 : 7)) { c.aim = c.lat; c.want = null; c.held = 0; c.ind = 0; c.think = 1.5; if (kerb) c.stopAt = null; }
    if (c.want == null && Math.abs(c.aim - c.lat) < 0.35 && !kerb) c.ind = 0;
  }
  /** somebody who stands behind an obstacle and wants out: the next one coming on that line slows down for them */
  ask(c, i, L, line = c.want) { for (let j = i - 1; j >= 0 && c.s - L[j].s < 45; j--) { const o = L[j], gap = c.s - o.s - (c.size[2] + o.size[2]) / 2; if (Math.abs(o.lat - line) > (c.size[0] + o.size[0]) / 2 + 0.4) continue; if (gap > 3 + o.v * o.v / 6 && !(o.noLet > 0)) { o.letIn = c; o.letT = 0.7; return; } } }
  /** is the strip from here to line x free, with time to spare for those behind? */
  safe(c, x, i, L) {
    const w = c.size[0] / 2, l = c.size[2] / 2, lo = Math.min(c.lat, x) - w - this.side(c), hi = Math.max(c.lat, x) + w + this.side(c), m = this.me[c.road]; const test = (s, lat, ow, ol, v, bike) => { if (lat + ow < lo || lat - ow > hi) return true; if ((x - c.lat) * (lat - c.lat) < 0 && Math.abs(lat - c.lat) > (w + ow) * 0.6) return true; /* away from it */ if (Math.abs(lat - c.lat) < w + ow && Math.abs(lat - x) < w + ow && s > c.s) return true; const d = s - c.s, g = Math.abs(d) - l - ol; if (d < 0 && g > 0.3 && Math.abs(lat - c.lat) < w + ow && v < c.v + 1.5) return true; /* already queues behind us */ return d > 0 ? g > (c.v < 3 ? 0.3 : 1.2) + Math.max(0, c.v - v) * 1.5 : g > (v < 2 || (c.still > 8 && v < 5) ? 0.6 : bike ? 1.4 : 2.4) + Math.max(0, v - c.v) * 2.0; };
    for (let j = i + 1; j < L.length && L[j].s - c.s < 45; j++) { const o = L[j]; if (!test(o.s, o.lat, o.size[0] / 2, o.size[2] / 2, o.v, o.bike) || !test(o.s, o.aim, o.size[0] / 2, o.size[2] / 2, o.v, o.bike)) return false; } for (let j = i - 1; j >= 0 && c.s - L[j].s < 55; j--) { const o = L[j]; if (!test(o.s, o.lat, o.size[0] / 2, o.size[2] / 2, o.v, o.bike) || !test(o.s, o.aim, o.size[0] / 2, o.size[2] / 2, o.v, o.bike)) return false; }
    if (m.on) { const d = m.s - c.s, g = Math.abs(d) - l - 1.05; if (m.lat + 0.45 > lo - 0.25 && m.lat - 0.45 < hi + 0.25 && !(d > 0 ? g > (Math.abs(m.lat - x) > w + 0.43 + 0.4 && c.v < 3 ? 0.5 : 2) + Math.max(0, c.v - m.v) * 1.6 : g > 5 + Math.max(0, m.v - c.v) * 2.1)) return false; } return this.open(c, x) && this.open(c, x, 5);
  }
  /** how fast one could go on line x, looking 60 m ahead */
  speedOn(c, x, i, L) { const w = c.size[0] / 2, l = c.size[2] / 2, sd = this.side(c) + 0.14; /* a little more than drive() asks for */ let v = c.v0; const see = (gap, o) => { if (gap < 60) v = Math.min(v, Math.max(o, 0) + Math.max(0, gap - 4) * 0.22); }; for (let j = i + 1; j < L.length; j++) { const o = L[j], gap = o.s - c.s - l - o.size[2] / 2; if (gap > 60) break; if (gap > -l && Math.abs(o.lat - x) < w + o.size[0] / 2 + sd) see(gap, o.dwell > 0 || o.halt ? 0 : o.v); } const m = this.me[c.road]; if (m.on && m.s > c.s && Math.abs(m.lat - x) < w + 0.43 + 0.55) see(m.s - c.s - l - 1, m.v); for (const b of this.blocks) if (b.road === c.road && b.s > c.s && Math.abs(b.lat - x) < w + 1.1) see(b.s - c.s - l - 1.6, 0); return v; }
  decide(c, i, L, p, lead, kerb) {
    const m = this.me[c.road], hw = p.w / 2, w = c.size[0] / 2, edge = hw - w - 0.3, next = this.roads[c.road].at(c.s + 12 + c.v * 1.5, this.q), lanes = Math.min(p.lanes, next.lanes), width = Math.min(p.w, next.w) / 2 - w - 0.3, right = this.free && c.road === this.main ? width - 2.7 : width, put = x => clamp(x, -width, right);
    if (kerb) { const x = Math.max(-edge, c.lat - (p.w - 0.5) / p.lanes * 1.35); c.ind = -1; if (Math.abs(c.aim - x) > 0.15 && c.want == null) { c.want = x; c.turnT = 0.7; } return; }
    // a row that closes the road opens again: the last one in it falls back
    if (!this.open(c, c.lat)) { let last = true, slow = c.v; for (const o of L) if (o !== c && Math.abs(o.s - c.s) < (o.size[2] + c.size[2]) / 2 + 2.5) { if (o.s < c.s && !o.bike) last = false; slow = Math.min(slow, o.v); } if (last || c.bike) { c.yieldT = 1.4; c.yieldV = slow - 2.2; } }
    const home = put(Drivers.lane({ w: Math.min(p.w, next.w), lanes }, Math.round(c.like * (lanes - 1))) + c.off + 0.12 * Math.sin(c.s * 0.017 + c.phase)), cost = x => c.v0 - this.speedOn(c, x, i, L) + Math.abs(x - home) * (c.bike ? 0.16 : 0.34) + Math.abs(x - c.aim) * 0.12, tries = [home]; for (let k = 0; k < lanes; k++) { const x = Drivers.lane({ w: Math.min(p.w, next.w), lanes }, k); tries.push(put(x + c.off)); if (c.bike) tries.push(put(x + (p.w - 0.5) / p.lanes / 2), put(x - (p.w - 0.5) / p.lanes / 2)); }
    let best = c.aim, bc = cost(put(c.aim)); const here = bc; if (Math.abs(c.aim - c.lat) > 0.6) return; /* one move after the other */ const step = (p.w - 0.5) / p.lanes * 1.35; if (c.v < 3 && m.on && m.s > c.s && m.s - c.s < 14) for (const q of [-1, 1]) tries.push(put(m.lat + q * (w + 0.43 + 0.75))); for (let x of tries) { if (Math.abs(x - c.lat) > step) x = put(c.lat + Math.sign(x - c.lat) * (p.w - 0.5) / p.lanes); /* one lane at a time */ const k = cost(x); if (k < bc - 1e-3 && (Math.abs(x - c.aim) < 0.05 || c.still > 1 || this.safe(c, x, i, L))) { bc = k; best = x; } }
    const move = Math.abs(best - c.aim); if (move < 0.05) return; if (move < 0.7) { if (c.want == null) c.aim = best; return; } if (here - bc < (c.bike ? 0.7 : 1.3) || c.want != null) return;
    c.want = best; c.turnT = c.bike ? 0.15 : 1.1; c.ind = c.bike && move < 1.4 ? 0 : Math.sign(best - c.lat); void lead;
  }
  move(c, dt) {
    const R = this.roads[c.road], p = R.at(c.s, this.p), L = this.lists[c.road], m = this.me[c.road], w = c.size[0] / 2, l = c.size[2] / 2, sd = this.side(c); c.ps = c.s; c.plat = c.lat; c.barred = false; if (c.halt) c.aim = c.lat;
    let aim = c.aim + (c.kind.big || c.dwell > 0 || c.v < 2 ? 0 : 0.07 * Math.sin(c.s * 0.05 + c.phase)); if (!c.fixed && m.on && Math.abs(m.s - c.s) < l + 4 && !(c.v < 3 && m.s - c.s > l + 0.9)) { const g = c.lat - m.lat, need = w + 0.43 + 0.55; if (Math.abs(g) < need) aim = c.lat + Math.sign(g || 1) * (need - Math.abs(g)) * 0.8; } // room for a rider close beside
    const room = Math.min(p.w, R.at(c.s + 4 + c.v * 1.8, this.q).w) / 2 - w - 0.28; aim = clamp(aim, -room, this.free && c.road === this.main && !c.fixed ? room - 2.7 : room); // the road may get narrower ahead
    const swing = 0.27 * Math.max(c.v, 5) / l; // sideways speed at which the corners swing out by 27 cm
    const top = Math.min((c.bike ? 2.1 : c.kind.big ? 0.8 : 1.25) * Math.min(1, c.v / 4), swing), low = c.v * (c.kind.big ? 0.22 : c.bike ? 0.4 : 0.32), side0 = c.v < 4 ? Math.max(top, Math.min(low, 0.9, swing), c.still > 1 && Math.abs(c.aim - c.lat) > 0.05 ? (c.bike ? 0.35 : 0.13) : 0) : top, k = c.bike ? 4 : 1.9, wv = clamp((aim - c.lat) * 1.1, -side0, side0); c.latV += clamp(wv - c.latV, -k * dt, k * dt); if (Math.abs(c.latV) > Math.max(side0, 0.02) * 1.05) c.latV *= 1 - Math.min(1, 6 * dt);
    let v = Math.max(0, c.v + c.acc * dt), ds = v * dt, dl = c.latV * dt;
    // the last word: no step into a taken place
    for (const o of L) { if (o === c || c.flip || o.flip) continue; const d = o.s - c.s, reach = l + o.size[2] / 2, side = o.lat - c.lat, wide = w + o.size[0] / 2; if (Math.abs(d) > reach + 6) continue; const sideGap = Math.abs(side) - wide;
      if (d > 0 && sideGap < 0.12) { const gap = d - reach; if (gap > -0.3 && gap - 0.55 < ds) { ds = Math.max(0, gap - 0.55); v = Math.min(v, Math.max(ds / dt, 0)); } }
      if (Math.abs(d) < reach + 0.7 && dl * side > 0 && sideGap - Math.abs(dl) < 0.12 + l * Math.abs(c.yaw) + o.size[2] / 2 * Math.abs(o.yaw)) { dl = 0; c.latV = 0; c.barred = true; }
      if (c.v > 1 && Math.abs(d) < reach + 0.4 && sideGap < 0.1) { dl = -Math.sign(side || 1) * 0.6 * dt; } } // squeezed where the road narrows: drift apart
    if (m.on && !c.flip) { const d = m.s - c.s, reach = l + 1.05, side = m.lat - c.lat, sideGap = Math.abs(side) - w - 0.43; if (d > 0 && d < reach + 6 && sideGap < 0.12) { const gap = d - reach; if (gap > -0.6 && gap - 0.5 < ds) { ds = Math.max(0, gap - 0.5); v = Math.min(v, ds / dt); } } if (Math.abs(d) < reach + (c.v < 3 ? 0.3 : 1) && dl * side > 0 && sideGap < 0.5) { dl = 0; c.latV = 0; c.barred = true; } }
    for (const b of this.blocks) if (b.road === c.road && !c.flip) { const gap = b.s - c.s - l - 0.7; if (gap > -0.8 && gap < 6 && Math.abs(b.lat - c.lat) < w + 0.6 && gap - 0.3 < ds) { ds = Math.max(0, gap - 0.3); v = Math.min(v, ds / dt); } } // somebody lies there
    const turn = Math.atan2(c.latV, Math.max(c.v, 5)); c.yaw += clamp(turn - c.yaw, -0.6 * dt, 0.6 * dt); // the nose follows the way it goes
    c.v = v; c.s += (c.flip ? -ds : ds) / Math.max(0.3, 1 - p.k * c.lat); c.lat += dl; const last = p.w / 2 - w - 0.12; if (!c.flip && Math.abs(c.lat) > last) c.lat = Math.sign(c.lat) * last;
  }
}
/** The roads as traffic uses them. At a lay-by the carriageway grows to the left and its middle swings out with it;
    the three lanes go straight on beside the median. Everything a driver sees (place, direction, bend, width) is of these lanes. */
export const LANES = 10.2;
export function lanesOf(route) {
  return [route.north, route.south].map(R => {
    const T = Object.create(R), q = {}, inset = s => Math.max(0, (R.at(clamp(s, 0, R.length - 1), q).w - LANES) / 2), turn = s => Math.atan((inset(s + 3) - inset(s - 3)) / 6);
    T.at = (s, out = {}) => { const p = R.at(s, out), i = Math.max(0, (p.w - LANES) / 2), a = turn(s); if (!i && !a) return p; p.x += p.rx * i; p.z += p.rz * i; p.w = Math.min(p.w, LANES); p.k += (turn(s + 3) - turn(s - 3)) / 6; p.a += a; p.dx = Math.cos(p.a); p.dz = Math.sin(p.a); p.rx = -p.dz; p.rz = p.dx; return p; };
    return T;
  });
}
/** the bus stops of the map, for each road, where the kerb is a plain one */
export function busStops(route, points) { return [route.north, route.south].map(P => { const out = []; for (const q of points) { const n = P.nearest(q.x, q.z), p = P.at(n.s, {}); if (n.d > 45 || p.kind !== 'road' || P.at(n.s + 25, {}).kind !== 'road' || P.at(n.s - 25, {}).kind !== 'road' || n.s < 150 || n.s > P.length - 200 || out.some(s => Math.abs(s - n.s) < 220)) continue; out.push(n.s); } return out.sort((a, b) => a - b); }); }
