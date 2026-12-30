// Three first starts at the same time on slow cores: none may hang. On a busy computer things arrive in another order, and a start could wait for something that itself waits for Ride.
//   pq pic taskset -c 4-9 node tools/core/three_starts.mjs <built folder> [--turns=2 --most=45 --burn=0 --cost=0]
// burn: so many other programs work on the same processors. cost: the page is told that a plan took so many ms, as on a slow computer. Then Ride waits for
// houses farther ahead, and before Ride no plan may be asked for that did not come with the game: the houses would wait behind it for a minute.
import { chromium } from 'playwright'; import { createServer } from 'node:http'; import { existsSync, readFileSync } from 'node:fs'; import { extname, join } from 'node:path'; import { spawn } from 'node:child_process';
const root = process.argv[2], args = Object.fromEntries(process.argv.slice(3).map(a => a.replace(/^--/, '').split('='))), most = +(args.most ?? 45) * 1e3, T = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.webp': 'image/webp', '.avif': 'image/avif', '.png': 'image/png', '.woff2': 'font/woff2' };
const srv = createServer((q, r) => { const f = join(root, decodeURIComponent(q.url.split('?')[0].replace(/\/$/, '/index.html'))); if (!existsSync(f)) { r.writeHead(404).end(); return; } r.writeHead(200, { 'content-type': T[extname(f)] ?? 'application/octet-stream' }).end(readFileSync(f)); }); await new Promise(ok => srv.listen(0, '127.0.0.1', ok));
const fires = Array.from({ length: +(args.burn ?? 0) }, () => spawn(process.execPath, ['-e', 'for (;;) Math.sqrt(Math.random())'], { stdio: 'ignore' })); process.on('exit', () => fires.forEach(f => f.kill('SIGKILL')));
const watch = cost => { const W = window.Worker; window.__plans = []; window.Worker = class extends W { set onmessage(f) { super.onmessage = e => { const d = e.data; if (d?.key && d.cost !== undefined) { if (cost) d.cost = cost; window.__plans.push([!!d.given, !!performance.getEntriesByName('ride-ready').length]); } f(e); }; } postMessage(q, ...r) { if (q?.kind === 'window') (window.__asked ??= []).push(performance.now() | 0); return super.postMessage(q, ...r); } }; };
let bad = 0; const one = async (width, height) => {
  const b = await chromium.launch({ headless: true, executablePath: process.env.CHROME ?? '/usr/bin/chromium', args: ['--ignore-gpu-blocklist', '--enable-gpu', '--use-angle=gl', '--mute-audio'] });
  try {
    const page = await b.newPage({ viewport: { width, height } }), faults = []; page.on('pageerror', e => faults.push(e.message)); page.on('console', m => { if (m.type() === 'error') faults.push(m.text().slice(0, 200)); });
    await page.addInitScript(watch, +(args.cost ?? 0)); await page.goto(`http://127.0.0.1:${srv.address().port}/`, { waitUntil: 'commit' }); const ok = await page.waitForFunction(() => performance.getEntriesByName('ride-ready').length, null, { timeout: most }).then(() => true, () => false);
    const marks = await page.evaluate(() => performance.getEntriesByType('mark').filter(m => /^ride-/.test(m.name)).map(m => m.name.slice(5) + ' ' + Math.round(m.startTime))); const { plans, open } = await page.evaluate(() => ({ plans: window.__plans, open: (window.__asked?.length ?? 0) - window.__plans.length })), fresh = plans.filter(([given, late]) => !given && !late).length + (ok ? 0 : open); if (fresh) faults.push(`${fresh} plans were made before Ride`); if (!ok || faults.length) bad++;
    console.log(`${width}x${height}`, ok ? marks.at(-1) + ' ms' : 'HANGS after ' + marks.slice(-4).join(', '), faults.slice(0, 3).join(' | '));
  } finally { await b.close(); }
};
for (let t = 0; t < +(args.turns ?? 2); t++) await Promise.all([one(1688, 883), one(844, 390), one(1280, 670)]);
console.log(bad ? bad + ' HANG OR FAULT' : 'none hangs'); process.exit(bad ? 1 : 0);
