// One tiny thing in each material of the lake. Their shaders are made and drawn unseen in the start menu (shaders.later). The lake
// itself comes four kilometres later, and nothing stops the picture then.
import * as THREE from 'three';
import { waterMaterial } from './water.js';
import { farMaterial, woodMaterial } from './shore.js';
import { material as plantMaterial } from './plants.js';
import { lifeSamples } from './life.js';

const NAMES = ['tShore', 'tWave', 'tSky', 'tNight', 'tMirror', 'mirrorM', 'mirror', 'fov', 'time', 'night', 'lamps'], SIZE = { position: 3, normal: 3, color: 3, sway: 1, shade: 1 };
function thing(mat, many, ...names) {
  const g = new THREE.BufferGeometry(); for (const n of names) g.setAttribute(n, new THREE.BufferAttribute(new Float32Array(3 * SIZE[n]), SIZE[n])); g.setIndex([0, 1, 2]);
  const o = many ? new THREE.InstancedMesh(g, mat, 1) : new THREE.Mesh(g, mat); if (many) o.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(3), 3); return o;
}
export function samples(ctx) {
  const U = Object.fromEntries(NAMES.map(n => [n, { value: null }])); Object.assign(U, { mirrorM: { value: new THREE.Matrix4() }, mirror: { value: 0 }, fov: { value: new THREE.Vector2(1, 1) }, time: ctx.uniforms.time, night: ctx.uniforms.night, lamps: ctx.uniforms.lamps });
  const plants = thing(plantMaterial(ctx), true, 'position', 'normal', 'color', 'sway'), woods = thing(woodMaterial(), true, 'position', 'normal', 'shade'), land = thing(farMaterial(1), false, 'position', 'normal', 'color');
  const { city } = ctx.materials, boat = thing(city, true, 'position', 'normal'), stop = thing(ctx.city?.trees.mat ?? city, false, 'position', 'normal');
  for (const o of [plants, boat, stop]) o.castShadow = o.receiveShadow = true; return [thing(waterMaterial(U), false, 'position', 'normal' /* a sample needs the same lists as the real thing, or it is another shader */), land, woods, plants, boat, stop, ...lifeSamples(ctx)];
}
