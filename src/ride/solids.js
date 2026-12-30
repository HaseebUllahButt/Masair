// What bodies can hit, taken from the shapes that are drawn, so there are no invisible walls.
// Shape: a vehicle, lamp or fence as a grid of distances to its surface (negative inside).
// World: the triangles of road, kerbs, walls, piers and shops near the carriageways, in a 2 m grid.
import * as THREE from 'three';
import { C, Sieve, Squares, key } from './sift.js';

// ---- solid shapes with a distance grid ----
function edt(f, n, off, step, v, z, g) { // squared distance along one line (Felzenszwalb and Huttenlocher)
  const e = f[off]; let same = 1; while (same < n && f[off + same * step] === e) same++; if (same === n) return; // all the same: it stays as it is
  let k = 0; v[0] = 0; z[0] = -1e20; z[1] = 1e20; for (let i = 0; i < n; i++) g[i] = f[off + i * step];
  for (let q = 1; q < n; q++) { let s; do { const r = v[k]; s = (g[q] + q * q - g[r] - r * r) / (2 * q - 2 * r); } while (s <= z[k] && --k > -1); k++; v[k] = q; z[k] = s; z[k + 1] = 1e20; }
  k = 0; for (let q = 0; q < n; q++) { while (z[k + 1] < q) k++; f[off + q * step] = (q - v[k]) ** 2 + g[v[k]]; }
}
/** the first line, where a cell is either 0 or far: count the steps from the nearest 0 on both sides. The same numbers as edt */
function steps(f, n, off) {
  let d = -1; for (let i = off, e = off + n; i < e; i++) { if (f[i] === 0) d = 0; else if (d >= 0) { d++; f[i] = d * d; } } if (d < 0) return;
  d = -1; for (let i = off + n - 1; i >= off; i--) { if (f[i] === 0) d = 0; else if (d >= 0) { d++; const q = d * d; if (q < f[i]) f[i] = q; } }
}
/** nine numbers for each triangle of the meshes that reaches below top. box grows with them */
function corners(meshes, inv, top, box) {
  let most = 0, end = 0; for (const { geometry: g } of meshes) most += g.index ? g.index.count : g.attributes.position.count;
  const T = new Float64Array(most * 3), m = new THREE.Matrix4();
  for (const o of meshes) end = triangles(T, end, o.geometry, m.multiplyMatrices(inv, o.matrixWorld), top, box);
  return end < T.length ? T.subarray(0, end) : T;
}
function triangles(T, end, g, m, top, box) {
  const p = g.attributes.position, ix = g.index, n = ix ? ix.count : p.count, V = new Float64Array(p.count * 3), a = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) { a.fromBufferAttribute(p, i).applyMatrix4(m); V[i * 3] = a.x; V[i * 3 + 1] = a.y; V[i * 3 + 2] = a.z; }
  for (let i = 0; i < n; i += 3) {
    for (let k = 0; k < 3; k++) { const q = (ix ? ix.array[i + k] : i + k) * 3; T[end + k * 3] = V[q]; T[end + k * 3 + 1] = V[q + 1]; T[end + k * 3 + 2] = V[q + 2]; }
    if (Math.min(T[end + 1], T[end + 4], T[end + 7]) > top) continue; for (let k = 0; k < 9; k += 3) box.expandByPoint(a.set(T[end + k], Math.min(T[end + k + 1], top), T[end + k + 2])); end += 9;
  }
  return end;
}
/** marks every cell that the triangle from number t touches */
function mark(on, T, t, X, Y, Z, nx, ny, nz, cell) {
  const ax = T[t], ay = T[t + 1], az = T[t + 2], bx = T[t + 3] - ax, by = T[t + 4] - ay, bz = T[t + 5] - az, cx = T[t + 6] - ax, cy = T[t + 7] - ay, cz = T[t + 8] - az, dx = bx - cx, dy = by - cy, dz = bz - cz;
  const n = Math.max(1, Math.ceil(Math.max(Math.sqrt(bx * bx + by * by + bz * bz), Math.sqrt(cx * cx + cy * cy + cz * cz), Math.sqrt(dx * dx + dy * dy + dz * dz)) / (cell * 0.7)));
  for (let i = 0; i <= n; i++) { const u = i / n, px = ax + bx * u, py = ay + by * u, pz = az + bz * u; for (let j = 0; j <= n - i; j++) { const v = j / n, x = Math.floor((px + cx * v - X) / cell), y = Math.floor((py + cy * v - Y) / cell), z = Math.floor((pz + cz * v - Z) / cell); if (y < ny && x >= 0 && y >= 0 && z >= 0 && x < nx && z < nz) on[(z * ny + y) * nx + x] = 1; } }
}
/** a cabin or an engine bay is solid: fill a column from its lowest to its highest part. low: at least from this row on, or -1 */
function column(on, at, nx, ny, low) {
  let lo = -1, hi = -1; for (let j = 0; j < ny; j++) if (on[at + j * nx]) { if (lo < 0) lo = j; hi = j; } if (low >= 0 && lo >= 0) lo = low; for (let j = lo; j >= 0 && j <= hi; j++) on[at + j * nx] = 1;
}
/** squared steps from every cell to the nearest marked one (or to the nearest free one) */
function far(on, free, nx, ny, nz) {
  const N = on.length, f = new Float32Array(N), M = Math.max(nx, ny, nz) + 1, v = new Int32Array(M), z = new Float64Array(M + 1), g = new Float64Array(M);
  for (let i = 0; i < N; i++) f[i] = (on[i] === 1) === free ? 1e8 : 0; for (let i = 0; i < N; i += nx) steps(f, nx, i);
  for (let k = 0; k < nz; k++) for (let i = 0; i < nx; i++) edt(f, ny, k * ny * nx + i, nx, v, z, g); for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) edt(f, nz, j * nx + i, nx * ny, v, z, g); return f;
}
/** what stands in the middle of the road everywhere, and how fine its grid is */
export const POSTS = ['fence', 'lamp', 'planter'], POST = { cell: 0.06, top: 3 };
export class Shape {
  /** object: a model in its own space. top: ignore everything above this height. Small steps: the browser makes each of them fast once */
  constructor(object, { cell = 0.07, top = 4.6, fill = true, floor = false } = {}) {
    object.updateMatrixWorld(true); const inv = object.matrixWorld.clone().invert(), box = new THREE.Box3(), meshes = []; object.traverse(o => { if (o.isMesh && !o.userData.ghost) meshes.push(o); });
    const T = corners(meshes, inv, top, box);
    this.box = box.clone(); const size = box.getSize(new THREE.Vector3()), big = Math.max(size.x, size.z); if (big > 6) cell = Math.max(cell, 0.1); const pad = 4; this.h = cell; this.min = box.min.clone().subScalar(pad * cell);
    const nx = this.nx = Math.ceil(size.x / cell) + pad * 2, ny = this.ny = Math.ceil(size.y / cell) + pad * 2, nz = this.nz = Math.ceil(size.z / cell) + pad * 2, on = new Uint8Array(nx * ny * nz), { x: X, y: Y, z: Z } = this.min;
    for (let t = 0; t < T.length; t += 9) mark(on, T, t, X, Y, Z, nx, ny, nz, cell);
    if (fill) { const low = floor ? Math.max(0, Math.round(-Y / cell)) : -1; for (let k = 0; k < nz; k++) for (let i = 0; i < nx; i++) column(on, k * ny * nx + i, nx, ny, low); } // floor also closes the gap under a vehicle, so nobody is pushed below a bumper
    const d = this.d = far(on, false, nx, ny, nz), ins = far(on, true, nx, ny, nz); for (let i = 0; i < d.length; i++) d[i] = (on[i] ? 1 - Math.sqrt(ins[i]) : Math.sqrt(d[i])) * cell; // the surface runs through the middle of the marked cells
    this.r = Math.hypot(Math.max(-box.min.x, box.max.x), Math.max(-box.min.z, box.max.z)); this.top = box.max.y;
  }
  /** distance to the surface at a point in the shape's own space; the way out goes to o */
  at(x, y, z, o) {
    const h = this.h, nx = this.nx, ny = this.ny, u = (x - this.min.x) / h - 0.5, v = (y - this.min.y) / h - 0.5, w = (z - this.min.z) / h - 0.5; const i = Math.floor(u), j = Math.floor(v), k = Math.floor(w); if (i < 0 || j < 0 || k < 0 || i >= nx - 1 || j >= ny - 1 || k >= this.nz - 1) return 1e3;
    const a = u - i, b = v - j, c = w - k, d = this.d, p = (k * ny + j) * nx + i, q = p + nx * ny, d0 = d[p], d1 = d[p + 1], d2 = d[p + nx], d3 = d[p + nx + 1], d4 = d[q], d5 = d[q + 1], d6 = d[q + nx], d7 = d[q + nx + 1];
    const x0 = d0 + (d1 - d0) * a, x1 = d2 + (d3 - d2) * a, x2 = d4 + (d5 - d4) * a, x3 = d6 + (d7 - d6) * a, y0 = x0 + (x1 - x0) * b, y1 = x2 + (x3 - x2) * b;
    if (o) { const A = (d1 - d0) * (1 - b) + (d3 - d2) * b, B = (d5 - d4) * (1 - b) + (d7 - d6) * b; let gx = A + (B - A) * c, gy = (x1 - x0) * (1 - c) + (x3 - x2) * c, gz = y1 - y0; const l = Math.hypot(gx, gy, gz) || 1; o[0] = gx / l; o[1] = gy / l; o[2] = gz / l; if (l < 1e-9) o[1] = 1; }
    return y0 + (y1 - y0) * c;
  }
}

