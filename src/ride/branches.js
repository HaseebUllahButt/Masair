// Traffic on the second ways (core/route.js, ways). Each way is one more road for the drivers. Who comes to the fork in the left
// lane goes down, everybody else goes over. Between fork and nose, and again before the merge, both roads share the asphalt: a line,
// the right edge of the way, parts them. Vehicles stay on their side of it, and each road sees what the other one sends over it.
import { Ghost, wide } from './drivers.js';
const clamp = (x, a, b) => (x < a ? a : x > b ? b : x);
const BEFORE = 100, AFTER = 95; // metres before the fork where a driver has decided; metres before the merge where the main road leaves the left lane
const REACH = 500, SLOW = 11.5; // metres from the rider where a way is alive; nobody goes faster below

export class Branches {
  constructor(D) {
    this.D = D; const p = {}, q = {};
    this.list = D.roads.flatMap((R, road) => { if (!R.way) return []; const w = R.way, M = D.roads[w.side], n = Math.ceil(w.to - w.from) + 1, line = new Float32Array(n);
      for (let i = 0; i < n; i++) { const m = M.at(w.from + i, p), g = R.at(clamp(i / (w.to - w.from), 0, 1) * R.length, q), k = g.w / 2; line[i] = (g.x + g.rx * k - m.x) * m.rx + (g.z + g.rz * k - m.z) * m.rz; }
      return [{ road, main: w.side, R, M, a: w.from, b: w.to, n0: w.nose[0], n1: w.nose[1], line, live: false, next: 0 }]; });
    this.of = [0, 1].map(m => this.list.filter(f => f.main === m)); this.o = { lo: 0, hi: 0 };
  }
  /** the line between both roads, seen from the main one */
  line(f, s) { return f.line[clamp(Math.round(s - f.a), 0, f.line.length - 1)]; }
  /** where a vehicle of the main road may be at place s: { lo, hi } in metres from its middle */
  limits(c, s, width) {
    const o = this.o; o.lo = -width / 2; o.hi = width / 2; o.on = false; if (c.road > 1) return o;
    for (const f of this.of[c.road]) {
      if (s < f.a - BEFORE || s > f.b) continue; o.on = true;
      if (s < f.a) { const x = this.line(f, f.a); if (c.asked !== f) { c.asked = f; c.out = c.lat < x && c.loop == null ? f : null; } if (c.out === f) o.hi = x; else o.lo = x; }
      else if (s < f.n0) o.lo = Math.max(o.lo, this.line(f, s)); else if (s > f.n1 - AFTER) o.lo = Math.max(o.lo, this.line(f, Math.max(f.n1 + 20, s + 25))); else o.on = false;
    }
    return o;
  }
  /** the same vehicle at the same place of the world, now on another road */
  hand(c, to) {
    const D = this.D, A = D.roads[c.road], B = D.roads[to], p = {}, at = (s, l, near) => { A.at(s, p); const x = p.x + p.rx * l, z = p.z + p.rz * l; return D.where(to, x, z, near ?? B.nearest(x, z).s); }; const a0 = A.at(c.s, p).a, L = D.lists[c.road];
    const n = at(c.s, c.lat), o = at(c.ps, c.plat, n.s); L.splice(L.indexOf(c), 1); c.road = to; D.lists[to].push(c); c.ps = o.s; c.plat = o.lat; c.s = n.s; c.lat = n.lat; let y = c.yaw + a0 - B.at(c.s, p).a; y -= 2 * Math.PI * Math.round(y / (2 * Math.PI)); c.yaw = y;
    c.aim = c.lat; c.want = null; c.ind = 0; c.stopAt = null; c.gap = null; c.out = null; c.think = 0.2; c.latV *= 0.5; if (to > 1) { c.v1 = c.v0; c.v0 = Math.min(c.v0, SLOW * D.rnd(0.85, 1.1)); } else if (c.v1) { c.v0 = c.v1; c.v1 = 0; }
  }
  /** once per step, before anybody drives */
  step() {
    const D = this.D;
    for (const f of this.list) {
      this.feed(f); if (!f.live) continue;
      if (D.lists[f.main].some(c => c.out === f)) for (const c of D.lists[f.main].slice()) if (c.out === f && c.s >= f.a + 3 && !c.loop) { if (c.lat + c.size[0] / 2 < this.line(f, c.s) + 0.3) this.hand(c, f.road); else if (c.s > f.a + 25) c.out = null; }
      for (const c of D.lists[f.road].slice()) if (c.s > f.R.length - 3) this.hand(c, f.main);
    }
  }
  /** a way fills up while nobody can see it, and goes on being fed when its fork lies beyond the living part of the main road */
  feed(f) {
    const D = this.D, m = D.me[f.main], ms = clamp(m.s, f.a, f.b), near = Math.abs(m.s - ms) < REACH, L = D.lists[f.road]; if (D.staged || !D.mix[0].kinds.length) return;
    if (!near) { if (f.live) { for (const c of L.slice()) D.remove(c); f.live = false; } return; }
    const E = D.edge[f.road], M = D.me[f.road]; E.a ??= {}; E.a.dens = D.mix[0].dens; const kind = () => { let k = D.pick(false); for (let i = 0; i < 2 && !k.bike && k.v > 10 && D.rnd() < 0.6; i++) k = D.pick(false); return k; };
    const put = s => { const c = D.add(f.road, s, kind()); if (c) { c.v1 = c.v0; c.v0 = Math.min(c.v0, SLOW * D.rnd(0.85, 1.1)); c.v = Math.min(c.v, c.v0); } return c; };
    if (!f.live) { f.live = true; const first = D.fresh !== false || D.filled === D.t; for (let s = 8; s < f.R.length - 12; s += D.gapFor(E.a) * 0.9) { const p = f.R.at(s, D.p), d = Math.hypot(p.x - D.rider.x, p.z - D.rider.z); if (first ? d > 16 : d > 190) { const c = put(s); if (c && first) c.age = 9; } }
      // Both branches can run for nearly 800 m. Keep a sparse stream beyond the
      // 420 m drawing distance. Choose after filling so the next road keeps its seed.
      let far = 0;
      for (let i = L.length - 1; i >= 0; i--) {
        const c = L[i], p = f.R.at(c.s, D.p);
        if (Math.hypot(p.x - D.rider.x, p.z - D.rider.z) > 420 && far++ % 3) D.remove(c);
      }
      return;
    }
    const far = D.lim[f.main]; if (f.a < far[0] - 4 || f.a > far[1] + 4) { let min = 1e9; for (const c of L) min = Math.min(min, c.s - c.size[2] / 2); E.a.gap ??= D.gapFor(E.a); if (min > E.a.gap + 6 && Math.hypot(f.R.x[4] - D.rider.x, f.R.z[4] - D.rider.z) > 190 && !D.lists[f.main].some(c => c.out === f && f.a - c.s < 60) && put(5)) D.gapFor(E.a); } void M;
  }
  /** what each road sees of the other one where they share the asphalt */
  ghosts(G) {
    const D = this.D;
    for (const f of this.list) {
      if (!f.live) continue; const len = f.R.length, k = len / (f.b - f.a), end = f.R.at(len, D.q).w, mid = this.line(f, f.b) - end / 2, R = D.roads[f.main];
      for (const c of D.lists[f.road]) { const g = f.a + c.s / k; if (g > f.n0 + 10 && g < f.n1 - 5) continue; const p = f.R.at(c.s, D.q), P = D.where(f.main, p.x + p.rx * c.lat, p.z + p.rz * c.lat, g), hl = c.size[2] / 2, w = c.size[0] / 2; if (P.lat + w > -P.w / 2 - 0.2) G.push(new Ghost(f.main, c, P.s, hl, P.lat - w, P.lat + w, P.s - hl, P.lat - w, c.v, true)); }
      const over = (c, s, lat, hl, w, v) => { if (!(s > f.a - 2 && s < f.n0) && !(s > f.n1 - 6 && s < f.b + 90)) return; if (lat - w > this.line(f, s) + 0.1) return; let S, l; if (s <= f.b) { const p = R.at(s, D.q), P = D.where(f.road, p.x + p.rx * lat, p.z + p.rz * lat, (s - f.a) * k); S = P.s; l = P.lat; } else { S = len + s - f.b; l = lat - mid; } G.push(new Ghost(f.road, c, S, hl, l - w, l + w, S - hl, l - w, v, true)); };
      for (const c of D.lists[f.main]) if (!c.loop && c.out !== f) over(c, c.s, c.lat, c.size[2] / 2, c.size[0] / 2, c.v); const m = D.me[f.main]; if (m.on && !D.me[f.road].on) over(null, m.s, m.lat, m.hl, m.hw, m.v);
    }
  }
  /** before the merge: who still rides in the left lane of the main road goes first, the one from below waits */
  yields(c, v0) {
    for (const f of this.list) { if (f.road !== c.road) continue;
      // two lanes become one: whoever is behind lets the other one in
      const room = wide(this.D.plain[f.road], Math.min(c.s + 14 + c.v * 2.5, f.R.length - 1)) - 0.7; if (room < 5.4) for (const o of this.D.lists[c.road]) { const d = o.s - c.s; if (d < 0 || d >= o.hl + c.hl + 2.5 || o === c || o.size[0] + c.size[0] < room - 0.4) continue; if ((d > 0 || o.id < c.id) && Math.abs(o.lat - c.lat) > 0.5) v0 = Math.min(v0, Math.max(1.2, o.v - 2.5)); }
      const s = f.a + c.s / f.R.length * (f.b - f.a); if (s < f.n1 - 25) return v0; const l = c.hl;
      for (const o of this.D.lists[f.main]) { const d = o.s - s, r = l + o.hl + 3; if (d > -r - o.v * 0.8 && d < r && !(o.lat - o.hw > this.line(f, Math.max(f.n1, o.s + 20)) + 0.15)) return Math.min(v0, d > 0 ? o.v * 0.8 : 2.5); } }
    return v0;
  }
}
