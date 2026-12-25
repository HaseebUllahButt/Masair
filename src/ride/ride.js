// The bike in the world. It has a true place (pos), direction (heading) and speed on the ground. A soft help sits on
// top: while the rider goes along a carriageway, either way, the help carries the bike round the bends and the feel is
// the Godot game's (handling.js). Steer hard at low speed and the help lets go: the bike then turns as tight as a cafe
// racer, crosses an opening, or comes round on its own side. When the hand is still and the bike points along a road,
// the help takes over again. Call update() at a fixed rate (camera.js runs it at 120 Hz).
import { WHEEL } from '../models/hero.js';
import * as THREE from 'three';
import { H, tick, drive, newState, clamp, lerp, follow, latSpeedLimit, smoothstep } from './handling.js';

export const VMAX = 36.1; // what the bike really reaches on the flat
const G = 9.81, CORNER_LEAN = 0.7, CORNER_LEAN_MAX = 26 * Math.PI / 180, wrap = a => a - 2 * Math.PI * Math.round(a / (2 * Math.PI));
// at a drawn kerb or wall the limit is exact; where the road is open the old soft edge stays, without a bang
const EDGE = { ...H, halfWidth: 0, roadEdgeMargin: 0, edgeRecoveryZone: 0.8, edgeRecoveryForce: 24, edgeSpeedBleed: 5 }, OPEN = { ...EDGE, edgeRecoveryZone: 1.8, edgeRecoveryForce: 52, edgeSpeedBleed: 0 };
// turning by hand: the smallest circle is 5.5 m across, the side grip decides how fast one can go round it
export const TURN = { radius: 2.75, grip: 6, letGo: 8, pace: 3.6, free: 5.2, axle: 1.25 };
const ROLL = { ...H, engineBrake: 2.2 }, ROLL_TURN = { ...H, engineBrake: 0.9 }; // the clutch is in during a tight turn
// where the riding bike touches things: metres ahead of the middle, height, radius
const FEET = [[0.66, 0.13, 0.085], [-0.64, 0.13, 0.085], [0, 0.13, 0.085], [0.6, 0.5, 0.2], [0, 0.5, 0.26], [-0.7, 0.5, 0.2], [0.32, 1.0, 0.4], [0, 1.0, 0.3]];

/** the pieces of road one can follow: the loop for most of each side, and the last metres of the true road at each end */
function frames(route) {
  const E = 14, [n0, n1] = route.range.north, [s0, s1] = route.range.south, L = route.loop, turn = l => route.side(l).s, piece = (P, side, lo, hi, edge) => ({ P, side, lo, hi, edge, loop: P === L, prev: null, next: null });
  return [[route.north, n0, n1], [route.south, s0, s1]].map(([P, a, b], side) => { const f = [piece(P, side, 0, turn(a + E), a + E), piece(L, side, a + E, b - E), piece(P, side, turn(b - E), P.length - 1, b - E)]; f.forEach((x, i) => { x.prev = f[i - 1] ?? null; x.next = f[i + 1] ?? null; }); return f; });
}

