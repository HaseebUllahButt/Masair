// The bike in the world: a true place (pos), direction (heading) and speed on the ground. handling.js has the one steering
// for everything. This file gives it the road and meets the world in two ways, which the rider never feels: along a
// carriageway the kerbs are measured beside the bike (cheap, at any speed); across it, or off it, the bike is loose and
// pushed out of everything that is drawn. Call update() at a fixed rate (camera.js runs it at 120 Hz).
import * as THREE from 'three';
import { WHEEL } from '../models/hero.js';
import { B, FEEL, drive, steer, handFor, newState, clamp, follow, smoothstep } from './handling.js';
import { HandCurve } from './hand.js';
import { bumps } from './road.js';
import { Wheelie } from './wheelie.js';
import { Ways } from './ways.js';

export const VMAX = 21.4; // what the bike really reaches on the flat, 77 km/h
const G = 9.81, wrap = a => a - 2 * Math.PI * Math.round(a / (2 * Math.PI));
export { handFor };
const REVERSE = 2.2; // m/s backwards
export const TURN = { across: 0.66, along: 0.42 }; // the angles to the road where the bike gets loose and where the road has it again
// where the riding bike touches things: metres ahead of the middle, height, radius
const FEET = [[0.66, 0.13, 0.085], [-0.64, 0.13, 0.085], [0, 0.13, 0.085], [0.6, 0.5, 0.2], [0, 0.5, 0.26], [-0.7, 0.5, 0.2], [0.32, 1.0, 0.4], [0, 1.0, 0.3]];

/** the pieces of road one can follow: the loop for most of each side, and the last metres of the true road at each end */
function frames(route) {
  const E = 14, [n0, n1] = route.range.north, [s0, s1] = route.range.south, L = route.loop, turn = l => route.side(l).s, piece = (P, side, lo, hi, edge) => ({ P, side, lo, hi, edge, loop: P === L, prev: null, next: null });
  return [[route.north, n0, n1], [route.south, s0, s1]].map(([P, a, b], side) => { const f = [piece(P, side, 0, turn(a + E), a + E), piece(L, side, a + E, b - E), piece(P, side, turn(b - E), P.length - 1, b - E)]; f.forEach((x, i) => { x.prev = f[i - 1] ?? null; x.next = f[i + 1] ?? null; }); return f; });
}

export class Ride {
  constructor(route, s0 = 0) {
    this.route = route; this.path = route.loop; this.st = newState(); this.p = {}; this.o = {}; this.ahead = {}; this.pieces = frames(route); this.frame = this.pieces[0][1]; this.at = 0; this.dir = 1; this.ways = new Ways(this); // the road below a flyover and the like
    this.steer = this.throttle = this.brake = 0; this.cornerLean = 0; this.wheelAngle = 0; this.edge = 0; this.pitch = 0; this.bump = 0; this.bumpV = 0; this.hand = new HandCurve(); this.sus = { f: 0, fv: 0, r: 0, rv: 0, yf: 0, yr: 0 }; this.dive = 0; this.time = 0;
    this.wob = this.wobV = this.lift = this.touching = 0; this.rough = 0; this.crash = null; this.audio = null; // touches and falls: crash.js
    this.loose = false; this.outTo = 1; this.out = this.waits = this.caught = this.freeing = 0; this.room = 99; this.c = 1; this.urge = this.slip = this.st.bend = this.back = this.hold = this.nose = this.foot = this.gaze = this.rest = this.wedge = this.walk = 0; this.round = 1; // turning by hand
    this.wheelUp = false; this.wheelie = new Wheelie(this);
    this.pos = new THREE.Vector3(); this.old = new THREE.Vector3(); this.heading = 0; this.go(s0);
  }
  get v() { return this.st.v; } set v(x) { this.st.v = x; }
  /** metres right of the middle of the carriageway, seen along the road (not along the bike) */
  /** true speed along the way the bike points: below zero while it rolls back */
  get pace() { return this.st.v - this.back; }
  get lat() { return this.st.lat * this.dir; } set lat(x) { this.st.lat = x * this.dir; }
  get lean() { return this.st.lean; }
  get leanTotal() { return this.st.lean + this.cornerLean + this.wob * 0.55 + this.foot * 0.035 + this.wheelie.roll * 0.45; }
  get shake() { return this.st.shake; }
  /** metres along the loop, for the map, the menu and the tests; the last metres of each end count as the end itself */
  get s() { return this.frame.loop ? this.at : this.frame.edge; }
  set s(s) { const L = this.path.length, [n0, n1] = this.route.range.north, [s0, s1] = this.route.range.south; s = ((s % L) + L) % L; if (s > n1 && s < s0) s = s - n1 < s0 - s ? n1 : s0; else if (s > s1) s = s1; const side = s <= n1 ? 0 : 1, F = this.pieces[side]; if (s < F[1].lo) { this.frame = F[0]; this.at = this.route.side(s).s; } else if (s > F[1].hi) { this.frame = F[2]; this.at = this.route.side(s).s; } else { this.frame = F[1]; this.at = s; } void n0; }
  /** the carriageway where the bike is, d metres further along it */
  here(o = {}, d = 0) { const f = this.frame, s = this.at + d; if (f.more) { const k = clamp(s, 0, f.P.length - 1), m = s - k; f.P.at(k, o); if (m) { o.x += o.dx * m; o.z += o.dz * m; o.y += o.grade * m; } return o; } return f.P.at(f.loop ? s : clamp(s, 0, f.P.length - 1), o); } // more: metres that a street goes on straight at its ends, over the gap to the next one
  go(s, lat) { this.wheelie.reset(); this.loose = false; this.dir = 1; this.s = s; const p = this.here(this.p); this.st.lat = lat ?? 0; this.st.latVel = this.st.heading = this.st.lean = this.st.leanV = this.st.tip = this.st.tipV = this.st.back = this.st.over = this.st.held = this.st.bend = this.st.bar = 0; this.hand.x = 0; this.wob = this.wobV = this.slip = this.st.bend = this.back = this.urge = this.gaze = this.foot = this.rest = this.wedge = this.walk = 0; this.cornerLean = 0; this.pitch = Math.atan(p.grade); this.fresh(); this.place(); }

