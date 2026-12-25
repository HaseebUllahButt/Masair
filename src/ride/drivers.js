// Who drives where. The traffic of both carriageways as numbers only: no drawing, so tools/traffic_test.mjs can
// run hours of it. A place on a road is s (metres along it) and lat (metres right of the middle).
// Everybody follows the one in front, looks for a freer line and shows it before moving. Two rules are checked
// in every step and not left to luck: nobody moves into a taken place, and a row never closes the whole road.
import { KINDS, mixFor, dayDensity } from './mix.js'; // which vehicles drive here, how fast and where they stop: docs/TRAFFIC.md
import { turns } from '../core/ground/turns.js';
import { Branches } from './branches.js';
const clamp = (x, a, b) => (x < a ? a : x > b ? b : x);
export { KINDS };
export const LEVELS = { // vehicles in a group, metres between them, metres between groups, speed
  quiet: { group: [2, 5], head: [12, 30], gap: [60, 125], pace: 1.04 }, normal: { group: [4, 9], head: [7, 17], gap: [30, 70], pace: 0.98 }, rush: { group: [7, 14], head: [6, 13], gap: [14, 34], pace: 0.95 },
};
const LINE = 11; // metres before the middle of the last opening where a vehicle waits for its turn round
export const AHEAD = 460, BEHIND = 200, WAY = 1.9; // the stretch that is alive, and the free width a row must leave

const NEXT = 17; // metres: half the longest vehicle, the 6 m that move() looks at, and some more, because a few have moved in this step already

export class Drivers {
  constructor(roads, { stops = [[], []], sizes = {}, seed = 9, thin = 1 } = {}) {
    this.roads = roads; this.stops = stops; this.thin = thin; this.cars = []; this.lists = roads.map(() => []); this.level = 'normal'; this.seed = seed; this.id = 1; this.t = 0; this.blocks = []; this.staged = false; this.edge = roads.map(() => ({})); this.p = {}; this.q = {}; this.onTap = null; this.gone = null; this.free = false; /* tests: the lane beside the median stays empty on the rider's road */ this.lastTap = -9;
    this.me = roads.map(() => ({ s: 0, lat: 0, v: 0, along: 1, face: 1, hl: 1.05, hw: 0.43, on: false })); this.main = 0; this.lim = roads.map((R, i) => R.way ? [4, R.length - 4] : this.ends(R, roads[1 - i])); this.sizes = sizes; this.use(null, false);
    // the closed ends of the road: whoever gets there while the rider can see it turns round through the last opening
    this.loops = turns.filter(t => t.type === 'end').map(t => { const from = t.allowed[0] === 'north' ? 0 : 1, a = t[['north', 'south'][from]].s + 1, b = t[['south', 'north'][from]].s - 1, A = roads[from].at(a, {}), B = roads[1 - from].at(b, {}); return { from, to: 1 - from, a, b, wide: Math.abs((B.x - A.x) * A.rx + (B.z - A.z) * A.rz), wa: A.w, wb: Math.min(B.w, roads[1 - from].at(b + 13, {}).w), near: false }; }); this.gaps = this.openings(); this.fork = new Branches(this); // the roads below the flyovers
    this.rider = { x: 1e9, z: 1e9, v: 0 };
  }
  /** the two roads run into each other at the turning places: the stretch of R where a vehicle has the road to itself */
  ends(R, O) { const shut = s => { const p = R.at(s, {}), q = O.nearest(p.x, p.z); return q.d < (p.w + O.at(q.s, {}).w) / 2 + 0.5; }; let lo = 6, hi = R.length - 10; for (let s = 0; s < 400; s += 2) { if (shut(s)) lo = s + 8; if (shut(R.length - s)) hi = R.length - s - 8; } return [lo, hi]; }
  /** the ordinary openings of the median where a vehicle turns round now and then. Not the slip roads, and not where the two roads lie at different heights */
  openings() {
    const out = []; for (const t of turns) for (const from of [0, 1]) { const A = t[['north', 'south'][from]], B = t[['south', 'north'][from]]; if (/end|slip/.test(t.type) || !t.allowed.includes(['north', 'south'][from]) || Math.abs(A.y - B.y) > 0.25) continue; const a = A.s, b = B.s, P = this.roads[from].at(a, {}), Q = this.roads[1 - from].at(b, {}), wide = Math.abs((Q.x - P.x) * P.rx + (Q.z - P.z) * P.rz); if (wide < 26) out.push({ id: t.id, from, to: 1 - from, a, b, wide, wa: P.w, wb: Q.w, open: true, next: 0, who: null }); } return out;
  }
  /** where a vehicle waits in front of an opening: its half circle then lies in the middle of the opening */
  line(c, o) { const w = c.size[0] / 2, r = Math.max(c.bike ? 2.6 : 4.3, (o.wide - o.wa / 2 - o.wb / 2 + 2 * w + 0.7) / 2); return Math.min(r, 6.5); }
  /** who turns round in an ordinary opening lies across both roads: what each road sees of it. The road it goes to also keeps the lanes free that it still has to cross */
  across() {
    const G = (this.ghosts ??= []); G.length = 0; for (const o of this.gaps) { const c = o.who; if (!c || c.loop !== o) continue; if (!this.cars.includes(c)) { o.who = null; continue; } const b = this.body(c, this.gb ??= {}), l = c.size[2] / 2, w = c.size[0] / 2;
      for (const road of [o.from, o.to]) { const P = this.where(road, b.x, b.z, road === o.from ? o.a : o.b), p = this.roads[road].at(P.s, this.q), al = Math.abs(b.c * p.dx + b.s * p.dz), cr = Math.abs(b.c * p.rx + b.s * p.rz), hw = l * cr + w * al, lo = road === o.to ? Math.min(P.lat - hw, c.arc.y - w) : P.lat - hw, hi = P.lat + hw, hl = l * al + w * cr, top = P.s + hl, low = Math.min(P.s - hl, road === o.to && c.u < 1.7 ? o.b - w - 0.8 : 1e9); /* on its way it still swings back to the middle of the opening */ if (lo < p.w / 2) G.push({ road, c, s: (top + low) / 2, hl: (top - low) / 2, lo, hi, rear: P.s - hl, side: P.lat - hw, v: road === o.to && b.c * p.dx + b.s * p.dz > 0.7 ? c.v : 0 }); } }
  }
  /** metres from vehicle c to the one that lies across; 1e9 when it is not in the way. Who is already past the start of the free space goes on, and minds only the body itself */
  gapTo(c, g, pad) { const w = c.size[0] / 2 + pad, front = c.s + c.size[2] / 2, inside = front > g.s - g.hl + 0.1; if (g.road !== c.road || g.c === c || g.s <= c.s || c.lat - w >= g.hi || c.lat + w <= (inside ? g.side : g.lo)) return 1e9; return (inside ? g.rear : g.s - g.hl) - front; }
  /** now and then somebody on the way to an opening near the rider decides to turn round there */
  choose() {
    for (const o of this.gaps) {
      if (o.who && (o.who.gap !== o && o.who.loop !== o || this.lists[o.from].indexOf(o.who) < 0 && !o.who.loop)) o.who = null; if (o.who || this.t < o.next || Math.abs(this.me[o.from].s - o.a) > 260) continue;
      const L = this.lists[o.from].filter(c => !c.kind.big && !c.fixed && !c.loop && !c.halt && !c.flip && c.stopAt == null && !(c.dwell > 0) && !(c.hazard > 0) && o.a - c.s > 90 && o.a - c.s < 210); if (!L.length) { o.next = this.t + 2; continue; }
      const c = L[Math.floor(this.rnd() * L.length) % L.length]; c.gap = o; c.waited = 0; o.who = c; o.next = this.t + this.rnd(25, 60) * (this.level === 'quiet' ? 2 : 1);
    }
  }
  /** the mix of vehicles: only those with a model, by day or by night; the city and the lake road differ */
  use(ids, night) {
    this.ids = ids; this.night = night; this.mix = [false, true].map(lake => { const kinds = Object.entries(mixFor(lake, night)).filter(([id]) => !ids || ids.includes(id)).map(([id, k]) => ({ id, ...k, size: this.sizes[id] ?? k.size })); return { kinds, total: kinds.reduce((a, k) => a + k.share, 0), dens: dayDensity[lake ? (night ? 'lakeNight' : 'lakeGolden') : night ? 'night' : 'golden'] / dayDensity.golden }; }); this.kinds = this.mix[0].kinds;
  }
  /** is this place on the lake road, north of Faizabad? */
  lake(road, s) { return road > 1 ? false : road ? s < 11175 : s > 10363; }
  /** free speed of a kind. The numbers of mix.js are averages in traffic; on a free road cars go faster, so they pass the rider's 70, which does 60 with ease. Bikes and rickshaws keep it company */
  pace(k, lake) { return k.v * LEVELS[this.level].pace * (k.bike ? (k.v > 12.5 ? 1.2 : 1.05) : k.big || k.v < 10 ? 1.05 : lake ? 1.2 : 1.65); }
  rnd(a = 0, b = 1) { this.seed = (Math.imul(this.seed, 1664525) + 1013904223) >>> 0; return a + this.seed / 4294967296 * (b - a); }
  pick(lake = false) { const M = this.mix[+lake]; let r = this.rnd() * M.total; for (const k of M.kinds) if ((r -= k.share) < 0) return k; return M.kinds[0]; }
  static lane(p, i) { return -p.w / 2 + 0.25 + (p.w - 0.5) / p.lanes * (clamp(i, 0, p.lanes - 1) + 0.5); }
  home(c, p) { return Drivers.lane(p, Math.round(c.like * (p.lanes - 1))); }
  /** where on each road the rider is; found again from scratch after a jump */
  locate(x, z, v, heading, jump = false, y = null) {
    this.rider.x = x; this.rider.z = z; this.rider.v = v; this.rider.gx = v * Math.cos(heading); this.rider.gz = v * Math.sin(heading);
    for (let i = 0; i < this.roads.length; i++) { const R = this.roads[i], m = this.me[i], p = this.p; if (jump) m.s = R.nearest(x, z).s; for (let k = 0; k < 3; k++) { R.at(m.s, p); m.s = clamp(m.s + (x - p.x) * p.dx + (z - p.z) * p.dz, 0, R.length - 1); } R.at(m.s, p); m.lat = (x - p.x) * p.rx + (z - p.z) * p.rz; m.along = Math.cos(heading) * p.dx + Math.sin(heading) * p.dz; m.v = v * m.along; if (jump) m.face = m.along < 0 ? -1 : 1; else if (Math.abs(m.along) > 0.3) m.face = Math.sign(m.along); { const a = Math.min(1, Math.abs(m.along)), q = Math.sqrt(1 - a * a); m.hl = 1.05 * a + 0.43 * q; m.hw = 0.43 * a + 1.05 * q; } /* a bike across the road takes more of its width */ const near = Math.hypot(x - p.x, z - p.z); m.on = Math.abs(m.lat) < p.w / 2 + 0.8 && near < p.w && (y === null || Math.abs(p.y - y) < 2.4); /* not from the road above or below */
      // a bike that goes across: the strip it covers in the next moment is taken already, also while it still comes out of an opening
      const side = v * (Math.cos(heading) * p.rx + Math.sin(heading) * p.rz), go = Math.abs(m.along) < 0.9 ? side * 1.4 : 0; m.lo = m.lat - m.hw + Math.min(0, go); m.hi = m.lat + m.hw + Math.max(0, go); m.seen = m.on || (go !== 0 && near < 14 && (y === null || Math.abs(p.y - y) < 2.4) && m.hi > -p.w / 2 && m.lo < p.w / 2); }
    const a = Math.abs(this.me[0].lat), b = Math.abs(this.me[1].lat); if (a < b - 1.5) this.main = 0; else if (b < a - 1.5) this.main = 1; else if (this.main > 1) this.main = this.roads[this.main].way.side;
    for (const f of this.fork.list) if (this.me[f.road].on && !this.me[f.main].on) this.main = f.road;
  }
  /** road coordinates of a place in the world, looking from place s on */
  where(road, x, z, s) { const R = this.roads[road], p = this.p; for (let k = 0; k < 3; k++) { R.at(s, p); s = clamp(s + (x - p.x) * p.dx + (z - p.z) * p.dz, 0, R.length - 1); } R.at(s, p); return { s, lat: (x - p.x) * p.rx + (z - p.z) * p.rz, w: p.w }; }
  remove(c) { const L = this.lists[c.road], i = L.indexOf(c), j = this.cars.indexOf(c); if (i >= 0) L.splice(i, 1); if (j >= 0) { this.cars.splice(j, 1); this.gone?.(c); } }
  /** another level: everything further than d from the rider is laid out anew */
  refill(d) { for (const c of this.cars.slice()) if (Math.abs(c.s - this.me[c.road].s) > d || !this.me[c.road].on && c.road !== this.main) this.remove(c); this.keep = d; this.fresh = true; this.edge = this.roads.map(() => ({})); }
  reset() { for (const c of this.cars.slice()) this.remove(c); this.keep = 0; this.lists = this.roads.map(() => []); this.edge = this.roads.map(() => ({})); this.fresh = true; for (const f of this.fork.list) f.live = false; }

