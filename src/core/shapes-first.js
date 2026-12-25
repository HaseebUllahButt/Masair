// While the last shaders are made, every shape goes to the card. Else the first picture sends them all at once and takes
// a fifth of a second longer. A dry run of the picture does it, one part of the scene after the other: all materials are
// switched off for that moment, so three.js sends the shapes and draws nothing.
import { OrthographicCamera, WebGLRenderTarget } from 'three';
import { turn } from './soon.js';

export async function sendShapes(renderer, scene, camera) {
  const eye = new OrthographicCamera(-4000, 4000, 4000, -4000, 0, 6000), dot = new WebGLRenderTarget(1, 1), draw = renderer.wholeWay ?? renderer.render; // from high above: everything is in view
  eye.position.set(camera.position.x, 3000, camera.position.z); eye.rotation.x = -Math.PI / 2; eye.layers.mask = camera.layers.mask; eye.updateMatrixWorld();
  for (const part of [...scene.children]) {
    const off = new Set(); part.traverseVisible(o => { if (o.isMesh || o.isPoints || o.isLine) for (const m of [o.material].flat()) if (m?.visible) off.add(m); }); if (!off.size) continue;
    await turn(); // the shaders want a look between two parts
    const all = scene.children, target = renderer.getRenderTarget(), shade = renderer.shadowMap.enabled; for (const m of off) m.visible = false; scene.children = [...all.filter(o => o.isLight), part]; renderer.shadowMap.enabled = false; renderer.setRenderTarget(dot);
    try { draw.call(renderer, scene, eye); } finally { renderer.setRenderTarget(target); renderer.shadowMap.enabled = shade; scene.children = all; for (const m of off) m.visible = true; }
  }
  dot.dispose();
}
