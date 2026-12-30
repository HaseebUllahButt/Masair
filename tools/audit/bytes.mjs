// How much a first start loads before Ride, on a PC and on a phone. Fails above the limit, and names what is large.
//   pq pic node tools/audit/bytes.mjs <built folder>      (npx vite build --outDir /tmp/x)
// It sends the files packed (Brotli) as the real server does. The packed copies stay in ~/.cache/pindi-br, so a second run is quick.
import { chromium } from 'playwright'; import http from 'node:http'; import { createHash } from 'node:crypto'; import { homedir } from 'node:os';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'; import { extname, join } from 'node:path'; import { brotliCompressSync, constants } from 'node:zlib';
const LIMIT = { PC: 3, phone: 1.5 }, root = process.argv[2], store = join(homedir(), '.cache/pindi-br'); mkdirSync(store, { recursive: true }); let bad = 0;
const T = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.json': 'application/json', '.webp': 'image/webp', '.avif': 'image/avif', '.png': 'image/png', '.svg': 'image/svg+xml', '.css': 'text/css', '.woff2': 'font/woff2' };
const pack = b => { const at = join(store, createHash('sha256').update(b).digest('hex')); if (existsSync(at)) return readFileSync(at); const z = brotliCompressSync(b, { params: { [constants.BROTLI_PARAM_QUALITY]: 11, [constants.BROTLI_PARAM_LGWIN]: 22, [constants.BROTLI_PARAM_SIZE_HINT]: b.length } }); writeFileSync(at, z); return z; };
// Each page has its own server and list: the PC page asks for its sharp ground after Ride, and its last requests must not count for the phone
const serve = async sent => { const server = http.createServer((q, r) => {
  const p = decodeURIComponent(q.url.split('?')[0]).replace(/\/$/, '/index.html'), f = join(root, p); if (!existsSync(f)) { r.writeHead(404).end(); return; } let b = readFileSync(f); const h = { 'content-type': T[extname(f)] ?? 'application/octet-stream', 'cache-control': 'public, max-age=3600' };
  if (/\.(html|js|json|css|bin|svg)$/.test(p) && b.length > 200) { const z = pack(b); if (z.length < b.length) { b = z; h['content-encoding'] = 'br'; } } h['content-length'] = b.length; sent.push([p.split('/').slice(-2).join('/'), b.length + 250, performance.timeOrigin + performance.now()]); r.writeHead(200, h).end(b); // 250 = the head of an answer
}); await new Promise(ok => server.listen(0, '127.0.0.1', ok)); return server; };
const browser = await chromium.launch({ headless: true, executablePath: process.env.CHROME ?? '/usr/bin/chromium', args: ['--ignore-gpu-blocklist', '--enable-gpu', '--mute-audio', '--use-angle=vulkan', '--enable-features=Vulkan'] });
try {
  for (const [name, o] of Object.entries({ PC: { viewport: { width: 1688, height: 883 } }, phone: { viewport: { width: 412, height: 780 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2.6, userAgent: 'Mozilla/5.0 (Linux; Android 14; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36' } })) {
    const sent = [], server = await serve(sent), page = await (await browser.newContext(o)).newPage(); page.on('pageerror', e => { bad++; console.log('fault', e.message); });
    await page.goto(`http://127.0.0.1:${server.address().port}/`); const ride = await (await page.waitForFunction(() => { const m = performance.getEntriesByName('ride-ready')[0]; return m && performance.timeOrigin + m.startTime; }, null, { timeout: 100000, polling: 30 })).jsonValue(), before = sent.filter(f => f[2] < ride), sum = before.reduce((n, f) => n + f[1], 0) / 1e6;
    const late = await page.evaluate(async () => { const c = window.__game?.city; if (!c?.allSigns) return null; const t = performance.now(), full = c.material.userData.sheets.full; await c.allSigns(); return { early: full, ms: Math.round(performance.now() - t) }; });
    if (name === 'phone') {
      const layers = await page.evaluate(async () => {
        const {uWalls, uBumps} = window.__game.city.material.userData.uniforms;
        await Promise.all([uWalls.detail, uBumps.detail]);
        return [uWalls, uBumps].every(u => u.value.image.width === 256 && u.value.image.depth === 36);
      });
      if (!layers) { bad++; console.log('Incomplete wall layers after Ride'); }
    }
    console.log(`BYTES ${name}: ${sum.toFixed(4)} MB before Ride (limit ${LIMIT[name]})${sum > LIMIT[name] ? ' TOO MUCH' : ''}, ${before.length} files. ${late ? late.early ? 'ALL signs came before Ride: run tools/core/first_signs.mjs again' : `all signs ${late.ms} ms later` : ''}`);
    console.log('   the largest, kB:', before.sort((a, b) => b[1] - a[1]).slice(0, process.argv.includes('--all') ? 999 : 14).map(([n, b]) => `${n} ${Math.round(b / 1000)}`).join(', ')); if (sum > LIMIT[name] || late?.early) bad++; await page.close(); server.closeAllConnections(); server.close();
  }
  const packed = JSON.parse(readFileSync(new URL('../core/avif.json', import.meta.url))), old = Object.keys(packed).filter(n => createHash('sha256').update(readFileSync(new URL(`../../public/tex/${n}.webp`, import.meta.url))).digest('hex').slice(0, 12) !== packed[n]);
  if (old.length) { bad++; console.log('The small copy (AVIF) is older than its picture, so the large file goes out. Run tools/core/avif.py again for:', old.join(', ')); }
} finally { await browser.close(); } console.log(bad ? 'BYTES FAILED' : 'BYTES OK'); process.exit(bad ? 1 : 0);
