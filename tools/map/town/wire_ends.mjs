// Finds the wires that end in the air, over the lanes and from the masts to the houses: draws the houses at both ends and measures the way from the end to the nearest drawn wall.
// An end lies up to 0.55 m inside its wall, and the wires of the tower at Fowara Chowk hang on its mast: both are right.
//   node tools/map/town/wire_ends.mjs [--least=0.6]
import { readFileSync, readdirSync } from 'node:fs';
import { plan, kept, stamp, TOWN } from './plan.mjs';
import { unpack } from '../../../src/town/street-plan-file.js';
import { bounds } from '../../../src/city/claims.js';
let all = 0; const least = +(process.argv.find(a => a.startsWith('--least='))?.slice(8) ?? .6), P = await kept(stamp(false)) ?? await plan(), { w } = P, { env, drawPlot, Mesh } = w;
const dir = new URL(`../../../public/map/${TOWN}/life/`, import.meta.url), plots = [], ends = [], masts = [], onMast = [], cell = new Map(), key = (x, z) => Math.floor(x / 16) + '_' + Math.floor(z / 16);
const add = (p, e) => { const b = bounds(p.poly), o = { p, e }; plots.push(o); for (let X = Math.floor((b[0] - 1) / 16); X <= Math.floor((b[1] + 1) / 16); X++) for (let Z = Math.floor((b[2] - 1) / 16); Z <= Math.floor((b[3] + 1) / 16); Z++) { const k = X + '_' + Z; if (!cell.has(k)) cell.set(k, []); cell.get(k).push(o); } };
const wire = c => { for (const q of c.items ?? []) if (/pole|transfo/.test(q.t)) masts.push(q);
  for (const q of c.wires ?? []) { all++; if (Array.isArray(q.to)) { if (q.a?.t === 'eye') ends.push([q.seed, q.a.x, q.a.y, q.a.z]); ends.push([q.seed, ...q.to]); } for (const p of [q.a, q.b]) if (p && p.t !== 'eye') onMast.push([q.seed, p.x, p.y, p.z]); } };
for (const f of readdirSync(dir).filter(f => !/index|sees/.test(f)).sort()) { const J = JSON.parse(readFileSync(new URL(f, dir))); for (const id in J) { const e = env((+id.split('_')[1] + .5) * 64), c = unpack(J[id], e.zone); for (const p of c.plots) add(p, e);
  wire(c); } }
for (const [id, c] of w.cells ?? []) if (!c.town) { wire(c); for (const p of c.plots ?? []) if (!p.gone) add(p, env((+id.split('_')[1] + .5) * 64)); } // Murree Road and all beside it
// the nearest point of one triangle, by its three sides and its face
const near = (M, X, Y, Z) => { let best = 1e9; const g = i => [M.pos[i * 3] - X, M.pos[i * 3 + 1] - Y, M.pos[i * 3 + 2] - Z], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  for (let t = 0; t < M.t; t += 3) { const A = g(M.idx[t]), B = g(M.idx[t + 1]), C = g(M.idx[t + 2]); let out = false; for (let k = 0; k < 3; k++) if (Math.min(A[k], B[k], C[k]) > 2 || Math.max(A[k], B[k], C[k]) < -2) out = true; if (out) continue;
    for (const [p, q] of [[A, B], [B, C], [C, A]]) { const d = sub(q, p), l = dot(d, d) || 1e-9, s = Math.max(0, Math.min(1, -dot(p, d) / l)), r = [p[0] + d[0] * s, p[1] + d[1] * s, p[2] + d[2] * s]; best = Math.min(best, Math.hypot(...r)); }
    const u = sub(B, A), v = sub(C, A), n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...n); if (l < 1e-9) continue; const h = dot(A, n) / l; if (Math.abs(h) >= best) continue; const r = [n[0] * h / l, n[1] * h / l, n[2] * h / l], uu = dot(u, u), uv = dot(u, v), vv = dot(v, v), o = sub(r, A), ou = dot(o, u), ov = dot(o, v), D = uu * vv - uv * uv, s = (vv * ou - uv * ov) / D, q = (uu * ov - uv * ou) / D; if (s >= 0 && q >= 0 && s + q <= 1) best = Math.abs(h); }
  return best; };
const M = new Mesh(16384), todo = new Map(); ends.forEach((q, i) => { q.d = 9; for (const o of cell.get(key(q[1], q[3])) ?? []) { const b = o.b ??= bounds(o.p.poly); if (q[1] < b[0] - 1 || q[1] > b[1] + 1 || q[3] < b[2] - 1 || q[3] > b[3] + 1) continue; if (!todo.has(o)) todo.set(o, []); todo.get(o).push(q); } });
if (!M.idx) throw Error('the mesh has no index list: ' + Object.keys(M));
for (const [o, L] of todo) { M.n = M.t = M.quiet = M.small = M.off = 0; M.soft.length = M.tiny.length = M.lights.length = 0; M.ids.clear(); drawPlot(M, o.p, { ...o.e, zone: o.p.zone }, 0); for (const q of L) { const d = near(M, q[1], q[2], q[3]); if (d < q.d) { q.d = d; q.own = o.p.id; } } }
const street = new Map([...readFileSync(new URL('../../../docs/STREET-PROOF.md', import.meta.url), 'utf8').matchAll(/^\| (\d+) \| ([^|]+) \|/gm)].map(q => [q[1], q[2]])), name = q => { const n = /st(\d+)[LR]/.exec(q[0])?.[1]; return n == null ? '' : (street.get(n) ?? 'street') + ' ' + n; }; // the number of a street and its name
const lost = onMast.filter(q => !masts.some(p => Math.hypot(p.x - q[1], p.z - q[3]) < .1)), meets = q => masts.some(p => Math.hypot(p.x - q[1], p.z - q[3]) < 1.3) || ends.some(p => p !== q && p[0] !== q[0] && Math.hypot(p[1] - q[1], p[2] - q[2], p[3] - q[3]) < .9) /* a bundle that goes on at a mast or at the next bundle */, bad = [...ends.filter(q => q.d > least && !q[0].startsWith('chowk') && !meets(q)), ...lost].sort((a, b) => (b.d ?? 99) - (a.d ?? 99));
console.log(all, 'wires,', ends.length, 'ends at walls,', bad.length, 'ends in the air');
for (const q of bad.slice(0, 60)) console.log(q[0], q.slice(1, 4).map(v => v.toFixed(1)).join(' '), q.own ? `nearest wall ${q.d.toFixed(2)} ${q.own}` : q.d == null ? 'no mast there' : 'no house near', name(q));
process.exit(bad.length ? 1 : 0);
