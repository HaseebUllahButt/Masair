// Pictures at the lake: flock /tmp/pindi-gpu.lock node tools/lakeshot.mjs --at=west,park,south:7700 --time=golden,night --out=/tmp/x
// west and park = the view from each stop; dir:metres = from the bike; x:z:height:az:pitch:free = from anywhere.
import { open, visit, args } from './browser.mjs';
import { mkdirSync } from 'node:fs';
const [w, h] = (args.size ?? '1280x720').split('x').map(Number), { browser, page, errors } = await open({ w, h }), out = args.out ?? 'shots/lake/try'; mkdirSync(out, { recursive: true });
try {
  const times = (args.time ?? 'golden').split(','); await visit(page, `shot=1&clean=1&dir=south&s=7900&lat=-3.4&q=${args.q ?? 'high'}&time=${times[0]}${args.query ? '&' + args.query : ''}`);
  for (const time of times) for (const a of (args.at ?? 'west,park').split(',')) {
    const t0 = Date.now(), r = await page.evaluate(async ([a, time]) => { const g = window.__game, L = g.ctx.lake, p = a.split(':'); g.ctx.time.set(time, true); while (!g.ctx.sky.prepare(time)) await new Promise(ok => setTimeout(ok, 20)); let free = null;
      L.visit?.stop(); if (p.length === 2) { g.ride.go(g.route.toLoop(p[0], +p[1]), -3.4); } else if (p.length > 4) { const n = g.route.south.nearest(+p[0], +p[1]); g.ride.go(g.route.toLoop('south', n.s), -3.4); free = p.map(Number); } else L.visit.go(a, true);
      g.rig.sync(true); g.traffic?.warp?.(2); await g.settle(9000); if (free) { const [x, z, y, az, pt] = free, old = g.rig.render.bind(g.rig); g.rig.__old ??= old; g.rig.render = () => { const s = g.rig.__old(); g.ctx.camera.position.set(x, y, z); g.ctx.camera.rotation.set(pt * Math.PI / 180, -az * Math.PI / 180, 0, 'YXZ'); g.ctx.camera.updateMatrixWorld(); return s; }; } else if (g.rig.__old) g.rig.render = g.rig.__old;
      g.ctx.sunRig.force = 3; for (let i = 0; i < 14; i++) { g.frame(i < 8 ? .4 : .016, false); await new Promise(requestAnimationFrame); } return { ...window.__stats, s: Math.round(g.ride.s) }; }, [a, time]);
    const f = `${out}/${a.replaceAll(':', '_')}_${time}.png`; await page.screenshot({ path: f }); console.log(f, Date.now() - t0 + 'ms', JSON.stringify(r)); }
  if (errors.length) process.exitCode = 1;
} finally { await browser.close(); }
