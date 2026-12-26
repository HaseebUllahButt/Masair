// Draws the world from flat lists. For each picture three.js walks through all objects, asks each one ten questions, sorts
// them and sets up every material again: 10 million processor steps for 200 draws. Here the lists stay from picture to
// picture. They are made anew only when something is added or removed. three.js still does the frame round it (lights,
// shadow targets, the first draw of each new thing) and all special things: vehicles in one batch, the rider's skin, glass.
// How: during renderer.render the scene shows three.js only the lights, the special things and two leaders without a
// shape. When three.js comes to a leader, this file draws its lists. ?flat=0 turns it off.
import { Mesh, BufferGeometry, BufferAttribute, BatchedMesh, DataTexture, Sphere, MeshBasicMaterial, MeshDepthMaterial, Material, Object3D, Frustum, Matrix4, Matrix3, FrontSide, BackSide, DoubleSide } from 'three';
import { news } from './lane.js';
import { forPieces, knowsPieces } from './pool.js';
import { shade } from './shade.js';

// Who came, who left, which shape got another list: told by the objects themselves
let shapes = 0; const moves = [], other = new Set(); let listen = false;
for (const k of ['add', 'remove']) { const was = Object3D.prototype[k]; Object3D.prototype[k] = function (...a) { if (listen && a.length === 1 && a[0]) moves.push(this, a[0]); return was.apply(this, a); }; }
for (const k of ['setAttribute', 'deleteAttribute', 'setIndex']) { const was = BufferGeometry.prototype[k]; BufferGeometry.prototype[k] = function (...a) { if (this.inFlat) { shapes++; other.add(this); } return was.apply(this, a); }; }
const P = Object3D.prototype, SIDE = { [FrontSide]: BackSide, [BackSide]: FrontSide, [DoubleSide]: DoubleSide }, LATE = 900, M = new Matrix4(), F = new Frustum(), N = new Matrix3(), W = new Float64Array(24), ball = new Sphere(), order = []; order.spare = []; const eyeRow = (a, b) => a.order - b.order || a.m.id - b.m.id || a.many - b.many || a.d - b.d, shadeRow = (a, b) => a.many - b.many || (a.o.customDepthMaterial?.id ?? 0) - (b.o.customDepthMaterial?.id ?? 0) || a.side - b.side || a.d - b.d, farFirst = (a, b) => b.z - a.z, nearFirst = (a, b) => a.z - b.z;

class Item {
  constructor(o, up) {
    this.o = o; this.up = up; this.g = o.geometry; this.m = o.material; this.many = !!o.isInstancedMesh; this.skin = !!o.isSkinnedMesh; this.batch = !!o.isBatchedMesh; this.z = 0; this.known = false; this.h = null; /* its part of a page, pool.js */ this.shade = null; this.d = 0; this.k = -1; this.eye = { rec: null, R: null }; this.dark = { rec: null, R: null };
    this.box = Object.hasOwn(o, 'intersectsFrustum'); this.b = this.box ? o.intersectsFrustum({ intersectsBox: b => b }) : null; if (this.b && !this.b.isBox3) this.b = null; this.own = this.batch && !!o.perObjectFrustumCulled && !o.customSort && o.onBeforeRender === BatchedMesh.prototype.onBeforeRender && o.onBeforeShadow === BatchedMesh.prototype.onBeforeShadow; this.views = null; this.before = !this.own && o.onBeforeRender !== P.onBeforeRender; this.after = o.onAfterRender !== P.onAfterRender; this.shadeIn = !this.own && o.onBeforeShadow !== P.onBeforeShadow; this.shadeOut = o.onAfterShadow !== P.onAfterShadow;
  }
}

