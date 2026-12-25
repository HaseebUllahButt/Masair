// The ride loop: fixed 120 Hz steps for the bike and the camera filters, then bike and camera are drawn
// between the last two steps, so the motion is the same at 30, 60 or 144 fps.
// First person comes from the Godot game: the head stays more upright than the bike, looks a little into
// the turn, and the view opens with speed. The bike sits small and low in the frame.
import * as THREE from 'three';
import { VIEW as V, follow, clamp, lerp } from './handling.js';
import { VMAX } from './ride.js';

export const TICK = 1 / 120;
const MAX_TICKS = 24, DEG = Math.PI / 180;
const q = typeof location !== 'undefined' ? new URLSearchParams(location.search) : new URLSearchParams();
export const FP = { eye: [0, +(q.get('up') ?? 1.55), +(q.get('back') ?? 0.44)], pitch: +(q.get('pitch') ?? -6) * DEG, vib: 0.0007, buffet: 0.0022, fov: +(q.get('fov') ?? 68), fovSpeed: 14 };
const LEAN0 = q.has('lean') ? +q.get('lean') * DEG : null;

const names = ['px', 'py', 'pz', 'yaw', 'pitch', 'lean', 'look', 'cpitch', 'croll', 'fov', 'bob', 'jx', 'jy', 'bars', 'wheel', 't', 'vibph', 'viba', 'v', 'cx', 'cy', 'cz', 'lx', 'ly', 'lz', 'revs', 'bump', 'foot'];
const I = Object.fromEntries(names.map((n, i) => [n, i])), NF = names.length;
const hash = n => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return (x - Math.floor(x)) * 2 - 1; };
const v1 = new THREE.Vector3(), v2 = new THREE.Vector3(), v3 = new THREE.Vector3();

