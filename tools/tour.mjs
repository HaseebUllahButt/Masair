// Rides one side of the real game from end to end at high speed, with everything loading and drawing.
// Reports page errors, places where the ground was not there in time, and memory at the end.
//   flock /tmp/pindi-gpu.lock node tools/tour.mjs --from=0 --to=5100      (metres along the loop, 0 to 20150)
import { open, visit, args } from './browser.mjs';
const { browser, page, errors } = await open({ w: 640, h: 360 });
try {
  await visit(page, `shot=1&q=${args.q ?? 'low'}&s=300&dir=north`);
  const r = await page.evaluate(async ([from, to, step]) => {
    const G = __game, { ride, rig, ground, ctx } = G, out = { frames: 0, missing: 0, calls: 0, triangles: 0, worstDrop: 0 }; ride.go(from, -2); rig.sync(true); await G.settle(15000); let y = null; const t0 = performance.now();
    for (let s = from; s < to && performance.now() - t0 < 44000; s += step) {
      const v = Math.min(22, step / 0.016); ride.v = v; const n = Math.round(step / v / (1 / 120)); for (let i = 0; i < n; i++) { ride.update(1 / 120, G.autopilot(ride, v, -1.7)); G.traffic?.step?.(1 / 120, ride); } rig.sync(); G.frame(0.05, false); out.frames++; out.end = Math.round(ride.s);
      const p = ride.pos; if (!Number.isFinite(p.y)) throw new Error('lost position'); if (y != null) out.worstDrop = Math.max(out.worstDrop, Math.abs(p.y - y)); y = p.y; const c = ground.live.get(`${Math.floor(p.x / 256)}_${Math.floor(p.z / 256)}`); if (!c?.done) out.missing++; if (__stats.calls > out.calls) out.callsAt = Math.round(s); if (__stats.triangles > out.triangles) out.trianglesAt = Math.round(s); out.calls = Math.max(out.calls, __stats.calls); out.triangles = Math.max(out.triangles, __stats.triangles);
      await new Promise(r => setTimeout(r, 4));
    }
    return { ...out, bumps: G.traffic?.bumps, geometries: ctx.renderer.info.memory.geometries, textures: ctx.renderer.info.memory.textures, heapMB: Math.round((performance.memory?.usedJSHeapSize ?? 0) / 1e6), seconds: Math.round((performance.now() - t0) / 1000) };
  }, [+(args.from ?? 0), +(args.to ?? 5100), +(args.step ?? 2.2)]);
  console.log(JSON.stringify(r), 'page errors:', errors.length);
} finally { await browser.close(); }
