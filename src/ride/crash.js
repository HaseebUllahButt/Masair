// Every touch and fall of the ride. Light touches kick the bars and you ride them out. A hard hit throws
// bike and rider as real bodies (rider_body.js) against the drawn shapes (solids.js), the camera leaves the
// rider's eyes into slow motion, and after about three seconds the ride goes on from the same place.
import { BED, mallBed } from '../town/asghar.js';
import { WHEEL } from '../models/hero.js';
import * as THREE from 'three';
import { clamp, smoothstep } from './handling.js';
import { World, Solid, nearest } from './solids.js';
import { makeFall, seat } from './rider_body.js';
import { Effects } from './crash_fx.js';
const wrap = a => a - 2 * Math.PI * Math.round(a / (2 * Math.PI));

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), UP = V(0, 1, 0), KEY = 'pindi-falls';
// points of the riding bike that can touch something: x, y, z, radius, name (bike space, forward -z)
const PROBES = [[0, 0.33, -0.90, 0.07, 'front'], [0, 0.9, -0.56, 0.08, 'front'], [0, 0.33, 0.86, 0.07, 'rear'], [0, 0.74, 0.76, 0.09, 'rear']]; for (const s of [-1, 1]) PROBES.push([s * 0.41, 1.05, -0.32, 0.045, 'bar'], [s * 0.22, 0.28, 0.08, 0.06, 'side'], [s * 0.21, 0.62, -0.08, 0.08, 'side'], [s * 0.26, 1.2, 0.02, 0.09, 'side']);
export const FALL = { front: 3.4, side: 2.7, wall: 3.2, kerb: 3.6, slow: 5.6 }; // closing speed in m/s above which the rider falls

export class Crash {
  constructor(ctx, ride, traffic) {
    Object.assign(this, { ctx, ride, traffic, falling: false, phase: null, T: 0, scale: 1, dt: 0, lift: 0, scrape: 0, blocks: [], count: { touch: 0, fall: 0 }, last: null, stand: [], standAt: V(1e9) }); ride.crash = this;
    this.world = new World(ctx, ride.path); this.world.at = ride.pos; this.fx = new Effects(ctx); this.full = typeof localStorage === 'undefined' || localStorage.getItem(KEY) !== 'gentle'; this.m = new THREE.Matrix4(); this.e = new THREE.Euler(0, 0, 0, 'YXZ'); this.q = new THREE.Quaternion(); this.edgeAt = { s: -99, L: null, R: null };
    this.cam = { p: V(), look: V(), a: V(), eye: V(), ev: V(), q0: new THREE.Quaternion(), q1: new THREE.Quaternion(), pull: 1, fov: 60, ang: 0, goal: 0, turn: 0, h: 1.5, h1: 1.5, d: 4.8, d1: 4.8 /* all of them from the start: the best view is found two pictures after the fall began, and until then the eye needs a true place */ }; this.skip = this.skip.bind(this); if (typeof addEventListener !== 'undefined') { addEventListener('keydown', e => { if (!e.repeat && !/Escape|KeyP/.test(e.code)) this.skip(); }); addEventListener('pointerdown', this.skip); }
  }
  attach(rig) { this.rig = rig; const b = rig.bike; b.rider.removeFromParent(); this.sim = makeFall(this.world, b.root, b.fall); b.root.add(b.rider); this.world.at = this.ride.pos; if (this.ctx.startScreen) return; /* world.work does the rest in small parts */ this.world.standing(this.ride.pos, 1); for (const k of ['fence', 'lamp', 'planter']) this.world.known(k); this.world.work(400); while (!this.practise()); }
  /** Falls nobody sees, so that the first real one is as quick as the rest. The start screen asks for one short piece
   *  in each picture; a test without that screen takes them all at once. True when nothing is left */
  practise() {
    const phone = this.ctx.quality?.level === 0, pieces = phone ? 4 : 32, k = (this.practised ??= 0); if (k > pieces || this.falling) return true; this.practised++; if (k === pieces) { this.practiseFilm(); return true; }
    const S = this.sim, r = this.ride, at = r.pos.clone(), m = this.matrix().clone(), f = V(Math.cos(r.heading), 0, Math.sin(r.heading)), run = k % 8, steps = 12, from = (k >> 3) * steps, kept = this.bikeAt;
    seat(S, m, f.clone().multiplyScalar(4 + run * 2), V(run - 2, 0, 3), V(f.x, 0.1, f.z).multiplyScalar(5 + run * 2)); S.solids = this.world.standing(at, 20); const sh = this.world.shapes.get('car mehran');
    if (sh) { const car = new Solid(sh, new THREE.Matrix4().makeRotationY(Math.PI / 2 - r.heading).setPosition(at.x + f.x * 2.9, at.y, at.z + f.z * 2.9)); car.vx = f.x; car.vz = f.z; S.solids.push(car); }
    S.floor = () => at.y; const say = r.audio; r.audio = null; for (let i = 0; i < steps; i++) { S.tone = 1 - (from + i) / 48; S.rail = this.world.rail(r.at, r.frame.P); S.step(1 / 120); this.noise = 1; this.slide = 0; this.effects(1 / 120); this.fx.clear(); } r.audio = say; this.bikeAt = kept; S.solids = []; return false;
  }
  practiseFilm() {
    const r = this.ride, at = r.pos.clone(), cam = this.rig.camera;
    const p = cam.position.clone(), q = cam.quaternion.clone(), h = r.heading, f = cam.fov; this.bikeAt = at.clone(); this.T = 0; for (let k = 0; k < 4; k++) this.film(V(8, 0, k - 2), { side: 1 }); this.falling = true; for (let k = 0; k < 12; k++) { this.T = k * 0.1; this.shot(0.016, at, at); } this.falling = false; cam.position.copy(p); cam.quaternion.copy(q); cam.fov = f; r.heading = h; this.rig.bike.suit.visible = this.rig.bike.gloves.visible = true; this.world.solids = [];
  }
  get sound() { return this.ride.audio; }