export const GEARS = [0, 6.5, 12.5, 19.5, 27.5, 99];
export class RideRig {
  constructor({ ride, bike, camera, mode = 'fp', still = false }) {
    Object.assign(this, { ride, bike, camera, mode, still }); if (LEAN0 != null) ride.st.lean = LEAN0;
    Object.assign(this, { look: 0, cpitch: 0, croll: 0, fov: FP.fov, bob: 0, bars: 0, revs: 0.15, vib: 0, t: 0, n: 0, gear: 1, jx: 0, jy: 0 });
    this.chase = new THREE.Vector3(); this.chaseLook = new THREE.Vector3(); this.first = true;
    this.a = new Float64Array(NF); this.b = new Float64Array(NF); this.o = new Float64Array(NF); this.acc = 0; this.alpha = 1; this.now = null; this.onShift = null;
    this.frame = new THREE.Object3D(); this.frame.rotation.order = 'YXZ'; this.head = new THREE.Object3D(); this.head.rotation.order = 'YXZ'; this.frame.add(this.head);
    if (bike) bike.root.rotation.order = 'YXZ'; this.sync(true);
  }
  tick(dt, snap = false) {
    const r = this.ride, L = r.leanTotal, v01 = clamp(r.v / VMAX, 0, 1), f = (x, to, rate) => (snap ? to : follow(x, to, rate, dt));
    this.look = f(this.look, L * V.lookIntoLean + r.gaze, V.lookRate); // turning by hand: the eyes go where the bike will be this.cpitch = f(this.cpitch, -r.pitch * V.roadPitchCounter, V.pitchRate);
    this.croll = f(this.croll, L * (1 - V.HEAD_UPRIGHT), V.rollRate); this.fov = f(this.fov, FP.fov + v01 ** 1.35 * FP.fovSpeed + (r.flow?.pull ?? 0) * 3.2, V.fovRate);
    this.bars = f(this.bars, r.loose ? Math.atan(1.25 * (r.v < 0.6 ? lerp(r.steer / 3.2, r.bend, r.v / 0.6) : r.bend)) * 0.95 : r.steer * V.barMax * (1 - 0.6 * v01) + L * V.barLean, r.loose ? 7 : V.barRate);
    // five gears: revs rise through each one
    let g = this.gear; if (r.v > GEARS[g] && g < 5) g++; else if (g > 1 && r.v < GEARS[g - 1] * 0.80) g--; if (g !== this.gear) { const up = g > this.gear; this.gear = g; if (!snap) { this.onShift?.(); this.nod = up ? 0.016 * (1.2 - v01) : -0.007; } } this.nod = f(this.nod ?? 0, 0, 7);
    const lo = g === 1 ? 0 : GEARS[g - 1] * 0.62, hi = g === 5 ? VMAX : GEARS[g]; this.revs = f(this.revs, 0.13 + 0.80 * clamp((r.v - lo) / (hi - lo), 0, 1) + (r.v < 1 ? r.throttle * 0.25 : 0), 7);
    this.bob += dt * (V.bobBase + r.v * V.bobPerSpeed); this.vib += dt * 2 * Math.PI * (16 + 38 * this.revs); this.t += dt;
    const sh = r.shake * V.shakeAmp; this.n++; this.jx = sh * hash(this.n * 2); this.jy = sh * hash(this.n * 2 + 1);
    const fw = r.fwd(v1), want = v2.copy(r.pos).addScaledVector(fw, -(3.7 + v01)), at = v3.copy(r.pos).addScaledVector(fw, 5); want.y += 1.75 + 0.15 * v01; at.y += 1.2;
    if (this.first || snap) { this.chase.copy(want); this.chaseLook.copy(at); this.first = false; } else { this.chase.lerp(want, 1 - Math.exp(-dt * 7)); this.chaseLook.lerp(at, 1 - Math.exp(-dt * 10)); }
  }
  capture(o) {
    const r = this.ride, v01 = clamp(r.v / VMAX, 0, 1); let i = 0;
    for (const x of [r.pos.x, r.pos.y, r.pos.z, r.heading, r.pitch, r.leanTotal + r.lift, this.look, this.cpitch + r.lift * 0.32 - (this.nod ?? 0), this.croll + r.lift * 0.2 + (r.flow?.roll ?? 0) * 0.012, this.fov, Math.sin(this.bob) * V.bobAmp * (0.3 + v01), this.jx, this.jy, this.bars + r.wob * 0.85, r.wheelAngle, this.t, this.vib,
      (0.35 + this.revs) * (0.55 + 0.45 * r.throttle) * Math.min(1, r.v / 3 + 0.4), r.v, this.chase.x, this.chase.y, this.chase.z, this.chaseLook.x, this.chaseLook.y, this.chaseLook.z, this.revs, r.bump, r.foot]) o[i++] = x;
  }
  sync(snap = false) { this.tick(0, snap); this.capture(this.b); this.a.set(this.b); this.alpha = 1; this.acc = 0; }
  /** input = { steer, throttle, brake } or a function called every step */
  step(frameDt, input, each) {
    let dt = frameDt; const now = document.timeline?.currentTime ?? null; if (now != null && this.now != null && now > this.now) dt = (now - this.now) / 1000; this.now = now; const c = this.ride.crash;
    this.acc += clamp(dt, 0, MAX_TICKS * TICK) * (c?.rate(dt) ?? 1); let n = 0;
    while (this.acc >= TICK - 1e-9 && n < MAX_TICKS) { if (c?.falling) c.tick(TICK); else this.ride.update(TICK, typeof input === 'function' ? input() : input); each?.(TICK); this.tick(TICK); const t = this.a; this.a = this.b; this.b = t; this.capture(this.b); this.acc -= TICK; n++; }
    this.alpha = clamp(this.acc / TICK, 0, 1);
  }
  pause() { this.now = null; }
  render() {
    const { a, b, o, alpha: t } = this; for (let i = 0; i < NF; i++) o[i] = a[i] + (b[i] - a[i]) * t;
    let d = b[I.yaw] - a[I.yaw]; d -= 2 * Math.PI * Math.round(d / (2 * Math.PI)); o[I.yaw] = a[I.yaw] + d * t;
    if (Math.hypot(b[0] - a[0], b[2] - a[2]) > 5) { o.set(b); } // turned around or moved by a test
    const s = {}; for (const n of names) s[n] = o[I[n]]; this.s = s; const fall = this.ride.crash; if (fall && !fall.rig) fall.attach(this); if (fall?.falling) { fall.draw(t); return s; } const yaw = -s.yaw - Math.PI / 2, live = this.still ? 0 : 1, vib = Math.sin(s.vibph) * s.viba * live, sp = clamp(s.v / VMAX, 0, 1);
    this.bike?.pose(s, yaw, vib, V.VISUAL_LEAN);
    const cam = this.camera;
    if (this.mode === 'fp') {
      const h = -s.lean * V.VISUAL_LEAN, c = Math.cos(h), si = Math.sin(h), e = FP.eye, k = FP.buffet * sp * sp * live, w = s.t;
      this.frame.position.set(s.px, s.py, s.pz); this.frame.rotation.set(s.pitch, yaw, 0);
      this.head.position.set(-e[1] * si + s.jx * live, e[1] * c + s.bob * live + vib * FP.vib + s.jy * live + s.bump * 0.05, e[2]);
      this.head.rotation.set(s.cpitch + FP.pitch + k * (Math.sin(w * 23.3) * 0.6 + Math.sin(w * 41.9 + 2.9) * 0.4), -s.look, -s.croll + k * (Math.sin(w * 19.5) * 0.5 + Math.sin(w * 31.7 + 1.3) * 0.3));
      this.frame.updateMatrixWorld(true); this.head.matrixWorld.decompose(cam.position, cam.quaternion, v1); fall?.keepEye(cam); cam.fov = s.fov;
    } else if (this.mode === 'side') { const fx = Math.cos(s.yaw), fz = Math.sin(s.yaw); cam.position.set(s.px + fz * 3 + fx * 0.6, s.py + 1.25, s.pz - fx * 3 + fz * 0.6); cam.lookAt(s.px, s.py + 0.65, s.pz); cam.fov = 40; } else { cam.position.set(s.cx, s.cy, s.cz); cam.lookAt(s.lx, s.ly, s.lz); cam.rotateZ(-s.lean * 0.18); cam.fov = 56 + 12 * sp ** 1.4; }
    // narrow screens (phones held upright) need a wider lens to keep the road in view
    if (cam.aspect < 1.2) cam.fov = Math.min(92, cam.fov * (1.2 / cam.aspect) ** 0.45); cam.updateProjectionMatrix(); cam.updateMatrixWorld(); return s;
  }
}
