// Numbers that every material of the game can read. They are handed to each shader as it is compiled, so
// the city, the models and the road all get the same night, the same pools of light and the same headlight.
import * as THREE from 'three';
import { finish } from './film.js';
export const shared = {
  night: { value: 0 }, lamps: { value: 0 }, eye: { value: 1 }, // eye: how far the eyes have opened in the dark, see landmarks/underpass/eyes.js
  poolT: { value: null }, poolBox: { value: new THREE.Vector4(0, 0, 1 / 320, 0) }, // corner x, corner z, 1 / size, ground height
  headP: { value: new THREE.Vector3() }, headD: { value: new THREE.Vector3(0, 0, -1) }, headC: { value: new THREE.Color(0, 0, 0) },
};
let done = false;
/** Must run before any material is made. */
export function shareUniforms() {
  if (done) return; done = true; const plain = THREE.Material.prototype.onBeforeCompile, own = new WeakMap(), wrapped = new WeakMap();
  Object.defineProperty(THREE.Material.prototype, 'onBeforeCompile', {
    configurable: true, set(f) { own.set(this, f); wrapped.delete(this); },
    get() {
      let w = wrapped.get(this); if (w) return w; const f = own.get(this) ?? plain;
      w = function (shader, renderer) { for (const k in shared) shader.uniforms[k] ??= shared[k]; f.call(this, shader, renderer); finish(this, shader); };
      w.toString = () => f.toString(); // three tells programs apart by this text
      wrapped.set(this, w); return w;
    },
  });
}
