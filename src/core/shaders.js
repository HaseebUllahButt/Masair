// Makes the shaders on the side, a few at a time, from the first second of the start. All at once would fill the
// line to the graphics process, and the page would stand still until most of them are done (6 s on a busy PC with
// the usual Linux path of Chrome). A shader is ready when the card has it and the page knows its numbers: then its
// first picture costs nothing more. The shadow shaders come along; three.js would make them in the first picture.
import { MeshDepthMaterial, FrontSide, BackSide, DoubleSide } from 'three';

const AT_ONCE = globalThis.__once ?? 4, SLICE = 8; // shaders in the works (one where the card cannot say that it is ready); ms of one turn
const CAST = { [FrontSide]: BackSide, [BackSide]: FrontSide, [DoubleSide]: DoubleSide }; // the side that three.js draws into a shadow map

export function shaderMaker(renderer, scene, camera) {
  const gl = renderer.getContext(), seen = new Set(), line = [], busy = [], waiting = [], shadows = new Map(); let timer = 0, watched = 0, open = false; const group = renderer.extensions.has('KHR_parallel_shader_compile') ? AT_ONCE : 1;
  // Shadow maps are drawn without the haze of the scene, but with its lights: the lights are part of a shader's name
  const dark = { traverseVisible: f => scene.traverseVisible(f) };
  const kind = (o, m) => { const g = o.geometry, a = g?.attributes ?? {}; return `${m.id} ${o.isSkinnedMesh ? 's' : o.isBatchedMesh ? 'b' + !!o._colorsTexture : o.isInstancedMesh ? 'i' + !!o.instanceColor + !!o.morphTexture : 'p'} ${a.color?.itemSize === 4} ${!!a.tangent} ${!!a.uv1} ${!!m.map} ${m.side}`; };
  function add(object, material, target) { const k = kind(object, material) + (target === dark); if (seen.has(k)) return; seen.add(k); line.push({ object, material, target, how: target === dark && { side: material.side, map: material.map, alphaMap: material.alphaMap } }); }
  function caster(o, m) { // the same choice as three.js makes in WebGLShadowMap.js
    const side = m.shadowSide ?? CAST[m.side]; let d = o.customDepthMaterial;
    if (!d) { const k = side + ' ' + (m.map?.id ?? 0); d = shadows.get(k); if (!d) shadows.set(k, d = new MeshDepthMaterial()); }
    d.side = side; d.map = m.map ?? null; d.alphaMap = m.alphaMap ?? null; return d;
  }
  function want(root) {
    root.traverse(o => { if (!o.material || !(o.isMesh || o.isPoints || o.isLine || o.isSprite)) return; for (const m of Array.isArray(o.material) ? o.material : [o.material]) { add(o, m, scene); if (o.castShadow && o.isMesh) add(o, caster(o, m), dark); } });
    go();
  }
  function make({ object, material, target, how }) {
    const was = object.material; object.material = material; Object.assign(material, how); // one shadow material serves many looks, as in three.js. compile() asks the object for its material
    try { renderer.compile({ traverse: f => f(object), traverseVisible() {} }, camera, target); } finally { object.material = was; }
    const program = renderer.properties.get(material).currentProgram; if (program && !busy.includes(program)) busy.push(program);
  }
  // One question to the card about a finished shader waits for all others in the line. So the page sends a small
  // group, looks from time to time (that look does not wait), and asks for the numbers when the whole group is there.
  let asking = false;
  function turn() {
    timer = 0; if (gl.isContextLost()) line.length = busy.length = 0; const until = performance.now() + SLICE;
    if (!asking && busy.length && busy.every(p => p.isReady())) asking = true;
    if (asking) { while (busy.length && performance.now() < until) { const p = busy.pop(); p.getUniforms(); p.getAttributes(); } if (!busy.length) asking = false; }
    if (!asking && !busy.length) while (open && line.length && busy.length < group) make(line.shift());
    if (busy.length || open && line.length) go(); else if (open) for (const ok of waiting.splice(0)) ok();
  }
  const go = () => { timer ||= setTimeout(turn, 3); };
  return {
    /** the shaders of this object and of all that hangs on it */
    want,
    /** the light of the sky is part of a shader's name too: nothing is made before it is there */
    begin() { open = true; watched = setInterval(() => want(scene), 60); want(scene); },
    /** all that stands in the scene now is ready */
    async done() { clearInterval(watched); want(scene); if (line.length || busy.length) await new Promise(ok => { waiting.push(ok); go(); }); },
    /** a thing that comes later: want it, and wait until its shaders are there. Then its first picture costs nothing more */
    async have(root) { want(root); if (line.length || busy.length) await new Promise(ok => { waiting.push(ok); go(); }); },
    get left() { return line.length + busy.length; },
  };
}
