// Iqbal Road crosses the two streets beside the underpass at Committee Chowk (route.ways, committee-n and committee-s) on the roof of the
// underpass. These vehicles go to and fro there. They wait at the edge of each street until nobody comes, and for the rider always.
// Who has waited long pushes in, as in the city: then the street lets them over. Pure numbers; traffic.js draws them.
import { Ghost, warm } from './drivers.js';

// Centre lines in map chunks -1_-6 and 0_-6. The one-way approaches
// continue across 230837995-0 eastbound and 230837997-0 westbound.
const east = [[-67, -1467.47], [-35.1, -1463.02], [-7.58, -1460.57], [20.45, -1459.07], [38.67, -1456.16], [40.05, -1455.94], [47.04, -1453.99], [56.44, -1451.22]];
const west = [[-60.84, -1461.37], [-36.02, -1457.42], [-7.36, -1453.93], [20.02, -1450.74], [44.18, -1445.71], [54, -1443.12]];
// Each group goes round on its line: x from FROM to FROM + LOOP
const FROM = -60, LOOP = 110, SEEN = 200, LIVE = 420; // metres from the rider where they are drawn, and where they move
const flow = [
  ['auto', east, 1, 5], ['cd70', east, 1, 39], ['alto', east, 1, 72],
  ['bolan', west, -1, 21], ['cg125', west, -1, 55], ['mehran', west, -1, 93],
];
export const crossingCount = flow.length;
const PACE = { cd70: 5.6, cg125: 5.4, auto: 4.6 }, PATIENCE = 7; // m/s, the others 5; seconds at the edge before somebody pushes in

function centre(line, x) {
  let i = 1;
  while (i < line.length - 1 && x > line[i][0]) i++;
  const a = line[i - 1], b = line[i];
  return a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0]);
}
const clamp = (x, a, b) => (x < a ? a : x > b ? b : x), smooth = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };

/** One vehicle of Iqbal Road, with every field it ever gets: see Car in drivers.js */
class Crosser {
  constructor(i, id, line, dir, offset) {
    this.kind = { id }; this.id = -1 - i; this.line = line; this.dir = dir; this.u = offset; this.pu = offset; this.size = null; this.hl = 0; this.hw = 0; this.v0 = PACE[id] ?? 5; this.v = 4; this.wait = 0; this.box = null; this.bike = /^c[dg]/.test(id); this.paint = () => offset / LOOP; this.crossing = true;
    this.spin = 0; this.glow = 0; this.grow = 1; this.ind = 0; this.hazard = 0; this.hit = 0; this.flash = 0; this.halt = false; this.braking = false; this.latV = 0; this.rx = 0; this.rxV = 0; this.rz = 0; this.rzV = 0; this.vx = 0; this.vz = 0; this.x = 0; this.y = 0; this.z = 0; this.h = 0; this.ch = 1; this.sh = 0; this.cp = 1; this.sp = 0; this.d2 = 1e9;
    this.m = undefined; this.solid = undefined; this.slot = undefined; this.level = undefined; this.fleet = undefined;
  }
}
warm(Crosser.first = new Crosser(0, '', null, 1, 0), /^(id|dir|ind)$/);