  // ---- coming and going, always far from the rider ----
  /** a new vehicle; null when there is no safe place for it */
  add(road, s, kind = this.pick(this.lake(road, s)), lat = null, v = null) {
    const R = this.roads[road]; if (!kind || s < this.lim[road][0] || s > this.lim[road][1]) return null; const p = R.at(s, this.p), k = kind, v0 = this.pace(k, this.lake(road, s)) * this.rnd(0.88, 1.16), pref = k.like + this.rnd(-0.3, 0.3), like = v0 < 15 ? clamp(pref, 0, 0.45) : clamp(pref, k.bike ? 0.2 : 0.5, 1); /* slow ones keep left, so the lane beside the median stays open for cars */
    const c = { id: this.id++, kind: k, bike: !!k.bike, size: k.size, road, s, ps: s, lat: 0, plat: 0, aim: 0, latV: 0, yaw: 0, li: 0, hf: k.size[0] / 2, v0, v: 0, acc: 0, like, off: this.rnd(-0.22, 0.22) * (k.big ? 0.3 : 1), phase: this.rnd(0, 6.28), think: this.rnd(0.2, 1), ind: 0, turnT: 0, want: null, still: 0, slow: 0, stopAt: null, dwell: 0, age: 0, hazard: 0, halt: false, hit: 0, braking: false, trip: this.rnd(150, 900), yieldT: 0, cd: 0, fixed: false, flip: false };
    const L = this.lists[road], places = lat != null ? [lat] : [this.home(c, p) + c.off, ...[0, 1, 2].slice(0, p.lanes).map(i => Drivers.lane(p, i) + c.off)]; let ok = false;
    for (const l of places) { c.lat = clamp(l, -p.w / 2 + k.size[0] / 2 + 0.3, p.w / 2 - k.size[0] / 2 - (this.free && road === this.main ? 3 : 0.3)); if (lat != null || (!L.some(o => Math.abs(o.s - s) < (o.size[2] + k.size[2]) / 2 + 5 && Math.abs(o.lat - c.lat) < (o.size[0] + k.size[0]) / 2 + 0.4) && this.open(c, c.lat))) { ok = true; break; } } if (!ok) return null;
    c.plat = c.aim = c.lat; let lead = null; for (const o of L) if (o.s > s && o.s - s < 60 && Math.abs(o.lat - c.lat) < (o.size[0] + k.size[0]) / 2 + 0.3 && (!lead || o.s < lead.s)) lead = o; c.v = v ?? Math.min(c.v0, lead ? lead.v : 99);
    for (const o of this.loops) if (o.near && o.from === road && s < o.a) c.v = Math.min(c.v, Math.sqrt(6 * Math.max(0.5, o.a - LINE - 2 - s))); // slow enough to stop before the end
    this.route(c); L.push(c); this.cars.push(c); return c;
  }
  /** picks the next bus stop, or a passenger at the kerb */
  route(c) { c.stopAt = null; c.letT ??= 0; if (c.kind.bus && this.rnd() < c.kind.bus) { const S = (this.stops[c.road] ?? []).filter(s => s > c.s + 70); if (S.length) c.stopAt = S[0] + this.rnd(-3, 3) - c.size[2] / 2; } }
  between([a, b]) { return this.rnd(a, b) / 1; }
  /** metres to the next vehicle at an edge: short inside a group, long after it */
  gapFor(e) { const L = LEVELS[this.level]; if (!(e.left > 0)) { e.left = Math.round(this.between(L.group)); return (e.gap = this.between(L.gap) / (this.thin * (e.dens ?? 1))); } e.left--; return (e.gap = this.between(L.head)); }
  flow() {
    if (this.staged || !this.mix[0].kinds.length) return; const first = this.fresh !== false; this.fresh = false; if (first) this.filled = this.t;
    for (const o of this.loops) o.near = Math.min(Math.abs(this.me[o.from].s - o.a), Math.abs(this.me[o.to].s - o.b)) < 200;
    for (const road of [0, 1]) {
      const m = this.me[road], L = this.lists[road], own = road === this.main, up = m.face > 0, lo = m.s - (up ? BEHIND : AHEAD), hi = m.s + (up ? AHEAD : BEHIND), E = this.edge[road], out = this.loops.find(o => o.near && o.from === road), into = this.loops.find(o => o.near && o.to === road), first0 = into ? into.b + 14 : this.lim[road][0], last0 = out ? out.a - 24 : this.lim[road][1]; E.a ??= {}; E.b ??= {}; E.a.dens = E.b.dens = this.mix[+this.lake(road, m.s)].dens;
      for (let i = L.length - 1; i >= 0; i--) { const c = L[i]; if (c.loop) continue; if (c.s < lo - 45 || c.s > hi + 45 || c.s > (out ? out.a + 6 : last0 + 2) || c.s < (into ? into.b - 6 : first0 - 3)) this.remove(c); }
      const dens = own ? 0.82 : 1.25; // the other side is a little calmer
      if (first) { for (let s = Math.max(first0, lo); s < Math.min(hi, last0); s += this.gapFor(E.a) * dens) if (!own || Math.abs(s - m.s) > Math.max(16, this.keep ?? 0)) { const c = this.add(road, s); if (c) c.age = 9; } continue; }
      let min = 1e9, max = -1e9; for (const c of L) { const a = c.s - c.size[2] / 2, b = c.s + c.size[2] / 2; if (a < min) min = a; if (b > max) max = b; }
      const low = Math.max(first0, lo), high = Math.min(hi, last0);
      // the rider has turned round: the road that now lies ahead is empty beyond 200 m; it fills up at once, far away
      const flip = m.was !== undefined && m.was !== m.face; m.was = m.face; if (flip && L.length && min - low > 130) for (let s = low + 4; s < min - 30; s += this.gapFor(E.a) * dens) if (m.s - s > 190) this.add(road, s); if (flip && L.length && high - max > 130) for (let s = high - 4; s > max + 30; s -= this.gapFor(E.b) * dens) if (s - m.s > 190) this.add(road, s);
      E.a.gap ??= this.gapFor(E.a); E.b.gap ??= this.gapFor(E.b);
      // from behind only those come in who are quick enough to stay
      if (min - low > E.a.gap * dens && !(into && low === first0)) { const k = this.pick(this.lake(road, low)); if (!own || !up || this.pace(k, this.lake(road, low)) * 0.95 > m.v || lo < first0) { if (this.add(road, low, k)) this.gapFor(E.a); } }
      if (high - max > E.b.gap * dens && hi < last0 && !out) { const k = this.pick(this.lake(road, high)); if (this.add(road, high, k)) this.gapFor(E.b); }
    }
  }