  // ---- while riding ----
  /** lateral room at the bike: { L, R } = { at: how far the bike's middle may go, kind, y } measured on the drawn shapes */
  edges() {
    const r = this.ride, E = this.edgeAt; let d = E.f === r.frame ? r.at - E.s : 99; if (Math.abs(d) < 0.8 && E.L) return this.divider(E); E.s = r.at; E.f = r.frame; const p = r.here(this.pp ??= {}), hw = p.w / 2, a = (this.ea ??= V()), b = (this.eb ??= V());
    for (const [k, sg] of [['L', -1], ['R', 1]]) {
      let at = hw - 0.35, kind = 'open'; const old = E[k];
      for (const [h, half, name] of [[0.09, 0.09, 'kerb'], [0.5, 0.27, 'wall'], [1.0, 0.45, 'wall']]) {
        const from = Math.max(0, hw - 3) * sg, to = (hw + 0.9) * sg; a.set(p.x + p.rx * from, p.y + h, p.z + p.rz * from); b.set(p.x + p.rx * to, p.y + h, p.z + p.rz * to); const t = name === 'kerb' ? this.kerb(a, b) : this.world.cast(a, b, false); if (t >= 1) continue; const lim = Math.abs(from + (to - from) * t) - half; if (kind === 'open' ? lim < at + 0.45 : lim < at) { at = lim; kind = name; }
      }
      E[k] = { at: old && old.kind !== 'open' && Math.abs(d) < 3 ? clamp(at, old.at - 0.25, old.at + 0.25) : at, kind, y: p.y };
    } r.ways?.open(E); return this.divider(E);
  }
  // The outer kerb probes cannot reach a strip in the middle. Ease a
  // rider on the paint to one side before the front wheel reaches it.
  // Keep the cached outer edges intact for the exit and for U-turns.
  divider(edges) {
    const r = this.ride;
    if (!mallBed(r.frame.street,r.at,9)) return edges;
    const gap = Math.max(BED.start-r.at,r.at-BED.end,0);
    if (gap > 1 && (r.at < BED.start ? r.dir < 0 : r.dir > 0)) return edges;
    const limit = gap > 1 ? (BED.half+.22)*smoothstep(9,1,gap) : BED.half+.09;
    if (!limit) return edges;
    const kerb = {at:-limit, kind:'kerb', y:edges.L.y, guide:gap>1};
    return (r.lat || -r.dir) > 0 ? {L:kerb,R:edges.R} : {L:edges.L,R:kerb};
  }
  /** the first real step on the level line a -> b, 0..1. Asphalt that climbs to the side also meets this line. A step stands upright: a line 4 cm lower or higher meets it at the same place, but a slope far from there. On a slope the line goes on, as high above the ground as before */
  kerb(a, b) {
    const W = this.world, L = a.distanceTo(b), from = (this.kc ??= V()).copy(a), p = (this.ka ??= V()), q = (this.kb ??= V());
    const at = (u, y) => { p.set(from.x, y, from.z); q.set(b.x, y, b.z); return u + (1 - u) * W.cast(p, q, false); };
    for (let n = 0, u = 0, y = a.y; n < 6; n++, y += 0.09) {
      const t = at(u, y); if (t >= 1) return 1; if (Math.abs(at(u, y - 0.04) - t) * L < 0.12 || Math.abs(at(u, y + 0.04) - t) * L < 0.12) return t;
      u = Math.max(u, t - 0.02 / L); from.lerpVectors(a, b, u);
    }
    return 1;
  }
  get probes() { return PROBES; }
  matrix(lean = 0.72) { const r = this.ride, a = r.wheelie.a, [bk, up] = r.wheelie.shift(a), at = (this.bikeAtPoint ??= V()).copy(r.pos); at.x -= Math.cos(r.heading) * bk; at.z -= Math.sin(r.heading) * bk; at.y += up; this.e.set(r.pitch + a, -r.heading - Math.PI / 2, -(r.leanTotal + (r.lift ?? 0)) * lean); return this.m.compose(at, this.q.setFromEuler(this.e), this.one ??= V(1, 1, 1)); }
  /** vehicles against the riding bike, once per step */
  meet(dt) {
    const r = this.ride; this.scrape = Math.max(0, this.scrape - dt * 6); if (this.falling || !this.sim) return; if (this.behind > 0 && (this.behind -= dt) <= 0) this.room(null); let m = null; const n = (this.n ??= V()), w = (this.w ??= V()), o = [0, 0, 0], P = r.road, own = r.flow3(this.own ??= V());
    for (const c of this.traffic.bodies ?? this.traffic.cars) {
      if (!c.solid || Math.hypot(c.x - r.pos.x, c.z - r.pos.z) > c.solid.shape.r + 1.6) continue; m ??= this.matrix(); let pen = 0, best = null;
      for (const q of PROBES) { w.set(q[0], q[1], q[2]).applyMatrix4(m); const d = q[3] - c.solid.at(w.x, w.y, w.z, o); if (d > pen) { pen = d; best = q; n.set(...o); (this.at ??= V()).copy(w); } }
      if (!best) continue; if (Math.abs(n.y) > 0.6 || Math.hypot(n.x, n.z) < 0.3) n.set(r.pos.x - c.x, 0, r.pos.z - c.z); n.y = 0; n.normalize(); pen = Math.min(pen, 0.4);
      const bx = own.x - c.vx, bz = own.z - c.vz, vn = -(bx * n.x + bz * n.z), tx = bx + n.x * vn, tz = bz + n.z * vn, side = -(n.x * P.rx + n.z * P.rz) * (r.loose ? 0 : r.dir) + (r.loose ? n.x * Math.sin(r.heading) - n.z * Math.cos(r.heading) : 0) >= 0 ? 1 : -1, front = -(n.x * Math.cos(r.heading) + n.z * Math.sin(r.heading));
      const hit = { kind: 'car', car: c, n: n.clone(), at: this.at.clone(), vn, vt: Math.hypot(tx, tz), t: V(tx, 0, tz), side, front, part: best[4], pen }; const wing = best[4] === 'bar' && c.h != null && Math.abs((this.at.z - c.z) * Math.cos(c.h) - (this.at.x - c.x) * Math.sin(c.h)) > c.size[0] / 2; /* the bar is outside the body: it only clips the mirror, and a mirror folds */ if (this.along(c, n, pen, Math.hypot(bx, bz), dt, wing)) { m = null; this.touch(hit, dt); continue; } if (this.hard(hit)) return this.begin(hit);
      // never through: out of the car at once, and the speed into it is gone
      r.shove(n.x * pen, n.z * pen); if (vn > 0 && r.back > 0.02 && front < 0) { r.back = Math.min(r.back, 0.05); r.flow3(own); } /* rolled back against it: the bike just stops */ else if (vn > 0) { r.jolt(n.x * vn * 1.15, n.z * vn * 1.15); r.flow3(own); } if (this.slides !== false && r.throttle > .15 && !(r.brake > .3) && r.st.v < 1 && front > .1 && front < .95) r.veer(Math.sign(Math.cos(r.heading) * n.z - Math.sin(r.heading) * n.x) * Math.min(1, front * 2) * 1.7 * dt); /* on a corner with the throttle open: the bike turns away from it and gets past; only straight against something it stands */ else if (front > 0.6) r.nose = 4; m = null; this.touch(hit, dt);
    }
  }
  /** at walking speed with the throttle open, or at a stand, beside a car: nothing on its flank, no mirror and no wheel, holds the bike. It is moved away sideways only, turns along the flank and rides on. The rider's own front against a bumper still stops it. True when it is done here */
  along(c, n, pen, rel, dt, wing = false) {
    const r = this.ride; const gas = r.throttle > .15 && !(r.brake > .3); if (this.slides === false || !gas && !wing && r.st.v > .8 || r.back > .02 || rel > (wing ? 11 : 6.5) || c.h == null) return false;
    const C = Math.cos(c.h), S = Math.sin(c.h), hl = c.size[2] / 2, hw = c.size[0] / 2, dx = r.pos.x - c.x, dz = r.pos.z - c.z, f = dx * C + dz * S, l = dz * C - dx * S, side = Math.sign(l) || 1; if (Math.abs(l) < (Math.abs(f) < hl * .75 ? hw * .7 /* well beside it: also close against a motorbike */ : hw + .12) || Math.abs(f) > hl + 1) return false;
    const e = wrap(r.heading - c.h), way = Math.cos(e) >= -.02 ? 1 : -1, off = wrap(e - (way > 0 ? 0 : Math.PI)), into = -off * side * way; if (rel > 3 && Math.abs(off) > .4) return false; /* quicker than walking only a mirror or a bar that brushes along */ // the way along the flank that is nearer to his nose; into: how far his nose points at the car
    const nx = -S * side, nz = C * side, out = Math.max(.25, n.x * nx + n.z * nz); const most = Math.max(2.2, rel * .6) * dt, by = Math.min(pen / out, most); r.shove(nx * by, nz * by); // sideways, softly
    if (into > 0) r.veer(-Math.sign(off) * Math.min(into + .06, 2.4 * dt));
    const o = r.flow3(this.own), in_ = -((o.x - c.vx) * nx + (o.z - c.vz) * nz); if (in_ > 0) { r.jolt(nx * in_, nz * in_); r.flow3(this.own); }
    if (pen > .1 && r.st.v > .5) r.st.v = Math.max(.5, r.st.v - 14 * dt); else if (gas && into < 1.1 && r.st.v < .9) r.st.v = Math.min(.9, r.st.v + 3 * dt); r.nose = 0; return true;
  }
  /** the eyes stay a hand's width outside of every vehicle, also when the rider leans over a low roof */
  keepEye(cam) { const o = (this.eo ??= [0, 0, 0]), p = cam.position; for (const c of this.traffic.bodies ?? this.traffic.cars) { if (!c.solid || c.d2 > 100) continue; const d = c.solid.at(p.x, p.y, p.z, o); if (d < 0.3) { p.x += o[0] * (0.3 - d); p.y += Math.max(0, o[1]) * (0.3 - d); p.z += o[2] * (0.3 - d); } } }
  hard(h) { if (!this.full || this.lift > 0) return false; if (this.ride.loose) return h.vn > (h.kind !== 'car' ? FALL.slow : h.front > 0.6 ? 4.6 : 3.6); /* a slow bike bumps and stops */ return h.vn > (h.kind === 'wall' ? FALL.wall : h.kind === 'kerb' ? FALL.kerb : h.front > 0.6 ? FALL.front : FALL.side); }
  /** a knock you can ride out */
  touch(h, dt) {
    const r = this.ride, fresh = !(r.touching > 0); r.touching = 0.35; const p = clamp(Math.max(h.vn, 0) / 3.2, h.part === 'bar' ? 0.42 : 0.2, 1);
    if (h.vt > 2.5 && h.kind !== 'kerb') { this.scrape = Math.min(1, h.vt / 12 + 0.25); if (Math.random() < dt * 26) this.fx.spark(h.at, h.t.clone().multiplyScalar(0.5), h.n, 2, 0.5); }
    if (h.kind === 'kerb' && h.vt > 3) this.scrape = Math.max(this.scrape, 0.3);
    if (h.car && h.vn < 0.15 && h.vt < 0.5) return; // his wheel only rests on it: no knock, and it may drive on
    if (!fresh) return; this.count.touch++; this.last = { ...h, type: h.part === 'bar' ? 'clip' : 'scrape' }; r.kick(h.side, p * (h.part === 'bar' ? 0.8 : 1)); if (h.kind !== 'kerb') this.fx.spark(h.at, h.t.clone().multiplyScalar(0.5), h.n, 4 + p * 14 | 0, 0.7); if (r.v > 4) this.fx.puff({ x: r.pos.x, y: r.pos.y, z: r.pos.z }, V(), 0.3, 0.16);
    this.sound?.touch?.(p, h.kind); if (h.car) this.traffic.struck(h.car, h.n, p * 0.5, false); this.traffic.bump?.(); this.traffic.onBump?.(h.car);
  }
  /** the bike turning by hand against everything that stands: kerbs, walls, fences, lamps, people. feet = [ahead, height, radius] */
  solid(feet, dt) {
    const r = this.ride, W = this.world, pos = r.pos, out = (this.so ??= { t: [], i: [], n: 0 }), o = [0, 0, 0], y = r.level, own = r.flow3(this.own ??= V()), n = (this.n ??= V()); let hard = null, vn = 0, low = true;
    // a wheel that stands on the pavement may come down again: each low foot measures from the ground under itself, not from the middle of the bike
    const up = Math.max(r.gf ?? y, r.gr ?? y, r.gm ?? y), foot = f => Math.max(y, f > .3 ? r.gf ?? y : f < -.3 ? r.gr ?? y : up);
    const push = (nx, nz, d, ahead, h, kind) => { // out of it at once; the speed into it is gone; a push at the nose also turns the bike
      const c = Math.cos(r.heading), s = Math.sin(r.heading), in_ = -(own.x * nx + own.z * nz), side = nx * -s + nz * c; pos.x += nx * d; pos.z += nz * d; r.heading += clamp(side * d * Math.sign(ahead) * (Math.abs(ahead) > 0.3 ? 0.9 : 0), -0.02, 0.02); if (in_ > vn) { vn = in_; n.set(nx, 0, nz); hard = kind; low = h < 0.4; this.sf = -(nx * c + nz * s); this.sa = ahead; } if (in_ > 0) { r.jolt(nx * in_, nz * in_); r.flow3(own); if (r.back && (kind === 'wall' || nx * c + nz * s > .2)) r.back = Math.min(r.back, 0.05); /* a kerb beside or in front of it does not stop a bike that rolls back */ } r.nose = 4; };
    // nothing is jumped over between two steps
    const a = (this.sa0 ??= V()), b = (this.sb0 ??= V()); for (const h of [0.13, 0.6]) { if (h < .4 && r.hop > 0) continue; /* he lifts the bike over a low kerb */ a.set(r.old.x, y + h, r.old.z); b.set(pos.x, y + h, pos.z); if (a.distanceToSquared(b) > 1e-8 && W.cast(a, b, false) < 1) { pos.x = r.old.x; pos.z = r.old.z;
      // it stands against a step that the wheels did not feel: the speed is gone too, with a soft bump
      const g = Math.hypot(own.x, own.z); if (g > 0.05) { vn = Math.min(g, 2.2); n.set(-own.x / g, 0, -own.z / g); hard = 'kerb'; this.sf = r.back > 0.02 ? -1 : 1; this.sa = 0.6 * this.sf; r.st.v = Math.min(r.st.v, 0.3); r.back = Math.min(r.back, 0.05); r.slip = 0; r.nose = 4; r.flow3(own); } break; } }
    for (let round = 0; round < 2; round++) {
      W.find(pos.x - 1.4, y + 0.05, pos.z - 1.4, pos.x + 1.4, y + 1.4, pos.z + 1.4, out);
      for (const [f, h, rad] of feet) if (h > .4 || !(r.hop > 0)) for (let i = 0; i < out.n; i++) {
        const x = pos.x + Math.cos(r.heading) * f, z = pos.z + Math.sin(r.heading) * f, q = out.i[i], A = out.t[i], y = h < .4 ? foot(f) : r.level; if ((A[q] < x - rad && A[q + 3] < x - rad && A[q + 6] < x - rad) || (A[q] > x + rad && A[q + 3] > x + rad && A[q + 6] > x + rad) || (A[q + 2] < z - rad && A[q + 5] < z - rad && A[q + 8] < z - rad) || (A[q + 2] > z + rad && A[q + 5] > z + rad && A[q + 8] > z + rad)) continue;
        nearest(A, q, x, y + h, z, o); if (o[1] < y + 0.05) continue; const dx = x - o[0], dy = y + h - o[1], dz = z - o[2], l = Math.hypot(dx, dz), d = Math.hypot(l, dy); if (d >= rad || l < 1e-5) continue;
        const ux = A[q + 3] - A[q], uy = A[q + 4] - A[q + 1], uz = A[q + 5] - A[q + 2], vx = A[q + 6] - A[q], vy = A[q + 7] - A[q + 1], vz = A[q + 8] - A[q + 2], ny = uz * vx - ux * vz, nl = Math.hypot(uy * vz - uz * vy, ny, ux * vy - uy * vx); if (Math.abs(ny) > nl * 0.75 && h < 0.4) continue; // a slope one can ride on
        push(dx / l, dz / l, Math.sqrt(rad * rad - dy * dy) - l, f, h, h < 0.4 ? 'kerb' : 'wall');
      }
    }
    if ((this.crowdT = (this.crowdT ?? 0) - dt) < 0) { this.crowdT = r.back > 0.3 ? 0.03 : 0.2; /* rolling back he looks all the time: somebody may stand at the end of the pavement and cannot step away */ this.crowd = W.people(pos, 7);
      // people make room for a bike that rolls back, and for one that stands or goes slowly on the pavement, as they do round a rider who lies there
      const back = r.back > 0.3; if (this.crowd.length && (back || r.v < 4 && Math.abs(r.latNow) > r.road.w / 2 + 0.2)) { this.behind = 0.5; const q = back ? .35 : 0; /* its middle lies at the tail, or people between the two would be sent toward the bike */ this.room({ x: pos.x - Math.cos(r.heading) * q, z: pos.z - Math.sin(r.heading) * q, r: back ? 3 : 1.4 }); } }
    for (const S of [this.stand, this.crowd]) for (const s of S) for (const [f, h, rad] of feet) { if (h < 0.4) continue; const x = pos.x + Math.cos(r.heading) * f, z = pos.z + Math.sin(r.heading) * f, d = s.at(x, y + h, z, o); if (d < rad) { const l = Math.hypot(o[0], o[2]); if (l > 0.2) push(o[0] / l, o[2] / l, Math.min(rad - d, 0.1), f, h, 'wall'); } }
    a.set(r.old.x, y + 0.13, r.old.z); b.set(pos.x, y + 0.13, pos.z); if (!(r.hop > 0) && a.distanceToSquared(b) > 1e-8 && W.cast(a, b, false) < 1) { pos.x = r.old.x; pos.z = r.old.z; } // a push out of one thing never goes through another
    if (!hard || vn < 0.25) return; const side = n.x * Math.sin(r.heading) - n.z * Math.cos(r.heading) >= 0 ? 1 : -1, hit = { kind: hard, n: n.clone(), vn, vt: Math.max(0, r.v), t: V(own.x, 0, own.z), side, front: this.sf, part: low ? 'front' : 'bar', at: V(pos.x + Math.cos(r.heading) * this.sa, y + (low ? 0.12 : 0.8), pos.z + Math.sin(r.heading) * this.sa) };
    if (this.hard(hit)) { this.begin(hit); return; } const p = clamp(vn / 4, 0.1, 1), fresh = !(r.touching > 0); r.touching = 0.35; r.bumpV -= 0.5 * p; r.dip = Math.min(1, (r.dip ?? 0) + p * hit.front); if (!fresh) return; this.count.touch++; this.last = { ...hit, type: 'bump' }; r.st.shake = Math.max(r.st.shake, 0.3 * p); this.sound?.touch?.(p * 0.8, hard); this.traffic?.bump?.();
  }
  /** the footrest scrapes over the road in a deep lean; dust from the rear wheel beside the edge */
  peg(side, dt) { const r = this.ride; this.scrape = Math.max(this.scrape, 0.22); if (Math.random() < dt * 14) { const c = Math.cos(r.heading), s = Math.sin(r.heading), t = r.flow3(V()).multiplyScalar(0.4); this.fx.spark(V(r.pos.x - s * side * 0.34, r.pos.y + 0.03, r.pos.z + c * side * 0.34), t, V(0, 1, 0), 1, 0.35); } }
  dust(dt) { const r = this.ride; if (Math.random() < dt * 9) this.fx.puff({ x: r.pos.x - Math.cos(r.heading) * 0.7, y: r.pos.y + 0.05, z: r.pos.z - Math.sin(r.heading) * 0.7 }, V(), 0.24, 0.1); }
  /** road edge, called by the ride when it reaches a kerb or wall */
  edge(side, info, vn, dt) {
    if (info.guide) return; // No impact while moving aside before the tip.
    const r = this.ride, p = r.here(this.pp ??= {}), u = r.dir, n = V(-p.rx * side * u, 0, -p.rz * side * u), low = info.kind === 'kerb', off = (info.at < 0 ? -Math.abs(r.lat) : Math.abs(r.lat)) + (low ? 0.09 : 0.45), h = { kind: info.kind, n, vn, vt: r.v, t: V(p.dx * r.v * u, 0, p.dz * r.v * u), side, front: 0, part: low ? 'front' : 'bar', at: V(p.x + p.rx * side * u * off, p.y + (low ? 0.1 : 1.0), p.z + p.rz * side * u * off) };
    if (this.hard(h) && r.v > 5) { this.begin(h); return; } this.touch(h, dt);
  }
  /** wobbled too far: the front washes out */
  washout(side) { if (!this.full || this.lift > 0) return; const r = this.ride; this.begin({ kind: 'road', n: V(0, 1, 0), vn: 0, vt: r.v, t: V(Math.cos(r.heading) * r.v, 0, Math.sin(r.heading) * r.v), side: -side, front: 0, part: 'front', at: r.pos.clone() }); }