export class Flat {
  constructor(ctx) {
    const r = this.r = ctx.renderer, scene = this.scene = ctx.scene; this.ctx = ctx; this.lane = ctx.lane; this.on = !!ctx.lane && !/[?&]flat=0/.test(globalThis.location?.search ?? ''); this.again = true; this.seen = this.dead = 0; this.gone = 0; this.at = new Map(); this.where = new Set(); listen = this.on; this.items = []; this.rest = []; this.groups = []; this.ups = []; this.shown = []; this.early = []; this.late = []; this.casters = []; this.stage = []; this.queue = []; this.piles = []; this.pm = this.pc = this.ps = null; this.pl = false; this.shapes = new WeakMap(); this.shades = new Map(); this.n = 0; this.busy = false; this.leave = null; this.mark = null; /* look/sun.js: is told each thing that goes into a shadow map */ news.listen = this.on;
    const lead = order => { const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(new Float32Array(9), 3)); g.setDrawRange(0, 0); const m = new Mesh(g, new MeshBasicMaterial()); m.name = 'leader'; m.frustumCulled = false; m.renderOrder = order; m.layers.mask = -1; m.matrixAutoUpdate = false; return m; };
    this.a = lead(-1e9); this.b = lead(LATE); this.c = lead(-1e9); this.c.material.transparent = true; this.clear = []; this.row = []; this.c.onBeforeRender = (_, s, c) => this.glass(c); this.a.castShadow = true; this.a.onBeforeRender = (_, s, c) => this.pass(this.early, c); this.b.onBeforeRender = (_, s, c) => this.pass(this.late, c); this.a.onBeforeShadow = (_, o, c, light) => this.shade(light, c);
    const render = r.wholeWay ??= r.render; r.render = (s, c) => { if (s !== scene || !this.on || this.busy || s.overrideMaterial) return render.call(r, s, c); this.open(c); const all = scene.children, auto = scene.matrixWorldAutoUpdate; scene.children = this.stage; scene.matrixWorldAutoUpdate = false; this.busy = true; try { render.call(r, s, c); } finally { scene.children = all; scene.matrixWorldAutoUpdate = auto; this.busy = false; } };
  }
  /** all lists from the start */
  scan() {
    this.scans = (this.scans ?? 0) + 1; const old = new Map(this.items.map(i => [i.o, i])); this.items = []; this.rest = []; this.groups.length = this.ups.length = 0; this.at.clear(); this.where.clear(); this.gone = 0; moves.length = 0;
    for (const c of this.scene.children) this.walk(c, -1, null, old); this.sort();
  }
  walk(o, up, fresh, old) {
    let me = up; if (o.children.length) { me = this.groups.length; this.groups.push(o); this.ups.push(up); this.at.set(o, me); }
    if (o.isLight) { this.rest.push({ o, up, light: true, twin: o }); this.where.add(o); } else if (o.isMesh || o.isPoints || o.isLine || o.isSprite) {
      const plain = o.isMesh && !(o.isBatchedMesh && o._colorsTexture) && !Array.isArray(o.material) && !(o.material.transparent && o.material.side === DoubleSide && !o.material.forceSinglePass) && !o.material.transmission && !o.morphTexture && !o.geometry.isInstancedBufferGeometry && !Object.keys(o.geometry.morphAttributes).length; this.where.add(o);
      if (plain) { let i = old?.get(o); if (!i || i.g !== o.geometry || i.m !== o.material) i = new Item(o, up); else if (i.known) this.look2(i); i.up = up; i.g.inFlat = true; this.items.push(i); fresh?.push(i); } else this.rest.push({ o, up, light: false, twin: this.twin(o) }); }
    for (const c of o.children) this.walk(c, me, fresh, old);
  }
  /** has its shape still the same lists? */
  look2(i) { const n = Object.values(i.g.attributes); if (n.length !== i.n0 || n.some((q, k) => q !== i.n1[k])) { i.known = false; i.h = null; i.eye.rec = i.dark.rec = null; } }
  /** after something was added or removed: only these things */
  change() {
    if (other.size) { for (const i of this.items) if (i.known && other.has(i.g)) this.look2(i); other.clear(); } if (!moves.length) return;
    if (this.gone > 300 || moves.length > 400) { this.scan(); return; }
    const all = new Map(); for (let i = 0; i < moves.length; i += 2) all.set(moves[i + 1], moves[i]); moves.length = 0; const out = new Set(), fresh = [];
    for (const c of all.keys()) c.traverse(o => { if (this.where.has(o)) { out.add(o); this.where.delete(o); } if (this.at.has(o)) { this.at.delete(o); this.gone++; } });
    if (out.size) { const stay = l => { let k = 0; for (let i = 0; i < l.length; i++) if (!out.has(l[i].o)) l[k++] = l[i]; l.length = k; }; for (const l of [this.items, this.rest, this.early, this.late, this.clear, this.casters]) stay(l); }
    for (const c of all.keys()) {
      let top = c.parent, twice = false; while (top && top !== this.scene) { twice ||= all.has(top); top = top.parent; } if (!top || twice) continue; // not in the scene, or it comes with something above it
      const up = c.parent === this.scene ? -1 : this.at.get(c.parent); if (up === undefined) { this.scan(); return; } this.walk(c, up, fresh, null); }
    const put = (l, e, by) => { let a = 0, b = l.length; while (a < b) { const m = a + b >> 1; if (by(l[m], e) <= 0) a = m + 1; else b = m; } l.splice(a, 0, e); };
    for (const i of fresh) { this.far(i); this.note(i); put(i.clear ? this.clear : i.order < LATE ? this.early : this.late, i, eyeRow); if (i.cast) put(this.casters, i, shadeRow); } this.rows();
  }
  /** what decides in which list it stands */
  note(i) { const { o, m } = i; i.order = o.renderOrder; i.clear = m.transparent; i.casts = o.castShadow; i.cast = o.castShadow || i.shadeIn; i.side = m.side; }
  /** the same object without its children: three.js would go through them too */
  twin(o) { let t = this.shapes.get(o); if (!t) this.shapes.set(o, t = o.children.length ? Object.create(o, { children: { value: [], writable: true } }) : o); return t; }
  far(i) { const at = this.ctx.camera.position, e = i.o.matrixWorld.elements, s = i.o.boundingSphere ?? i.g.boundingSphere, x = s ? s.center.x : 0, y = s ? s.center.y : 0, z = s ? s.center.z : 0; i.d = i.box || !s ? (e[12] + x - at.x) ** 2 + (e[14] + z - at.z) ** 2 : (e[0] * x + e[4] * y + e[8] * z + e[12] - at.x) ** 2 + (e[2] * x + e[6] * y + e[10] * z + e[14] - at.z) ** 2; }
  /** the nearest first, one row of things with the same material in each picture */
  tidy() {
    const { queue } = this; if (!queue.length) return; const [l, a, b] = queue[this.n % queue.length]; for (let i = a; i < b; i++) this.far(l[i]);
    for (let i = a + 1; i < b; i++) { const e = l[i], d = e.d; let k = i - 1; while (k >= a && l[k].d > d) { l[k + 1] = l[k]; k--; } l[k + 1] = e; }
  }
  sort() {
    this.early.length = this.late.length = this.clear.length = this.casters.length = 0; for (const i of this.items) { this.far(i); this.note(i); (i.clear ? this.clear : i.order < LATE ? this.early : this.late).push(i); if (i.cast) this.casters.push(i); }
    for (const l of [this.early, this.late, this.clear]) l.sort(eyeRow); this.casters.sort(shadeRow); this.rows();
  }
  /** rows of the same material: tidy() keeps the nearest of each row first */
  rows() { this.queue.length = 0; for (const l of [this.early, this.late]) for (let i = 0; i < l.length;) { let k = i + 1; while (k < l.length && l[k].m === l[i].m && l[k].many === l[i].many && l[k].order === l[i].order) k++; if (k - i > 1) this.queue.push([l, i, k]); i = k; } }
  /** before three.js starts: what stands where, what is shown, what is new */
  open(camera) {
    const { scene, lane } = this; if (scene.matrixWorldAutoUpdate) scene.updateMatrixWorld(); if (this.again) { this.again = false; this.scan(); } else if (moves.length || other.size) this.change(); else this.tidy(); this.seen = shapes; this.n++; lane.fresh();
    const { groups, ups, shown, items, rest, stage } = this; for (let i = 0; i < groups.length; i++) shown[i] = groups[i].visible && (ups[i] < 0 || shown[ups[i]]);
    stage.length = 0; stage.push(this.a, this.b, this.c); for (let i = 0; i < rest.length; i++) { const e = rest[i]; if (e.up < 0 || shown[e.up]) stage.push(e.twin); }
    // new things, and things with another shape or material, go three.js's own way once. Settings that decide about the list: an eighth of all in each picture
    const all = lane.dead !== this.dead, part = this.n & 7; this.dead = lane.dead; let mixed = false;
    for (let i = 0; i < items.length; i++) {
      const e = items[i], o = e.o; if (!o.visible) continue; const same = o.geometry === e.g && o.material === e.m; if (same && e.known && !all && !e.skin && (i & 7) !== part) continue; if (e.up >= 0 && !shown[e.up]) continue;
      if (!same) { this.again = true; e.known = false; stage.push(this.twin(o)); continue; } if (o.castShadow !== e.casts || o.renderOrder !== e.order || e.m.transparent !== e.clear || e.m.side !== e.side) mixed = true;
      if (e.h !== null || !e.known && (e.h = this.piece(e)) !== null) { e.known = true; e.k = 0; const q = e.h.page; if (!q.known) { q.known = true; stage.push(q.stand); } continue; }
      if ((e.many ? o : e.g).lane === undefined) { e.known = false; stage.push(this.twin(o)); continue; }
      if (!e.known) { e.known = true; e.k = lane.kindOf(o); e.n1 = Object.values(e.g.attributes); e.n0 = e.n1.length; }
      if (e.skin) { const S = o.skeleton; if (S.boneTexture === null) S.computeBoneTexture(); if (S.flat !== this.n) { S.flat = this.n; S.update(); } }
    }
    if (mixed) this.sort();
  }
  /** does it lie in a page, with a shader that can draw pages? */
  piece(e) { const h = e.g.userData.pool; return h && !h.gone && !e.many && !e.skin && !e.batch && knowsPieces(e.m) && this.moved(e.o) ? h : null; }
  /** a piece waits until all of its material are there */
  pile(e, m, lit, v) {
    const h = e.h, q = h.page, R = e.g.drawRange; if (R.count === 0) return; if (this.pm !== m || this.pl !== lit) { this.pour(); this.pm = m; this.pl = lit; } if (q.n === 0) this.piles.push(q);
    const w = e.o.matrixWorld.elements, x = w[12], y = w[13], z = w[14], k = h.slot * 4, { V, W } = q; V[k] = v[0] * x + v[4] * y + v[8] * z + v[12]; V[k + 1] = v[1] * x + v[5] * y + v[9] * z + v[13]; V[k + 2] = v[2] * x + v[6] * y + v[10] * z + v[14];
    if (h.x !== x || h.y !== y || h.z !== z) { h.x = x; h.y = y; h.z = z; q.at[k] = W[k] = x; q.at[k + 1] = W[k + 1] = y; q.at[k + 2] = W[k + 2] = z; q.news++; } q.starts[q.n] = R.start * 4; q.counts[q.n] = R.count; q.who[q.n++] = h.slot;
  }
  /** draws what waits */
  pour() { const l = this.piles; if (!l.length) return; for (let i = 0; i < l.length; i++) { this.lane.pile(l[i], this.pm, this.pc, this.ps, this.pl); l[i].n = 0; } l.length = 0; }
  /** six planes of what a camera sees, as plain numbers */
  look(camera) { M.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse); F.setFromProjectionMatrix(M, camera.coordinateSystem, camera.reversedDepth); for (let i = 0; i < 6; i++) { const p = F.planes[i]; W[i * 4] = p.normal.x; W[i * 4 + 1] = p.normal.y; W[i * 4 + 2] = p.normal.z; W[i * 4 + 3] = p.constant; } N.getNormalMatrix(camera.matrixWorldInverse); }
  inside(e) {
    const o = e.o; if (!o.frustumCulled) return true; if (e.b !== null) { const { min: a, max: b } = e.b; for (let i = 0; i < 24; i += 4) { const x = W[i], y = W[i + 1], z = W[i + 2]; if (x * (x > 0 ? b.x : a.x) + y * (y > 0 ? b.y : a.y) + z * (z > 0 ? b.z : a.z) + W[i + 3] < 0) return false; } return true; } if (e.box) return o.intersectsFrustum(F); if (e.many) { if (o.boundingSphere === null) o.computeBoundingSphere(); } else if (e.g.boundingSphere === null) e.g.computeBoundingSphere();
    const s = e.many ? o.boundingSphere : e.g.boundingSphere, c = s.center, m = o.matrixWorld.elements, x = m[0] * c.x + m[4] * c.y + m[8] * c.z + m[12], y = m[1] * c.x + m[5] * c.y + m[9] * c.z + m[13], z = m[2] * c.x + m[6] * c.y + m[10] * c.z + m[14], k = -s.radius * (m[0] === 1 && m[5] === 1 ? 1 : o.matrixWorld.getMaxScaleOnAxis());
    for (let i = 0; i < 24; i += 4) if (W[i] * x + W[i + 1] * y + W[i + 2] * z + W[i + 3] < k) return false; return true;
  }
  /** most things are only moved, not turned */
  moved(o) { const w = o.matrixWorld.elements; return w[0] === 1 && w[5] === 1 && w[10] === 1 && w[1] === 0 && w[2] === 0 && w[4] === 0 && w[6] === 0 && w[8] === 0 && w[9] === 0; }
  /** which vehicles of the batch a camera sees. three.js does the same with objects for each one, and sends the list anew for each camera */
  several(e, camera, place) {
    const o = e.o, info = o._instanceInfo, all = o._geometryInfo, m = o._matricesTexture.image.data, starts = o._multiDrawStarts, counts = o._multiDrawCounts, w = o.matrixWorld.elements, step = o.geometry.index.array?.BYTES_PER_ELEMENT ?? o.geometry.index.bytes ?? 4;
    e.views ??= new Map(); let t = e.views.get(place); const first = o._indirectTexture; if (!t || t.image.width !== first.image.width) { if (!t && !e.views.size) t = first; else { t = new DataTexture(new Uint32Array(first.image.data.length).fill(0xffffffff), first.image.width, first.image.height, first.format, first.type); t.needsUpdate = true; } e.views.set(place, t); } o._indirectTexture = t;
    const list = t.image.data, sort = o.sortObjects, v = camera.matrixWorldInverse.elements; let n = 0, fresh = false; order.length = 0;
    for (let i = 0; i < info.length; i++) { const q = info[i]; if (!q.visible || !q.active) continue; const g = all[q.geometryIndex]; if (g.boundingSphere === null) o.getBoundingSphereAt(q.geometryIndex, ball);
      const b = g.boundingSphere, c = b.center, k = i * 16, lx = m[k] * c.x + m[k + 4] * c.y + m[k + 8] * c.z + m[k + 12], ly = m[k + 1] * c.x + m[k + 5] * c.y + m[k + 9] * c.z + m[k + 13], lz = m[k + 2] * c.x + m[k + 6] * c.y + m[k + 10] * c.z + m[k + 14];
      const x = w[0] * lx + w[4] * ly + w[8] * lz + w[12], y = w[1] * lx + w[5] * ly + w[9] * lz + w[13], z = w[2] * lx + w[6] * ly + w[10] * lz + w[14], r = -b.radius * Math.sqrt(Math.max(m[k] * m[k] + m[k + 1] * m[k + 1] + m[k + 2] * m[k + 2], m[k + 4] * m[k + 4] + m[k + 5] * m[k + 5] + m[k + 6] * m[k + 6], m[k + 8] * m[k + 8] + m[k + 9] * m[k + 9] + m[k + 10] * m[k + 10]));
      let out = false; for (let p = 0; p < 24; p += 4) if (W[p] * x + W[p + 1] * y + W[p + 2] * z + W[p + 3] < r) { out = true; break; } if (out) continue;
      if (sort) { const a = order.spare[order.length] ??= { i: 0, g: null, z: 0 }; a.i = i; a.g = g; a.z = -(v[2] * x + v[6] * y + v[10] * z + v[14]); order.push(a); } else { starts[n] = g.start * step; counts[n] = g.count; if (list[n] !== i) { list[n] = i; fresh = true; } n++; } }
    if (sort) { order.sort(e.m.transparent ? farFirst : nearFirst); for (const a of order) { starts[n] = a.g.start * step; counts[n] = a.g.count; if (list[n] !== a.i) { list[n] = a.i; fresh = true; } n++; } }
    if (fresh) t.needsUpdate = true; o._multiDrawCount = n; return n;
  }
  /** see-through things, the farthest first, as three.js does it */
  glass(camera) {
    this.look(camera); const { clear, row, shown } = this, mask = camera.layers.mask, m = M.elements; row.length = 0; for (let i = 0; i < clear.length; i++) { const e = clear[i], o = e.o; if (!e.known || !o.visible || o.unseen || e.up >= 0 && !shown[e.up] || !(o.layers.mask & mask) || !e.m.visible || e.many && !o.count && !e.before || !this.inside(e)) continue;
      if (e.many || e.batch) { if (o.boundingSphere === null) o.computeBoundingSphere(); } else if (e.g.boundingSphere === null) e.g.computeBoundingSphere(); const c = (o.boundingSphere ?? e.g.boundingSphere).center, w = o.matrixWorld.elements, x = w[0] * c.x + w[4] * c.y + w[8] * c.z + w[12], y = w[1] * c.x + w[5] * c.y + w[9] * c.z + w[13], z = w[2] * c.x + w[6] * c.y + w[10] * c.z + w[14]; e.z = (m[2] * x + m[6] * y + m[10] * z + m[14]) / (m[3] * x + m[7] * y + m[11] * z + m[15]); row.push(e); }
    row.sort((a, b) => a.o.renderOrder - b.o.renderOrder || b.z - a.z || a.o.id - b.o.id); this.pass(row, camera);
  }
  pass(list, camera) {
    const { r, scene, shown, lane } = this, mask = camera.layers.mask, v = camera.matrixWorldInverse.elements; this.look(camera); lane.begin(camera, N); this.pc = camera; this.ps = scene;
    for (let i = 0; i < list.length; i++) {
      const e = list[i], o = e.o; if (!e.known || !o.visible || o.unseen || e.up >= 0 && !shown[e.up] || !(o.layers.mask & mask) || !e.m.visible || e.many && !o.count && !e.before || !this.inside(e)) continue;
      if (this.leave !== null && this.leave(e, camera)) continue; if (e.own && !this.several(e, camera, camera.name)) continue; if (e.before) o.onBeforeRender(r, scene, camera, e.g, e.m, null); if (e.h !== null) this.pile(e, e.m, o.receiveShadow, v); else { if (this.piles.length) this.pour(); lane.draw(e, e.eye, o, e.m, camera, scene, this.moved(o), this.seen === shapes); } if (e.after) o.onAfterRender(r, scene, camera, e.g, e.m, null);
    }
    this.pour();
  }
  /** what is drawn into a shadow map: the same choice as in three.js. Each mix of settings keeps its own material, so none is changed back and forth */
  depth(e) {
    const { o, m } = e, c = o.customDepthMaterial, side = m.shadowSide ?? SIDE[m.side], n = e.shade; if (n !== null && n.c === c && n.side === side && n.map === m.map && n.alpha === m.alphaMap && n.test === m.alphaTest) return n.d;
    const cut = m.alphaTest > 0 && !!(m.map || m.alphaMap), map = cut || c ? m.map ?? null : null, alpha = cut || c ? m.alphaMap ?? null : null, key = [c?.id, side, map?.id, alpha?.id, m.alphaTest].join(); let d = this.shades.get(key);
    if (!d) { const own = c && (c.onBeforeCompile !== Material.prototype.onBeforeCompile || c.isShaderMaterial); d = !c ? forPieces(new MeshDepthMaterial()) : own || !this.shades.has(c) ? c : c.clone(); if (!c) { d.name = 'shade'; d.onBeforeCompile = shade; } else this.shades.set(c, c); d.side = side; d.map = map; d.alphaMap = alpha; d.alphaTest = m.alphaTest; if (own) return d; this.shades.set(key, d); }
    e.shade = { c, side, map: m.map, alpha: m.alphaMap, test: m.alphaTest, d }; return d;
  }
  shade(light, eye) {
    const { r, shown, casters, lane } = this, mask = light.layers.mask > 1 ? light.layers.mask : eye.layers.mask, v = light.matrixWorldInverse.elements; this.look(light); lane.begin(light, N); this.pc = light; this.ps = null;
    for (let i = 0; i < casters.length; i++) {
      const e = casters[i], o = e.o; if (!e.known || !o.castShadow || !o.visible || e.up >= 0 && !shown[e.up] || !(o.layers.mask & mask) || !e.m.visible || !this.inside(e)) continue; const d = this.depth(e); if (this.mark !== null) this.mark(o, light);
      if (e.own && !this.several(e, light, 'shade')) continue; if (e.shadeIn) o.onBeforeShadow(r, o, eye, light, e.g, d, null); if (e.h !== null) this.pile(e, d, o.receiveShadow, v); else { if (this.piles.length) this.pour(); lane.draw(e, e.dark, o, d, light, null, this.moved(o), this.seen === shapes); } if (e.shadeOut) o.onAfterShadow(r, o, eye, light, e.g, d, null);
    }
    this.pour();
  }
}
