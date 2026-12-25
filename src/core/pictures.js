// Loads the pictures of the game and sends them to the graphics card during the start: a stack goes up one layer per
// turn, and nothing is left for the first picture of the ride (that cost a stop of half a second and more).
import * as THREE from 'three';
const root = (import.meta.env?.BASE_URL ?? '/') + 'tex/', turn = () => new Promise(r => setTimeout(r));

// AVIF files: half the bytes of WebP and closer to the source, as they keep the full colour detail of the bump maps.
// tools/core/avif.py makes them, vite.config.js lists those that fit their WebP file. An old browser gets the WebP.
const small = new Set(typeof __AVIF__ === 'undefined' ? [] : __AVIF__), get = async file => { const r = await fetch(root + file); if (!r.ok) throw Error('no picture ' + file); return createImageBitmap(await r.blob(), { colorSpaceConversion: 'none', premultiplyAlpha: 'none' }); };
// a picture of 1 x 1 tells an old browser from a lost download
let asked; const reads = () => asked ??= fetch('data:image/avif;base64,AAAAIGZ0eXBhdmlmAAAAAGF2aWZtaWYxbWlhZk1BMUEAAADrbWV0YQAAAAAAAAAhaGRscgAAAAAAAAAAcGljdAAAAAAAAAAAAAAAAAAAAAAOcGl0bQAAAAAAAQAAAB5pbG9jAAAAAEQAAAEAAQAAAAEAAAETAAAAHwAAAChpaW5mAAAAAAABAAAAGmluZmUCAAAAAAEAAGF2MDFDb2xvcgAAAABqaXBycAAAAEtpcGNvAAAAFGlzcGUAAAAAAAAAAQAAAAEAAAAQcGl4aQAAAAADCAgIAAAADGF2MUOBIAAAAAAAE2NvbHJuY2x4AAEADQAGgAAAABdpcG1hAAAAAAAAAAEAAQQBAoMEAAAAJ21kYXQSAAoHOAAGkBDQaTISGUJjBMPPPPNAAACQQMkcYUcg').then(r => r.blob()).then(createImageBitmap).then(b => { b.close(); return true; }, () => false);
/** the name has no ending */
export async function pictureFile(name) { return name + (small.has(name) && await reads() ? '.avif' : '.webp'); }
export async function picture(name) { return get(await pictureFile(name)); }
function set(t, srgb, aniso) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = aniso; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; return t; }
export async function repeated(name, renderer, srgb, aniso) { const im = await picture(name), t = set(new THREE.Texture(im), srgb, aniso); t.flipY = false; t.needsUpdate = true; await turn(); renderer.initTexture(t); return t; }

/** a stack of square pictures. draw(i, pen) paints layer i on a canvas of size x size */
export async function stack(size, layers, renderer, srgb, aniso, draw) {
  const cv = new OffscreenCanvas(size, size), g = cv.getContext('2d', { willReadFrequently: true }), one = size * size * 4; g.imageSmoothingQuality = 'high';
  const t = set(new THREE.DataArrayTexture(new Uint8Array(one * layers), size, size, layers), srgb, aniso), data = t.image.data;
  t.mipmapsAutoUpdate = false; t.source.dataReady = false; t.needsUpdate = true; renderer.initTexture(t); t.source.dataReady = true; // only the room for it
  for (let i = 0; i < layers; i++) {
    await turn(); draw(i, g); data.set(g.getImageData(0, 0, size, size).data, i * one);
    t.addLayerUpdate(i); t.needsUpdate = true; renderer.initTexture(t);
  }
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
