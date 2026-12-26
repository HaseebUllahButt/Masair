// pq pic node tools/drops.mjs http://127.0.0.1:5201/
// Default: cut each worker script, the hills module and the height map once.
// DROP=.1 also cuts random asset requests. Static entry files may need a reload.
import assert from 'node:assert/strict';
import { open, base } from './browser.mjs';

const url = process.argv[2] ?? base, rate = Number(process.env.DROP ?? 0);
const { browser, page } = await open({ w: 844, h: 390 });
const cut = new Set(), recovered = new Set(), workers = new Set();
let starts = 0, random = 0;
page.on('framenavigated', f => { if (f === page.mainFrame()) starts++; });
page.on('response', r => {
  const u = new URL(r.url());
  if (r.ok() && cut.has(u.pathname) && (!isModule(u) || u.searchParams.has('retry'))) recovered.add(u.pathname);
});
const isModule = u => /\/hills(?:-[\w-]+)?\.js$/.test(u.pathname);
try {
  await page.context().route('**/*', route => {
    const req = route.request(), u = new URL(req.url()), p = u.pathname;
    const worker = req.headers()['sec-fetch-dest'] === 'worker' || /\/(?:metro-|fleet-)?worker(?:-[\w-]+)?\.js$/.test(p);
    if (worker) workers.add(p);
    if ((worker || isModule(u) || /\/map\/(height|land-\w+)\.bin$/.test(p)) && !cut.has(p)) {
      cut.add(p);
      return route.abort('connectionreset');
    }
    if (rate && /\/(assets|map|tex)\//.test(p) && Math.random() < rate) {
      random++;
      return route.abort('connectionreset');
    }
    return route.continue();
  });
  await page.goto(url, { waitUntil: 'commit' });
  await page.waitForFunction(() => window.__ready && document.getElementById('ride')?.innerText.trim() === 'Ride'
    && document.getElementById('retry')?.hidden && !document.getElementById('ride').disabled, null, { timeout: 80000 });
  console.log('Ride', { starts, random, cut: [...cut], missing: [...cut].filter(p => !recovered.has(p)) });
  if (!rate) assert.equal(starts, 1, 'unexpected page reload');
  assert.equal(workers.size, 4);
  assert.equal(cut.size, 6);
  assert.deepEqual(recovered, cut);
} finally { await browser.close(); }
