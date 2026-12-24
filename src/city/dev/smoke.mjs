// Builds every cell and far chunk without a browser: finds errors, counts triangles. node src/city/dev/smoke.mjs [cells to try]
import { readFileSync } from 'node:fs';
const root = new URL('../../../public/', import.meta.url); globalThis.fetch = async p => { const b = readFileSync(new URL('.' + p.replace(/^.*?(?=\/(map|tex)\/)/, ''), root)); return { ok: true, headers: { get: () => 'application/json' }, json: async () => JSON.parse(b), arrayBuffer: async () => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) }; };
const wait = new Map(); let k = 0; globalThis.postMessage = d => wait.get(d.key)(d); await import('../worker.js'); const ask = q => new Promise(r => { q.key = ++k; wait.set(q.key, r); globalThis.onmessage({ data: q }); });
const plan = await ask({ kind: 'plan' }); if (plan.error) throw new Error(plan.error); console.log(plan.cells.length, 'cells', plan.chunks.length, 'chunks');
const sum = [[], [], []], ms = [[], [], []], errs = new Set(); let trees = 0, far = 0, bytes = [0, 0, 0]; const step = Math.max(1, Math.round(plan.cells.length / (+process.argv[2] || 1e9)));
const take = (o, l) => { if (o.error) { errs.add(o.error.split('\n').slice(0, 3).join(' | ')); return; } sum[l].push(o.g ? o.g.idx.length / 3 : 0); ms[l].push(o.ms); if (o.g) { for (const a in o.g) bytes[l] += o.g[a].byteLength ?? 0; for (const v of o.g.pos) if (!Number.isFinite(v)) { errs.add('NaN position'); break; } } };
for (let i = 0; i < plan.cells.length; i += step) for (const lod of [0, 1]) { const o = await ask({ kind: 'cell', id: plan.cells[i], lod }); take(o, lod); if (lod && o.trees) trees += o.trees.length / 7; }
for (const id of plan.chunks) take(await ask({ kind: 'far', id }), 2);
const st = a => { a.sort((x, y) => x - y); return `n ${a.length} mid ${a[a.length >> 1] | 0} p95 ${a[a.length * .95 | 0] | 0} max ${a[a.length - 1] | 0} sum ${a.reduce((x, y) => x + y, 0) | 0}`; };
['near cell', 'mid cell', 'far chunk'].forEach((n, i) => console.log(n, 'triangles', st(sum[i]), '| ms', st(ms[i]), '| MB', (bytes[i] / 1e6).toFixed(1))); console.log('trees', trees); for (const e of errs) console.log('ERROR', e); process.exit(errs.size ? 1 : 0);
