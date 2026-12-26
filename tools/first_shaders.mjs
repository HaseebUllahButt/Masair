// The first four shaders of a usual start, as the card gets them, for src/core/early.js. tools/still.mjs calls this with every build.
//   node tools/first_shaders.mjs dist     records them, says how big they are, and writes nothing
import { kindOf, sum } from '../src/core/early.js'
import { short } from './core/short.mjs'

const MANY = 4 // more did not make the start faster
/** page: a new, empty page of a browser with a graphics card */
export async function record(page, url) {
  await page.addInitScript(() => {
    const P = WebGL2RenderingContext.prototype, text = new WeakMap(), of = new WeakMap(), rec = window.__first = { asks: [], shaders: [] }, was = {}, own = p => of.get(p) ?? (of.set(p, { texts: [], places: [] }), of.get(p))
    const tap = (name, f) => { was[name] = P[name]; P[name] = function (...a) { f.call(this, ...a); return was[name].apply(this, a) } }
    for (const name of ['getParameter', 'getExtension', 'getShaderPrecisionFormat']) tap(name, (...a) => { if (!rec.shaders.length) rec.asks.push([name, ...a]) })
    tap('shaderSource', (s, t) => text.set(s, t)); tap('attachShader', (p, s) => own(p).texts.push(text.get(s))); tap('bindAttribLocation', (p, i, n) => own(p).places.push([i, n])); tap('linkProgram', p => rec.shaders.push(own(p)))
    const open = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (kind, look) { if (kind === 'webgl2') rec.look ??= look; return open.call(this, kind, look) }
  })
  await page.goto(url + '?time=golden&q=medium')
  await page.waitForFunction(n => window.__first.shaders.length >= n, MANY, { timeout: 60000 })
  const { look, asks, shaders } = await page.evaluate(n => { const { look, asks, shaders } = window.__first; return { look, asks, shaders: shaders.slice(0, n) } }, MANY)
  const names = [...new Set(shaders.flatMap(s => s.texts.flatMap(t => t.match(/\b(?:GL_|__)\w+/g) ?? [])))]
  const set = await page.evaluate(names => { const gl = document.createElement('canvas').getContext('webgl2'); for (const n of gl.getSupportedExtensions()) gl.getExtension(n); return names.filter(n => { const s = gl.createShader(gl.VERTEX_SHADER); gl.shaderSource(s, `#version 300 es\n#ifndef ${n}\n#error no\n#endif\nvoid main() {}`); gl.compileShader(s); return gl.getShaderParameter(s, gl.COMPILE_STATUS) }) }, names); names.forEach(n => short.known.add(n))
  const both = shaders.flatMap(({ texts }) => texts.flatMap((t, i) => [[i, t], [i, short(t, set)]]))
  const read = await page.evaluate(list => { const gl = document.createElement('canvas').getContext('webgl2'), tell = gl.getExtension('WEBGL_debug_shaders'); for (const n of gl.getSupportedExtensions()) gl.getExtension(n); return list.map(([i, t]) => { const s = gl.createShader(i ? gl.FRAGMENT_SHADER : gl.VERTEX_SHADER); gl.shaderSource(s, t); gl.compileShader(s); return gl.getShaderParameter(s, gl.COMPILE_STATUS) ? tell.getTranslatedShaderSource(s) : 'BAD ' + gl.getShaderInfoLog(s) }) }, both)
  // the browser gives its inner names numbers (sc1f): only their order counts. And it does not matter which uniform is told first
  const free = l => l.startsWith('uniform'), plain = t => { const seen = new Map(), l = t.replace(/\bs[0-9a-f]{2,}\b/g, w => seen.get(w) ?? (seen.set(w, 'n' + seen.size), seen.get(w))).split('\n'); return [...l.filter(free).sort(), ...l.filter(x => !free(x))].join('\n') }
  let at = 0; const out = shaders.map(({ texts, places }) => ({ id: sum(...texts), places, texts: texts.map(t => { const [a, b] = read.slice(at, at += 2); if (a.startsWith('BAD') || plain(a) !== plain(b)) throw Error('A short shader text is not the same shader'); return short(t, set) }) }))
  return { quality: 'medium', kind: await page.evaluate(`(${kindOf})(document.createElement('canvas').getContext('webgl2'))`), look, asks, shaders: out }
}

if (process.argv[1]?.endsWith('first_shaders.mjs')) {
  const { chromium } = await import('playwright'), { serve } = await import('./start_server.mjs'), { brotliCompressSync } = await import('node:zlib')
  const server = await serve(process.argv[2] ?? 'dist'), browser = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/chromium', args: ['--ignore-gpu-blocklist', '--enable-gpu', '--use-angle=gl'] })
  const got = await record(await browser.newPage(), server.url), text = JSON.stringify(got); console.log(got.shaders.map(s => s.id + ' ' + s.texts.map(t => t.length).join('+')).join('\n')); console.log(got.kind, got.asks.length, 'questions', text.length, 'bytes, packed', brotliCompressSync(text).length)
  await browser.close(); server.close()
}
