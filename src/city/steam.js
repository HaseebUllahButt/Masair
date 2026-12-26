// Steam above the pans of the kitchens. Owner: LANDMARKS. How it is called: docs/CITY.md, "Steam".
// One draw for all pans near the rider: soft cards that turn to the eye, rise, grow and fade. All movement is in the shader (look/simple.js).
import * as THREE from 'three';
import { simple } from '../look/simple.js';
const FAR = 60, PANS = 8; // metres; pans at the same time
export class Steam {
  /** at: x, y, z, size for each pan of the whole road */
  constructor(ctx, group, at) {
    this.at = at; this.cards = (ctx.quality?.level ?? 2) === 0 ? 1 : 3; this.key = ''; this.far2 = FAR * FAR;
    const g = this.geo = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-.5, -.5, 0, .5, -.5, 0, .5, .5, 0, -.5, .5, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
    this.mat = simple('steam', { transparent: true, depthWrite: false }); this.mat.name = 'steam';
    const o = this.mesh = new THREE.InstancedMesh(g, this.mat, PANS * this.cards); o.instanceMatrix.array.fill(0); o.count = 1; o.name = 'steam'; o.frustumCulled = false; o.castShadow = o.receiveShadow = false; o.userData.lod = 1; o.matrixAutoUpdate = false; o.renderOrder = 5; o.visible = false; group.add(o);
  }
  /** once in each picture; p = the rider */
  update(p) {
    if (!this.at.length) return; const near = []; for (let i = 0; i < this.at.length && near.length < PANS; i++) { const a = this.at[i], x = a[0] - p.x, z = a[2] - p.z; if (x * x + z * z < this.far2) near.push(i); }
    const key = near.join(); if (key === this.key) { if (!near.length) this.mesh.visible = false; return; } this.key = key; let k = 0;
    const m = this.mesh.instanceMatrix; // no true matrix: the place, the size of the pan and the start of each card (look/simple.js)
    for (const i of near) for (let c = 0; c < this.cards; c++, k++) { const [x, y, z, w] = this.at[i], o = k * 16; m.array[o] = w; m.array[o + 1] = i * .37 % 1 + c / this.cards; m.array[o + 12] = x; m.array[o + 13] = y; m.array[o + 14] = z; m.array[o + 15] = 1; } m.needsUpdate = true; this.mesh.count = Math.max(1, k); this.mesh.visible = k > 0;
  }
  dispose() { this.mesh.removeFromParent(); this.geo.dispose(); this.mat.dispose(); }
}
