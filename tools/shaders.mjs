// Lists the shaders of a start: how long each text is, how long the card works on it, and which ones Ride waits for.
// They are made one after the other here, so that each time belongs to one shader only.
//   pq cpu node tools/shaders.mjs [http://127.0.0.1:5200/] [--gl] [--size=1280x640] [--all: also those after Ride] [--query=q=low]
import { chromium } from 'playwright';
import { args } from './browser.mjs';
const to = new URL(process.argv.slice(2).find(a => !a.startsWith('--')) ?? 'http://127.0.0.1:5200/'), [width, height] = (args.size ?? '1280x640').split('x').map(Number); if (args.query) to.search = '?' + args.query;
const browser = await chromium.launch({ headless: true, executablePath: process.env.CHROME ?? '/usr/bin/chromium', args: ['--ignore-gpu-blocklist', '--enable-gpu', '--mute-audio', ...('gl' in args ? ['--use-angle=gl'] : ['--use-angle=vulkan', '--enable-features=Vulkan'])] });
try {
  const page = await (await browser.newContext({ viewport: { width, height } })).newPage();
  await page.addInitScript(() => {
    globalThis.__once = 1; const G = WebGL2RenderingContext.prototype, L = window.__shaders = [], of = new Map(), text = new Map(), { shaderSource, attachShader, linkProgram, getProgramParameter } = G, kinds = new Map();
    const words = s => { return s.replace(/\/\/.*$/gm, '').replace(/\s+/g, ' ').length; };
    G.shaderSource = function (s, t) { text.set(s, t); return shaderSource.call(this, s, t); };
    G.attachShader = function (p, s) { const o = of.get(p) ?? {}; of.set(p, o); const t = text.get(s) ?? ''; o[/gl_Position/.test(t) && !/pc_fragColor|gl_FragColor/.test(t) ? 'v' : 'f'] = t; return attachShader.call(this, p, s); };
    G.linkProgram = function (p) { const o = of.get(p) ?? {}, all = (o.f ?? '') + (o.v ?? ''), name = /#define SHADER_NAME (\S+)/.exec(all)?.[1] ?? '?', defs = [...new Set((all.match(/#define (?:USE_\w+|LAMPS\w*|NEAR\w*|FAR\w*|TILED\w*|NUM_\w+ [1-9]\d*)/g) ?? []).map(d => d.slice(8)))]; const e = { name, v: words(o.v ?? ''), f: words(o.f ?? ''), defs, at: performance.now(), ms: null }; L.push(e); const r = linkProgram.call(this, p); kinds.set(p, e); return r; };
    G.getProgramParameter = function (p, q) { const r = getProgramParameter.call(this, p, q), e = kinds.get(p); if (e && e.ms === null && (q !== 0x91B1 || r)) e.ms = performance.now() - e.at; return r; };
    const id = setInterval(() => { const b = document.getElementById('ride'); if (window.__settled !== undefined && b && !b.disabled) { window.__rideAt = performance.now(); clearInterval(id); } }, 10);
  });
  await page.goto(to.href, { waitUntil: 'commit' }); await page.waitForFunction(() => window.__rideAt, null, { timeout: 150000, polling: 50 }); if (args.all) await page.waitForTimeout(8000);
  const { list, ride } = await page.evaluate(() => ({ list: window.__shaders, ride: window.__rideAt })), before = list.filter(e => e.at < ride), sum = (l, k) => l.reduce((a, e) => a + (e[k] ?? 0), 0);
  console.log(`Ride after ${(ride / 1000).toFixed(1)} s, one shader at a time. ${before.length} shaders before it: ${(sum(before, 'ms') / 1000).toFixed(2)} s, ${Math.round(sum(before, 'f') / 1000)}k letters in fragment shaders, ${Math.round(sum(before, 'v') / 1000)}k in vertex shaders.`);
  for (const e of (args.all ? list : before).sort((a, b) => b.ms - a.ms)) console.log(`${String(Math.round(e.ms ?? -1)).padStart(5)} ms  f ${String(e.f).padStart(6)}  v ${String(e.v).padStart(6)}  ${e.at < ride ? '' : 'after '}${e.name}  ${e.defs.join(' ').slice(0, 170)}`);
} finally { await browser.close(); }
