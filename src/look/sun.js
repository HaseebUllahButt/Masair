// The sun and its shadow. Light 0 holds a sharp map round the rider, light 1 a wide one that is only
// redrawn when the rider has moved on, so the long street shadows are cheap and never crawl.
import * as THREE from 'three';
import { P, sunDir } from './palette.js';

export const DYNAMIC_LAYER = 2; // things that move: they skip the wide, remembered shadow map

export const SHADOW_ONLY = 3; // casts a shadow but is not drawn (the rider in first person)

export class Sun {
  constructor(scene, quality) {
    this.near = this.make(scene, quality.shadow, quality.shadowNear); this.near.color.copy(P.sunLight); this.near.intensity = P.sunPower;
    this.far = this.make(scene, quality.shadowFarSize, quality.shadowFar); this.far.color.setRGB(0, 0, 0); this.far.intensity = 1e-6;
    // three lets a shadow camera choose its layers only when one above 0 is set: 5 is an unused one
    this.far.shadow.camera.layers.enable(5); this.near.shadow.camera.layers.enable(DYNAMIC_LAYER); this.near.shadow.camera.layers.enable(SHADOW_ONLY);
    this.near.shadow.bias = -0.0006; this.near.shadow.normalBias = 0.03; this.far.shadow.bias = -0.0010; this.far.shadow.normalBias = 0.16;
    this.farAt = new THREE.Vector3(1e9, 0, 0); this.force = 3; this.t = new THREE.Vector3();
    // light axes, for snapping the maps to their own pixels
    this.m = new THREE.Matrix4().lookAt(sunDir, new THREE.Vector3(), new THREE.Vector3(0, 1, 0)); this.mi = this.m.clone().invert();
  }
  make(scene, size, half) {
    const l = new THREE.DirectionalLight(0xffffff, 1); l.castShadow = true; l.shadow.mapSize.set(size, size); l.shadow.autoUpdate = false;
    const c = l.shadow.camera; c.left = c.bottom = -half; c.right = c.top = half; c.near = 1; c.far = 900; l.userData.half = half; l.shadow.intensity = 1;
    // a shadow camera draws only the layers in its own mask; layer 0 is always tested by three
    scene.add(l, l.target); return l;
  }
  place(l, p) {
    const tex = l.userData.half * 2 / l.shadow.mapSize.x, v = this.t.copy(p).applyMatrix4(this.mi);
    v.x = Math.round(v.x / tex) * tex; v.y = Math.round(v.y / tex) * tex; v.applyMatrix4(this.m);
    l.target.position.copy(v); l.position.copy(v).addScaledVector(sunDir, 450); l.updateMatrixWorld(); l.target.updateMatrixWorld(); l.shadow.needsUpdate = true;
  }
  /** pos = the rider, fwd = where they look */
  update(pos, fwd, loaded = false) {
    const h = this.near.userData.half, H = this.far.userData.half; _a.copy(pos).addScaledVector(fwd, h * 0.62); this.place(this.near, _a);
    _a.copy(pos).addScaledVector(fwd, H * 0.55);
    if (loaded) this.force = Math.max(this.force, 1);
    if (this.force > 0 || this.farAt.distanceTo(_a) > H * 0.07) { this.farAt.copy(_a); this.place(this.far, _a); if (this.force) this.force--; }
  }
}
const _a = new THREE.Vector3();
