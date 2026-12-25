// Pictures of every screen, by touch as a person does it: start, choices, settings, riding with hints, riding, pause.
//   node tools/ui/screens.mjs --size=844x390 [--page=ui.draft.html] [--out=shots/lead/r4/ui] [--notch] [--big]
import { open, base, args } from '../browser.mjs';
import { mkdirSync } from 'node:fs';
const [w, h] = (args.size ?? '844x390').split('x').map(Number), mobile = w * h < 9e5, out = args.out ?? 'shots/lead/r4/ui', name = `${out}/${w}x${h}${args.big ? '-big' : ''}${args.notch ? '-notch' : ''}-`; mkdirSync(out, { recursive: true });
const { browser, page, errors } = await open({ w, h, mobile }), wait = ms => page.waitForTimeout(ms), pic = n => page.screenshot({ path: name + n + '.png', scale: 'css' }), c = await page.context().newCDPSession(page);
const tap = s => mobile ? page.tap(s) : page.click(s);
/** what is cut off or lies on something else on the present screen */
const faults = where => page.evaluate(where => { const v = [...document.querySelectorAll('.veil')].find(e => !e.classList.contains('off') && getComputedStyle(e).visibility !== 'hidden'), o = []; if (!v) return o; const r = [...v.querySelectorAll('h1,button,.line'), document.getElementById('osm')].filter(e => e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden' && (e.textContent || e.id)).map(e => [e.textContent.slice(0, 22), e.getBoundingClientRect(), e]);
  for (const [t, b, e] of r) { if (b.left < -9 || b.right > innerWidth + 1 || ((b.top < 0 || b.bottom > innerHeight) && v.scrollHeight <= v.clientHeight)) o.push(`${where}: "${t}" is cut off`); if (e.tagName === 'BUTTON' && b.height < 43) o.push(`${where}: "${t}" is ${b.height.toFixed(0)} px high`); }
  for (let i = 0; i < r.length; i++) for (let j = i + 1; j < r.length; j++) { const a = r[i][1], b = r[j][1]; if (Math.min(a.right, b.right) - Math.max(a.left, b.left) > 2 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 2) o.push(`${where}: "${r[i][0]}" lies on "${r[j][0]}"`); } if (v.scrollHeight > v.clientHeight + 1) o.push(`${where}: scrolls ${v.scrollHeight - v.clientHeight} px`); return o; }, where);
const all = [], look = async n => { await wait(350); await pic(n); all.push(...await faults(n)); };
try {
  if (args.notch) await c.send('Emulation.setSafeAreaInsetsOverride', { insets: w > h ? { left: 47, right: 47, bottom: 21 } : { top: 47, bottom: 34 } });
  if (args.big) await page.addInitScript(() => document.addEventListener('DOMContentLoaded', () => { document.documentElement.style.fontSize = '200%'; }));
  await page.goto(`${base}/${args.page ?? 'index.html'}?x=1`); await page.waitForFunction(() => document.getElementById('ride')?.textContent === 'Ride' || window.__failed, null, { timeout: 50000 }); const f = await page.evaluate(() => window.__failed); if (f) throw Error(f);
  await wait(2200); await look('1-start'); await tap('#start [data-open=place]'); await look('2-place'); await tap('[data-id=back]'); await tap('#start [data-open=time]'); await look('3-time'); await tap('[data-id=back]'); await tap('#start [data-open=settings]'); await look('4-settings'); await tap('[data-id=picture]'); await look('5-picture'); await tap('[data-id=back]'); await tap('[data-id=back]');
  await tap('#ride'); await wait(2300); await pic('6-hints');
  if (mobile) { const P = (x, y) => [{ x: w * .25 + x, y: h * .6, id: 1 }, { x: w * .75, y: h * .7 - y, id: 2 }]; await c.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: P(0, 0) }); for (let i = 1; i <= 24; i++) { await c.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: P(Math.sin(i / 4) * 30, i * 2.6) }); await wait(30); } await wait(3000); await pic('7-riding'); await c.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); }
  else { await page.keyboard.down('ArrowUp'); await wait(6500); await pic('7-riding'); await page.keyboard.up('ArrowUp'); }
  if (mobile) { await page.touchscreen.tap(w - 60, 30); } else await page.keyboard.press('Escape'); await wait(1400); await look('8-pause'); await tap('#pause [data-open=settings]'); await look('9-pause-settings'); await tap('[data-id=back]'); await tap('#resume'); await wait(700);
  console.log(w, h, JSON.stringify(await page.evaluate(() => ({ playing: __game.ui.playing, open: __game.menu.open ?? null }))), all.length ? '\n  ' + all.join('\n  ') : 'nothing cut off or overlapping', 'page errors:', errors.length);
} finally { await browser.close(); }
