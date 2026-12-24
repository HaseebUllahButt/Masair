// Pictures from any place on the road, one page for many places.
//   flock /tmp/pindi-gpu.lock node tools/shot.mjs --s=2400 --dir=north --cam=fp --out=shots/core/a.png
//   several: --at=north:2400,south:5200,north:300:chase   --out is then a folder    --q=high --size=1280x720 --query=az=20
import { open, visit, args } from './browser.mjs';
import { mkdirSync } from 'fs';
const [w, h] = (args.size ?? '1280x720').split('x').map(Number), { browser, page } = await open({ w, h, mobile: !!args.mobile });
const list = args.at ? args.at.split(',').map(a => { const [d, s, cam] = a.split(':'); return { d, s, cam: cam ?? args.cam ?? 'fp' }; }) : [{ d: args.dir ?? 'north', s: args.s ?? 300, cam: args.cam ?? 'fp' }];
if (args.at) mkdirSync(args.out ?? 'shots/core', { recursive: true });
try { for (const [i, p] of list.entries()) {
  const t = Date.now(); await visit(page, `shot=1${args.q === 'auto' ? '' : '&q=' + (args.q ?? 'high')}&dir=${p.d}&s=${p.s}&cam=${p.cam}${args.lat ? '&lat=' + args.lat : ''}${args.query ? '&' + args.query : ''}`);
  const out = args.at ? `${args.out ?? 'shots/core'}/${args.prefix ?? ''}${p.d}_${p.s}${p.cam === 'fp' ? '' : '_' + p.cam}.png` : args.out ?? 'shots/core/shot.png';
  await page.screenshot({ path: out }); console.log(out, ((Date.now() - t) / 1000).toFixed(1) + 's', JSON.stringify(await page.evaluate(() => ({ settled: window.__settled, ...window.__stats })))); void i;
} } finally { await browser.close(); }
