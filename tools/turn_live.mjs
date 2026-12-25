// Turning by hand in the real game with real keys, seen from the saddle and from behind.
//   flock /tmp/pindi-gpu.lock node tools/turn_live.mjs [--out=shots/ride/turn] [--q=high] [--s=6400] [--dir=north] [--open=waris: ride through this opening] [--time=night]
import { open, visit, args } from './browser.mjs';
import { mkdirSync } from 'node:fs';
const { browser, page, errors } = await open({ w: 960, h: 540 }), out = args.out ?? 'shots/ride/turn'; mkdirSync(out, { recursive: true });
const look = () => page.evaluate(() => { const r = __game.ride; return { t: +performance.now().toFixed(0), v: +(r.v * 3.6).toFixed(0), loose: r.loose, dir: r.dir, side: r.frame.side ? 'south' : 'north', lat: +r.lat.toFixed(1), off: +((r.heading - r.road.a) * 57.3).toFixed(0), lean: +(r.leanTotal * 57.3).toFixed(0), foot: +r.foot.toFixed(1), touch: __game.traffic.crash.count.touch, fall: __game.traffic.crash.count.fall }; });
const wait = ms => page.waitForTimeout(ms), shot = async n => { await page.screenshot({ path: `${out}/${args.prefix ?? ''}${n}.jpg`, quality: 88, type: 'jpeg' }); console.log(n, JSON.stringify(await look())); }, K = page.keyboard;
try {
  await visit(page, `x=1&q=${args.q ?? 'medium'}&dir=${args.dir ?? 'north'}&s=${args.s ?? 6400}&lat=-2.5${args.time ? '&time=' + args.time : ''}`);
  await page.evaluate(() => { const g = __game; g.frames = []; let l = performance.now(); const f = n => { g.frames.push(n - l); l = n; requestAnimationFrame(f); }; requestAnimationFrame(f); }); await wait(300);
  if (args.open) await page.evaluate(async ([id]) => { const { turns } = await import('/src/core/ground/turns.js'), { Hand, through } = await import('/src/ride/tester.js'), g = __game, T = turns.find(t => t.id === id), from = T.allowed[0], line = through(g.route, T, from); g.ride.go(g.route.toLoop(from, T[from].s - 24), 0); const p = g.ride.road; g.ride.lat = (line[0][0] - p.x) * p.rx + (line[0][1] - p.z) * p.rz; g.ride.v = 5; g.ride.place(); g.rig.sync(true); await g.settle(20000); g.traffic.reset(); g.traffic.warp(5); g.hand = new Hand(g.ride, line); const u = g.ride.update.bind(g.ride); g.ride.update = (dt, i) => u(dt, g.hand && !g.hand.done ? g.hand.input() : { steer: 0, throttle: 0.4, brake: 0 }); }, [args.open]);
  await page.click("#ride"); await wait(700);
  if (args.open) { for (let i = 0; i < 10; i++) { await wait(1000); if (i === 5) await K.press('KeyC'); await shot('open_' + args.open + '_' + i); } }
  else {
    await K.down('ArrowUp'); await wait(900); await K.up('ArrowUp'); await shot('0_along'); await K.down('ArrowRight'); await K.down('ArrowUp'); for (let i = 1; i < 7; i++) { await wait(420); await shot(i + '_round'); } await K.up('ArrowRight'); await wait(1500); await shot('7_against'); await wait(1800); await shot('8_against'); await K.up('ArrowUp');
    await K.press('KeyC'); await K.down('ArrowDown'); await wait(1600); await K.up('ArrowDown'); await wait(500); await shot('9_stand'); await K.down('ArrowLeft'); await K.down('ArrowUp'); for (let i = 0; i < 4; i++) { await wait(480); await shot(`a${i}_behind`); } await K.up('ArrowLeft'); await wait(900); await K.up('ArrowUp'); await shot('b_away');
  }
  const f = await page.evaluate(() => __game.frames.slice(30).sort((a, b) => a - b)); console.log('frames', f.length, 'median', f[f.length >> 1].toFixed(1), 'worst', f.at(-1).toFixed(1), 'late', f.filter(x => x > 25).length, 'page errors', errors.length);
} finally { await browser.close(); }