  /** after a fall: beside the bike on this carriageway, looking the way the traffic goes */
  stand() { const st = this.st; this.wheelie.reset(); this.loose = false; if (!this.frame.street || this.frame.street.oneway) this.dir = 1; Object.assign(st, newState()); this.hand.x = 0; this.wob = this.wobV = this.slip = this.st.bend = this.back = this.urge = this.gaze = this.foot = this.rest = this.cornerLean = this.nose = 0; this.fresh(); this.place(); }
  /** nothing is left of the ride before */
  fresh() { this.stuck = this.anew = false; this.went = 0; this.out = this.caught = this.freeing = 0; this.rough = this.fight = this.lastSide = 0; }

  update(dt, input) {
    this.throttle = input.throttle; this.brake = input.brake; if (this.crash?.lift > 0) input = this.crash.rise(dt, input); this.time += dt; const st = this.st, h = this.hand.step(input.steer, st.v, dt); input = { ...input, steer: h, bare: input.steer }; this.steer = h;
    this.wobble(dt, input); input = this.wheelie.step(dt, input); if (this.loose) this.roam(dt, input); else this.along(dt, input); if (this.crash?.falling) return; this.ground2(dt);
    this.wheelAngle += (st.v - this.back) * dt / WHEEL.radius; this.slip *= Math.exp(-6 * dt); st.shake = Math.max(0, st.shake - dt * 2.5);
    // a foot goes down on the inside of the turn, else on the left, where the kerb is
    const slow = st.v < 1.1, s = Math.abs(h) > 0.3 ? Math.sign(h) : this.foot > 0.5 && this.loose ? 1 : -1; this.foot = follow(this.foot, slow ? s : 0, slow ? 5 : 7, dt); if (Math.abs(this.foot) < 1e-4) this.foot = 0;
    // the eyes go to where the bike will be in half a second
    this.gaze = follow(this.gaze, 0.087 * Math.tanh((st.bend * Math.max(st.v, 1.2) * 0.5 + (st.v < 2 ? h * 0.25 * (1 - st.v / 2) : 0)) / 0.2), 4, dt); // a look into the turn, 5 degrees at most
  }
  /** springs of the fork and of the rear: the road comes in at each wheel, braking dives, the throttle squats */
  ground2(dt) {
    const S = this.sus, st = this.st, p = this.road, bridge = p.kind === 'bridge', c = Math.cos(st.heading) * this.dir * 0.6, x = this.frame.side, on = !this.loose || Math.abs(this.latNow) < p.w / 2, yf = on ? bumps(this.at + c, this.lat, bridge, x) : 0, yr = on ? bumps(this.at - c, this.lat, bridge, x) : 0, load = clamp(st.acc, -7, 4) * B.height / B.wheelbase;
    const kf = 210, kr = 300, up = this.wheelUp ? 0 : 1, vf = clamp((yf - S.yf) / dt, -1.6, 1.6), vr = clamp((yr - S.yr) / dt, -1.6, 1.6); S.yf = yf; S.yr = yr; // z = how far each end of the bike stands above its rest place; the damper passes on the speed of the wheel
    S.fv += (-kf * (S.f - yf * up) - 11 * (S.fv - vf * up) * 1.0 + load * 5.6) * dt; S.f = clamp(S.f + S.fv * dt, -0.085, 0.05); S.rv += (-kr * (S.r - yr) - 13 * (S.rv - vr) - load * 4.6) * dt; S.r = clamp(S.r + S.rv * dt, -0.06, 0.05);
    this.bumpV += (-this.bump * 260 - this.bumpV * 16) * dt; this.bump += this.bumpV * dt; this.dive = Math.atan((S.f - S.r) / B.wheelbase); this.heave = (S.f + S.r) / 2; const jolt = Math.abs(vf) * Math.min(1, st.v / 6); if (st.scrape > 0 && st.v > 4) this.crash?.peg?.(Math.sign(st.lean), dt); if (st.edgeT > 0.7 && st.v > 5) this.crash?.dust?.(dt); this.knock = Math.max(jolt > 0.25 ? jolt : 0, (this.knock ?? 0) - dt * 9);
  }
  /** a bend of the road leans the bike a little by itself */
  curve(k, dt) { const v = this.st.v; this.cornerLean = follow(this.cornerLean, clamp(Math.atan(v * v * k / G) * 0.8, -0.3, 0.3), 5, dt); }

