// Rides into a lay-by and lets the game do the rest: flock /tmp/pindi-gpu.lock node tools/lakevisit.mjs --stop=west --out=/tmp/x --time=golden --every=1.2 --secs=22
import { open, visit, args } from './browser.mjs';
import { mkdirSync } from 'node:fs';
const { browser, page, errors } = await open({ w: 960, h: 540 }), out = args.out ?? '/tmp/visit', id = args.stop ?? 'west'; mkdirSync(out, { recursive: true });
try {
  await visit(page, `shot=1&clean=1&dir=south&s=${id === 'west' ? 7990 : 4470}&lat=-5.8&v=8&q=${args.q ?? 'medium'}&time=${args.time ?? 'golden'}`); const every = +(args.every ?? 1.2), secs = +(args.secs ?? 22);
  await page.evaluate(() => { const g = window.__game; g.input = { steer: 0, throttle: 0, brake: .35 }; g.traffic.reset(); });
  for (let t = 0, i = 0; t < secs; t += every, i++) {
    const r = await page.evaluate(async ([every, leave, id]) => { const g = window.__game, L = g.ctx.lake; if (leave) L.visit.onward(); for (let k = 0; k < every * 60; k++) { const lat = -5.4, s = Math.max(-1, Math.min(1, (lat - g.ride.lat) * .5 - g.ride.st.latVel * .6)); g.rig.now = null; g.rig.step(1 / 60, L.visit.at ? { steer: 0, throttle: 0, brake: 0 } : { steer: s, throttle: g.ride.v < 7 && g.route.side(g.ride.s).s < L.stops.find(o => o.id === id).bay - 26 ? .5 : 0, brake: g.ride.v > 7 ? .3 : 0 }, d => g.traffic?.step?.(d, g.ride)); g.ctx.hud?.update(1 / 60, true); g.frame(1 / 60, true); if (k % 6 === 0) await new Promise(requestAnimationFrame); }
      return { v: +g.ride.v.toFixed(1), at: L.visit.at?.id ?? null, mix: +L.visit.mix.toFixed(2), x: +g.ride.pos.x.toFixed(1), y: +g.ride.pos.y.toFixed(2), z: +g.ride.pos.z.toFixed(1), lat: +g.ride.lat.toFixed(1), calls: window.__stats.calls, tri: window.__stats.triangles }; }, [every, args.leave && t < +args.leave + every && t >= +args.leave, id]);
    await page.screenshot({ path: `${out}/${String(i).padStart(2, '0')}.jpg`, quality: 80, type: 'jpeg' }); console.log(i, t.toFixed(1), JSON.stringify(r)); }
  if (errors.length) process.exitCode = 1;
} finally { await browser.close(); }
