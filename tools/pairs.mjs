// Takes a game picture at the place and in the direction of a real photo or film picture, cut to the same angle of view, so that both lie side by side.
//   node tools/pairs.mjs --list=places.json --out=folder [--w=1600] [--q=medium]
// places.json: [{ name, street, x, z or s, back, turn, wide, time }], on Murree Road [{ name, way: 'north', 'south' or a service road as 'committee-n', s, lat, turn, wide, time }]. street: number in the town map. back: the rider goes down the street. turn: degrees from the
// way of the road, + right. wide: degrees that the real camera sees from left to right (66 for a phone). The picture is <name>_<time>.jpg
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { args, open, visit } from './browser.mjs';
const out = args.out ?? 'shots/pairs', list = JSON.parse(readFileSync(args.list)), W = +(args.w ?? 1600), H = Math.round(W * 9 / 16); mkdirSync(out, { recursive: true });
const { browser, page, errors } = await open({ w: W, h: H });
try {
  await visit(page, `shot=1&clean=1&q=${args.q ?? 'medium'}&time=${list[0].time ?? 'golden'}&dir=north&s=3340&pitch=${args.pitch ?? -3}`);
  for (const o of list.sort((a, b) => ((a.time ?? 'golden') < (b.time ?? 'golden') ? -1 : 1))) {
    const r = await page.evaluate(async o => {
      const G = __game, { ride, rig, ctx } = G, T = ctx.town.net, time = o.time ?? 'golden';
      if (ctx.time.id !== time) { const end = performance.now() + 60000; while (!ctx.sky.prepare(time, 6)) { if (performance.now() > end) throw Error('no sky'); await new Promise(requestAnimationFrame); } ctx.time.set(time, true); }
      const V = ride.ways.list.find(g => g.way.id === o.way); if (V) { const p = V.P.at(o.s, {}); await ctx.town.near(p); ride.go(G.route.toLoop(V.way.dir, V.way.from + o.s)); ride.pos.x = p.x + p.rx * (o.lat ?? 0); ride.pos.z = p.z + p.rz * (o.lat ?? 0); ride.pos.y = p.y; ride.ways.take(V, o.s); ride.rest = 0; ride.place(); } // the service roads, as committee-n
      else if (o.way) { const m = G.route.toLoop(o.way, o.s), q = ride.path.at(m); await ctx.town.near(q); ride.go(m, o.lat ?? -1.7); } // Murree Road: way north or south, s in metres of that road
      const S = o.way ? null : T.streets[o.street]; if (S) { await ctx.town.near({ x: S.a.x, z: S.a.z }); await ctx.town.near({ x: S.b.x, z: S.b.z }); } const m = S ? o.s ?? S.path.nearest(o.x, o.z).s : o.s, q = S ? S.path.at(m) : V ? V.P.at(m, {}) : ride.path.at(G.route.toLoop(o.way, o.s)); if (S) { const d = o.back ? -1 : 1; await ctx.town.near(q);
      ride.streets.put(S, m, o.side ?? (S.oneway ? -q.w / 5 : -d * q.w / 4), d); } ride.v = 0; ride.gaze = 0; rig.sync(true); if (!await G.settle()) return { bad: 'not settled' };
      if (G.traffic?.locals) { G.traffic.locals.reset(); for (let n = 0; ; n++) try { G.traffic.warp(9); break; } catch (e) { if (n > 40) throw e; await new Promise(r => setTimeout(r, 250)); } } // right after a change of the time a new vehicle can still wait for its model
      ctx.sunRig.force = 2; ride.gaze = (o.turn ?? 0) * Math.PI / 180; rig.sync(true); for (let n = 0; n < 5; n++) { G.frame(1e-4, false); if (ctx.city) ctx.city.look = ctx.camera.getWorldDirection(ctx.camera.position.clone()); /* after the camera has turned, or the parked bikes behind the rider are only in his mirrors */ }
      const cv = document.querySelector('canvas'), all = 2 * Math.tan(rig.camera.fov * Math.PI / 360) * cv.width / cv.height, k = Math.min(1, 2 * Math.tan((o.wide ?? 66) * Math.PI / 360) / all), w = Math.round(cv.width * k), h = Math.round(cv.height * k), c = Object.assign(document.createElement('canvas'), { width: 960, height: 540 }), g = c.getContext('2d');
      g.imageSmoothingQuality = 'high'; g.drawImage(cv, (cv.width - w) / 2, (cv.height - h) / 2, w, h, 0, 0, 960, 540); const tri = __stats.triangles; ride.gaze = 0; if (ctx.city) ctx.city.look = null; return { url: c.toDataURL('image/jpeg', .9), tri, s: m, x: q.x, z: q.z };
    }, o);
    if (r.bad) { console.log(o.name, r.bad); process.exitCode = 1; continue; } writeFileSync(`${out}/${o.name}_${o.time ?? 'golden'}.jpg`, Buffer.from(r.url.split(',')[1], 'base64')); console.log(o.name, o.time ?? 'golden', 's', r.s.toFixed(0), 'triangles', r.tri);
  }
  if (errors.length) { console.log('page errors', [...new Set(errors)].slice(0, 6)); process.exitCode = 1; }
} finally { await browser.close(); }
