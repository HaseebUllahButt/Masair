// The real game with the keys of a player on a whole tour: from Murree Road through town streets and back. He keeps left, brakes for bends
// and behind vehicles. Counts late pictures, touches, falls and stops.
//   pq pic node tools/tour.mjs --tour=sixth|circular|saidpur|saidpurback|market|loop|asghar|asgharback [--q=high] [--night] [--level=normal] [--kmh=40] [--pics=folder --every=10] [--strict] [--rough: he does not brake for vehicles and falls often] [--laps=99 --max=190: a short piece again and again]     true frame times: with wq
//   --tour can also be a list of legs: road or street id, from-to in metres, for example "sixth-n:20-330,7:3-812"
import { mkdirSync } from 'fs';
import { open, args } from './browser.mjs';
import { TOURS } from './tours.mjs';
import { clock, quick } from './fastclock.mjs'; // --fast [--seed=7]: the ride of ten minutes in about one, without pictures and frame times
import { prepareTour, startTour, result, describe } from './tour_rider.mjs';
const base = process.env.BASE ?? 'http://127.0.0.1:5200', [w, h] = (args.size ?? '1280x720').split('x').map(Number), { browser, page, errors } = await open({ w, h }), legs = (TOURS[args.tour] ?? args.tour ?? TOURS.sixth).split(/[ ,]/).map(l => { const [id, r] = l.split(':'), [a, b] = r.split('-').map(Number); return [/^\d+$/.test(id) ? +id : id, a, b]; }); let bad = 0; const say = (ok, t) => { console.log(ok ? '  ok ' : 'FAULT', t); if (!ok) bad++; };
if (args.pics) mkdirSync(args.pics, { recursive: true });
try {
  // The game gets the animation callback before the driver. Read its counters
  // at the start of each frame, so a pause reports the work BEFORE the gap.
  await page.addInitScript(() => {
    let last = 0, heap = 0, programs = 0, geo = 0, tex = 0, street = 0;
    // If these timers ran between draws, the page could still process
    // events while it waited for the browser to request another picture.
    let pulses = 0;
    setInterval(() => { pulses++; }, 10);
    requestAnimationFrame(function measure(now) {
      const begin = performance.now();
      requestAnimationFrame(measure);
      const L = window.__tour, G = window.__game;
      if (!L?.cost || !L.run) return;
      const info = G.ctx.renderer.info, mem = info.memory, used = performance.memory?.usedJSHeapSize ?? 0;
      const ms = now - last;
      if (last && ms > 25) {
        const did = [...L.cost].filter(e => e[1] > 1).sort((a,b) => b[1]-a[1]).map(([n,v]) => n + ' ' + v.toFixed(1));
        for (const [name,d] of [['programs',info.programs.length-programs],['textures',mem.textures-tex],['geometry',mem.geometries-geo],['street version',G.ctx.town.net.version-street],['heap MB',Math.round((used-heap)/1e6)]])
          if (d) did.push(name + ' ' + (d>0?'+':'') + d);
        // The browser timestamps a frame before it runs the callbacks.
        // Use the actual callback times for the work and the gap.
        if (L.end >= L.begin) did.push('game ' + (L.end-L.begin).toFixed(1), 'until next callback ' + (begin-L.end).toFixed(1), 'timers ' + pulses);
        if (L.photo || L.photoEnd >= last) did.push('screenshot');
        L.did = did.join(', ');
      }
      L.begin = begin; pulses = 0;
      last = now; heap = used; programs = info.programs.length; geo = mem.geometries; tex = mem.textures; street = G.ctx.town.net.version;
      L.cost.clear();
    });
  });
  if (args.fast) await clock(page, { seed: args.seed === undefined ? undefined : +args.seed });
  await page.goto(`${base}/index.html?q=${args.q ?? 'high'}&time=${args.night ? 'night' : 'golden'}&traffic=${args.level ?? 'normal'}`); await page.waitForFunction(() => window.__ready || window.__failed, null, { timeout: 200000, polling: 100 }); const f = await page.evaluate(() => window.__failed); if (f) throw Error(f); await page.waitForTimeout(400); await page.click('#ride'); await page.waitForFunction(() => __game.ui.playing, null, { timeout: 30000 });
  const total = await page.evaluate(prepareTour, { legs, level: args.level }); console.log(`  ${total.n} points, starts ${total.at} m beside the line`); await page.waitForTimeout(2500);
  await page.evaluate(startTour, { vmax: +(args.kmh ?? 40) / 3.6, rough: !!args.rough }); if (+args.laps > 1) await page.evaluate(n => { __tour.laps = n; }, +args.laps);
  if (args.trace) await page.evaluate(() => { const L = __tour, r = __game.ride, t0 = performance.now(); let k = 0; L.trace = []; const f = t => { if (t - t0 > k * 1000) { k++; L.trace.push([k, Math.round(r.v * 3.6), Math.round((L.want ?? 0) * 3.6), +(r.throttle ?? 0).toFixed(1), L.i, L.ms.length]); } requestAnimationFrame(f); }; requestAnimationFrame(f); });
  let k = 0, told = null; if (args.fast) {
    let cdp = null; if (args.profile) { cdp = await page.context().newCDPSession(page); await cdp.send('Profiler.enable'); await cdp.send('Profiler.setSamplingInterval', { interval: 500 }); await cdp.send('Profiler.start'); }
    await quick(page); let next = 60, o = {}; const t0 = Date.now(); do { await page.waitForTimeout(200); o = await page.evaluate(() => ({ run: __tour.run, t: (__clock.v - __clock.t0) / 1000, i: __tour.i, held: Math.round(__tour.held ?? 0), why: __tour.stops.length && __tour.stops.length + ' ' + __tour.stops.at(-1) + ' ' + __tour.why })); if (o.why && o.why !== told) console.log(`  ${o.t.toFixed(0)} s: STANDS ${told = o.why}`); if (o.t > next) { console.log(`  ${o.t.toFixed(0)} s: point ${o.i}, behind vehicles ${o.held} s`); next += 60; } } while (o.run && o.t < +(args.max ?? 420));
    if (cdp) { // --profile: where the time of a fast ride goes
      const { profile: p } = await cdp.send('Profiler.stop'), at = new Map(p.nodes.map(n => [n.id, n])), self = new Map(), all = new Map(), up = new Map(); for (const n of p.nodes) for (const c of n.children ?? []) up.set(c, n.id);
      const name = n => `${n.callFrame.functionName || '?'} ${n.callFrame.url.split('/').pop()}:${n.callFrame.lineNumber + 1}:${n.callFrame.columnNumber}`; p.samples.forEach((id, i) => { const d = p.timeDeltas[i] / 1000; let seen = new Set(), n = at.get(id); self.set(name(n), (self.get(name(n)) ?? 0) + d); for (let k = id; k !== undefined; k = up.get(k)) { const m = name(at.get(k)); if (!seen.has(m)) { seen.add(m); all.set(m, (all.get(m) ?? 0) + d); } } });
      for (const [t, m] of [['self', self], ['with all below', all]]) { console.log('  ' + t); for (const [k, v] of [...m].sort((a, b) => b[1] - a[1]).slice(0, 32)) console.log(`   ${v.toFixed(0)} ms ${k}`); }
    }
    const c = await page.evaluate(() => { const c = { v: __clock.v - __clock.t0, waited: __clock.waited }; __clock.stop(); return c; }), real = (Date.now() - t0) / 1000; console.log(`  fast clock: ${(c.v / 1000).toFixed(0)} s of riding in ${real.toFixed(0)} s, ${(c.v / 1000 / real).toFixed(1)} times real time, ${(c.waited / 1000).toFixed(0)} s of it waiting for the map`);
  } else for (let t = 0; t < +(args.max ?? 420); t++) { await page.waitForTimeout(1000); const o = await page.evaluate(() => [__tour.run, __tour.i, Math.round(__game.ride.v * 3.6), Math.round(__tour.held ?? 0), Math.round(__tour.bent ?? 0), __tour.ms.length]); if (t % 30 === 29) console.log(`  ${t + 1} s: point ${o[1]}, ${o[2]} km/h, behind vehicles ${o[3]} s, bends ${o[4]} s, ${o[5]} pictures`); if (!o[0]) break; { const s = await page.evaluate(() => __tour.stops.length + ' ' + __tour.stops.at(-1) + ' ' + __tour.why); if (s !== told) { told = s; if (s[0] !== '0') console.log(`  ${t + 1} s: STANDS`, s); } } if (args.pics && t % +(args.every ?? 10) === 4) { await page.evaluate(() => { __tour.photo = true; }); await page.screenshot({ path: `${args.pics}/${args.night ? 'night' : 'day'}_${String(++k).padStart(2, '0')}.jpg`, type: 'jpeg', quality: 86 }); await page.evaluate(() => { __tour.photo = false; __tour.photoEnd = performance.now(); }); } }
  const o = await page.evaluate(result);
  say(o.done && !o.fell.length && !o.stops.length, describe(o, args));
  if (args.trace) console.log('  trace', JSON.stringify(await page.evaluate(() => __tour.trace)));
  if (o.why) console.log('  he stands:', o.why);
  for (const l of o.hits) console.log('  touch:', l);
  { const odd = await page.evaluate(() => __tour.odd ?? []); say(!odd.length, odd.length ? `a number is not a number:\n    ${odd.join('\n    ')}` : 'every vehicle has true numbers'); }
  const later = o.late.filter(l => l[4] > 10);
  console.log('  after 10 s: worst recorded above 25 ms', later.reduce((n,l) => Math.max(n,l[0]),0), 'over 50 ms', later.filter(l => l[0] > 50).length);
  console.log(`  frames ${o.frames}: median ${o.median}, 99 percent ${o.p99}, worst ${o.worst} ms, over 25 ms ${o.late.length}, over 50 ms ${o.over50}`); for (const l of o.late.filter(l => l[0] > 40).sort((a,b) => b[0]-a[0]).slice(0, 30)) console.log(`  ${l[0]} ms at ${l[4]} s, leg ${l[1]}, place ${l[2]}: [${l[3]}]`); if (args.strict) say(!o.over50, 'no picture over 50 ms');
} finally { await browser.close(); }
if (errors.length) { console.log('page errors', [...new Set(errors)].slice(0, 5)); bad++; } console.log(bad ? `FAULTS ${bad}` : 'no faults'); process.exitCode = bad ? 1 : 0;
