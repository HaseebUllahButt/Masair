// What one frame costs a phone, and how it looks: graphics time, passes, memory, script time with a slowed processor.
//   flock /tmp/pindi-gpu.lock node tools/phone.mjs --at=north:5650,south:4395 [--size=718x360 --night --q=low --out=shots/lead/r4/sharp --name=new --dpr=2.75 --slow=4]
import { chromium } from 'playwright'; import { readFileSync, mkdirSync } from 'node:fs';
const args = Object.fromEntries(process.argv.slice(2).map(a => { const [k, ...v] = a.replace(/^--/, '').split('='); return [k, v.join('=') || '1']; })), base = process.env.BASE ?? 'http://127.0.0.1:5200', [w, h] = (args.size ?? '718x360').split('x').map(Number);
const browser = await chromium.launch({ headless: true, executablePath: '/usr/bin/chromium', args: ['--ignore-gpu-blocklist', '--enable-gpu', '--use-angle=vulkan', '--enable-features=Vulkan', '--mute-audio'] });
const ctx = await browser.newContext({ viewport: { width: w, height: h }, hasTouch: true, isMobile: true, deviceScaleFactor: +(args.dpr ?? 2.75), userAgent: 'Mozilla/5.0 (Linux; Android 14; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36' }), page = await ctx.newPage(); let bad = 0;
page.on('console', m => { if (m.type() === 'error') { bad++; console.error('[page]', m.text().slice(0, 1500)); } }); page.on('pageerror', e => { bad++; console.error('[pageerror]', e.message.slice(0, 500)); });
await page.addInitScript(readFileSync(new URL('../src/core/memory.js', import.meta.url), 'utf8').replace('export function', 'function') + ';countMemory();');
await page.addInitScript(() => { const P = WebGL2RenderingContext.prototype, own = P.bindFramebuffer; window.__passes = []; let area = 0; P.bindFramebuffer = function (t, f) { window.__passes.push(f ? 1 : 0); return own.call(this, t, f); }; void area; });
if (args.out) mkdirSync(args.out, { recursive: true });
try { for (const at of (args.at ?? 'north:5650').split(',')) {
  const [dir, s] = at.split(':'); await page.goto(`${base}/index.html?shot=1&clean=1&dir=${dir}&s=${s}${args.q ? '&q=' + args.q : ''}${args.night ? '&time=night' : ''}&${args.query ?? ''}`); await page.waitForFunction(() => window.__ready || window.__failed, null, { timeout: 50000 }); const f = await page.evaluate(() => window.__failed); if (f) throw new Error(f);
  if (args.scale) await page.evaluate(k => { __game.post.setScale(k); for (let i = 0; i < 3; i++) __game.frame(0.016, false); }, +args.scale);
  if (args.out) await page.screenshot({ path: `${args.out}/${args.name ?? 'now'}_${dir}_${s}_${w}x${h}${args.night ? '_night' : ''}.png` });
  const r = await page.evaluate(async () => {
    const G = __game, { renderer, quality } = G.ctx, gl = renderer.getContext(), x = gl.getExtension('EXT_disjoint_timer_query_webgl2'), t = [], js = []; __passes.length = 0;
    for (let i = 0; i < 36; i++) { const q = gl.createQuery(), a = performance.now(); G.ride.pos.x += 0; gl.beginQuery(x.TIME_ELAPSED_EXT, q); G.frame(0.016, false); gl.endQuery(x.TIME_ELAPSED_EXT); js.push(performance.now() - a); await new Promise(requestAnimationFrame); await new Promise(requestAnimationFrame); if (gl.getQueryParameter(q, gl.QUERY_RESULT_AVAILABLE)) t.push(gl.getQueryParameter(q, gl.QUERY_RESULT) / 1e6); }
    const mid = l => +l.sort((a, b) => a - b)[l.length >> 1]?.toFixed(2), m = __memory.seen, M = v => Math.round(v / 1e6);
    return { q: quality.name, picture: [G.post.vw, G.post.vh], canvas: [renderer.domElement.width, renderer.domElement.height], gpu: mid(t), draws: __stats.calls, all: __stats.all, tris: __stats.triangles, switches: +(__passes.length / 36).toFixed(1), mb: { buffers: M(m.buffers), textures: M(m.textures), targets: M(m.targets), peak: M(__memory.peak) }, big: [...__memory.list('targets').slice(0, 6), ...__memory.list('textures').slice(0, 8)].map(e => `${e.note} ${M(e.bytes)}`).join(', '), heap: M(performance.memory.usedJSHeapSize) };
  });
  if (args.slow) { const c = await ctx.newCDPSession(page); await c.send('Emulation.setCPUThrottlingRate', { rate: +args.slow }); r.slow = await page.evaluate(async () => { const G = __game, l = []; for (let i = 0; i < 24; i++) { const a = performance.now(); G.frame(0.016, false); l.push(performance.now() - a); await new Promise(requestAnimationFrame); } l.sort((a, b) => a - b); return [l[12], l[21]].map(v => +v.toFixed(1)); }); await c.send('Emulation.setCPUThrottlingRate', { rate: 1 }); }
  if (args.parts) console.log((await page.evaluate(async () => { // what each group costs: time without it, and what it draws
    const G = __game, { renderer, scene } = G.ctx, gl = renderer.getContext(), x = gl.getExtension('EXT_disjoint_timer_query_webgl2'), out = [];
    const time = async () => { const t = []; for (let i = 0; i < 14; i++) { const q = gl.createQuery(); gl.beginQuery(x.TIME_ELAPSED_EXT, q); G.frame(0.016, false); gl.endQuery(x.TIME_ELAPSED_EXT); await new Promise(requestAnimationFrame); await new Promise(requestAnimationFrame); if (i > 3 && gl.getQueryParameter(q, gl.QUERY_RESULT_AVAILABLE)) t.push(gl.getQueryParameter(q, gl.QUERY_RESULT) / 1e6); } t.sort((a, b) => a - b); return [t[t.length >> 1], __stats.calls, __stats.triangles]; };
    const all = await time(); out.push(`all ${all[0].toFixed(1)} ms ${all[1]} draws ${all[2]} triangles`);
    for (const c of [...scene.children]) { if (c.isLight || !c.visible) continue; c.traverseVisible(() => {}); c.visible = false; const r = await time(); c.visible = true; if (all[1] - r[1] > 0) out.push(`  ${c.name || c.type}: ${(all[0] - r[0]).toFixed(1)} ms, ${all[1] - r[1]} draws, ${all[2] - r[2]} triangles`); }
    const m = new G.THREE.MeshBasicMaterial({ color: 0x777777 }); scene.overrideMaterial = m; out.push(`  plain colours only: ${(await time())[0].toFixed(1)} ms`); scene.overrideMaterial = null; return out;
  })).join('\n'));
  console.log(at, args.night ? 'night' : 'day', JSON.stringify(r));
} } finally { await browser.close(); } process.exitCode = bad ? 1 : 0;
