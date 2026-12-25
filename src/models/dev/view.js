import * as T from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { MODELS } from '../index.js';
import { pending, signsFrom } from '../kit.js';
import { painted, painting } from '../../core/pictures.js';
signsFrom(painting);

const query = new URLSearchParams(location.search);
const renderer = new T.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
const canvas = renderer.domElement;
document.body.append(canvas);
renderer.shadowMap.enabled = !query.has('distant');
renderer.shadowMap.type = T.PCFShadowMap;
const scene = new T.Scene(),
  camera = new T.PerspectiveCamera(33, 1, 0.015, 1000);
scene.background = new T.Color(0xffddad);
const sun = new T.DirectionalLight(0xffd18c, 3.57);
sun.castShadow = true;
sun.shadow.mapSize.set(1536, 1536);
scene.add(sun, new T.HemisphereLight(0xdbeaff, 0xeacdb3, 1.95));
const plane = new T.Mesh(new T.PlaneGeometry(800, 800), new T.MeshStandardMaterial({ color: 0x575354 }));
plane.rotation.x = -Math.PI / 2;
plane.position.y = -0.025;
plane.receiveShadow = true;
scene.add(plane);
const controls = new OrbitControls(camera, canvas);
const sel = document.querySelector('select');
for (const id in MODELS) sel.add(new Option(id, id));
const draw = () => renderer.render(scene, camera);
controls.addEventListener('change', draw);
function resize() {
  renderer.setSize(innerWidth, innerHeight);
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  draw();
}
onresize = resize;
resize();
let current, loaded;
window.show = async (id, v = 0, low = false) => {
  sel.value = id;
  const key = id + low;
  if (current && loaded !== key) {
    scene.remove(current);
    current.traverse((c) => c.geometry?.dispose());
  }
  const model = MODELS[id];
  if (loaded !== key) {
    current = (low === 'mid' ? model.mid : low && model.lod ? model.lod : model.build)();
    scene.add(current);
    loaded = key;
  }
  if ((await Promise.all(pending)).includes(false)) throw Error('Texture load failed'); await painted();
  const bounds = new T.Box3().setFromObject(current);
  const center = bounds.getCenter(new T.Vector3()),
    size = bounds.getSize(new T.Vector3());
  const radius = size.length() / 2;
  sun.position.set(1.85, 0.79, 0.68).multiplyScalar(radius * 2);
  Object.assign(sun.shadow.camera, { left: -radius, right: radius, top: radius, bottom: -radius, far: radius * 8 });
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.normalBias = radius * 0.002;
  controls.target.copy(center);
  const az = [0.57, 1.52, 3.78, 5.28][v],
    el = [0.16, 0.08, 0.23, 0.53][v];
  camera.position
    .copy(center)
    .add(
      new T.Vector3().setFromSphericalCoords(
        (radius * 1.05) / Math.sin(0.285 * Math.min(1, camera.aspect)),
        Math.PI / 2 - el,
        az,
      ),
    );
  controls.update();
  renderer.shadowMap.autoUpdate = false;
  plane.visible = false;
  draw();
  const { calls, triangles } = renderer.info.render;
  window.__stats = { calls, triangles };
  document.querySelector('output').textContent = calls + ' draws · ' + triangles + ' triangles';
  renderer.shadowMap.autoUpdate = true;
  plane.visible = true;
  draw();
  return window.__stats;
};
sel.onchange = () => window.show(sel.value);
if (query.has('shot')) document.querySelector('aside').hidden = true;
window.ids = Object.keys(MODELS);
window.lods = window.ids.filter((id) => MODELS[id].lod);
await window.show(
  query.get('m') || 'pier',
  Number(query.get('view') || 0),
  query.has('mid') ? 'mid' : query.has('low'),
);
window.__ready = true;
