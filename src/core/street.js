// Things on the median: fence, lamps, flower pots. The real models stand near the rider; further away
// light copies take over, so a kilometre of fence costs almost nothing.
import * as THREE from 'three';
import { ownDepth } from './kinds.js';
import { solid } from '../look/solid.js';
const NEAR = 30;

function cheapFence() {
  const p = [], c = [], n = []; const b = (x0, y0, z0, x1, y1, z1, col) => { const g = new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0).translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2).toNonIndexed(); p.push(...g.attributes.position.array); n.push(...g.attributes.normal.array); for (let i = 0; i < g.attributes.position.count; i++) c.push(...col); };
  const iron = [0.035, 0.042, 0.038], green = [0.060, 0.120, 0.030]; b(-0.3, 0.2, -2, 0.3, 0.62, 2, green); for (const y of [0.36, 1.5]) b(-0.022, y - 0.025, -2, 0.022, y + 0.025, 2, iron); for (let i = 0; i < 4; i++) { const z = -2 + i; b(-0.018, 0.36, z - 0.018, 0.018, i % 2 ? 1.6 : 1.9, z + 0.018, iron); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); return g;
}
function cheapLamp() {
  const gs = [], add = (g) => gs.push(g.toNonIndexed()); add(new THREE.CylinderGeometry(0.06, 0.12, 10.4, 5, 1, true).translate(0, 5.2, 0)); add(new THREE.BoxGeometry(0.5, 0.7, 0.5).translate(0, 0.35, 0)); for (const s of [-1, 1]) { add(new THREE.BoxGeometry(2.5, 0.08, 0.08).rotateZ(s * 0.38).translate(s * 1.2, 10.5, 0)); add(new THREE.BoxGeometry(0.8, 0.13, 0.3).translate(s * 2.4, 11, 0)); }
  const p = [], n = []; for (const g of gs) { p.push(...g.attributes.position.array); n.push(...g.attributes.normal.array); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(p.length).fill(0.2), 3)); return g;
}

export async function createStreet(ctx, { ground, ride }) {
  const group = new THREE.Group(); group.name = 'street'; ctx.scene.add(group); const M = ctx.models ?? {}, mat = solid(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, metalness: 0.1, side: THREE.DoubleSide, shadowSide: THREE.BackSide })), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), one = new THREE.Vector3(1, 1, 1), pos = new THREE.Vector3();
  const inst = (g, m, n, shadow = true) => { const i = new THREE.InstancedMesh(g, m, n); i.count = 0; i.frustumCulled = false; i.castShadow = shadow; i.receiveShadow = true; group.add(ownDepth(i)); return i; };
  const sets = {}; // name -> { near: [InstancedMesh], far, radius }
  const def = (name, farG, nNear, nFar, radius) => { const near = []; if (M[name]) try { M[name].build().traverse(o => { if (o.isMesh) near.push(inst(o.geometry, o.material, nNear)); }); } catch (e) { console.warn('street model', name, e); } sets[name] = { near, far: farG ? inst(farG, mat, nFar, false) : null, radius: near.length ? radius : 0 }; };
  // the fine model does not draw its own shadow: the light copy, seen only by the sun, casts it
  const lend = (name, farG, n) => { const s = sets[name]; if (!s.near.length) return; for (const i of s.near) i.castShadow = false; const i = inst(farG, mat, n); i.layers.set(ctx.shadowLayer); s.near.push(i); };
  const bed = { visible: true, userData: { plants: [] } }; // the hedges: the page draws their leaves with the trees (city/trees.js)
  def('fence', cheapFence(), 28, 900, NEAR); def('lamp', cheapLamp(), 10, 160, 130); def('planter', null, 60, 0, 70); lend('fence', cheapFence(), 28);
  const last = new THREE.Vector3(1e9, 0, 0); let dirty = true; ground.on('add', () => { dirty = true; }); ground.on('drop', () => { dirty = true; });
  function refresh() {
    last.copy(ride.pos); dirty = false; const poles = []; for (const k in sets) for (const i of [...sets[k].near, sets[k].far]) if (i) i.count = 0;
    const green = []; for (const c of ground.live.values()) { const a = c.slots?.hedge; if (!a) continue; for (let i = 0; i < a.length; i += 5) {
      if (Math.hypot(a[i] - last.x, a[i + 2] - last.z) > 260) continue; const seed = Math.imul(Math.round(a[i] * 31 + a[i + 2] * 109), 0x45d9f3b) >>> 0, low = a[i + 4] === 1, u = Math.sin(a[i + 3]), v = Math.cos(a[i + 3]);
      for (let k = -1; k < 2; k++) { const q = seed >>> (k + 1) * 7 & 127; green.push(4, a[i] + u * k * 1.33, a[i + 1] - .02, a[i + 2] + v * k * 1.33, .69, (low ? .46 : .54) + q * .0009, low ? .25 : .30, a[i + 3] + (q & 1 ? 1.5708 : -1.5708), .4 + q * .0016); }
    } }
    const trees = ctx.city?.trees; if (trees) { bed.userData.plants = green; trees.beds.add(bed); trees.dirty = true; } else dirty = true;
    for (const c of ground.live.values()) for (const k in sets) { const a = c.slots?.[k]; if (!a) continue; const s = sets[k]; for (let i = 0; i < a.length; i += 5) {
      const d = Math.hypot(a[i] - last.x, a[i + 2] - last.z), near = d < s.radius; if (!near && !s.far) continue; if (d > 760) continue; if (k === 'lamp') poles.push(a[i], a[i + 1], a[i + 2], a[i + 3]); m4.compose(pos.set(a[i], a[i + 1], a[i + 2]), q.setFromAxisAngle(up, a[i + 3]), one);
      for (const im of near ? s.near : [s.far]) if (im.count < im.instanceMatrix.count) im.setMatrixAt(im.count++, m4);
    } }
    const was = ctx.lampSlots; if (!was || was.length !== poles.length || poles.some((v, i) => v !== was[i])) ctx.lampSlots = poles; // the same list: the lights of the night stay as they are
    for (const k in sets) for (const i of [...sets[k].near, sets[k].far]) if (i) { i.instanceMatrix.needsUpdate = true; i.visible = i.count > 0; }
  }
  return { update() { if (dirty || last.distanceToSquared(ride.pos) > 36) refresh(); } };
}