export class Ride {
  constructor(route, s0 = 0) {
    this.route = route; this.path = route.loop; this.st = newState(); this.p = {}; this.o = {}; this.ahead = {}; this.pieces = frames(route); this.frame = this.pieces[0][1]; this.at = 0; this.dir = 1;
    this.steer = this.throttle = this.brake = 0; this.cornerLean = 0; this.wheelAngle = 0; this.edge = 0; this.pitch = 0; this.bump = 0; this.bumpV = 0;
    this.wob = this.wobV = this.lift = this.touching = 0; this.rough = 0; this.crash = null; this.audio = null; // touches and falls: crash.js
    this.loose = false; this.urge = this.still = this.slip = this.bend = this.back = this.hold = this.nose = this.foot = this.gaze = this.rest = this.wedge = this.walk = 0; this.round = 1; // turning by hand
    this.pos = new THREE.Vector3(); this.old = new THREE.Vector3(); this.heading = 0; this.go(s0);
  }
  get v() { return this.st.v; } set v(x) { this.st.v = x; }
  /** metres right of the middle of the carriageway, seen along the road (not along the bike) */
  get lat() { return this.st.lat * this.dir; } set lat(x) { this.st.lat = x * this.dir; }
  get lean() { return this.st.lean; }
  get leanTotal() { return this.st.lean + this.cornerLean + this.wob * 0.55 + this.foot * 0.035; }
  get shake() { return this.st.shake; }
  /** metres along the loop, for the map, the menu and the tests; the last metres of each end count as the end itself */
  get s() { return this.frame.loop ? this.at : this.frame.edge; }
  set s(s) { const L = this.path.length, [n0, n1] = this.route.range.north, [s0, s1] = this.route.range.south; s = ((s % L) + L) % L; if (s > n1 && s < s0) s = s - n1 < s0 - s ? n1 : s0; else if (s > s1) s = s1; const side = s <= n1 ? 0 : 1, F = this.pieces[side]; if (s < F[1].lo) { this.frame = F[0]; this.at = this.route.side(s).s; } else if (s > F[1].hi) { this.frame = F[2]; this.at = this.route.side(s).s; } else { this.frame = F[1]; this.at = s; } void n0; }
  /** the carriageway where the bike is, d metres further along it */
  here(o = {}, d = 0) { const f = this.frame, s = this.at + d; return f.P.at(f.loop ? s : clamp(s, 0, f.P.length - 1), o); }
  go(s, lat) { this.loose = false; this.dir = 1; this.s = s; const p = this.here(this.p); this.st.lat = lat ?? 0; this.st.latVel = this.st.heading = this.st.lean = 0; this.wob = this.wobV = this.slip = this.bend = this.back = this.urge = this.gaze = this.foot = this.rest = this.wedge = this.walk = 0; this.cornerLean = 0; this.pitch = Math.atan(p.grade); this.place(); }

  /** after a fall: beside the bike on this carriageway, looking the way the traffic goes */
  stand() { const st = this.st; this.loose = false; this.dir = 1; st.v = st.lat = st.latVel = st.heading = st.lean = st.prevSteer = st.shake = 0; this.wob = this.wobV = this.slip = this.bend = this.back = this.urge = this.gaze = this.foot = this.rest = this.cornerLean = this.nose = 0; this.place(); }

  update(dt, input) {
    this.steer = input.steer; this.throttle = input.throttle; this.brake = input.brake; if (this.crash?.lift > 0) input = this.crash.rise(dt, input);
    this.wobble(dt, input); if (this.loose) this.roam(dt, input); else this.along(dt, input); if (this.crash?.falling) return;
    this.wheelAngle += (this.st.v - this.back) * dt / WHEEL.radius; this.bumpV += (-this.bump * 260 - this.bumpV * 16) * dt; this.bump += this.bumpV * dt;
    // a foot goes down on the inside of the turn, else on the left, where the kerb is
    const slow = this.st.v < 1.3, s = Math.abs(input.steer) > 0.3 ? Math.sign(input.steer) : this.foot > 0.5 && this.loose ? 1 : -1; this.foot = follow(this.foot, slow ? s : 0, slow ? 5 : 7, dt); if (Math.abs(this.foot) < 1e-4) this.foot = 0;
    this.gaze = follow(this.gaze, this.loose ? clamp(this.bend * TURN.radius * 0.75 + input.steer * 0.25, -1, 1) * 0.5 : 0, 3.2, dt);
  }

