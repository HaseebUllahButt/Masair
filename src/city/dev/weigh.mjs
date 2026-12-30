// What the blocks round one place of Murree Road weigh in triangles: houses, goods by kind, the ground behind, shrubs.
//   node src/city/dev/weigh.mjs --at=south:17780[,north:3740] [--near=62] [--far=350]
import './drafts.mjs'; import { readFileSync } from 'node:fs';
const root = new URL('../../../public/', import.meta.url), arg = (n, d) => process.argv.find(a => a.startsWith(`--${n}=`))?.slice(n.length + 3) ?? d;
globalThis.fetch = async p => { const b = readFileSync(new URL('.' + String(p).replace(/^.*?(?=\/(map|tex)\/)/, ''), root)); return { ok: true, headers: { get: () => 'application/json' }, json: async () => JSON.parse(b), arrayBuffer: async () => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) }; };
globalThis.postMessage = d => { if (d.error) throw new Error(d.error); }; const W = await import('../worker.js'); globalThis.onmessage({ data: { base: '' } });
const w = await W.inspect(), { route, net, signs, env, drawItem, drawPlot, drawSides, Mesh } = w, { CELL } = await import('../sizes.js'), { saddar } = await import('../../landmarks/saddar/index.js').then(m => ({ saddar: m.default ?? m.saddar ?? [] })).catch(() => ({ saddar: [] }));
const tri = f => { const m = new Mesh(8192); f(m); return (m.done(0, 0, 0)?.idx?.length ?? 0) / 3; }, add = (o, k, n) => { const q = o[k] ??= [0, 0]; q[0]++; q[1] += n; }, NEAR = +arg('near', 62), FAR = +arg('far', 350);
const show = (t, o, n = 14) => console.log('  ' + t + ': ' + Object.entries(o).sort((a, b) => b[1][1] - a[1][1]).slice(0, n).map(([k, [c, v]]) => `${k} ${c}x ${(v / 1e3).toFixed(1)}k`).join(', '));
for (const at of arg('at', 'south:17780').split(',')) { const [tag, s] = at.split(':'), P = route[tag].at(+s, {}), sum = [{}, {}], houses = [], goods = [{}, {}], people = [0, 0];
  for (const [id, c] of w.cells) { const [i, j] = id.split('_').map(Number), x = (i + .5) * CELL, z = (j + .5) * CELL, d = Math.hypot(Math.max(0, Math.abs(x - P.x) - CELL / 2), Math.max(0, Math.abs(z - P.z) - CELL / 2)); if (d > FAR) continue; if (d > 5 && (x - P.x) * P.dx + (z - P.z) * P.dz < -CELL / 2) continue; /* behind the rider */ const lod = d < NEAR ? 0 : 1, e = env(z);
    for (const p of c.plots) { const n = tri(m => drawPlot(m, p, { ...e, zone: p.zone }, lod)); add(sum[lod], 'houses', n); if (!lod) houses.push([n, p.id + (p.real ? '*' : '')]); }
    for (const it of c.items) { const n = tri(m => drawItem(m, it, lod, signs)); add(sum[lod], 'goods', n); add(goods[lod], it.t, n); }
    if (c.back?.length) add(sum[lod], 'ground and far houses', tri(m => drawSides(m, c, lod, { ...e, net, low: false }))); people[lod] += c.people.length / 9; }
  console.log(`## ${at}`); for (const l of [0, 1]) { console.log(l ? ` far, ${NEAR} to ${FAR} m` : ` near, to ${NEAR} m`, 'people', people[l]); show('all', sum[l]); show('goods', goods[l]); } console.log('  heaviest near houses: ' + houses.sort((a, b) => b[0] - a[0]).slice(0, 14).map(([n, id]) => `${id} ${(n / 1e3).toFixed(1)}k`).join(', ')); }
