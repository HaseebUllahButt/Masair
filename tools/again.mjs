// The first and the second start in one browser: seconds to Ride, bytes over the wire, and the steps of the bar.
//   pq pic node tools/again.mjs <address of a built copy> [--size=1688x883] [--gl] [--slow=4] [--starts=2] [--ride] [--files: the largest files of the first start]
// --gl: the graphics path of Chrome and Brave on Linux, where the browser can prepare shaders on the side. --ride: press Ride at the end and look for faults.
import { chromium } from 'playwright'; import net from 'node:net';
const to = new URL(process.argv[2]), args = Object.fromEntries(process.argv.slice(3).map(a => a.replace(/^--/, '').split('='))), [w, h] = (args.size ?? '1688x883').split('x').map(Number), phone = w < 1000;
let bytes = 0; const between = net.createServer(c => { const s = net.connect(+to.port, to.hostname); c.pipe(s); s.on('data', d => { bytes += d.length; }); s.pipe(c); for (const x of [c, s]) x.on('error', () => { c.destroy(); s.destroy(); }); }); await new Promise(ok => between.listen(0, '127.0.0.1', ok));
const browser = await chromium.launch({ headless: true, executablePath: process.env.CHROME ?? '/usr/bin/chromium', args: ['--ignore-gpu-blocklist', '--enable-gpu', '--mute-audio', ...('gl' in args ? ['--use-angle=gl'] : ['--use-angle=vulkan', '--enable-features=Vulkan'])] }); let bad = 0;
try {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, ...(phone ? { hasTouch: true, isMobile: true, deviceScaleFactor: 2.6, userAgent: 'Mozilla/5.0 (Linux; Android 14; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36' } : {}) }), page = await ctx.newPage();
  page.on('pageerror', e => { bad++; console.error('[pageerror]', e.stack?.slice(0, 500)); }); page.on('console', m => { if (m.type() === 'error') { bad++; console.error('[page]', m.text().slice(0, 300)); } });
  const files = []; if ('files' in args) page.on('requestfinished', async r => { try { const z = await r.sizes(); files.push([z.responseBodySize, new URL(r.url()).pathname.split('/').slice(-2).join('/')]); } catch { /* from the store of the browser */ } });
  if (args.slow) await (await ctx.newCDPSession(page)).send('Emulation.setCPUThrottlingRate', { rate: +args.slow });
  await page.addInitScript(() => { window.__long = []; try { new PerformanceObserver(l => { for (const e of l.getEntries()) if (e.duration > 200) __long.push([Math.round(e.startTime), Math.round(e.duration)]); }).observe({ type: 'longtask', buffered: true }); } catch {} });
  for (let i = 1; i <= +(args.starts ?? 2); i++) {
    bytes = 0; await page.goto(`http://127.0.0.1:${between.address().port}${to.pathname}${to.search}`, { waitUntil: 'commit' });
    await page.waitForFunction(() => window.__ready && document.querySelector('#ride')?.textContent.startsWith('Ride') && !document.querySelector('#ride').disabled, null, { timeout: 110000, polling: 30 }); const got = bytes;
    const o = await page.evaluate(() => ({ ms: Math.round(performance.now()), long: __long, marks: Object.fromEntries(performance.getEntriesByType('mark').filter(m => m.name.startsWith('ride-')).map(m => [m.name.slice(5), Math.round(m.startTime)])), city: !!window.__game.city, cars: window.__game.traffic?.drivers.cars.length }));
    const m = o.marks; console.log(`start ${i}: Ride after ${(o.ms / 1000).toFixed(1)} s, ${(got / 1e6).toFixed(2)} MB. vehicles ${m.cars}, streets ${m['70']}, 80% ${m['80']}, scenery ${m['90']}, 94% ${m['94']}, first picture ${m.draw0}, ${o.cars} vehicles on the road. Stops over 0.2 s [at, ms] ${JSON.stringify(o.long)}`);
    if ('files' in args && i === 1) console.log(files.length + ' files, kB:', files.sort((a, b) => b[0] - a[0]).slice(0, 45).map(([b, n]) => `${n} ${(b / 1000).toFixed(0)}`).join(', '));
    if (!o.city || !o.cars) bad++; await page.waitForTimeout(1500);
  }
  if ('ride' in args) { await page.click('#ride'); await page.waitForTimeout(6000); console.log('ride', JSON.stringify(await page.evaluate(() => ({ playing: window.__game.ui.playing, ...window.__stats })))); if (args.ride !== '1') await page.screenshot({ path: args.ride }); }
} finally { await browser.close(); between.close(); } console.log(bad ? bad + ' faults' : 'no faults'); process.exitCode = bad ? 1 : 0;
