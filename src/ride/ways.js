// Second ways: a road that leaves the main one on the left, runs beside or below it and joins it again (core/route.js, ways).
// The rider chooses by riding. Where both roads still share the asphalt, a line between them decides whose road the bike follows:
// left of it the way, right of it the main road. Only the road that is followed changes; the place and the heading of the bike stay.
const SLACK = [0.6, 0.4], HIGH = 2.4; // metres left of the line where the way takes the bike, and where it gives it back; roads further above or below the bike do not count

export class Ways {
  constructor(ride) {
    this.ride = ride; const { route } = ride, self = this; this.q = {}; this.w = {};
    this.list = (route.ways ?? []).map(way => ({ P: way.path, side: way.side, lo: 0, hi: way.path.length - 2, loop: false, way, prev: ride.pieces[way.side][1], next: ride.pieces[way.side][1], m: 0, /** the same place along the main road, for the map and the menu */ get edge() { return route.toLoop(way.dir, self.main(this, ride.frame === this ? ride.at : 0)); } }));
  }
  /** metres along the main carriageway beside a place on the way */
  main(f, at) { const w = f.way; return w.from + (w.to - w.from) * Math.min(1, Math.max(0, at / f.way.path.length)); }
  /** follow the main road again, beside the place where the bike is */
  home(f) {
    const r = this.ride, w = f.way, P = r.route[w.dir], n = P.nearest(r.pos.x, r.pos.z, Math.max(0, w.from - 60), w.to + 60); this.take(r.pieces[w.side][1], r.route.toLoop(w.dir, n.s));
  }
  /** where the bike is now, between two steps: along() has moved it on, place() has not run yet */
  spot() { const r = this.ride, p = r.here(this.w), l = r.lat; r.pos.x = p.x + p.rx * l; r.pos.z = p.z + p.rz * l; }
  take(frame, at) {
    const r = this.ride, { x, z } = r.pos, a = r.here(this.w).a, y = r.pos.y; r.frame = frame; r.at = at; const lat = r.project(x, z, this.q); if (r.loose) { r.latNow = lat; return; }
    let turn = a - this.q.a; turn -= 2 * Math.PI * Math.round(turn / (2 * Math.PI)); r.lat = lat; r.st.heading += turn; r.place(); r.rest = y - r.pos.y; r.pos.y = y; // the height changes softly
  }
  /** once per step, while the bike follows a road. Gives true when the road has changed */
  step() {
    const r = this.ride, f = r.frame; if (!f.loop && !f.way) return false;
    if (f.way) { if (r.at > f.hi || r.at < 1.5) { this.spot(); this.home(f); return true; } const s = this.main(f, r.at); if (s > f.way.nose[0] + 12 && s < f.way.nose[1] - 12) return false; this.spot(); if (this.left(f) < SLACK[1]) { this.home(f); return true; } return false; }
    for (const g of this.list) {
      if (g.side !== f.side) continue; const s = r.route.side(r.at).s, w = g.way, fork = r.dir > 0 ? s > w.from && s < w.nose[0] + 8 : s < w.to && s > w.nose[1] - 8; if (!fork) continue;
      this.spot(); g.m = g.P.nearest(r.pos.x, r.pos.z).s; if (g.m < 3 || g.m > g.hi - 3 || this.left(g) < SLACK[0]) continue; this.take(g, g.m); return true;
    }
    return false;
  }
  /** where both roads share the asphalt the edge between them is no edge: the bike may cross it, up to the island (crash.js, edges) */
  open(E) {
    const r = this.ride, f = r.frame, far = (o, w) => { if (o.kind === 'open') o.at = Math.max(o.at, w / 2 + 1); };
    if (f.way) { const s = this.main(f, r.at); if (s < f.way.nose[0] - 4 || s > f.way.nose[1] + 4) far(E.R, r.here(this.q).w); return; }
    if (f.loop) for (const g of this.list) if (g.side === f.side) { const s = r.route.side(r.at).s, w = g.way; if (s > w.from && s < w.nose[0] - 4 || s > w.nose[1] + 4 && s < w.to) far(E.L, r.here(this.q).w); }
  }
  /** metres left of the right edge of the way */
  left(g) { const r = this.ride, { x, z } = r.pos; let m = g === r.frame ? r.at : g.m; const p = g.P.at(m, this.q); m += (x - p.x) * p.dx + (z - p.z) * p.dz; g.P.at(m, p); return p.w / 2 - ((x - p.x) * p.rx + (z - p.z) * p.rz); }
  /** while the bike is loose: is one of these roads nearer than the one it follows? own = metres outside of that one */
  loose(own) {
    const r = this.ride, { x, y, z } = r.pos; let best = null, bd = own - 0.6;
    for (const g of this.list) { if (g === r.frame) continue; const w = g.way, b = g.P; if (Math.abs(b.x[b.n >> 1] - x) + Math.abs(b.z[b.n >> 1] - z) > b.n) continue; const n = b.nearest(x, z), p = b.at(n.s, this.q), off = n.d - p.w / 2; void w; if (off < bd && Math.abs(p.y - y) < HIGH) { bd = off; best = { g, at: n.s }; } }
    if (r.frame.way) { const w = r.frame.way, P = r.route[w.dir], n = P.nearest(x, z, Math.max(0, w.from - 60), w.to + 60), p = P.at(n.s, this.q), off = n.d - p.w / 2; if (off < bd && Math.abs(p.y - y) < HIGH) { this.home(r.frame); return true; } }
    if (!best) return false; r.other = null; this.take(best.g, best.at); return true;
  }
}
