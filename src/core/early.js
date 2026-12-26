// The card gets its first four shaders (sky, road, shadow, hard ground) right after the first picture. The game's own script asks
// for them 0.1 s later, and until then the card has nothing to do, while at the end of the start everything waits for it.
// The build records them from a real start (tools/first_shaders.mjs) into still/shaders.json, with short texts. When three.js asks for
// a shader with the same text, it gets the one that is here already (vite.config.js: gl.made). Another card or quality: nothing happens.
import { dots, isPhone, pickQuality, smoothEdges } from './quality.js';

/** a number for the two texts of a shader */
export function sum(...texts) {
  let a = 0xdeadbeef, b = 0x41c6ce57;
  for (const t of texts) for (let i = 0; i < t.length; i++) { const c = t.charCodeAt(i); a = Math.imul(a ^ c, 2654435761); b = Math.imul(b ^ c, 1597334677); }
  return (a >>> 0).toString(36) + (b >>> 0).toString(36);
}
/** what the texts depend on, besides the quality */
export const kindOf = gl => [gl.MAX_TEXTURE_IMAGE_UNITS, gl.MAX_COMBINED_TEXTURE_IMAGE_UNITS, gl.MAX_VERTEX_UNIFORM_VECTORS].map(k => gl.getParameter(k)).join() + ['WEBGL_multi_draw', 'WEBGL_clip_cull_distance', 'EXT_clip_control'].map(n => +!!gl.getExtension(n)).join('') + gl.getShaderPrecisionFormat(gl.FRAGMENT_SHADER, gl.HIGH_FLOAT).precision;

const link = globalThis.document?.getElementById('firstShaders'); let late = false;
/** the game makes its own picture now */
export const noMore = () => { late = true; };
export async function early() {
  if (!link || !globalThis.startView || isPhone() || !smoothEdges()) return;
  const got = await fetch(link.href, { credentials: 'same-origin' }).then(r => r.ok ? r.json() : null).catch(() => null); if (!got || late) return;
  const canvas = document.getElementById('view'), gl = canvas.getContext('webgl2', got.look); if (!gl) return;
  const quality = pickQuality(gl); if (quality.name !== got.quality || !quality.short || kindOf(gl) !== got.kind) return;
  // A question to the card waits for all shaders that were sent before it. So the canvas gets its size first, and what three.js will ask is asked now
  const { w, h, k } = dots(quality); canvas.width = Math.round(w * k); canvas.height = Math.round(h * k);
  const known = new Map(); for (const [name, ...a] of [...got.asks, ['getParameter', 0x9246]]) { // the last one is the name of the card, for pickQuality
    const v = gl[name](...a), key = name + a; known.has(key) ? known.get(key).push(v) : known.set(key, [v]); }
  for (const name of ['getParameter', 'getShaderPrecisionFormat']) gl[name] = function (...a) { const l = known.get(name + a); return l?.length ? l.shift() : Object.getPrototypeOf(gl)[name].apply(gl, a); };
  const made = new Map(), done = () => { delete gl.made; delete gl.getParameter; delete gl.getShaderPrecisionFormat; made.clear(); }; canvas.addEventListener('webglcontextlost', done, { once: true });
  for (const { id, texts, places } of got.shaders) {
    const p = gl.createProgram(); texts.forEach((t, i) => { const s = gl.createShader(i ? gl.FRAGMENT_SHADER : gl.VERTEX_SHADER); gl.shaderSource(s, t); gl.compileShader(s); gl.attachShader(p, s); gl.deleteShader(s); });
    for (const [i, name] of places) gl.bindAttribLocation(p, i, name); gl.linkProgram(p); made.set(id, p);
  }
  gl.flush(); let hits = 0; performance.mark('ride-early');
  gl.made = (...texts) => { const id = sum(...texts), p = made.get(id); if (p) { made.delete(id); performance.mark('ride-early' + ++hits); if (!made.size) done(); } return p; };
}
