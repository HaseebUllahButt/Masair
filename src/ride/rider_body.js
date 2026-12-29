// A small body solver (position based, after Mueller et al. 2020) and the two things it moves: the bike
// as one heavy body, and the rider as 15 jointed parts. Units: metres, kilograms, seconds.
// Everything starts in "bike space": -z is forward, the origin is on the ground between the wheels.
import * as THREE from 'three';
import { JOINTS, BIKE_BALLS, BODY_BALLS, WHEEL } from '../models/hero.js';
import { Shape, Solid, nearest, crosses } from './solids.js';

const D = Math.PI / 180, V = (x, y, z) => new THREE.Vector3(x, y, z), clamp = (x, a, b) => (x < a ? a : x > b ? b : x);
const o3 = new Float64Array(3), w3 = new Float64Array(3), a3 = new Float64Array(3), b3 = new Float64Array(3), e3 = new Float64Array(3);

export class Body {
  constructor(name, m, inertia, com) {
    // Field by field: after one bulk copy the browser keeps a body as a table and searches it at every read.
    this.name = name; this.im = 1 / m; this.ii = 1 / inertia; this.com = com; this.x = 0; this.y = 0; this.z = 0; this.qx = 0; this.qy = 0; this.qz = 0; this.qw = 1; this.vx = 0; this.vy = 0; this.vz = 0; this.wx = 0; this.wy = 0; this.wz = 0;
    this.px = 0; this.py = 0; this.pz = 0; this.rx = 0; this.ry = 0; this.rz = 0; this.rw = 1; this.near = { t: [], i: [], n: 0 }; this.box = new Float64Array(384); this.close = []; this.balls = []; this.rad = 0.1; this.touch = 0;
    this.old = new Float64Array(7); this.now = new Float64Array(7);
  }
  /** contact ball at a point of bike space */
  ball(p, r, mu, kind) { const l = [p[0] - this.com[0], p[1] - this.com[1], p[2] - this.com[2]]; this.balls.push({ l, r, mu, kind, c: new Float64Array(3), slack: 0, axle: false }); this.rad = Math.max(this.rad, Math.hypot(...l) + r); return this.balls.at(-1); }
  turn(l, o) { const { qx, qy, qz, qw } = this, x = l[0], y = l[1], z = l[2], tx = 2 * (qy * z - qz * y), ty = 2 * (qz * x - qx * z), tz = 2 * (qx * y - qy * x); o[0] = x + qw * tx + qy * tz - qz * ty; o[1] = y + qw * ty + qz * tx - qx * tz; o[2] = z + qw * tz + qx * ty - qy * tx; return o; }
  spin(x, y, z) { const { qx, qy, qz, qw } = this; const a = qx + 0.5 * (x * qw + y * qz - z * qy), b = qy + 0.5 * (y * qw + z * qx - x * qz), c = qz + 0.5 * (z * qw + x * qy - y * qx), d = qw - 0.5 * (x * qx + y * qy + z * qz), l = 1 / Math.hypot(a, b, c, d); this.qx = a * l; this.qy = b * l; this.qz = c * l; this.qw = d * l; }
  save(o) { o[0] = this.x; o[1] = this.y; o[2] = this.z; o[3] = this.qx; o[4] = this.qy; o[5] = this.qz; o[6] = this.qw; }
}
/** push a along n and b against it until they have moved apart by C; r = arms from the centres */
function push(a, ra, b, rb, nx, ny, nz, C, soft = 0) {
  const ax = ra[1] * nz - ra[2] * ny, ay = ra[2] * nx - ra[0] * nz, az = ra[0] * ny - ra[1] * nx, wa = a.im + a.ii * (ax * ax + ay * ay + az * az); let wb = 0, bx = 0, by = 0, bz = 0;
  if (b) { bx = rb[1] * nz - rb[2] * ny; by = rb[2] * nx - rb[0] * nz; bz = rb[0] * ny - rb[1] * nx; wb = b.im + b.ii * (bx * bx + by * by + bz * bz); }
  const l = C / (wa + wb + soft), la = l * a.im, ka = l * a.ii; a.x += nx * la; a.y += ny * la; a.z += nz * la; a.spin(ax * ka, ay * ka, az * ka);
  if (b) { const lb = -l * b.im, kb = -l * b.ii; b.x += nx * lb; b.y += ny * lb; b.z += nz * lb; b.spin(bx * kb, by * kb, bz * kb); } return l;
}
/** turn a by +angle and b by -angle round an axis, shared by how heavy they are */
function twist(a, b, x, y, z, angle, soft = 0) { const s = angle / (a.ii + b.ii + soft), k = s * a.ii, j = -s * b.ii; a.spin(x * k, y * k, z * k); b.spin(x * j, y * j, z * j); }

