// The quick start on a real ride: the road is planned in windows while the test rider goes on. Fails when a block within
// 300 m stays empty for more than a second, or when the windows do not keep up.
//   flock /tmp/pindi-gpu.lock node src/city/dev/quick.mjs [--dir=north --s=4300 --kmh=80 --secs=20 --q=low --mobile --slow=4 --night]
import { open, visit, args } from '../../../tools/browser.mjs';
const { browser, page, errors } = await open(args.mobile ? { w: 844, h: 390, mobile: true } : { w: 1280, h: 720 }), secs = +(args.secs ?? 20); let forced = false;
// tests get the whole road at once (no startPos), so this one asks for what a real ride gets
await page.route(/\/(src\/main|assets\/main-[\w-]+)\.js(\?|$)/, async r => { const a = await r.fetch(), t = await a.text(), b = t.replace(/if \(!test\) (ctx\.startPos)/, '$1').replace(/[\w$]+\|\|\(([\w$]+\.startPos=\{[^}]*\})\)/, '$1'); forced ||= b !== t; /* live or packed page */ await r.fulfill({ response: a, body: b }); });
try {
  const t0 = Date.now(); await visit(page, `bench=1&clear=1&dir=${args.dir ?? 'north'}&s=${args.s ?? 4300}&speed=${((args.kmh ?? 80) / 3.6).toFixed(2)}&secs=${secs}&q=${args.q ?? 'high'}${args.night ? '&time=night' : ''}`); const load = Date.now() - t0;
  if (!forced) throw new Error('main.js has changed: startPos not found');
  await page.evaluate(() => { const G = __game, u = G.city.update, H = window.__hole = { worst: 0, since: 0, now: 0, windows: 0 }; G.city.update = function (p, ...a) { const r = u.call(this, p, ...a), t = performance.now(), ok = G.city.whole(p, 300); if (ok) H.since = 0; else { H.since ||= t; H.worst = Math.max(H.worst, t - H.since); } H.windows = G.city.windows?.length ?? 0; return r; }; });
  await page.waitForFunction(() => window.__bench, null, { timeout: (secs + 25) * 1000, polling: 500 });
  const r = await page.evaluate(() => ({ ...__hole, ...__bench }));
  const hole = await page.evaluate(() => __hole.worst);
  console.log(`${args.dir ?? 'north'} ${args.s ?? 4300} ${args.q ?? 'high'}: ready ${(load / 1000).toFixed(1)} s, ${r.windows} windows, frames ${r.frames}, late ${r.late}, median ${r.median} ms, longest hole near the rider ${(hole / 1000).toFixed(2)} s, errors ${errors.length}`);
  console.log(hole > 1000 || !r.windows || errors.length ? 'THE QUICK START LEAVES HOLES' : 'THE CITY KEEPS UP'); process.exitCode = hole > 1000 || !r.windows || errors.length ? 1 : 0;
} finally { await browser.close(); }
