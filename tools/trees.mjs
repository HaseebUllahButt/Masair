// Pictures of trees in the real game from 5, 30 and 200 m, one page for all: BASE=... pq pic node tools/trees.mjs --out=folder
//   --steps=0,1,2: again some metres further on the way, to see if leaves jump
//   [--kinds=eucalyptus,mulberry --time=golden,night --at=north:5200,way/442021458/300 --far=5,30,200 --q=medium --size=1444x755]
// The camera stands on the side of the road, at the height of the rider, and looks at the tree of that kind nearest to the place.
import { mkdirSync } from 'node:fs';
import { args, open, visit } from './browser.mjs';
const list = (k, d) => (args[k] ?? d).split(','), [w, h] = (args.size ?? '1444x755').split('x').map(Number), out = args.out ?? 'shots/trees'; mkdirSync(out, { recursive: true });
const { browser, page, errors } = await open({ w, h });
try {
  const times = list('time', 'golden'), places = list('at', 'way/442021458/300'), road = places.find(p => /^(north|south):/.test(p))?.split(':') ?? ['north', '3340'];
  await visit(page, `shot=1&clean=1&scale=1&q=${args.q ?? 'medium'}&time=${times[0]}&dir=${road[0]}&s=${road[1]}${places.some(p => p.startsWith('way')) ? '&isb=1' : ''}&${args.query ?? ''}`);
  for (const at of places) for (const time of times) for (const kind of list('kinds', 'eucalyptus,mulberry')) for (const far of list('far', '5,30,200')) for (const step of list('steps', '0')) {
    const info = await page.evaluate(async ([at, time, kind, far, nth, step]) => {
      const G = window.__game, { ride, rig, ctx, city } = G, wait = f => new Promise(f), T = ctx.town?.net;
      if (ctx.time.id !== time) { const end = performance.now() + 60000; while (!ctx.sky.prepare(time, 6)) { if (performance.now() > end) throw Error('no sky'); await wait(requestAnimationFrame); } ctx.time.set(time, true); }
      if (window.__place !== at) { const k = /^way\/(-?\d+)\/(\d+)(b?)$/.exec(at); if (k) { await ctx.packs.need({ x: 1889, z: -6954 }); const S = T.streets.find(S => S.pack && S.edges[0][15] === +k[1]); if (!S) return 'no street'; await T.need(S.cells); const q = S.path.at(+k[2]); await ctx.town.near(q); ride.streets.put(S, +k[2], S.oneway ? -q.w / 5 : -q.w / 4, 1); } ride.v = 0; rig.sync(true); if (!await G.settle()) return 'not settled'; window.__place = at; }
      rig.sync(true); window.__render ??= rig.render.bind(rig); rig.render = window.__render; rig.render(); const P = ride.pos.clone(), F = ride.fwd(P.clone()).clone(), all = [], names = ['shisham', 'mulberry', 'eucalyptus', 'ashok', 'bougainvillea', 'neem', 'banyan', 'pine'], K = names.indexOf(kind);
      for (const a of city.trees.cells.values()) for (let i = 0; i < a.length; i += 7) if (a[i] === K) { const dx = a[i + 1] - P.x, dz = a[i + 3] - P.z, f = dx * F.x + dz * F.z, s = Math.abs(dx * F.z - dz * F.x); if (f > 25 && f < 420) all.push([f + s * 6, a[i + 1], a[i + 2], a[i + 3], a[i + 4]]); }
      all.sort((a, b) => a[0] - b[0]); const t = all[nth]; if (!t) return 'no ' + kind + ' here'; const [, x, y, z, size] = t, s = Math.sign((x - P.x) * -F.z + (z - P.z) * F.x), tall = { eucalyptus: 12, shisham: 8, neem: 7, banyan: 9, pine: 10, ashok: 9 }[kind] ?? 5, d = +far, side = Math.min(d * .5, 7), l = Math.sqrt(d * d - side * side);
      const cam = ctx.camera, still = rig.render(); rig.render = () => { cam.position.set(x - F.x * (l - step) + F.z * side * s, y + 1.55, z - F.z * (l - step) - F.x * side * s); const aim = d < 12 ? tall * size * .42 : d < 60 ? tall * size * .36 : 4; cam.lookAt(x + F.x * step, y + aim, z + F.z * step); cam.fov = d < 12 ? 75 : d < 60 ? 44 : 20; cam.updateProjectionMatrix(); cam.updateMatrixWorld(); return still; };
      const was = city.update; const keep = ride.pos.clone(); for (const o of ctx.scene.children) if (/bike|rider/i.test(o.name)) o.visible = false; G.bike && (G.bike.root.visible = false);
      ride.pos.set(cam.position.x, keep.y, cam.position.z); rig.render(); ride.pos.set(cam.position.x, keep.y, cam.position.z); for (const c of [city]) c.api; ctx.sunRig.force = 2; for (let i = 0; i < 9; i++) { ctx.sunRig.force = 2; G.frame(.016, false); } await wait(requestAnimationFrame); ride.pos.copy(keep); void was;
      return `size ${size.toFixed(2)}, draws ${window.__stats.calls}, triangles ${window.__stats.triangles}`;
    }, [at, time, kind, far, +(args.nth ?? 0), +step]); const name = `${out}/${at.replace(/[:/]/g, '_')}_${kind}_${time}_${far}${+step ? '+' + step : ''}.jpg`; await page.screenshot({ path: name, type: 'jpeg', quality: 92 }); console.log(name, info);
  } if (errors.length) console.log('page errors', [...new Set(errors)].slice(0, 4)); } finally { await browser.close(); }
