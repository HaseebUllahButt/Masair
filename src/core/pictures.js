// Loads the pictures of the game and sends them to the graphics card during the start: a stack goes up some layers in each
// turn, and nothing is left for the first picture of the ride (that cost a stop of half a second and more).
import * as THREE from 'three';
import { startWorker } from './start-worker.js';
const root = (import.meta.env?.BASE_URL ?? '/') + 'tex/', turn = () => new Promise(r => setTimeout(r));

// AVIF files: half the bytes of WebP and closer to the source, as they keep the full colour detail of the bump maps.
// tools/core/avif.py makes them, vite.config.js lists those that fit their WebP file. An old browser gets the WebP.
const small = new Set(typeof __AVIF__ === 'undefined' ? [] : __AVIF__), get = async file => { const r = await fetch(root + file); if (!r.ok) throw Error('no picture ' + file); return createImageBitmap(await r.blob(), { colorSpaceConversion: 'none', premultiplyAlpha: 'none' }); };
// a picture of 1 x 1 tells an old browser from a lost download
let asked; const reads = () => asked ??= fetch('data:image/avif;base64,AAAAIGZ0eXBhdmlmAAAAAGF2aWZtaWYxbWlhZk1BMUEAAADrbWV0YQAAAAAAAAAhaGRscgAAAAAAAAAAcGljdAAAAAAAAAAAAAAAAAAAAAAOcGl0bQAAAAAAAQAAAB5pbG9jAAAAAEQAAAEAAQAAAAEAAAETAAAAHwAAAChpaW5mAAAAAAABAAAAGmluZmUCAAAAAAEAAGF2MDFDb2xvcgAAAABqaXBycAAAAEtpcGNvAAAAFGlzcGUAAAAAAAAAAQAAAAEAAAAQcGl4aQAAAAADCAgIAAAADGF2MUOBIAAAAAAAE2NvbHJuY2x4AAEADQAGgAAAABdpcG1hAAAAAAAAAAEAAQQBAoMEAAAAJ21kYXQSAAoHOAAGkBDQaTISGUJjBMPPPPNAAACQQMkcYUcg').then(r => r.blob()).then(createImageBitmap).then(b => { b.close(); return true; }, () => false);
/** the name has no ending */
async function pictureFile(name) { return name + (small.has(name) && await reads() ? '.avif' : '.webp'); }
export async function picture(name) { return get(await pictureFile(name)); }
function set(t, srgb, aniso) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = aniso; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; return t; }
export async function repeated(name, renderer, srgb, aniso) { const im = await picture(name), t = set(new THREE.Texture(im), srgb, aniso); t.flipY = false; t.needsUpdate = true; await turn(); renderer.initTexture(t); return t; }

// ---- pictures that are painted or cut up: picture-worker.js does it off the page
let worker = null, n = 0; const wait = new Map(), address = async name => new URL(root + await pictureFile(name), document.baseURI).href;
/** the points of a picture: see picture-worker.js. name or names have no ending */
export async function points({ name, names, ...q }) {
  if (name) q.url = await address(name); if (names) q.urls = await Promise.all(names.map(address));
  if (!worker) { const w = worker = startWorker(() => new Worker(new URL('./picture-worker.js', import.meta.url), { type: 'module' })), all = e => { if (worker === w) worker = null; w.terminate(); for (const [, no] of wait.values()) no(Error(e.message || 'no picture worker')); wait.clear(); }; w.onmessage = ({ data: d }) => { const j = wait.get(d.key); wait.delete(d.key); d.error ? j[1](Error(d.error)) : j[0](d); idle(); }; w.onerror = all; }
  clearTimeout(bored); return new Promise((ok, no) => { wait.set(++n, [ok, no]); worker.postMessage({ ...q, key: n }); });
}
/** a picture that the worker paints (PAINT in picture-worker.js): empty now, its points come later.
 *  Never paint on a canvas of the page: the first one opens a second line to the card, and the page stood 140 ms for it in a first start */