  // ---- along a road ----
  along(dt, input) {
    const st = this.st, d = this.dir, p = this.here(this.p), hw = p.w / 2, k = p.k * d, slope = Math.atan(p.grade) * d; const T = this.streets, go = T ? ((input = T.hand(dt, input, p)), T.leave) : 0; let { throttle, brake } = input; this.swing(dt, input, p); T?.shape(); brake = Math.max(brake, this.slower());
    // the road ends here: the bike rolls out in front of the barrier, and the rider turns round by hand
    if (!(d > 0 ? this.frame.next : this.frame.prev)) { const rest = d > 0 ? this.frame.hi - this.at : this.at - this.frame.lo, top = this.frame.street ? Math.sqrt(6 + 2 * 2.2 * Math.max(0, rest - 4)) : Math.sqrt(2 * 2.2 * Math.max(0, rest - 9)); /* a lane that just stops: the bike rolls out slowly */ if (st.v > top) { throttle = 0; brake = Math.max(brake, clamp((st.v - top) * 0.8, 0.2, 1)); } }
    let over = 0; const bar = this.frame.bars?.[d > 0 ? 1 : 0]; if (bar) { const rest = d > 0 ? this.frame.hi - this.at : this.at - this.frame.lo, top = Math.sqrt(25 + 2 * 2.4 * Math.max(0, rest - 4)); if (bar > 1 && st.v > top && (bar < 3 || Math.abs(input.steer) < .2)) { throttle = 0; brake = Math.max(brake, clamp((st.v - top) * .8, .2, 1)); } if (rest < 70 && Math.abs(input.steer) < .2) over = clamp(T.over(d > 0 ? this.frame.street.b : this.frame.street.a, this.frame.street, st.lat) * .5, -1.8, 1.8) * Math.min(1, st.v / 4); }
    // how far the bike can go sideways is measured on the kerbs and walls that are drawn (crash.js)
    const E = this.crash?.edges(), L = E && (d > 0 ? E.L : E.R), R = E && (d > 0 ? E.R : E.L), tip = this.leanTotal * 0.8; let left = -hw + 0.8, right = hw - 0.8; if (E) { left = -L.at + (L.kind === 'wall' ? Math.max(0, -tip) : 0); right = R.at - (R.kind === 'wall' ? Math.max(0, tip) : 0); } // a leaning rider reaches further than the bars
    const room = Math.min(st.lat - left, right - st.lat), sd = st.lat - left < right - st.lat ? -1 : 1, far = (e, m) => (e?.kind === 'open' ? 99 : m); drive(st, this.tight(throttle), brake, slope, dt);
    const way = T && p.a + (d < 0 ? Math.PI : 0), to = T?.round(way, input.steer), bow = to == null ? 0 : wrap(to - way); // round an island
    this.curve(k, dt); steer(st, input.steer, dt, st.heading - bow, k, far(L, st.lat - left), far(R, right - st.lat), 1 - go); const v = st.v - this.back, ds = v * Math.cos(st.heading) / Math.max(0.3, 1 - k * st.lat) * dt; st.heading += st.bend * v * dt - k * ds; st.latVel = v * Math.sin(st.heading) + this.slip - this.out * this.outTo * d + over; st.lat += st.latVel * dt; this.at += d * ds;
    st.edgeHit = false; st.edgeT = clamp(1 - room / 0.8, 0, 1); const turnsIn = go > 0.3 && Math.abs(input.steer) > 0.4 && (input.steer < 0 ? L : R)?.kind === 'open' ? Math.sign(input.steer) : 0; /* into a side street: no kerb holds him there */ if (st.lat < left && turnsIn >= 0 || st.lat > right && turnsIn <= 0) { const side = st.lat < left ? -1 : 1, e = side < 0 ? L : R, vn = Math.max(0, st.latVel * side), open = !E || e.kind === 'open'; const lim = side < 0 ? left : right; const S = this.frame.street, narrow = !open && S?.pack && side * (st.lat - lim) > .08; /* a ramp that gets narrow at once, at the start of a bridge: he is moved over in a quarter of a second, not in one step */ st.lat = open && S || narrow ? side * Math.max(side * lim, side * st.lat - (narrow ? 2.5 : 1.5) * dt - vn * dt) : lim; // on a street without a kerb it comes back softly
     
      if (!open || Math.abs(st.heading) < 0.3) { // the wheel runs along the kerb: it turns the bike back a little and takes some speed
        st.edgeHit = !open; this.slip = 0; if (st.heading * side > 0) st.heading -= side * Math.min(Math.abs(st.heading), 0.05); if (!open) { st.v = Math.max(0, st.v - (2.5 + vn * 6) * dt); st.shake = Math.min(Math.max(st.shake, 0.1 + vn * 0.08), 0.6); this.crash.edge(side, e, vn, dt); if (this.crash.falling) return; } } }
    if (this.frame.street) this.streets.step(); else if (!this.ways.step()) this.seam(); if (this.loose) return; this.edge = st.edgeHit ? 1 : st.edgeT > 0.6 ? 0.4 : 0; this.nose = Math.max(0, this.nose - dt); this.place(dt); this.backing(dt, input);
    // across the road the bike is on its own
    if (!this.wheelUp && (this.back > 0.05 || (st.free > 0.5 && Math.abs(st.heading) > 0.12) || Math.abs(st.heading) > TURN.across || (st.v < 6 && Math.abs(st.heading) > 0.2 && room < 0.5) || (go > 0.4 && Math.abs(st.heading) > 0.2 && (room < 0.7 || Math.abs(st.heading) > 0.4)))) this.release();
  }
  /** while the bike comes round, the throttle hand holds the pace of a tight turn */
  tight(throttle) { const st = this.st, small = st.pace < FEEL.pace - 0.1; return throttle * (1 - (small ? smoothstep(0.3, 0.7, st.held) : st.free) * (small ? 1 : smoothstep(0.3, 0.6, Math.abs(st.heading))) * smoothstep(st.pace - 0.8, st.pace + 0.3, st.v)); }
  /** too fast for the turn round that the hand asks for: the rider brakes into it */
  slower() { const st = this.st, most = this.streets?.most ?? 99; if (st.v > most + 0.2) return clamp((st.v - most) * 0.35, 0, 0.7); /* round an island */ return st.v < FEEL.round[1] ? clamp((st.v - st.pace - 0.4) * 0.5, 0, 0.8) * smoothstep(0.3, 0.7, st.held) : 0; }
  /** a turn round fits the room there is: near a kerb it is smaller and slower, on one foot, and the bike swings away from
   *  the kerb by itself. Just before an opening it waits for the opening. */
  swing(dt, input, p) {
    const st = this.st, W = this.crash?.world, live = st.held > 0 && Math.abs(input.steer) > 0.55 && !!W?.parts.size; let R = FEEL.circle, out = 0;
    if (live && (this.swingT = (this.swingT ?? 0) - dt) <= 0) {
      this.swingT = 0.04; const sd = Math.sign(input.steer), h = this.heading, a = (this.wa ??= new THREE.Vector3()), b = (this.wb ??= new THREE.Vector3()), y = this.pos.y;
      // which side of the road the bike will point to next, and how much of the way is done (0 along the road, 90 degrees at the kerb)
      const right = p.rx * -Math.sin(h) + p.rz * Math.cos(h), ahead = p.rx * Math.cos(h) + p.rz * Math.sin(h); let to = 1, c = right * sd, s = ahead; if (Math.atan2(s, c) < -Math.PI / 6 || Math.atan2(s, c) > Math.PI * 5 / 6) { to = -1; c = -c; s = -s; }
      const nx = p.rx * to, nz = p.rz * to, g = p.dx * Math.cos(h) + p.dz * Math.sin(h) >= 0 ? 1 : -1, gx = p.dx * g, gz = p.dz * g, up = p.grade * g;
      const free = d => { let m = 99; for (const q of [0.09, 0.6]) { a.set(this.pos.x + gx * d, y + q + up * d, this.pos.z + gz * d); b.set(a.x + nx * 7, a.y, a.z + nz * 7); m = Math.min(m, W.cast(a, b, false) * 7); } return m >= 7 ? 99 : m; };
      const here = free(0), room = here > 90 ? 99 : Math.min(here, free(0.9)); /* 99: open to the other side */ this.waits = c > 0.8 && (this.waited ?? 0) < 1 && (here < 90 ? free(2) > 90 || free(4) > 90 : free(-1.8) < 90 && free(2.6) > 90) ? 1 : 0; // also until its near edge is well behind: the bike comes back toward it
      // in an opening: how far ahead it ends
      this.end = 99; if (here > 90 && c > 0) for (const d of [0.9, 1.7, 2.5, 3.3]) if (free(d) < 90) { this.end = d; break; } this.done = s; this.outTo = to; this.room = room; this.c = c;
    }
    if (live) { if (this.room > 90 && this.end < 90 && !this.waits) R = clamp((this.end - 0.9) / Math.max(0.15, 1 - this.done), 0.9, R); if (this.waits) this.waited = (this.waited ?? 0) + dt; const need = r => r * this.c + Math.hypot(r, 0.8) + 0.3; if (!this.waits && need(R) > this.room) { let lo = 0.45, hi = R; if (need(lo) > this.room) { out = clamp((need(lo) - this.room) * 4, 0, 1.7); hi = lo; } for (let i = 0; i < 8; i++) { const m = (lo + hi) / 2; if (need(m) > this.room) hi = m; else lo = m; } R = lo; }
      // the nose met something thin that the look to the side did not see: round on the spot and away from it, so the turn goes on
      this.shy = this.nose > 3.7 && st.v < 1.4 && st.held > 0.3 ? 0.45 : Math.max(0, (this.shy ?? 0) - dt); if (this.shy > 0) { R = Math.min(R, 0.5); if (this.latNow * this.outTo > 0.8 - p.w / 2) out = Math.max(out, 1.1); /* never toward the kerb behind it */ this.waits = 0; } st.wait = this.waits; } else { st.wait = 0; this.swingT = 0; if (!st.held) this.waited = 0; }
    st.circle = follow(st.circle, R, R < st.circle ? 30 : 5, dt); st.pace = Math.min(FEEL.pace, Math.max(1, st.circle * 2.3)); st.pivot = live && !st.wait && (input.throttle > 0.15 || st.v > 0.3) ? 1.9 * (1 - smoothstep(FEEL.circle * 0.6, FEEL.circle * 0.9, st.circle)) : 0; this.out = follow(this.out, out * smoothstep(0.1, 0.6, st.held) * smoothstep(6, 3, st.v), 7, dt); if (this.out < 0.01) this.out = 0;
    if (this.freeing > 0) { this.freeing -= dt; this.outTo = Math.sign(this.latNow) || 1; this.out = Math.max(this.out, 0.9); }
  }
  /** from one piece of road to the next one, at the same place in the world */
  seam() { const f = this.frame, n = this.at > f.hi ? f.next : this.at < f.lo ? f.prev : null; if (!n) { if (!f.loop) this.at = clamp(this.at, 1, f.P.length - 2); return; } const p = this.here(this.o), l = this.lat, x = p.x + p.rx * l, z = p.z + p.rz * l, a = p.a; this.at = n === f.next ? n.lo : n.hi; this.frame = n; this.lat = this.project(x, z, this.o); this.st.heading += wrap(a - this.o.a); }
  /** the place on the present road beside a point in the world: sets at, gives the distance right of the middle */
  project(x, z, o) { const f = this.frame; for (let i = 0; i < 3; i++) { const p = this.here(o); this.at += (x - p.x) * p.dx + (z - p.z) * p.dz; if (!f.loop) this.at = clamp(this.at, -(f.more ?? 0), f.P.length - 1 + (f.more ?? 0)); } const p = this.here(o); return (x - p.x) * p.rx + (z - p.z) * p.rz; }
  /** height and slope of the drawn road, from the map */
  place(dt = 0) {
    const p = this.here(this.p), l = this.lat, t = l / (p.w / 2); this.rest = dt ? this.rest * Math.exp(-dt * 4) : 0;
    this.pos.set(p.x + p.rx * l, p.y + 0.05 * (1 - Math.min(1, t * t)) + this.rest, p.z + p.rz * l); if (this.frame.street) this.pos.y = (this.streets.town.height(this.pos.x, this.pos.z, this.frame.street.level) ?? p.y) + this.rest;
    this.heading = p.a + (this.dir < 0 ? Math.PI : 0) + this.st.heading; const pt = Math.atan(p.grade) * this.dir; this.pitch = dt ? follow(this.pitch, pt, 9, dt) : pt; this.road = p;
  }

