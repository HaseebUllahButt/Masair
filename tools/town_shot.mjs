// Pictures from the saddle on the town streets. One start for all places.
//   pq pic node tools/town_shot.mjs [--out=shots/lead/town] [--time=golden,night] [--at=in,60,280,banni,back]
// A place: in (Murree Road before the turn), a number (metres on Circular Road, "b" behind it: looking back to Murree Road),
// or x:z:degrees anywhere.
import { mkdirSync } from 'node:fs';
import { args, open, visit } from './browser.mjs';
const out = args.out ?? 'shots/lead/town', list = (args.at ?? 'in,mouth,60,280,500,banni,280b').split(','), times = (args.time ?? 'golden').split(','); mkdirSync(out, { recursive: true });
const { browser, page, errors } = await open({ w: 1120, h: 630 });
try {
  await visit(page, `shot=1&clean=1&q=${args.q ?? 'high'}&time=${times[0]}&dir=north&s=3340${args.query ? '&' + args.query : ''}`);
  for (const time of times) for (const at of list) {
    const info = await page.evaluate(async ([time, at]) => {
      const G = window.__game, { ride, rig, ctx, route } = G, T = ctx.town.net, wait = f => new Promise(f), C = T.by[0];
      if (ctx.time.id !== time) { const end = performance.now() + 60000; while (!ctx.sky.prepare(time, 6)) { if (performance.now() > end) throw Error('no sky'); await wait(requestAnimationFrame); } ctx.time.set(time, true); }
      const k = /^(\d+)\/(\d+)(b?)$/.exec(at), m = /^(\d+)(b?)$/.exec(at), L = () => C.path.length;
      if (k) { const S = T.streets[+k[1]], d = k[3] ? -1 : 1; await ctx.town.near({ x: S.a.x, z: S.a.z }); await ctx.town.near({ x: S.b.x, z: S.b.z }); const q = S.path.at(+k[2]); await ctx.town.near(q); ride.streets.put(S, +k[2], S.oneway ? -q.w / 5 : -d * q.w / 4, d); } else if (at === 'in') ride.go(route.toLoop('north', 3362), -1.6); else if (at === 'mouth') { ride.go(route.toLoop('north', 3379), -2.4); } else {
        const n = at === 'banni' ? T.nodes[16] : m ? null : { x: +at.split(':')[0], z: +at.split(':')[1] }; await ctx.town.near(n ?? { x: -100, z: -2200 }); if (m) { const s = +m[1], d = m[2] ? -1 : 1; ride.streets.put(C, s, -d * C.path.at(s).w / 4, d); } else if (at === 'banni') ride.streets.put(C, L() - 20, -1.8, 1); else if (!ride.streets.putAt(n.x, n.z, +at.split(':')[2] * Math.PI / 180)) throw Error('no street at ' + at); }
      ride.v = 0; if (at === 'mouth') { ride.st.heading = -.28; ride.place(); } rig.sync(true); if (!await G.settle()) return 'not settled: ' + (G.city?.lacks?.(ride.pos, 420) || 'ground'); if (at === 'mouth') { ride.st.heading = -.28; ride.place(); } rig.sync(true); ctx.sunRig.force = 2; if (G.traffic?.locals) { G.traffic.locals.reset(); G.traffic.warp(9); } for (let i = 0; i < 11; i++) G.frame(.016, false); await wait(requestAnimationFrame);
      return `${ride.pos.toArray().map(v => v.toFixed(1))} ${ride.frame.street?.name ?? 'Murree Road'} draws ${window.__stats.calls} triangles ${window.__stats.triangles}`;
    }, [time, at]); const name = `${out}/${time}_${at.replace(/[:.\/]/g, '_')}.jpg`; await page.screenshot({ path: name, type: 'jpeg', quality: 90 }); console.log(name, info);
  }
  if (errors.length) { console.log('page errors', [...new Set(errors)].slice(0, 6)); process.exitCode = 1; }
} finally { await browser.close(); }
