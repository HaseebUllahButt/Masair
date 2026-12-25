// Fixed pieces with the same material (houses, road, land, Metro concrete) in one simple loop. three.js asks for each
// object in each picture: is it visible, is it inside, how far away is it, where does it come in the row, has a list
// changed? For a piece that stands still only "is it inside" matters. So one tiny leader mesh goes three's own way and
// sets the material; after it this file draws all pieces by the short way of lane.js, the nearest first.
// A piece joins after three.js has drawn it once. From then on its layer mask is 0, so three.js passes it by. All else
// about it stays as it was: its parent, "visible", castShadow, its own hooks. It leaves when its shape is freed.
import { Mesh, BufferGeometry, BufferAttribute, Frustum, Matrix4, Matrix3, Vector3, Sphere } from 'three';

const M = new Matrix4(), F = new Frustum(), N = new Matrix3(), S = new Sphere(), eye = new Vector3();

class Pack {
  constructor(renderer, material, like) {
    this.r = renderer; this.items = []; this.count = 0; const g = new BufferGeometry(); // one triangle without size, with the same lists as the pieces
    for (const [n, a] of Object.entries(like.attributes)) { const T = a.array?.constructor ?? { 5120: Int8Array, 5121: Uint8Array, 5122: Int16Array, 5123: Uint16Array, 5125: Uint32Array, 5126: Float32Array }[a.type]; g.setAttribute(n, new BufferAttribute(new T(3 * a.itemSize), a.itemSize, a.normalized)); } g.setIndex([0, 1, 2]);
    const m = this.leader = new Mesh(g, material); m.name = 'pack ' + material.name; m.frustumCulled = false; m.castShadow = m.receiveShadow = true; m.matrixAutoUpdate = false; m.renderOrder = material.last ?? 0;
    m.onAfterRender = (r, scene, camera, _g, mat) => this.draw(camera, scene, mat, false); m.onAfterShadow = (r, o, camera, light, _g, depth) => this.draw(light, null, depth, true);
  }
  draw(camera, scene, material, shadow) {
    const { r, items } = this, V = camera.matrixWorldInverse, v = V.elements; F.setFromProjectionMatrix(M.multiplyMatrices(camera.projectionMatrix, V), camera.coordinateSystem, camera.reversedDepth); N.getNormalMatrix(V); let n = 0;
    for (let i = 0; i < items.length; i++) {
      const o = items[i]; if (!o.visible || !o.parent?.visible || shadow && !o.castShadow) continue; const g = o.geometry;
      if (o.packed.box ? !o.intersectsFrustum(F) : !F.intersectsSphere(o.packed.ball)) continue;
      const w = o.matrixWorld.elements, e = o.modelViewMatrix.elements;
      if (o.packed.plain) { const x = w[12], y = w[13], z = w[14]; for (let k = 0; k < 12; k++) e[k] = v[k]; e[12] = v[0] * x + v[4] * y + v[8] * z + v[12]; e[13] = v[1] * x + v[5] * y + v[9] * z + v[13]; e[14] = v[2] * x + v[6] * y + v[10] * z + v[14]; e[15] = 1; if (!shadow) o.normalMatrix.copy(N); }
      else { o.modelViewMatrix.multiplyMatrices(V, o.matrixWorld); if (!shadow) o.normalMatrix.getNormalMatrix(o.modelViewMatrix); }
      if (shadow) { o.onBeforeShadow(r, o, camera, camera, g, material, null); r.renderBufferDirect(camera, null, g, material, o, null); o.onAfterShadow(r, o, camera, camera, g, material, null); }
      else { n++; o.onBeforeRender(r, scene, camera, g, material, null); r.renderBufferDirect(camera, scene, g, material, o, null); o.onAfterRender(r, scene, camera, g, material, null); }
    }
    if (!shadow) this.count = n;
  }
}

export class Packs {
  /** group: where the leaders stand. materials: those worth it */
  constructor(ctx, materials) { this.r = ctx.renderer; this.group = ctx.scene; this.on = !!ctx.lane; this.packs = new Map(); this.good = new Set(materials.filter(Boolean)); this.n = 0; }
  /** roots: groups whose children, or their children, are fixed pieces */
  update(roots, at) {
    if (!this.on || this.n++ % 8) return; for (const root of roots) if (root) for (const c of root.children) { if (c.isMesh) this.take(c); else for (const d of c.children) if (d.isMesh) this.take(d); }
    eye.copy(at); for (const p of this.packs.values()) { const L = p.items; let k = 0; for (const o of L) { if (o.geometry.lane && o.parent) { o.packed.d = eye.distanceToSquared(o.packed.ball.center); L[k++] = o; } else { o.layers.mask = 1; o.packed = null; } } L.length = k; L.sort((a, b) => a.packed.d - b.packed.d); p.leader.visible = k > 0; }
  }
  take(o) {
    if (o.layers.mask !== 1 || !o.geometry.lane || !this.good.has(o.material) || o.renderOrder !== (o.material.last ?? 0) || o.isInstancedMesh || o.customDepthMaterial || !o.receiveShadow) return; let p = this.packs.get(o.material);
    if (!p) { p = new Pack(this.r, o.material, o.geometry); this.packs.set(o.material, p); this.group.add(p.leader); }
    const e = o.matrixWorld.elements, plain = e[0] === 1 && e[5] === 1 && e[10] === 1 && !e[1] && !e[2] && !e[4] && !e[6] && !e[8] && !e[9];
    o.packed = { ball: S.clone().copy(o.geometry.boundingSphere).applyMatrix4(o.matrixWorld), box: Object.hasOwn(o, 'intersectsFrustum'), plain, d: 0 }; o.layers.mask = 0; p.items.push(o);
  }
  /** everything back to three's own way (tests) */
  stop() { for (const p of this.packs.values()) { for (const o of p.items) { o.layers.mask = 1; o.packed = null; } p.items.length = 0; p.leader.visible = false; } this.on = false; }
  start() { this.on = true; this.n = 0; }
}
