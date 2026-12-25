// Three first starts at the same time on slow cores: none may hang. On a busy computer things arrive in another order, and a start could wait for something that itself waits for Ride.
//   pq pic taskset -c 4-9 node tools/core/three_starts.mjs <built folder> [--turns=2 --most=45]
import { chromium } from 'playwright'; import { createServer } from 'node:http'; import { existsSync, readFileSync } from 'node:fs'; import { extname, join } from 'node:path';
const root = process.argv[2], args = Object.fromEntries(process.argv.slice(3).map(a => a.replace(/^--/, '').split('='))), most = +(args.most ?? 45) * 1e3, T = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.webp': 'image/webp', '.avif': 'image/avif', '.png': 'image/png', '.woff2': 'font/woff2' };
const srv = createServer((q, r) => { const f = join(root, decodeURIComponent(q.url.split('?')[0].replace(/\/$/, '/index.html'))); if (!existsSync(f)) { r.writeHead(404).end(); return; } r.writeHead(200, { 'content-type': T[extname(f)] ?? 'application/octet-stream' }).end(readFileSync(f)); }); await new Promise(ok => srv.listen(0, '127.0.0.1', ok));
let bad = 0; const one = async (width, height) => {
  const b = await chromium.launch({ headless: true, executablePath: process.env.CHROME ?? '/usr/bin/chromium', args: ['--ignore-gpu-blocklist', '--enable-gpu', '--use-angle=gl', '--mute-audio'] });
  try {
    const page = await b.newPage({ viewport: { width, height } }), faults = []; page.on('pageerror', e => faults.push(e.message)); page.on('console', m => { if (m.type() === 'error') faults.push(m.text().slice(0, 200)); });
    await page.goto(`http://127.0.0.1:${srv.address().port}/`, { waitUntil: 'commit' }); const ok = await page.waitForFunction(() => performance.getEntriesByName('ride-ready').length, null, { timeout: most }).then(() => true, () => false);
    const marks = await page.evaluate(() => performance.getEntriesByType('mark').filter(m => /^ride-/.test(m.name)).map(m => m.name.slice(5) + ' ' + Math.round(m.startTime))); if (!ok || faults.length) bad++;
    console.log(`${width}x${height}`, ok ? marks.at(-1) + ' ms' : 'HANGS after ' + marks.slice(-4).join(', '), faults.slice(0, 3).join(' | '));
  } finally { await b.close(); }
};
for (let t = 0; t < +(args.turns ?? 2); t++) await Promise.all([one(1688, 883), one(844, 390), one(1280, 670)]);
console.log(bad ? bad + ' HANG OR FAULT' : 'none hangs'); process.exit(bad ? 1 : 0);
