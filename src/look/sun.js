// The sun and its shadow. Light 0 holds a sharp map round the rider, light 1 a wide one further out.
// Both remember everything that stands still and are only redrawn when the rider has moved on. Into the
// sharp one the moving things (rider, traffic, people) are drawn afresh every frame, over a kept copy.
import * as THREE from 'three';
import { P, sunDir, moonDir } from './palette.js';

export const DYNAMIC_LAYER = 2; // things that move: they skip the wide, remembered shadow map

export const SHADOW_ONLY = 3; // casts a shadow but is not drawn (the rider in first person)

export class Sun {
  constructor(scene, quality, renderer) {
    this.r = renderer;
    this.near = this.make(scene, quality.shadow, quality.shadowNear, 11, quality.shadowNear + 112, 40); this.near.color.copy(P.sunLight); this.near.intensity = P.sunPower;
    this.far = this.make(scene, quality.shadowFarSize, quality.shadowFar, quality.shadowFar * 0.34, quality.shadowFar + 112, quality.shadowFar + 30); this.far.color.setRGB(0, 0, 0); this.far.intensity = 1e-6;
    // three lets a shadow camera choose its layers only when one above 0 is set: 5 is an unused one
    this.far.shadow.camera.layers.enable(5); this.near.shadow.camera.layers.set(DYNAMIC_LAYER); this.near.shadow.camera.layers.enable(SHADOW_ONLY);
    // about 2.75 map pixels: with less, a low sun along the side of a van draws its own shadow in waves on it
    this.near.shadow.bias = -0.00064; this.near.shadow.normalBias = Math.max(0.1, 5.5 * quality.shadowNear / quality.shadow); this.far.shadow.bias = -0.0012; this.far.shadow.normalBias = 0.14;
    // a third light that never shines: its map is the kept copy of what stands still near the rider
    this.still = this.make(null, quality.shadow, quality.shadowNear, 11, quality.shadowNear + 112, 40); this.still.shadow.camera.layers.enable(5); this.nearAt = new THREE.Vector3(1e9, 0, 0); this.stale = true;
    { const { x, y } = this.still.shadow.mapSize, m = this.still.shadow.map = new THREE.WebGLRenderTarget(x, y), d = m.depthTexture = new THREE.DepthTexture(x, y, THREE.UnsignedIntType); d.format = THREE.DepthFormat; d.compareFunction = null; d.minFilter = d.magFilter = THREE.NearestFilter; this.still.shadow.camera.updateProjectionMatrix(); /* three does this only when it makes the map itself */ } // a plain picture of depths, which Wipe can read
    this.wipe = new Wipe(renderer, this); const clear = renderer.clear.bind(renderer), one = [this.still], maps = [this.near, this.far, this.still]; let inside = false; this.draws = 0;
    renderer.clear = (...a) => {
      const rt = renderer.getRenderTarget(), light = rt && maps.find(l => l.shadow.map === rt); if (!light) return clear(...a);
      this.wipe.watch(light === this.near); // three draws the things of this map now
      if (light !== this.near || inside) return clear(false, true, false); let whole = this.last !== rt;
      if (this.stale) { this.stale = false; this.draws++; inside = true; this.still.shadow.needsUpdate = true; renderer.shadowMap.render(one, scene, this.eye); inside = false; renderer.setRenderTarget(rt); this.wipe.watch(true); whole = true; }
      this.last = rt; if (whole || !this.wipe.run()) { clear(false, true, false); this.copy(this.still.shadow.map, rt); } this.wipe.n = 0;
    };
    this.farAt = new THREE.Vector3(1e9, 0, 0); this.force = 3; this.count = 0; this.frame = 0; this.t = new THREE.Vector3();
    this.m = new THREE.Matrix4(); this.mi = new THREE.Matrix4(); this.aim(sunDir);
  }
  /** the light comes from here now (sun or moon) */
  aim(dir) { this.dir = dir; this.m.lookAt(dir, new THREE.Vector3(), new THREE.Vector3(0, 1, 0)); this.mi.copy(this.m).invert(); this.force = Math.max(this.force ?? 0, 2); } // light axes, for snapping the maps to their own pixels
  /** f = 0 golden, 1 night */
  fade(f) {
    const moon = f > 0.5, d = moon ? moonDir : sunDir; if (d !== this.dir) this.aim(d); const k = Math.min(1, Math.abs(f * 2 - 1) * 1.15);
    this.near.color.copy(moon ? P.moonLight : P.sunLight); this.near.intensity = (moon ? P.moonPower : P.sunPower) * k * k + 1e-5;
  }
  // The sun is low, so a map that is wide but not tall already covers a long stretch of ground.
  // The tallest roofs throw shadows about 110 m long: nothing further up the light needs drawing.
  // half = half width across the light, tall = half height, up / down = how far towards and past the light it looks
  make(scene, size, half, tall, up, down) {
    const l = new THREE.DirectionalLight(0xffffff, 1); l.castShadow = true; l.shadow.mapSize.set(size, size / 2); l.shadow.autoUpdate = false;
    const c = l.shadow.camera; c.left = -half; c.right = half; c.bottom = -tall; c.top = tall; c.near = 1; c.far = up + down; l.userData = { half, tall, up }; l.shadow.intensity = 1;
    // a shadow camera draws only the layers in its own mask; layer 0 is always tested by three
    scene?.add(l, l.target); return l;
  }
  copy(from, to) {
    const r = this.r, gl = r.getContext(), s = r.state, fb = t => r.properties.get(t).__webglFramebuffer; s.bindFramebuffer(gl.READ_FRAMEBUFFER, fb(from)); s.bindFramebuffer(gl.DRAW_FRAMEBUFFER, fb(to));
    gl.blitFramebuffer(0, 0, from.width, from.height, 0, 0, to.width, to.height, gl.DEPTH_BUFFER_BIT, gl.NEAREST); s.bindFramebuffer(gl.READ_FRAMEBUFFER, null); s.bindFramebuffer(gl.FRAMEBUFFER, fb(to));
  }
  place(l, p) {
    const u = l.userData, tex = u.half * 2 / l.shadow.mapSize.x, tey = u.tall * 2 / l.shadow.mapSize.y, v = this.t.copy(p).applyMatrix4(this.mi);
    v.x = Math.round(v.x / tex) * tex; v.y = Math.round(v.y / tey) * tey; v.applyMatrix4(this.m);
    l.target.position.copy(v); l.position.copy(v).addScaledVector(this.dir, u.up); l.updateMatrixWorld(); l.target.updateMatrixWorld(); l.shadow.needsUpdate = true;
  }
  /** may a thing of radius r, from height y to top, throw a shadow into the wide map of a rider at p who looks along dir? With room for the way until the next look */
  reach(p, dir) {
    const { half: H, tall: V } = this.far.userData, e = this.mi.elements, cx = p.x + dir.x * H * 0.55, cy = p.y + 14, cz = p.z + dir.z * H * 0.55;
    return (x, y, z, top, r) => { const dx = x - cx, dz = z - cz, up = e[1] * dx + e[9] * dz, a = up + e[5] * (y - cy), b = up + e[5] * (top - cy); return Math.abs(e[0] * dx + e[4] * (y - cy) + e[8] * dz) < H + 34 + r && Math.min(a, b) < V + 12 + r && Math.max(a, b) > -V - 12 - r; };
  }
  /** pos = the rider, fwd = where they look, eye = the camera */
  update(pos, fwd, eye) {
    const h = this.near.userData.half, H = this.far.userData.half, all = this.force > 1, turn = this.frame++ % 2 !== 0; if (this.soon > 0 && --this.soon === 0) this.force = Math.max(this.force, 1); this.eye = eye ?? this.eye; if (this.frame % 150 === 1) this.again = true; this.busy = false; // the maps and the mirrors take turns
    _a.copy(pos).addScaledVector(fwd, h * 0.66); _a.y += 3; const d = this.nearAt.distanceTo(_a) / h, wide = _b.copy(pos).addScaledVector(fwd, H * 0.55); wide.y += 14; this.near.shadow.needsUpdate = true;
    if (all || (turn || d > 0.45) && (d > 0.20 || this.again)) { this.nearAt.copy(_a); this.place(this.near, _a); this.place(this.still, _a); this.stale = true; this.again = false; if (!all) return; }
    if (all || turn && (this.force > 0 || this.farAt.distanceTo(wide) > H * 0.09)) { if (this.wet && !all) { this.waits = true; return; } this.waits = false; this.busy = true; this.count++; this.farAt.copy(wide); this.place(this.far, wide); if (this.force) this.again = true; if (this.force) this.force--; }
  }
}
const _a = new THREE.Vector3();
const _b = new THREE.Vector3();

