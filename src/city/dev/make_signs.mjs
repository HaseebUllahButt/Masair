// Saves the sign sheets: pq cpu node src/city/dev/make_signs.mjs [--draft=1]
// Run it again when shops.json, sign-names.js or the signs of a landmark change. Needs the dev server on 5200.
import { writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { open } from '../../../tools/browser.mjs';
import { LETTERS } from '../sheet-size.js';
const { browser, page, errors } = await open({ width: 800, height: 600 });
try {
  await page.goto((process.env.BASE ?? 'http://127.0.0.1:5200') + '/src/city/dev/signs.html'); await page.waitForFunction(() => window.__ready || window.__wrong, null, { timeout: 180000 }); const wrong = await page.evaluate(() => window.__wrong); if (wrong) throw new Error(wrong);
  const o = await page.evaluate(() => ({ o: window.__out, p: Object.fromEntries(Object.entries(window.__png()).map(([k, c]) => [k, c.toDataURL('image/webp', /boards/.test(k) ? .86 : .9)])) }));
  let bytes = 0; for (const [k, v] of Object.entries(o.p)) { const b = Buffer.from(v.split(',')[1], 'base64'); bytes += b.length; writeFileSync(`public/tex/${k}.webp`, b); } writeFileSync('public/tex/city/sheet.json', JSON.stringify(o.o));
  // the smaller copies that the browser takes first: without this step a build falls back to the WebP files
  execFileSync('python3', ['-I', 'tools/core/avif.py', '-', 'public/tex', '/tmp/pindi-signs-avif.txt', ...['city', 'low'].flatMap(d => ['letters', 'marks', 'boards'].map(n => d + '/' + n))]);
  // and the small sheets with the signs near the first start
  console.log(String(execFileSync('node', ['tools/core/first_signs.mjs'])).split('\n')[0]);
  console.log(o.o.count, 'signs,', Object.keys(o.o.shops).length, 'real shops,', Object.keys(o.o.places).length, 'on landmarks, rows used', o.o.used, 'of', LETTERS.h, 'KB', bytes >> 10);
} catch (e) { console.log('FAILED', String(e).slice(0, 300), errors.slice(0, 3)); process.exitCode = 1; } finally { await browser.close(); }