/** A shape standing or moving in the world. */
export class Solid {
  constructor(shape, m4, tag) { this.shape = shape; this.tag = tag; this.vx = this.vy = this.vz = 0; this.e = new Float64Array(12); if (m4) this.set(m4); }
  set(m4) { const a = m4.elements, e = this.e; e[0] = a[0]; e[1] = a[1]; e[2] = a[2]; e[3] = a[4]; e[4] = a[5]; e[5] = a[6]; e[6] = a[8]; e[7] = a[9]; e[8] = a[10]; e[9] = a[12]; e[10] = a[13]; e[11] = a[14]; return this; }
  /** distance at a world point, the way out in world axes to o */
  at(x, y, z, o) {
    const e = this.e; x -= e[9]; y -= e[10]; z -= e[11]; const r = this.shape.r + 0.6; if (x * x + z * z > r * r) return 1e3;
    const d = this.shape.at(e[0] * x + e[1] * y + e[2] * z, e[3] * x + e[4] * y + e[5] * z, e[6] * x + e[7] * y + e[8] * z, o); if (o && d < 100) { const a = o[0], b = o[1], c = o[2]; o[0] = e[0] * a + e[3] * b + e[6] * c; o[1] = e[1] * a + e[4] * b + e[7] * c; o[2] = e[2] * a + e[5] * b + e[8] * c; } return d;
  }
}
/** a round post or a tree trunk */
export class Post {
  constructor(x, y, z, r, h) { Object.assign(this, { x, y, z, r, h, vx: 0, vy: 0, vz: 0, tag: 'post' }); }
  at(x, y, z, o) { x -= this.x; y -= this.y; z -= this.z; if (y > this.h) return 1e3; const d = Math.hypot(x, z); if (o) { o[0] = x / (d || 1); o[1] = 0; o[2] = z / (d || 1); } return d - this.r; }
}

