// The road is closed at both ends of the ride: a row of concrete barriers, red and white, with boards above them.
// The rider sees them from far, rolls out in front of them and turns round by hand in the wide opening before.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const BACK = 5; // metres before the last known metre of road
/** one block 1.9 m long, wide at the foot, like the ones the police set up */
function block(red) {
  const p = new THREE.Shape(); for (const [i, [x, y]] of [[-0.3, 0], [0.3, 0], [0.3, 0.1], [0.14, 0.34], [0.1, 0.86], [-0.1, 0.86], [-0.14, 0.34], [-0.3, 0.1]].entries()) i ? p.lineTo(x, y) : p.moveTo(x, y);
  const g = new THREE.ExtrudeGeometry(p, { depth: 1.9, bevelEnabled: false }); g.translate(0, 0, -0.95); return paint(g, red ? 0xb3261e : 0xe9e4d8);
}
function paint(g, hex) { const c = new THREE.Color(hex), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) c.toArray(a, i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); g.deleteAttribute('uv'); return g; }
const box = (w, h, d, x, y, z, hex) => paint(new THREE.BoxGeometry(w, h, d).toNonIndexed().translate(x, y, z), hex);

/** one mesh for each end; the carriageways come and go side by side there */
export function buildEnds(route) {
  const all = new THREE.Group(), mat = Object.assign(new THREE.MeshStandardMaterial({ name: 'road end', vertexColors: true, roughness: 0.82, side: THREE.DoubleSide }), { tiny: 'SKY ROUND' }) /* the shader of the vehicle paint */; let parts = []; const m = new THREE.Matrix4(), p = {}, put = (g, a) => parts.push(g.applyMatrix4(m.makeRotationY(-a).setPosition(p.x, p.y + 0.03, p.z)));
  for (const far of [0, 1]) { parts = []; for (const R of [route.north, route.south]) {
    R.at((R === route.north) === !!far ? R.length - 1 - BACK : BACK, p); const w = p.w + 0.6, n = Math.ceil(w / 2.02), a = p.a; for (let i = 0; i < n; i++) put(block(i % 2 === 0).translate(0, 0, (i + 0.5 - n / 2) * w / n), a);
    for (const z of [-w * 0.27, w * 0.27]) { for (const e of [-0.95, 0.95]) put(box(0.07, 0.9, 0.07, 0, 1.25, z + e, 0x4b4f52), a); for (let i = 0; i < 6; i++) put(box(0.05, 0.42, 0.4, 0, 1.45, z - 1.0 + 0.4 * i, i % 2 ? 0xe9e4d8 : 0xb3261e), a); }
  }
  const g = mergeGeometries(parts); g.computeBoundingSphere(); const o = new THREE.Mesh(g, mat); o.name = 'road end'; o.castShadow = o.receiveShadow = true; all.add(o); }
  return all;
}