  // ---- by hand, anywhere on the ground ----
  release() { if (this.loose) return; this.loose = true; this.gf = this.gr = this.gm = undefined; this.hop = 0; this.stay = null; this.heldAt = null; this.other = null; this.level = this.pos.y; }
  /** the bike points along a road again */
  join(off) { const st = this.st; this.loose = false; st.lat = this.latNow * this.dir; st.heading = off; const y = this.pos.y; this.place(); this.rest = y - this.pos.y; }
  /** which carriageway is nearest now; both are followed while the bike is loose */
  near() {
    if (this.streets?.near()) { this.road = this.p; return this.p; } const { x, z } = this.pos, side = this.frame.side; this.latNow = this.project(x, z, this.p); this.seamLoose(); const own = Math.abs(this.latNow) - this.p.w / 2;
    let q = this.other; const F = this.pieces[1 - side]; if (!q || q.side !== 1 - side) { const P = [this.route.north, this.route.south][1 - side], n = P.nearest(x, z); q = this.other = { side: 1 - side, P, m: n.s, p: {} }; }
    for (let i = 0; i < 2; i++) { const p = q.P.at(q.m, q.p); q.m = clamp(q.m + (x - p.x) * p.dx + (z - p.z) * p.dz, 0, q.P.length - 1); } const p = q.P.at(q.m, q.p), lat = (x - p.x) * p.rx + (z - p.z) * p.rz; q.off = Math.abs(lat) - p.w / 2;
    if (q.off < own - 0.6 && Math.abs(p.y - this.pos.y) < 2.4) { this.other = null; const l = this.route.toLoop(q.side ? 'south' : 'north', q.m), M = F[1]; if (l > M.lo && l < M.hi) { this.frame = M; this.at = l; } else { this.frame = l <= M.lo ? F[0] : F[2]; this.at = q.m; } this.latNow = this.project(x, z, this.p); }
    if (this.ways.loose(Math.abs(this.latNow) - this.p.w / 2)) this.here(this.p); this.road = this.p; return this.p;
  }
  seamLoose() { const f = this.frame, n = this.at > f.hi ? f.next : this.at < f.lo ? f.prev : null; if (n) { this.at = n === f.next ? n.lo : n.hi; this.frame = n; this.latNow = this.project(this.pos.x, this.pos.z, this.p); } }
  roam(dt, input) {
    const st = this.st, p = this.near(), l = this.latNow, side = p.w / 2 - Math.abs(l), c = Math.cos(this.heading) * p.dx + Math.sin(this.heading) * p.dz, d = c >= 0 ? 1 : -1, off = wrap(this.heading - p.a - (d < 0 ? Math.PI : 0)), on = side > 0.1; st.heading = off; const T = this.streets; if (T) input = T.hand(dt, input, p); this.swing(dt, input, p); T?.shape(); let throttle = this.tight(input.throttle), brake = Math.max(input.brake, this.slower());
    // With no road ahead, brake while both wheels still have ground.
    // Leave walking speed for turning back or rolling up to the edge.
    if (this.frame.street && st.v > 1 && this.pastEnd(p)) {
      const stop = 1 + st.v * .1 + st.v * st.v / 14;
      for (let m = stop; m > 0; m -= 3) {
        if (this.ground(this.pos.x + Math.cos(this.heading) * m, this.pos.z + Math.sin(this.heading) * m) !== null) continue;
        throttle = 0; brake = 1; break;
      }
    }
    // crossing a road is done at a jog; and a wall right ahead makes a careful rider brake
    if (T?.behind && st.v > 1.5) { throttle = 0; if (st.v > 2.2) brake = Math.max(brake, .4); } if (T?.far) { throttle = 0; brake = 1; }
    if (Math.abs(off) > 0.6) throttle *= clamp(1 - (st.v - 6) * 1.5, 0, 1); if (st.free < 0.5 && st.v > 2 && st.v < 12 && this.ahead2(dt) < 0.45 + st.v * 0.42 && !brake) { throttle = 0; brake = 0.55; }
    drive(st, throttle, brake, this.pitch, dt); this.backing(dt, input);
    let road = smoothstep(-1.5, 0, side) * (1 - (T?.leave ?? 0)); if (this.walk > 0) { road = 0; input = { ...input, steer: this.back > 0.05 ? -this.round : 0 }; }
    const to = T?.round(p.a + (d < 0 ? Math.PI : 0), input.steer); this.curve(0, dt); steer(st, input.steer, dt, to == null ? off : wrap(this.heading - to), to == null ? p.k * d : 0, 99, 99, to == null ? road : 1); const go = st.v - this.back; this.heading += (this.back > 0.02 ? Math.tan(input.steer * B.bar) / B.wheelbase * (this.walk > 0 ? 1 : 0.6) : st.bend) * go * dt;
    const fx = Math.cos(this.heading), fz = Math.sin(this.heading), pos = this.pos; this.old.copy(pos); const u = this.out * this.outTo + (!on && to == null && Math.abs(input.steer) < .2 && Math.abs(off) < .5 && st.v > .8 ? .6 * Math.sign(l) : 0) /* with still hands the bike comes away from the kerb */; pos.x += (fx * go - fz * this.slip - p.rx * u) * dt; pos.z += (fz * go + fx * this.slip - p.rz * u) * dt; st.latVel = 0; st.edgeHit = false; this.edge = 0; this.nose = Math.max(0, this.nose - dt);
    this.touchGround(dt); if (this.crash?.falling) return;
    // caught in a corner: the feet push the bike toward the road and along it
    this.caught = input.throttle > 0.15 && !(input.brake > 0.3) && Math.hypot(pos.x - this.old.x, pos.z - this.old.z) < 0.12 * dt ? this.caught + dt : Math.max(0, this.caught - dt * 2); if (this.caught > 0.25 && !(this.walk > 0)) { this.caught = 0; const again = this.heldAt && Math.hypot(pos.x - this.heldAt[0], pos.z - this.heldAt[1]) < 0.35; this.heldAt = [pos.x, pos.z]; this.tries = again ? this.tries + 1 : 0; if (this.tries % 2) { this.walk = 1.5; this.wedge = 0; this.round = Math.abs(input.steer) > 0.3 ? Math.sign(input.steer) : -Math.sign(l) || 1; } else this.freeing = 0.6; } /* first sideways, then the feet walk it back */
    // all of that did not help for three seconds: he lifts it over the low kerb, to the middle of his street. Walls stay walls
    this.hop = Math.max(0, (this.hop ?? 0) - dt); if (!(input.throttle > 0.15) || !(this.nose > 0) || !this.stay || Math.hypot(pos.x - this.stay.x, pos.z - this.stay.z) > 3.6 /* the feet walk it back by up to 2.5 m in that time */) this.stay = { x: pos.x, z: pos.z, t: 0 }; else if ((this.stay.t += dt) > 3) { this.stay = null; this.walk = this.wedge = this.caught = this.back = 0; if (this.frame.street?.shut) this.hop = 2.5; /* on a closed road: over the kerb where the bike points, back to the open road */ else this.hop = this.freeing = 1.2; } if (this.freeing > 0) this.heading -= clamp(off, -1.6 * dt, 1.6 * dt);
    this.dir = Math.cos(this.heading) * p.dx + Math.sin(this.heading) * p.dz >= 0 ? 1 : -1; st.lat = this.latNow * this.dir; st.heading = off; if (on && side > Math.min(0.35, p.w * 0.06) && this.back < 0.02 && Math.abs(off) < TURN.along && st.free < 0.3 && !(this.walk > 0) && (!this.frame.street || this.streets.on())) this.join(off + st.bend * go * dt);
  }
  /** free metres straight ahead, looked at ten times a second */
  ahead2(dt) { if ((this.lookT = (this.lookT ?? 0) - dt) > 0) return this.seen ?? 99; this.lookT = 0.1; const W = this.crash?.world; if (!W) return 99; const a = (this.la ??= new THREE.Vector3()), b = (this.lb ??= new THREE.Vector3()), c = Math.cos(this.heading), s = Math.sin(this.heading), y = this.pos.y; let m = 99; for (const h of [0.12, 0.6]) { a.set(this.pos.x + c * 0.7, y + h, this.pos.z + s * 0.7); b.set(a.x + c * 5, y + h, a.z + s * 5); m = Math.min(m, W.cast(a, b, false) * 5); } return (this.seen = m >= 5 ? 99 : m); }
  /** hold the brake at a standstill and the bike rolls back, everywhere: 8 km/h, the bar steers it. A new press starts it at once, a brake still held from the stop after a moment */
  backing(dt, input) { const press = input.brake > 0.5, ask = this.st.v < 0.05 && press && !this.wheelUp && !(input.throttle > 0.15); if (!press) { this.anew = this.st.v < 0.3; this.stuck = false; } else if (this.hold > 0.45 && this.went > 0.5 && this.back < this.went * 0.6) this.stuck = true; if (this.stuck) this.st.v = this.hold = this.back = 0; /* something stands behind: the bike stays there until the next press */ this.hold = ask ? this.hold + (this.anew ? 6 : 1) * dt : 0;
    // the nose is stuck and the rider still wants to go: the feet walk the bike back and round, then it goes on
    this.wedge = this.loose && this.nose > 3.5 && input.throttle > 0.15 && this.st.v < 0.5 ? this.wedge + dt : Math.max(0, this.wedge - dt); if (this.wedge > 0.4 && !(this.walk > 0) && !(this.hop > 0)) { this.walk = 1.5; this.wedge = 0; this.round = Math.abs(input.steer) > 0.3 ? Math.sign(input.steer) : -(this.crash?.last?.side ?? -1); } if (this.walk > 0) { this.walk -= dt; this.st.v = 0; }
    this.back = follow(this.back, this.walk > 0.2 ? 0.9 : this.hold > 0.45 ? REVERSE : 0, this.hold > 0.45 ? 3 : 8, dt); if (this.back < 0.01) this.back = 0; this.went = this.back; }
  /** height of the drawn ground under a point, or null */
  ground(x, z) { const W = this.crash?.world; if (!W || !W.parts.size) return undefined; const a = (this.ga ??= new THREE.Vector3()).set(x, this.level + 0.5, z), b = (this.gb ??= new THREE.Vector3()).set(x, this.level - 0.9, z), t = W.cast(a, b, false); return t >= 1 ? null : a.y - 1.4 * t; }
  // The nearest street metre stays at the end even when the bike
  // rides past it. Adjacent map pieces have a short loading allowance.
  pastEnd(p) {
    const s = this.at + (this.pos.x - p.x) * p.dx + (this.pos.z - p.z) * p.dz;
    return s < -this.frame.more || s > this.frame.P.length + this.frame.more;
  }
  /** solid things and the height of the ground */
  touchGround(dt) {
    const pos = this.pos, fx = Math.cos(this.heading), fz = Math.sin(this.heading), p = this.p, l = this.latNow, plane = p.y + ((pos.x - p.x) * p.dx + (pos.z - p.z) * p.dz) * p.grade + 0.05 * (1 - Math.min(1, (l / (p.w / 2)) ** 2));
    let onRoad = Math.abs(l) < p.w / 2;
    if (this.crash?.world) this.crash.solid(FEET, dt); if (this.crash?.falling) return;
    let a = this.ground(pos.x + fx * 0.62, pos.z + fz * 0.62), b = this.ground(pos.x - fx * 0.62, pos.z - fz * 0.62); if (a === undefined) { this.level = pos.y = onRoad ? plane : follow(pos.y, plane, 6, dt); this.pitch = follow(this.pitch, Math.atan(p.grade) * (fx * p.dx + fz * p.dz), 9, dt); return; }
    if (onRoad && this.frame.street && (a === null || b === null) && this.pastEnd(p)) onRoad = false;
    if (this.frame.street && !onRoad) { const deep = this.level - 0.45; if (a < deep) a = null; if (b < deep) b = null; if ((a === null || b === null) && !(this.ground(pos.x, pos.z) > deep)) a = b = null; } // beside a street it does not drop off an edge
    if ((a === null || b === null) && (this.ground(pos.x, pos.z) === null || a === b)) { if (onRoad) a = b = plane; else if (!(this.ground(this.old.x, this.old.z) > this.level - 0.45)) a = b = this.level; /* it stands on such a spot already: it may always leave */ else { pos.x = this.old.x; pos.z = this.old.z; this.st.v = 0; this.back = 0; this.nose = 4; return; } } else { a ??= b; b ??= a; } // no ground: the bike does not go there
    this.gf = a; this.gr = b; this.gm = Math.abs(l) > p.w / 2 - 1.2 ? this.ground(pos.x, pos.z) ?? undefined : undefined; this.level = (a + b) / 2; if (Math.abs(a - b) > 0.09) { const c = this.ground(pos.x, pos.z); if (c != null) this.level = Math.max(this.level, c - 0.03); } /* one wheel is down a step: the middle rests on the edge and does not sink into it */ pos.y = follow(pos.y, this.level, 22, dt); this.pitch = follow(this.pitch, clamp(Math.atan((a - b) / 1.24), -0.3, 0.3), 12, dt);
  }

