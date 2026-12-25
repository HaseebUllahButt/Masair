// Pictures of the start and pause screens, by day and night, on a desk and on a phone.
//   flock /tmp/pindi-gpu.lock node tools/menu.mjs [--mobile] [--portrait] [--out=shots/core/menu]
import { open, visit, args } from './browser.mjs';
import { mkdirSync } from 'fs';
const mob = !!args.mobile, up = !!args.portrait, { browser, page, errors } = await open(mob ? (up ? { w: 390, h: 844, mobile: true } : { w: 844, h: 390, mobile: true }) : { w: 1280, h: 720 }), out = args.out ?? 'shots/core/menu', name = mob ? (up ? 'upright_' : 'phone_') : ''; mkdirSync(out, { recursive: true });
const wait = ms => page.waitForTimeout(ms), pic = n => page.screenshot({ path: `${out}/${name}${n}.png` });
try {
  await visit(page, 'x=1'); await wait(4500); await pic('start'); if (!mob) { await wait(12500 + 7000); await pic('start_bike'); }
  await page.click('#start [data-open=time]'); await page.click('[data-set="time:night"]'); await wait(6500); await pic('start_night');
  await page.click('#ride'); await wait(1200); await pic('riding'); if (mob) await page.click('#pauseBtn'); else await page.keyboard.press('Escape'); await wait(3500); await pic('pause'); await page.click('#resume'); await wait(900); console.log(JSON.stringify(await page.evaluate(() => ({ open: __game.menu?.open ?? null, traffic: __game.traffic?.cars?.length }))), 'page errors:', errors.length);
} finally { await browser.close(); }