/** the box round each triangle near part b, for touchAll */
function boxes(b) {
  const { t, i, n } = b.near; if (b.box.length < n * 6) b.box = new Float64Array(n * 9); const B = b.box;
  for (let k = 0, q = 0; k < n; k++, q += 6) { const T = t[k], o = i[k]; for (let a = 0; a < 3; a++) { const u = T[o + a], v = T[o + 3 + a], w = T[o + 6 + a]; B[q + a] = Math.min(u, v, w); B[q + 3 + a] = Math.max(u, v, w); } }
}

export class Sim {
  constructor(world) { this.world = world; this.bodies = []; this.joints = []; this.grips = []; this.pairs = []; this.hits = []; this.contacts = []; this.nc = 0; this.solids = []; this.t = 0; this.quiet = 0; this.asleep = false; this.floor = null; this.rail = null; this.tone = 1; this.slip = 0; }
  /** one game step of dt seconds; the solids stand where they are at its start and move on at their own speed */
  step(dt) {
    for (const b of this.bodies) b.save(b.old); this.hits.length = 0; if (this.asleep) return; if (dt > 0.04) dt = 0.04; /* a late picture: the fall runs a little slower. A longer step would make the next picture later still */ const n = Math.max(1, Math.ceil(dt * 480)), h = dt / n;
    for (const b of this.bodies) { const R = b.rad + 0.12 + Math.hypot(b.vx, b.vy, b.vz) * dt * 1.6; if (this.world) this.world.find(b.x - R, b.y - R, b.z - R, b.x + R, b.y + R, b.z + R, b.near); else b.near.n = 0; boxes(b); }
    const c = this.bodies[0]; this.close = this.solids.filter(s => (s.shape ? Math.hypot(s.e[9] - c.x, s.e[11] - c.z) < s.shape.r + 14 : Math.hypot(s.x - c.x, s.z - c.z) < 14));
    // of the solid things each part only asks those that it can reach in this step
    for (const b of this.bodies) { const R = b.rad + 1.6 + Math.hypot(b.vx, b.vy, b.vz) * dt * 2; b.close.length = 0; for (const s of this.close) { const e = s.e, x = (s.shape ? e[9] : s.x) - b.x, z = (s.shape ? e[11] : s.z) - b.z, d = R + (s.shape ? s.shape.r + 0.6 : s.r) + Math.hypot(s.vx, s.vz) * dt; if (x * x + z * z < d * d) b.close.push(s); } }
    for (let i = 0; i < n; i++) this.sub(h, (i + 1) / n * dt); this.t += dt;
    let fast = 0, touch = 0; for (const b of this.bodies) { fast = Math.max(fast, Math.hypot(b.vx, b.vy, b.vz), b.im > 1 / 3 ? 0 : Math.hypot(b.wx, b.wy, b.wz) * 0.25); touch += b.touch; b.touch = 0; } this.speed = fast; this.quiet = fast < 0.12 && touch > 2 ? this.quiet + dt : 0; if (this.quiet > 0.35 || this.t > 7) { this.asleep = true; for (const b of this.bodies) b.vx = b.vy = b.vz = b.wx = b.wy = b.wz = 0; }
  }
  sub(h, late) {
    const B = this.bodies; this.nc = 0; const tired = clamp((this.t - 2.6) / 2, 0, 1);
    for (const b of B) {
      for (const s of b.balls) { b.turn(s.l, s.c); s.c[0] += b.x; s.c[1] += b.y; s.c[2] += b.z; }
      b.px = b.x; b.py = b.y; b.pz = b.z; b.rx = b.qx; b.ry = b.qy; b.rz = b.qz; b.rw = b.qw; const k = 1 - 0.02 * h, w = 1 - (0.35 + tired * 5) * h;
      b.vx *= k; b.vz *= k; b.vy = b.vy * k - 9.81 * h; b.wx *= w; b.wy *= w; b.wz *= w; const W = Math.hypot(b.wx, b.wy, b.wz); if (W > 28) { const q = 28 / W; b.wx *= q; b.wy *= q; b.wz *= q; }
      b.ux = b.vx; b.uy = b.vy; b.uz = b.vz; b.sx = b.wx; b.sy = b.wy; b.sz = b.wz; b.x += b.vx * h; b.y += b.vy * h; b.z += b.vz * h; b.spin(b.wx * h, b.wy * h, b.wz * h);
    }
    if (this.bikeSolid) this.moveBike();
    for (const j of this.joints) this.joint(j, h); for (const g of this.grips) if (g.on) this.grip(g, h); this.bump(); for (const j of this.joints) this.pin(j, 0.6); for (const b of B) this.touchAll(b, h, late);
    for (const b of B) { b.vx = (b.x - b.px) / h; b.vy = (b.y - b.py) / h; b.vz = (b.z - b.pz) / h; const s = 2 / h; let x = (b.qw * -b.rx + b.qx * b.rw - b.qy * b.rz + b.qz * b.ry) * s, y = (b.qw * -b.ry + b.qx * b.rz + b.qy * b.rw - b.qz * b.rx) * s, z = (b.qw * -b.rz - b.qx * b.ry + b.qy * b.rx + b.qz * b.rw) * s; if (b.qw * b.rw + b.qx * b.rx + b.qy * b.ry + b.qz * b.rz < 0) { x = -x; y = -y; z = -z; } b.wx = x; b.wy = y; b.wz = z; }
    this.rub(h);
    if (this.t > 0.3) { const cap = this.t < 0.7 ? 2.6 : 1.7; for (const b of B) if (b.vy > cap && (b === this.bike || b.im < 0.2)) b.vy = cap; } // heavy things do not leap off a kerb
    // joints take the swing out of the limbs, as muscles do
    for (const j of this.joints) { const { a, b } = j, k = Math.min(1, (j.damp + tired * 12) * h), s = k / (a.ii + b.ii), x = (a.wx - b.wx) * s, y = (a.wy - b.wy) * s, z = (a.wz - b.wz) * s; a.wx -= x * a.ii; a.wy -= y * a.ii; a.wz -= z * a.ii; b.wx += x * b.ii; b.wy += y * b.ii; b.wz += z * b.ii; }
  }
  moveBike() { const b = this.bike, e = this.bikeSolid.e, { qx: x, qy: y, qz: z, qw: w } = b; e[0] = 1 - 2 * (y * y + z * z); e[1] = 2 * (x * y + z * w); e[2] = 2 * (x * z - y * w); e[3] = 2 * (x * y - z * w); e[4] = 1 - 2 * (x * x + z * z); e[5] = 2 * (y * z + x * w); e[6] = 2 * (x * z + y * w); e[7] = 2 * (y * z - x * w); e[8] = 1 - 2 * (x * x + y * y); b.turn(b.com, a3); e[9] = b.x - a3[0]; e[10] = b.y - a3[1]; e[11] = b.z - a3[2]; }
  pin(j, part = 1) { const { a, b } = j; a.turn(j.la, a3); b.turn(j.lb, b3); const x = a.x + a3[0] - b.x - b3[0], y = a.y + a3[1] - b.y - b3[1], z = a.z + a3[2] - b.z - b3[2], d = Math.hypot(x, y, z); if (d > 1e-7) push(b, b3, a, a3, x / d, y / d, z / d, d * part); }
  joint(j, h) {
    this.pin(j); const { a, b } = j; // a = parent, b = child; the turn of b seen from a, zero in the riding pose
    let x = a.qw * b.qx - a.qx * b.qw - a.qy * b.qz + a.qz * b.qy, y = a.qw * b.qy + a.qx * b.qz - a.qy * b.qw - a.qz * b.qx, z = a.qw * b.qz - a.qx * b.qy + a.qy * b.qx - a.qz * b.qw, w = a.qw * b.qw + a.qx * b.qx + a.qy * b.qy + a.qz * b.qz; if (w < 0) { x = -x; y = -y; z = -z; w = -w; }
    const T = j.axis, tw = 2 * Math.atan2(x * T[0] + y * T[1] + z * T[2], w);
    if (j.hinge) { a.turn(T, a3); b.turn(T, b3); const cx = b3[1] * a3[2] - b3[2] * a3[1], cy = b3[2] * a3[0] - b3[0] * a3[2], cz = b3[0] * a3[1] - b3[1] * a3[0], s = Math.hypot(cx, cy, cz); if (s > 1e-6) twist(b, a, cx / s, cy / s, cz / s, Math.asin(Math.min(1, s)) * 0.8); }
    else { a.turn(j.mid, a3); b.turn(T, b3); const c = clamp(a3[0] * b3[0] + a3[1] * b3[1] + a3[2] * b3[2], -1, 1), ang = Math.acos(c); if (ang > j.cone) { const cx = b3[1] * a3[2] - b3[2] * a3[1], cy = b3[2] * a3[0] - b3[0] * a3[2], cz = b3[0] * a3[1] - b3[1] * a3[0], s = Math.hypot(cx, cy, cz); if (s > 1e-6) twist(b, a, cx / s, cy / s, cz / s, Math.min(0.3, ang - j.cone) * 0.7); } }
    const over = tw < j.lo ? j.lo - tw : tw > j.hi ? j.hi - tw : 0; if (over) { b.turn(T, b3); twist(b, a, b3[0], b3[1], b3[2], clamp(over, -0.3, 0.3) * 0.7); }
    // muscle: holds the pose at first, then only a loose lying shape
    const f = this.tone, k = j.hold * f + j.loose * (1 - f); if (k > 0) { const q = f > 0.5 ? null : j.rest, tx = q ? q.x : 0, ty = q ? q.y : 0, tz = q ? q.z : 0, tq = q ? q.w : 1; let ex = -w * tx + x * tq - y * tz + z * ty, ey = -w * ty + x * tz + y * tq - z * tx, ez = -w * tz - x * ty + y * tx + z * tq; const ew = w * tq + x * tx + y * ty + z * tz, s = Math.hypot(ex, ey, ez); if (s > 1e-4) { e3[0] = ex / s; e3[1] = ey / s; e3[2] = ez / s; a.turn(e3, a3); const ang = 2 * Math.atan2(s, Math.abs(ew)) * (ew < 0 ? -1 : 1); twist(b, a, a3[0], a3[1], a3[2], -clamp(ang, -1, 1), 1 / (k * h * h)); } }
  }
  grip(g, h) { const a = g.a, b = this.bike; a.turn(g.la, a3); b.turn(g.lb, b3); const x = b.x + b3[0] - a.x - a3[0], y = b.y + b3[1] - a.y - a3[1], z = b.z + b3[2] - a.z - a3[2], d = Math.hypot(x, y, z); if (this.t > g.until || d > 0.07) { g.on = false; return; } if (d > 1e-7) push(a, a3, b, b3, x / d, y / d, z / d, d, 1 / (60000 * h * h)); }
  /** the rider's own parts do not go through each other */
  bump() { for (const p of this.pairs) { const [a, i, b, j] = p, s = a.balls[i], t = b.balls[j]; a.turn(s.l, a3); b.turn(t.l, b3); const x = a.x + a3[0] - b.x - b3[0], y = a.y + a3[1] - b.y - b3[1], z = a.z + a3[2] - b.z - b3[2], d = Math.hypot(x, y, z) || 1, R = p[4]; if (d < R) push(a, a3, b, b3, x / d, y / d, z / d, (R - d) * 0.5); } }
  note(b, s, other, nx, ny, nz, l, fx, fy, fz) { let c = this.contacts[this.nc]; if (!c) c = this.contacts[this.nc] = { r: new Float64Array(3), f: new Float64Array(3) }; this.nc++; c.b = b; c.s = s; c.o = other; c.nx = nx; c.ny = ny; c.nz = nz; c.l = l; c.r.set(a3); if (fx !== undefined) { c.f[0] = fx; c.f[1] = fy; c.f[2] = fz; } b.touch++; }
  /** a ball (s) of part b lies C deep in something: out along the normal */
  out(b, s, nx, ny, nz, C, o) { const q = Math.min(C, 0.25), l = push(b, a3, null, null, nx, ny, nz, q), ex = q - 0.008; if (ex > 0) { b.px += nx * ex; b.py += ny * ex; b.pz += nz * ex; } this.note(b, s, o, nx, ny, nz, l); b.turn(s.l, a3); }
  touchAll(b, h, late) {
    const N = b.near, B = b.box, n = N.n;
    for (const s of b.balls) {
      const was = s.c, r = s.r, wx = was[0], wy = was[1], wz = was[2]; b.turn(s.l, a3); let x = b.x + a3[0], y = b.y + a3[1], z = b.z + a3[2];
      for (const o of b.close) { const d = o.at(x - o.vx * late, y - o.vy * late, z - o.vz * late, o3); if (d < r) { this.out(b, s, o3[0], o3[1], o3[2], r - d, o); x = b.x + a3[0]; y = b.y + a3[1]; z = b.z + a3[2]; } }
      if (this.bikeSolid && b !== this.bike) { const d = this.bikeSolid.at(x, y, z, o3), pen = r - d; if (pen < s.slack) s.slack = Math.max(0, pen); if (pen > s.slack) { const k = this.bike; b3[0] = x - k.x; b3[1] = y - k.y; b3[2] = z - k.z; const l = push(b, a3, k, b3, o3[0], o3[1], o3[2], Math.min(0.05, pen - s.slack) * 0.7); this.note(b, s, k, o3[0], o3[1], o3[2], l, b3[0], b3[1], b3[2]); b.turn(s.l, a3); x = b.x + a3[0]; y = b.y + a3[1]; z = b.z + a3[2]; } s.slack = Math.max(0, s.slack - 0.12 * h); }
      // the room that the ball takes on its way in this step. Nearly all triangles lie outside it, and six numbers are enough to know that
      const R = r + 1e-6; let x0 = Math.min(x - R, wx - 1e-6), y0 = Math.min(y - R, wy - 1e-6), z0 = Math.min(z - R, wz - 1e-6), x1 = Math.max(x + R, wx + 1e-6), y1 = Math.max(y + R, wy + 1e-6), z1 = Math.max(z + R, wz + 1e-6);
      for (let i = 0, q = 0; i < n; i++, q += 6) {
        if (B[q] > x1 || B[q + 3] < x0 || B[q + 1] > y1 || B[q + 4] < y0 || B[q + 2] > z1 || B[q + 5] < z0) continue;
        const T = N.t[i], k = N.i[i]; nearest(T, k, x, y, z, o3); let nx = x - o3[0], ny = y - o3[1], nz = z - o3[2], d = Math.hypot(nx, ny, nz); const mx = x - wx, my = y - wy, mz = z - wz;
        if (mx * mx + my * my + mz * mz > 1e-8 && crosses(T, k, wx, wy, wz, mx, my, mz) <= 1) { // went through in this step: back to the side it came from
          const ex = T[k + 3] - T[k], ey = T[k + 4] - T[k + 1], ez = T[k + 5] - T[k + 2], fx = T[k + 6] - T[k], fy = T[k + 7] - T[k + 1], fz = T[k + 8] - T[k + 2]; nx = ey * fz - ez * fy; ny = ez * fx - ex * fz; nz = ex * fy - ey * fx; const L = Math.hypot(nx, ny, nz) || 1, sg = nx * mx + ny * my + nz * mz > 0 ? -1 / L : 1 / L; nx *= sg; ny *= sg; nz *= sg; d = r + Math.abs((x - T[k]) * nx + (y - T[k + 1]) * ny + (z - T[k + 2]) * nz);
        } else if (d < r && d > 1e-6) { nx /= d; ny /= d; nz /= d; d = r - d; } else continue;
        this.out(b, s, nx, ny, nz, d, null); x = b.x + a3[0]; y = b.y + a3[1]; z = b.z + a3[2];
        x0 = Math.min(x - R, wx - 1e-6); y0 = Math.min(y - R, wy - 1e-6); z0 = Math.min(z - R, wz - 1e-6); x1 = Math.max(x + R, wx + 1e-6); y1 = Math.max(y + R, wy + 1e-6); z1 = Math.max(z + R, wz + 1e-6);
      }
      if (this.rail) { const { p, L, R } = this.rail, l = (x - p.x) * p.rx + (z - p.z) * p.rz, at = l < 0 ? L : R, e = Math.abs(l) + r - at; if (at && e > 0 && e < 1.2 && y > p.y - 0.5) { const g = l < 0 ? 1 : -1; this.out(b, s, p.rx * g, 0, p.rz * g, Math.min(e, 0.03), null); x = b.x + a3[0]; y = b.y + a3[1]; z = b.z + a3[2]; } }
      if (this.floor) { const f = this.floor(x, z); if (y - r < f) this.out(b, s, 0, 1, 0, f - y + r, null); }
    }
  }
  /** rubbing and a little bounce */
  rub(h) {
    for (let i = 0; i < this.nc; i++) {
      const c = this.contacts[i], { b, s, r, o, nx, ny, nz } = c, two = o instanceof Body, m = two ? c.f : null; let ox = 0, oy = 0, oz = 0; if (two) { ox = o.vx + o.wy * m[2] - o.wz * m[1]; oy = o.vy + o.wz * m[0] - o.wx * m[2]; oz = o.vz + o.wx * m[1] - o.wy * m[0]; } else if (o) { ox = o.vx; oy = o.vy; oz = o.vz; }
      const x = b.vx + b.wy * r[2] - b.wz * r[1] - ox, y = b.vy + b.wz * r[0] - b.wx * r[2] - oy, z = b.vz + b.wx * r[1] - b.wy * r[0] - oz, vn = x * nx + y * ny + z * nz; let tx = x - nx * vn, ty = y - ny * vn, tz = z - nz * vn;
      const was = (b.ux + b.sy * r[2] - b.sz * r[1] - (two ? o.ux : ox)) * nx + (b.uy + b.sz * r[0] - b.sx * r[2] - (two ? o.uy : oy)) * ny + (b.uz + b.sx * r[1] - b.sy * r[0] - (two ? o.uz : oz)) * nz;
      if (s.axle) { b.turn(b.axle, w3); const a = tx * w3[0] + ty * w3[1] + tz * w3[2], k = 0.06; tx = w3[0] * a * (1 - k) + tx * k; ty = w3[1] * a * (1 - k) + ty * k; tz = w3[2] * a * (1 - k) + tz * k; } // a wheel rolls: it only holds sideways
      const v = Math.hypot(tx, ty, tz); if (this.hits.length < 40 && (was < -0.9 || v > 1.4)) this.hits.push({ x: b.x + r[0] - nx * s.r, y: b.y + r[1] - ny * s.r, z: b.z + r[2] - nz * s.r, nx, ny, nz, in: -was, tx, ty, tz, v, kind: s.kind, bike: b === this.bike, on: o });
      const give = (dx, dy, dz, p) => { const ia = b.ii * p, ax = r[1] * dz - r[2] * dy, ay = r[2] * dx - r[0] * dz, az = r[0] * dy - r[1] * dx; b.vx += dx * p * b.im; b.vy += dy * p * b.im; b.vz += dz * p * b.im; b.wx += ax * ia; b.wy += ay * ia; b.wz += az * ia; if (two) { const ib = -o.ii * p; o.vx -= dx * p * o.im; o.vy -= dy * p * o.im; o.vz -= dz * p * o.im; o.wx += (m[1] * dz - m[2] * dy) * ib; o.wy += (m[2] * dx - m[0] * dz) * ib; o.wz += (m[0] * dy - m[1] * dx) * ib; } };
      const mass = (dx, dy, dz) => { const ax = r[1] * dz - r[2] * dy, ay = r[2] * dx - r[0] * dz, az = r[0] * dy - r[1] * dx; let w = b.im + b.ii * (ax * ax + ay * ay + az * az); if (two) { const bx = m[1] * dz - m[2] * dy, by = m[2] * dx - m[0] * dz, bz = m[0] * dy - m[1] * dx; w += o.im + o.ii * (bx * bx + by * by + bz * bz); } return w; };
      const e = was < -1.2 ? (b === this.bike ? 0.18 : 0.06) : 0, up = -vn + Math.max(0, -e * was); if (Math.abs(up) > 1e-4 && (vn < 0 || e || vn > 0.4)) give(nx, ny, nz, up / mass(nx, ny, nz) * (vn > 0 && !e ? 0.5 : 1));
      if (v > 1e-4) { const dx = -tx / v, dy = -ty / v, dz = -tz / v, w = mass(dx, dy, dz); give(dx, dy, dz, Math.min(s.mu * (s.axle && this.slip ? 1 - this.slip * (1 - clamp((this.t - 0.5) / 0.5, 0, 1)) : 1) * Math.abs(c.l) / h, v / w)); }
    }
  }
}