/** The near map shows still and moving things. In each picture only the places where something moved in the picture before are
 *  taken from the kept map again: a few small fields and not a million points. Also: shadow maps need no colours, so none are written. */
const MOST = 96;
class Wipe {
  constructor(renderer, sun) {
    this.sun = sun; this.n = 0; this.full = false; this.part = 0; this.fields = Array.from({ length: MOST }, () => new THREE.Vector4()); this.s = new THREE.Sphere(); this.m = new THREE.Matrix4();
    const mat = this.mat = new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, uniforms: { fields: { value: this.fields }, kept: { value: null } }, depthFunc: THREE.AlwaysDepth, colorWrite: false, side: THREE.DoubleSide,
      vertexShader: `uniform vec4 fields[ ${MOST} ]; void main() { vec4 f = fields[ gl_VertexID / 6 ]; int k = gl_VertexID % 6; gl_Position = vec4( mix( f.xy, f.zw, vec2( k == 1 || k == 2 || k == 4, k == 2 || k == 4 || k == 5 ) ) * 2.0 - 1.0, 0.0, 1.0 ); }`,
      fragmentShader: 'precision highp float; uniform highp sampler2D kept; out vec4 c; void main() { gl_FragDepth = texelFetch( kept, ivec2( gl_FragCoord.xy ), 0 ).r; c = vec4( 1.0 ); }' }); mat.name = 'wipe';
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(MOST * 18), 3)); this.quad = new THREE.Mesh(g, mat);
    const draw = this.draw = renderer.renderBufferDirect; let near = false; // during a shadow map only: every draw goes through here
    const seen = (camera, scene, geometry, material, object, group) => {
      if (camera !== sun.near.shadow.camera && camera !== sun.far.shadow.camera && camera !== sun.still.shadow.camera) { renderer.renderBufferDirect = draw; return draw(camera, scene, geometry, material, object, group); }
      if (material.colorWrite) material.colorWrite = false; if (near && camera === sun.near.shadow.camera) this.mark(object); draw(camera, scene, geometry, material, object, group);
    };
    this.watch = on => { near = on; renderer.renderBufferDirect = seen; };
    /** core/flat.js draws most things without three's own function: it tells here what goes into a map */
    this.join = flat => { const depth = flat.depth.bind(flat); flat.depth = e => { const d = depth(e); if (d.colorWrite) d.colorWrite = false; return d; }; flat.mark = (o, light) => { if (near && light === sun.near.shadow.camera) this.mark(o); }; };
  }
  field(c, r) {
    const { near } = this.sun, e = near.shadow.matrix.elements, u = e[0] * c.x + e[4] * c.y + e[8] * c.z + e[12], v = e[1] * c.x + e[5] * c.y + e[9] * c.z + e[13], w = near.shadow.mapSize, a = r / (near.userData.half * 2) + 3 / w.x, b = r / (near.userData.tall * 2) + 3 / w.y;
    if (u + a <= 0 || v + b <= 0 || u - a >= 1 || v - b >= 1) return; if (this.n >= MOST) { this.full = true; return; } this.fields[this.n++].set(Math.max(0, u - a), Math.max(0, v - b), Math.min(1, u + a), Math.min(1, v + b));
  }
  /** this thing is drawn into the near map: which fields of the map does it cover? */
  mark(o) {
    const { s, m } = this, g = o.geometry, size = k => Math.sqrt(Math.max(k[0] * k[0] + k[1] * k[1] + k[2] * k[2], k[4] * k[4] + k[5] * k[5] + k[6] * k[6], k[8] * k[8] + k[9] * k[9] + k[10] * k[10]));
    if (o.isBatchedMesh) { const L = o._instanceInfo; for (let i = 0; i < L.length; i++) if (L[i].visible && L[i].active) { o.getMatrixAt(i, m); o.getBoundingSphereAt(L[i].geometryIndex, s); s.center.applyMatrix4(m).applyMatrix4(o.matrixWorld); this.field(s.center, s.radius * size(m.elements) + 0.1); } return; }
    if (!g.boundingSphere) g.computeBoundingSphere(); const b = g.boundingSphere;
    if (o.isInstancedMesh) { for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, m); s.center.copy(b.center).applyMatrix4(m).applyMatrix4(o.matrixWorld); this.field(s.center, b.radius * size(m.elements) + 0.4); } return; }
    s.center.copy(b.center).applyMatrix4(o.matrixWorld); this.field(s.center, b.radius * size(o.matrixWorld.elements) + 0.4); // arms and legs bend past their resting shape
  }
  /** puts the kept map back at the marked fields. false: that is not worth it, or not possible: copy the whole map */
  run() {
    const { n, sun, quad, mat } = this; let area = 0; for (let i = 0; i < n; i++) { const f = this.fields[i]; area += (f.z - f.x) * (f.w - f.y); } this.part = area; if (this.full || area > 0.7) { this.full = false; return false; } if (!n) return true;
    mat.uniforms.kept.value = sun.still.shadow.map.depthTexture; mat.uniformsNeedUpdate = true; quad.geometry.setDrawRange(0, n * 6); this.draw(sun.near.shadow.camera, null, quad.geometry, mat, quad, null); return true;
  }
}
