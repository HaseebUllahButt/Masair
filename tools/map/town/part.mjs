// Plans only the town around a few streets and counts what stands there: about 15 s instead of 80. For tests of the rules, the files stay as they are.
//   pq cpu node tools/map/town/part.mjs "Circular Road,Commercial Market Road" [--map=0:200-250,12:280-330]
// --map: also prints a picture (SVG) from above of street 0 from 200 to 250 m, with all that has claimed its place, one line for each: SVG 0_200 <svg...
import { readFileSync } from 'node:fs';
import { city } from './plan.mjs';
import { indexStreets } from './near.mjs';
import { Town, cellOf } from '../../../src/town/net.js';
import { planTown } from '../../../src/town/street-plan.js';
const names = process.argv[2].split(','), maps = (process.argv.find(a => a.startsWith('--map=')) ?? '').slice(6).split(',').filter(Boolean);
const json = n => JSON.parse(readFileSync(new URL('../../../public/map/' + n + '.json', import.meta.url))), w = await city(), t0 = performance.now(), make = () => new Town(json('town/index'), w.route, async n => json('town/' + n));
const all = make(); await all.need(all.index.cells); const mine = S => S.path && names.includes(S.name), want = new Set(); for (const S of all.streets) if (mine(S)) for (let s = 0; s <= S.path.length; s += 20) { const p = S.path.at(s); for (const x of [-60, 0, 60]) for (const z of [-60, 0, 60]) want.add(String(cellOf(p.x + x, p.z + z))); }
const town = make(), cells = town.index.cells.filter(c => want.has(String(c))); await town.need(cells); indexStreets(town);
for (const c of town.cells.values()) c.plots = c.plots.filter(p => { try { return Number.isFinite(town.along(p[1]) + town.length(p[1])); } catch { return false; } }); // houses whose street is not loaded
const P = planTown({ w, town, net: w.net, route: w.route, zoneOf: z => w.env(z).zone }), sum = new Map(); console.log(JSON.stringify(P.count), cells.length, 'cells,', Math.round(performance.now() - t0), 'ms');
for (const l of P.lost ?? []) console.log('REAL SHOP LEFT OUT', l);
for (const S of all.streets) if (mine(S)) { const o = sum.get(S.name) ?? sum.set(S.name, { len: 0, bikes: 0, cars: 0, people: 0, alone: 0, things: 0 }).get(S.name); for (let s = 1; s < S.path.length; s += 2) for (const sg of [1, -1]) { const p = S.path.at(s), strip = [3, 6, 9, 12].some(e => { const k = (p.w / 2 + e) * sg; return town.near(p.x + p.rx * k, p.z + p.rz * k).some(q => q.S !== S && q.S.name === S.name && q.e < 0); }); if (strip) continue; o.len += 1; for (let e = .3; e < 11; e += .4) { const k = (p.w / 2 + e) * sg, y = p.y; const c = w.claims.at(p.x + p.rx * k, p.z + p.rz * k, c => /^(front|plot|back|wall)$/.test(c.tag)); if (!c) continue; if (c.tag === 'front') o.shops = (o.shops ?? 0) + 1; else if (c.tag === 'plot') o.plain = (o.plain ?? 0) + 1; else o.walls = (o.walls ?? 0) + 1; break; } } } // a side that is the strip between two roads has no shops: it does not count
const at = (x, z) => { let b = null; for (const q of town.near(x, z)) if (!b || q.e < b.e) b = q; return b && sum.get(b.S.name); }, CAR = /^(car|van|rickshaw|pickup|truck|hiace|qingqi)$/;
for (const c of P.blocks.values()) {
  const Q = []; for (let i = 0; i < c.people.length; i += 9) Q.push([c.people[i + 1], c.people[i + 3]]);
  Q.forEach(([x, z], i) => { const o = at(x, z); if (!o) return; o.people++; if (!Q.some((q, j) => j !== i && Math.hypot(q[0] - x, q[1] - z) < 1.5)) o.alone++; }); for (const it of c.items) { const o = at(it.x, it.z); if (o) o[it.t === 'bike' ? 'bikes' : CAR.test(it.t) ? 'cars' : 'things']++; }
}
for (const [n, o] of sum) { const k = o.len / 10; console.log(n, Math.round(o.len) + ' m with shops on both sides. For 20 m of one side: bikes', (o.bikes / k).toFixed(1), 'cars', (o.cars / k).toFixed(2), 'people', (o.people / k).toFixed(1), 'things', (o.things / k).toFixed(1), '| shop fronts', Math.round((o.shops ?? 0) / o.len * 100) + ' %, plain houses', Math.round((o.plain ?? 0) / o.len * 100) + ' %, walls', Math.round((o.walls ?? 0) / o.len * 100) + ' % | alone', Math.round(o.alone / o.people * 100) + ' %'); }
const INK = { bike: '#e02020', car: '#2060e0', van: '#2060e0', rickshaw: '#2060e0', person: '#f0a000', door: '#90e090', plot: '#bbb', way: '#c0f0ff', front: '#ddb', wall: '#777' }, GROUND = /^(plot|way|front|door)$/, K = 26, HALF = 13;
for (const m of maps) {
  const [n, from, to] = m.split(/[:-]/).map(Number), S = all.streets[n], A = S.path.at(from), long = Math.hypot(A.dx, A.dz) || 1, W = (to - from) * K, H = HALF * 2 * K, put = ([x, z]) => [((x - A.x) * A.dx + (z - A.z) * A.dz) / long * K, H / 2 + ((z - A.z) * A.dx - (x - A.x) * A.dz) / long * K], text = P => P.map(p => put(p).map(v => v.toFixed(1)).join()).join(' '), g = [];
  const seen = w.claims.all.filter(c => c.tag !== 'gone' && c.y0 < A.y + 1.5 && c.y1 > A.y + .1 && c.poly.some(p => { const [x, y] = put(p); return x > 0 && x < W && y > 0 && y < H; })); for (const c of [...seen.filter(c => GROUND.test(c.tag)), ...seen.filter(c => !GROUND.test(c.tag))]) { const q = put(c.poly[0]); g.push(`<polygon points="${text(c.poly)}" fill="${INK[c.tag] ?? '#b060d0'}" fill-opacity=".75" stroke="#222" stroke-width=".7"/>` + (INK[c.tag] ? '' : `<text x="${q[0]}" y="${q[1]}" font-size="11">${c.tag}</text>`)); }
  for (const o of all.streets) if (o.path) for (const sg of [1, -1]) { const d = []; for (let s = 0; s <= o.path.length; s += 2) { const p = o.path.at(s), k = p.w / 2 * sg; if (Math.hypot(p.x - A.x, p.z - A.z) < to - from + 25) d.push([p.x + p.rx * k, p.z + p.rz * k]); } if (d.length > 1) g.push(`<polyline points="${text(d)}" fill="none" stroke="#000" stroke-width="2"/>`); }
  console.log(`SVG ${n}_${from} <svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}"><rect width="100%" height="100%" fill="#fff"/>${g.join('')}<text x="14" y="18" font-size="16" font-weight="bold">${S.name} ${from}-${to} m</text></svg>`);
}
process.exit(0);
