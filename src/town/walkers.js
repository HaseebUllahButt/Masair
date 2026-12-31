// People who walk on the road itself in the crowded streets, and cross it between the vehicles. Numbers only: city/life.js draws them,
// tools/town_traffic.mjs tests them. Everybody walks along one edge, steps aside for whoever comes, looks before he crosses, and may
// wait in the middle of the road for the other half. The rider always goes first; a driver has to brake for them.
import { asgharYard } from './asghar.js';
import { busy, byApron, crowds } from './busy.js';
import { counted } from './counts.js';
import { warm } from '../ride/drivers.js';
import { TYRE, tyreLane } from './tyre.js';
import { kohatiWalk, raisedEdge } from './market.js';
import { stripHeight, stripRoad } from './strips.js';
import { lively } from './traffic-kinds.js';
import { kindOf } from './street-kinds.js';
const LIVE = 165, GONE = 200, R = .22, LEVEL = { quiet: [.5, 30], normal: [1, 110], rush: [1.2, 135] }; // metres round the rider; radius of a body; part of the people in busy.js and the most at once
const NEAR = 12; // metres. Two people 1 m apart along a street are never further apart than this, also in a sharp bend 6 m beside the middle
const KIND = [0, 0, 0, 1, 1, 2, 2, 3, 3, 4, 4, 5, 6, 7], FAMILY = [0, 0, 0, 1, 3, 3, 3, 4, 4, 4, 5, 5], SIDE = .68, /* metres between two who walk side by side */ clamp = (x, a, b) => (x < a ? a : x > b ? b : x), wrap = a => a - 2 * Math.PI * Math.round(a / (2 * Math.PI));

/** what the drivers see of a vehicle, the rider or a person: one kind of object for all of them */
export const newBody = person => ({ y: .5, x: .5, z: .5, ch: .5, sh: .5, hl: .5, hw: .22, v: .5, c: null, soft: person ? 2 : 0, person });

/** One walker, with every field he ever gets: see Car in src/ride/drivers.js. show: what the city draws of him */
class Walker {
  constructor(id, S, s, side, d, pace, mid, next, kind, r, q, ph) {
    this.id = id; this.S = S; this.s = s; this.side = side; this.d = d; this.lat = 0; this.mode = 'walk'; this.wait = 0; this.v = 0; this.pace = pace; this.mid = mid; this.next = next; this.kind = kind; this.r = r; this.q = q; this.ph = ph; this.age = 0; this.go = 0;
    this.x = 0; this.y = 0; this.z = 0; this.h = 0; this.px = 0; this.py = 0; this.pz = 0; this.ph0 = 0; this.speed = 0; this.at = undefined; this.len = .05; this.met = 0; this.pin = 0; this.thin = 0; this.shy = 0; this.yield = 0; this.held = NaN; /* counts only after his first free step aside */ this.asked = 0; this.asks = 0; this.driver = null; this.strides = false; this.off = false; /* he walks beside the asphalt */ this.edge = 0; this.pair = 0; /* he strolls in a wide lane: the number of the first of his group */
    this.i = -1; /* number in the list during a step */ this.moved = true; /* since the drivers last looked at him */ this.body = newBody(this); this.ps = NaN; this.pl = NaN; this.pv = -1; /* place, side and map of the last step */ this.ga = NaN; this.gb = NaN; this.ya = NaN; this.yb = NaN; this.gl = NaN; this.gv = -1; /* the metre of the street whose heights he knows */ this.along = undefined; this.dodge = undefined; this.over = undefined; this.gap = undefined; this.last = undefined; this.show = { kind, r, q, ph: ph * 6.28, id, x: 0, y: 0, z: 0, face: 0, pace, go: 0, walk: false };
  }
}
{ const w = Walker.first = new Walker(0, null, .5, 1, 1, .5, null, .5, 0, .5, .5, .5); warm(w, /^(id|side|d|kind)$/); warm(w.show, /^(id|kind)$/); w.show.walk = true; } // the first one stays, with broken numbers