  // ---- for touches and falls ----
  /** the bike's own speed in the world */
  flow3(o) { const st = this.st, p = this.road; if (this.loose) { const c = Math.cos(this.heading), s = Math.sin(this.heading), v = st.v - this.back; return o.set(c * v - s * this.slip, Math.sin(this.pitch) * v, s * v + c * this.slip); } const d = this.dir; return o.set(d * (p.dx * st.v * Math.cos(st.heading) + p.rx * st.latVel), p.grade * d * st.v, d * (p.dz * st.v * Math.cos(st.heading) + p.rz * st.latVel)); }
  /** moved by something else, in metres of the world */
  shove(x, z) { const p = this.road; if (this.loose) { this.pos.x += x; this.pos.z += z; return; } this.lat += x * p.rx + z * p.rz; this.at += x * p.dx + z * p.dz; this.seam(); this.place(); }
  /** a push of speed, in metres a second of the world */
  jolt(x, z) { const st = this.st, p = this.road; if (this.loose) { const c = Math.cos(this.heading), s = Math.sin(this.heading); st.v = Math.max(0, st.v + x * c + z * s); this.slip = clamp(this.slip - x * s + z * c, -2, 2); return; } const d = this.dir; st.v = Math.max(0, st.v + d * (x * p.dx + z * p.dz)); this.slip = clamp(this.slip + d * (x * p.rx + z * p.rz), -3, 3); }
  /** something at the side turns the bike by a (rad, right is +) */
  veer(a) { if (this.loose) this.heading += a; else this.st.heading += a; }
  /** in a fall the ride's own place follows the rider who slides along */
  trail(x, z) { this.pos.x = x; this.pos.z = z; if (this.loose) this.near(); else this.latNow = this.project(x, z, this.p); const w = this.p.w / 2; this.road = this.p; this.st.lat = clamp(this.latNow, -w, w) * this.dir; return this.p; }

