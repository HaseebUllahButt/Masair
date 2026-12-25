// node src/models/dev/bike.mjs --views=right,left,saddle[:black][:bare] --out=shots/lead/r4/bike --size=1200x800
import { mkdirSync } from 'node:fs';
import { open, args, base } from '../../../tools/browser.mjs';
const [w, h] = (args.size ?? '1200x800').split('x').map(Number), out = args.out ?? 'shots/lead/r4/bike', { browser, page } = await open({ w, h }); mkdirSync(out, { recursive: true });
try { await page.goto(base + '/src/models/dev/bike.html'); await page.waitForFunction(() => window.__ready, null, { timeout: 40000 }); for (const v of (args.views ?? 'right,left,behind,front,cockpit,saddle').split(',')) { const [n, c0, bare] = v.split(':'), c = c0 || 'red'; console.log(n, JSON.stringify(await page.evaluate(([a, b, d]) => window.shoot(a, b, !d), [n, c, bare]))); await page.screenshot({ path: `${out}/${args.prefix ?? 'studio_'}${n}${c === 'red' ? '' : '_' + c}${bare ? '_bare' : ''}.png` }); } } finally { await browser.close(); }
