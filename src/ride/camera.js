// The ride loop: fixed 120 Hz steps for the bike and the camera filters, then bike and camera are drawn
// between the last two steps, so the motion is the same at 30, 60 or 144 fps.
// First person comes from the Godot game: the head stays more upright than the bike, looks a little into
// the turn, and the view opens with speed. The bike sits small and low in the frame.
import * as THREE from 'three';
import { B, rpmOf, follow, clamp } from './handling.js';
import { buzz } from './hand.js';
import { VMAX } from './ride.js';

export const TICK = 1 / 120;
const MAX_TICKS = 24, DEG = Math.PI / 180;
const q = typeof location !== 'undefined' ? new URLSearchParams(location.search) : new URLSearchParams();
export const FP = { eye: [0, +(q.get('up') ?? 1.42), +(q.get('back') ?? 0.5)], pitch: +(q.get('pitch') ?? -12) * DEG, vib: 0.0007, buffet: 0.0022, fov: +(q.get('fov') ?? 64), fovSpeed: 8 };
const LEAN0 = q.has('lean') ? +q.get('lean') * DEG : null;

const names = ['px', 'py', 'pz', 'yaw', 'pitch', 'lean', 'look', 'cpitch', 'croll', 'fov', 'bob', 'jx', 'jy', 'bars', 'wheel', 't', 'vibph', 'viba', 'v', 'cx', 'cy', 'cz', 'lx', 'ly', 'lz', 'revs', 'bump', 'foot', 'tip', 'fork', 'dive', 'heave', 'neck', 'forkz', 'throttle', 'eye', 'gx', 'gy', 'brake', 'clutch'];
const I = Object.fromEntries(names.map((n, i) => [n, i])), NF = names.length;
const hash = n => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return (x - Math.floor(x)) * 2 - 1; };
const v1 = new THREE.Vector3(), v2 = new THREE.Vector3(), v3 = new THREE.Vector3();