  // ---- along a road, with the help ----
  along(dt, input) {
    const st = this.st, d = this.dir, p = this.here(this.p), hw = p.w / 2;
    // the road ends here: the bike rolls out in front of the barrier, and the rider turns round by hand
    if (!(d > 0 ? this.frame.next : this.frame.prev)) { const rest = d > 0 ? this.frame.hi - this.at : this.at - this.frame.lo, top = Math.sqrt(2 * 2.6 * Math.max(0, rest - 9)); if (st.v > top) { st.v = Math.max(top, st.v - 9 * dt); input = { ...input, throttle: 0 }; } }
    // a hard hand at low speed asks for a turn: the engine waits, and the help lets go in a moment
    if (this.urge > 0 && input.throttle) input = { ...input, throttle: input.throttle * (1 - Math.min(1, this.urge * 3)) };
    // how far the bike can go sideways is measured on the kerbs and walls that are drawn (crash.js)
    const E = this.crash?.edges(), A = E && (d > 0 ? E.L : E.R), B = E && (d > 0 ? E.R : E.L), was = st.latVel; let left = -hw, right = hw, h = H; if (E) { const tip = this.leanTotal * 0.8; left = -A.at + (A.kind === 'wall' ? Math.max(0, -tip) : 0); right = B.at - (B.kind === 'wall' ? Math.max(0, tip) : 0); // a leaning rider reaches further than the bars
      h = st.lat < 0 ? (A.kind === 'open' ? OPEN : EDGE) : B.kind === 'open' ? OPEN : EDGE; }
    tick(st, input, { pitch: Math.atan(p.grade) * d, k: p.k * d, left, right }, dt, h);
    if (E && st.edgeHit) { const sd = st.lat < 0 ? -1 : 1, e = sd < 0 ? A : B, vn = Math.max(0, was * sd); if (e.kind === 'open') { st.edgeHit = false; st.shake = Math.max(0, st.shake - 0.35); } else { st.shake = Math.min(st.shake, 0.12 + vn * 0.1); st.latVel = -sd * vn * 0.3; this.crash.edge(sd, e, vn, dt); if (this.crash.falling) return; } }
    this.at += d * (st.v / Math.max(0.3, 1 - p.k * this.lat)) * dt; this.seam();
    const cl = clamp(Math.atan(st.v * st.v * p.k * d / G) * CORNER_LEAN, -CORNER_LEAN_MAX, CORNER_LEAN_MAX); this.cornerLean = follow(this.cornerLean, cl, 4, dt);
    this.edge = st.edgeHit ? 1 : st.edgeT > 0.4 ? 0.4 : 0; this.slip = 0; this.nose = Math.max(0, this.nose - dt); this.place(dt);
    const hard = st.v < TURN.letGo + (this.urge > 0 ? 0.6 : 0) && Math.abs(input.steer) > 0.75; this.urge = hard ? this.urge + dt / lerp(0.1, 0.4, Math.min(1, st.v / TURN.letGo)) : Math.max(0, this.urge - dt * 3); this.backing(dt, input);
    if (this.urge >= 1 || this.back > 0.05) this.release();
  }
  /** from one piece of road to the next one, at the same place in the world */
  seam() { const f = this.frame, n = this.at > f.hi ? f.next : this.at < f.lo ? f.prev : null; if (!n) { if (!f.loop) this.at = clamp(this.at, 1, f.P.length - 2); return; } const p = this.here(this.o), l = this.lat, x = p.x + p.rx * l, z = p.z + p.rz * l, a = p.a; this.at = n === f.next ? n.lo : n.hi; this.frame = n; this.lat = this.project(x, z, this.o); this.st.heading += wrap(a - this.o.a); }
  /** the place on the present road beside a point in the world: sets at, gives the distance right of the middle */
  project(x, z, o) { const f = this.frame; for (let i = 0; i < 3; i++) { const p = this.here(o); this.at += (x - p.x) * p.dx + (z - p.z) * p.dz; if (!f.loop) this.at = clamp(this.at, 0, f.P.length - 1); } const p = this.here(o); return (x - p.x) * p.rx + (z - p.z) * p.rz; }
  /** height and slope of the drawn road, from the map */
  place(dt = 0) {
    const p = this.here(this.p), l = this.lat, t = l / (p.w / 2); this.rest = dt ? this.rest * Math.exp(-dt * 4) : 0;
    this.pos.set(p.x + p.rx * l, p.y + 0.05 * (1 - Math.min(1, t * t)) + this.rest, p.z + p.rz * l);
    this.heading = p.a + (this.dir < 0 ? Math.PI : 0) + this.st.heading; const pt = Math.atan(p.grade) * this.dir; this.pitch = dt ? follow(this.pitch, pt, 9, dt) : pt; this.road = p;
  }