export class Walkers {
  /** locals: traffic.js of the town, it knows the streets, the vehicles and the rider */
  constructor(locals, seed = 5) { // every field by its own name: see Locals in traffic.js
    this.T = locals; this.seed = seed; this.list = []; this.t = 0; this.tick = 0; this.acc = 0; this.f = 0; this.id = 1; this.fresh = true; this.p = {}; this.gaps = null; this.known = this.names = this.want = this.o = this.k = this.out = this.turn = undefined; this.close = []; this.m = 0; this.face = NaN; this.stop = false; this.duck = false; this.twin = null; this.spots = []; this.dist = [];
    this.wx = new Float64Array(256); this.wz = new Float64Array(256); // the places of all in the list, side by side
  }
  rnd(a = 0, b = 1) { this.seed = (Math.imul(this.seed, 1664525) + 1013904223) >>> 0; return a + this.seed / 4294967296 * (b - a); }
  reset() { for (const w of this.list) if (w.gap) w.gap.who = null; this.list.length = 0; this.fresh = true; }
  /** metres to the next crossing or the end of the street, on the way d */
  left(S, s, d, back = 9 /* a crossing that far behind counts too. 0: only what lies ahead, or he who stands in a crossing never comes out */) { let m = d > 0 ? S.path.length - s : s; for (const o of this.T.stops.get(S) ?? []) if (o.N.ends.length > 1 || o.N.join) { const k = (o.s - s) * d; if (k > -back && k < m) m = Math.max(0, k); } for (const [a, b] of crowds(S)) if (a <= s && s <= b) return Math.min(m, d > 0 ? b - s : s - a); return 0; }
  /** where on the street: the outer row goes one way, the inner row the other way. A tight lane has one row */
  /** a narrow street where all drive one way, or a full street that must move: the vehicles keep left up to the edge, so people walk beside the asphalt */
  beside(S, width) { return !!S.oneway && width >= 3.3 && width < 5 || width > 5.6 && lively(S) || byApron(S); }
  row(w, width) { return byApron(w.S) ? -.3 : this.beside(w.S, width) ? !w.S.oneway || w.side < 0 || (w.d > 0) === (w.side > 0) ? -.14 : .3 : width < 3.3 ? .26 : (w.d > 0) === (w.side > 0) ? .28 : .76; }
  /** a wide lane without drivers, like the arch lane of Commercial Market: most people stroll over its whole width, alone or two and three side by side */
  strolls(S, width) { return S.lanes === 0 && width > 5; }
  /** metres until he crosses such a road: seldom from the shops, soon from the middle strip. An estimate from the film */
  rests(w) { return w.side < 0 ? this.rnd(30, 500) : this.rnd(1, 5); }
  /** a group comes at once, and nobody leaves such a lane: has it as many people as busy.js says? */
  full(S, folk, per) { let n = 0; for (const w of this.list) if (w.S === S) n++; return n >= S.path.length * folk / 1000 * per; }
  /** has the street already its people for the 20 m round s? One and a half times the count is a group, more is a crowd that no photo shows */
  packed(S, s) { const most = Math.max(2, Math.ceil(counted(S, s)[1] * 1.5)); let n = 0; for (const w of this.list) if (w.S === S && Math.abs(w.s - s) < 10 && ++n >= most) return true; return false; }
  add(S, s, side, d, like = null, n = 0 /* the how manieth beside `like` */) {
    if (byApron(S)) side = -1; // nobody walks along the middle strip
    if (this.left(S, s, 1) < 12 || this.left(S, s, -1) < 12) return null; const q = S.path.at(s, this.p), r0 = this.rnd(), w = new Walker(this.id++, S, s, side, q.w < 3.3 ? -side : d, q.w < 5 ? this.rnd(.85, 1.15) : 1.22, q.w > 3 && q.w < 5 && this.rnd() < .45 && !this.beside(S, q.w) ? this.rnd(-.5, .5) : null, this.rnd(3, this.beside(S, q.w) ? 110 : 45), KIND[this.rnd() * KIND.length | 0], r0, this.rnd(), this.rnd());
    if (this.strolls(S, q.w) && (like || this.rnd() < .75)) { const out = q.w / 2 - 1; w.pair = like ? like.pair : w.id; w.mid = like ? like.mid + (like.mid > 0 ? -SIDE : SIDE) * n : this.rnd(-out, out); w.side = Math.sign(w.mid) || side; w.next = 1e9; w.kind = n > 1 ? this.rnd() < .5 ? 6 : 7 : FAMILY[this.rnd() * FAMILY.length | 0]; w.pace = like ? like.pace : this.rnd(.7, 1.1); }
    else if (w.kind === 5) w.pace = 1.05; if (byApron(S)) w.next = this.rests(w); w.lat = w.mid ?? w.side * (q.w / 2 - this.row(w, q.w)); this.put(w); w.px = w.x; w.pz = w.z; w.py = w.y; w.h = w.ph0 = q.a + (w.d < 0 ? Math.PI : 0); for (const o of this.list) if ((o.x - w.x) ** 2 + (o.z - w.z) ** 2 < .9 && !(w.pair && o.pair === w.pair)) return null; for (const b of this.T.cars) { const dx = w.x - b.x, dz = w.z - b.z; if (dx * dx + dz * dz < (b.hl + 1) ** 2) return null; } this.list.push(w); return w;
  }
  /** the places where one can step off the road between the goods: key g in public/map/town/life, a list of x, z (cm), angle * 10000, depth (cm) for each block */
  async read(load, cells) { this.known ??= new Set(); this.gaps ??= new Map(); const has = new Set((await (this.names ??= load('town/life/index')).catch(() => { this.names = null; return { cells: [] }; })).cells); for (const id of cells) { if (this.known.has(id) || !has.has(id)) continue; this.known.add(id); const life = await load('town/life/' + id).catch(() => null); for (const k in life ?? {}) this.gate(life[k]?.g ?? []); } }
  gate(g) { for (let i = 0; i + 3 < g.length; i += 4) { const x = g[i] / 100, z = g[i + 1] / 100, a = g[i + 2] / 1e4; let b = null; for (const q of this.T.town.near(x, z)) if (Math.abs(q.e) < .5 && (!b || Math.abs(q.e) < Math.abs(b.e))) b = q; if (!b || !(busy(b.S).folk > 0)) continue; const side = Math.sign(b.lat), h = this.T.town.dir(b) + side * Math.PI / 2; if (Math.cos(h - a) < .8) continue; if (!this.gaps.has(b.S)) this.gaps.set(b.S, Array(Math.ceil(b.S.path.length) + 3).fill(null)); const o = { s: b.s, side, deep: Math.min(2.2, g[i + 3] / 100 - .3), who: null }, M = this.gaps.get(b.S); /* he looks .12 m to each side: a gap is filed under each metre from which he can see it */ for (let k = Math.floor(o.s - .13); k <= Math.floor(o.s + .13); k++) if (M[k + 1]) M[k + 1].push(o); else M[k + 1] = [o]; } }
  put(w) {
    const T = this.T.town; if (w.s === w.ps && w.lat === w.pl && T.version === w.pv) return; // he stands
    const q = w.S.path.at(w.s, this.p), over = Math.abs(w.lat) - q.w / 2;
    w.x = q.x + q.rx * w.lat; w.z = q.z + q.rz * w.lat; w.off = over > -.3 && byApron(w.S);
    const ground = w.lat === w.pl && T.version === w.pv ? this.ground(w) : T.height(w.x, w.z, w.S.level); w.ps = w.s; w.pl = w.lat; w.pv = T.version;
    let rise = 0;
    if (over > -.06 && w.S.walk && (!w.S.flatApron || raisedEdge(w))) {
      // Haider Road has a higher kerb only on the median side.
      const lip = w.lat > 0 && w.S.flatPair ? stripHeight(stripRoad(w.S)) : .15;
      const low = w.lat > 0 && w.S.edges[0][15] === TYRE ? tyreLane(w.s) : kohatiWalk(w);
      rise = Math.min(lip * (1 - low), (over + .06) * 1.9);
    }
    if (rise) rise = Math.min(rise, .15*(1-asgharYard(w)));
    w.y = (ground ?? w.y ?? 0) + rise + .015; if (w.i >= 0) { this.wx[w.i] = w.x; this.wz[w.i] = w.z; }
  }
  // The height of the ground is the dearest part of a step. Who walks straight on asks for it
  // once a metre, one metre ahead (from ga to gb along the street), and goes evenly between the two.
  ground(w) {
    const T = this.T.town, d = w.s >= w.ps ? 1 : -1, on = w.gl === w.lat && w.gv === T.version;
    if (!on || (w.gb - w.ga) * d < 0 || (w.s - w.gb) * d > 0) {
      const next = on && (w.gb - w.ga) * d > 0 && (w.s - w.gb) * d < 1, p = w.S.path;
      if (next) { w.ga = w.gb; w.ya = w.yb; } else { w.ga = w.s; w.ya = T.height(w.x, w.z, w.S.level) ?? NaN; }
      const q = p.at(w.gb = w.ga + d, this.p); w.yb = T.height(q.x + q.rx * w.lat, q.z + q.rz * w.lat, w.S.level) ?? NaN; w.gl = w.lat; w.gv = T.version;
    }
    const y = w.ya + (w.yb - w.ya) * (w.s - w.ga) / (w.gb - w.ga); return y === y ? y : T.height(w.x, w.z, w.S.level);
  }
  crowd() {
    const T = this.T, unseen = w => T.hidden(w.x, w.z, 3) && T.hidden(w.x + Math.cos(w.h) * 2, w.z + Math.sin(w.h) * 2, 3), D = T.D, r = D.rider, [per, most] = LEVEL[D.level] ?? LEVEL.normal, near = this.spots, dist = this.dist; let m = 0, many = 0; for (const o of T.nearSpots(r)) if (o.folk > 0) { const d = Math.hypot(o.x - r.x, o.z - r.z); if (d < LIVE) { m += o.folk * .01 * (D.night ? 1 : busy(o.S).day ?? 1); dist[many] = d; near[many++] = o; } }
    const want = this.want = Math.min(most, Math.round(m * per * (D.night ? .8 : 1))); let cut = 0; this.list = this.list.filter(w => { const drop = () => { if (w.gap) w.gap.who = null; return false; }, d = Math.hypot(w.x - r.x, w.z - r.z); if (d > GONE) return drop(); if (!cut && d > 85 && this.list.length > want * .85 && m * per > most && T.hidden(w.x, w.z)) { cut++; return drop(); } return true; });
    if (!many) { this.fresh = true; return; } if (this.fresh) { let least = 1e9; for (let i = 0; i < many; i++) least = Math.min(least, dist[i]); if (least > 100) this.fresh = false; } /* the rider comes from bare streets: they come in as always, not all at once in his sight */ for (let i = 0; i < (this.fresh ? 900 : 30) && this.list.length < want; i++) { const j = this.rnd() * many | 0, d = dist[j], o = near[j]; if (this.rnd() > o.folk * (D.night ? 1 : busy(o.S).day ?? 1) / 330 * (this.fresh ? clamp(1.35 - d / 110, .15, 1) : 1) || !this.fresh && (d < 50 || d < 150 && !T.hidden(o.x, o.z)) || this.fresh && d < 5) continue; if (this.strolls(o.S, o.w) && (!this.fresh && d < 90 || this.full(o.S, o.folk, per * (D.night ? .8 : 1)))) continue; if (!this.strolls(o.S, o.w) && this.packed(o.S, o.s)) continue; const side = kindOf(o.S, o.s).median === 1 ? -1 /* nobody walks along the median of Haider Road and Kashmir Road (24 photos) */ : this.rnd() < .5 ? 1 : -1, way = this.rnd() < .5 ? 1 : -1, a = this.add(o.S, clamp(o.s + this.rnd(-4, 4), 2, o.S.path.length - 2), side, way); if (a && !this.fresh && d < 160 && !unseen(a)) { this.list.pop(); continue; } if (a?.pair) { for (let n = 1, more = this.rnd() < .45 ? 0 : this.rnd() < .3 ? 2 : 1; n <= more; n++) { const b = this.add(o.S, a.s, a.side, a.d, a, n); if (b && !this.fresh && d < 160 && !unseen(b)) this.list.pop(); } continue; } if (a && this.rnd() < .4 && !this.packed(o.S, a.s)) { const b = this.add(o.S, clamp(a.s - a.d * .95, 1, o.S.path.length - 1), side, a.d); if (b && !this.fresh && d < 160 && !unseen(b)) this.list.pop(); else if (b) { b.next = a.next + .2; } } }
    this.fresh = false;
  }
  /** everybody who moves near w, seen along its street: a = metres ahead on the street (+ is up the street), lat = sideways, va = speed up the street */
  look(w, q, B, n) {
    const O = this.o ??= [], X = this.T.bx, Z = this.T.bz; let k = 0; const c = q.dx, s = q.dz; for (let i = 0; i < n; i++) { const dx = X[i] - w.x, dz = Z[i] - w.z; if (dx * dx + dz * dz > 1400) continue; const b = B[i]; if (b.soft === 2) continue; const o = O[k++] ??= { a: .5, lat: .5, va: .5, vl: .5, hl: .5, hw: .5, rider: false }, C = Math.abs(b.ch * c + b.sh * s), S = Math.sqrt(Math.max(0, 1 - C * C)); o.a = dx * c + dz * s; o.lat = w.lat + dx * q.rx + dz * q.rz; o.va = b.v * (b.ch * c + b.sh * s); o.vl = b.v * (b.ch * q.rx + b.sh * q.rz); o.hl = b.hl * C + b.hw * S; o.hw = b.hw * C + b.hl * S; o.rider = b.soft === 1; } this.k = k; return O;
  }
  /** may w go from one sideways place to another now? */
  free(w, O, from, to) {
    const lo = Math.min(from, to) - R - .12, hi = Math.max(from, to) + R + .12, need = (Math.abs(to - from) + .3) / 1.3; for (let i = 0; i < this.k; i++) { const o = O[i], away = o.a * o.va > 0, gap = Math.abs(o.a) - o.hl - R; if (o.lat + o.hw < lo || o.lat - o.hw > hi) continue; if (gap < .35) return false; if (away || Math.abs(o.va) < .35) continue; const v = Math.abs(o.va), time = gap / v; if (time > need + (o.rider ? 1.5 : .6)) continue; if (!o.rider && w.wait > 3 && gap > v * v / 3.2 + 2.2 + v * .5) continue; /* after a while he steps out, and the driver has to brake */ return false; } return true;
  }
  /** may w move ds metres along the street and dl sideways, without coming closer to a vehicle that is a hand's width away, or to somebody else? */
  clear(w, O, ds, dl) {
    for (let i = 0; i < this.k; i++) { const o = O[i], a = Math.abs(o.a), l = Math.abs(o.lat - w.lat); if (dl && o.a * o.va < 0 && a < o.hl + .4 + Math.abs(o.va) * .7 && l - o.hw < R + .4 && Math.abs(o.lat - w.lat - dl) < l) return false; /* somebody drives past just now */ if (a > o.hl + .6 || l > o.hw + .6) continue; const was = Math.hypot(Math.max(0, a - o.hl), Math.max(0, l - o.hw)), now = Math.hypot(Math.max(0, Math.abs(o.a - ds) - o.hl), Math.max(0, Math.abs(o.lat - w.lat - dl) - o.hw)); if (now < (w.thin > 0 && Math.abs(o.va) < .35 ? .245 : R + .08) && now < was + 1e-6 && !(was < 1e-6 && (dl * (w.lat - o.lat) > 0 || !dl && ds * o.a < 0)) /* it touches him already: any step away from its middle is a good one, or he stands there for ever */) return false; }
    if (dl) for (let i = 0; i < this.m; i++) { const o = this.close[i]; if (o.S === w.S && Math.abs(o.s - w.s) < .45 && Math.abs(o.lat - w.lat) < .6 && Math.abs(o.lat - w.lat - dl) < Math.abs(o.lat - w.lat) && Math.hypot(o.s - w.s, o.lat - w.lat - dl) < .46) return false; } return true;
  }
  /** a driver has waited for w: he goes to the nearest edge and stays there for a while */
  call(w, driver = null) { w.moved = true; w.driver = driver; if (w.mode === 'shop') { if (w.wait <= 0) w.wait = 5; return; } if (!(w.yield > 0)) { w.edge = Math.sign(w.lat) || w.side; w.held = 0; w.asks = 0; } w.yield = 3; }
  /** w stands at the edge and the driver still waits: his way turns over this corner. Which way along the street leads away from it? 1, -1, or 0 */
  offLine(w) {
    const T = w.driver.line, u = Math.max(0, Math.floor(w.driver.u)), L = w.S.path.length;
    const far = s => { const q = w.S.path.at(clamp(s, .5, L - .5), this.q2 ??= {}), x = q.x + q.rx * w.lat, z = q.z + q.rz * w.lat; let d = 1e9; for (let i = u; i < Math.min(T.x.length, u + 14); i++) d = Math.min(d, (T.x[i] - x) ** 2 + (T.z[i] - z) ** 2); return Math.sqrt(d); };
    const now = far(w.s), on = far(w.s + 2.5), back = far(w.s - 2.5); return now > w.driver.hw + 1.6 || Math.max(on, back) < now + .2 ? 0 : on > back ? 1 : -1;
  }
  /** the way out of a crossing for w along his street (1, -1), or 0 when he is in none */
  wayOut(w) { for (const o of this.T.stops.get(w.S) ?? []) if ((o.N.ends.length > 1 || o.N.join) && Math.abs(o.s - w.s) < 10) return o.s < 10 ? 1 : o.s > w.S.path.length - 10 ? -1 : Math.sign(w.s - o.s) || w.d; return 0; }
  aside(w, O, dt, half) {
    const off = this.wayOut(w); if (off) { /* first out of the crossing, along his street */ w.d = off; const t = off * 1.3 * dt; if (this.apart(w, t) && this.clear(w, O, t, 0)) { w.s = clamp(w.s + t, .5, w.S.path.length - .5); w.go = 1.3; w.v = 0; w.strides = true; return; } }
    w.asks += dt; if (w.asks > 4 && w.driver?.line && Math.abs(w.edge * (half + .22) - w.lat) < .1) { const d = this.offLine(w), t = d * 1.1 * dt; if (d && this.apart(w, t) && this.clear(w, O, t, 0)) { w.yield -= dt; w.thin = 1; w.d = d; w.s = clamp(w.s + t, .5, w.S.path.length - .5); w.go = 1.1; w.v = 0; w.strides = true; return; } }
    w.yield -= dt; w.thin = 1; const to = w.edge * (half + .22), m = clamp(to - w.lat, -.9 * dt, .9 * dt); w.go = 0; w.v = 0;
    if (this.clear(w, O, 0, m)) { w.lat += m; w.go = Math.abs(m) / dt; w.held = 0; } else { w.held += dt; for (const d of [w.d, -w.d]) { const t = d * .7 * dt; if (w.s + t > 1 && w.s + t < w.S.path.length - 1 && this.apart(w, t) && this.clear(w, O, t, 0)) { w.s += t; w.go = .7; break; } } if (w.held > 1.5) { w.edge = -w.edge; w.held = 0; } /* no way to this edge: to the other one */ }
    if (!(w.yield > 0)) { w.mode = 'walk'; w.side = Math.sign(w.lat) || w.side; w.over = w.dodge = null; w.wait = 0; w.pin = 0; w.next = Math.max(w.next ?? 0, 5); }
  }
  /** does w keep a shoulder's width from the others when he goes ds metres along the street? */
  apart(w, ds) { for (let i = 0; i < this.m; i++) { const o = this.close[i]; if (o.S !== w.S) continue; const l = o.lat - w.lat, a = o.s - w.s; if (Math.abs(a - ds) < Math.abs(a) && Math.hypot(a - ds, l) < .46) return false; } return true; }
  /** before a step: who has which number in the list, and where he is */
  number() {
    const n = this.list.length; if (this.wx.length < n) { this.wx = new Float64Array(n * 2); this.wz = new Float64Array(n * 2); }
    for (let i = 0; i < n; i++) { const w = this.list[i]; w.i = i; this.wx[i] = w.x; this.wz[i] = w.z; }
  }
  /** the others who can matter to w in this step, in the order of the list */
  around(w) {
    const L = this.close, all = this.list, X = this.wx, Z = this.wz, x = w.x, z = w.z, n = all.length; let m = 0;
    for (let i = 0; i < n; i++) if (Math.abs(X[i] - x) < NEAR && Math.abs(Z[i] - z) < NEAR && i !== w.i) L[m++] = all[i];
    this.m = m;
  }
  /** does somebody stand so close that they touch? */
  touched(w, o) { return Math.abs(o.x - w.x) < .62 && Math.abs(o.z - w.z) < .62 && (o.x - w.x) ** 2 + (o.z - w.z) ** 2 < .38; }
  crammed(w) { for (let i = 0; i < this.m; i++) if (this.touched(w, this.close[i])) return true; return false; }
  // Each way of moving has its own small function. A case that comes up for the first time makes the browser
  // throw away the fast version of its function, and one big function for all lost it again and again.
  one(w, dt, B, n) {
    w.moved = true;
    w.px = w.x; w.pz = w.z; w.py = w.y; w.ph0 = w.h; w.age += dt; if (w.thin > 0) w.thin -= dt; this.around(w); const startS = w.s, startLat = w.lat, q = w.S.path.at(w.s, this.p), W = q.w, half = W / 2, a = q.a, rows = this.row(w, W), base = w.mode === 'walk' && w.mid != null && !(w.shy > 0) ? w.mid : w.side * (half - rows); let O = this.o;
    if (w.mode !== 'shop' || !(w.wait - dt > 0) || this.crammed(w)) O = this.look(w, q, B, n); else this.k = 0; /* he looks at the goods: the road does not matter to him */ if (w.shy > 0) w.shy -= dt; this.face = NaN; this.twin = null; let goal = 0;
    if (w.yield > 0 && w.mode !== 'shop') { w.strides = false; this.aside(w, O, dt, half); w.speed = w.go; this.put(w); const h = w.strides ? w.d > 0 ? a : a + Math.PI : w.go > .1 ? a + w.edge * Math.PI / 2 : a - w.edge * Math.PI / 2; w.h += clamp(wrap(h - w.h), -5 * dt, 5 * dt); return; }
    if (w.mode !== 'shop') this.squeeze(w, O, dt, half);
    if (w.mode === 'walk') goal = this.walk(w, O, dt, W, half, a, rows, base);
    else if (w.mode === 'shop') this.shop(w, O, dt, half, a, base);
    else if (w.mode === 'turn') this.turnBack(w, O, dt, W, half);
    else if (w.mode === 'edge') this.wayOver(w, O, dt, W, half, a);
    else if (w.mode === 'cross') goal = this.cross(w, O, dt, W, half, a);
    else if (w.mode === 'mid') this.middle(w, O, dt, half, a);
    if (w.mode !== 'walk') this.part(w, O, dt);
    const walks = w.mode === 'walk', face = this.face; w.v += clamp((walks ? goal : 0) - w.v, -5 * dt, 2.5 * dt); if (walks) w.s = clamp(w.s + w.d * w.v * dt, .5, w.S.path.length - .5); w.speed = w.mode === 'cross' || w.mode === 'shop' ? w.go : w.v; this.put(w);
    if (walks && this.twin) this.meet(w, this.twin, startS, startLat);
    if (face === face) w.h += clamp(wrap(face - w.h), -5 * dt, 5 * dt);
  }
  /** somebody stopped right beside him: he steps away */
  squeeze(w, O, dt, half) {
    for (let i = 0; i < this.k; i++) { const o = O[i], g = Math.abs(o.a) - o.hl, e = Math.abs(o.lat - w.lat) - o.hw; if (Math.abs(o.va) > .6 || g > R + .02 || e > R + .02) continue; const out = Math.sign(w.lat - o.lat) || w.side, room = half + .1 - w.lat * out; const m = .7 * dt, l = out * Math.min(room, m), t = -(Math.sign(o.a) || 1) * m, no = room > .05 && this.clear(w, O, 0, l); /* never away from one and into the next */ if (no && e > g - .4) w.lat += l; else if (this.clear(w, O, t, 0)) w.s = clamp(w.s + t, 1, w.S.path.length - 1); else if (no) w.lat += l; break; }
  }
  /** what drives or stands on his way: this.stop, he can not go on; this.duck, he goes to the edge */
  traffic(w, O, half) {
    this.stop = this.duck = false; for (let i = 0; i < this.k; i++) { const o = O[i], v = o.va - w.d * w.v * .5, gap = Math.abs(o.a) - o.hl - R, side = Math.abs(o.lat - w.lat) - o.hw - R; if (o.a * w.d > 0 && gap < .9 && side < .06 && Math.abs(o.va) < 1.5) this.block(w, O, o, half); if (side < .32 && (gap < .4 || o.a * v < 0 && gap / Math.max(.3, Math.abs(v)) < (w.mid != null ? 3.2 : 2.4))) { this.duck = true; if (w.mid != null) { if (!(w.shy > 0) && Math.abs(w.lat) > .1) w.side = o.lat > w.lat ? -1 : 1; w.shy = 1.5; } } }
  }
  /** o stands right in front of him: is there a way round it? */
  block(w, O, o, half) {
    this.stop = true; if (w.over != null && w.wait > 1.5 && Math.abs(w.lat - w.over) < .15 || w.wait > 9) w.over = null; /* the other one has moved: he looks again */ if (w.wait > .8 && Math.abs(o.va) < .35 && w.over == null) { for (let k = 0; k < 2; k++) { const e = k ? w.side : -w.side, to = o.lat + e * (o.hw + R + .2); if (w.over == null && Math.abs(to) < half - .15 && this.free(w, O, w.lat + e * .3, to)) w.over = to; } if (w.over == null && w.wait > 4 + w.id % 3) { w.d = -w.d; w.wait = 0; } /* no way round it: he turns back */ }
  }
  /** how fast he can go behind and between the others; v = as fast as he wants */
  company(w, v, dt, half) {
    let twin = null; for (let i = 0; i < this.m; i++) { const o = this.close[i];
      if (o.S !== w.S) {
        // Both sides of a divided street can share the same footpath.
        // Their distances along the road run in opposite directions.
        if (w.S.oneway && Math.abs(o.x - w.x) < .7 && Math.abs(o.z - w.z) < .7 &&
          (!twin || (o.x - w.x) ** 2 + (o.z - w.z) ** 2 < (twin.x - w.x) ** 2 + (twin.z - w.z) ** 2)) twin = o;
      } else if (Math.abs(o.lat - w.lat) < R * 2) { const g = (o.s - w.s) * w.d; if (g > 0 && g < 1.05) { v = Math.min(v, o.d === w.d && o.mode === 'walk' ? Math.max(0, o.v - (g < .8 ? .4 : 0)) : 0); if (v < .1) { w.met = (w.met ?? 0) + dt; if (w.met > .4 && w.met < 2.5 && w.id > o.id) { const to = o.lat - Math.sign(o.lat || w.side) * (byApron(w.S) ? .5 : .56); if (Math.abs(to) < half) w.dodge = to; } else if (w.met > 2.5 + (w.id % 5) * .3) { w.met = 0; w.dodge = null; w.d = -w.d; } } } } }
    this.twin = twin; if (v > .2) w.met = Math.max(0, (w.met ?? 0) - dt); if (w.dodge != null && !(w.met > 0)) w.dodge = null; return v;
  }
  /** he walks round something: is it still there? */
  passing(w, O, v, base) { let by = false; for (let i = 0; i < this.k; i++) { const o = O[i]; if (Math.abs(o.va) < .6 && Math.abs(o.a) < o.hl + 1.5 && Math.min(Math.abs(o.lat - base), Math.abs(o.lat - (w.mid ?? base)), Math.abs(o.lat - w.lat)) < o.hw + R + .15) by = true; } if (!by) w.over = null; else if (Math.abs(w.lat - w.over) > .12) v = Math.min(v, this.stop ? 0 : .5); return v; }
  /** a gap between the goods: he goes in */
  enter(w) { const L = this.gaps.get(w.S)?.[Math.floor(w.s) + 1]; if (L) for (const g of L) if (g.side === w.side && !g.who && g !== w.last && Math.abs(g.s - w.s) < .12 && g.deep > .5 && this.rnd() < .5) { w.gap = g; g.who = w.id; w.mode = 'shop'; w.wait = this.rnd(7, 26); w.s = g.s; return; } }
  walk(w, O, dt, W, half, a, rows, base) {
    this.traffic(w, O, half); const next = this.left(w.S, w.s, w.d, 0); if (next < 11) { w.mode = 'turn'; w.wait = w.pair ? 1 + w.pair * .618 % 1 * 5 /* a group turns together */ : this.rnd(1, 6); } let v = this.company(w, this.stop ? 0 : w.pace, dt, half); if (w.over != null) v = this.passing(w, O, v, base);
    let goal = v; const lat = w.over != null ? w.over : w.dodge != null ? w.dodge : this.duck ? w.side * (half + .08 - (rows > .5 ? .46 : 0)) : base;
    if (w.over == null && w.mid == null && this.gaps?.size && Math.abs(w.lat - base) < .15) this.enter(w);
    if (w.mode !== 'shop') {
      w.next -= dt; w.wait = v < .1 ? w.wait + dt : 0; if ((w.next < 0 || w.wait > 5) && Math.abs(w.lat - base) < .2 && w.over == null && next > 13 && !this.T.turnsBy(w.S, w.s) /* nobody starts over the road where the drivers turn round */) { w.wait = 0; if (w.pair) { const out = half - 1; w.mid = clamp(w.mid + (this.rnd() < .5 ? -1.3 : 1.3), -out, out); w.side = Math.sign(w.mid) || w.side; } /* somebody stands there: he goes past him */ else w.mode = 'edge'; } { const m = clamp(lat - w.lat, -.95 * dt, .95 * dt); if (this.clear(w, O, 0, m)) w.lat += m; }
      if (v > 0 && !this.clear(w, O, w.d * .12, 0)) { v = 0; w.v = Math.min(w.v, .1); goal = 0; if ((w.pin = (w.pin ?? 0) + dt) > 1) w.thin = 4; /* he turns his shoulders and goes on between them */ if (w.pin > 2.5) { w.pin = 0; w.d = -w.d; } /* he stands at a wheel: he turns back */ } else w.pin = Math.max(0, (w.pin ?? 0) - dt); this.face = a + (w.d < 0 ? Math.PI : 0);
    } return goal;
  }
  /** he looks at the goods for a while and comes back */
  shop(w, O, dt, half, a, base) {
    const g = w.gap, to = w.side * (half + g.deep - .1); w.wait -= dt;
    if (w.wait > 0) {
      // Check the next step with the same shoulder clearance as meet().
      // A shopper who is already close can still step away.
      let m = clamp(to - w.lat, -.9 * dt, .9 * dt);
      for (let i = 0; m && i < this.m; i++) {
        const o = this.close[i];
        if (o.S !== w.S) continue;
        const along = o.s - w.s, side = o.lat - w.lat;
        if (Math.abs(side - m) < Math.abs(side) && along * along + (side - m) ** 2 < .38 ** 2) m = 0;
      }
      w.lat += m; w.go = Math.abs(m) / dt; this.face = a + w.side * Math.PI / 2;
      return;
    }
    const m = clamp(base - w.lat, -.9 * dt, .9 * dt), ok = Math.abs(w.lat) > half + .5 || this.clear(w, O, 0, m) && !this.taken(w, m); /* first he lets others walk by */ this.face = a - w.side * Math.PI / 2; w.go = 0; if (ok) { w.lat += m; w.go = Math.abs(m) / dt; } else if (w.wait < -3) w.wait = this.rnd(4, 9); /* somebody waits there for him: he steps back to the goods and lets him pass */ if (Math.abs(w.lat - base) < .05) { g.who = null; w.last = g; w.gap = null; w.mode = 'walk'; w.wait = 0; }
  }
  taken(w, m) { for (let i = 0; i < this.m; i++) { const o = this.close[i]; if (o.S === w.S && Math.abs(o.s - w.s) < .5 && Math.abs(o.lat - w.lat - m) < .5 && (o.lat - w.lat) * m > 0) return true; } return false; }
  turnBack(w, O, dt, W, half) { const lat = w.pair ? w.mid : w.side * (W < 3.7 ? half + .08 : byApron(w.S) ? half + .3 : half - .1), m = clamp(lat - w.lat, -.5 * dt, .5 * dt); if (this.clear(w, O, 0, m)) w.lat += m; w.wait -= dt; if (w.wait < 0) { w.d = -w.d; w.mode = 'walk'; w.wait = 0; if (W < 3.3) { w.mode = 'edge'; w.next = 0; } } }
  /** at the edge: he waits until the way over the road is free */
  wayOver(w, O, dt, W, half, a) {
    w.wait += dt; this.face = a - w.side * Math.PI / 2; const half1 = W > 5 ? 0 : -w.side * (half - .26); { const m = clamp(w.side * (W < 3.7 ? half + .08 /* a tight lane: beside the road, out of the way of the bikes */ : half - .12) - w.lat, -.5 * dt, .5 * dt); if (this.clear(w, O, 0, m)) w.lat += m; } if (this.free(w, O, w.lat, half1) && !this.crossing(w)) { w.mode = 'cross'; w.go = 0; w.wait = 0; } else if (w.wait > 14) { w.mode = 'walk'; w.next = this.rnd(4, 12); w.wait = 0; }
  }
  crossing(w) { for (let i = 0; i < this.m; i++) { const o = this.close[i]; if (o.mode === 'cross' && o.S === w.S && Math.abs(o.s - w.s) < .5 && Math.abs(o.lat - w.lat) < .7) return true; } return false; }
  cross(w, O, dt, W, half, a) {
    const mid = W > 5 && w.lat * w.side > .05; let v = w.pace * 1.12; for (let i = 0; i < this.k; i++) { const o = O[i]; if (o.a * o.va > 0) continue; const gap = Math.abs(o.a) - o.hl - R, in1 = (o.lat - w.lat) * -w.side - o.hw - R; /* metres to its path */ if (Math.abs(o.va) < .35 && gap > .1) continue; /* it stands: he walks on between them */ if (gap / Math.max(.4, Math.abs(o.va)) < 1.5 || gap < .3) { if (in1 > 0 && in1 < .9) { v = 0; const t = -(Math.sign(o.a) || 1) * .8 * dt; if (Math.abs(o.va) < .35 && this.clear(w, O, t, 0)) w.s = clamp(w.s + t, 4, w.S.path.length - 4); } else if (in1 <= 0 && in1 > -2 * o.hw - 2 * R) v = Math.max(v, 2.3); } }
    for (let i = 0; i < this.m; i++) { const o = this.close[i], d = (o.x - w.x) ** 2 + (o.z - w.z) ** 2; if (d < .42 && (o.lat - w.lat) * -w.side > .1 && !(w.wait > 2 && Math.abs(o.s - w.s) > .47) /* both have waited: there is room to go past him */) v = Math.min(v, d < .34 ? 0 : .25); }
    w.go += clamp(v - w.go, -6 * dt, 4 * dt); if (this.clear(w, O, 0, -w.side * Math.max(.02, w.go * dt))) w.lat -= w.side * w.go * dt; else w.go = 0; const goal = w.go; this.face = a - w.side * Math.PI / 2; w.wait = w.go < .1 ? w.wait + dt : 0; if (w.wait > 2.5) this.stuck(w, O, dt);
    if (mid && w.lat * w.side < .12) { if (!this.free(w, O, w.lat, -w.side * (half - .28))) { w.mode = 'mid'; w.wait = 0; } } else if (!mid && -w.lat * w.side > half - .34) { w.side = -w.side; w.mode = 'walk'; w.mid = W < 5 && w.mid != null ? this.rnd(-.5, .5) : null; w.next = byApron(w.S) ? this.rests(w) : this.rnd(14, 70) * (this.beside(w.S, W) ? 2 : 1); w.d = W < 3.3 ? -w.side : this.rnd() < .5 ? 1 : -1; w.wait = 0; } return goal;
  }
  /** somebody stands in his way over the road: a small step along the road, later back to where he came from */
  stuck(w, O, dt) {
    let o = null; for (let i = 0; i < this.m && !o; i++) { const e = this.close[i]; if (e.S === w.S && Math.abs(e.s - w.s) <= .47 && (e.lat - w.lat) * -w.side > .1 && Math.abs(e.lat - w.lat) < .7) o = e; } const t = o ? (Math.sign(w.s - o.s) || 1) * .5 * dt : 0; if (o && this.apart(w, t) && this.clear(w, O, t, 0)) w.s = clamp(w.s + t, 4, w.S.path.length - 4); if (w.wait > 9) { w.side = -w.side; w.wait = 0; }
  }
  /** he waits in the middle of the road for the other half */
  middle(w, O, dt, half, a) {
    w.wait += dt; if (w.wait > 5) { const e = w.along ??= w.id % 2 ? 1 : -1, m = e * .7 * dt; if (this.left(w.S, w.s, e, 0) > 9 && this.apart(w, m) && this.clear(w, O, m * 4, 0)) w.s += m; else w.along = -e; if (w.wait > 11) { w.side = -w.side; w.wait = 5.5; } /* or back to where he came from */ } /* somebody stands in the other half: he goes a few steps along */ w.go = 0; this.face = a - w.side * Math.PI / 2; if (this.free(w, O, w.lat, -w.side * (half - .28))) { w.mode = 'cross'; w.lat = Math.min(w.lat * w.side, .049) * w.side; }
  }
  /** two touch: they go apart along the street */
  part(w, O, dt) { for (let i = 0; i < this.m; i++) { const o = this.close[i]; if (!this.touched(w, o)) continue; const e = (w.s - o.s || (w.id - o.id) * .01) > 0 ? 1 : -1; for (let k = e, n = w.id > o.id ? 2 : 1; n > 0; n--, k = -k) if (this.clear(w, O, k * .7 * dt, 0)) { w.s = clamp(w.s + k * .7 * dt, 1, w.S.path.length - 1); break; } } }
  /** he does not walk into somebody who belongs to the other side of a divided street */
  meet(w, twin, s, lat) {
    const { x, z } = twin, gap = (x - w.x) ** 2 + (z - w.z) ** 2;
    if (gap < .38 ** 2 && gap < (x - w.px) ** 2 + (z - w.pz) ** 2) {
      w.s = s; w.lat = lat; w.speed = w.v = 0; this.put(w);
    }
  }
  /** once per picture-independent step of the traffic; B, n = all bodies on the road */
  step(dt, B, n) {
    this.t += dt; this.acc += dt; if ((this.tick -= dt) <= 0 || this.fresh) { this.tick = .5; this.crowd(); } if (this.acc < .05 - 1e-6) return; const h = this.acc, r = this.T.D.rider; this.acc = 0; this.turn = (this.turn ?? 0) + 1; this.number(); for (const w of this.list) { const far = w.age > 1 && (Math.abs(w.x - r.x) > 55 || Math.abs(w.z - r.z) > 55); if (far && (this.turn + w.id) % 3) continue; /* far away they think 7 times a second */ w.len = far ? h * 3 : h; w.at = this.t; this.one(w, w.len, B, n); }
  }
  /** the list that city/life.js draws */
  shown(extra = 0) { const now = this.t + extra, out = this.out ??= []; out.length = this.list.length; this.list.forEach((w, i) => { const f = clamp((now - (w.at ?? now)) / (w.len ?? .05), 0, 1), o = w.show; o.x = w.px + (w.x - w.px) * f; o.y = w.py + (w.y - w.py) * f; o.z = w.pz + (w.z - w.pz) * f; const h = w.ph0 + wrap(w.h - w.ph0) * f; o.face = Math.atan2(Math.cos(h), Math.sin(h)); const v = w.speed ?? 0; o.pace = w.pace; o.go = clamp(v / w.pace, 0, 1.15); o.walk = v > .12; out[i] = o; }); return out; }
}