// ---- the bike ----
export const BIKE_COM = [0, 0.54, 0.0];
export function makeBike(sim) {
  const b = new Body('bike', 95, 15, BIKE_COM); b.axle = [1, 0, 0];
  for (const [, , z] of [WHEEL.front, WHEEL.rear]) for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4 + Math.PI / 8; b.ball([0, WHEEL.radius + Math.sin(a) * 0.248, z + Math.cos(a) * 0.248], 0.03, 0.85, 'tyre').axle = true; }
  for (const [p, r, mu, kind] of BIKE_BALLS) b.ball(p, r, mu, kind);
  sim.bodies.push(b); sim.bike = b; return b;
}

// ---- the rider ----
const J = Object.fromEntries(JOINTS.map(j => [j.name, j])), dirOf = j => V(...j.end).sub(V(...j.start)).normalize(), side = n => (/left/.test(n) ? -1 : 1);
const upC = dirOf(J.chest), fwC = V(0, upC.z, -upC.y).normalize(), upP = dirOf(J.pelvis), fwP = V(0, upP.z, -upP.y).normalize(), mixDir = (u, f, a, b, c, s) => u.clone().multiplyScalar(a).addScaledVector(f, b).add(V(c * s, 0, 0)).normalize();
const LIMITS = { // middle of the range, how far from it, how much turn, and the loose shape the body falls into
  chest: () => ({ mid: mixDir(upP, fwP, 1, 0.28, 0, 1), cone: 34, turn: 28, rest: mixDir(upP, fwP, 1, 0.1, 0, 1), hold: 900, loose: 60, damp: 9 }),
  head: () => ({ mid: mixDir(upC, fwC, 1, -0.05, 0, 1), cone: 36, turn: 45, rest: upC, hold: 160, loose: 14, damp: 9 }),
  upper_arm: s => ({ mid: mixDir(upC, fwC, -0.35, 0.75, 0.5, s), cone: 82, turn: 60, rest: mixDir(upC, fwC, -0.35, 0.45, 0.85, s), hold: 60, loose: 5, damp: 6 }),
  hand: () => ({ cone: 42, turn: 20, hold: 6, loose: 1, damp: 8 }),
  thigh: s => ({ mid: mixDir(upP, fwP, -0.64, 0.77, 0.25, s), cone: 58, turn: 32, rest: mixDir(upP, fwP, -0.9, 0.36, 0.2, s), hold: 190, loose: 24, damp: 7 }),
  foot: () => ({ cone: 30, turn: 14, hold: 14, loose: 4, damp: 8 }),
};
export function makeRider(sim) {
  const parts = {}, mu = 0.78; sim.rider = parts;
  for (const j of JOINTS) {
    const com = j.start.map((v, i) => (v + j.end[i]) / 2), b = new Body(j.name, j.mass, Math.max(0.006, j.mass * (j.length ** 2 / 12 + j.radius ** 2 * 0.5)), com), at = t => j.start.map((v, i) => v + (j.end[i] - v) * t), s = side(j.name), n = j.name.replace(/_(left|right)/, ''), skin = 'cloth'; parts[j.name] = b; sim.bodies.push(b); b.start = j.start.map((v, i) => v - com[i]);
    for (const [p, r] of n === 'foot' ? BODY_BALLS.foot(s) : BODY_BALLS[n] ?? []) b.ball(p, r, n === 'head' ? 0.45 : mu, n === 'head' ? 'helmet' : skin); // for the foot: a kerb's edge must not slip in between heel and toe
    if (n === 'upper_arm') { b.ball(at(0.5), 0.062, mu, skin); b.ball(at(1), 0.056, mu, skin); }
    if (n === 'lower_arm') { b.ball(at(0.5), 0.05, mu, skin); b.ball(at(0.95), 0.044, mu, skin); }
    if (n === 'hand') b.ball(at(0.8), 0.046, mu, skin);
    if (n === 'thigh') { b.ball(at(0.4), 0.09, mu, skin); b.ball(at(0.72), 0.078, mu, skin); b.ball(at(1), 0.068, mu, skin); }
    if (n === 'shin') { b.ball(at(0.45), 0.062, mu, skin); b.ball(at(0.95), 0.06, mu, skin); }
    if (!j.parent) continue;
    const p = parts[j.parent], pj = J[j.parent], dir = dirOf(j), o = { a: p, b, la: j.start.map((v, i) => v - p.com[i]), lb: b.start };
    if (/lower_arm|shin/.test(n)) { const u = dirOf(pj), ax = u.clone().cross(dir).normalize(), now = u.angleTo(dir), knee = n === 'shin', q = new THREE.Quaternion().setFromAxisAngle(ax, (knee ? 24 : 38) * D - now); Object.assign(o, { hinge: true, axis: ax.toArray(), lo: 6 * D - now, hi: (knee ? 140 : 142) * D - now, rest: q, hold: knee ? 90 : 26, loose: knee ? 9 : 2.5, damp: 6 }); }
    else { const L = LIMITS[n](s); Object.assign(o, { hinge: false, axis: dir.toArray(), mid: (L.mid ?? dir).toArray(), cone: L.cone * D, lo: -L.turn * D, hi: L.turn * D, rest: new THREE.Quaternion().setFromUnitVectors(dir, (L.rest ?? dir).clone().normalize()), hold: L.hold, loose: L.loose, damp: L.damp }); }
    sim.joints.push(o);
  }
  const pair = (a, i, b, k, f = 0.92) => { const s = parts[a], t = parts[b]; sim.pairs.push([s, i, t, k, (s.balls[i].r + t.balls[k].r) * f]); };
  for (const s of ['_left', '_right']) { for (const [n, i] of [['lower_arm' + s, 0], ['hand' + s, 0], ['shin' + s, 0], ['foot' + s, 1]]) { pair(n, i, 'chest', 0); pair(n, i, 'chest', 1); pair(n, i, 'pelvis', 0); pair(n, i, 'pelvis', 1); if (n[0] === 'l' || n[0] === 'h') pair(n, i, 'head', 0); } pair('thigh' + s, 2, 'chest', 1); pair('hand' + s, 0, 'thigh' + s, 1, 0.85); }
  for (const [a, i] of [['thigh', 1], ['thigh', 2], ['shin', 0], ['shin', 1], ['foot', 1]]) for (const [b, k] of [['thigh', 1], ['thigh', 2], ['shin', 0], ['shin', 1], ['foot', 1]]) pair(a + '_left', i, b + '_right', k);
  pair('hand_left', 0, 'hand_right', 0); pair('lower_arm_left', 0, 'lower_arm_right', 0); return parts;
}

