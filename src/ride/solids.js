// What bodies can hit, taken from the shapes that are drawn, so there are no invisible walls.
// Shape: a vehicle, lamp or fence as a grid of distances to its surface (negative inside).
// World: the triangles of road, kerbs, walls, piers and shops near the carriageways, in a 2 m grid.
import * as THREE from 'three';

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
export class Shape {
  /** object: a model in its own space. top: ignore everything above this height */
  constructor(object, { cell = 0.07, top = 4.6, fill = true, floor = false } = {}) {
    object.updateMatrixWorld(true); const inv = object.matrixWorld.clone().invert(), m = new THREE.Matrix4(), box = new THREE.Box3(), a = new THREE.Vector3(), meshes = []; let most = 0, end = 0;
    object.traverse(o => { if (!o.isMesh || o.userData.ghost) return; meshes.push(o); const g = o.geometry; most += g.index ? g.index.count : g.attributes.position.count; });
    const T = new Float64Array(most * 3); // nine numbers for each triangle
    for (const o of meshes) {
      const p = o.geometry.attributes.position, ix = o.geometry.index, n = ix ? ix.count : p.count, V = new Float64Array(p.count * 3); m.multiplyMatrices(inv, o.matrixWorld);
      for (let i = 0; i < p.count; i++) { a.fromBufferAttribute(p, i).applyMatrix4(m); V[i * 3] = a.x; V[i * 3 + 1] = a.y; V[i * 3 + 2] = a.z; }
      for (let i = 0; i < n; i += 3) {
        for (let k = 0; k < 3; k++) { const q = (ix ? ix.array[i + k] : i + k) * 3; T[end + k * 3] = V[q]; T[end + k * 3 + 1] = V[q + 1]; T[end + k * 3 + 2] = V[q + 2]; }
        if (Math.min(T[end + 1], T[end + 4], T[end + 7]) > top) continue; for (let k = 0; k < 9; k += 3) box.expandByPoint(a.set(T[end + k], Math.min(T[end + k + 1], top), T[end + k + 2])); end += 9;
      }
    }
    this.box = box.clone(); const size = box.getSize(a), big = Math.max(size.x, size.z); if (big > 6) cell = Math.max(cell, 0.1); const pad = 4; this.h = cell; this.min = box.min.clone().subScalar(pad * cell);
    const nx = this.nx = Math.ceil(size.x / cell) + pad * 2, ny = this.ny = Math.ceil(size.y / cell) + pad * 2, nz = this.nz = Math.ceil(size.z / cell) + pad * 2, N = nx * ny * nz, on = new Uint8Array(N), X = this.min.x, Y = this.min.y, Z = this.min.z;
    for (let t = 0; t < end; t += 9) {
      const ax = T[t], ay = T[t + 1], az = T[t + 2], bx = T[t + 3] - ax, by = T[t + 4] - ay, bz = T[t + 5] - az, cx = T[t + 6] - ax, cy = T[t + 7] - ay, cz = T[t + 8] - az, dx = bx - cx, dy = by - cy, dz = bz - cz;
      const n = Math.max(1, Math.ceil(Math.max(Math.sqrt(bx * bx + by * by + bz * bz), Math.sqrt(cx * cx + cy * cy + cz * cz), Math.sqrt(dx * dx + dy * dy + dz * dz)) / (cell * 0.7)));
      for (let i = 0; i <= n; i++) { const u = i / n, px = ax + bx * u, py = ay + by * u, pz = az + bz * u; for (let j = 0; j <= n - i; j++) { const v = j / n, x = Math.floor((px + cx * v - X) / cell), y = Math.floor((py + cy * v - Y) / cell), z = Math.floor((pz + cz * v - Z) / cell); if (y < ny && x >= 0 && y >= 0 && z >= 0 && x < nx && z < nz) on[(z * ny + y) * nx + x] = 1; } }
    }
    // a cabin or an engine bay is solid: fill every column from its lowest to its highest part; floor also closes
    // the gap under a vehicle, so nobody is pushed below a bumper
    if (fill) for (let k = 0; k < nz; k++) for (let i = 0; i < nx; i++) { let lo = -1, hi = -1; for (let j = 0; j < ny; j++) if (on[(k * ny + j) * nx + i]) { if (lo < 0) lo = j; hi = j; } if (floor && lo >= 0) lo = Math.max(0, Math.round(-Y / cell)); for (let j = lo; j >= 0 && j <= hi; j++) on[(k * ny + j) * nx + i] = 1; }
    const out = new Float32Array(N), ins = new Float32Array(N); for (let i = 0; i < N; i++) { out[i] = on[i] ? 0 : 1e8; ins[i] = on[i] ? 1e8 : 0; }
    const M = Math.max(nx, ny, nz) + 1, v = new Int32Array(M), z = new Float64Array(M + 1), g = new Float64Array(M);
    for (const f of [out, ins]) { for (let i = 0; i < N; i += nx) steps(f, nx, i); for (let k = 0; k < nz; k++) for (let i = 0; i < nx; i++) edt(f, ny, k * ny * nx + i, nx, v, z, g); for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) edt(f, nz, j * nx + i, nx * ny, v, z, g); }
    const d = this.d = out; for (let i = 0; i < N; i++) d[i] = (on[i] ? 1 - Math.sqrt(ins[i]) : Math.sqrt(out[i])) * cell; // the surface runs through the middle of the marked cells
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
const REACH = 170, C = 2, key = (i, j) => (i + 20000) * 40000 + (j + 20000), V9 = new Float64Array(9);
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
    // only what stands near a carriageway matters: 4 m squares with the road's lowest and highest level
    const zone = this.zone = new Map(), p = {}; for (const [P, a, b, st = 3] of [[path, 0, path.length], ...(ctx.route?.ways ?? []).map(w => [w.path, 0, w.path.length, 2]), ...(ctx.route ? [ctx.route.north, ctx.route.south].flatMap(R => [[R, 0, 260], [R, R.length - 260, R.length]]) : [])]) for (let s = a; s < b; s += st) { P.at(s, p); const w = p.w / 2 + 13; for (let l = -w; l <= w; l += st) { const k = key(Math.floor((p.x + p.rx * l) / 4), Math.floor((p.z + p.rz * l) / 4)), e = zone.get(k); if (!e) zone.set(k, [p.y, p.y]); else { if (p.y < e[0]) e[0] = p.y; if (p.y > e[1]) e[1] = p.y; } } }
    // the same in 64 m squares, for pieces spread over kilometres (one mesh with all landmark lamps): their fine squares are millions
    const wide = this.wide = new Map(); for (const [k, [lo, hi]] of zone) { const a = Math.floor(k / 40000) - 20000 >> 4, b = k % 40000 - 20000 >> 4, q = key(a, b), e = wide.get(q); if (!e) wide.set(q, [lo, hi, a * 64, b * 64]); else { if (lo < e[0]) e[0] = lo; if (hi > e[1]) e[1] = hi; } }
    const hear = g => { for (const c of g.children) this.add(c, true); g.addEventListener('childadded', e => this.add(e.child, true)); g.addEventListener('childremoved', e => this.drop(e.child)); };
    for (const g of ctx.scene.children) if (g.name === 'city') hear(g); ctx.scene.addEventListener('childadded', e => { if (e.child.name === 'city') hear(e.child); });
    const gr = ctx.ground; if (gr) { for (const c of gr.live.values()) if (c.group) this.add(c.group); gr.on('add', c => this.add(c.group)); gr.on('drop', c => this.drop(c.group)); }
    if (ctx.metro) this.add(ctx.metro);
  }
  /** near: only take it when it is close now (the city sends a finer piece when the rider comes near) */
  // The Metro sends three views of each span. Only its full shape can stop the rider.
  add(root, near = false) { root.updateMatrixWorld?.(true); root.traverse(o => { if (!o.isMesh || o.isInstancedMesh || o.userData.lod > 0 || !o.geometry.attributes.position?.array ) return; const ix = o.geometry.index; if (ix && !ix.array) return; if (/glass/i.test(o.material.name ?? '')) return; if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere(); const c = o.geometry.boundingSphere.center.clone().applyMatrix4(o.matrixWorld), job = { mesh: o, x: c.x, z: c.z, r: o.geometry.boundingSphere.radius, pos: o.geometry.attributes.position.array, ix: ix?.array ?? null, len: ix ? ix.array.length : o.geometry.attributes.position.count, e: o.matrixWorld.elements.slice(), i: 0, out: [], cells: new Map() }; if (!near || this.away(job) < REACH) { this.jobs.push(job); this.fresh = true; } }); }
  away(j) { const p = this.at; return p ? Math.hypot(j.x - p.x, j.z - p.z) - j.r : 0; }
  drop(root) { const gone = new Set(); root.traverse(o => { this.parts.delete(o); gone.add(o); }); if (this.jobs.some(j => gone.has(j.mesh))) { this.jobs = this.jobs.filter(j => !gone.has(j.mesh)); this.fresh = true; if (this.job && gone.has(this.job.mesh)) this.job = null; } }
  /** the waiting pieces close enough to matter. The whole road waits here (every Metro span), so it is looked through again only after 8 m of ride or when a piece comes or goes */
  soon() {
    const p = this.at; if (!p) return this.jobs; const dx = p.x - this.lookX, dz = p.z - this.lookZ;
    if (this.fresh || dx * dx + dz * dz > 64) { this.fresh = false; this.lookX = p.x; this.lookZ = p.z; this.close = this.jobs.filter(j => this.away(j) < REACH + 8); } return this.close;
  }
  done(j) { this.job = null; for (const l of this.close === this.jobs ? [this.jobs] : [this.jobs, this.close]) { const i = l.indexOf(j); if (i >= 0) l.splice(i, 1); } }
  /** the levels of the road under a piece, so that high floors are skipped at once */
  levels(j) { let lo = 1e9, hi = -1e9; if (j.r > 300) { for (const q of this.wide.values()) if (q[2] < j.x + j.r && q[2] + 64 > j.x - j.r && q[3] < j.z + j.r && q[3] + 64 > j.z - j.r) { if (q[0] < lo) lo = q[0]; if (q[1] > hi) hi = q[1]; } } else if (this.nearRoad(j)) {
      const a0 = j.a0 = Math.floor((j.x - j.r) / 4), b0 = j.b0 = Math.floor((j.z - j.r) / 4), na = j.na = Math.floor((j.x + j.r) / 4) - a0 + 1, nb = j.nb = Math.floor((j.z + j.r) / 4) - b0 + 1, G = j.grid = new Float64Array(na * nb * 2); // lowest and highest road level of each square, for a quick look by number
      for (let a = 0, o = 0; a < na; a++) for (let b = 0; b < nb; b++, o += 2) { const q = this.zone.get(key(a0 + a, b0 + b)); if (q) { G[o] = q[0] - 1.5; G[o + 1] = q[1] + 5; if (q[0] < lo) lo = q[0]; if (q[1] > hi) hi = q[1]; } else { G[o] = 1e9; G[o + 1] = -1e9; } }
    } j.lo = lo - 1.5; j.hi = hi + 5; }
  /** is there any road in the 64 m squares under the piece? Most pieces stand behind the first row of houses: they are done with this look */
  nearRoad(j) { for (let a = Math.floor((j.x - j.r) / 64); a <= (j.x + j.r) / 64; a++) for (let b = Math.floor((j.z - j.r) / 64); b <= (j.z + j.r) / 64; b++) if (this.wide.has(key(a, b))) return true; return false; }
  /** does the road come near this square, between these heights? */
  touches(j, a, b, y0, y1) { const G = j.grid, i = a - j.a0, k = b - j.b0; if (G && i >= 0 && k >= 0 && i < j.na && k < j.nb) { const o = (i * j.nb + k) * 2; return y1 > G[o] && y0 < G[o + 1]; } const q = this.zone.get(key(a, b)); return !!q && y1 > q[0] - 1.5 && y0 < q[1] + 5; }
  /** how much is still waiting close to the rider */
  waiting(R = 60) { let n = 0; for (const j of R > REACH ? this.jobs : this.soon()) if (this.away(j) < R) n++; return n; }
  /** sorts shapes into the grid, the nearest first, a little at a time */
  work(ms = 0.6) {
    if (!this.soon().length) return; const t0 = performance.now(), v = V9;
    while (this.jobs.length) {
      let j = this.job; if (!j) { let d = REACH; for (const k of this.soon()) { const q = this.away(k); if (q < d) { d = q; j = k; } } if (!j) break; this.job = j; if (d > 45) ms = Math.min(ms, 0.5); this.levels(j); if (j.lo > j.hi) { this.done(j); continue; } }
      const { pos, ix, e, out, cells } = j, end = Math.min(j.len, j.i + 1500);
      for (; j.i < end; j.i += 3) {
        // the height first: most of a house stands above the road's reach, and then nothing else is worked out
        const o0 = (ix ? ix[j.i] : j.i) * 3, o1 = (ix ? ix[j.i + 1] : j.i + 1) * 3, o2 = (ix ? ix[j.i + 2] : j.i + 2) * 3, ax = pos[o0], ay = pos[o0 + 1], az = pos[o0 + 2], bx = pos[o1], by = pos[o1 + 1], bz = pos[o1 + 2], cx = pos[o2], cy = pos[o2 + 1], cz = pos[o2 + 2];
        const Y0 = e[1] * ax + e[5] * ay + e[9] * az + e[13], Y1 = e[1] * bx + e[5] * by + e[9] * bz + e[13], Y2 = e[1] * cx + e[5] * cy + e[9] * cz + e[13], y0 = Math.min(Y0, Y1, Y2), y1 = Math.max(Y0, Y1, Y2); if (y0 > j.hi || y1 < j.lo) continue;
        const X0 = e[0] * ax + e[4] * ay + e[8] * az + e[12], X1 = e[0] * bx + e[4] * by + e[8] * bz + e[12], X2 = e[0] * cx + e[4] * cy + e[8] * cz + e[12], W0 = e[2] * ax + e[6] * ay + e[10] * az + e[14], W1 = e[2] * bx + e[6] * by + e[10] * bz + e[14], W2 = e[2] * cx + e[6] * cy + e[10] * cz + e[14], x0 = Math.min(X0, X1, X2), x1 = Math.max(X0, X1, X2), z0 = Math.min(W0, W1, W2), z1 = Math.max(W0, W1, W2);
        const a1 = Math.floor(x1 / 4), b0 = Math.floor(z0 / 4), b1 = Math.floor(z1 / 4); let near = false; for (let a = Math.floor(x0 / 4); a <= a1 && !near; a++) for (let b = b0; b <= b1; b++) if (this.touches(j, a, b, y0, y1)) { near = true; break; } if (!near) continue;
        v[0] = X0; v[1] = Y0; v[2] = W0; v[3] = X1; v[4] = Y1; v[5] = W1; v[6] = X2; v[7] = Y2; v[8] = W2;
        const id = out.length / 9; for (let k = 0; k < 9; k++) out.push(v[k]); for (let a = Math.floor(x0 / C); a <= Math.floor(x1 / C); a++) for (let b = Math.floor(z0 / C); b <= Math.floor(z1 / C); b++) { const k = key(a, b), l = cells.get(k); if (l) l.push(id); else cells.set(k, [id]); }
      }
      if (j.i >= j.len) { this.done(j); if (out.length) this.finish(j); }
      if (performance.now() - t0 > ms) break;
    }
    this.worst = Math.max(this.worst, performance.now() - t0);
  }
  finish(j) { // two detail levels of one place: keep the finer one
    this.brinks?.clear();
    const at = j.e[12] + ',' + j.e[14], size = j.len; let b = null; if (j.e[12] || j.e[14]) for (const [m, p] of this.parts) if (p.at === at) b = [m, p]; if (b) { if (b[1].size > size) return; this.parts.delete(b[0]); }
    const tri = new Float32Array(j.out), box = [1e9, 1e9, -1e9, -1e9]; for (let i = 0; i < tri.length; i += 3) { box[0] = Math.min(box[0], tri[i]); box[1] = Math.min(box[1], tri[i + 2]); box[2] = Math.max(box[2], tri[i]); box[3] = Math.max(box[3], tri[i + 2]); } this.parts.set(j.mesh, { tri, box, cells: j.cells, seen: new Int32Array(tri.length / 9), at, size });
  }
  /** all triangles in a box; out = { t: [arrays], i: [offsets], n } */
  find(x0, y0, z0, x1, y1, z1, out) {
    out.n = 0; for (const p of this.parts.values()) { const b = p.box; if (x1 < b[0] || z1 < b[1] || x0 > b[2] || z0 > b[3]) continue; const s = ++this.stamp, T = p.tri;
      for (let a = Math.floor(x0 / C); a <= Math.floor(x1 / C); a++) for (let c = Math.floor(z0 / C); c <= Math.floor(z1 / C); c++) { const l = p.cells.get(key(a, c)); if (l) for (const id of l) { if (p.seen[id] === s) continue; p.seen[id] = s; const i = id * 9;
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
  known(k) { const M = this.ctx.models ?? {}; return M[k] ? this.shapeOf(k, () => M[k].build(), { cell: 0.06, top: 3 }) : null; }
  /** who stands or walks near a place right now */
  people(pos, R) { this.city ??= this.ctx.scene.children.find(c => c.name === 'city'); return (this.city?.userData.peopleNear?.(pos.x, pos.z, R) ?? []).map(([x, y, z]) => new Post(x, y, z, 0.26, 1.75)); }
  /** lamps, fences, pots and trees near a place; vehicles are added by the traffic */
  standing(pos, R = 32) {
    const out = [], m = new THREE.Matrix4(), M = this.ctx.models ?? {}, at = this.ctx.ground?.live;
    if (at) for (const c of at.values()) for (const k of ['fence', 'hedge', 'lamp', 'planter']) { const a = c.slots?.[k]; if (!a || !M[k]) continue; for (let i = 0; i < a.length; i += 5) { if (Math.abs(a[i] - pos.x) > R || Math.abs(a[i + 2] - pos.z) > R) continue; const s = this.known(k); if (s) out.push(new Solid(s, m.makeRotationY(a[i + 3]).setPosition(a[i], a[i + 1], a[i + 2]), k)); } }
    const city = this.city ??= this.ctx.scene.children.find(c => c.name === 'city'), done = new Set(); if (city) for (const t of city.children) { if (!t.isInstancedMesh || !/^trees/.test(t.name)) continue; const e = t.instanceMatrix.array; for (let i = 0; i < t.count; i++) { const o = i * 16, x = e[o + 12], z = e[o + 14], id = x.toFixed(1) + z.toFixed(1); if (Math.abs(x - pos.x) > R || Math.abs(z - pos.z) > R || done.has(id)) continue; done.add(id); out.push(new Post(x, e[o + 13], z, (/bougain/.test(t.name) ? 0.1 : 0.2) * Math.hypot(e[o], e[o + 2]), 3)); } }
    return out;
  }
}
