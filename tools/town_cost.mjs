// What does a normal frame cost at places in the town? Counts triangles without fresh shadows, with them, and part by part.
//   pq pic node tools/town_cost.mjs --at=x:z:degrees[,...] [--q=medium]      degrees: east 0, north -90
import { args, open, visit } from './browser.mjs';
const { browser, page, errors } = await open({ w: 1120, h: 630 });
try {
  await visit(page, `shot=1&clean=1&q=${args.q ?? 'medium'}&time=golden&dir=north&s=3340`);
  for (const at of args.at.split(',')) console.log(at, await page.evaluate(async at => {
    const G = __game, { ride, rig, ctx } = G, { scene } = ctx, [x, z, deg] = at.split(':').map(Number); await ctx.town.near({ x, z }); if (!ride.streets.putAt(x, z, deg * Math.PI / 180)) return 'no street'; ride.v = 0; rig.sync(true); if (!await G.settle()) return 'not settled'; if (G.traffic?.locals) { G.traffic.locals.reset(); G.traffic.warp(9); }
    const calm = (n = 6) => { const t = []; for (let i = 0; i < n; i++) { G.frame(1e-6, false); t.push(__stats.triangles); } return t.sort((a, b) => a - b); }; calm(12); const all = calm(24), base = all[0], out = [`${ride.frame.street?.name} normal ${base} middle ${all[12]} most ${all[23]} draws ${__stats.calls}`];
    ctx.sunRig.force = 2; G.frame(1e-6, false); out.push('with both shadows ' + __stats.triangles); calm();
    for (const c of scene.children) { if (c.isLight || !c.visible) continue; c.visible = false; const t = calm()[0]; c.visible = true; if (base - t > 8000) out.push(`${c.name || c.type} ${base - t}`); }
    return out.join('\n  ');
  }, at));
  if (errors.length) { console.log('page errors', [...new Set(errors)].slice(0, 4)); process.exitCode = 1; }
} finally { await browser.close(); }
