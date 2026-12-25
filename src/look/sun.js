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
    this.still = this.make(null, quality.shadow, quality.shadowNear, 11, quality.shadowNear + 112, 40); this.still.shadow.camera.layers.enable(5); this.nearAt = new THREE.Vector3(1e9, 0, 0); this.stale = false;
    const clear = renderer.clear.bind(renderer), one = [this.still]; let inside = false; this.draws = 0;
    renderer.clear = (...a) => {
      const rt = renderer.getRenderTarget(), near = this.near.shadow.map; if (inside || !rt || rt !== near) return clear(...a);
      if (this.stale || !this.still.shadow.map) { this.stale = false; this.draws++; inside = true; this.still.shadow.needsUpdate = true; renderer.shadowMap.render(one, scene, this.eye); inside = false; renderer.setRenderTarget(near); }
      clear(...a); this.copy(this.still.shadow.map, near); // then three draws the moving things on top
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
