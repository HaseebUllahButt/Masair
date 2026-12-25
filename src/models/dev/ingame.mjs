// The CD 70 in the real game, before it goes live: only this browser sees it.
//   node src/models/dev/ingame.mjs --at=north:900,north:900:side,north:900:chase --out=shots/lead/r4/bike --prefix=game_ [--night] [--bare] [--size=1600x900] [--live]
import { mkdirSync } from 'node:fs';
import { open, visit, args } from '../../../tools/browser.mjs';
const [w, h] = (args.size ?? '1600x900').split('x').map(Number), out = args.out ?? 'shots/lead/r4/bike', { browser, page } = await open({ w, h, mobile: !!args.mobile }); mkdirSync(out, { recursive: true });
if (!args.live) {
  await page.route(/\/src\/models\/hero\.js(\?|$)/, (r) => r.fulfill({ status: 200, contentType: 'text/javascript', body: "export * from '/src/models/cd70hero.js';" }));
  await page.route(/\/src\/ride\/bike\.js(\?|$)/, async (r) => { const a = await r.fetch(); let t = await a.text(); if (!t.includes('DIAL_ANGLE')) t = t.replace(/RAKE = 0\.44/, 'RAKE = 0.394').replace('new THREE.Vector3(0, 0.985, -0.40)', 'new THREE.Vector3(0, 0.87, -0.305)').replace('low.x *= 0.9;', 'low.x *= 1.22;').replace('DIAL(Math.min(1, s.v * 3.6 / 140))', '(Math.PI / 2 - Math.min(1, s.v * 3.6 / 120) * Math.PI)'); await r.fulfill({ response: a, body: t }); });
}
const eye = args.eye ?? 'up=1.42&back=0.5&pitch=-12&fov=64';
try { for (const p of (args.at ?? 'north:900').split(',')) { const [d, s, cam = 'fp'] = p.split(':'); await visit(page, `shot=1&q=${args.q ?? 'high'}&dir=${d}&s=${s}&cam=${cam}&${args.live ? '' : eye}${args.night ? '&time=night' : ''}${args.bare ? '&bare&front=none@9' : ''}${args.query ? '&' + args.query : ''}`); const f = `${out}/${args.prefix ?? 'game_'}${d}_${s}_${cam}${args.night ? '_night' : ''}.png`; await page.screenshot({ path: f }); console.log(f, JSON.stringify(await page.evaluate(() => window.__stats))); } } finally { await browser.close(); }