  /** a wheelie that went too far back: the rider slides off behind and the bike goes over */
  looped(a, w) { const r = this.ride; if (!this.full || this.lift > 0 || !this.sim) return false; r.wheelie.a = a; this.begin({ kind: 'road', back: true, turn: w, n: V(0, 1, 0), vn: 0, vt: r.v, t: r.flow3(V()), side: 1, front: 0, part: 'rear', at: r.pos.clone() }); r.wheelie.reset(); return true; }

  // ---- the fall ----
  begin(h) {
    const r = this.ride, f = V(Math.cos(r.heading), 0, Math.sin(r.heading)), right = V(-f.z, 0, f.x), vel = r.flow3(V()), v = vel.clone(), u = vel.clone(), w = V(); let hold = 0.12; if (h.pen) r.shove(h.n.x * h.pen, h.n.z * h.pen);
    const type = h.back ? 'back' : h.kind === 'road' || h.kind === 'kerb' ? 'lowside' : h.front > 0.6 ? 'over' : h.kind === 'wall' && h.vt > h.vn * 3.2 ? 'lowside' : 'thrown', away = -h.side;
    // the bodies do the work; these are only the first push of the hit
    if (type === 'over') { v.addScaledVector(h.n, h.vn * 0.9); u.addScaledVector(h.n, h.vn * 0.12); u.y += clamp(1.9 + h.vn * 0.12, 2, 3.1); const sway = r.st.lat < 0 ? 1 : -1; /* towards the open road, not the pavement */ v.addScaledVector(right, sway * 0.7); u.addScaledVector(right, sway * (0.5 + Math.random() * 0.5)); v.y += 0.6; w.addScaledVector(right, -clamp(2.0 + h.vn * 0.2, 2.2, 3.9)); w.addScaledVector(f, sway * (0.5 + Math.random())); w.y -= sway * 0.8; hold = 0.04; }
    if (type === 'thrown') { v.addScaledVector(h.n, h.vn * 1.25 + 0.5); u.addScaledVector(h.n, h.vn * 0.8 + 0.4); u.y += clamp(0.9 + h.vn * 0.14, 1, 2.4); v.y += 0.5; w.addScaledVector(f, away * (2.2 + h.vn * 0.18)); w.y += h.side * (h.part === 'rear' ? -1 : 1) * 1.1; hold = 0.1; }
    if (type === 'back') { v.multiplyScalar(0.96); v.y += 0.3; u.multiplyScalar(0.84); u.y += 0.5; const sway = Math.random() < 0.5 ? -1 : 1; w.addScaledVector(right, 1.7 + Math.max(0, h.turn)); w.addScaledVector(f, sway * 0.9); w.y += sway * 0.5; u.addScaledVector(right, sway * 0.4); hold = 0.03; }
    if (type === 'lowside') { v.addScaledVector(h.n, h.n.y ? 0 : h.vn * 1.2); u.addScaledVector(h.n, h.n.y ? 0 : h.vn * 1.1); w.addScaledVector(f, away * (3.2 + Math.max(0, -away * r.leanTotal) * 5)); w.y += away * -(1.1 + Math.max(0, -away * r.st.heading) * 3); hold = 0.3; if (h.n.y === 0) { r.st.lean = r.cornerLean = r.wob = 0; if (!r.loose) r.st.heading *= 0.3; r.shove(h.n.x * 0.12, h.n.z * 0.12); /* the kerb has stood the bike up */ } }
    seat(this.sim, this.matrix(), v, w, u); for (const g of this.sim.grips) g.until = hold * (g === this.sim.grips[0] ? 1 : 0.8); this.sim.slip = type === 'lowside' ? 0.75 : type === 'thrown' ? 0.3 : 0; if (Math.hypot(r.pos.x - this.standAt.x, r.pos.z - this.standAt.z) > 12) { this.stand = this.world.standing(r.pos, 45); this.standAt.copy(r.pos); }
    Object.assign(this, { falling: true, phase: 'fall', type, T: 0, simT: 0, scale: 1, scrape: 0, slide: 0, spin: r.wheelAngle, spinV: r.v / WHEEL.radius, fork: 0, forkTo: (Math.random() < 0.5 ? -1 : 1) * 0.5, last: { ...h, type }, shown: false, done: false, noise: 0 }); this.count.fall++;
    this.fx.spark(h.at, h.t.clone().multiplyScalar(0.4), h.n, 24 + h.vn * 2 | 0, 1); for (let i = 0; i < 4; i++) this.fx.puff(h.at, h.t, 0.4, 0.3); this.sound?.crash?.(type, clamp((h.vn + h.vt * 0.2) / 14, 0.3, 1)); this.traffic.bump?.(); this.traffic.onBump?.(h.car); if (h.car) this.traffic.struck(h.car, h.n, clamp(h.vn / 9, 0.35, 1.3), true);
    r.throttle = 0; r.st.shake = 1; this.film(vel, h);
  }
  /** where to look from: the free side with the best view of the road ahead of the fall */
  film(vel, h) {
    const c = this.cam, cam = this.rig.camera, head = this.sim.rider.head, bike = this.sim.bike, go = Math.hypot(vel.x, vel.z) > 1 ? Math.atan2(vel.z, vel.x) : this.ride.heading; c.eye.copy(cam.position); c.off = V(0, 0.07, 0.52).applyQuaternion(this.tq ? this.tq.set(bike.qx, bike.qy, bike.qz, bike.qw) : new THREE.Quaternion()); c.ev.set(vel.x * 0.45, 0.9, vel.z * 0.45); void head; c.q0.copy(cam.quaternion); c.fov0 = cam.fov; c.pull = 1; c.a.set(bike.x, bike.y + 0.2, bike.z); c.p.copy(cam.position); c.look.copy(c.a);
    this.folk = this.world.people(bike, 40); this.sim.solids = this.stand.concat(this.folk, (this.traffic.bodies ?? this.traffic.cars).filter(c => c.solid && Math.hypot(c.x - bike.x, c.z - bike.z) < 40).map(c => c.solid)); this.people = this.world.people(bike, 14); this.peopleT = 0; this.world.solids = this.sim.solids.concat(this.people); c.go = go; c.not = h.car && this.type !== 'over' ? h.side : 0; c.vel = vel.clone(); c.ang = c.goal = go + Math.PI * 0.8; c.turn = 0; c.blind = 0; c.plan = 3; // the best view is worked out a frame or two later, while we still look through the rider's eyes
  }
  /** tries views round the fall and takes the one that sees it best, now and a moment later */
  angle(vel, times) {
    const c = this.cam, from = (this.f1 ??= V()), to = (this.f2 ??= V()), left = Math.sign(this.ride.st.lat) || 1; let best = null; for (const [a, like, d, h] of [[125, 1, 4.6, 1.35], [150, 0.85, 4.4, 1.6], [95, 0.8, 4.6, 1.35], [140, 0.72, 4, 2.3], [55, 0.6, 4.4, 1.5]]) for (const sg of [-1, 1]) {
      const ang = c.go + sg * a * Math.PI / 180; let clear = 0; for (const t of times) { from.set(c.a.x + vel.x * t, c.a.y + 0.35 + vel.y * t, c.a.z + vel.z * t); to.set(from.x + Math.cos(ang) * d, from.y + h - 0.35, from.z + Math.sin(ang) * d); clear += this.world.cast(from, to); } const score = like * 0.5 + clear / times.length * 3.4 + (sg * left < 0 ? 0.2 : 0) - (sg === c.not ? 2.4 : 0); if (!best || score > best.score) best = { score, ang, d, h, sg }; } return best;
  }
  /** real seconds in, how fast the world runs out */
  rate(dt) {
    if (this.phase === 'fall' || this.phase === 'dark') { this.T += dt; this.dt += dt; const T = this.T; this.scale = T < 0.06 ? 0.42 : T < 1.5 ? 0.3 + 0.45 * smoothstep(0.06, 0.12, T) * (1 - smoothstep(0.14, 0.3, T)) : 0.3 + 0.7 * smoothstep(1.5, 2.3, T); if (this.phase === 'fall' && ((T > 3 && (this.sim.speed < 1.1 || this.sim.asleep)) || T > 5)) this.end(); if (this.phase === 'dark') this.dark(dt); return this.scale; }
    if (this.phase === 'light') { this.dark(dt); } return 1;
  }
  skip() { if (this.phase === 'fall' && this.T > 0.8) this.end(); }
  end() { this.phase = 'dark'; this.F = 0; }
  dark(dt) { const u = typeof window !== 'undefined' ? window.__game?.post?.final.uniforms.fade : null; this.F += dt; if (this.phase === 'dark') { if (u) u.value = 1 - smoothstep(0, 0.45, this.F); if (this.F > 0.5) this.recover(); } else { if (u) u.value = smoothstep(0.05, 0.8, this.F); if (this.F > 0.85) { if (u) u.value = 1; this.phase = null; } } }
  /** people on the pavement stop or step back from a rider who lies there (city/life.js) */
  room(at) { const u = (this.city ??= this.ctx.scene.getObjectByName('city'))?.userData; if (!u) return; if (at) { u.keepClear ??= { x: 0, z: 0, r: 3.5 }; u.keepClear.x = at.x; u.keepClear.z = at.z; u.keepClear.r = at.r ?? 3.5; } else u.keepClear = null; }
  /** a front wheel in the air: people near by look, a child may wave (city/life.js) */
  cheer(on) { const u = (this.city ??= this.ctx.scene.getObjectByName('city'))?.userData; if (!u) return; const p = this.ride.pos; if (on) { u.cheer ??= { x: 0, z: 0 }; u.cheer.x = p.x; u.cheer.z = p.z; } else if (u.cheer) u.cheer = null; }
  /** back on the bike at the kerb, with a clear lane */
  recover() {
    const r = this.ride; this.room(null); this.falling = false; this.phase = 'light'; this.F = 0; this.blocks.length = 0; this.fx.clear(); this.rig.bike.suit.visible = this.rig.bike.gloves.visible = true; this.rig.bike.loosen(false); r.stand(); this.edgeAt.s = -99; const E = this.edges(); r.lat = r.dir > 0 ? Math.max(-E.L.at + 0.55, -r.road.w / 2 + 0.75) : Math.min(E.R.at - 0.55, r.road.w / 2 - 0.75); /* the left side of the way he goes */ r.touching = 0; this.lift = 1; r.lift = -0.95; r.place(); this.traffic.clear(r); this.rig.sync(true); this.sound?.hush?.(false); this.sound?.scrape?.(0);
  }
  /** the rider was moved elsewhere (turn around) in the middle of a fall */
  cancel() { if (this.phase) { const u = typeof window !== 'undefined' ? window.__game?.post?.final.uniforms.fade : null; if (u) u.value = 1; /* never leave the picture dark */ this.phase = null; } if (!this.falling) return; this.room(null); this.falling = false; this.phase = null; this.blocks.length = 0; this.fx.clear(); const b = this.rig.bike; b.suit.visible = b.gloves.visible = true; b.loosen(false); this.rig.sync(true); this.sound?.hush?.(false); this.sound?.scrape?.(0); }
  /** the first second after a fall: the bike comes up from its side */
  rise(dt, input) { this.lift = Math.max(0, this.lift - dt / 1.7); const k = this.lift, e = k * k * (3 - 2 * k); this.ride.lift = -0.95 * e; return k > 0.25 ? { steer: 0, throttle: 0, brake: 1 } : input; }