let bikeShape = null;
/** everything for one fall, ready to be placed. ready: the solid form of the bike from bike-make.js */
export function makeFall(world, bikeModel, ready) {
  const sim = new Sim(world); makeBike(sim); makeRider(sim); bikeShape ??= ready ? Object.setPrototypeOf(ready, Shape.prototype) : new Shape(bikeModel, { cell: 0.045 }); sim.bikeSolid = new Solid(bikeShape, new THREE.Matrix4(), 'bike');
  for (const s of ['_left', '_right']) { const h = sim.rider['hand' + s], j = J['hand' + s], g = j.start.map((v, i) => v + (j.end[i] - v) * 0.85); sim.grips.push({ a: h, la: g.map((v, i) => v - h.com[i]), lb: g.map((v, i) => v - BIKE_COM[i]), on: true, until: 0.12 }); }
  return sim;
}
/** puts all parts in the riding pose: m = bike space to world, v and w = speed and turning of the bike, u = speed of the rider */
export function seat(sim, m, v, w, u) {
  const p = V(0, 0, 0), q = new THREE.Quaternion(), s = V(0, 0, 0), c = V(0, 0, 0), at = V(0, 0, 0); m.decompose(at, q, s); Object.assign(sim, { t: 0, quiet: 0, asleep: false, tone: 1, speed: 9 }); sim.contacts.length = 0; sim.nc = 0;
  for (const b of sim.bodies) { c.set(...b.com).applyMatrix4(m); b.x = c.x; b.y = c.y; b.z = c.z; b.qx = q.x; b.qy = q.y; b.qz = q.z; b.qw = q.w; const f = b === sim.bike ? v : u; p.set(...BIKE_COM).applyMatrix4(m); const r = c.sub(p); s.copy(w).cross(r); b.vx = f.x + s.x; b.vy = f.y + s.y; b.vz = f.z + s.z; b.wx = w.x; b.wy = w.y; b.wz = w.z; b.save(b.old); b.save(b.now); }
  sim.moveBike(); for (const b of sim.bodies) if (b !== sim.bike) for (const k of b.balls) { b.turn(k.l, a3); k.slack = Math.max(0, k.r - sim.bikeSolid.at(b.x + a3[0], b.y + a3[1], b.z + a3[2], null)) + 0.01; } for (const g of sim.grips) g.on = true;
}
