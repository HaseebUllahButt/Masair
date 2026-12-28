// Rides past a tree in small steps and looks if the picture jumps: BASE=... pq pic node tools/trees_move.mjs --out=folder
//   [--kind=eucalyptus --at=way/442021458/300 --time=golden,night --runs=50:28,146:118 --step=0.35]
// Each step it compares the tree with the step before. A change of form that shows would stand out from the other steps.
import { mkdirSync, writeFileSync } from 'node:fs';
import { args, open, visit } from './browser.mjs';
const out = args.out ?? 'shots/trees', at = args.at ?? 'way/442021458/300', road = /^(north|south):(\d+)/.exec(at); mkdirSync(out, { recursive: true });
// The numbers: mean change of a dot, 0 to 255, over a square with the tree.
const { browser, page, errors } = await open({ w: 1444, h: 755 }); let bad = 0;
try {
  const times = (args.time ?? 'golden').split(','); await visit(page, `shot=1&clean=1&scale=1&q=${args.q ?? 'medium'}&time=${times[0]}&dir=${road?.[1] ?? 'north'}&s=${road?.[2] ?? 3340}${road ? '' : '&isb=1'}`);
  for (const time of times) for (const run of (args.runs ?? '50:28,146:118').split(',')) {
    const r = await page.evaluate(async ([at, time, kind, run, step, air]) => {
      const G = window.__game, { ride, rig, ctx, city } = G, wait = f => new Promise(f), k = /^way\/(-?\d+)\/(\d+)/.exec(at), [from, to] = run.split(':').map(Number);
      if (ctx.time.id !== time) { const end = performance.now() + 60000; while (!ctx.sky.prepare(time, 6)) { if (performance.now() > end) throw Error('no sky'); await wait(requestAnimationFrame); } ctx.time.set(time, true); }
      if (k && !window.__placed) { const T = ctx.town.net; await ctx.packs.need({ x: 1889, z: -6954 }); const S = T.streets.find(S => S.pack && S.edges[0][15] === +k[1]); await T.need(S.cells); const q = S.path.at(+k[2]); await ctx.town.near(q); ride.streets.put(S, +k[2], S.oneway ? -q.w / 5 : -q.w / 4, 1); ride.v = 0; rig.sync(true); if (!await G.settle()) return { fault: 'not settled' }; window.__placed = true; }
      window.__render ??= rig.render.bind(rig); rig.render = window.__render; rig.sync(true); const still = rig.render(), P = window.__from ??= ride.pos.clone(), F = window.__way ??= ride.fwd(P.clone()).clone().normalize(), K = ['shisham', 'mulberry', 'eucalyptus', 'ashok', 'bougainvillea', 'neem', 'banyan', 'pine'].indexOf(kind), all = [];
      for (const a of city.trees.cells.values()) for (let i = 0; i < a.length; i += 7) if (a[i] === K) { const dx = a[i + 1] - P.x, dz = a[i + 3] - P.z, f = dx * F.x + dz * F.z, s = Math.abs(dx * F.z - dz * F.x); if (f > 30 && f < 420) all.push([f + s * 6, a[i + 1], a[i + 2], a[i + 3], a[i + 4]]); } all.sort((a, b) => a[0] - b[0]); if (!all.length) return { fault: 'no ' + kind };
      const [, x, ground_, z, size] = all[0], y = ground_ + +air, trees = city.trees, cells = window.__cells ??= trees.cells, beds = window.__beds ??= trees.beds; // this tree alone. --air=70 lifts it over everything else
      const alone = K_ => { trees.cells = K_ ? new Map([['alone', new Float32Array([K, x, y, z, size, 1.2345, .5])]]) : cells; if (beds) trees.beds = K_ ? new Set() : beds; trees.dirty = true; }; alone(true); const cam = ctx.camera, gl = ctx.renderer.getContext(), high = (kind === 'eucalyptus' ? 13 : kind === 'pine' ? 10 : 8) * size; G.bike && (G.bike.root.visible = false); let d = from;
      rig.render = () => { cam.position.set(x - F.x * d, y + (+air ? high * .5 : 1.55), z - F.z * d); cam.lookAt(x, y + high * .55, z); cam.fov = 2 * Math.atan(high * .62 / d) * 57.3; cam.updateProjectionMatrix(); cam.updateMatrixWorld(); return still; }; // the tree keeps its size on the screen: only its form can change
      const W = gl.drawingBufferWidth, H = gl.drawingBufferHeight, s = Math.min(440, H), px = new Uint8Array(s * s * 4), rows = [], keep = ride.pos.clone(); let last = null, worst = 0, show = null, before = null, where = 0;
      const snap = a => { const c = document.createElement('canvas'); c.width = c.height = s; const i = new ImageData(new Uint8ClampedArray(a), s, s); c.getContext('2d').putImageData(i, 0, 0); return c.toDataURL('image/jpeg', .9); };
      for (d = from; d >= to; d -= step) { rig.render(); ride.pos.set(cam.position.x, keep.y, cam.position.z); if (d === from) ctx.sunRig.force = 2; for (let i = 0; i < (d === from ? 8 : 1); i++) G.frame(.045, false); const vw = Math.min(W, G.post.vw ?? W), vh = Math.min(H, G.post.vh ?? H); gl.readPixels((vw - s) >> 1, (vh - s) >> 1, s, s, gl.RGBA, gl.UNSIGNED_BYTE, px);
        if (last) { let sum = 0; for (let i = 0; i < px.length; i += 4) sum += Math.abs(px[i + 1] - last[i + 1]); const v = sum / (s * s); rows.push([+d.toFixed(2), +v.toFixed(2)]); if (v > worst) { worst = v; show = [snap(last), snap(px)], where = d; } } last = px.slice(); }
      ride.pos.copy(keep); alone(false); void before; void where; const sorted = rows.map(r => r[1]).sort((a, b) => a - b); return { mid: sorted[sorted.length >> 1], high: sorted[Math.floor(sorted.length * .9)], top: rows.sort((a, b) => b[1] - a[1]).slice(0, 4), show, n: rows.length };
    }, [at, time, args.kind ?? 'eucalyptus', run, +(args.step ?? .35), args.air ?? 0]);
    if (r.fault) { bad++; console.log(r.fault); continue; } r.show?.forEach((u, i) => writeFileSync(`${out}/move_${args.kind ?? 'eucalyptus'}_${time}_${run.replace(':', '-')}_${i}.jpg`, Buffer.from(u.split(',')[1], 'base64'))); console.log(args.kind ?? 'eucalyptus', time, run, `${r.n} steps, middle change ${r.mid}, 90% under ${r.high}, largest at metre: ${r.top.map(t => t.join(' = ')).join(', ')}`);
  } if (errors.length) { console.log('page errors', errors.slice(0, 3)); bad++; }
} finally { await browser.close(); } process.exitCode = bad ? 1 : 0;
