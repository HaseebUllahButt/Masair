// Fails when the city planned in windows (a quick start, see index.js) differs from the plan of the whole road.
//   pq cpu node src/city/dev/windows.mjs [--r=700]      --part=1/3 is one share of the places along the road
import './drafts.mjs'; import { readFileSync } from 'node:fs';
const arg = Object.fromEntries(process.argv.slice(2).map(a => a.slice(2).split('='))), r = +(arg.r ?? 700);
arg.part ??= '1/1';
const root = new URL('../../../public/', import.meta.url); globalThis.fetch = async p => { const b = readFileSync(new URL('.' + String(p).replace(/^.*?(?=\/(map|tex)\/)/, ''), root)); return { ok: true, headers: { get: () => 'application/json' }, json: async () => JSON.parse(b), arrayBuffer: async () => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) }; };
globalThis.postMessage = d => { if (d.error) throw new Error(d.error); };
const load = async tag => { const W = await import('../worker.js?' + tag); globalThis.onmessage({ data: { base: '' } }); return W; };
const num = v => typeof v === 'number' ? +v.toFixed(2) : v, show = c => ({ things: c.items.map(o => [o.t, num(o.x), num(o.z), o.seed].join()), trees: c.trees.map(num).join(), people: c.people.map(num).join(), wires: c.wires.length, floor: c.floor.length, plots: c.plots.map(p => [p.id, num(p.h), p.lv, p.E.map(e => [num(e.dg), num(e.du), e.shops.map(s => s.name)])]), verge: (c.verge ?? []).length });
const { buildRoute } = await import('../../core/route.js'), { loadMap } = await import('../../core/maps.js'), [part, parts] = arg.part.split('/').map(Number), Q = buildRoute(await loadMap('route')).north, list = []; for (let s = 120; s < Q.length; s += 900) list.push(s);
let bad = 0, seen = 0, slow = 0; const mine = [];
for (const s of list.filter((_, i) => i % parts === part - 1)) { const p = Q.at(s, {}), W = await load('w' + s), t = performance.now(), w = await W.planWindow({ x: p.x, z: p.z, r }), ms = performance.now() - t; slow = Math.max(slow, ms); mine.push({ s, p: { ...p }, W, w }); }
const full = await (await load('full')).inspect(); // last: this plan writes into the shared map data
for (const { s, p, W, w } of mine) {
  const got = new Set(w.cells); for (const [id, c] of full.cells) { const [i, j] = id.split('_').map(v => (+v + .5) * 64); if (Math.hypot(i - p.x, j - p.z) > r) continue; seen++; const a = show(c), q = W.world_().get(id), b = q ? show(q) : null, d = b ? Object.keys(a).filter(k => JSON.stringify(a[k]) !== JSON.stringify(b[k])) : ['missing']; got.delete(id); if (d.length && JSON.stringify(a) !== JSON.stringify(show({ items: [], trees: [], people: [], wires: [], floor: [], plots: [] }))) { bad++; const k = d[0]; if (bad < 7) console.log('  north', s, 'cell', id, (Math.hypot(i - p.x, j - p.z) | 0) + ' m off:', d.join(', '), b && Array.isArray(a[k]) ? JSON.stringify([a[k].filter(v => !JSON.stringify(b[k]).includes(JSON.stringify(v))).slice(0, 2), b[k].filter(v => !JSON.stringify(a[k]).includes(JSON.stringify(v))).slice(0, 2)]).slice(0, 260) : ''); } }
  if (got.size) { for (const id of got) { bad++; if (bad < 7) console.log('  north', s, 'cell', id, 'is not in the whole plan'); } } }
console.log(`part ${part}/${parts}: ${mine.length} windows, ${seen} cells, ${bad} differ, slowest window ${slow | 0} ms`); console.log(bad ? 'A WINDOW DIFFERS FROM THE WHOLE PLAN' : 'EVERY WINDOW IS THE SAME AS THE WHOLE PLAN'); process.exit(bad ? 1 : 0);