  // ---- the free width of the road ----
  /** widest free strip across the road beside place (s, lat, size), when a vehicle stood at lat there */
  open(c, lat, ahead = 0) {
    const p = this.roads[c.road].at(c.s + ahead, this.q); if (p.lanes === 1) return true; const hw = p.w / 2, T = (this.row ??= []); T.length = 0; T.push(lat - c.size[0] / 2, lat + c.size[0] / 2); for (const o of this.lists[c.road]) if (o !== c && Math.abs(o.s - c.s - ahead) < (o.size[2] + c.size[2]) / 2 + 2.5) T.push(Math.min(o.lat, o.aim) - o.size[0] / 2, Math.max(o.lat, o.aim) + o.size[0] / 2);
    return this.widest(T, hw) >= WAY;
  }
  widest(T, hw) { let best = 0, x = -hw + 0.05; for (;;) { let next = hw - 0.05, jump = x; for (let i = 0; i < T.length; i += 2) { if (T[i] <= x + 1e-6 && T[i + 1] > jump) jump = T[i + 1]; } if (jump > x) { x = jump; if (x >= hw - 0.05) break; continue; } for (let i = 0; i < T.length; i += 2) if (T[i] > x && T[i] < next) next = T[i]; if (next - x > best) best = next - x; if (next >= hw - 0.05) break; x = next; } return best; }

