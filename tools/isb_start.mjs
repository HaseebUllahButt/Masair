// Rides that begin beside or inside Islamabad: the city leaves out the false houses from its first plan on, and a player who left the game there comes back there.
//   BASE=http://127.0.0.1:5261 pq pic node tools/isb_start.mjs [--pics=folder]
import { mkdirSync } from 'node:fs';
import { args, base, open } from './browser.mjs';
if (!process.argv.includes('--isb')) process.argv.push('--isb'); const { town: T } = await import('./drawn.mjs');
const { browser, page, errors } = await open({ w: 1120, h: 630 }); let bad = 0; const say = (ok, t) => { console.log(ok ? '  ok ' : 'FAULT', t); if (!ok) bad++; }; if (args.pics) mkdirSync(args.pics, { recursive: true });
const load = async q => { await page.goto(`${base}/index.html?isb=1&q=medium&time=golden${q}`); await page.waitForFunction(() => window.__ready || window.__failed, null, { timeout: 200000, polling: 100 }); const f = await page.evaluate(() => window.__failed); if (f) throw Error(f); await page.waitForTimeout(500); }, shot = async n => { if (args.pics) await page.screenshot({ path: `${args.pics}/${n}.jpg`, type: 'jpeg', quality: 85 }); };
const at = () => page.evaluate(() => { const r = __game.ride, S = r.frame.street; return { x: r.pos.x, y: r.pos.y, z: r.pos.z, h: r.heading, isb: !!S?.pack, name: S ? S.name || S.cls : 'Murree Road', level: S?.level ?? 0 }; });
try {
  for (const n of [1, 2]) { await load('&dir=north&s=8560'); // twice: the second start takes the kept houses out of the browser
    const o = await page.evaluate(async () => { const G = __game, T = G.ctx.town.net, S = T.streets.find(S => S.pack && S.edges[0][15] === 23012258); await T.need(S.cells); const q = S.path.at(200, {}); await G.ctx.town.near(q); G.ride.streets.put(S, 200, -.5, 1); G.ride.v = 0; G.rig.sync(true); await G.settle(); for (let i = 0; i < 8; i++) G.frame(.016, false); return { draws: window.__stats?.calls }; }); await shot(`ramp_${n}`); console.log(`     start ${n} at Faizabad, on the ramp: ${o.draws} draws`); }
  for (const [n, w, s] of [['expressway', 8891351, 1500], ['bridge', 432454513, 25], ['garden', 432454517, 60]]) { const q = T.streets.find(S => S.pack && S.edges[0][15] === w).path.at(s, {}), p = [q.x, q.z, q.a];
    await load(`&street=${p.map(v => v.toFixed(2))}`); const o = await at(); await shot('back_' + n); say(o.isb && Math.hypot(o.x - p[0], o.z - p[1]) < 4, `back in the game at ${n}: ${o.name}, ${Math.hypot(o.x - p[0], o.z - p[1]).toFixed(1)} m from the place, height ${o.y.toFixed(1)}, level ${o.level}`); }
  if (errors.length) say(false, 'page errors ' + [...new Set(errors)].slice(0, 5).join(' | '));
} finally { await browser.close(); } console.log(bad ? 'FAULTS ' + bad : 'no faults'); process.exitCode = bad ? 1 : 0;
