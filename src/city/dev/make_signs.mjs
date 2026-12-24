// Saves the sign sheet: flock /tmp/pindi-gpu.lock node src/city/dev/make_signs.mjs   (dev server must run on 5200)
import { chromium } from 'playwright'; import { writeFileSync } from 'node:fs';
const b = await chromium.launch({ headless: true, executablePath: '/usr/bin/chromium' }), p = await b.newPage();
p.on('pageerror', e => console.error(e.message));
await p.goto((process.env.BASE ?? 'http://127.0.0.1:5200') + '/src/city/dev/signs.html'); await p.waitForFunction(() => window.__ready, null, { timeout: 40000 });
const o = await p.evaluate(() => ({ o: window.__out, p: window.__png() }));
writeFileSync('public/tex/city/signs.webp', Buffer.from(o.p.split(',')[1], 'base64')); writeFileSync('public/tex/city/signs.json', JSON.stringify(o.o));
console.log(o.o.count, 'signs, rows used', o.o.used, 'of 4096, bytes', o.p.length * .75 | 0); await b.close();
