// The bike on the road: s = metres along the loop, lat = metres right of the middle of the carriageway.
// The feel is the Godot game's (handling.js). Call update() at a fixed rate (camera.js runs it at 120 Hz).
import * as THREE from 'three';
import { H, tick, newState, clamp, follow, latSpeedLimit } from './handling.js';

export const VMAX = H.topSpeed;
const G = 9.81, CORNER_LEAN = 0.7, CORNER_LEAN_MAX = 26 * Math.PI / 180, TURN_SPEED = 6.4;

export class Ride {
  constructor(route, s0 = 0) {
    this.route = route; this.path = route.loop; this.st = newState(); this.p = {}; this.ahead = {};
    this.steer = this.throttle = this.brake = 0; this.cornerLean = 0; this.wheelAngle = 0; this.edge = 0; this.pitch = 0; this.bump = 0; this.bumpV = 0;
    this.pos = new THREE.Vector3(); this.heading = 0; this.go(s0);
  }
  get v() { return this.st.v; } set v(x) { this.st.v = x; }
  get lat() { return this.st.lat; } set lat(x) { this.st.lat = x; }
  get lean() { return this.st.lean; }
  get leanTotal() { return this.st.lean + this.cornerLean; }
  get shake() { return this.st.shake; }
  go(s, lat) { this.s = s; const p = this.path.at(s, this.p); this.st.lat = lat ?? 0; this.st.latVel = this.st.heading = this.st.lean = 0; this.cornerLean = 0; this.pitch = Math.atan(p.grade); this.place(); }

  update(dt, input) {
    const st = this.st, p = this.path.at(this.s, this.p), hw = p.w / 2;
    this.steer = input.steer; this.throttle = input.throttle; this.brake = input.brake;
    // the U-turn at each end of the road is taken gently, whatever the rider's hand does
    const q = this.path.at(this.s + 6 + st.v * 2.2, this.ahead), turning = q.kind === 'uturn' || p.kind === 'uturn';
    if (turning && st.v > TURN_SPEED - 0.5) input = { ...input, throttle: 0 };
    tick(st, input, { pitch: Math.atan(p.grade), k: p.k, left: -hw, right: hw }, dt);
    if (turning) { if (st.v > TURN_SPEED) st.v = Math.max(TURN_SPEED, st.v - Math.min(8, 1 + (st.v - TURN_SPEED) * 1.2) * dt); if (p.kind === 'uturn') st.lat += (0 - st.lat) * 0.9 * dt; }
    this.s += (st.v / Math.max(0.3, 1 - p.k * st.lat)) * dt;
    if (this.s >= this.path.length) this.s -= this.path.length; if (this.s < 0) this.s += this.path.length;
    const cl = clamp(Math.atan(st.v * st.v * p.k / G) * CORNER_LEAN, -CORNER_LEAN_MAX, CORNER_LEAN_MAX);
    this.cornerLean = follow(this.cornerLean, cl, 4, dt);
    this.edge = st.edgeHit ? 1 : st.edgeT > 0.4 ? 0.4 : 0;
    this.wheelAngle += st.v * dt / 0.305;
    this.bumpV += (-this.bump * 260 - this.bumpV * 16) * dt; this.bump += this.bumpV * dt;
    this.place(dt);
  }
  /** a soft knock: slows the bike, moves it aside, the ride goes on */
  knock(side, keep) { this.st.v *= keep; this.st.latVel = side * Math.max(2.2, Math.abs(this.st.latVel) * 0.6); this.st.shake = Math.max(this.st.shake, 0.5); this.bumpV -= 0.5; }
  place(dt = 0) {
    const p = this.path.at(this.s, this.p), t = this.lat / (p.w / 2);
    this.pos.set(p.x + p.rx * this.lat, p.y + 0.05 * (1 - Math.min(1, t * t)), p.z + p.rz * this.lat);
    this.heading = p.a + this.st.heading; const pt = Math.atan(p.grade); this.pitch = dt ? follow(this.pitch, pt, 9, dt) : pt; this.road = p;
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