// the head stays nearly level while the bike leans under it: a sixth of the lean, never over 5 degrees, and the eye moves
// 6 cm to the side at most. Both follow without overshoot. The neck is soft against braking and joints.
const ROLL = 0.17, ROLL_MAX = 5 * DEG, EYE = 0.06, SLOPE = 0.2, TURN_HEAD = 100 * DEG, NOD = 15 * DEG, NECK = 0.09;
const soft = (x, most) => most * Math.tanh(x / most);
/** a critically damped spring: goes there in about 4 / w seconds and never past it */
const spring = (o, k, to, w, dt, snap) => { const v = k + 'V'; if (snap) { o[k] = to; o[v] = 0; return; } o[v] += (w * w * (to - o[k]) - 2 * w * o[v]) * dt; o[k] += o[v] * dt; };
/** a head that looks to the side: it starts softly, arrives softly and comes back a little slower. 90 percent after 0.54 s, back after 0.66 s */
const turn = (o, k, to, dt, snap) => { const m = k + 'M', w = Math.abs(to) < Math.abs(o[k]) - 1e-4 ? 7.2 : 9; o[m] = snap ? to : follow(o[m], to, 1.6 * w, dt); spring(o, k, o[m], w, dt, snap); };
const less = () => typeof localStorage !== 'undefined' && localStorage.getItem('pindi-motion') === 'less' || typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;
export class RideRig {
  constructor({ ride, bike, camera, mode = 'fp', still = false }) {
    this.young = 12; // in its first pictures the ride makes up for no lost time: these steps are slow, since the browser meets their code for the first time
    Object.assign(this, { ride, bike, camera, mode, still }); if (LEAN0 != null) ride.st.lean = LEAN0;
    Object.assign(this, { look: 0, cpitch: 0, croll: 0, fov: FP.fov, bob: 0, bars: 0, revs: 0.15, vib: 0, t: 0, n: 0, gear: 1, jx: 0, jy: 0, eye: 0, eyeV: 0, crollV: 0, gx: 0, gxV: 0, gy: 0, gyV: 0, gxM: 0, gyM: 0, wantX: 0, wantY: 0 });
    this.chase = new THREE.Vector3(); this.chaseLook = new THREE.Vector3(); this.first = true;
    this.a = new Float64Array(NF); this.b = new Float64Array(NF); this.o = new Float64Array(NF); this.acc = 0; this.alpha = 1; this.calm = less(); this.neck = this.neckV = this.lever = 0; this.now = null; this.onShift = null;
    this.frame = new THREE.Object3D(); this.frame.rotation.order = 'YXZ'; this.head = new THREE.Object3D(); this.head.rotation.order = 'YXZ'; this.frame.add(this.head);
    if (bike) bike.root.rotation.order = 'YXZ'; this.sync(true);
  }
  /** the rider looks round: x -1 (left) to 1 (right) is 100 degrees, y -1 (down) to 1 (up) is 15. The bike keeps its line; (0, 0) is ahead again */
  glance(x = 0, y = 0) { this.wantX = clamp(+x || 0, -1, 1); this.wantY = clamp(+y || 0, -1, 1); }
  tick(dt, snap = false) {
    const r = this.ride, st = r.st, L = r.leanTotal, v01 = clamp(r.v / VMAX, 0, 1), calm = this.calm ? 0.45 : 1, f = (x, to, rate) => (snap ? to : follow(x, to, rate, dt));
    { let d = r.heading - (this.view ?? r.heading); d -= 2 * Math.PI * Math.round(d / (2 * Math.PI)); this.lag = snap ? 0 : clamp(d * Math.exp(-9 * dt), -0.14, 0.14); this.view = r.heading - this.lag; } this.look = f(this.look, r.gaze, 7); /* the bar and the tank move first, the eyes follow a moment later */  this.cpitch = f(this.cpitch, -r.pitch * SLOPE + r.dive * (this.calm ? 0 : 0.15), 12); spring(this, 'croll', soft(L * ROLL, ROLL_MAX) * calm, 14, dt, snap); spring(this, 'eye', EYE * Math.tanh(L / 0.35), 16, dt, snap);
    const ahead = !!r.crash?.falling; turn(this, 'gx', ahead ? 0 : this.wantX * TURN_HEAD, dt, snap); turn(this, 'gy', ahead ? 0 : this.wantY * NOD, dt, snap);
    this.fov = f(this.fov, FP.fov + (v01 ** 1.35 * FP.fovSpeed + (r.flow?.pull ?? 0) * 2.6) * calm, 4); this.bars = f(this.bars, st.bar, 30);
    // the neck gives way a little to pull (back, the view up) and brake (forward, the view down), and to a joint of the road
    this.neckV += (-this.neck * 60 - this.neckV * 11 + (snap ? 0 : clamp(st.acc, -8, 6) * 0.42 - (r.knock ?? 0) * 0.5) * calm) * dt; this.neck = snap ? 0 : clamp(this.neck + this.neckV * dt, -0.06, 0.05);
    if (st.gear !== this.gear) { this.gear = st.gear; if (!snap) { this.onShift?.(); buzz(7); } } if ((r.knock ?? 0) > 0.7 && !this.joint) buzz(9); this.joint = (r.knock ?? 0) > 0.35;
    // the engine turns with the wheels; while the clutch is in it falls back, at a standstill the hand revs it
    { const pull = st.clutch > 0 || (r.wheelie.kick ?? 0) > 0.7; this.lever = snap ? +pull : clamp(this.lever + (pull ? dt / 0.08 : -dt / 0.12), 0, 1); } // the clutch lever, for the hand
    const rpm = st.clutch ? rpmOf(st.gear, r.v) * 0.82 : Math.max(rpmOf(st.gear, r.v), 1500 + 2900 * r.throttle * clamp(1 - r.v / 3.5, 0, 1)) * (r.wheelUp ? 1.06 : 1) + 3000 * (r.wheelie.kick ?? 0); this.rpm = f(this.rpm ?? rpm, Math.min(rpm, 9500), 13); this.revs = (this.rpm - 1300) / 7200;
    this.bob = 0; this.vib += dt * 2 * Math.PI * (this.rpm / 120); this.t += dt;
    const sh = r.shake * 0.06 * calm; if (!(this.n++ % 120)) this.calm = less(); /* the rider can change it in the pause */ this.jx = sh * hash(this.n * 2); this.jy = sh * hash(this.n * 2 + 1);
    const fw = r.fwd(v1), want = v2.copy(r.pos).addScaledVector(fw, -(3.7 + v01)), at = v3.copy(r.pos).addScaledVector(fw, 5); want.y += 1.75 + 0.15 * v01; at.y += 1.2;
    if (this.first || snap) { this.chase.copy(want); this.chaseLook.copy(at); this.first = false; } else { this.chase.lerp(want, 1 - Math.exp(-dt * 7)); this.chaseLook.lerp(at, 1 - Math.exp(-dt * 10)); }
  }
  capture(o) {
    const r = this.ride, v01 = clamp(r.v / VMAX, 0, 1); let i = 0;
    for (const x of [r.pos.x, r.pos.y, r.pos.z, r.heading, r.pitch, r.leanTotal + r.lift, this.look - this.lag, this.cpitch + r.lift * 0.32, this.croll + r.lift * 0.2 + (r.flow?.roll ?? 0) * 0.005, this.fov, 0, this.jx, this.jy, this.bars + r.wob * 0.85, r.wheelAngle, this.t, this.vib,
      (0.35 + this.revs) * (0.6 + 0.4 * r.throttle) * (this.calm ? 0.4 : 1), r.v, this.chase.x, this.chase.y, this.chase.z, this.chaseLook.x, this.chaseLook.y, this.chaseLook.z, this.revs, r.bump, r.foot, r.wheelie.a, r.wheelie.fork, r.dive, r.heave ?? 0, this.neck, -(r.sus.f - r.sus.yf) * 0.7, r.throttle, this.eye, this.gx, this.gy, r.st.squeeze, this.lever]) o[i++] = x;
  }
  sync(snap = false) { this.tick(0, snap); this.capture(this.b); this.a.set(this.b); this.alpha = 1; this.acc = this.debt = 0; }
  /** input = { steer, throttle, brake } or a function called every step */
  step(frameDt, input, each) {
    const continuous = this.now != null;
    let dt = frameDt; const now = document.timeline?.currentTime ?? null; if (now != null && this.now != null && now > this.now) dt = (now - this.now) / 1000; this.now = now; const c = this.ride.crash;
    // After a stall, doing 24 bike steps and 8 traffic updates together
    // can cost another 80 ms. Keep 15 fps in real time. Spread the excess
    // over later frames, at most one extra step and 10% faster.
    const falling = !!c?.falling, rate = c?.rate(dt) ?? 1;
    if (falling !== this.wasFalling || falling !== !!c?.falling) this.debt = 0;
    const young = this.young > 0, limit = (young ? 4 : 8) * TICK;
    if (young) this.young--;
    const elapsed = clamp(dt, 0, young ? limit : MAX_TICKS * TICK) * rate;
    const extra = Math.min(this.debt, TICK, elapsed * .1);
    const run = Math.min(limit, elapsed + extra);
    this.debt = Math.min(MAX_TICKS * TICK - run - this.acc, this.debt + elapsed - run);
    this.acc += run;
    // One late frame can request three traffic decisions. If the first
    // decisions already took 8 ms, defer the remaining whole steps.
    // Leave falls, manual steps and sustained low frame rates alone.
    const measure = continuous && this.fastFrame && !falling && each && this.acc >= 3 * TICK - 1e-9;
    this.fastFrame = dt < .040;
    let used = 0, steps = 0;
    while (this.acc >= TICK - 1e-9) {
      this.acc -= TICK;
      if (c?.falling) c.tick(TICK); else this.ride.update(TICK, typeof input === 'function' ? input() : input);
      if (measure) {
        const start = performance.now();
        each(TICK);
        used += performance.now() - start;
      } else each?.(TICK);
      this.tick(TICK); const t = this.a; this.a = this.b; this.b = t; this.capture(this.b);
      if (falling !== !!c?.falling) { this.acc = this.debt = 0; break; }
      if (measure && ++steps >= 2 && used >= 8) {
        const left = Math.floor((this.acc + 1e-9) / TICK) * TICK;
        this.acc -= left;
        this.debt += left;
        break;
      }
    }
    this.wasFalling = !!c?.falling;
    this.alpha = clamp(this.acc / TICK, 0, 1);
  }
  pause() { this.now = null; this.debt = 0; }
  render() {
    const { a, b, o, alpha: t } = this; for (let i = 0; i < NF; i++) o[i] = a[i] + (b[i] - a[i]) * t;
    let d = b[I.yaw] - a[I.yaw]; d -= 2 * Math.PI * Math.round(d / (2 * Math.PI)); o[I.yaw] = a[I.yaw] + d * t;
    if (Math.hypot(b[0] - a[0], b[2] - a[2]) > 5) { o.set(b); } // turned around or moved by a test
    const s = {}; for (const n of names) s[n] = o[I[n]]; this.s = s; const fall = this.ride.crash; if (fall && !fall.rig) fall.attach(this); if (fall?.falling) { fall.draw(t); return s; } const yaw = -s.yaw - Math.PI / 2, live = this.still ? 0 : 1, vib = Math.sin(s.vibph) * s.viba * live, sp = clamp(s.v / VMAX, 0, 1);
    this.bike?.pose(s, yaw, vib, 1);
    const cam = this.camera;
    if (this.mode === 'fp') {
      const e = FP.eye, side = Math.cos(s.gx), out = Math.abs(s.gx) / TURN_HEAD,  k = FP.buffet * sp * sp * live, w = s.t;
      const [bk, up] = this.ride.wheelie.shift(s.tip); this.frame.position.set(s.px - Math.cos(s.yaw) * bk, s.py + up, s.pz - Math.sin(s.yaw) * bk); this.frame.rotation.set(s.pitch + s.tip, yaw, 0); // the bike and the body tip up, the eyes take only half of it: the horizon stays in the picture
      this.head.position.set(s.eye + NECK * Math.sin(s.gx) + s.jx * live, e[1] * (1 - 0.35 * (1 - Math.cos(s.lean))) + s.bob * live + vib * FP.vib + s.jy * live + s.bump * 0.05 + s.heave * 0.55 + s.neck * 0.25, e[2] + s.neck * 0.6 + NECK * (1 - side));
      this.head.rotation.set((s.cpitch + FP.pitch) * (1 - 0.7 * out) + s.gy + DEG * 8 * clamp((1.2 - cam.aspect) / 0.7, 0, 1) /* an upright phone: less tank, more road */ - s.tip * 0.52 + s.neck * 0.5 + k * (Math.sin(w * 23.3) * 0.6 + Math.sin(w * 41.9 + 2.9) * 0.4), -s.look - s.gx, -s.croll * side + k * (Math.sin(w * 19.5) * 0.5 + Math.sin(w * 31.7 + 1.3) * 0.3));
      this.frame.updateMatrixWorld(true); this.head.matrixWorld.decompose(cam.position, cam.quaternion, v1); fall?.keepEye(cam); cam.fov = s.fov;
    } else if (this.mode === 'side') { const fx = Math.cos(s.yaw), fz = Math.sin(s.yaw); cam.position.set(s.px + fz * 3 + fx * 0.6, s.py + 1.25, s.pz - fx * 3 + fz * 0.6); cam.lookAt(s.px, s.py + 0.65, s.pz); cam.fov = 40; } else { cam.position.set(s.cx, s.cy, s.cz); cam.lookAt(s.lx, s.ly, s.lz); cam.rotateZ(-s.lean * 0.18); cam.fov = 56 + 12 * sp ** 1.4; }
    // narrow screens (phones held upright) need a wider lens to keep the road in view
    if (cam.aspect < 1.2) cam.fov = Math.min(92, cam.fov * (1.2 / cam.aspect) ** 0.45); cam.updateProjectionMatrix(); cam.updateMatrixWorld(); return s;
  }
}