const jobs = new Set(), fresh = []; export function painting(paint, q) {
  const t = new THREE.DataTexture(); t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = t.flipY = true; t.colorSpace = THREE.SRGBColorSpace;
  const job = points({ paint, ...q }).then(({ list, wide, high }) => { t.image = { data: list, width: wide, height: high }; t.needsUpdate = true; fresh.push(t); jobs.delete(job); }); jobs.add(job); job.catch(() => {}); return t;
}
/** when all have their points: the new ones, not yet on the card */
export const painted = () => Promise.all(jobs).then(() => fresh.splice(0));
/** the soft dark patch under a vehicle: a square of 64 points that fades at its edge */
export function patch() {
  const d = new Uint8Array(64 * 64 * 4); for (let i = 0; i < 4096; i++) { const e = Math.max(0, 1 - Math.max(Math.abs((i % 64) / 31.5 - 1), Math.abs((i >> 6) / 31.5 - 1))), f = Math.min(1, e / 0.34); d[i * 4 + 3] = Math.round(255 * f * f * (3 - 2 * f)); }
  const t = new THREE.DataTexture(d, 64, 64); t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t;
}
/** nothing asked for 5 seconds: the worker goes. The next question brings a new one */
let bored = 0; const idle = () => { clearTimeout(bored); if (!wait.size) bored = setTimeout(() => { worker?.terminate(); worker = null; }, 5000); };

/** a stack of square pictures: one from each file, or one sheet of across x across pictures */
export async function stack(size, renderer, srgb, aniso, names, across) {
  const { list, layers } = await points({ names, size, across }), few = Math.max(1, Math.floor(4e6 / (size * size * 4))); // some 4 MB in one turn
  const t = set(new THREE.DataArrayTexture(list, size, size, layers), srgb, aniso);
  t.mipmapsAutoUpdate = false; t.source.dataReady = false; t.needsUpdate = true; renderer.initTexture(t); t.source.dataReady = true; // only the room for it
  for (let i = 0; i < layers;) { await turn(); for (let k = 0; k < few && i < layers; k++) t.addLayerUpdate(i++); t.needsUpdate = true; renderer.initTexture(t); }
  const gl = renderer.getContext(); renderer.state.bindTexture(gl.TEXTURE_2D_ARRAY, renderer.properties.get(t).__webglTexture); gl.generateMipmap(gl.TEXTURE_2D_ARRAY); renderer.state.unbindTexture(); // once at the end. A change of three's own two switches would start a new picture
  t.image.data = null; return t; // the card has it now
}

/** the uniform comes back at once, so that its shader can be made during the download; the picture is there after await u.ready */
export function coming(picture) { const u = { value: null }; u.ready = picture.then(t => { u.value = t; }); return u; }

/** Two pictures of the same ground in one: red = how bright the first one is, green and alpha = the two slopes of the bump picture, twice as
 *  steep for more steps. The card makes it, once. A dot then reads one picture instead of two, and half the memory has to come in. */
export async function packed(renderer, colour, bumps, aniso, shaders) {
  const { width: w, height: h } = colour.image, rt = new THREE.WebGLRenderTarget(w, h, { depthBuffer: false, generateMipmaps: true }); set(rt.texture, true, aniso);
  const mat = new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, uniforms: { a: { value: colour }, b: { value: bumps } }, depthTest: false, depthWrite: false, vertexShader: 'void main() { gl_Position = vec4( gl_VertexID == 1 ? 3.0 : -1.0, gl_VertexID == 2 ? 3.0 : -1.0, 0.0, 1.0 ); }',
    fragmentShader: `precision highp float; uniform sampler2D a, b; out vec4 o; void main() { vec2 u = gl_FragCoord.xy / vec2( ${w}.0, ${h}.0 ), n = clamp( ( textureLod( b, u, 0.0 ).xy - 0.5 ) * 2.0 + 0.5, 0.0, 1.0 ); o = vec4( dot( textureLod( a, u, 0.0 ).rgb, vec3( 0.30, 0.55, 0.15 ) ), n.x, 0.0, n.y ); }` });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(9), 3)); const m = new THREE.Mesh(g, mat); m.frustumCulled = false;
  await shaders?.one(m); // drawn at once, it would wait for all shaders in the line, and the page with it: more than a second on a busy computer
  const old = renderer.getRenderTarget(), auto = renderer.autoClear; renderer.autoClear = false; renderer.setRenderTarget(rt); renderer.render(m, new THREE.Camera()); renderer.setRenderTarget(old); renderer.autoClear = auto;
  mat.dispose(); g.dispose(); colour.dispose(); bumps.dispose(); return rt.texture;
}
