// The town streets for the bike (src/town/net.js). Each street is a road like Murree Road: place, side, heading, width. The rider
// chooses by riding. Beside a mouth the road that he is on lets go of the bike when he steers to that side; as soon as the bike
// points into the new street, that street has it and the steering runs straight along it. Nothing pulls back to the old road.
import { FEEL, clamp, follow } from './handling.js';
const wrap = a => a - 2 * Math.PI * Math.round(a / (2 * Math.PI)), TAKE = .8, HIGH = 2.4, NEAR = 7.8; // radians to a street where it takes the bike; metres above or below that do not count
/** 0 along the road (either way), 90 degrees across */
const cross = (h, a) => { const d = Math.abs(wrap(h - a)); return d > Math.PI / 2 ? Math.PI - d : d; };

export class Streets {
  constructor(ride, town) { this.ride = ride; this.town = town; this.frames = new Map(); this.q = {}; this.m = {}; this.leave = 0; this.to = null; this.look = this.side = this.calm = this.on_ = 0; ride.streets = this; }
  /** a street as a frame of the ride */
  frame(S) {
    let f = this.frames.get(S.id); if (f) return f; const self = this; f = { P: S.path, side: 0, lo: 0, hi: S.path.length - 1, loop: false, street: S, more: S.pack ? 6 : 0, prev: null, next: null,
      /** the place on Murree Road where this street belongs, for all that knows only the main road */ get edge() { return self.beside(); } };
    f.prev = this.goesOn(S.a, S) ? f : null; f.next = this.goesOn(S.b, S) ? f : null; if (this.town.part) f.bars = [this.barred(S.a, S), this.barred(S.b, S)]; this.frames.set(S.id, f); return f; // a street that just stops is the end of the road: the bike rolls out there
  }
  /** does the widest way on lie behind barriers (isb-part.js)? Then he slows down in time for the slip road beside them */
  /** 3: a ring ahead, with still hands he slows down before its island. 2: he slows down and moves over. 1: the way on is as wide as the closed one beside it, he only moves over. 0: nothing */
  barred(n, S) { if (S.a === S.b) return 0; let open = 0, shut = 0; for (const e of this.town.edges) if ((e[1] === n.id || e[2] === n.id) && this.town.by[e[0]] !== S) { if (this.town.by[e[0]].shut) shut = Math.max(shut, e[6]); else open = Math.max(open, e[6]); } if (S.pack && n.kind === 'roundabout' && (S.a === n ? S.b : S.a).kind !== 'roundabout') return 3; if (shut >= open && this.corner(n, S)) return 3; return shut > open ? 2 : shut && shut === open ? 1 : 0; }
  /** is the only open way on a short street round a real corner? To move over towards it would lead him into the kerb: he slows down and waits for the key */
  corner(n, S) {
    const T = this.town, out = n.ends.filter(e => e.S !== S && (e.s < 1 || !e.S.oneway)); if (!S.pack || out.length !== 1) return false;
    const far = (B, first) => { const e = first ? B.edges[0] : B.edges.at(-1); return T.nodes[e[1]] === n ? T.nodes[e[2]] : T.nodes[e[1]]; }, me = far(S, S.a === n), to = far(out[0].S, out[0].s < 1), x = to.x - n.x, z = to.z - n.z, u = n.x - me.x, v = n.z - me.z, l = Math.hypot(x, z);
    return l < 40 && x * u + z * v < .5 * l * Math.hypot(u, v);
  }
  /** how far a bike with still hands has to move over before such an end (metres to the right, never more than it takes to reach the way that is open) */
  over(n, S, lat) {
    if (this.barred(n, S) > 2) return 0;
    let b = null, w = 0; const p = this.f ??= {}; for (const { S: B, s } of n.ends) if (B !== S && (s < 1 || !B.oneway) && B.edges[0][6] > w) { w = B.edges[0][6]; b = [B, s]; } if (!b) return 0;
    const N = S.b === n ? S.path.at(S.path.length, p) : S.path.at(0, p), g = S.b === n ? 1 : -1, { x, z, w: N0 } = N, rx = N.rx * g, rz = N.rz * g; b[0].path.at(b[1] < 1 ? Math.min(12, b[0].path.length) : Math.max(0, b[1] - 12), p); let to = (p.x - x) * rx + (p.z - z) * rz; if (S.edges[0][6] < 7) to = clamp(to, 1 - N0 / 2, N0 / 2 - 1); /* a road of two lanes: he stays on it, for the slip road bends away at its very end */ const off = to - lat, free = this.barred(n, S) === 2 ? 1.2 : Math.max(1.2, p.w / 2 - 1.8); return Math.abs(off) < free || Math.sign(off) !== Math.sign(to) ? 0 : off - Math.sign(off) * free;
  }
  /** a join counts too: Murree Road begins there */
  goesOn(n, S) { return !!n.join || S.a === S.b /* a ring goes on with itself */ || this.town.edges.some(e => this.town.by[e[0]] !== S && !this.town.by[e[0]].shut && (e[1] === n.id || e[2] === n.id)) || S.edges.some(e => e[1] === n.id && e !== S.edges[0]); }
  beside() { const { x, z } = this.ride.pos; let b = null, d = 1e18; for (const n of this.town.joins) { const k = (n.x - x) ** 2 + (n.z - z) ** 2; if (k < d) { d = k; b = n; } } if (!b) return 0; const w = this.ride.route.ways?.find(w => w.id === b.join.road), R = this.ride.route; return w ? R.toLoop(w.dir, w.from + (w.to - w.from) * b.join.s / w.path.length) : R.toLoop(b.join.road, b.join.s); }
  /** the ride road at a join near the bike: { road, s, e, a, y } */
  main() {
    const r = this.ride, { x, z } = r.pos; for (const n of this.town.joins) { if ((n.x - x) ** 2 + (n.z - z) ** 2 > 900) continue; const P = r.route[n.join.road], o = this.m; let s = n.join.s; for (let i = 0; i < 4; i++) { P.at(s, o); s = clamp(s + (x - o.x) * o.dx + (z - o.z) * o.dz, 0, P.length - 1); } P.at(s, o); const lat = (x - o.x) * o.rx + (z - o.z) * o.rz; return { road: n.join.road, s, e: Math.abs(lat) - o.w / 2, lat, a: o.a, y: o.y }; } return null;
  }

