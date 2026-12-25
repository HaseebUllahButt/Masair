// The phone takes the graphics card away: does the ride come back to the same place, with no stream of errors?
//   flock /tmp/pindi-gpu.lock node tools/lost.mjs [--case=ride,pause,hidden,twice,error] [--q=low]
import { open, base, args } from './browser.mjs';
const cases = (args.case ?? 'ride,pause,hidden,error').split(','), { browser, page, errors } = await open({ w: 718, h: 360, mobile: true, first: true }); let bad = 0;
await page.addInitScript(() => { let h = false; Object.defineProperty(document, 'hidden', { get: () => h }); Object.defineProperty(document, 'visibilityState', { get: () => h ? 'hidden' : 'visible' }); window.hide = on => { h = on; document.dispatchEvent(new Event('visibilitychange')); }; });
const ready = () => page.waitForFunction(() => document.getElementById('start')?.classList.contains('ready') && !document.getElementById('ride').disabled, null, { timeout: 50000, polling: 100 });
const where = () => page.evaluate(() => ({ s: Math.round(__game.ride.s), lat: +__game.ride.lat.toFixed(1), time: __game.ctx.time.id, q: __game.ctx.quality.name }));
const lose = () => page.evaluate(() => { const x = __game.ctx.renderer.getContext().getExtension('WEBGL_lose_context'); x.loseContext(); setTimeout(() => x.restoreContext(), 300); });
try {
  await page.goto(base + '/' + (args.q ? '?q=' + args.q : '')); await ready();
  for (const c of cases) {
    if (c !== 'twice') await page.evaluate(() => sessionStorage.removeItem('pindi-lost'));
    await page.evaluate(() => { __game.ride.go(__game.ride.s + 700, -3); __game.ctx.time.id === 'golden' && dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyN' })); window.__old = true; });
    await page.click('#ride'); await page.waitForTimeout(2500); if (c === 'pause') { await page.click('#pauseBtn'); await page.waitForTimeout(500); }
    const was = await where(), n = errors.length; let t = Date.now(); const calls = () => page.evaluate(() => performance.getEntriesByType('resource').reduce((a, r) => a + r.transferSize, 0));
    if (c === 'hidden') { await page.evaluate(() => hide(true)); await page.waitForTimeout(300); await lose(); await page.waitForTimeout(1500); console.log('  still the old page while hidden:', await page.evaluate(() => !!window.__old)); t = Date.now(); await page.evaluate(() => hide(false)); }
    else if (c === 'error') await page.evaluate(() => { __game.ctx.sunRig.update = () => { throw new Error('test fault'); }; });
    else await lose();
    await page.waitForTimeout(350); console.log('  words:', await page.evaluate(() => document.getElementById('lost')?.innerText.replace(/\s+/g, ' ')).catch(() => '(page is loading)'));
    if (args.shot) await page.screenshot({ path: `${args.shot}/${c}.png` }).catch(() => {});
    if (c === 'error') { await page.waitForTimeout(700); await page.click('#lost button', { timeout: 3000 }).catch(() => {}); }
    const back = await page.waitForFunction(() => !window.__old, null, { timeout: 8000 }).then(() => ready()).then(() => true, () => false), now = await where().catch(() => null), k = errors.length - n;
    const ok = back && now && Math.abs(now.s - was.s) < 25 && now.time === was.time && now.q === was.q && k < 4; if (!ok) bad++;
    console.log(`${ok ? 'good' : 'BAD '} ${c}: came back ${back}, ${((Date.now() - t) / 1000).toFixed(1)} s, was ${JSON.stringify(was)}, now ${JSON.stringify(now)}, errors ${k}, button "${await page.textContent('#ride').catch(() => '')}", from the network ${back ? (await calls() / 1e6).toFixed(2) : '?'} MB`);
    if (!back) { await page.goto(base + '/' + (args.q ? '?q=' + args.q : '')); await ready(); }
  }
} finally { await browser.close(); } process.exitCode = bad ? 1 : 0;
