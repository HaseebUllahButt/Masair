// The Islamabad streets in the real game, one page start for all places (docs/ISB.md).
//   BASE=http://127.0.0.1:5261 pq pic node tools/isb_shot.mjs [--out=shots/isb] [--time=golden,night] [--at=1889:-6930:250,way/432454513/8,...]
// A place: x:z:degrees, or way/<OSM way>/<metres>[b] = on that street (b: the other way). At the end of a place @turn[/tilt] = look that many degrees to the right (of the given degrees, or of the way of travel) and up, without the bike. off: only looks what loads with the switch off.
import { mkdirSync } from 'node:fs';
import { args, open, visit } from './browser.mjs';
const out = args.out ?? 'shots/isb', list = (args.at ?? 'way/5191348/20,way/5191348/250,way/432454513/8').split(','), times = (args.time ?? 'golden').split(','); mkdirSync(out, { recursive: true });
const { browser, page, errors } = await open({ w: 1120, h: 630 }), files = []; page.on('request', r => { if (r.url().includes('/map/isb')) files.push(r.url().split('/map/')[1]); }); let bad = 0;
try {
  await visit(page, `shot=1&clean=1&q=${args.q ?? 'medium'}&time=${times[0]}&dir=north&s=${args.s ?? 3340}${args.off ? '' : '&isb=1'}`); console.log(`at the start ${files.length} files of Islamabad`); if (files.length && !args.s) bad++;
  for (const time of times) for (const spot of args.off ? [] : list) { const [at, look] = spot.split('@');
    const info = await page.evaluate(async ([time, at, look]) => {
      const G = window.__game, { ride, rig, ctx } = G, T = ctx.town.net, wait = f => new Promise(f), t0 = performance.now(); await ctx.packs.need({ x: 1889, z: -6954 });
      if (ctx.time.id !== time) { const end = performance.now() + 60000; while (!ctx.sky.prepare(time, 6)) { if (performance.now() > end) throw Error('no sky'); await wait(requestAnimationFrame); } ctx.time.set(time, true); }
      const k = /^way\/(-?\d+)\/(\d+)(b?)$/.exec(at); if (k) { const S = T.streets.find(S => S.pack && S.edges[0][15] === +k[1]); if (!S) return 'no street'; await T.need(S.cells); const q = S.path.at(+k[2]), d = k[3] ? -1 : 1; await ctx.town.near(q); ride.streets.put(S, +k[2], S.oneway ? -q.w / 5 : -d * q.w / 4, d); }
      else { const [x, z, a] = at.split(':').map(Number); await ctx.town.near({ x, z }); if (!ride.streets.putAt(x, z, a * Math.PI / 180)) return 'no street at ' + at; }
      ride.v = 0; rig.sync(true); if (!await G.settle()) return 'not settled: ' + (G.city?.lacks?.(ride.pos, 420) || 'ground'); rig.sync(true); ctx.sunRig.force = 2; if (G.traffic?.locals) { G.traffic.locals.reset(); G.traffic.warp(9); } for (let i = 0; i < 11; i++) G.frame(.016, false); await wait(requestAnimationFrame);
      if (look) { const f = new G.THREE.Vector3(), cam = ctx.camera, b = rig.bike?.root; ride.fwd(f); const a = (k ? Math.atan2(f.x, -f.z) : +at.split(':')[2] * Math.PI / 180) + look[0] * Math.PI / 180, e = (look[1] ?? 0) * Math.PI / 180; cam.position.copy(ride.pos); cam.position.y += 1.5; cam.up.set(0, 1, 0); cam.lookAt(cam.position.x + Math.sin(a) * Math.cos(e), cam.position.y + Math.sin(e), cam.position.z - Math.cos(a) * Math.cos(e)); cam.updateMatrixWorld(); if (b) b.visible = false; ctx.renderer.info.reset(); G.post.render(ctx.scene, cam); if (b) b.visible = true; }
      const S = ride.frame.street; return `${ride.pos.toArray().map(v => v.toFixed(1))} ${S?.name || S?.cls} level ${S?.level} street ${S?.id} ${ride.at.toFixed(0)} of ${S?.path.length.toFixed(0)}, ${G.traffic?.locals?.cars.length ?? 0} vehicles, draws ${window.__stats.calls} triangles ${window.__stats.triangles}, ${((performance.now() - t0) / 1000).toFixed(1)} s`;
    }, [time, at, look?.split('/').map(Number)]); if (/^no/.test(info)) bad++; const name = `${out}/${time}_${spot.replace(/[:.\/@]/g, '_')}.jpg`; await page.screenshot({ path: name, type: 'jpeg', quality: 88 }); console.log(name, info);
  }
  if (errors.length) { console.log('page errors', [...new Set(errors)].slice(0, 6)); bad++; }
} finally { await browser.close(); } process.exitCode = bad ? 1 : 0;