  /** once per step, before the steering: is there a mouth on the side of the hand? leave 0..1 = how much the present road has let go.
   *  Gives the hand as the bike gets it: a key that goes down a little before the mouth waits for it, and a key that is still down when
   *  the new street has the bike does not turn it round at once */
  hand(dt, input, p) {
    const r = this.ride, st = r.st, h = input.steer, sd = Math.abs(h) > .4 ? Math.sign(h) : 0; let k = 1, slow = 0; this.on_ = 0; if ((this.look -= dt) <= 0 || sd !== this.side) { this.look = .05; if (sd !== this.side) { this.calm = 0; this.key = 0; } this.side = sd; this.to = sd && !this.calm && !r.wheelUp ? this.mouth(sd, p) : null; }
    if (sd) this.last = sd; this.key = sd ? (this.key ?? 0) + dt : 0; if (this.slid?.t > 0) { this.slid.t -= dt; if (this.to?.slip && (sd === -this.slid.sd ? this.key < .7 : this.to.S === this.slid.from)) this.to = null; } /* just on a slip road: a short touch the other way is a correction, not a wish to go back. And the wide road that he came from still lies under its first metres on both sides */
    const t = this.to; if (t?.slip) { const way = t.d - st.v * (.05 - this.look), h = st.heading * sd; if (!r.loose && (way < 0 && t.room < 2.6 && this.glide(t.S) || st.v > 13 && way < st.v * .7 && this.key > .35 && this.glide(t.S, .8) /* fast: the slip road leaves quicker than he can move over, so it takes him as soon as he is well on its asphalt */)) return { ...input, steer: h > .1 ? 0 : input.steer * .15 }; const O = r.frame.street; if (O && O.a === O.b && way < 2) k = h > t.turn + .1 ? 0 : 1; /* a ring bends away from the street that leaves it: beside its mouth the key turns the bike in */ else if (way < 6 + st.v * 3) k = h > clamp(t.turn + .14, .22, .5) || t.room < 1.2 ? 0 : .6; /* a slip road: he moves over to the edge and glides in, he does not turn round */ }
    else if (t && st.v < 13 && !(r.loose && st.heading * sd > .7 + Math.max(0, t.turn - 1.3) /* a sharp side street needs more */ && t.d - st.v * (.05 - this.look) >= t.from) /* he is well across the road before the mouth: the key means turning round */) { const way = t.d - st.v * (.05 - this.look); if (way < t.from) this.on_ = 1; else if (way < t.from + (t.room < 2.4 && t.turn > .5 ? 3 + st.v * 1.2 : 1.5 + st.v * .7) && t.room < (t.turn > .5 ? 4.4 : 3.2)) k = .15; // beside the kerb the key can only mean that street
      if (!this.on_ && !r.frame.street && t.turn > .25 && way < t.from + 4 + st.v * 3.2) { const left = t.room - Math.max(0, st.latVel * sd * r.dir) * .5; if (left < 1.5 || st.heading * sd > .22 && t.room < 3.4) k = 0; else if (left < 2.1) k = .15; if (t.turn > .5 && t.room < 5.6 && st.heading * sd > .1 && way < t.from + 2 + st.v * 1.2) k = Math.min(k, st.heading * sd > .18 ? 0 : .15); /* also from the middle of the lane: who points far to the side before the arc begins cuts the corner */ } // an early key: the bike moves over gently and keeps clear of the kerb, so that it has room to turn in. Not in the streets: there a key held across the road means turning round
      const pace = clamp(Math.sqrt(FEEL.push * .62 * t.R), 4.6, 9); if (t.turn > .5 && (t.w < 5.8 || t.turn > 1.8) && st.v > pace && way < t.from + (st.v * st.v - pace * pace) / 9 + 1.5) { slow = clamp((st.v - pace) * .5, .25, .8); if (way > t.from) k = .15; } } // the hand waits for a narrow mouth, and the bike is slow enough there
    if (sd && r.frame.street?.pack && this.early(sd)) k = 0;
    if (this.calm > 0) { this.calm -= dt; k = .15; } this.leave = follow(this.leave, this.on_, this.on_ ? 9 : 5, dt); if (this.leave < .01) this.leave = 0; return k < 1 || slow ? { ...input, steer: h * k, brake: Math.max(input.brake, slow), throttle: slow ? 0 : input.throttle } : input;
  }
  /** A wide road ends in a fork (Islamabad), and the way on the side of the key begins nearer to the middle than the bike: a turn now
   *  leads into the kerb where the road gets narrow. The key waits until that asphalt is beside the bike */
  early(sd) {
    const r = this.ride, S = r.frame.street, L = S.path.length, { x, y, z } = r.pos, at = r.at, a = S.path.at(clamp(at, 0, L), (this.f ??= {})).a, back = Math.cos(r.heading - a) < 0; if (back ? at > 9 : at < L - 9) return false; const way = a + (back ? Math.PI : 0), w = S.path.at(clamp(at, 0, L), this.f).w; let yes = false;
    for (const { S: B, s } of (back ? S.a : S.b).ends) { if (B === S || s > 1 && B.oneway) continue; const p = B.path.at(clamp(s < 1 ? 9 : s - 9, 0, B.path.length), this.f), b = p.a + (s < 1 ? 0 : Math.PI), t = wrap(b - way) * sd; if (t > .6 && t < 2.6) return false; /* a real turn on that side: the key means that one */ if (t < .12 || t > .6 || p.w > w - 3) continue; const out = ((x - p.x) * -Math.sin(b) + (z - p.z) * Math.cos(b)) * sd; /* how far he is on the outer side of its middle line */ if (out > p.w / 2 - .6 && Math.abs(p.y - y) < HIGH && wrap(r.heading - way) * sd > -.1) yes = true; }
    return yes;
  }
  /** onto a slip road whose asphalt is under the wheels already: the other road has the bike from this step on, nothing moves */
  glide(S, room = .15) {
    const r = this.ride, { x, y, z } = r.pos, q = this.town.near(x, z).find(q => q.S === S); if (!q || q.e > -room || Math.abs(q.y - y) > 1) return false; const c = Math.cos(r.heading - this.town.dir(q)); if (S.oneway && c < 0) return false;
    const h = r.heading; if (this.to?.slip) this.slid = { t: 3, sd: this.last, from: r.frame.street }; r.other = null; r.frame = this.frame(S); r.at = clamp(q.s, 0, S.path.length - 1); r.dir = c < 0 ? -1 : 1; const l = r.project(x, z, r.o); r.lat = l; r.st.heading = wrap(h - r.o.a - (r.dir < 0 ? Math.PI : 0)); this.enter(); if (this.calm) this.calm = 3; /* the held key meant this road, not a turn on it */ r.place(); r.rest = y - r.pos.y; r.road = r.p; return true;
  }
  /** the turn into the street: as wide as the corner lets the bike go, and slow enough for that */
  shape() { const t = this.to; if (!t || !this.on_) return; const st = this.ride.st, left = wrap(t.out - this.ride.heading) * this.side, R = clamp(t.turn > .5 ? left > .3 ? t.side / (1 - Math.cos(left)) : 8 : t.R, 2.4, 8); /* from where the bike is and points now the arc ends on the middle line of the street: with the first radius kept or made smaller on the way it cut the near corner */ st.circle = R; st.pace = clamp(Math.sqrt(FEEL.push * .62 * R), 4.6, 9); st.pivot = 0; this.ride.out = 0; }
  /** the nearest street that leaves on side sd within reach: { S, d: metres to its middle line, R: the radius that fits } */
  mouth(sd, p) {
    const r = this.ride, T = this.town, { x, z } = r.pos; if (!T.near(x, z).length) return null; const d = r.dir, own = r.frame.street, hw = p.w / 2, lat = r.loose ? r.latNow : r.lat, side = sd * d, far = 9 + r.st.v * 3.3, o = this.q; let best = null;
    for (let l = -2; l <= far; l += 1) {
      r.here(o, d * l); const out = (hw + 1.4) * side, u = o.x + o.rx * out, v = o.z + o.rz * out; for (const q of T.near(u, v)) { if (q.S === own || q.S.shut || q.e > -.25 || cross(o.a, T.dir(q)) < (q.S.pack ? .03 : .2) || Math.abs(q.y - r.pos.y) > HIGH) continue;
        const a = T.dir(q), P = q.S.path, at = P.at(q.s, (this.a ??= {})), slip = q.S.pack && cross(o.a, a) < .6 && !(own?.oneway && Math.cos(a - o.a) * d < 0) /* a slip road beside a wide road: it is open from where its asphalt lies outside the edge */, k = -(o.dx * -at.dz + o.dz * at.dx) * d, off = ((x - at.x) * -at.dz + (z - at.z) * at.dx), way = slip ? l - 1.5 : Math.abs(k) > .15 ? off / k : 99; // metres along the present road to the middle line of the street
        if (!slip && way < -(q.w / 2 + 1) / Math.abs(k) || way > far + 3) continue; if (!best || way < best.d) { const fx = o.dx * d, fz = o.dz * d, e = Math.cos(a) * o.rx + Math.sin(a) * o.rz, g = e * side < 0 ? -1 : 1; best = { S: q.S, slip, d: way, side: way * Math.abs(k) /* straight across to its middle line */, out: a + (g < 0 ? Math.PI : 0), a, w: q.w, turn: Math.acos(clamp((Math.cos(a) * fx + Math.sin(a) * fz) * g, -1, 1)) }; } /* the way out on this side */ } if (best) break; }
    if (!best || sd > 0 && T.island(x, z, 24)) return null; /* an island: the way to the right leads round it */ best.room = hw - side * lat; const room = Math.max(.5, best.room) + 1; best.R = best.turn < .8 ? 7 : clamp(Math.max(room * .9, Math.min(best.d + .4, 7)), 2.6, 7); best.from = best.R * Math.tan(best.turn / 2) + .7;
    // a narrow mouth: the widest turn that still clears the near corner of the kerb (x along the road, y to the side of the hand)
    if (best.turn > .5 && (best.w < 5.8 || best.turn > 1.8)) { const y = best.room, x = y / Math.tan(best.turn) - best.w / 2 / Math.sin(best.turn), T = Math.tan(best.turn / 2), fits = (R, e) => Math.hypot(x + R * T + e, R - y) < R - .55; let R = best.R, e = .5; while (R > 2.4 && !fits(R, e)) R -= .3; if (R <= 2.4) { R = 2.4; e = 0; } best.R = R; best.from = R * T + e; }
    return best;
  }

