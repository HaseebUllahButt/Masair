// Counts what hangs on the shop fronts of each town street: how many boards stand over each other above each metre of a front, how
// many boards have no shop below, and how many shop fronts have a yard wall before them. It draws every front from the saved plan.
//   node tools/map/town/boards.mjs [--street=Circular Road] [--list]   (--list: the worst fronts with their places)
import { readFileSync, readdirSync } from 'node:fs';
import { Town } from '../../../src/town/net.js';
import { kindOf, KINDS } from '../../../src/town/street-kinds.js';
import { unpack } from '../../../src/town/street-plan-file.js';
import { drawPlot } from '../../../src/city/building.js';
import { Mesh, Frame, openSheet } from '../../../src/city/mesh.js';
import { buildRoute } from '../../../src/core/route.js';
const root = new URL('../../../public/', import.meta.url), J = f => JSON.parse(readFileSync(new URL(f, root))), arg = Object.fromEntries(process.argv.slice(2).map(a => a.slice(2).split('=')).map(([k, v]) => [k, v ?? '1']));
const signs = openSheet(J('tex/city/sheet.json')), town = new Town(J('map/town/index.json'), buildRoute(J('map/route.json')), async n => J(`map/town/${n}.json`)); await town.need(town.index.cells);
// every sign picture passes here
let seen = []; const stamp = Frame.prototype.stamp; Frame.prototype.stamp = function (P, r, glow, back) { if (!back) seen.push(P); return stamp.call(this, P, r, glow, back); };
const near = (x, z) => { let b = null; for (const q of town.near(x, z)) if (!b || q.e < b.e) b = q; return b; }, rows = new Map(), worst = [], M = new Mesh(65536), name = k => Object.keys(KINDS).find(n => KINDS[n] === k);
for (const f of readdirSync(new URL('map/town/life/', root)).filter(f => !/index|sees/.test(f))) for (const [id, c] of Object.entries(J('map/town/life/' + f))) {
  const q = unpack(c, 'old');
  for (const p of q.plots) {
    if (arg.street && !p.E.some(e => { if (!e.street || e.hide > 2) return false; const n = near(e.a[0] + e.rx * e.len / 2 + e.nx * 2, e.a[1] + e.rz * e.len / 2 + e.nz * 2); return n && n.e < 15 && (n.S.name || '').startsWith(arg.street); })) continue;
    seen = []; M.n = M.t = M.quiet = M.small = M.off = 0; M.soft.length = M.tiny.length = M.lights.length = 0; M.ids.clear();
    drawPlot(M, p, { signs, land: () => p.base, toRoad: () => ({ x: 0, z: 1, d: 9, y: p.base }), zone: 'old' }, 0);
    for (const e of p.E) { if (!e.street || e.hide > 2) continue; const mx = e.a[0] + e.rx * e.len / 2 + e.nx * 2, mz = e.a[1] + e.rz * e.len / 2 + e.nz * 2, n = near(mx, mz); if (!n || n.e > 15) continue;
      const key = (n.S.name || '(no name)') + ' | ' + name(kindOf(n.S, n.s)); if (arg.street && !key.startsWith(arg.street)) continue; const r = rows.get(key) ?? rows.set(key, { fronts: 0, metres: 0, over: [0, 0, 0, 0, 0, 0], bare: 0, wall: 0, wide: 0 }).get(key);
      const shop = p.shopish && !e.yard, own = seen.map(P => { const u = P.map(v => (v[0] - e.a[0]) * e.rx + (v[2] - e.a[1]) * e.rz), d = P.map(v => (v[0] - e.a[0]) * e.nx + (v[2] - e.a[1]) * e.nz), y = P.map(v => v[1] - e.g); return { u0: Math.min(...u), u1: Math.max(...u), d: Math.max(...d), v0: Math.min(...y), v1: Math.max(...y) }; }).filter(b => b.d > -2 && b.d < 2.6 && b.u1 > .1 && b.u0 < e.len - .1 && b.u1 - b.u0 > .5);
      r.fronts++; if (!shop && own.length) r.bare++; if (q.back.some(o => o.k === 'w' && [.2, .5, .8].some(t => { const x = e.a[0] + e.rx * e.len * t - o.x, z = e.a[1] + e.rz * e.len * t - o.z, u = x * o.rx + z * o.rz, d = Math.abs(-x * o.rz + z * o.rx); return u > 0 && u < o.w && d < 9 && (x * e.nx + z * e.nz) < 0; }))) r.wall++;
      let most = 0; for (let u = .5; u < e.len; u++) { const L = own.filter(b => b.u0 < u && b.u1 > u && b.v1 - b.v0 > .3).sort((a, b) => a.v0 - b.v0), n = L.reduce((k, b, i) => k + (i && b.v0 < L[i - 1].v1 - .15 ? 0 : 1), 0); r.metres++; r.over[Math.min(5, n)]++; most = Math.max(most, n); }
      if (arg.list && (most > 2 || !shop && own.length)) worst.push([most, p.id, shop ? 'shop' : 'NO SHOP', n.S.id + '/' + Math.round(n.s), key, mx.toFixed(0) + ',' + mz.toFixed(0)]); } } }
const pc = (v, t) => String(Math.round(v / Math.max(1, t) * 100)).padStart(4); console.log('street | kind'.padEnd(44), 'fronts  boards over each metre: 0   1   2   3   4   5+ %   no shop   yard wall before');
for (const [k, r] of [...rows].sort((a, b) => b[1].metres - a[1].metres)) console.log(k.padEnd(44), String(r.fronts).padStart(6), ' '.repeat(22), r.over.map(v => pc(v, r.metres)).join(''), String(r.bare).padStart(10), String(r.wall).padStart(12));
for (const w of worst.sort((a, b) => b[0] - a[0]).slice(0, 40)) console.log(w.join('  '));
