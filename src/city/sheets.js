// The two sheets with the writing of all signs (letters and marks). Each point holds how far it is from the edge of a letter.
// A first start at Saddar loads only the signs that stand near it (first-signs.js), a quarter of the bytes. They go to their
// places on an empty sheet. The whole sheets come after Ride is shown, a strip in each picture, and take the place of the first.
import * as THREE from 'three';
import { FIRST } from './first-signs.js';
import { picture, pictureFile, coming } from '../core/pictures.js';
import { startWorker } from '../core/start-worker.js';
const NAMES = ['letters', 'marks'], known = new Set(FIRST.ids), STRIP = 256e3; // bytes for the card in one picture

const look = (t, R) => { t.format = THREE.RedFormat; t.flipY = false; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = Math.min(8, R.capabilities.getMaxAnisotropy()); return t; };
async function whole(name, R) { const t = look(new THREE.Texture(await picture(name)), R); t.needsUpdate = true; R.initTexture(t); return t; }
/** room for a sheet on the card, still empty: 0 means no letter */
function room(size, R) { const t = look(new THREE.DataTexture(null, size, size), R); t.mipmapsAutoUpdate = false; t.source.dataReady = false; t.needsUpdate = true; R.initTexture(t); return t; }
/** one piece of a sheet goes to its place. list = one number for each point; from, wide: where it lies in the list */
function put(R, t, list, x, y, w, h, from = 0, wide = w) {
  const gl = R.getContext(), S = R.state; S.bindTexture(gl.TEXTURE_2D, R.properties.get(t).__webglTexture); S.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); S.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); S.pixelStorei(gl.UNPACK_ALIGNMENT, 1); S.pixelStorei(gl.UNPACK_ROW_LENGTH, wide);
  gl.texSubImage2D(gl.TEXTURE_2D, 0, x, y, w, h, gl.RED, gl.UNSIGNED_BYTE, list, from); S.pixelStorei(gl.UNPACK_ROW_LENGTH, 0); S.unbindTexture();
}
function smaller(R, t) { const gl = R.getContext(); R.state.bindTexture(gl.TEXTURE_2D, R.properties.get(t).__webglTexture); gl.generateMipmap(gl.TEXTURE_2D); R.state.unbindTexture(); }

async function near(name, size, R) {
  const im = await picture(name), g = new OffscreenCanvas(im.width, im.height).getContext('2d', { willReadFrequently: true }), k = FIRST.w / im.width, W = im.width; g.drawImage(im, 0, 0); im.close();
  const all = g.getImageData(0, 0, W, g.canvas.height).data, one = new Uint8Array(all.length / 4); for (let i = 0; i < one.length; i++) one[i] = all[i * 4];
  const t = room(size, R); for (const q of FIRST.list) { const [x, y, w, h, u, v] = q.map(n => n / k); put(R, t, one, x, y, w, h, v * W + u, W); } smaller(R, t); return t;
}

export function signSheets(ctx, dir) {
  const R = ctx.renderer, low = dir === 'low/', at = ctx.startPos, first = !!ctx.startReach && !!at && Math.hypot(at.x - FIRST.at[0], at.z - FIRST.at[1]) < 20;
  const size = [4096, 2048].map(n => low ? n / 2 : n), maps = NAMES.map((n, i) => coming(first ? near(dir + 'first_' + n, size[i], R) : whole(dir + n, R)));
  let worker = null, n = 0; const wait = new Map(), ask = q => new Promise((ok, no) => { // sheet-worker.js reads the files off the page
    if (!worker) { worker = startWorker(() => new Worker(new URL('./sheet-worker.js', import.meta.url), { type: 'module' })); worker.onmessage = ({ data: d }) => { const w = wait.get(d.key); wait.delete(d.key); d.error ? w[1](Error(d.error)) : w[0](d); }; worker.onerror = e => { worker.terminate(); worker = null; for (const w of wait.values()) w[1](Error(e.message ?? 'no sheet worker')); wait.clear(); }; }
    wait.set(++n, [ok, no]); worker.postMessage({ ...q, key: n });
  });
  let job = null, full = !first, done; const all = first ? new Promise(ok => { done = ok; }) : Promise.resolve();
  async function rest() {
    for (const [i, name] of NAMES.entries()) if (!maps[i].value.whole) {
      const file = new URL((import.meta.env?.BASE_URL ?? '/') + 'tex/' + await pictureFile(dir + name), document.baseURI).href, W = size[i], rows = Math.floor(STRIP / W), t = room(W, R);
      const get = y => { const p = y < W ? ask({ file, y, h: Math.min(rows, W - y) }) : null; p?.catch(() => {}); return p; }, ahead = [0, 1, 2, 3].map(k => get(k * rows)); // some strips ahead, so that no picture waits for one
      try { for (let y = 0; y < W; y += rows) { const { list } = await ahead.shift(); ahead.push(get(y + 4 * rows)); await turn(); put(R, t, list, 0, y, W, list.length / W); } } catch (e) { t.dispose(); throw e; }
      await turn(); smaller(R, t); await turn(); await turn(); const old = maps[i].value; maps[i].value = t; t.whole = true; old.dispose();
    }
    full = true; worker?.terminate(); worker = null; done();
  }
  let next = null; const turn = () => new Promise(ok => { next = ok; });
  return {
    maps, get full() { return full; },
    /** the whole sheets may come now: Ride is shown, or a sign near the start is not on the small ones */
    load() { if (!full) job ??= (async () => { await Promise.all(maps.map(u => u.ready)); for (let n = 0; ; n++) try { return await rest(); } catch (e) { console.warn('the sign sheets come later', e.message); await new Promise(ok => setTimeout(ok, 2000 + 1000 * Math.min(n, 8))); } })(); return all; },
    /** true when all these signs are on the sheets that are there */
    has: ids => full || !ids?.length || ids.every(i => known.has(i)),
    /** once in each picture: the next piece may go to the card */
    step() { const f = next; next = null; f?.(); },
  };
}
