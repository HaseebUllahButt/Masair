// Looks at every open town street from the saddle: ahead, left and right, every 60 m. One strip of three pictures for each place, and a
// number for how much of the side pictures is empty (one flat colour), so that the worst places come first.
// --show draws also the blocks that the list of hidden blocks leaves out: a house that only comes with it is missing in the game.
// --what=0, 1 or 2 names the shapes in the middle of the first, second or third picture: it hides one at a time.
//   pq pic node tools/critic.mjs --out=folder [--part=1/3] [--time=golden,night] [--step=60] [--only=57,70] [--at=57/262,...] [--w=960] [--strip=480: width of each of the three]
import { mkdirSync, writeFileSync, existsSync, appendFileSync } from 'node:fs';
import { args, open, visit } from './browser.mjs';
const out = args.out ?? 'shots/critic', times = (args.time ?? 'golden').split(','), [part, parts] = (args.part ?? '1/1').split('/').map(Number), W = +(args.w ?? 960); mkdirSync(out, { recursive: true });
const { browser, page, errors } = await open({ w: W, h: Math.round(W * 9 / 16) });
try {
  await visit(page, `shot=1&clean=1&q=${args.q ?? 'medium'}&time=${times[0]}&dir=north&s=3340${args.what ? '&pool=0' : ''}`);
  const places = args.at ? args.at.split(',') : await page.evaluate(async ([step, only]) => {
    const T = __game.ctx.town.net, out = [], had = new Map(), key = (x, z) => Math.floor(x / 25) + '_' + Math.floor(z / 25);
    await T.need(T.index.cells.filter(c => typeof c === 'string' || true)).catch(() => {});
    T.streets.forEach((S, i) => { if (!S?.path || S.isb || only && !only.includes(i)) return; const L = S.path.length; if (L < 40) return; const n = Math.max(1, Math.round(L / step)); for (let k = 0; k < n; k++) { const m = Math.round(L * (k + .5) / n), q = S.path.at(m), h = S.path.at(Math.min(L, m + 1)), a = Math.atan2(h.z - q.z, h.x - q.x), X = Math.floor(q.x / 25), Z = Math.floor(q.z / 25); let twin = false; for (let u = -1; u < 2; u++) for (let v = -1; v < 2; v++) for (const p of had.get((X + u) + '_' + (Z + v)) ?? []) if (Math.hypot(p.x - q.x, p.z - q.z) < 22 && Math.abs(Math.sin(p.a - a)) < .5 && p.i !== i) twin = true; if (twin && !S.oneway) continue; const c = key(q.x, q.z); if (!had.has(c)) had.set(c, []); had.get(c).push({ x: q.x, z: q.z, a, i }); out.push(i + '/' + m); } });
    return out;
  }, [+(args.step ?? 60), args.only?.split(',').map(Number)]);
  const mine = places.slice(Math.floor(places.length * (part - 1) / parts), Math.floor(places.length * part / parts)); console.log(places.length, 'places, here', mine.length);
  for (const time of times) for (const at of mine) {
    const file = `${out}/${time}_${at.replace(/[/:]/g, '_')}.jpg`; if (existsSync(file) && !args.again) continue; const t0 = Date.now();
    const r = await page.evaluate(async ([time, at, what, all_, wide]) => {
      const G = __game, { ride, rig, ctx } = G, T = ctx.town.net, wait = f => new Promise(f); if (ctx.time.id !== time) { const end = performance.now() + 60000; while (!ctx.sky.prepare(time, 6)) { if (performance.now() > end) throw Error('no sky'); await wait(requestAnimationFrame); } ctx.time.set(time, true); }
      const k = /^(\d+)\/(\d+)(b?)$/.exec(at), S = T.streets[+k[1]], d = k[3] ? -1 : 1, m = +k[2]; await ctx.town.near({ x: S.a.x, z: S.a.z }); await ctx.town.near({ x: S.b.x, z: S.b.z }); const q = S.path.at(m); await ctx.town.near(q); ride.streets.put(S, m, S.oneway ? -q.w / 5 : -d * q.w / 4, d); ride.v = 0; ride.gaze = 0; rig.sync(true); if (!await G.settle()) return { bad: 'not settled' };
      if (G.traffic?.locals) { G.traffic.locals.reset(); G.traffic.warp(9); }
      if (all_) G.city.hide = false; const cv = document.querySelector('canvas'), w = wide, h = Math.round(w * 9 / 16), c = globalThis.__strip ??= Object.assign(document.createElement('canvas'), { width: w * 3, height: h }), g = c.getContext('2d', { willReadFrequently: true }), flat = [], tri = [];
      ctx.sunRig.force = 2; const looks = [0, 1.35, -1.35]; for (let i = 0; i < 3; i++) { ride.gaze = looks[i]; rig.sync(true); for (let n = 0; n < 3; n++) G.frame(1e-4, false); g.drawImage(cv, i * w, 0, w, h); let lo = 1e9; tri.push(__stats.triangles);
        const D = g.getImageData(i * w, 0, w, h).data; let n = 0, e = 0, sum = 0; for (let y = 60; y < 225; y += 15) for (let x = 0; x < w; x += 16) { let s = 0, s2 = 0, c = 0; for (let v = y; v < y + 15; v += 2) for (let u = x; u < x + 16; u += 2) { const p = 4 * (v * w + u), l = D[p] * .3 + D[p + 1] * .59 + D[p + 2] * .11; s += l; s2 += l * l; c++; } const a = s / c, sd = Math.sqrt(Math.max(0, s2 / c - a * a)); n++; sum += a; if (sd < 3.2) e++; } flat.push([e / n, sum / n]); }
      const found = []; if (what >= 0) { ride.gaze = looks[what]; rig.sync(true); const look = () => { G.frame(1e-4, false); g.drawImage(cv, what * w, 0, w, h); const D = g.getImageData(what * w + 215, 110, 50, 50).data; let s = [0, 0, 0]; for (let i = 0; i < D.length; i++) if (i % 4 < 3) s[i % 4] += D[i] / 2500; return s; }, was = look(), all = []; ctx.scene.traverse(o => { if (o.isMesh && o.layers.mask) all.push(o); });
        for (const o of all) { const mask = o.layers.mask; o.layers.mask = 0; const now = look(); o.layers.mask = mask; if (now.some((v, i) => Math.abs(v - was[i]) > 8)) { const names = []; for (let p = o; p; p = p.parent) names.push(p.name || p.type); o.geometry.computeBoundingBox?.(); const b = o.geometry.boundingBox; found.push(names.join('<') + ' at ' + [o.matrixWorld.elements[12], o.matrixWorld.elements[14]].map(v => v.toFixed(0)) + ' box ' + (b ? [b.min.x, b.min.y, b.min.z, b.max.x, b.max.y, b.max.z].map(v => v.toFixed(1)) : '-')); } } found.push(all.length + ' shapes looked at'); look(); }
      ride.gaze = 0; g.font = '18px sans-serif'; g.lineWidth = 3; const name = `${at} ${S.name ?? '-'} ${q.x.toFixed(0)},${q.z.toFixed(0)}`; g.strokeText(name, 6, 20); g.fillStyle = 'yellow'; g.fillText(name, 6, 20);
      return { url: c.toDataURL('image/jpeg', .85), flat, tri, name, found };
    }, [time, at, args.what ? +args.what : -1, !!args.show, +(args.strip ?? 480)]); if (r.bad) { console.log(at, r.bad); continue; } for (const f of r.found) console.log(at, f); writeFileSync(file, Buffer.from(r.url.split(',')[1], 'base64'));
    appendFileSync(`${out}/list-${part}.tsv`, [time, at, r.name, ...r.flat.flat().map(v => v.toFixed(2)), ...r.tri, Date.now() - t0].join('\t') + '\n');
  }
  if (errors.length) { console.log('page errors', [...new Set(errors)].slice(0, 6)); process.exitCode = 1; }
} finally { await browser.close(); }