  /** while the bike is loose: does another road have it now? True when this file has given the place, false when Ride.near should go on */
  near() {
    const r = this.ride, T = this.town, { x, y, z } = r.pos, own = r.frame.street, list = T.near(x, z); if (!own && !list.length) return false;
    const M = this.main(), h = r.heading, score = (e, a) => Math.max(0, e) * .9 + cross(h, a) + (e > 2.5 ? 2 : 0); let mine = 1e9, best = null, bs = 1e9; const was = this.behind || 0; this.behind = this.far = false; if (T.part) { let e = 99, shut = false; for (const q of list) if (Math.abs(q.y - y) < HIGH) { if (!q.S.shut) e = Math.min(e, q.e); else if (q.e < 0) shut = true; } this.behind = shut && e > 3 && e; this.least = this.behind ? Math.min(this.least ?? 99, e) : undefined; this.far = this.behind > Math.max(12, this.least + 3) && was > 0 && e > was; } // behind the barriers he only walks, and 12 m from the open road he can only turn round. Who is deeper already has 3 m to turn, counted from the nearest place he reached
    for (const q of list) { if (q.S.shut || Math.abs(q.y - y) > HIGH) continue; const k = score(q.e, T.dir(q)); if (q.S === own) mine = k; else if (k < bs && q.e < 1.2) { bs = k; best = q; } }
    if (own) {
      if (M && Math.abs(M.y - y) < HIGH) { const k = score(M.e, M.a) + (M.e < 0 ? 0 : .4); if (k < bs) { bs = k; best = M; } if (M.e < -1.2 && T.outside(x, z, y) > .8) { bs = -1; best = M; } }
      if (best && bs < mine - (this.slid?.t > 0 ? .7 /* just taken by a slip road: he stays on it */ : .25) && (bs < TAKE || mine > 1.6 || bs < 0)) { if (best === M) { this.home(M); return false; } this.take(best); }
    } else { r.latNow = r.project(x, z, r.p); const e = Math.abs(r.latNow) - r.p.w / 2, k = score(e, r.p.a); if (!best || !(bs < k - .25 && (bs < TAKE || e > 1.2)) || e < -2.5) return false; this.take(best); }
    r.latNow = r.project(x, z, r.p); return true;
  }
  /** is the bike beside the street itself, not before its start or behind its end? */
  on() { const { at, frame: { P }, pos } = this.ride; return !this.town.island(pos.x, pos.z, 6.5) && !this.close() && at > .7 && at < P.length - 1.05; }
  /** An island ahead: with still hands the bike goes round it on the left and into the left lane of the street that leads on best.
   *  Gives the way that it should point to, or null. way = where the road goes; hand = -1..1 */
  round(way, hand) {
    const r = this.ride, { x, z } = r.pos, o = this.town.island(x, z, 24); this.most = 99; if (!o) return (this.line = null); const D = Math.hypot(o.x - x, o.z - z), to = Math.atan2(o.z - z, o.x - x);
    if (r.loose && D < 12 && Math.abs(hand) > .3) { this.line = null; this.by = true; if (r.st.held > .4) this.most = 6.2; /* a held key is a bend, not a small correction */ const a = wrap(to - r.heading), R = Math.min(D - .05, o.r + 1); return Math.cos(a) > 0 && Math.abs(Math.sin(a)) * D < R ? to - (a > -.1 ? 1 : -1) * Math.asin(R / D) : r.heading; } // who steers chooses: no street pulls him, he only shies away from the island. Then a new line from there
    if (!this.line) { const h = this.by && r.loose ? r.heading : way; if (D > NEAR && Math.cos(to - h) < .3 || !this.plan(o, h, D, to)) return null; this.by = false; }
    const L = this.line, n = L.length; let i = this.li; for (let k = i; k < Math.min(n, i + 14); k++) if ((L[k][0] - x) ** 2 + (L[k][1] - z) ** 2 < (L[i][0] - x) ** 2 + (L[i][1] - z) ** 2) i = k; this.li = i; if (i > n - 4 || Math.hypot(L[i][0] - x, L[i][1] - z) > 3.5) { this.line = null; this.by = r.loose; return null; }
    const v = r.st.v, j = Math.min(n - 1, i + Math.round((2.2 + v * .42) * 2)); for (let k = i; k < Math.min(n - 1, i + 50); k++) this.most = Math.min(this.most, Math.sqrt(L[k][2] ** 2 + 5 * Math.max(0, k - i) * .5)); return Math.atan2(L[j][1] - z, L[j][0] - x);
  }
  /** the line: a point every half metre, with the speed that its bends allow */
  plan(o, h, D, to) {
    const { x, z } = this.ride.pos, q = this.e ??= {}, R = Math.min(o.r + 1.5, Math.max(D, o.r + .8)); let best = null, least = 1.1; for (const { S, s } of o.N.ends) for (const g of [1, -1]) { if (g < 0 && (S.oneway || s < 12) || g > 0 && s > S.path.length - 12) continue; const a = S.path.at(clamp(s + g * 9, 0, S.path.length - 1), q).a + (g < 0 ? Math.PI : 0), t = wrap(a - h), k = Math.abs(t) + (t > .3 ? .2 : 0) /* the easy way is on the left */; if (k < least) { least = k; best = [S, s, g]; } } if (!best) return false;
    const [S, s, g] = best, lane = d => { const p = S.path.at(clamp(s + g * d, 0, S.path.length - 1), q), l = -p.w / 4 * g; return [p.x + p.rx * l, p.z + p.rz * l]; }, G = lane(10), P = [[x, z]], add = (u, v) => { const [a, b] = P.at(-1), m = Math.hypot(u - a, v - b), n = Math.max(1, Math.round(m * 2)); for (let i = 1; i <= n; i++) P.push([a + (u - a) * i / n, b + (v - b) * i / n]); };
    // the shortest way that keeps the island on its right: to the circle, along it, and off it
    const gx = G[0] - o.x, gz = G[1] - o.z, d = Math.hypot(gx, gz), a = to + Math.PI + Math.acos(clamp(R / D, -1, 1)), b = Math.atan2(gz, gx) - Math.acos(clamp(R / d, -1, 1)); let arc = wrap(b - a); const ux = G[0] - x, uz = G[1] - z, ul = Math.hypot(ux, uz), off = ((o.x - x) * -uz + (o.z - z) * ux) / ul /* how far right of the straight line the island lies */, along = ((o.x - x) * ux + (o.z - z) * uz) / ul;
    const right = (o.N.z - z) * Math.cos(h) - (o.N.x - x) * Math.sin(h) < -1.6; /* he rides on the wrong half of the road: seen from the crossing, for the island may stand beside it */ if (!(along < 0 || off > R || right && off < -R)) { if (right) return false; if (arc < 0) arc = off < 0 && arc < -1 ? arc + 2 * Math.PI : 0; const n = Math.max(1, Math.round(arc / .12)); for (let i = 0; i <= n; i++) { const t = a + arc * i / n; add(o.x + Math.cos(t) * R, o.z + Math.sin(t) * R); } }
    add(...G); add(...lane(16)); add(...lane(24)); for (let n = 0; n < 24; n++) { for (let i = 1; i < P.length - 1; i++) for (const c of [0, 1]) P[i][c] = (P[i - 1][c] + 2 * P[i][c] + P[i + 1][c]) / 4; if (n > 8) for (let i = 2; i < P.length - 1; i++) this.inside(P[i], o); }
    for (let i = 0; i < P.length; i++) { const A = P[Math.max(0, i - 3)], C = P[Math.min(P.length - 1, i + 3)], B = P[i], w = Math.abs(wrap(Math.atan2(C[1] - B[1], C[0] - B[0]) - Math.atan2(B[1] - A[1], B[0] - A[0]))) / 1.5; P[i][2] = i < 3 || i > P.length - 4 ? 99 : Math.max(4.5, Math.sqrt(10 / Math.max(w, .001))); } this.line = P; this.li = 0; return true;
  }
  /** a point of the line keeps 1.1 m from the pavements and .9 m from the island */
  inside(p, o) {
    const dx = p[0] - o.x, dz = p[1] - o.z, d = Math.hypot(dx, dz), move = m => { p[0] += dx / d * m; p[1] += dz / d * m; }; if (d < o.r + .9) return move(o.r + .9 - d); let b = null; for (const q of this.town.near(p[0], p[1])) if (!b || q.e < b.e) b = q; const e = b ? b.e : 9; if (Math.min(e, d - o.rim) < -1.1) return;
    if (d - o.rim < e) move(o.rim - 1.1 - d); else { const a = this.town.dir(b), l = Math.sign(b.lat) * Math.min(e + 1.1, b.d); p[0] += Math.sin(a) * l; p[1] -= Math.cos(a) * l; }
  }
  /** is he on his way to the island, and so near that he rides free round it? */
  close() { const r = this.ride, o = this.town.island(r.pos.x, r.pos.z, NEAR); return !!o && (o.x - r.pos.x) * Math.cos(r.heading) + (o.z - r.pos.z) * Math.sin(r.heading) > -1; }
  take(q) { const r = this.ride, from = r.frame.street, slip = this.to?.slip && this.to.S === q.S, wants = this.to?.slip && !slip || this.fork(q) /* the held key means another road, that begins here too */; r.other = null; r.frame = this.frame(q.S); r.at = clamp(q.s, 0, q.S.path.length - 1); if (q.S.pack && this.last && !wants && Math.cos(r.heading - this.town.dir(q)) > .88 /* it runs his way */) this.slid = { t: 3, sd: this.last, from }; this.enter(); if (slip && this.calm) this.calm = 3; else if (wants) this.calm = 0; }
  /** a turn over a ring (Jinnah Avenue to Faisal Avenue): the ring has the bike for a few metres, then the street that he wants begins on the side of the key */
  fork(q) {
    const sd = this.side; if (!sd || !q.S.pack || q.S.a !== q.S.b || Math.cos(this.ride.heading - this.town.dir(q)) < 0) return false; const f = this.f ??= {};
    for (const n of this.town.nodes) for (const { S, s } of n.ends) { if (S !== q.S || s < q.s - 4 || s > q.s + 14) continue; const a = S.path.at(s, f).a; for (const { S: B, s: b } of n.ends) { const t = B === S || B.shut || b > 1 ? 0 : wrap(B.path.at(Math.min(6, B.path.length), f).a - a) * sd; if (t > .2 && t < 2) return true; } } return false;
  }
  /** a new road: it needs a new half second of the hand before the bike turns round on it */
  enter() { const st = this.ride.st; st.held = 0; st.free = 0; this.to = null; this.leave = 0; this.calm = this.side ? 1 : 0; st.circle = FEEL.circle; st.pace = FEEL.pace; }
  /** on Murree Road, or on a road beside or below it */
  home(M) {
    const r = this.ride, R = r.route; r.other = null; this.enter(); const way = r.ways.list.find(f => f.way.id === M.road); if (way) { r.frame = way; r.at = M.s; return; }
    const side = M.road === 'south' ? 1 : 0, F = r.pieces[side], l = R.toLoop(M.road, M.s); if (l > F[1].lo && l < F[1].hi) { r.frame = F[1]; r.at = l; } else { r.frame = l <= F[1].lo ? F[0] : F[2]; r.at = M.s; }
  }
  /** along a street, once per step: past its end the bike is on its own until the next road has it */
  step() { const r = this.ride, f = r.frame; if (this.close()) { r.place(); r.release(); return; } if (r.at > .6 && r.at < f.P.length - 1 || !(r.dir > 0 ? r.at > 1 : r.at < 1)) return; r.at = clamp(r.at, -f.more, f.P.length - 1e-3 + f.more); r.place(); if (f.street.pack && this.on2(f.street)) return; r.release(); if (f.street.pack) this.calm = Math.max(this.calm, .7); /* a held key means the road ahead, not a turn in the gap between two pieces */ }
  /** the same road goes on as the next street (a bridge, a new name): it has the bike at once */
  on2(S) {
    const r = this.ride, N = r.dir > 0 ? S.b : S.a, way = r.p.a + (r.dir > 0 ? 0 : Math.PI), key = this.calm, o = this.m; let b = null, m = .35;
    for (const { S: T, s } of N.ends) for (const g of [1, -1]) { if (T === S && S.a !== S.b /* a ring goes on with itself */ || g < 0 && (T.oneway || s < 20) || g > 0 && s > T.path.length - 20) continue; const k = Math.abs(wrap(T.path.at(clamp(s + g * 6, 0, T.path.length - 1), o).a + (g < 0 ? Math.PI : 0) - way)); if (k < m) { m = k; b = T; } }
    if (b === S) this.to = null; /* over the seam of a ring he is still on the same road */ if (!b || !this.glide(b, .7)) return false; this.calm = Math.max(key, this.side && b !== S ? .4 : 0); return true;
  }
  /** puts the bike on a street: for a saved place and for tests */
  put(S, s, lat = 0, dir = 1) { const r = this.ride; r.go(r.s); r.frame = this.frame(S); r.at = clamp(s, 1, S.path.length - 2); r.dir = dir; r.lat = lat; r.place(); r.road = r.p; }
  /** the street at a place in the world, for a saved place */
  putAt(x, z, heading) { let b = null; for (const q of this.town.near(x, z)) if (!q.S.shut && q.e < 1 && (!b || cross(heading, this.town.dir(q)) + q.d * .1 < cross(heading, this.town.dir(b)) + b.d * .1)) b = { ...q }; if (!b) return false; const a = this.town.dir(b), d = Math.cos(heading - a) >= 0 ? 1 : -1; this.put(b.S, b.s, clamp(b.lat, -b.w / 2 + .7, b.w / 2 - .7), d); return true; }
}
