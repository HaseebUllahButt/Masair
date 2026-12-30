// What does a normal frame cost at places in the town? Counts triangles without fresh shadows, with them, and part by part.
//   pq pic node tools/town_cost.mjs --at=x:z:degrees[,...] [--q=medium] [--deep]     degrees: east 0, north -90
// A place can also be street/metres, "b" behind it: looking back, as in town_shot.mjs. n or s and metres: Murree Road
// --deep: takes away each mesh of the city, the town and the ground in turn. It says what the mesh costs, and if the rider can see it at all
import { args, open, visit } from './browser.mjs';
const { browser, page, errors } = await open({ w: 1120, h: 630 });
try {
  await visit(page, `shot=1&clean=1&q=${args.q ?? 'medium'}&time=golden&dir=north&s=3340${args.deep ? '&flat=0' : ''}`); // flat=0: three.js draws each mesh by itself, so one can be taken away
  for (const at of args.at.split(',')) console.log(at, await page.evaluate(async ([at, deep]) => {
    const G = __game, { ride, rig, ctx } = G, { scene } = ctx, [x, z, deg] = at.split(':').map(Number), T = ctx.town.net, k = /^(\d+)\/(\d+)(b?)$/.exec(at); if (k) { const S = T.streets[+k[1]], d = k[3] ? -1 : 1; await ctx.town.near({ x: S.a.x, z: S.a.z }); await ctx.town.near({ x: S.b.x, z: S.b.z }); const q = S.path.at(+k[2]); await ctx.town.near(q); ride.streets.put(S, +k[2], S.oneway ? -q.w / 5 : -d * q.w / 4, d); } else if (/^[ns]\d+$/.test(at)) ride.go(G.route.toLoop(at[0] === 'n' ? 'north' : 'south', +at.slice(1)), 0); else { await ctx.town.near({ x, z }); if (!ride.streets.putAt(x, z, deg * Math.PI / 180)) return 'no street'; } ride.v = 0; rig.sync(true); if (!await G.settle()) return 'not settled'; if (G.traffic?.locals) { G.traffic.locals.reset(); G.traffic.warp(9); }
    const calm = (n = 6) => { const t = []; for (let i = 0; i < n; i++) { G.frame(1e-6, false); t.push(__stats.triangles); } return t.sort((a, b) => a - b); }; calm(12); const all = calm(24), base = all[0], out = [`${ride.frame.street?.name ?? 'Murree Road'} normal ${base} middle ${all[12]} most ${all[23]} draws ${__stats.calls}`];
    // while riding, the near map, the far map and the mirrors take turns: this is the heaviest of these frames. Both maps in one frame come only at a start, a jump or a new sun
    let ride_ = 0; for (let k = 0; k < 4; k++) { ctx.sunRig.force = 1; for (let i = 0; i < 7; i++) { G.frame(1e-6, false); ride_ = Math.max(ride_, __stats.triangles); } } out.push('heaviest while riding ' + Math.max(ride_, all[23])); calm();
    ctx.sunRig.force = 2; G.frame(1e-6, false); out.push('with both shadows ' + __stats.triangles); calm();
    for (const c of scene.children) { if (c.isLight || !c.visible) continue; c.visible = false; const t = calm()[0]; c.visible = true; if (base - t > 8000) out.push(`${c.name || c.type} ${base - t}`); }
    if (deep) {
      const c2 = document.createElement('canvas'), g2 = c2.getContext('2d', { willReadFrequently: true }), cv = ctx.renderer?.domElement ?? document.querySelector('canvas'); c2.width = 560; c2.height = 315; const shot = () => { G.frame(1e-6, false); g2.drawImage(cv, 0, 0, 560, 315); return g2.getImageData(0, 0, 560, 315).data; }; calm(30);
      const differ = (a, b) => { let n = 0; for (let i = 0; i < a.length; i += 4) if (Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]) > 24) n++; return n; }, first = shot(), noise = differ(first, shot()), sum = {}, big = [], gone = [];
      for (const c of scene.children) if (/city|town|ground|hills|metro/.test(c.name)) { const L = []; c.traverseVisible(o => { if (o.isMesh) L.push(o); });
        for (const o of L) { const was = o.layers.mask; o.layers.mask = 0; const t = calm(1)[0], px = differ(first, shot()); o.layers.mask = was; /* not .visible: the city sets that itself */ const cost = base - t; if (cost < 300) continue; const k = `${c.name}/${(o.name || o.parent?.name || '?').replace(/[-\d_:.]+/g, '#')}`, q = sum[k] ??= { n: 0, tri: 0, unseen: 0, un: 0 }; q.n++; q.tri += cost; if (px <= noise + 3) { q.unseen += cost; q.un++; gone.push(o); } const w = Object.hasOwn(o, 'intersectsFrustum') ? o.intersectsFrustum({ intersectsBox: b => b }) : null; big.push([cost, k, o.name || (w?.isBox3 ? `block ${Math.floor((w.min.x + w.max.x) / 128)}_${Math.floor((w.min.z + w.max.z) / 128)} ${o.userData.kind}` : ''), px]); } }
      const masks = gone.map(o => o.layers.mask); for (const o of gone) o.layers.mask = 0; const left = calm(3)[0], all_ = differ(first, shot()); gone.forEach((o, i) => { o.layers.mask = masks[i]; });
      out.push(`noise ${noise}. Without everything that is not seen: ${left} triangles, ${all_} points of 176400 differ`); for (const [k, q] of Object.entries(sum).sort((a, b) => b[1].tri - a[1].tri).slice(0, 12)) out.push(`   ${k}: ${q.n} meshes ${(q.tri / 1e3).toFixed(0)} k, of these not seen ${q.un} meshes ${(q.unseen / 1e3).toFixed(0)} k`); out.push('   largest: ' + big.sort((a, b) => b[0] - a[0]).slice(0, 26).map(b => `${b[2] || b[1]} ${(b[0] / 1e3).toFixed(0)}k ${b[3]}px`).join(', ')); }
    return out.join('\n  ');
  }, [at, !!args.deep]));
  if (errors.length) { console.log('page errors', [...new Set(errors)].slice(0, 4)); process.exitCode = 1; }
} finally { await browser.close(); }
