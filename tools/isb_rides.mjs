// Ride whole ways without drawing. --frames or --browser uses real keys in Chromium.
//   node tools/isb_rides.mjs '--rides=way/158493317/300>way/477974095/60' --seed=1
//   BASE=http://127.0.0.1:5261 node tools/isb_rides.mjs --pics=shots/isb --time=night
// Pictures show the same places with fresh traffic. One page jumps to every saved place.
// --row=8 tells each second who stands near the rider, and why, while he stands longer than 8 s, and in the three seconds before each touch.
// Use --frames for measured frame times. Node reports only the ride, not invented frame times.
// A place: murree, or way/<OSM way>/<metres>. A ride that begins where the last one ended goes on from there. Fault: a fall, a stand of 20 s (a row before a crossing may take that long; he never pushes past it, as a player would), a lost way, off the surface.
import { mkdirSync } from 'node:fs';
import { drive, finish, planner, report, pairs } from './isb_rider.mjs';
import { simulate } from './ride_sim.mjs';
const args = Object.fromEntries(process.argv.slice(2).map(a => { const [k,...v] = a.slice(2).split('='); return [k,v.join('=') || '1']; }));
if (!args.browser && !args.frames) {
  const r = await simulate({ ...args, isb:true, isbRide:true, night:args.time === 'night' });
  console.log(r.log.join('\n'));
  console.log(r.seconds.toFixed(1), 'seconds in', r.real.toFixed(2), 's');
  if (r.pictures.length) await pictures(r.pictures);
  if (!r.ok) process.exitCode = 1;
} else {
if (args.pics) throw Error('Use --pics separately from --frames or --browser');
const { base, open } = await import('./browser.mjs');
if (!process.argv.includes('--isb')) process.argv.push('--isb'); const { town: T } = await import('./drawn.mjs'); // the whole map, to find the way. The page itself loads only what is near, as for a player
const { wayOf, place } = planner(T);
const { browser, page, errors } = await open({ w: 1120, h: 630 }); let bad = 0; const say = (ok, t) => { console.log(ok ? '  ok ' : 'FAULT', t); if (!ok) bad++; };
const rides = pairs(args.rides), time = args.time ?? 'golden';

try {
  await page.goto(`${base}/index.html?isb=1&q=${args.q ?? 'medium'}&time=${time}&dir=north&s=${args.s ?? 8560}`); await page.waitForFunction(() => window.__ready || window.__failed, null, { timeout: 200000, polling: 100 }); const f = await page.evaluate(() => window.__failed); if (f) throw Error(f); await page.waitForTimeout(400); await page.click('#ride'); await page.waitForTimeout(500);
  for (const [n, [from, to]] of rides.entries()) {
    const plan = wayOf(from, to); if (!plan) { say(false, `no way from ${from} to ${to}`); continue; }
    await page.evaluate(async o => {
      const G = __game, r = G.ride, T = G.ctx.town.net; if (!o.start) await G.ctx.packs.need({ x: 1889, z: -6954 }); window.__way = { ...o, i: 0 };
      if (!o.start && !(r.frame.street && Math.hypot(r.pos.x - o.q.x, r.pos.z - o.q.z) < 60)) { const S = T.streets[o.a]; await T.need(S.cells); await G.ctx.town.near(o.q); r.streets.put(S, o.s, S.oneway ? -o.q.w / 5 : -o.q.w / 4, 1); r.v = 0; G.rig.sync(true); await G.settle(); G.traffic.locals?.reset(); }
    }, plan.page);
    await page.evaluate(drive);
    for (let t=0; t<plan.len/6+60; t++) {
      await page.waitForTimeout(1000);
      if (errors.length) throw Error(errors[0]);
      const active = await page.evaluate(() => __log.run);
      if (!active) break;
    }
    report(say, time, from, to, plan, await page.evaluate(finish));
  }
  // --bush=way/<OSM>/<metres>: he leaves the ramp to the left, runs into what grows there, and then steers back to the right. How long until he is on the asphalt again?
  for (const at of args.bush?.split(',') ?? []) { const o = place(at), t = await page.evaluate(async ([id, s]) => {
    const G = __game, r = G.ride, T = G.ctx.town.net, S = T.streets[id], key = (k, on) => dispatchEvent(new KeyboardEvent(on ? 'keydown' : 'keyup', { code: k, key: k, bubbles: true })), wait = ms => new Promise(f => setTimeout(f, ms)); await T.need(S.cells); const q = S.path.at(s, {}); await G.ctx.town.near(q); r.streets.put(S, s, -q.w / 4, 1); r.v = 3; G.rig.sync(true); await G.settle(); const e = () => T.near(r.pos.x, r.pos.z).find(q => q.S === S)?.e ?? 9; let most = -9, slow = 0; key('ArrowUp', 1); key('ArrowLeft', 1); await wait(700); key('ArrowLeft', 0);
    for (let i = 0; i < 40; i++) { await wait(100); most = Math.max(most, e()); if (r.v < .4) slow += .1; } key('ArrowRight', 1); let t = 0; while (t < 20 && e() > -.4) { await wait(100); t += .1; } key('ArrowRight', 0); key('ArrowUp', 0); return { t, most, slow };
  }, [o.S.id, o.s]); say(t.t < 6, `off the ramp at ${at}: ${t.most.toFixed(1)} m beside the asphalt, stood ${t.slow.toFixed(1)} s, back on it after ${t.t.toFixed(1)} s of steering`); }
  if (errors.length) say(false, 'page errors ' + [...new Set(errors)].slice(0, 5).join(' | '));
} finally { await browser.close(); } console.log(bad ? 'FAULTS ' + bad : 'no faults'); process.exitCode = bad ? 1 : 0;
}

async function pictures(shots) {
  const { open, visit } = await import('./browser.mjs');
  mkdirSync(args.pics, { recursive:true });
  const { browser, page, errors } = await open({ w:1120, h:630 });
  try {
    await visit(page, `shot=1&clean=1&isb=1&q=${args.q ?? 'medium'}&time=${args.time ?? 'golden'}&dir=north&s=${args.s ?? 8560}`);
    for (const shot of shots) {
      await page.evaluate(async o => {
        const { ride, rig, ctx, traffic, settle, frame } = __game;
        if (o.street != null) {
          await ctx.packs.need({ x:1889, z:-6954 });
          const T = ctx.town.net, S = T.streets[o.street];
          await T.need(S.cells);
          await ctx.town.near(S.path.at(o.at,{}));
          ride.streets.put(S,o.at,o.lat,o.dir);
        } else ride.go(o.s,o.lat);
        ride.heading = o.heading;
        ride.v = 0;
        rig.sync(true);
        if (!await settle()) throw Error('Scenery timeout at '+o.name);
        rig.sync(true);
        ctx.sunRig.force = 2;
        traffic.locals?.reset();
        traffic.warp(9);
        for (let i=0;i<11;i++) frame(.016,false);
        await new Promise(requestAnimationFrame);
      }, shot);
      await page.screenshot({ path:args.pics+'/'+shot.name, type:'jpeg', quality:85 });
      if (errors.length) throw Error(errors[0]);
    }
  } finally { await browser.close(); }
}