export class Crossing {
  /** D: the drivers of the ride roads. sizes: [width, height, length] of each kind */
  constructor(D, sizes) {
    this.D = D; this.active = this.seen = false; this.p = {}; this.q = {};
    this.sizes = sizes; this.cars = []; this.all = flow.map((a, i) => new Crosser(i, ...a));
    // where each line meets each street: x of both edges, and the place along the street
    this.boxes = new Map(); D.roads.forEach((R, road) => { if (!/^committee/.test(R.way?.id ?? '')) return;
      for (const line of [east, west]) { let x = R.way.dir === 'north' ? -10 : 23, s = 0; for (let i = 0; i < 4; i++) { s = R.nearest(x, centre(line, x)).s; x = R.at(s, this.p).x; } const w = this.p.w / 2; if (!this.boxes.has(line)) this.boxes.set(line, []); this.boxes.get(line).push({ road, s, x0: x - w, x1: x + w, y: this.p.y, claim: null }); } });
  }
  x(c, u = c.u) { return c.dir > 0 ? FROM + u : FROM + LOOP - u; }
  /** metres the front of c still has to the near edge of a street; negative when it is on it or past it */
  to(c, b) { const x = this.x(c); return (c.dir > 0 ? b.x0 - x : x - b.x1) - c.hl; }
  past(c, b) { const x = this.x(c); return (c.dir > 0 ? x - b.x1 : b.x0 - x) - c.hl; }
  /** may c start over the street now? */
  free(c, b) {
    const D = this.D, low = D.rider.y != null && D.rider.y < 0, wide = b.x1 - b.x0, time = (wide + 2 * c.hl + 1) / Math.max(3, c.v0 * .8) + .7, r = D.rider, P = D.roads[b.road];
    if (!low) { const q = P.at(b.s, this.q), along = (r.x - q.x) * q.dx + (r.z - q.z) * q.dz, side = (r.x - q.x) * q.rx + (r.z - q.z) * q.rz, near = Math.abs(along); if (Math.abs(side) < wide / 2 + 3 && (near < 5 || along * (r.gx * q.dx + r.gz * q.dz) < 0 && near < 5 + r.v * time)) return false; }
    let ok = true, hard = false; for (const o of D.lists[b.road]) { const d = b.s - o.s - o.hl - c.hw - .6; if (d < -(2 * o.hl + 2 * c.hw + 1.2)) continue; if (d < (o.v < .5 ? .2 : o.v * time + 2)) { ok = false; if (d < o.v * o.v / 4 + 3) hard = true; } }
    // nobody lets him over: he pushes in as soon as those who come can still stop
    if (!ok && !hard && c.wait > PATIENCE && b.claim !== c) b.claim = c; return ok;
  }
  /** once per step, before the drivers */
  step(dt) {
    const D = this.D, r = D.rider, far = (r.x - 6) ** 2 + (r.z + 1456) ** 2, on = !D.staged && far < LIVE ** 2; if (on && !this.active) { this.all.forEach((c, i) => { c.pu = c.u = flow[i][3]; c.v = 4; c.wait = 0; c.box = null; }); for (const L of this.boxes.values()) for (const b of L) b.claim = null; } this.active = on; this.seen = on && far < SEEN ** 2; if (!on) return;
    if (this.cars.length < this.all.length) this.cars = this.all.filter(c => { const z = this.sizes[c.kind.id]; if (z && !c.size) { c.size = z; c.hw = z[0] / 2; c.hl = z[2] / 2; } return !!z; }); // some kinds come a little later
    const low = r.y != null && r.y < 0; // the rider is in the underpass, below all this
    for (const c of this.cars) {
      let gap = 1e9, lead = 0; const x = this.x(c), z = centre(c.line, x), near = (g, v) => { if (g < gap) { gap = g; lead = v; } };
      for (const o of this.cars) if (o !== c && o.line === c.line) near((((o.u - c.u) % LOOP) + LOOP) % LOOP - o.hl - c.hl, o.v);
      const body = (X, Z, along, across) => { const d = (X - x) * c.dir; if (d > 0 && Math.abs(Z - centre(c.line, X)) < c.hw + across + .35) near(d - c.hl - along, 0); };
      if (!low && Math.abs(r.x - x) < 20) body(r.x, r.z, .5, 1.0); // the rider in the way
      for (const b of this.boxes.get(c.line) ?? []) {
        const d = this.to(c, b); if (d < -.5 || d > 25) { if (d < -.5 && this.past(c, b) < 1) for (const o of D.lists[b.road]) if (Math.abs(o.s - b.s) < 12) { const p = D.roads[b.road].at(o.s, this.p); body(p.x + p.rx * o.lat, p.z + p.rz * o.lat, o.hw, o.hl); } continue; }
        // over only in one go: there must be room behind the street as well
        const go = c.box === b || this.free(c, b) && gap > d + b.x1 - b.x0 + 2 * c.hl + 1.5; if (d < 1.5 && go) c.box = b; if (!go) near(d + .4, 0);
      }
      if (c.box && this.past(c, c.box) > .4) { if (c.box.claim === c) c.box.claim = null; c.box = null; }
      const s1 = 1.3, want = s1 + Math.max(0, c.v * .9 + c.v * (c.v - lead) / 3.4), stop = c.halt || c.hit > 0; let a = stop ? -5 : 1.4 * (1 - (c.v / c.v0) ** 4 - (want / Math.max(gap, .3)) ** 2); a = clamp(a, -7, 1.4);
      const v = Math.max(0, c.v + a * dt), go = Math.max(0, Math.min(v * dt, gap - .5)); c.braking = a < -.8 || v < .1; c.v = Math.min(v, go / dt + .05); c.wait = c.v < .4 ? c.wait + dt : 0; c.pu = c.u; c.u += go; if (c.u >= LOOP) { c.u -= LOOP; c.pu -= LOOP; }
      c.hit = Math.max(0, c.hit - dt); if (c.hazard > 0 && (c.hazard -= dt) <= 0) { c.hazard = 0; c.halt = false; }
    }
    for (const L of this.boxes.values()) for (const b of L) if (b.claim && (b.claim.wait === 0 && b.claim.box !== b || this.to(b.claim, b) > 6)) b.claim = null;
  }
  /** what the drivers on the two streets see of them */
  ghosts(G) {
    if (!this.active) return; const D = this.D;
    for (const c of this.cars) for (const b of this.boxes.get(c.line) ?? []) {
      const over = c.box === b; if (!over && b.claim !== c) continue; const P = D.roads[b.road].at(b.s, this.p), w = P.w / 2; let lo = -w, hi = w, side = 1e9, past = -1e9; // side to past: his body. Who is already between the edges minds only that
      if (over) { const x = clamp(this.x(c) - c.dir * (c.hl + .3), b.x0, b.x1), l = (x - P.x) * P.rx, n = (this.x(c) - P.x) * P.rx; side = n - c.hl - .2; past = n + c.hl + .2; if (c.dir * P.rx > 0) lo = l; else hi = l; } // behind him the street is free again
      if (hi - lo > .1) G.push(new Ghost(b.road, c, b.s, c.hw + .5, lo, hi, b.s - c.hw - .5, side, 0, false, past));
    }
  }
  /** place and lean of c between two steps, f = 0..1 */
  pose(c, f, terrain, m) {
    const u = c.pu + (c.u - c.pu) * f, x = this.x(c, u), z = centre(c.line, x), s = c.dir, a = centre(c.line, x - s), b = centre(c.line, x + s); let up = 0;
    for (const q of this.boxes.get(c.line) ?? []) up = Math.max(up, smooth((2 - Math.max(q.x0 - x, x - q.x1)) / 2)); // the street lies a little higher
    const y = terrain.height(x, z) + .055 + .05 * up, rise = (terrain.height(x + s, b) - terrain.height(x - s, a)) / Math.hypot(2, b - a), l = Math.hypot(2, b - a); c.x = x; c.y = y; c.z = z; c.ch = 2 * s / l; c.sh = (b - a) / l; c.h = Math.atan2(c.sh, c.ch); c.cp = 1 / Math.sqrt(1 + rise * rise); c.sp = -rise * c.cp; c.vx = c.ch * c.v; c.vz = c.sh * c.v;
    const e = m.elements, { ch, sh, cp, sp } = c; e[0] = sh; e[1] = 0; e[2] = -ch; e[3] = 0; e[4] = ch * sp; e[5] = cp; e[6] = sh * sp; e[7] = 0; e[8] = cp * ch; e[9] = -sp; e[10] = cp * sh; e[11] = 0; e[12] = x; e[13] = y; e[14] = z; e[15] = 1;
  }
}
