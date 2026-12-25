// The stop at Bank Road: rides in for real, rests, rides on, and takes pictures. Run it through the queue:
// Two short parts: --part=in rolls in for real, --part=rest stands there at once and rides on with a key.
//   pq pic node src/landmarks/saddar/dev/visit.mjs --part=in|rest [--time=night] [--draft=landmarks/saddar,city] [--out=shots/lead/r4/saddar]
import { open, visit, args } from '../../../../tools/browser.mjs';
import { mkdirSync } from 'node:fs';
const out = args.out ?? 'shots/lead/r4/saddar', night = args.time === 'night', name = night ? 'night' : 'day', { browser, page, errors } = await open({ w: +(args.w ?? 1280), h: +(args.h ?? 720) }); mkdirSync(out, { recursive: true });
let bad = 0; const say = (ok, text) => { console.log(ok ? 'ok  ' : 'BAD ', text); if (!ok) bad++; };
try {
  await visit(page, `shot=1&clean=1&q=${args.q ?? 'medium'}&dir=north&s=300&time=${name === 'night' ? 'night' : 'golden'}`);
  await page.waitForFunction(() => window.__game.ctx.bankStop, null, { timeout: 15000 });
  await page.evaluate(() => { window.__go = async (n, dt, play) => { const G = window.__game; for (let i = 0; i < n; i++) { for (let k = 0; k < 2; k++) G.rig.step(dt / 2, { steer: 0, throttle: 0, brake: 0 }, () => {}); G.frame(dt, play); G.ctx.hud.update(dt, play); if (i % 10 === 9) await new Promise(requestAnimationFrame); } }; });
  const S = () => page.evaluate(() => { const G = window.__game, B = G.ctx.bankStop, p = G.ride.pos; return { rest: B.resting, at: !!B.at, x: +p.x.toFixed(1), y: +p.y.toFixed(2), z: +p.z.toFixed(1), v: +G.ride.v.toFixed(2), s: +G.route.side(G.ride.s).s.toFixed(0), dir: G.route.side(G.ride.s).dir, calls: window.__stats.calls, triangles: window.__stats.triangles, floor: +G.ctx.terrain.height(p.x, p.z).toFixed(2) }; });
  const roll = args.part !== 'rest'; if (roll) {
    await page.evaluate(() => { const G = window.__game; G.ride.go(G.route.toLoop('north', 302), -G.route.north.at(302, {}).w / 2 + 1.7); G.ride.v = 4; G.rig.sync(true); });
    let t = 0, last = null, top = 0; const log = []; for (; t < 26; t++) { await page.evaluate(() => window.__go(30, 1 / 30, true)); const s = await S(); if (last) { const m = Math.hypot(s.x - last.x, s.z - last.z); log.push(`${m.toFixed(1)}/${s.v}${s.at ? '*' : ''}`); } if (s.at) top = Math.max(top, s.v); last = s; if (t === 2) await page.screenshot({ path: `${out}/visit_${name}_in.png` }); if (s.rest) break; }
    say(last.rest, `rests after ${t + 1} s at x ${last.x}, z ${last.z}, height over the land ${(last.y - last.floor).toFixed(2)}`); say(top <= 5, `top speed ${top} m/s. Metres and speed in each second: ${log.join(' ')}`);
  } else await page.evaluate(async () => { window.__game.ctx.bankStop.go(true); await window.__game.settle(); await window.__go(30, 1 / 30, true); });
  const r = await S(); console.log(JSON.stringify(r)); say(r.calls <= 300 && r.triangles <= 1.15e6, `${r.calls} draws, ${(r.triangles / 1e6).toFixed(2)} M triangles`); if (!roll) await page.screenshot({ path: `${out}/visit_${name}_rest.png` });
  if (!roll) { await page.keyboard.press('KeyW'); await page.waitForTimeout(1600); await page.evaluate(() => window.__go(30, 1 / 30, true)); const e = await S(); say(!e.at && e.dir === 'north' && Math.abs(e.s - 316) < 40, `rides on at ${e.dir} ${e.s}, at the stop: ${e.at}`); }
  say(!errors.length, `${errors.length} errors on the page`);
} finally { await browser.close(); }
process.exit(bad ? 1 : 0);
