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
export async function picture(name) { return get(name + (small.has(name) && await reads() ? '.avif' : '.webp')); }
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

/** On a first visit a computer starts with the small pictures of the phone, a third of the bytes. The sharp ones take
 *  their place right after Ride can be pressed (sharpen). From the next visit on the browser has them, so it starts sharp.
 *  make(small) builds the texture, the answer is a uniform */
const KEY = 'pindi-pictures', NOW = typeof __FILES__ === 'undefined' ? 'dev' : JSON.stringify(Object.entries(__FILES__).filter(e => e[0].startsWith('tex/')).map(e => e[1]));
export const firstVisit = () => { try { return localStorage.getItem(KEY) !== NOW; } catch { return false; } };
export async function twice(ctx, make) {
  const u = { value: await make(!!ctx.smallFirst) }; if (ctx.smallFirst) ctx.smallFirst.push(async () => { const old = u.value; u.value = await make(false); old.dispose(); }); return u;
}
export async function sharpen(ctx) {
  const jobs = ctx.smallFirst; ctx.smallFirst = null; try { for (const job of jobs ?? []) await job(); localStorage.setItem(KEY, NOW); } catch (e) { console.warn('the small pictures stay', e.message); }
}
