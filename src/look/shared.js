// Numbers that every material of the game can read. They are handed to each shader as it is compiled, so
// the city, the models and the road all get the same night, the same pools of light and the same headlight.
import * as THREE from 'three';
import { finish } from './film.js';
import { tiny } from './tiny.js';
import { withPieces } from '../core/pool.js';
export const shared = {
  night: { value: 0 }, lamps: { value: 0 }, eye: { value: 1 }, // eye: how far the eyes have opened in the dark, see landmarks/underpass/eyes.js
  skyK: { value: Array.from({ length: 7 }, () => new THREE.Vector4()) },
  poolT: { value: null }, poolBox: { value: new THREE.Vector4(0, 0, 1 / 320, 0) }, // corner x, corner z, 1 / size, ground height
  headP: { value: new THREE.Vector3() }, headD: { value: new THREE.Vector3(0, 0, -1) }, headC: { value: new THREE.Color(0, 0, 0) },
};
let done = false; const own = new WeakMap(), keys = new WeakMap();
/** Must run before any material is made. */
export function shareUniforms() {
  if (done) return; done = true; const plain = THREE.Material.prototype.onBeforeCompile, wrapped = new WeakMap(), plainKey = THREE.Material.prototype.customProgramCacheKey; let inside = 0;
  Object.defineProperty(THREE.Material.prototype, 'onBeforeCompile', {
    configurable: true, set(f) { own.set(this, f); wrapped.delete(this); },
    get() {
      let w = wrapped.get(this); if (w) return w; const f = own.get(this) ?? plain;
      w = function (shader, renderer) { for (const k in shared) shader.uniforms[k] ??= shared[k]; inside++; try { f.call(this, shader, renderer); if (f === plain && shader.all && this.isMeshDepthMaterial) withPieces(shader); } finally { inside--; } finish(this, shader);
        if (!inside && tiny.on && this.tiny !== undefined) shader.fragmentShader = `#define TINY\n${this.tiny.split(' ').filter(Boolean).map(k => `#define TINY_${k}\n`).join('')}` + shader.fragmentShader;
      };
      w.toString = () => f.toString(); // three tells programs apart by this text
      wrapped.set(this, w); return w;
    },
  });
  // three keeps shaders by name: the short light needs its own
  Object.defineProperty(THREE.Material.prototype, 'customProgramCacheKey', { configurable: true, set(f) { keys.set(this, f); }, get() { const f = keys.get(this) ?? plainKey, m = this; return () => (tiny.on && m.tiny !== undefined ? 'tiny ' + m.tiny : '') + f.call(m); } });
}