  /** a knock from one side (+1 = right): the bars kick, the bike shakes its head and you ride it out */
  kick(side, power) { this.wobV -= side * (1.2 + 3.6 * power); this.st.shake = Math.max(this.st.shake, 0.18 + 0.42 * power); this.bumpV -= 0.25 + 0.5 * power; this.rough = 0; }
  /** the shake dies down by itself under a calm hand. Fighting it, which is the bar thrown from side to side, makes it grow until the front goes; one side held is calm */
  wobble(dt, input) {
    if (this.touching > 0) this.touching -= dt; if (!this.wob && !this.wobV) return; const b = input.bare ?? input.steer; if (Math.abs(b) > 0.5) { if (b * (this.lastSide ?? 0) < 0) this.fight = 0.5; this.lastSide = Math.sign(b); } this.fight = Math.max(0, (this.fight ?? 0) - dt); const hard = this.st.v > 8 && this.fight > 0; this.rough = clamp(this.rough + (hard ? 1.6 : -2.5) * dt, 0, 1);
    this.wobV += (-this.wob * 270 - this.wobV * (4.6 - 6.2 * this.rough)) * dt; this.wob += this.wobV * dt; this.slip += this.wob * Math.min(this.st.v, 14) * 0.9 * dt; if (Math.abs(this.wob) > 0.5 && this.rough > 0.8) this.crash?.washout(Math.sign(this.wob)); this.wob = clamp(this.wob, -0.55, 0.55); if (Math.abs(this.wob) + Math.abs(this.wobV) * 0.06 < 0.002) this.wob = this.wobV = 0;
  }
  fwd(o = new THREE.Vector3()) { return o.set(Math.cos(this.heading), 0, Math.sin(this.heading)); }
}

/** Scripted rider for tests: holds a line (metres right of the middle) at a speed, through the same handling. */
export function autopilot(ride, speed, line = 0) {
  ride.hand.raw = true; const st = ride.st, v = Math.max(ride.v, 1), p = ride.here({}, ride.dir * v * 0.06), d = ride.dir, want = clamp((line * d - st.lat) * (v < 8 ? 1.6 : 1.25) / Math.max(v, 3), -0.35, 0.35), bend = p.k * d + (want - st.heading) / (0.32 * v); let k = 0; for (let q = 0; q <= 45; q += 5) k = Math.max(k, Math.abs(ride.here(ride.ahead, q * d).k)); speed = Math.min(speed, Math.sqrt(3.2 / Math.max(k, 1e-4)));
  const dv = speed - ride.v; return { steer: ride.loose ? 0 : handFor(bend * v - st.auto, v), throttle: dv > -0.5 ? clamp(0.35 + dv * 0.8, 0, 1) : 0, brake: dv < -1.2 ? Math.min(1, -dv * 0.25) : 0 };
}
