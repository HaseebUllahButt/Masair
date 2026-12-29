// Can the rider hit the parked bikes? They are drawn many at once (src/city/bikes.js), so plain boxes stand for them in the touch test.
// A line at the height of the engine must hit each bike that stands within 24 m.   pq pic node tools/bikes_live.mjs --at=11/200,s690 [--time=night]
// A place: street/metres in the town, or n / s and metres on Murree Road.
import { args, open, visit } from './browser.mjs';
const { browser, page, errors } = await open({ w: 900, h: 506 }); let bad = 0;
try {
  await visit(page, `shot=1&clean=1&q=${args.q ?? 'medium'}&time=${args.time ?? 'golden'}&dir=north&s=3340`);
  for (const at of (args.at ?? '11/200').split(',')) {
    const o = await page.evaluate(async at => {
      const G = __game, { ride, rig, ctx, route, THREE } = G, T = ctx.town.net, k = /^(\d+)\/(\d+)$/.exec(at), m = /^([ns])(\d+)$/.exec(at);
      if (k) { const S = T.streets[+k[1]]; await ctx.town.near({ x: S.a.x, z: S.a.z }); await ctx.town.near({ x: S.b.x, z: S.b.z }); const q = S.path.at(+k[2]); await ctx.town.near(q); ride.streets.put(S, +k[2], S.oneway ? -q.w / 5 : -q.w / 4, 1); } else ride.go(route.toLoop(m[1] === 'n' ? 'north' : 'south', +m[2]), 0);
      ride.v = 0; rig.sync(true); if (!await G.settle()) return { at, bad: 'not settled' }; for (let i = 0; i < 400; i++) { G.frame(.016, false); if (i % 20 === 0) await new Promise(requestAnimationFrame); }
      const world = ride.crash.world, a = new THREE.Vector3(), b = new THREE.Vector3(), e = new THREE.Matrix4(), out = { at, bikes: 0, hit: 0, waiting: world.waiting?.(30), missed: [] }, seen = new Set();
      for (const c of G.city.group.children) if (/^bikes (full|plain|light)/.test(c.name)) for (let i = 0; i < c.count; i++) { c.getMatrixAt(i, e); const q = e.elements, [x, y, z] = [q[12], q[13], q[14]]; if (Math.hypot(x - ride.pos.x, z - ride.pos.z) > 24 || !q[5]) continue; const key = x.toFixed(2) + z.toFixed(2); if (seen.has(key)) continue; seen.add(key); out.bikes++;
        a.set(x - q[0] * .32, y + .5, z - q[2] * .32); b.set(x + q[0] * .32, y + .5, z + q[2] * .32); if (world.cast(a, b, false) < 1) out.hit++; else out.missed.push([x.toFixed(1), z.toFixed(1)]); }
      return out;
    }, at); if (o.bad || o.hit < o.bikes || !o.bikes) bad++; console.log(JSON.stringify(o).slice(0, 500));
  }
  if (errors.length) { console.log('page errors', [...new Set(errors)].slice(0, 4)); bad++; }
} finally { await browser.close(); } process.exitCode = bad ? 1 : 0;