  // ---- one step ----
  step(dt) {
    this.t += dt; this.flow(); if (!this.staged && !this.free && (this.pickT = (this.pickT ?? 0) - dt) < 0) { this.pickT = 1; this.choose(); } this.fork.step(); this.across(); this.fork.ghosts(this.ghosts);
    for (let road = 0; road < this.roads.length; road++) { const L = this.lists[road]; L.sort((a, b) => a.s - b.s); for (let i = 0; i < L.length; i++) { const c = L[i]; c.li = i; c.hf = this.half(c); } for (let i = L.length - 1; i >= 0; i--) if (!L[i].loop) this.drive(L[i], i, L, dt); }
    for (const c of this.cars) if (!c.loop) this.move(c, dt); for (const c of this.cars) if (c.loop) this.around(c, dt);
  }
  // ---- round through the opening at a closed end ----
  /** the way round from line x of the road that ends, at place s, to a line of the other road: half an ellipse */
  arc(o, x, s, k) { const r0 = k.kind.big ? 6 : k.bike ? 2.6 : 4.3, y = clamp(Math.min(x, o.wide - x - 2 * r0), -o.wb / 2 + k.size[0] / 2 + 0.35, o.wb / 2 - k.size[0] / 2 - 0.35), r = (o.wide - x - y) / 2, A = this.roads[o.from].at(s, this.q), dx = A.dx, dz = A.dz, x0 = A.x + A.rx * x, z0 = A.z + A.rz * x, f = o.a - s, B = this.roads[o.to].at(o.b + f, this.q), x1 = B.x + B.rx * y, z1 = B.z + B.rz * y; return { y, r: Math.hypot(x1 - x0, z1 - z0) / 2, f, X: (x0 + x1) / 2, Z: (z0 + z1) / 2, ax: (x0 - x1) / 2, az: (z0 - z1) / 2, fx: dx * f, fz: dz * f }; }
  /** place and direction at u (0 to pi); beyond the end it goes straight on by m metres */
  point(g, u, out, m = 0) { const c = Math.cos(u), s = Math.sin(u), x = g.fx * c - g.ax * s, z = g.fz * c - g.az * s, d = Math.hypot(x, z) || 1; out.x = g.X + g.ax * c + g.fx * s; out.z = g.Z + g.az * c + g.fz * s; out.c = x / d; out.s = z / d; out.d = d; out.x += out.c * m; out.z += out.s * m; return out; }
  /** the ground a vehicle stands on */
  body(c, out) { const p = this.roads[c.road].at(c.s, this.q), h = p.a + c.yaw; out.x = p.x + p.rx * c.lat; out.z = p.z + p.rz * c.lat; out.c = Math.cos(h); out.s = Math.sin(h); return out; }
  /** do two bodies come closer than pad? a, b: {x, z, c, s}; la, wa: half length and width */
  touch(a, la, wa, b, lb, wb, pad) { const dx = b.x - a.x, dz = b.z - a.z, cc = Math.abs(a.c * b.c + a.s * b.s), ss = Math.abs(a.c * b.s - a.s * b.c); return Math.abs(dx * a.c + dz * a.s) < la + pad + lb * cc + wb * ss && Math.abs(-dx * a.s + dz * a.c) < wa + pad + lb * ss + wb * cc && Math.abs(dx * b.c + dz * b.s) < lb + pad + la * cc + wa * ss && Math.abs(-dx * b.s + dz * b.c) < wb + pad + la * ss + wa * cc; }
  /** room to start: the whole way round is played forward against everybody near, and the rider is not in the way */
  canTurn(c, o, g) {
    const near = this.near ??= [], me = this.b0 ??= {}, a = this.b1 ??= {}, la = c.size[2] / 2, wa = c.size[0] / 2, top = Math.min(5, Math.sqrt(2.2 * g.r)); near.length = 0; const op = o.open; if (op && this.comes(o)) return false;
    for (const q of this.cars) if (q !== c && (q.loop === o || (q.road === o.from ? op ? q.s > o.a - 80 && q.s < o.a + 26 : q.s > o.a - 26 : q.s < o.b + 34 && (!op || q.s > o.b - 200)))) { if (op) { q.pad = 0.25; q.uu = q.u; q.vv = q.v; q.on = 0; near.push(q); continue; } if (!q.loop && q.still > 6 && q.still > c.still && this.t - q.needs < 0.5) return false; /* it needs an empty turn to roll on */ if (!q.loop && q.past && q.v > 0.05 && q.road === o.from) return false; /* it rolls on just now */ if (!q.loop && q.road === o.from && q.still > c.still + 5 && q.s > o.a - 13 && !(this.t - c.pass < 2)) return false; /* who waits longer goes first */ near.push(q); this.point(g, 0, me); this.body(q, a); if (this.touch(me, la, wa, a, q.size[2] / 2, q.size[0] / 2, 0.16)) { q.pass = c.needs = this.t; return false; } /* shoulder to shoulder: the tail would swing into it */ q.pad = this.touch(me, la, wa, a, q.size[2] / 2, q.size[0] / 2, 0.3) ? 0.12 : 0.3; q.uu = q.u; q.vv = q.v; q.on = 0; }
    if (this.meets(c, g, 0, Math.PI, this.rider.v > 0.5 ? 2.2 : 0.9)) return false; if (this.rider.v > 1) for (const soon of [1.2, 2.4]) if (this.meets(c, g, 0, Math.PI, 1, soon)) return false; if (!near.length) return true;
    let u = 0, v = c.v; for (let t = 0; t < 14 && u < Math.PI; t += 0.2) { v = Math.min(top, v + 0.32); this.point(g, u, me); for (const q of near) { let more = 0; if (q.loop) { const h = q.arc; this.point(h, q.uu, a, q.on); q.vv = Math.min(5, Math.sqrt(2.2 * h.r), q.vv + 0.32); if (q.uu < Math.PI) q.uu = Math.min(Math.PI, q.uu + q.vv * 0.2 / a.d); else q.on += q.vv * 0.2; } else { this.body(q, a); if (q.road === o.to || op) { a.x += a.c * q.v * t; a.z += a.s * q.v * t; } if (op && q.road === o.to) more = q.v * (0.5 + 0.08 * t); /* more than a second in front of it stays free too */ a.x += a.c * more; a.z += a.s * more; } if (this.touch(me, la, wa, a, q.size[2] / 2 + more, q.size[0] / 2, q.pad)) { if (!q.loop && q.road === o.from) q.pass = this.t; /* it stands in the way: it may go first */ return false; } } u += v * 0.2 / me.d; }
    return true;
  }
  /** does the rider come along the other road, near enough to be cut off by a vehicle that turns out of opening o? */
  comes(o) { const m = this.me[o.to], d = o.b - m.s; return !!m.on && (m.face < 0 ? d < 15 && d > -90 && m.v < -1 : d > -14 && d < 14 + (m.v > 1 ? Math.max(m.v, 9) * 7 : 0)); }
  /** does the rider stand or ride within pad metres of this part of the way round? */
  meets(c, g, u0, u1, pad, soon = 0) { const p = this.pp ??= {}, R = this.rider, X = R.x + (R.gx ?? 0) * soon, Z = R.z + (R.gz ?? 0) * soon; for (let u = u0; u <= u1; u += 0.1) { this.point(g, u, p); const dx = X - p.x, dz = Z - p.z; if (Math.abs(dx * p.c + dz * p.s) < c.size[2] / 2 * 0.7 + 1 + pad && Math.abs(-dx * p.s + dz * p.c) < c.size[0] / 2 + 0.7 + pad) return true; } return false; }
  around(c, dt) {
    const o = c.loop, g = c.arc, a = this.point(g, c.u, this.pa ??= {}), top = Math.min(5, Math.sqrt(2.2 * g.r)), on = c.u + (0.8 + c.v * 0.7) / a.d; let stop = this.meets(c, g, on, on + 0.05, 0.3); if (this.rider.v > 1) for (let t = 0.3; t < 1.3 && !stop; t += 0.3) stop = this.meets(c, g, on, on + 0.05, 0.3, t); c.age += dt;
    // the plan at the start was free; this is only for somebody who stopped or came in later. Both are looked at a moment ahead
    const far = 0.3 + c.v * c.v / 14, n = this.point(g, Math.min(Math.PI, c.u + far / a.d), this.pb ??= {}), b = this.b1 ??= {}, soon = far / Math.max(c.v, 2); if (!stop) for (const q of this.cars) if (q !== c && !(q.loop && q.u < c.u) && (q.loop === o || q.road === o.to && q.s < o.b + 30)) { this.body(q, b); b.x += b.c * q.v * soon; b.z += b.s * q.v * soon; if (this.touch(n, c.size[2] / 2, c.size[0] / 2, b, q.size[2] / 2, q.size[0] / 2, 0.1)) { stop = true; break; } }
    c.v = stop ? Math.max(0, c.v - 7 * dt) : c.v > top ? Math.max(top, c.v - 3 * dt) : Math.min(top, c.v + 1.6 * dt); c.braking = stop; c.still = 0; c.ind = 1;
    if (stop && c.v < 0.1) { c.wait = (c.wait ?? 0) + dt; if (c.wait > 2.5 && this.t - this.lastTap > 4) { c.wait = 0; this.lastTap = this.t; this.onTap?.(c); } }
    const ax = a.x, az = a.z; c.u = Math.min(Math.PI, c.u + c.v * dt / a.d); const z = this.point(g, c.u, this.pb ??= {});
    if (c.road === o.from && c.u > Math.PI / 2) { const L = this.lists[o.from]; L.splice(L.indexOf(c), 1); this.lists[o.to].push(c); c.road = o.to; c.s = o.b; }
    const bx = z.x, bz = z.z, h = Math.atan2(z.s, z.c), P = this.where(c.road, ax, az, c.s); c.ps = P.s; c.plat = P.lat; const Q = this.where(c.road, bx, bz, P.s); c.s = Q.s; c.lat = Q.lat; c.yaw = h - this.roads[c.road].at(c.s, this.q).a; c.yaw -= 2 * Math.PI * Math.round(c.yaw / (2 * Math.PI)); c.latV = 0;
    if (c.u >= Math.PI) { c.loop = c.arc = null; c.aim = c.lat; c.want = null; c.ind = 0; c.think = 2; this.route(c); if (c.stopAt != null && c.stopAt - c.s < 60) c.stopAt = null; }
  }
  side(c) { return c.bike ? 0.24 : 0.32; }
  /** half the width a vehicle needs, turned as it is */
  half(o) { return o.size[0] / 2 + o.size[2] / 2 * (o.loop ? Math.abs(Math.sin(o.yaw)) : Math.abs(o.yaw)); }
  drive(c, i, L, dt) {
    const R = this.roads[c.road], p = R.at(c.s, this.p), hw = p.w / 2, m = this.me[c.road], w = c.size[0] / 2, l = c.size[2] / 2, sd = this.side(c); c.age += dt; c.think -= dt; c.yieldT -= dt; c.hit -= dt; if (c.hazard > 0) c.hazard -= dt;
    if (c.flip) { c.acc = c.halt ? -7 : 0; c.braking = !!c.halt; return; }
    // the way ahead
    const T = c.bike ? 0.65 : 1.0, s0 = c.bike ? 1.1 : 1.9, B = 2.4, A = c.kind.big ? 0.9 : c.bike ? 2.0 : 1.5; let v0 = c.road > 1 ? this.fork.yields(c, c.v0) : c.v0; const bend = Math.abs(R.at(c.s + 8 + c.v, this.q).k); if (bend > 1e-3) v0 = Math.min(v0, Math.sqrt(2.6 / bend)); if (c.yieldT > 0) v0 = Math.min(v0, Math.max(c.v0 * 0.3, c.yieldV));
    let a = A * (1 - (c.v / Math.max(v0, 0.5)) ** 4), room = 1e9, lead = null; const out = Math.abs(c.aim - c.lat) > 0.12 && !c.barred, far = c.bike ? 2.2 : c.kind.big ? 7.5 : 4.4; // behind something that stands: room to steer out
    const follow = (gap, v, s1 = s0) => { const want = s1 + Math.max(0, c.v * T + c.v * (c.v - v) / (2 * Math.sqrt(A * B))), k = A * (1 - (c.v / Math.max(v0, 0.5)) ** 4 - (want / Math.max(gap, 0.3)) ** 2); if (k < a) a = k; if (gap < room) room = gap; };
    for (let j = i + 1; j < L.length; j++) { const o = L[j], gap = o.s - c.s - l - o.size[2] / 2; if (gap > 85) break; if (gap < -0.2 && o.s - c.s < l) { /* beside */ } const reach = w + o.hf + sd; if (Math.abs(o.lat - c.lat) < reach || (Math.abs(c.aim - c.lat) > 0.3 && Math.abs(o.lat - c.aim) < reach && gap < 14)) { if (gap > -l) { follow(gap, o.v, out ? 0.7 : o.dwell > 0 || o.halt ? far : s0); if (!lead || gap < lead.gap) lead = { gap, v: o.v, o }; } } }
    if (m.seen && m.s > c.s) { const gap = m.s - c.s - l - m.hl, side = Math.max(m.lo - c.lat, c.lat - m.hi) - w; if (c.still > 2.5 && side > 0.12 && gap < 6) c.creep = 5; c.creep = Math.max(0, (c.creep ?? 0) - dt); if (c.creep > 0) v0 = Math.min(v0, 1.6); /* both stand and there is just room: past the rider at walking pace */ if (gap < 85 && gap > -1.5 && side < (c.creep > 0 ? 0.12 : 0.4)) { follow(m.v < -1 ? gap + m.v * 0.6 : gap, m.v, out ? 0.7 : m.face < 0 ? 5 : m.v < 1 ? far : s0); if (!lead || gap < lead.gap) lead = { gap, v: m.v, me: true }; }
      // somebody comes the wrong way: lights, horn, slower, and over to the free side
      if (m.face < 0 && gap < 70 && gap > -2 && side < 1.6) { if (gap < 40) { const top = side < 0.5 ? 3 : 6.5; if (c.v > top) a = Math.min(a, clamp((top - c.v) * 0.9, -4.5, 0)); } if (!c.warned && gap < 58) { c.warned = true; c.flash = 1.3; c.think = Math.min(c.think, 0.15); if (this.t - this.lastTap > 1.1) { this.lastTap = this.t; this.onTap?.(c, true); } } } }
    if (m.s < c.s) c.warned = false; c.flash = Math.max(0, (c.flash ?? 0) - dt); if (lead?.me && c.v < 0.4) { c.wait = (c.wait ?? 0) + dt; if (c.wait > 3.5 && this.t - this.lastTap > 4) { c.wait = 0; this.lastTap = this.t; this.onTap?.(c); } } else c.wait = 0;
    // the road ends: up to the start of the half circle, and round when it is free
    let end = false; for (const o of this.loops) if (o.near && o.from === c.road && c.s > o.a - 90 && c.s < o.a - 3 && !c.fixed) { const d = o.a - (c.past ? LINE - 5.5 : LINE) - c.s; if (d > 20) c.past = false; else if (d < 1 && !c.past && c.still > 2.5 && !this.cars.some(q => q.loop === o && q.u < 1.4) && !L.some(q => q !== c && q.s > c.s - 5 && (q.lat > c.lat && q.lat < c.lat + 2.4 || q.s > c.s + 1 && Math.abs(q.lat - c.lat) < 1.9))) c.past = true; /* shoulder to shoulder: the one nearest to the opening goes on a little and then round */ if (c.stopAt != null && c.dwell <= 0) c.stopAt = null; if (d < 45) { c.ind = 1; end = true; if (d > 6 && c.want == null) c.aim = Drivers.lane(p, Math.round(((c.lat + hw - 0.25) / (p.w - 0.5)) * p.lanes - 0.5)); } if (d < 1 && c.v < 6) { const g = this.arc(o, c.lat, c.s, c); if (this.canTurn(c, o, g)) { c.loop = o; c.arc = g; c.u = 0; c.want = null; return; } } follow(Math.max(0.05, d + 1.5), 0); if (d > 1.5) v0 = Math.min(v0, 4 + d * 0.25); }
    for (const g of this.ghosts) { const gap = this.gapTo(c, g, sd); if (gap < 85 && gap > -l) { follow(gap, g.v); if (gap < (g.flow ? Math.max(0, c.v - g.v) ** 2 / 9 + 0.4 : c.v * c.v / 9 + 2)) a = Math.min(a, -6); } }
    // an ordinary opening: over to the median lane with the indicator on, wait for a gap, and round. Nobody waits for ever
    if (c.gap) {
      const o = c.gap, d = o.a - this.line(c, o) - c.s, x = hw - w - 0.35; if (o.from !== c.road || c.halt || c.hit > 0 || d < -1.5 || (d < 14 && c.lat < x - 1.2) || c.waited > 14) { c.gap = null; c.ind = 0; c.think = 0.3; }
      else if (d < 140) {
        end = true; c.ind = 1; c.stopAt = null; if (c.want == null && Math.abs(c.aim - c.lat) < 0.5 && x - c.aim > 0.15) { c.want = Math.min(x, c.lat + (p.w - 0.5) / p.lanes); c.turnT = 0.8; }
        if (d < 60) { follow(Math.max(0.05, d + 1.5), 0); if (d > 1.5) v0 = Math.min(v0, 4 + d * 0.25); }
        if (d < 1 && c.v < 3) { c.waited += dt; const g = this.arc(o, c.lat, c.s, c); if (c.lat > x - 0.6 && this.canTurn(c, o, g)) { c.loop = o; c.arc = g; c.u = 0; c.want = c.gap = null; return; } }
      }
    }
    for (const b of this.blocks) if (b.road === c.road) { const gap = b.s - c.s - l - 1.6; if (gap < 80 && gap > -2 && Math.abs(b.lat - c.lat) < w + 1.1) { follow(Math.max(gap, 0.1), 0); if (gap < c.v * c.v / 9 + 3) a = Math.min(a, -8); } }
    c.noLet = (c.noLet ?? 0) - dt; if (c.letT > 0) { c.letT -= dt; c.gave = c.v < 0.5 ? (c.gave ?? 0) + dt : 0; if (c.gave > 5) { c.gave = c.letT = 0; c.noLet = 12; } /* polite, but not for ever */ const o = c.letIn, gap = o.s - c.s - l - o.size[2] / 2; if (o.road === c.road && gap > 1) follow(gap, o.v, 3.4); } // lets somebody in
    // bus stops and passengers at the kerb
    c.trip -= c.v * dt; if (c.stopAt == null && c.trip < 0) { c.trip = this.rnd(350, 1200); if (this.rnd() < (c.kind.stop ?? 0) && p.kind === 'road' && R.at(c.s + 60, this.q).kind === 'road') c.stopAt = c.s + 48 + c.v * 1.2; }
    let kerb = false; if (c.stopAt != null) { const d = c.stopAt - c.s; const off = c.lat + hw - w - 0.3; if (d < -6 || (d < 5 && off > 0.8 && c.dwell <= 0)) { this.route(c); if (c.stopAt != null && c.stopAt - c.s < 60) c.stopAt = null; c.ind = 0; } /* never stops in the middle of the road */ else if (d < 80) { kerb = true; if (c.dwell <= 0) { if (off < 0.8 || d < 25) follow(Math.max(0.35, d + 1.9), 0); if (c.v < 0.35 && off < 0.8 && (d < 16 || c.still > 1.5)) c.dwell = this.rnd(c.kind.bus ? 5 : 3.5, c.kind.bus ? 11 : 8); } else { c.dwell -= dt; a = -6; if (c.dwell <= 0) { this.route(c); if (c.stopAt != null && c.stopAt - c.s < 60) c.stopAt = null; c.think = 0.1; kerb = false; } } } }
    if (c.halt) a = -7; if (c.hit > 0) a = Math.min(a, -2.5); a = clamp(a, -8.5, A); c.acc = a; c.braking = a < -0.9 || c.v < 0.25; c.room = room; c.still = c.v < 0.3 && c.dwell <= 0 && !c.halt ? c.still + dt : 0;
    // slow behind somebody: a light tap on the horn now and then
    c.slow = lead && lead.gap < 9 && c.v < c.v0 * 0.8 && c.v > 0.4 ? c.slow + dt : 0; if (c.slow > 1.6 && this.t - this.lastTap > 8 && this.rnd() < dt * 0.25) { this.lastTap = this.t; c.slow = 0; this.onTap?.(c); }
    if (c.think < 0 && !end && !c.fixed && !(c.cd > 50)) { c.think = this.rnd(0.35, 0.8) * (c.bike ? 0.7 : 1); this.decide(c, i, L, p, lead, kerb); }
    if (c.want != null) { c.turnT -= dt; if (c.turnT <= 0) { if (this.safe(c, c.want, i, L)) { c.aim = c.want; c.want = null; } else if (c.turnT < (c.v < 3 ? -9 : -2.5)) { c.want = null; c.ind = 0; } else if (c.v < 3) this.ask(c, i, L); } }
    if (c.v < 1.5 && c.dwell <= 0 && Math.abs(c.aim - c.lat) > 0.4) this.ask(c, i, L, c.aim);
    // no room beside: give the move up instead of blocking everybody
    c.held = (c.barred || (c.v < 0.5 && !c.halt)) && Math.abs(c.aim - c.lat) > 0.45 && c.dwell <= 0 ? (c.held ?? 0) + dt : 0; if (c.held > (kerb ? 4 : c.barred ? 1.1 : 7)) { c.aim = c.lat; c.want = null; c.held = 0; c.ind = 0; c.think = 1.5; if (kerb) c.stopAt = null; }
    if (c.want == null && Math.abs(c.aim - c.lat) < 0.35 && !kerb && !end) c.ind = 0;
  }
  /** somebody who stands behind an obstacle and wants out: the next one coming on that line slows down for them */
  ask(c, i, L, line = c.want) { for (let j = i - 1; j >= 0 && c.s - L[j].s < 45; j--) { const o = L[j], gap = c.s - o.s - (c.size[2] + o.size[2]) / 2; if (Math.abs(o.lat - line) > (c.size[0] + o.size[0]) / 2 + 0.4) continue; if (gap > 3 + o.v * o.v / 6 && !(o.noLet > 0)) { o.letIn = c; o.letT = 0.7; return; } } }
  /** is the strip from here to line x free, with time to spare for those behind? */
  safe(c, x, i, L) {
    const w = c.size[0] / 2, l = c.size[2] / 2, lo = Math.min(c.lat, x) - w - this.side(c), hi = Math.max(c.lat, x) + w + this.side(c), m = this.me[c.road]; const test = (s, lat, ow, ol, v, bike) => { if (lat + ow < lo || lat - ow > hi) return true; if ((x - c.lat) * (lat - c.lat) < 0 && Math.abs(lat - c.lat) > (w + ow) * 0.6) return true; /* away from it */ if (Math.abs(lat - c.lat) < w + ow && Math.abs(lat - x) < w + ow && s > c.s) return true; const d = s - c.s, g = Math.abs(d) - l - ol; if (d < 0 && g > 0.3 && Math.abs(lat - c.lat) < w + ow && v < c.v + 1.5) return true; /* already queues behind us */ return d > 0 ? g > (c.v < 3 ? 0.3 : 1.2) + Math.max(0, c.v - v) * 1.5 : g > (v < 2 || (c.still > 8 && v < 5) ? 0.6 : bike ? 1.4 : 2.4) + Math.max(0, v - c.v) * 2.0; };
    for (let j = i + 1; j < L.length && L[j].s - c.s < 45; j++) { const o = L[j]; if (!test(o.s, o.lat, o.size[0] / 2, o.size[2] / 2, o.v, o.bike) || !test(o.s, o.aim, o.size[0] / 2, o.size[2] / 2, o.v, o.bike)) return false; } for (let j = i - 1; j >= 0 && c.s - L[j].s < 55; j--) { const o = L[j]; if (!test(o.s, o.lat, o.size[0] / 2, o.size[2] / 2, o.v, o.bike) || !test(o.s, o.aim, o.size[0] / 2, o.size[2] / 2, o.v, o.bike)) return false; }
    for (const g of this.ghosts) if (g.flow && g.road === c.road && g.c !== c && g.lo < hi && g.hi > lo && !test(g.s, (g.lo + g.hi) / 2, (g.hi - g.lo) / 2, g.hl, g.v, false)) return false;
    if (m.on) { const d = m.s - c.s, g = Math.abs(d) - l - m.hl; if (m.lat + m.hw + 0.02 > lo - 0.25 && m.lat - m.hw - 0.02 < hi + 0.25 && !(d > 0 ? (m.face < 0 && Math.abs(m.lat - x) > w + m.hw + 0.4 && Math.abs(m.lat - x) > Math.abs(m.lat - c.lat)) || g > (Math.abs(m.lat - x) > w + m.hw + 0.4 && c.v < 3 ? 0.3 : 2) + Math.max(0, c.v - m.v) * 1.6 : g > 5 + Math.max(0, m.v - c.v) * 2.1)) return false; } return this.open(c, x) && this.open(c, x, 5);
  }
  /** how fast one could go on line x, looking 60 m ahead */
  speedOn(c, x, i, L) { const w = c.size[0] / 2, l = c.size[2] / 2, sd = this.side(c) + 0.14; /* a little more than drive() asks for */ let v = c.v0; const see = (gap, o) => { if (gap < 60) v = Math.min(v, Math.max(o, 0) + Math.max(0, gap - 4) * 0.22); }; for (let j = i + 1; j < L.length; j++) { const o = L[j], gap = o.s - c.s - l - o.size[2] / 2; if (gap > 60) break; if (gap > -l && Math.abs(o.lat - x) < w + o.size[0] / 2 + sd) see(gap, o.dwell > 0 || o.halt ? 0 : o.v); } const m = this.me[c.road]; if (m.on && m.s > c.s && Math.abs(m.lat - x) < w + m.hw + 0.55) see(m.s - c.s - l - 1, m.v); for (const b of this.blocks) if (b.road === c.road && b.s > c.s && Math.abs(b.lat - x) < w + 1.1) see(b.s - c.s - l - 1.6, 0); return v; }
  decide(c, i, L, p, lead, kerb) {
    const m = this.me[c.road], hw = p.w / 2, w = c.size[0] / 2, edge = hw - w - 0.3, next = this.roads[c.road].at(c.s + 12 + c.v * 1.5, this.q), lanes = Math.min(p.lanes, next.lanes), width = Math.min(p.w, next.w) / 2 - w - 0.3, right = this.free && c.road === this.main ? width - 2.7 : width, Z = this.fork.limits(c, c.s, p), put = x => clamp(clamp(x, -width, right), Math.min(Z.lo + w + 0.2, right), Math.max(Z.hi - w - 0.2, -width));
    if (kerb) { const x = Math.max(-edge, c.lat - (p.w - 0.5) / p.lanes * 1.35); c.ind = -1; if (Math.abs(c.aim - x) > 0.15 && c.want == null) { c.want = x; c.turnT = 0.7; } return; }
    // at a fork everybody keeps to one side of the line between both roads
    if (Z.on && Math.abs(put(c.aim) - c.aim) > 0.1) { if (c.want == null || Math.abs(put(c.want) - c.want) > 0.1) { c.want = put(c.aim); c.turnT = 0.25; c.ind = Math.sign(c.want - c.lat); } return; }
    // a row that closes the road opens again: the last one in it falls back
    if (!this.open(c, c.lat)) { let last = true, slow = c.v; for (const o of L) if (o !== c && Math.abs(o.s - c.s) < (o.size[2] + c.size[2]) / 2 + 2.5) { if (o.s < c.s && !o.bike) last = false; slow = Math.min(slow, o.v); } if (last || c.bike) { c.yieldT = 1.4; c.yieldV = slow - 2.2; } }
    const home = put(Drivers.lane({ w: Math.min(p.w, next.w), lanes }, Math.round(c.like * (lanes - 1))) + c.off + 0.12 * Math.sin(c.s * 0.017 + c.phase)), cost = x => c.v0 - this.speedOn(c, x, i, L) + Math.abs(x - home) * (c.bike && c.v0 > 15 ? 0.16 : 0.34) + Math.abs(x - c.aim) * 0.12, tries = [home]; for (let k = 0; k < lanes; k++) { const x = Drivers.lane({ w: Math.min(p.w, next.w), lanes }, k); tries.push(put(x + c.off)); if (c.bike) tries.push(put(x + (p.w - 0.5) / p.lanes / 2), put(x - (p.w - 0.5) / p.lanes / 2)); }
    let best = c.aim, bc = cost(put(c.aim)); const here = bc; if (Math.abs(c.aim - c.lat) > 0.6) return; /* one move after the other */ const step = (p.w - 0.5) / p.lanes * 1.35; if (m.on && m.s > c.s && (c.v < 3 ? m.s - c.s < 14 : m.face < 0 && m.s - c.s < 60)) for (const q of [-1, 1]) tries.push(put(m.lat + q * (w + m.hw + 0.75))); for (let x of tries) { if (Math.abs(x - c.lat) > step) x = put(c.lat + Math.sign(x - c.lat) * (p.w - 0.5) / p.lanes); /* one lane at a time */ const k = cost(x); if (k < bc - 1e-3 && (Math.abs(x - c.aim) < 0.05 || c.still > 1 || this.safe(c, x, i, L))) { bc = k; best = x; } }
    const move = Math.abs(best - c.aim); if (move < 0.05) return; if (move < 0.7) { if (c.want == null) c.aim = best; return; } if (here - bc < (c.bike ? 0.7 : 1.3) || c.want != null) return;
    c.want = best; c.turnT = c.bike ? 0.15 : 1.1; c.ind = c.bike && move < 1.4 ? 0 : Math.sign(best - c.lat); void lead;
  }
  move(c, dt) {
    const R = this.roads[c.road], p = R.at(c.s, this.p), L = this.lists[c.road], m = this.me[c.road], w = c.size[0] / 2, l = c.size[2] / 2, sd = this.side(c); c.ps = c.s; c.plat = c.lat; c.barred = false; if (c.halt) c.aim = c.lat;
    let aim = c.aim + (c.kind.big || c.dwell > 0 || c.v < 2 ? 0 : 0.07 * Math.sin(c.s * 0.05 + c.phase)); if (!c.fixed && m.on && Math.abs(m.s - c.s) < l + (m.face < 0 ? 16 : 4) && !(c.v < 3 && m.face > 0 && m.s - c.s > l + 0.9)) { const g = c.lat - m.lat, need = w + m.hw + 0.55; if (Math.abs(g) < need) aim = c.lat + Math.sign(g || 1) * (need - Math.abs(g)) * 0.8; } // room for a rider close beside
    const room = Math.min(p.w, R.at(c.s + 4 + c.v * 1.8, this.q).w) / 2 - w - 0.28; aim = clamp(aim, -room, this.free && c.road === this.main && !c.fixed ? room - 2.7 : room); // the road may get narrower ahead
    const swing = 0.27 * Math.max(c.v, 5) / l; // sideways speed at which the corners swing out by 27 cm
    const top = Math.min((c.bike ? 2.1 : c.kind.big ? 0.8 : 1.25) * Math.min(1, c.v / 4), swing), low = c.v * (c.kind.big ? 0.22 : c.bike ? 0.4 : 0.32), side0 = c.v < 4 ? Math.max(top, Math.min(low, 0.9, swing), c.still > 1 && Math.abs(c.aim - c.lat) > 0.05 ? (c.bike ? 0.35 : 0.13) : 0) : top, k = c.bike ? 4 : 1.9, wv = clamp((aim - c.lat) * 1.1, -side0, side0); c.latV += clamp(wv - c.latV, -k * dt, k * dt); if (Math.abs(c.latV) > Math.max(side0, 0.02) * 1.05) c.latV *= 1 - Math.min(1, 6 * dt);
    let v = Math.max(0, c.v + c.acc * dt), ds = v * dt, dl = c.latV * dt;
    // the last word: no step into a taken place
    // the list is in order along the road: only those within NEXT can matter
    let from = Math.min(c.li, L.length - 1); while (from > 0 && L[from - 1].s > c.s - l - NEXT) from--;
    for (let j = from; j < L.length; j++) { const o = L[j]; if (o.s > c.s + l + NEXT) break; if (o === c || c.flip || o.flip) continue; const d = o.s - c.s, reach = l + o.size[2] / 2, side = o.lat - c.lat, wide = w + o.size[0] / 2; if (Math.abs(d) > reach + 6) continue; const sideGap = Math.abs(side) - wide;
      if (d > 0 && sideGap < 0.12) { const gap = d - reach; if (gap > -0.3 && gap - 0.55 < ds) { ds = Math.max(0, gap - 0.55); v = Math.min(v, Math.max(ds / dt, 0)); } }
      if (Math.abs(d) < reach + 0.7 && dl * side > 0 && sideGap - Math.abs(dl) < 0.12 + l * Math.abs(c.yaw) + o.size[2] / 2 * Math.abs(o.yaw)) { dl = 0; c.latV = 0; c.barred = true; }
      if (c.v > 1 && Math.abs(d) < reach + 0.4 && sideGap < 0.1) { dl = -Math.sign(side || 1) * 0.6 * dt; } } // squeezed where the road narrows: drift apart
    if (m.on && !c.flip) { const d = m.s - c.s, reach = l + m.hl, side = m.lat - c.lat, sideGap = Math.abs(side) - w - m.hw; if (d > 0 && d < reach + 6 && sideGap < 0.12) { const gap = d - reach; if (gap > -0.6 && gap - 0.5 < ds) { ds = Math.max(0, gap - 0.5); v = Math.min(v, ds / dt); } } if (Math.abs(d) < reach + (c.v < 3 ? 0.3 : 1) && dl * side > 0 && sideGap < 0.5) { dl = 0; c.latV = 0; c.barred = true; } }
    if (!c.flip) for (const g of this.ghosts) { const gap = this.gapTo(c, g, 0.1); if (gap > -1.5 && gap < 6 && gap - 0.4 < ds) { ds = Math.max(0, gap - 0.4); v = Math.min(v, ds / dt); } }
    if (c.road > 1) for (const g of this.ghosts) if (g.flow && g.road === c.road && g.c !== c && g.v > 0.3) { const side = Math.max(g.lo - c.lat - w, c.lat - w - g.hi); if (Math.abs(g.s - c.s) - l - g.hl < 0.5 && side < 0.3 && side > -0.8) { ds = 0; v = 0; } } // at the merge a long bus of the main road goes first
    for (const b of this.blocks) if (b.road === c.road && !c.flip) { const gap = b.s - c.s - l - 0.7; if (gap > -0.8 && gap < 6 && Math.abs(b.lat - c.lat) < w + 0.6 && gap - 0.3 < ds) { ds = Math.max(0, gap - 0.3); v = Math.min(v, ds / dt); } } // somebody lies there
    const turn = Math.atan2(c.latV, Math.max(c.v, 5)); c.yaw += clamp(turn - c.yaw, -0.6 * dt, 0.6 * dt); // the nose follows the way it goes
    c.v = v; c.s += (c.flip ? -ds : ds) / Math.max(0.3, 1 - p.k * c.lat); c.lat += dl; const last = p.w / 2 - w - 0.12; if (!c.flip && Math.abs(c.lat) > last) c.lat = Math.sign(c.lat) * last;
  }
}
/** The roads as traffic uses them. At a lay-by the carriageway grows to the left and its middle swings out with it;
    the three lanes go straight on beside the median. Everything a driver sees (place, direction, bend, width) is of these lanes. */
