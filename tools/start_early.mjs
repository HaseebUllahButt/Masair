// Old against new: press Ride as soon as it is there and hold the key. When is the scene ready, when does the bike move, when does the rider see the
// first moving picture (shown), and how many pictures are late in the 4 s after it? The builds take turns, and no shader comes from a store.
//   pq speed taskset -c 4-9 node tools/start_early.mjs <old build> <new build> [--turns=8 --rest=1 (seconds)]     six slow cores
// --phone uses the phone settings of audit/bytes.mjs. --trace shows late frames and texture work in ms from Ride.
const screen = process.argv.includes('--phone') ? {
  viewport: { width: 412, height: 780 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2.6,
  userAgent: 'Mozilla/5.0 (Linux; Android 14; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36'
} : { viewport: { width: 1688, height: 883 } };
import { chromium } from 'playwright'; import { serve } from './start_server.mjs'; import { createServer } from 'node:http'; process.env.MESA_SHADER_CACHE_DISABLE = 'true';
const roots = process.argv.slice(2).filter(a => !a.startsWith('--')), num = (n, d) => +(process.argv.find(a => a.startsWith(`--${n}=`))?.split('=')[1] ?? d), turns = num('turns', 5), S = await Promise.all(roots.map(serve)), blank = createServer((q, r) => r.writeHead(200, { 'content-type': 'text/html' }).end('<p>x')), all = roots.map(() => []); await new Promise(ok => blank.listen(0, ok));
for (let t = 0; t < turns; t++) for (const k of t % 2 ? [...roots.keys()].reverse() : roots.keys()) { await new Promise(ok => setTimeout(ok, num('rest', 10) * 1000)); const b = await chromium.launch({ executablePath: process.env.CHROME ?? '/usr/bin/chromium', args: ['--ignore-gpu-blocklist', '--enable-gpu', '--use-angle=gl', '--mute-audio', '--site-per-process'] }), p = await b.newPage(screen);
if (process.argv.includes('--trace')) await p.addInitScript(() => {
  const log = window.work = [], gl = WebGL2RenderingContext.prototype;
  let frame = 0;
  requestAnimationFrame(function tick(t) { frame = t; requestAnimationFrame(tick); });
  for (const name of ['texStorage3D', 'texSubImage3D', 'generateMipmap']) {
    const fn = gl[name];
    gl[name] = function (...args) {
      if (!window.__ready || args[0] !== this.TEXTURE_2D_ARRAY) return fn.apply(this, args);
      const start = performance.now(), result = fn.apply(this, args);
      const kb = name === 'texSubImage3D' ? args[5] * args[6] * args[7] / 256 : 0;
      log.push([kb ? frame : start, kb || name, performance.now() - start]);
      return result;
    };
  }
  new PerformanceObserver(l => {
    for (const e of l.getEntries()) if (window.__ready && e.duration > 50) {
      const s = e.scripts.sort((a,b) => b.duration - a.duration)[0];
      log.push([e.startTime, s?.sourceFunctionName || s?.invoker || 'frame', e.duration]);
    }
  }).observe({type:'long-animation-frame'});
});
await p.addInitScript(() => { if (location.hostname === 'localhost') return; const o = window.__p = { gaps: [] }; new PerformanceObserver(l => { for (const e of l.getEntries()) if (o.ready && !o.shown && e.name === 'keydown' && e.startTime >= o.ready - 1) o.shown = e.startTime + e.duration; }).observe({ type: 'event', durationThreshold: 16, buffered: true }); let last = 0, origin; const tick = () => { const now = performance.now(), g = window.__game, B = document.getElementById('ride'); if (o.ready && now - last > 40 && last) o.gaps.push([Math.round(last), Math.round(now - last)]); last = now;
  if (!o.press && B && B.textContent !== 'Ride' && o.seen) o.press = now; if (B && !B.disabled && B.textContent === 'Ride') o.seen = true; if (window.__ready && !o.ready) o.ready = now; if (g?.ui?.playing && !o.playing) o.playing = now; if (g?.ride) { origin ??= { ...g.ride.pos }; if (g.ride.v > 0 && !o.v) o.v = now; if (g.ui?.playing && Math.hypot(g.ride.pos.x - origin.x, g.ride.pos.z - origin.z) > .02 && !o.moved) o.moved = now; if (o.moved && now - o.moved > 4000 && !o.end) o.end = now; } requestAnimationFrame(tick); }; requestAnimationFrame(tick); });
await p.goto(`http://localhost:${blank.address().port}/`); await p.waitForTimeout(300); await p.goto(S[k].url + '?time=golden', { waitUntil: 'commit' }); await p.waitForFunction(() => window.__p?.seen, null, { timeout: 30000, polling: 'raf' }); { const B = await p.evaluate(() => { const r = document.getElementById('ride').getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; }); await p.mouse.click(...B); await p.keyboard.down('KeyW'); } await p.waitForFunction(() => window.__p?.ready, null, { timeout: 60000, polling: 2 }); await p.keyboard.press('KeyX'); await p.waitForFunction(() => window.__p?.end, null, { timeout: 60000, polling: 50 }); all[k].push(await p.evaluate(() => __p)); if (process.argv.includes('--trace')) {
  const data = await p.evaluate(() => {
    const byFrame = new Map();
    for (const [at, kind, dt] of work) {
      const t = Math.round(at - __p.ready);
      if (typeof kind === 'number') byFrame.set(t, (byFrame.get(t) ?? 0) + kind);
      else if (kind !== 'texStorage3D') byFrame.set(kind + '@' + t, Math.round(dt));
    }
    const uploads = [...byFrame].filter(([k]) => typeof k === 'number');
    const error = __game.ctx.renderer.getContext().getError();
    if (error) throw Error('Graphics error ' + error);
    return { frames: uploads.length, maxKiB: Math.max(0, ...uploads.map(([,n]) => n)), gaps: __p.gaps.map(([t,d]) => [Math.round(t - __p.ready),d]), work: [...byFrame].filter(([k]) => typeof k !== 'number') };
  });
  console.log(roots[k], JSON.stringify(data));
}
await b.close(); }
const mid = l => l.sort((a, b) => a - b)[l.length >> 1]; roots.forEach((r, k) => { console.log(r.split('/').pop().padEnd(9), ['press', 'ready', 'playing', 'v', 'moved', 'shown'].map(n => n + ' ' + Math.round(mid(all[k].map(o => o[n])))).join('  '), ' pictures over 40 ms in 4 s:', all[k].map(o => o.gaps.length + ' (' + o.gaps.reduce((a, g) => Math.max(a, g[1]), 0) + ')').join(' ')); console.log('   ', all[k].at(-1).gaps.map(g => g.join(':')).join(' ')); }); process.exit(0);
