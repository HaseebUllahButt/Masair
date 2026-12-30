// The map in the real game: pictures of it in six places, the keys, and what it costs.
//   wp <commit> <folder> node tools/ui/map_live.mjs --part=views --only=saddar,waris --out='$OUT'
//   --part=keys: M, taps, drag, wheel, Esc, the menu.   --part=cost: one ride, the map on and off by turns every 1.5 s, and the download after Ride
import { open, base, args } from '../browser.mjs';
import { mkdirSync } from 'node:fs';
const out = args.out ?? 'shots/map', part = args.part ?? 'views'; mkdirSync(out, { recursive: true }); let bad = 0; const ok = (n, y, note = '') => { if (!y) bad++; console.log(y ? 'ok   ' : 'FAULT', n, note); };
const VIEWS = { saddar: ['s=420&dir=north&time=golden', 6], waris: ['s=3250&dir=north&time=night', 6], bazaar: ['street=-497.3,-1513.4,-1.94&time=golden', 2.5], islamabad: ['street=-1197,-12280.4,-2.11&time=golden', 5], large: ['s=2100&dir=north&time=golden', 3], phone: ['s=2100&dir=north&time=golden', 5], tall: ['s=2100&dir=north&time=night', 5] };
const seen = () => { for (const k of ['pindi-hints', 'pindi-look', 'pindi-keys', 'pindi-lift']) localStorage.setItem(k, 'seen'); localStorage.setItem('pindi-sound', 'off'); };
async function begin(query, { w = 1920, h = 1080, mobile = false, q = args.q ?? 'high' } = {}) {
  const o = await open({ w, h, mobile }), { page } = o; await page.addInitScript(seen); await page.goto(`${base}/index.html?q=${q}&${query}`); await page.waitForFunction(() => document.getElementById('start')?.classList.contains('ready') || window.__failed, null, { timeout: 200000 });
  const f = await page.evaluate(() => window.__failed); if (f) throw Error(f); await (mobile ? page.tap('#ride') : page.click('#ride')); await page.waitForFunction(() => __game.ui.playing, null, { timeout: 20000 }); return { ...o, wait: ms => page.waitForTimeout(ms) };
}
const state = page => page.evaluate(() => { const g = __game, m = document.getElementById('map'), s = getComputedStyle(m); return { playing: g.ui.playing, open: g.menu.open ?? null, big: g.ui.map.big, small: s.display !== 'none' && s.visibility === 'visible' && +s.opacity > .5, saved: localStorage.getItem('pindi-map'), name: m.querySelector('span').textContent }; });
async function views() {
  await Promise.all((args.only ?? Object.keys(VIEWS).join(',')).split(',').map(async n => {
    const [query, secs] = VIEWS[n], phone = n === 'phone' ? { w: 844, h: 390, mobile: true, q: 'medium' } : n === 'tall' ? { w: 390, h: 844, mobile: true, q: 'medium' } : {}, { browser, page, errors, wait } = await begin(query, phone);
    try {
      await page.waitForFunction(() => document.getElementById('map').classList.contains('ready'), null, { timeout: 30000 }); await page.keyboard.down('ArrowUp'); await wait(secs * 1000); await page.keyboard.up('ArrowUp'); if (n === 'large') { await page.keyboard.press('KeyM'); await wait(1500); }
      await page.screenshot({ path: `${out}/${n}.png` }); const s = await state(page); ok(n, n === 'large' ? s.big : s.small, JSON.stringify(s)); if (n === 'large') { await page.mouse.move(1100, 500); for (let i = 0; i < 4; i++) { await page.mouse.wheel(0, -300); await wait(120); } await wait(600); await page.screenshot({ path: `${out}/large-near.png` }); for (let i = 0; i < 14; i++) { await page.mouse.wheel(0, 300); await wait(60); } await wait(800); await page.screenshot({ path: `${out}/large-far.png` }); }
      ok(n + ' without page errors', !errors.length, errors.slice(0, 3).join(' | '));
    } finally { await browser.close(); }
  }));
}
async function keys() {
  const { browser, page, errors, wait } = await begin('s=420&dir=north', { w: 1280, h: 720, q: 'medium' }); let s; const now = async (ms = 700) => { await wait(ms); return s = await state(page); };
  try {
    await page.waitForFunction(() => document.getElementById('map').classList.contains('ready'), null, { timeout: 30000 }); await now(); ok('the small map shows in the ride', s.small && s.name === 'Murree Road', JSON.stringify(s));
    await page.keyboard.press('KeyM'); await now(); ok('M: large, and the game pauses', s.big && !s.playing && s.open === 'pause' && !s.small, JSON.stringify(s)); const at = () => page.evaluate(() => document.querySelector('#mapBig .arrow').style.transform), a = await at();
    await page.mouse.move(700, 300); await page.mouse.down(); await page.mouse.move(800, 380, { steps: 5 }); await page.mouse.up(); const b = await at(); ok('drag moves it', a !== b, b); await page.mouse.wheel(0, -400); await wait(200); ok('the wheel changes its size', await at() !== b);
    await page.keyboard.press('KeyM'); await now(1500); ok('M again: off, and he rides on', !s.big && s.playing && !s.small && s.saved === 'off', JSON.stringify(s)); await page.keyboard.press('KeyM'); await now(); ok('M again: small', s.small && s.playing && s.saved === null, JSON.stringify(s));
    await page.click('#map'); await now(); ok('a tap on it: large', s.big); await page.keyboard.press('Escape'); await now(1500); ok('Esc: he rides on, the small one stays', !s.big && s.playing && s.small, JSON.stringify(s));
    await page.keyboard.press('Escape'); await now(1500); ok('the pause hides it', !s.small && s.open === 'pause'); await page.click('#mapBtn'); await now(); ok('the pause screen opens the large one', s.big); await page.click('#mapBig [data-id=corner]'); await page.click('#mapBig [data-id=shut]'); await now(); ok('Close: back to the pause, small map off', !s.big && s.open === 'pause' && s.saved === 'off', JSON.stringify(s));
    await page.click('#pause [data-open=settings]'); await wait(300); await page.screenshot({ path: `${out}/settings.png` }); await page.click('[data-id=map].set'); await now(100); ok('the setting turns it on', s.saved === null); await page.click('[data-id=back]'); await page.click('#resume'); await now(1800); ok('and it is there in the ride', s.small && s.playing, JSON.stringify(s)); ok('no page errors', !errors.length, errors.slice(0, 3).join(' | '));
  } finally { await browser.close(); }
}
async function cost() {
  // the test rider of ?bench rides on a free lane at a steady 12 m/s: both ways of the test see the same ride
  const { browser, page, errors } = await open({ w: 1920, h: 1080 }), wait = ms => page.waitForTimeout(ms); await page.addInitScript(seen); await page.goto(`${base}/index.html?q=${args.q ?? 'high'}&bench&clear&speed=12&s=420&dir=north&time=golden`); const c = await page.context().newCDPSession(page); await c.send('Performance.enable'); const sum = { on: {}, off: {} }, frames = { on: [], off: [] };
  try {
    await page.waitForFunction(() => document.getElementById('map').classList.contains('ready'), null, { timeout: 200000 });
    await page.evaluate(() => { const m = __game.ui.map, f = m.update, L = window.__map = { ms: 0, n: 0, moved: 0, gaps: [], top: 0 }; m.update = dt => { const was = m.steps, t = performance.now(); f(dt); const d = performance.now() - t; L.ms += d; L.top = Math.max(L.top, d); L.n++; if (m.steps !== was) L.moved++; }; let last = 0; requestAnimationFrame(function go(t) { if (last) L.gaps.push(t - last); last = t; requestAnimationFrame(go); }); });
    await wait(5000); const read = async () => { const o = Object.fromEntries((await c.send('Performance.getMetrics')).metrics.map(m => [m.name, m.value])), l = await page.evaluate(() => { const l = { ...__map, v: __game.ride.v }; Object.assign(__map, { ms: 0, n: 0, moved: 0, gaps: [], top: 0 }); return l; }); return { o, l }; };
    for (let i = 0; i < +(args.pairs ?? 14) * 2; i++) {
      const way = (i + (i >> 1)) % 2 ? 'off' : 'on'; await page.evaluate(w => __game.ui.map.set(w === 'on' ? 'small' : 'off'), way); await wait(250); const a = await read(); await wait(1500); const b = await read(), S = sum[way]; frames[way].push(...b.l.gaps);
      for (const k of ['TaskDuration', 'ScriptDuration', 'LayoutDuration', 'RecalcStyleDuration']) S[k] = (S[k] ?? 0) + (b.o[k] - a.o[k]) * 1000; S.n = (S.n ?? 0) + b.l.n; S.own = (S.own ?? 0) + b.l.ms; S.moved = (S.moved ?? 0) + b.l.moved; S.top = Math.max(S.top ?? 0, b.l.top); S.v = (S.v ?? 0) + b.l.v / +(args.pairs ?? 14);
    }
    for (const w of ['on', 'off']) { const S = sum[w], g = frames[w].sort((x, y) => x - y), p = f => g[Math.floor(g.length * f)]?.toFixed(1); console.log(w.padEnd(4), `${S.n} pictures, page ${(S.TaskDuration / S.n).toFixed(3)} ms each, script ${(S.ScriptDuration / S.n).toFixed(3)}, style ${(S.RecalcStyleDuration / S.n).toFixed(3)}, layout ${(S.LayoutDuration / S.n).toFixed(3)}, the map itself ${(S.own / S.n).toFixed(4)} (most ${S.top.toFixed(2)}), moved in ${(100 * S.moved / S.n).toFixed(0)}%, gaps median ${p(.5)}, 99% ${p(.99)}, late ${g.filter(x => x > 25).length}, speed ${S.v.toFixed(0)} m/s`); }
    console.log('map files:', JSON.stringify(await page.evaluate(() => { const go = 0; return performance.getEntriesByType('resource').filter(r => /roads|map-(worker|paint)/.test(r.name)).map(r => [r.name.split('/').pop(), Math.round(r.startTime - go) + ' ms after the page began', r.encodedBodySize]); }))); ok('no page errors', !errors.length, errors.slice(0, 3).join(' | '));
  } finally { await browser.close(); }
}
await { views, keys, cost }[part](); console.log(bad ? `${bad} faults` : 'no faults'); process.exitCode = bad ? 1 : 0;