export const LANES = 10.2;
export function lanesOf(route) {
  const ways = (route.ways ?? []).map(w => Object.assign(Object.create(w.path), { way: w }));
  return [route.north, route.south].map(R => {
    const T = Object.create(R), q = {}, inset = s => Math.max(0, (R.at(clamp(s, 0, R.length - 1), q).w - LANES) / 2);
    // worked out once for each metre: how the lanes turn against the middle of the road, and how fast that changes. Most metres have neither
    const n = Math.floor(R.length) + 2, A = new Float32Array(n), K = new Float32Array(n), I = new Float32Array(n + 12); for (let s = -6; s < n + 6; s++) I[s + 6] = inset(s); for (let s = 0; s < n; s++) { const t = u => Math.atan((I[u + 9] - I[u + 3]) / 6); A[s] = t(s); K[s] = (t(Math.min(n - 1, s + 3)) - t(Math.max(0, s - 3))) / 6; }
    T.at = (s, out = {}) => { const p = R.at(s, out), i = Math.max(0, (p.w - LANES) / 2), u = p.s | 0, f = p.s - u, a = A[u] + (A[u + 1] - A[u]) * f; if (!i && !a) return p; p.x += p.rx * i; p.z += p.rz * i; p.w = Math.min(p.w, LANES); p.k += K[u] + (K[u + 1] - K[u]) * f; p.a += a; p.dx = Math.cos(p.a); p.dz = Math.sin(p.a); p.rx = -p.dz; p.rz = p.dx; return p; };
    return T;
  }).concat(ways);
}
/** the bus stops of the map, for each road, where the kerb is a plain one */
export function busStops(route, points) { return [route.north, route.south].map(P => { const out = []; for (const q of points) { const n = P.nearest(q.x, q.z), p = P.at(n.s, {}); if (n.d > 45 || p.kind !== 'road' || P.at(n.s + 25, {}).kind !== 'road' || P.at(n.s - 25, {}).kind !== 'road' || n.s < 150 || n.s > P.length - 200 || out.some(s => Math.abs(s - n.s) < 220)) continue; out.push(n.s); } return out.sort((a, b) => a - b); }); }
