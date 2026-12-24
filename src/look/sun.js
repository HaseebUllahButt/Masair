// The sun and its shadow. Light 0 holds a sharp map round the rider, light 1 a wide one that is only
// redrawn when the rider has moved on, so the long street shadows are cheap and never crawl.
import * as THREE from 'three';
import { P, sunDir, moonDir } from './palette.js';

export const DYNAMIC_LAYER = 2; // things that move: they skip the wide, remembered shadow map

export const SHADOW_ONLY = 3; // casts a shadow but is not drawn (the rider in first person)

export class Sun {
  constructor(scene, quality) {
    this.near = this.make(scene, quality.shadow, quality.shadowNear, 11, quality.shadowNear + 112, 40); this.near.color.copy(P.sunLight); this.near.intensity = P.sunPower;
    this.far = this.make(scene, quality.shadowFarSize, quality.shadowFar, quality.shadowFar * 0.34, quality.shadowFar + 112, quality.shadowFar + 30); this.far.color.setRGB(0, 0, 0); this.far.intensity = 1e-6;
    // three lets a shadow camera choose its layers only when one above 0 is set: 5 is an unused one
    this.far.shadow.camera.layers.enable(5); this.near.shadow.camera.layers.enable(DYNAMIC_LAYER); this.near.shadow.camera.layers.enable(SHADOW_ONLY);
    this.near.shadow.bias = -0.00064; this.near.shadow.normalBias = 0.03; this.far.shadow.bias = -0.0012; this.far.shadow.normalBias = 0.14;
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
    scene.add(l, l.target); return l;
  }
  place(l, p) {
    const u = l.userData, tex = u.half * 2 / l.shadow.mapSize.x, tey = u.tall * 2 / l.shadow.mapSize.y, v = this.t.copy(p).applyMatrix4(this.mi);
    v.x = Math.round(v.x / tex) * tex; v.y = Math.round(v.y / tey) * tey; v.applyMatrix4(this.m);
    l.target.position.copy(v); l.position.copy(v).addScaledVector(this.dir, u.up); l.updateMatrixWorld(); l.target.updateMatrixWorld(); l.shadow.needsUpdate = true;
  }
  /** pos = the rider, fwd = where they look */
  update(pos, fwd, loaded = false) {
    const h = this.near.userData.half, H = this.far.userData.half; _a.copy(pos).addScaledVector(fwd, H * 0.55); _a.y += 14; if (loaded) this.force = Math.max(this.force, 1);
    this.busy = false; const turn = this.frame++ % 2 !== 0 || this.force > 1; // the wide map and the mirrors take turns
    if (turn && (this.force > 0 || this.farAt.distanceTo(_a) > H * 0.09)) {
      this.busy = true; this.count++; this.farAt.copy(_a); this.place(this.far, _a); const first = this.force > 1; if (this.force) this.force--;
      if (!first) return; // the sharp map rests for this one frame, so no frame draws both
    }
    _a.copy(pos).addScaledVector(fwd, h * 0.62); _a.y += 3; this.place(this.near, _a);
  }
}
const _a = new THREE.Vector3();
