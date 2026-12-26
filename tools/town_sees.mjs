// Is a block hidden that the rider could see? Takes each place twice, with and without the hidden blocks, and compares the pictures.
//   pq pic node tools/town_sees.mjs [--from=0] [--n=24] [--part=1/2] [--q=medium] [--road]   --road: Murree Road from Liaquat Bagh to Waris Khan. Both ways of the street at places spread over the town
import { mkdirSync } from 'node:fs'; import { spawnSync } from 'node:child_process';
import { args, open, visit } from './browser.mjs';
const n = +(args.n ?? 24), [part, parts] = (args.part ?? '1/1').split('/').map(Number), out = args.out ?? '/tmp/town_sees'; mkdirSync(out, { recursive: true }); const { browser, page, errors } = await open({ w: 960, h: 540 }); let bad = 0;
try {
  await visit(page, `shot=1&clean=1&q=${args.q ?? 'medium'}&time=golden&dir=north&s=3340`);
  await page.evaluate(async () => { const T = __game.ctx.town.net; await T.need(T.index.cells); });
  for (let i = +(args.from ?? 0) + part - 1; i < n; i += parts) {
    const name = await page.evaluate(async ([i, n, road]) => { const G = __game, { ride, rig, ctx } = G, T = ctx.town.net;
      if (road) { const s = 1860 + (i * .618034 % 1) * 2030, p = G.route.north.at(s), way = i % 2 ? 'south' : 'north', at = way === 'north' ? s : G.route.south.nearest(p.x, p.z).s, lat = (i * .37 % 1 - .5) * 6; await ctx.town.near({ x: p.x, z: p.z }); ride.go(G.route.toLoop(way, at), lat); ride.v = 0; rig.sync(true); if (!await G.settle()) return 'not settled'; for (let k = 0; k < 60; k++) { G.frame(.016, false); if (k % 10 === 0) await new Promise(requestAnimationFrame); } return `Murree Road ${way} ${at | 0} side ${lat.toFixed(1)}`; }
      const all = T.streets.filter(S => S.path && S.path.length > 30), L = all.reduce((s, S) => s + S.path.length, 0); let at = (i * .618034 % 1) * L, S = all[0]; for (S of all) { if (at < S.path.length) break; at -= S.path.length; } const s = Math.max(8, Math.min(S.path.length - 8, at)), d = i % 2 ? 1 : -1, p = S.path.at(s);
      await ctx.town.near({ x: p.x, z: p.z }); ride.streets.put(S, s, -d * p.w / 4, d); ride.v = 0; rig.sync(true); if (!await G.settle()) return 'not settled'; for (let k = 0; k < 60; k++) { G.frame(.016, false); if (k % 10 === 0) await new Promise(requestAnimationFrame); } return `${S.name || S.cls} ${s | 0} ${p.x | 0}:${p.z | 0}`; }, [i, n, !!args.road]);
    const t = []; for (const hide of [false, true]) { t.push(await page.evaluate(async hide => { const G = __game; G.city.hide = hide; G.ride.pos.x += hide ? 2.5e-3 : 0; for (let k = 0; k < 62; k++) G.frame(1e-6, false); G.ctx.sunRig.force = 2; let least = 1e9; for (let k = 0; k < 14; k++) { G.frame(1e-6, false); least = Math.min(least, __stats.triangles); } await new Promise(requestAnimationFrame); return least; }, hide)); await page.screenshot({ path: `${out}/${i}_${hide ? 'b' : 'a'}.png` }); }
    const px = parseFloat(spawnSync('magick', ['compare', '-metric', 'AE', '-fuzz', '6%', `${out}/${i}_a.png`, `${out}/${i}_b.png`, `${out}/${i}_d.png`]).stderr.toString()); if (!(px < 60)) bad++; console.log(i, name, 'triangles', t[0], '->', t[1], 'points that differ', px);
  }
  if (errors.length) { console.log('page errors', [...new Set(errors)].slice(0, 6)); bad++; }
} finally { await browser.close(); } console.log(bad ? `${bad} PLACES DIFFER` : 'NOTHING THAT CAN BE SEEN IS HIDDEN'); process.exitCode = bad ? 1 : 0;