  tick(dt) {
    const S = this.sim, r = this.ride, t = this.traffic; this.simT += dt; S.tone = 1 - smoothstep(0.12, 0.6, S.t); if (Math.hypot(S.bike.x - this.standAt.x, S.bike.z - this.standAt.z) > 25) { this.standAt.set(S.bike.x, 0, S.bike.z); this.stand = this.world.standing(this.standAt, 45); }
    S.solids = this.stand.concat(this.folk, (t.bodies ?? t.cars).filter(c => c.solid && Math.hypot(c.x - S.bike.x, c.z - S.bike.z) < 40).map(c => c.solid)); if (this.T - this.peopleT > 0.3) { this.peopleT = this.T; this.people = this.world.people(S.bike, 14); } this.world.solids = S.solids.concat(this.people); const p = r.here(this.pp ??= {}); S.floor = (x, z) => p.y + ((x - p.x) * p.dx + (z - p.z) * p.dz) * p.grade - 0.6;
    S.rail = r.loose ? null : this.world.rail(r.at, r.frame.P); S.step(dt); this.spinV *= 1 - dt * 0.35; this.spin += this.spinV * dt; this.fork += (this.forkTo - this.fork) * Math.min(1, dt * 5);
    // the ride's own place follows the rider, so ground, shadows and traffic stay with the fall
    const c = S.rider.pelvis; Object.assign(p, r.trail(c.x, c.z)); r.st.v = Math.min(H_MAX, Math.hypot(S.bike.vx, S.bike.vz)); r.pos.set(c.x, p.y, c.z); r.st.lean = r.st.latVel = 0; r.cornerLean = 0; r.st.shake = Math.max(0, r.st.shake - dt * 2);
    this.blocks.length = 0; for (const b of [S.bike, c, S.rider.head]) this.blocks.push(b); this.room(c); this.effects(dt);
  }
  effects(dt) {
    let slide = 0, soft = 0; const f = this.fx, S = this.sim; for (const h of S.hits) {
      const metal = h.kind === 'metal', t = { x: h.tx, y: h.ty, z: h.tz }, up = h.ny > 0.6; if (h.in > 1.4 && this.noise <= 0) { this.noise = 0.07; this.sound?.thud?.(clamp(h.in / 7, 0.1, 1), h.bike ? 'metal' : 'body'); if (up) f.puff(h, t, h.bike ? 0.5 : 0.42, clamp(h.in * 0.05, 0.08, 0.34)); if (metal) f.spark(h, t, { x: h.nx, y: h.ny, z: h.nz }, 5 + h.in | 0, 0.8); }
      if (h.v > 1.4) { if (h.bike) slide = Math.max(slide, h.v); else soft = Math.max(soft, h.v); if (metal && Math.random() < dt * 5 * Math.min(h.v, 12)) f.spark(h, t, { x: h.nx, y: h.ny, z: h.nz }, 1 + Math.random() * 2 | 0, 0.45); if (up && Math.random() < dt * 1.7 * Math.min(h.v, 9)) f.puff(h, t, h.bike ? 0.36 : 0.3, 0.13); }
    } this.noise -= dt; for (const [k, b] of [['ma', S.bike.balls.find(q => q.kind === 'metal' && q.l[0] < 0 && q.l[1] < -0.25)], ['mb', S.bike.balls.find(q => q.kind === 'metal' && q.l[0] > 0 && q.l[1] < -0.25)]]) { const h = S.hits.find(q => q.bike && q.kind === 'metal' && q.ny > 0.7 && q.v > 1.4 && Math.hypot(q.x - b.c[0], q.z - b.c[2]) < 0.1); if (!h) { this[k] = null; continue; } if (!this[k]) this[k] = { x: h.x, y: h.y, z: h.z }; else if (Math.hypot(h.x - this[k].x, h.z - this[k].z) > 0.35) { f.mark(this[k], h, 0.035, 0.42, 0.34); this[k] = { x: h.x, y: h.y, z: h.z }; } }
    this.slide = Math.max(slide, this.slide - dt * 30); this.sound?.scrape?.(clamp(this.slide / 14, 0, 1) * 0.9, clamp(soft / 12, 0, 1));
  }
  /** places bike, limbs and camera between the last two steps */
  draw(a) {
    const S = this.sim, B = this.rig.bike, dt = this.dt; this.dt = 0; const p = (this.tp ??= V()), q = (this.tq ??= new THREE.Quaternion()), q2 = (this.tr ??= new THREE.Quaternion()), l = (this.tl ??= V()); const at = b => { const o = b.old; p.set(o[0] + (b.x - o[0]) * a, o[1] + (b.y - o[1]) * a, o[2] + (b.z - o[2]) * a); q.set(o[3], o[4], o[5], o[6]).slerp(q2.set(b.qx, b.qy, b.qz, b.qw), a); };
    if (!this.shown) { this.shown = true; B.loosen(true); B.rider.position.set(0, 0, 0); B.rider.quaternion.identity(); this.sound?.hush?.(true); }
    at(S.bike); B.root.quaternion.copy(q); B.root.position.copy(p).sub(l.set(...S.bike.com).applyQuaternion(q)); this.bikeAt = (this.bikeAt ??= V()).copy(p); B.steer(this.fork); B.spin(this.spin);
    const chest = (this.chestAt ??= V()), head = (this.headAt ??= V()); B.bones.forEach(b => { const k = S.rider[b.name]; at(k); b.quaternion.copy(q); b.position.copy(p).add(l.set(...k.start).applyQuaternion(q)); if (b.name === 'chest') chest.copy(p); if (b.name === 'head') head.copy(p); });
    this.shot(dt, chest, head);
  }
  shot(dt, chest, head) {
    const c = this.cam, cam = this.rig.camera, T = this.T, sd = dt * this.scale, tgt = (this.t1 ??= V()), want = (this.t2 ??= V()); if (!this.falling) return;
    // still in the rider's head for a moment, then left behind as the body flies on
    if (T < 0.13) c.eye.lerp(want.copy(head).add(c.off), 1 - Math.exp(-dt * 30)); else { const k = Math.exp(-sd * 5); c.ev.multiplyScalar(k); c.eye.addScaledVector(c.ev, sd); }
    if (c.plan && --c.plan === 0) { const b = this.angle(c.vel, [0, 0.3, 0.8]); c.ang = c.goal = b.ang; c.d = c.d1 = b.d; c.h = c.h1 = b.h; c.turn = b.sg; }
    const apart = Math.min(1, 2.6 / Math.max(0.1, chest.distanceTo(this.bikeAt))); tgt.copy(chest).lerp(this.bikeAt, 0.34 * apart); c.a.lerp(tgt, 1 - Math.exp(-dt * 11)); { let g = c.goal - c.ang; g -= 2 * Math.PI * Math.round(g / (2 * Math.PI)); const k = 1 - Math.exp(-dt * 2.2); c.ang += g * k; c.goal += c.turn * dt * 0.09; c.d += (c.d1 - c.d) * k; c.h += (c.h1 - c.h) * k; } const d = c.d + 0.5 * (1 - apart); want.set(c.a.x + Math.cos(c.ang) * d, c.a.y + c.h - 0.3, c.a.z + Math.sin(c.ang) * d);
    const s = smoothstep(0.055, 0.8, T); c.p.copy(c.eye).lerp(want, s); this.keepOut(c, dt); c.look.lerp(tgt, 1 - Math.exp(-dt * 13)); const turn = smoothstep(0.08, 0.8, T), m = (this.mm ??= new THREE.Matrix4()); m.lookAt(c.p, c.look, UP); c.q1.setFromRotationMatrix(m); cam.position.copy(c.p); cam.quaternion.copy(c.q0).slerp(c.q1, turn);
    const j = Math.exp(-T * 6) * 0.03; cam.rotateX(Math.sin(T * 71) * j); cam.rotateZ(Math.sin(T * 53 + 1) * j * 1.4); cam.fov = c.fov0 + (47 - c.fov0) * smoothstep(0.1, 1.3, T); if (cam.aspect < 1.2) cam.fov = Math.min(80, cam.fov * (1.2 / cam.aspect) ** 0.45);
    this.rig.bike.suit.visible = c.p.distanceTo(head) > (T < 0.24 ? 1.9 : T < 1.2 ? 0.95 : 0.38); this.rig.bike.gloves.visible = T < 0.12 || this.rig.bike.suit.visible; cam.updateProjectionMatrix(); cam.updateMatrixWorld(); this.rig.bike.sleeves?.(this.rig.bike.suit.visible ? null : cam); const e = cam.matrixWorld.elements; this.ride.heading = Math.atan2(-e[10], -e[8]);
  }
  /** the camera never enters a wall, a car or the ground */
  keepOut(c, dt) {
    const W = this.world, from = (this.kf ??= V()).set(c.a.x, c.a.y + 0.45, c.a.z), len = from.distanceTo(c.p), t = W.cast(from, c.p), ok = t >= 1 ? 1 : clamp(t - 0.35 / Math.max(len, 0.4), 0.12, 1); c.pull = Math.min(ok, c.pull + dt * 0.7); c.blind = ok < 0.62 ? c.blind + dt : 0; if (c.blind > 0.22 && this.T > 0.8) { c.blind = -0.6; const b = this.angle(UP.clone().set(0, 0, 0), [0]); c.goal = b.ang; c.d1 = b.d; c.h1 = b.h; c.turn = b.sg; } if (c.pull < 1) c.p.lerpVectors(from, c.p, c.pull); const o = [0, 0, 0], out = (this.ko ??= { t: [], i: [], n: 0 });
    for (let k = 0; k < 4; k++) { let moved = false; if (this.T > 0.15) { const d = this.sim.bikeSolid.at(c.p.x, c.p.y, c.p.z, o); if (d < 0.55) { const q = (0.55 - d) * smoothstep(0.15, 0.5, this.T); c.p.x += o[0] * q; c.p.y += Math.abs(o[1]) * q; c.p.z += o[2] * q; } } for (const s of W.solids) { const d = s.at(c.p.x, c.p.y, c.p.z, o); if (d < 0.38) { c.p.x += o[0] * (0.38 - d); c.p.y += Math.max(0, o[1]) * (0.38 - d); c.p.z += o[2] * (0.38 - d); moved = true; } } W.find(c.p.x - 0.4, c.p.y - 0.4, c.p.z - 0.4, c.p.x + 0.4, c.p.y + 0.4, c.p.z + 0.4, out); for (let i = 0; i < out.n; i++) { nearest(out.t[i], out.i[i], c.p.x, c.p.y, c.p.z, o); const x = c.p.x - o[0], y = c.p.y - o[1], z = c.p.z - o[2], d = Math.hypot(x, y, z); if (d < 0.34 && d > 1e-5) { const q = (0.34 - d) / d; c.p.x += x * q; c.p.y += y * q; c.p.z += z * q; moved = true; } } if (!moved) break; }
    const p = this.ride.here(this.pp ??= {}), g = p.y + ((c.p.x - p.x) * p.dx + (c.p.z - p.z) * p.dz) * p.grade + 0.3; if (c.p.y < g) c.p.y = g;
  }
  /** soft shade under what lies on the road */
  shade(lay) { const y = this.ride.pos.y, S = this.sim, b = S.bike, q = 1 - clamp((b.y - y - 0.3) / 1.4, 0, 0.8), c = S.rider.chest, k = 1 - clamp((c.y - y - 0.2) / 1.6, 0, 0.8); const q0 = b.y - y < 0.72, k0 = c.y - y < 0.55; const up = [0, 0, -1], o = [0, 0, 0]; b.turn(up, o); if (q0) lay(b.x, y, b.z, 0, Math.atan2(o[0], o[2]), 0.9 * q, 2 * q); if (k0) lay((c.x + S.rider.pelvis.x) / 2, y, (c.z + S.rider.pelvis.z) / 2, 0, Math.atan2(c.x - S.rider.pelvis.x, c.z - S.rider.pelvis.z), 0.7 * k, 1.5 * k); }
  update(dt) { if (!this.falling && this.rig && Math.hypot(this.ride.pos.x - this.standAt.x, this.ride.pos.z - this.standAt.z) > 10) { this.stand = this.world.standing(this.ride.pos, 45); this.standAt.copy(this.ride.pos); } this.world.work(this.falling ? 1.5 : !this.world.helper && this.world.waiting(50) ? 1.6 : 0.6);  if (this.fx.warm && this.rig) this.rig.bike.warm(this.fx.warm > 1); this.fx.update(this.falling ? dt * this.scale : dt, this.rig ? this.rig.camera : this.ctx.camera); if (!this.falling) this.sound?.scrape?.(this.scrape * 0.7, 0); }
}
const H_MAX = 37;
