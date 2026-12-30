// The map in the real game: pictures of it in six places, the keys, and what it costs.
//   wp <commit> <folder> node tools/ui/map_live.mjs --part=views --only=saddar,waris --out='$OUT'
//   --part=keys: M, taps, drag, wheel, Esc, the menu.   --part=cost: one ride, the map on and off by turns every 1.5 s, and the download after Ride
import { open, base, args } from '../browser.mjs';
import { mkdirSync } from 'node:fs';
const out = args.out ?? 'shots/map', part = args.part ?? 'views'; mkdirSync(out, { recursive: true }); let bad = 0; const ok = (n, y, note = '') => { if (!y) bad++; console.log(y ? 'ok   ' : 'FAULT', n, note); };
const VIEWS = { sardaran: ['street=-1059.78,-2456.91,-1.9&time=golden', 3], choa: ['street=-749.02,-2730.62,-2.36&time=golden', 2.5], saddar: ['s=420&dir=north&time=golden', 4], waris: ['s=3250&dir=north&time=night', 6], bazaar: ['street=-497.3,-1513.4,-1.94&time=golden', 2.5], islamabad: ['street=-1295,-12425.5,-2.12&time=golden', 5], large: ['s=2100&dir=north&time=golden', 3], phone: ['s=2100&dir=north&time=golden', 5], tall: ['s=2100&dir=north&time=night', 5] };
const seen = () => { for (const k of ['pindi-hints', 'pindi-look', 'pindi-keys', 'pindi-lift']) localStorage.setItem(k, 'seen'); localStorage.setItem('pindi-sound', 'off'); localStorage.setItem('pindi-falls', 'gentle'); };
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
  // the test rider of ?bench rides on a free lane at a steady 12 m/s. off: no map. on: the map. still: it shows but does not move. half: it moves in each second picture.
  const ways = (args.ways ?? 'off,on').split(','), rounds = +(args.rounds ?? 24), { browser, page, errors } = await open({ w: 1920, h: 1080 }), wait = ms => page.waitForTimeout(ms), all = Object.fromEntries(ways.map(w => [w, []]));
  if (args.soft) await page.route(/map-worker/, async r => { const a = await r.fetch(), t = await a.text(); await r.fulfill({ response: a, body: t.replace(/getContext\(([`'"])2d\1\)/g, 'getContext("2d",{willReadFrequently:true})') }); }); // the worker paints without the graphics card
  try {
    await page.addInitScript(seen); await page.goto(`${base}/index.html?q=${args.q ?? 'high'}&bench&clear&speed=12&s=420&dir=north&time=golden`); const c = await page.context().newCDPSession(page); await c.send('Performance.enable');
    await page.waitForFunction(() => document.getElementById('map').classList.contains('ready'), null, { timeout: 200000 });
    await page.evaluate(() => { const m = __game.ui.map, f = m.update, L = window.__map = { ms: 0, moved: 0, gaps: [], way: 'on' }; let n = 0, last = 0; m.update = dt => { n++; if (L.way === 'still' || L.way === 'half' && n % 2) return; const was = m.steps, t = performance.now(); f(L.way === 'half' ? dt * 2 : dt); L.ms += performance.now() - t; L.moved += m.steps - was; }; requestAnimationFrame(function go(t) { if (last) L.gaps.push(t - last); last = t; requestAnimationFrame(go); }); });
    const read = async () => { const o = Object.fromEntries((await c.send('Performance.getMetrics')).metrics.map(m => [m.name, m.value])); return { task: o.TaskDuration * 1000, script: o.ScriptDuration * 1000, ...await page.evaluate(() => { const L = __map, l = { ...L, v: __game.ride.v }; Object.assign(L, { ms: 0, moved: 0, gaps: [] }); return l; }) }; };
    await wait(6000);
    for (let i = 0; i < rounds * ways.length; i++) {
      const r = Math.floor(i / ways.length), k = (r + i) % ways.length, way = ways[r % 2 ? ways.length - 1 - k : k]; await page.evaluate(w => { __map.way = w; const m = __game.ui.map, v = w === 'off' ? 'off' : 'small'; if (m.shown !== (v === 'small')) m.set(v); }, way); await wait(500);
      const a = await read(); await wait(1500); const b = await read(), n = b.gaps.length; all[way].push({ n, page: (b.task - a.task) / n, script: (b.script - a.script) / n, own: b.ms / n, moved: b.moved / n, late: b.gaps.filter(x => x > 25).length / n, v: b.v });
    }
    const mid = (l, k) => { const v = l.map(o => o[k]), m = v.reduce((a, b) => a + b, 0) / v.length; return [m, Math.sqrt(v.reduce((a, b) => a + (b - m) ** 2, 0) / Math.max(1, v.length - 1) / v.length), v.sort((a, b) => a - b)[v.length >> 1]]; }, say = (l, k, f = 1, d = 3) => { const [m, e, h] = mid(l, k); return `${(m * f).toFixed(d)} +-${(e * f).toFixed(d)} (middle ${(h * f).toFixed(d)})`; };
    for (const w of ways) console.log((args.soft ? 'soft ' : '') + w.padEnd(6), `page ${say(all[w], 'page')} ms a picture, script ${say(all[w], 'script')}, the map's own code ${mid(all[w], 'own')[0].toFixed(3)}, moves in ${(mid(all[w], 'moved')[0] * 100).toFixed(0)}%, late ${say(all[w], 'late', 100, 1)}%, ${mid(all[w], 'v')[0].toFixed(1)} m/s, ${all[w].reduce((a, o) => a + o.n, 0)} pictures`);
    ok('no page errors', !errors.length, errors.slice(0, 3).join(' | '));
  } finally { await browser.close(); }
}
await { views, keys, cost }[part](); console.log(bad ? `${bad} faults` : 'no faults'); process.exitCode = bad ? 1 : 0;