  // ---- by hand, anywhere on the ground ----
  /** the help lets go: same place, same direction, same speed */
  release() {
    if (this.loose) return; const st = this.st, c = Math.cos(st.heading), s = Math.sin(st.heading), v = st.v; this.loose = true; this.urge = 0; this.still = 0; st.v = Math.max(0, v * c + st.latVel * s); this.slip = -v * s + st.latVel * c; st.latVel = 0; this.bend = this.steer * 0.35 / TURN.radius; this.other = null; this.level = this.pos.y;
  }
  /** the help takes over again: the bike points along the road */
  join(off) { const st = this.st, c = Math.cos(off), s = Math.sin(off), v = st.v; const l = this.latNow; this.loose = false; this.urge = 0; st.lat = l * this.dir; st.latVel = v * s + this.slip * c; st.v = Math.max(0, v * c - this.slip * s); st.heading = off; this.slip = this.bend = 0; st.prevSteer = this.steer; const y = this.pos.y; this.place(); this.rest = y - this.pos.y; }
  /** which carriageway is nearest now; both are followed while the bike is loose */
  near() {
    const { x, z } = this.pos, side = this.frame.side; this.latNow = this.project(x, z, this.p); this.seamLoose(); const own = Math.abs(this.latNow) - this.p.w / 2;
    let q = this.other; const F = this.pieces[1 - side]; if (!q || q.side !== 1 - side) { const P = [this.route.north, this.route.south][1 - side], n = P.nearest(x, z); q = this.other = { side: 1 - side, P, m: n.s, p: {} }; }
    for (let i = 0; i < 2; i++) { const p = q.P.at(q.m, q.p); q.m = clamp(q.m + (x - p.x) * p.dx + (z - p.z) * p.dz, 0, q.P.length - 1); } const p = q.P.at(q.m, q.p), lat = (x - p.x) * p.rx + (z - p.z) * p.rz; q.off = Math.abs(lat) - p.w / 2;
    if (q.off < own - 0.6) { this.other = null; const l = this.route.toLoop(q.side ? 'south' : 'north', q.m), M = F[1]; if (l > M.lo && l < M.hi) { this.frame = M; this.at = l; } else { this.frame = l <= M.lo ? F[0] : F[2]; this.at = q.m; } this.latNow = this.project(x, z, this.p); }
    this.road = this.p; return this.p;
  }
  seamLoose() { const f = this.frame, n = this.at > f.hi ? f.next : this.at < f.lo ? f.prev : null; if (n) { this.at = n === f.next ? n.lo : n.hi; this.frame = n; this.latNow = this.project(this.pos.x, this.pos.z, this.p); } }
  roam(dt, input) {
    const st = this.st, s = Math.abs(input.steer), turn = smoothstep(0.35, 0.95, s), cap = lerp(TURN.free, TURN.pace, turn), over = st.v - cap;
    drive(st, input.throttle * clamp(1 - over * 2, 0, 1), input.brake, this.pitch, dt, turn > 0.3 ? ROLL_TURN : ROLL); if (over > 0) st.v = Math.max(cap, st.v - Math.min(4.5, 0.6 + over * 2) * dt); this.backing(dt, input);
    const v = st.v, p = this.near(), kmax = Math.min(1 / TURN.radius, TURN.grip / Math.max(v * v, 0.1)); let want = Math.sign(input.steer) * s ** 1.25 * kmax;
    // which way along the road, and how far off it
    const c = Math.cos(this.heading) * p.dx + Math.sin(this.heading) * p.dz, d = c >= 0 ? 1 : -1, off = wrap(this.heading - p.a - (d < 0 ? Math.PI : 0)), l = this.latNow, side = p.w / 2 - Math.abs(l), on = side > 0.1, aim = side < 1 ? -Math.sign(l) * d * (1 - side) * 0.22 : 0; // near the edge the help points a little into the road
    this.still = s < 0.2 && side > -0.6 ? this.still + dt : 0; if (this.still > 0.2 && Math.abs(off) < 1) want = clamp(p.k * d - (off - aim) / (0.55 * Math.max(v, 1.4)), -kmax * 0.7, kmax * 0.7);
    if (this.walk > 0 && this.back > 0.05) want = -this.round / 1.9; else if (this.walk > 0) want = 0;
    this.bend = follow(this.bend, this.walk > 0 ? want : clamp(want, -kmax, kmax), 6.5, dt); const go = v - this.back; this.heading += this.bend * go * dt; this.slip *= Math.exp(-7 * dt);
    const fx = Math.cos(this.heading), fz = Math.sin(this.heading), pos = this.pos; this.old.copy(pos); pos.x += (fx * go - fz * this.slip) * dt; pos.z += (fz * go + fx * this.slip) * dt;
    st.lean = follow(st.lean, clamp(Math.atan(this.bend * go * go / G), -H.maxLean, H.maxLean), 7, dt); this.cornerLean = follow(this.cornerLean, 0, 5, dt); st.latVel = 0; st.edgeHit = false; st.shake = Math.max(0, st.shake - dt * 2.5); st.throttleLoad = input.throttle; this.edge = 0; this.nose = Math.max(0, this.nose - dt);
    this.touchGround(dt); if (this.crash?.falling) return;
    const dirNow = Math.cos(this.heading) * p.dx + Math.sin(this.heading) * p.dz >= 0 ? 1 : -1; this.dir = dirNow; st.lat = this.latNow * dirNow; st.heading = off;
    if (on && this.back < 0.02 && ((s < 0.5 && Math.abs(off - aim) < 0.14 && Math.abs(off) < 0.3 && (this.still > 0.12 || v > 5)) || (st.v > TURN.letGo && s < 0.75 && Math.abs(off) < 0.5))) this.join(off);
  }
  /** nose at a kerb: hold the brake and walk the bike back */
  backing(dt, input) { const ask = this.st.v < 0.05 && input.brake > 0.5 && (this.loose || this.nose > 0); this.hold = ask ? this.hold + dt : 0;
    // the nose is stuck and the rider still wants to go: the feet walk the bike back and round, then it goes on
    this.wedge = this.loose && this.nose > 3.5 && input.throttle > 0.15 && this.st.v < 0.5 ? this.wedge + dt : Math.max(0, this.wedge - dt); if (this.wedge > 0.4 && !(this.walk > 0)) { this.walk = 1.5; this.wedge = 0; this.round = Math.abs(input.steer) > 0.3 ? Math.sign(input.steer) : -(this.crash?.last?.side ?? -1); } if (this.walk > 0) { this.walk -= dt; this.st.v = 0; }
    this.back = follow(this.back, this.hold > 0.55 || this.walk > 0.2 ? 0.9 : 0, 5, dt); if (this.back < 0.01) this.back = 0; }
  /** height of the drawn ground under a point, or null */
  ground(x, z) { const W = this.crash?.world; if (!W || !W.parts.size) return undefined; const a = (this.ga ??= new THREE.Vector3()).set(x, this.level + 0.5, z), b = (this.gb ??= new THREE.Vector3()).set(x, this.level - 0.9, z), t = W.cast(a, b, false); return t >= 1 ? null : a.y - 1.4 * t; }
  /** solid things and the height of the ground */
  touchGround(dt) {
    const pos = this.pos, fx = Math.cos(this.heading), fz = Math.sin(this.heading), p = this.p, l = this.latNow, plane = p.y + ((pos.x - p.x) * p.dx + (pos.z - p.z) * p.dz) * p.grade + 0.05 * (1 - Math.min(1, (l / (p.w / 2)) ** 2)), onRoad = Math.abs(l) < p.w / 2;
    if (this.crash?.world) this.crash.solid(FEET, dt); if (this.crash?.falling) return;
    let a = this.ground(pos.x + fx * 0.62, pos.z + fz * 0.62), b = this.ground(pos.x - fx * 0.62, pos.z - fz * 0.62); if (a === undefined) { this.level = pos.y = onRoad ? plane : follow(pos.y, plane, 6, dt); this.pitch = follow(this.pitch, Math.atan(p.grade) * (fx * p.dx + fz * p.dz), 9, dt); return; }
    if (a === null && b === null) { if (onRoad) a = b = plane; else { pos.x = this.old.x; pos.z = this.old.z; this.st.v = 0; this.back = 0; this.nose = 4; return; } } else { a ??= b; b ??= a; } // no ground: the bike does not go there
    this.level = (a + b) / 2; pos.y = follow(pos.y, this.level, 22, dt); this.pitch = follow(this.pitch, clamp(Math.atan((a - b) / 1.24), -0.3, 0.3), 12, dt);
  }