// ---- triangles ----
const REACH = 170;
/** nearest point of a triangle (array t, offset i) to p; result in o */
export function nearest(t, i, px, py, pz, o) {
  const ax = t[i], ay = t[i + 1], az = t[i + 2], abx = t[i + 3] - ax, aby = t[i + 4] - ay, abz = t[i + 5] - az, acx = t[i + 6] - ax, acy = t[i + 7] - ay, acz = t[i + 8] - az, apx = px - ax, apy = py - ay, apz = pz - az;
  const d1 = abx * apx + aby * apy + abz * apz, d2 = acx * apx + acy * apy + acz * apz; let v = 0, w = 0;
  if (d1 > 0 || d2 > 0) {
    const bpx = apx - abx, bpy = apy - aby, bpz = apz - abz, d3 = abx * bpx + aby * bpy + abz * bpz, d4 = acx * bpx + acy * bpy + acz * bpz;
    if (d3 >= 0 && d4 <= d3) v = 1; else { const vc = d1 * d4 - d3 * d2; if (vc <= 0 && d1 >= 0 && d3 <= 0) v = d1 / (d1 - d3 || 1); else {
      const cpx = apx - acx, cpy = apy - acy, cpz = apz - acz, d5 = abx * cpx + aby * cpy + abz * cpz, d6 = acx * cpx + acy * cpy + acz * cpz;
      if (d6 >= 0 && d5 <= d6) w = 1; else { const vb = d5 * d2 - d1 * d6; if (vb <= 0 && d2 >= 0 && d6 <= 0) w = d2 / (d2 - d6 || 1); else { const va = d3 * d6 - d5 * d4; if (va <= 0 && d4 - d3 >= 0 && d5 - d6 >= 0) { w = (d4 - d3) / (d4 - d3 + d5 - d6 || 1); v = 1 - w; } else { const k = 1 / (va + vb + vc || 1); v = vb * k; w = vc * k; } } } } }
  }
  o[0] = ax + abx * v + acx * w; o[1] = ay + aby * v + acy * w; o[2] = az + abz * v + acz * w;
}
/** where the line a -> b meets a triangle: 0..1, or 2 for a miss */
export function crosses(t, i, ax, ay, az, dx, dy, dz) {
  const ex = t[i + 3] - t[i], ey = t[i + 4] - t[i + 1], ez = t[i + 5] - t[i + 2], fx = t[i + 6] - t[i], fy = t[i + 7] - t[i + 1], fz = t[i + 8] - t[i + 2], px = dy * fz - dz * fy, py = dz * fx - dx * fz, pz = dx * fy - dy * fx, det = ex * px + ey * py + ez * pz; if (Math.abs(det) < 1e-12) return 2;
  const k = 1 / det, sx = ax - t[i], sy = ay - t[i + 1], sz = az - t[i + 2], u = (sx * px + sy * py + sz * pz) * k; if (u < 0 || u > 1) return 2; const qx = sy * ez - sz * ey, qy = sz * ex - sx * ez, qz = sx * ey - sy * ex, v = (dx * qx + dy * qy + dz * qz) * k; if (v < 0 || u + v > 1) return 2; const s = (fx * qx + fy * qy + fz * qz) * k; return s >= 0 && s <= 1 ? s : 2;
}

