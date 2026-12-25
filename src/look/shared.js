// Numbers that every material of the game can read. They are handed to each shader as it is compiled, so
// the city, the models and the road all get the same night, the same pools of light and the same headlight.
import * as THREE from 'three';
import { finish } from './film.js';
import { tiny } from './tiny.js';
export const shared = {
  night: { value: 0 }, lamps: { value: 0 }, eye: { value: 1 }, // eye: how far the eyes have opened in the dark, see landmarks/underpass/eyes.js
  skyK: { value: Array.from({ length: 7 }, () => new THREE.Vector4()) },
  poolT: { value: null }, poolBox: { value: new THREE.Vector4(0, 0, 1 / 320, 0) }, // corner x, corner z, 1 / size, ground height
  headP: { value: new THREE.Vector3() }, headD: { value: new THREE.Vector3(0, 0, -1) }, headC: { value: new THREE.Color(0, 0, 0) },
};
/** The large shaders have two versions: by day the code for lamps and night air is left out (#define DAY), see versions.js.
 *  way.day = what is in use now. heavy(material) says that a material has two versions; material.byDay is the one it uses */
export const way = { day: false }, heavy = new Set();
export function twoVersions(...list) { for (const m of list) { m.byDay = way.day; heavy.add(m); m.addEventListener('dispose', () => heavy.delete(m)); } return list[0]; }
let done = false; const own = new WeakMap(), keys = new WeakMap();
/** the same material once more, only with the other version of its shader */
export function twin(m, day) { const t = Object.create(m); t.byDay = day; own.set(t, own.get(m)); keys.set(t, keys.get(m)); return t; }
/** Must run before any material is made. */
export function shareUniforms() {
  if (done) return; done = true; const plain = THREE.Material.prototype.onBeforeCompile, wrapped = new WeakMap(), plainKey = THREE.Material.prototype.customProgramCacheKey; let inside = 0;
  Object.defineProperty(THREE.Material.prototype, 'onBeforeCompile', {
    configurable: true, set(f) { own.set(this, f); wrapped.delete(this); },
    get() {
      let w = wrapped.get(this); if (w) return w; const f = own.get(this) ?? plain;
      w = function (shader, renderer) { for (const k in shared) shader.uniforms[k] ??= shared[k]; inside++; try { f.call(this, shader, renderer); } finally { inside--; } finish(this, shader);
        if (!inside && tiny.on && this.tiny !== undefined) shader.fragmentShader = `#define TINY\n${this.tiny.split(' ').filter(Boolean).map(k => `#define TINY_${k}\n`).join('')}` + shader.fragmentShader;
        if (!inside && this.byDay) { shader.fragmentShader = '#define DAY\n' + shader.fragmentShader; shader.vertexShader = '#define DAY\n' + shader.vertexShader; } };
      w.toString = () => f.toString(); // three tells programs apart by this text
      wrapped.set(this, w); return w;
    },
  });
  // three keeps shaders by name: the two versions need two names
  Object.defineProperty(THREE.Material.prototype, 'customProgramCacheKey', { configurable: true, set(f) { keys.set(this, f); }, get() { const f = keys.get(this) ?? plainKey, m = this; return () => (m.byDay ? 'day ' : '') + (tiny.on && m.tiny !== undefined ? 'tiny ' + m.tiny : '') + f.call(m); } });
}