  // ---- for touches and falls ----
  /** the bike's own speed in the world */
  flow3(o) { const st = this.st, p = this.road; if (this.loose) { const c = Math.cos(this.heading), s = Math.sin(this.heading), v = st.v - this.back; return o.set(c * v - s * this.slip, Math.sin(this.pitch) * v, s * v + c * this.slip); } const d = this.dir; return o.set(d * (p.dx * st.v + p.rx * st.latVel), p.grade * d * st.v, d * (p.dz * st.v + p.rz * st.latVel)); }
  /** moved by something else, in metres of the world */
  shove(x, z) { const p = this.road; if (this.loose) { this.pos.x += x; this.pos.z += z; return; } this.lat += x * p.rx + z * p.rz; this.at += x * p.dx + z * p.dz; this.seam(); this.place(); }
  /** a push of speed, in metres a second of the world */
  jolt(x, z) { const st = this.st, p = this.road; if (this.loose) { const c = Math.cos(this.heading), s = Math.sin(this.heading); st.v = Math.max(0, st.v + x * c + z * s); this.slip = clamp(this.slip - x * s + z * c, -2, 2); return; } const d = this.dir; st.v = Math.max(0, st.v + d * (x * p.dx + z * p.dz)); st.latVel += d * (x * p.rx + z * p.rz); }
  /** in a fall the ride's own place follows the rider who slides along */
  trail(x, z) { this.pos.x = x; this.pos.z = z; if (this.loose) this.near(); else this.latNow = this.project(x, z, this.p); const w = this.p.w / 2; this.road = this.p; this.st.lat = clamp(this.latNow, -w, w) * this.dir; return this.p; }