export class World {
  constructor(ctx, path) {
    this.ctx = ctx; this.path = path; this.parts = new Map(); this.jobs = []; this.close = []; this.fresh = true; this.lookX = this.lookZ = 0; this.stamp = 1; this.solids = []; this.shapes = new Map(); this.last = new THREE.Vector3(1e9, 0, 0); this.worst = 0;
    // a real ride does the long work in small parts while it goes on, and has a worker to sort the shapes. Tests want the answer at once
    this.sieve = this.helper = null; this.sent = new Map(); this.number = 0; this.plan = this.begin(!!ctx.startPos, !!ctx.later); if (!ctx.startPos) while (!this.plan.next().done);
    const hear = g => { for (const c of g.children) this.add(c, true); g.addEventListener('childadded', e => this.add(e.child, true)); g.addEventListener('childremoved', e => this.drop(e.child)); };
    for (const g of ctx.scene.children) if (g.name === 'city') hear(g); ctx.scene.addEventListener('childadded', e => { if (e.child.name === 'city') hear(e.child); });
    ctx.town?.join(this); const gr = ctx.ground; if (gr) { for (const c of gr.live.values()) if (c.group) this.add(c.group); gr.on('add', c => this.add(c.group)); gr.on('drop', c => this.drop(c.group)); }
    this.metro = !!ctx.metro; if (ctx.metro) this.add(ctx.metro); // or it comes later, and main.js adds it
  }
  *begin(ride, given) {
    // only what stands near a carriageway matters: 4 m squares with the road's lowest and highest level
    const { ctx, path } = this, zone = new Map(), p = {}; for (const [P, a, b, st = 3] of [[path, 0, path.length], ...(ctx.route?.ways ?? []).map(w => [w.path, 0, w.path.length, 2]), ...(ctx.route ? [ctx.route.north, ctx.route.south].flatMap(R => [[R, 0, 260], [R, R.length - 260, R.length]]) : [])]) for (let s = a; s < b; s += st) { yield; P.at(s, p); const w = p.w / 2 + 13; for (let l = -w; l <= w; l += 2) { /* not 3: with 3 by 3 metres a square on a slanted road can lie between the points, and a bike goes through the kerb there */ const k = key(Math.floor((p.x + p.rx * l) / 4), Math.floor((p.z + p.rz * l) / 4)), e = zone.get(k); if (!e) zone.set(k, [p.y, p.y]); else { if (p.y < e[0]) e[0] = p.y; if (p.y > e[1]) e[1] = p.y; } } }
    // At Marir the bed of the Leh and the Tipu turn are below the
    // usual reach of a fall. Keep their floors in existing road cells.
    for (let i=-12;i<=21;i++) for(let j=-92;j<=-39;j++){
      const cell=zone.get(key(i,j));
      if(!cell)continue;
      const x=i*4+2,z=j*4+2;
      if (x>=22 && z<=-238 && z>=-366) cell[0]=Math.min(cell[0],-9.4);
      if (x<=54 && z>=-300 && Math.abs(z+216-.94*x)<42) cell[0]=Math.min(cell[0],-11.1);
    }
    // A rider can leave Murree Road across a level shop entrance.
    // Keep both halves of the ground squares out to 40 m, including
    // between samples. Do not extend the search for buildings and props.
    const groundBand = new Set(), north = ctx.route?.north;
    if (north) for (let s = 0; s <= Math.min(9000, north.length); s += 8) {
      if (s % 256 === 0) yield;
      north.at(s, p);
      const x = Math.floor(p.x / 16), z = Math.floor(p.z / 16);
      for (let i = x-3; i <= x+3; i++) for (let j = z-3; j <= z+3; j++) groundBand.add(key(i,j));
    }
    yield; this.sieve = new Sieve(zone, groundBand); yield; if (ride) this.helper = this.helped(); this.jobs = this.jobs.filter(j => this.sieve.nearRoad(j)); this.fresh = true; this.close = []; for (const P of this.streets ?? []) { yield; this.extend(P); } this.streets = null;
    if (ride && !given) for (const k of POSTS) { yield; const form = ctx.models?.[k]?.build(); if (!form) continue; yield; this.known(k, form); } // each of them takes some ms: ready before the first fall. given: the worker of the vehicles makes them (traffic.js)
  }
  /** a street of the town (src/town): what stands beside it can be hit too. Ground that was sorted before is looked at again */
  extend(P) {
    if (!this.sieve) { (this.streets ??= []).push(P); return; }
    const add = new Map(), p = {}; let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (let s = -18; s <= P.length + 18; s += 2) { P.at(s, p); const out = s < 0 ? s : Math.max(0, s - P.length); p.x += p.dx * out; p.z += p.dz * out; /* also behind both ends */ const w = p.w / 2 + 17; x0 = Math.min(x0, p.x - w); x1 = Math.max(x1, p.x + w); z0 = Math.min(z0, p.z - w); z1 = Math.max(z1, p.z + w); for (let l = -w; l <= w; l += 2) { const k = key(Math.floor((p.x + p.rx * l) / 4), Math.floor((p.z + p.rz * l) / 4)), e = add.get(k); if (!e) add.set(k, [p.y, p.y]); else { e[0] = Math.min(e[0], p.y); e[1] = Math.max(e[1], p.y); } } }
    const keys = new Float64Array(add.size), levels = new Float64Array(add.size * 2); let i = 0; for (const [k, [lo, hi]] of add) { this.sieve.more(k, lo, hi); keys[i] = k; levels[i * 2] = lo; levels[i++ * 2 + 1] = hi; } this.helper?.postMessage({ more: { keys, levels } });
    for (const [m, o] of [...this.parts]) if (m.geometry.attributes.position?.array && m.geometry.index?.array && m.parent) { const c = m.geometry.boundingSphere.center.clone().applyMatrix4(m.matrixWorld), r = m.geometry.boundingSphere.radius; if (r < 300 && c.x + r > x0 && c.x - r < x1 && c.z + r > z0 && c.z - r < z1) { this.again ??= new Set(); this.again.add(m); void o; } }
    if (this.again?.size) { const list = [...this.again]; this.again.clear(); for (const m of list) if (!this.jobs.some(j => j.mesh === m)) this.add(m); } this.brinks?.clear();
  }
  /** near: only take it when it is close now (the city sends a finer piece when the rider comes near) */
  // The Metro sends three views of each span. Only its full shape can stop the rider.
  add(root, near = false) { root.updateMatrixWorld?.(true); root.traverse(o => { if (!o.isMesh || o.isInstancedMesh || o.userData.lod > 0 || !o.geometry.attributes.position?.array ) return; const ix = o.geometry.index; if (ix && !ix.array || o.userData.firm === 0) return; if (/glass/i.test(o.material.name ?? '')) return; if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere(); const c = o.geometry.boundingSphere.center.clone().applyMatrix4(o.matrixWorld), job = { mesh: o, ground: !!(o.userData.ground || o.geometry.attributes.aRoad || o.geometry.attributes.aLay), x: c.x, z: c.z, r: o.geometry.boundingSphere.radius, pos: o.geometry.attributes.position.array, ix: ix?.array ?? null, len: ix ? Math.min(o.userData.firm ?? Infinity, ix.array.length) : o.geometry.attributes.position.count, e: o.matrixWorld.elements.slice(), i: 0, out: [], cells: new Map() }; if ((!near || this.away(job) < REACH) && (!this.sieve || this.sieve.nearRoad(job))) { /* most pieces stand behind the first row of houses: no road is under them */ this.jobs.push(job); if (this.close !== this.jobs && this.away(job) < REACH + 8) this.close.push(job); } }); }
  away(j) { const p = this.at; if (!p) return 0; const x = j.x - p.x, z = j.z - p.z; return Math.sqrt(x * x + z * z) - j.r; }
  drop(root) { const gone = new Set(); root.traverse(o => { this.parts.delete(o); gone.add(o); }); for (const [id, j] of this.sent) if (gone.has(j.mesh)) this.sent.delete(id); if (this.jobs.some(j => gone.has(j.mesh))) { const left = j => !gone.has(j.mesh); this.close = this.close === this.jobs ? [] : this.close.filter(left); this.fresh ||= !this.close.length; this.jobs = this.jobs.filter(left); if (this.job && gone.has(this.job.mesh)) this.job = null; } }
  /** the waiting pieces close enough to matter. The whole road waits here (every Metro span), so it is looked through again only after 8 m of ride or when a piece comes or goes */
  soon() {
    const p = this.at; if (!p) return this.jobs; const dx = p.x - this.lookX, dz = p.z - this.lookZ;
    if (this.fresh || dx * dx + dz * dz > 64) { this.fresh = false; this.lookX = p.x; this.lookZ = p.z; this.close = this.jobs.filter(j => this.away(j) < REACH + 8); } return this.close;
  }
  done(j) { this.job = null; for (const l of this.close === this.jobs ? [this.jobs] : [this.jobs, this.close]) { const i = l.indexOf(j); if (i >= 0) l.splice(i, 1); } }
  /** how much is still waiting close to the rider */
  waiting(R = 60) { let n = 0; for (const j of this.sent.values()) if (this.away(j) < R) n++; for (const j of R > REACH ? this.jobs : this.soon()) if (this.away(j) < R) n++; return n; }
  /** the worker that sorts the shapes, or null where there is none */
  helped() {
    try {
      const w = new Worker(new URL('./solids-worker.js', import.meta.url), { type: 'module' }), zone = this.sieve.zone, keys = new Float64Array(zone.size), levels = new Float64Array(zone.size * 2); let i = 0; for (const [k, [lo, hi]] of zone) { keys[i] = k; levels[i * 2] = lo; levels[i++ * 2 + 1] = hi; }
      w.onmessage = ({ data }) => { const j = this.sent.get(data.id); this.sent.delete(data.id); if (j && data.kept) this.finish(j, { ...data.kept, cells: new Squares(data.kept.cells) }); };
      w.onerror = () => { w.terminate(); this.helper = null; for (const j of this.sent.values()) this.jobs.push(j); this.sent.clear(); this.fresh = true; }; // the page does it itself
      w.postMessage({ zone: { keys, levels, groundBand: this.sieve.groundBand } }, [keys.buffer, levels.buffer]); return w;
    } catch { return null; }
  }
  /** the nearest waiting piece */
  next() { let d = REACH, j = null; for (const k of this.soon()) { const q = this.away(k); if (q < d) { d = q; j = k; } } this.ahead = d; return j; }
  /** sorts shapes into the grid, the nearest first: in the worker, or here a little at a time */
  work(ms = 0.6) {
    if (this.plan) { const t0 = performance.now(); do if (this.plan.next().done) { this.plan = null; break; } while (ms >= 100 || !this.sieve && performance.now() - t0 < 3); if (!this.sieve) return; }
    if (this.helper && ms < 100) { while (this.sent.size < 2 && this.jobs.length) { const j = this.next(); if (!j) return; this.done(j); const id = ++this.number, { x, z, r, len, e } = j; this.sent.set(id, j); this.helper.postMessage({ id, x, z, r, len, e, ground: j.ground, pos: j.pos, ix: j.ix }); } return; }
    if (this.sent.size) { for (const j of this.sent.values()) this.jobs.push(j); this.sent.clear(); this.fresh = true; } // somebody needs all of it now
    if (!this.soon().length) return; const t0 = performance.now();
    while (this.jobs.length) {
      let j = this.job; if (!j) { j = this.job = this.next(); if (!j) break; if (this.ahead > 45) ms = Math.min(ms, 0.5); this.sieve.levels(j); if (j.lo > j.hi) { this.done(j); continue; } }
      if (this.sieve.sift(j, 1500)) { this.done(j); const kept = Sieve.kept(j); if (kept) this.finish(j, kept); }
      if (performance.now() - t0 > ms) break;
    }
    this.worst = Math.max(this.worst, performance.now() - t0);
  }
  finish(j, { tri, box, cells }) { // two detail levels of one place: keep the finer one
    this.brinks?.clear();
    const at = j.e[12] + ',' + j.e[14], size = j.len; let b = null; if (j.e[12] || j.e[14]) for (const [m, p] of this.parts) if (p.at === at && Math.hypot(p.x - j.x, p.z - j.z) < 0.3 * Math.max(p.r, j.r) /* the ground is cut into tiles with one origin: these are neighbours, not levels */) b = [m, p]; if (b) { if (b[1].size > size) return; this.parts.delete(b[0]); }
    this.parts.set(j.mesh, { tri, box, cells, seen: new Int32Array(tri.length / 9), at, size, x: j.x, z: j.z, r: j.r }); j.out = j.cells = j.pos = j.ix = null;
  }
  /** all triangles in a box; out = { t: [arrays], i: [offsets], n } */
  find(x0, y0, z0, x1, y1, z1, out) {
    out.n = 0; for (const p of this.parts.values()) { const b = p.box; if (x1 < b[0] || z1 < b[1] || x0 > b[2] || z0 > b[3]) continue; const s = ++this.stamp, T = p.tri;
      for (let a = Math.floor(x0 / C); a <= Math.floor(x1 / C); a++) for (let c = Math.floor(z0 / C); c <= Math.floor(z1 / C); c++) { const G = p.cells, h = G.find(key(a, c)); if (h >= 0) for (let q = G.S[h], end = G.S[h + 1]; q < end; q++) { const id = G.ids[q]; if (p.seen[id] === s) continue; p.seen[id] = s; const i = id * 9;
        if ((T[i] < x0 && T[i + 3] < x0 && T[i + 6] < x0) || (T[i] > x1 && T[i + 3] > x1 && T[i + 6] > x1) || (T[i + 1] < y0 && T[i + 4] < y0 && T[i + 7] < y0) || (T[i + 1] > y1 && T[i + 4] > y1 && T[i + 7] > y1) || (T[i + 2] < z0 && T[i + 5] < z0 && T[i + 8] < z0) || (T[i + 2] > z1 && T[i + 5] > z1 && T[i + 8] > z1)) continue; out.t[out.n] = T; out.i[out.n++] = i; } } } return out;
  }
  /** first thing on the line a -> b: 0..1, or 1 when the way is free */
  cast(a, b, solids = true) {
    const o = (this.tmp ??= { t: [], i: [], n: 0 }); this.find(Math.min(a.x, b.x), Math.min(a.y, b.y), Math.min(a.z, b.z), Math.max(a.x, b.x), Math.max(a.y, b.y), Math.max(a.z, b.z), o); let t = 1; const dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z; for (let k = 0; k < o.n; k++) { const u = crosses(o.t[k], o.i[k], a.x, a.y, a.z, dx, dy, dz); if (u < t) t = u; }
    if (solids) for (const s of this.solids) { const L = Math.hypot(dx, dy, dz) || 1; for (let u = 0; u < t;) { const d = s.at(a.x + dx * u, a.y + dy * u, a.z + dz * u); if (d < 0.02) { t = u; break; } u += Math.max(0.05, Math.min(d, 0.5)) / L; } } return t;
  }
  shapeOf(name, make, opt) { let s = this.shapes.get(name); if (s === undefined) { try { s = new Shape(make(), opt); } catch (e) { console.warn('shape', name, e); s = null; } this.shapes.set(name, s); } return s; }
  /** the end of solid ground on side sd (-1 left, 1 right) of the road at s, seen on the drawn shapes: metres from the middle, or 0 when
      the ground goes on. Beyond it is a drop of a metre or a gap at least half a metre wide. undefined: no road is known here yet */
  brink(s, p, sd) {
    const K = (this.brinks ??= new Map()), k = Math.round(s) * sd; if (K.has(k)) return K.get(k); const a = (this.ba ??= new THREE.Vector3()), b = (this.bb ??= new THREE.Vector3()), hw = p.w / 2, at = l => { a.set(p.x + p.rx * l * sd, p.y + 2.4, p.z + p.rz * l * sd); b.copy(a); b.y -= 3.4; const t = this.cast(a, b, false); return t >= 1 ? null : 2.4 - 3.4 * t; };
    if (at(hw - 0.5) === null) return undefined; let last = hw - 0.1, flat = true, open = 0, out = 0; for (let l = hw; l < hw + 3; l += 0.25) { const y = at(l); if (y === null) { if (++open === 2) { out = last + 0.1; break; } } else { open = 0; if (flat && Math.abs(y) < 0.45) last = l; else flat = false; } } K.set(k, out); return out;
  }
  /** beside a drop or a gap in the ground the edge of the road also holds what flies over it, so nobody drops off: { p, L, R } = metres from the middle, 0 for none */
  rail(s, P = this.path) { if (P !== this.railPath) { this.railPath = P; this.brinks?.clear(); } const T = this.ctx.terrain, p = P.at(s, this.rp ??= {}), w = p.w / 2 + 2.2; if (!T || p.kind === 'uturn') return null; const near = (this.rq ??= {}), side = sd => { let at = this.brink(s, p, sd); if (at === undefined) return (p.kind !== 'underpass' && p.y - T.height(p.x + p.rx * w * sd, p.z + p.rz * w * sd) > 0.9 ? p.w / 2 + 0.3 : 0); for (const d of [-2, -1, 1, 2]) { const k = Math.round(s + d), q = this.brinks.get(k * sd) ?? this.brink(k, P.at(k, near), sd); if (q && (!at || q < at)) at = q; } /* an arm reaches further than the hips, and the end of a gap may run at a slant */ return at; }, L = side(-1), R = side(1); return L || R ? { p, L, R } : null; }
  known(k, form) { const M = this.ctx.models ?? {}; return M[k] ? this.shapeOf(k, () => form ?? M[k].build(), POST) : null; }
  /** who stands or walks near a place right now */
  people(pos, R) { this.city ??= this.ctx.scene.children.find(c => c.name === 'city'); return (this.city?.userData.peopleNear?.(pos.x, pos.z, R) ?? []).map(([x, y, z]) => new Post(x, y, z, 0.26, 1.75)); }
  /** lamps, fences, pots and trees near a place; vehicles are added by the traffic */
  standing(pos, R = 32) {
    const out = [], m = new THREE.Matrix4(), M = this.ctx.models ?? {}, at = this.ctx.ground?.live;
    if (at) for (const c of at.values()) for (const k of POSTS) { const a = c.slots?.[k]; if (!a || !M[k]) continue; for (let i = 0; i < a.length; i += 5) { if (Math.abs(a[i] - pos.x) > R || Math.abs(a[i + 2] - pos.z) > R) continue; const s = this.known(k); if (s) out.push(new Solid(s, m.makeRotationY(a[i + 3]).setPosition(a[i], a[i + 1], a[i + 2]), k)); } }
    const city = this.city ??= this.ctx.scene.children.find(c => c.name === 'city'), done = new Set(); if (city) for (const t of city.children) { if (!t.isInstancedMesh || !/^trees/.test(t.name)) continue; const e = t.instanceMatrix.array; for (let i = 0; i < t.count; i++) { const o = i * 16, x = e[o + 12], z = e[o + 14], id = x.toFixed(1) + z.toFixed(1); if (Math.abs(x - pos.x) > R || Math.abs(z - pos.z) > R || done.has(id)) continue; done.add(id); out.push(new Post(x, e[o + 13], z, (/bougain/.test(t.name) ? 0.1 : 0.2) * Math.hypot(e[o], e[o + 2]), 3)); } }
    return out;
  }
}
