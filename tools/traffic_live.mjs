// The real game with a rider who weaves through the traffic: frame times, draws, falls and pictures.
//   flock /tmp/pindi-gpu.lock node tools/traffic_live.mjs --level=rush [--secs=60] [--speed=20] [--s=3000] [--dir=north] [--night] [--out=shots/traffic]
import { mkdirSync } from 'fs';
import { open, visit, args } from './browser.mjs';
const level = args.level ?? 'normal', secs = +(args.secs ?? 60), out = args.out ?? 'shots/traffic', name = `${out}/${args.name ?? level + (args.night ? '_night' : '') + '_' + (args.dir ?? 'north')}`; mkdirSync(out, { recursive: true });
const { browser, page, errors } = await open({ w: +(args.w ?? 1280), h: +(args.h ?? 720) });
try {
  await page.addInitScript(l => localStorage.setItem('pindi-traffic', l), level); await visit(page, `quality=${args.q ?? 'high'}&s=${args.s ?? 3000}&dir=${args.dir ?? 'north'}${args.night ? '&time=night' : ''}`);
  await page.evaluate(() => new Promise(r => { const m = __game.menu; if (!m?.open) return r(); m.close(r); setTimeout(r, 2500); }));
  await page.evaluate(async ([cruise, clear]) => {
    const G = __game, { ride, rig, traffic: t, ctx } = G, D = t.drivers, log = G.log = { ms: [], calls: 0, tris: 0, passes: 0, view: [], js: 0, eye: 9 }; let last = 0, stop = false; ride.v = 12; const op = t.flow.pass; t.flow.pass = function (...a) { log.passes++; return op.apply(this, a); };
    const rider = new (await import('/src/ride/tester.js')).Tester(ride, D, cruise, { clear }), steer = () => rider.input();
    const tick = now => { if (stop) return; const ms = last ? now - last : 16.7; last = now; const j = performance.now(); rig.step(Math.min(ms, 100) / 1000, steer, d => t.step(d, ride)); log.js = Math.max(log.js, performance.now() - j); log.ms.push(ms); requestAnimationFrame(tick); }; G.end = () => { stop = true; }; requestAnimationFrame(tick);
    setInterval(() => { const s = __stats, q = ctx.camera.position; for (const c of t.cars) if (c.solid && c.d2 < 60) log.eye = Math.min(log.eye, c.solid.at(q.x, q.y, q.z)); log.calls = Math.max(log.calls, s.all); log.tris = Math.max(log.tris, s.triangles); const fx = Math.cos(ride.heading), fz = Math.sin(ride.heading); log.view.push(t.cars.filter(c => c.d2 < 25600 && (c.x - ride.pos.x) * fx + (c.z - ride.pos.z) * fz > 0).length); }, 60);
  }, [+(args.speed ?? 20), !!args.clear]);
  const shots = Math.min(4, Math.max(1, Math.floor(secs / 12))); for (let i = 0; i < shots; i++) { await page.waitForTimeout(secs * 1000 / shots - 300); await page.screenshot({ path: `${name}_${i}.jpg`, type: 'jpeg', quality: 86 }); }
  console.log(level, args.dir ?? 'north', JSON.stringify(await page.evaluate(() => {
    const G = __game, { ctx, traffic: t, rig } = G, l = G.log, m = l.ms.slice(60).sort((a, b) => a - b), at = f => +m[Math.floor((m.length - 1) * f)].toFixed(1), v = l.view.sort((a, b) => a - b); G.end();
    const take = () => { let a = 0, b = 0; for (let i = 0; i < 8; i++) { G.frame(0.001, true); a = Math.max(a, ctx.renderer.info.render.calls); b = Math.max(b, ctx.renderer.info.render.triangles); } return [a, b]; }, on = take(), g = ctx.scene.getObjectByName('traffic'); g.visible = false; const off = take(); g.visible = true; void rig;
    return { frames: m.length, median: at(0.5), p99: at(0.99), worst: at(1), over25: m.filter(x => x > 25).length, worstStep: +l.js.toFixed(1), frameDraws: l.calls, frameTriangles: l.tris, trafficDraws: on[0] - off[0], trafficTriangles: on[1] - off[1], inView: [0.1, 0.5, 0.9].map(f => v[Math.floor((v.length - 1) * f)]), passes: l.passes, eyeToCar: +l.eye.toFixed(2), ...t.crash.count, kmh: Math.round(G.ride.v * 3.6) };
  })));
} finally { await browser.close(); } if (errors.length) { console.log('errors', errors.slice(0, 4)); process.exitCode = 1; }