  /** a knock from one side (+1 = right): the bars kick, the bike shakes its head and you ride it out */
  kick(side, power) { this.wobV -= side * (1.2 + 3.6 * power); this.st.shake = Math.max(this.st.shake, 0.18 + 0.42 * power); this.bumpV -= 0.25 + 0.5 * power; this.rough = 0; }
  /** the shake dies down by itself under a calm hand; fighting it makes it grow until the front goes */
  wobble(dt, input) {
    if (this.touching > 0) this.touching -= dt; if (!this.wob && !this.wobV) return; const jerk = Math.abs(input.steer - (this.lastSteer ?? 0)) / dt; this.lastSteer = input.steer; const hard = this.st.v > 8 && (Math.abs(input.steer) > 0.85 || jerk > 40); this.rough = clamp(this.rough + (hard ? 1.6 : -2.5) * dt, 0, 1);
    this.wobV += (-this.wob * 270 - this.wobV * (4.6 - 6.2 * this.rough)) * dt; this.wob += this.wobV * dt; this.st.latVel += this.wob * Math.min(this.st.v, 14) * 0.9 * dt; if (Math.abs(this.wob) > 0.5 && this.rough > 0.8) this.crash?.washout(Math.sign(this.wob)); this.wob = clamp(this.wob, -0.55, 0.55); if (Math.abs(this.wob) + Math.abs(this.wobV) * 0.06 < 0.002) this.wob = this.wobV = 0;
  }
  fwd(o = new THREE.Vector3()) { return o.set(Math.cos(this.heading), 0, Math.sin(this.heading)); }
}

/** Scripted rider for tests: holds a line (metres right of the middle) at a speed, through the same handling. */
export function autopilot(ride, speed, line = 0) {
  const P = ride.path, p = P.at(ride.s + 4), v = Math.max(ride.v, 1), need = (p.k * v * v * H.cornerLoad) / H.leanGrip;
  const want = clamp(0.9 * (line - ride.lat) - 0.55 * ride.st.latVel, -latSpeedLimit(v) * 0.5, latSpeedLimit(v) * 0.5);
  const steer = clamp(Math.atan(need) / H.maxLean + (want - ride.st.latVel) * 0.35, -1, 1);
  let k = 0; for (let d = 0; d <= 45; d += 5) k = Math.max(k, Math.abs(P.at(ride.s + d).k)); speed = Math.min(speed, Math.sqrt(3.5 / Math.max(k, 1e-4)));
  const dv = speed - ride.v; return { steer, throttle: dv > 0 ? Math.min(1, dv * 0.5) : 0, brake: dv < -1 ? Math.min(1, -dv * 0.2) : 0 };
}
