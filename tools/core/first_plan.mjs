// The plan of the streets round the first start, made ahead: src/city/first-plan.js says why. vite.config.js calls plan() for each build, so it always fits the game.
//   node tools/core/first_plan.mjs            how large it is
//   node tools/core/first_plan.mjs --check    builds every house of the first start from the ready plan and from a new one, and compares them
import { readFileSync, rmSync, writeFileSync } from 'node:fs'; import { execFile } from 'node:child_process'; import { brotliCompressSync } from 'node:zlib'; import { tmpdir } from 'node:os'; import v8 from 'node:v8';
const here = new URL('../../', import.meta.url), me = new URL(import.meta.url).pathname;
/** the city worker, run in node */
async function start() {
  globalThis.fetch = async p => { const b = readFileSync(new URL('public' + String(p).replace(/^.*?(?=\/(map|tex)\/)/, ''), here)); return { ok: true, headers: { get: () => 'application/json' }, json: async () => JSON.parse(b), arrayBuffer: async () => b.buffer.slice(b.byteOffset, b.byteOffset + b.length) }; };
  const wait = new Map(); let n = 0; globalThis.postMessage = d => { const [ok, no] = wait.get(d.key); d.error ? no(new Error(d.error)) : ok(d); };
  const W = await import('../../src/city/worker.js'), ask = q => new Promise((ok, no) => { q.key = ++n; wait.set(q.key, [ok, no]); globalThis.onmessage({ data: q }); }); globalThis.onmessage({ data: { base: '' } });
  const { buildRoute } = await import('../../src/core/route.js'), { FIRST_R } = await import('../../src/city/desk.js'), route = buildRoute(JSON.parse(readFileSync(new URL('public/map/route.json', here)))), at = route.loop.at(route.toLoop('north', 160));
  return { W, ask, first: { kind: 'window', x: at.x, z: at.z, r: FIRST_R } };
}
async function make() {
  const { W, ask, first } = await start(), { packPlan } = await import('../../src/city/first-plan.js'), o = await ask(first), w = W.lastPlan, raw = id => JSON.parse(readFileSync(new URL(`public/map/chunks/${id}.json`, here))).buildings;
  const cells = o.cells.map(id => { const c = w.cells.get(id); return [id, { ...c, back: c.back?.filter(b => !(b.k === 'g' && b.gone)) }]; }), behind = {}, changed = {};
  for (const id of o.chunks) { if (w.behind[id]) behind[id] = w.behind[id]; const was = raw(id); changed[id] = w.data.find(d => d.id === id).d.buildings.map((b, i) => { const c = {}; for (const k in b) if (!['x', 'z'].includes(k) && JSON.stringify(b[k]) !== JSON.stringify(was[i][k] ?? (k === 'shops' ? [] : undefined))) c[k] = b[k]; return Object.keys(c).length ? c : 0; }); }
  return { at: [first.x, first.z, first.r], plan: packPlan({ cells, landmarks: w.landmarks, spots: w.spots, behind, changed, strips: o.strips }) };
}
/** as text, from a process of its own: the build goes on meanwhile */
export const plan = () => new Promise((ok, no) => execFile(process.execPath, [me, '--print'], { maxBuffer: 1e8 }, (e, out) => e ? no(e) : ok(out)));
/** every answer round the first start */
async function answers(given) {
  const { W, ask, first } = await start(), out = {}; if (given) { W.setFirst(JSON.parse(given)); first.first = true; } const o = await ask(first); out.window = { ...o, cost: 0, key: 0, ms: 0, given: 0 };
  for (const low of [false, true]) { globalThis.onmessage({ data: { low } }); const add = async q => { out[`${low} ${q.kind} ${q.id} ${q.lod}`] = { ...await ask(q), key: 0, ms: 0 }; }; for (const id of o.cells) for (const lod of [0, 1]) await add({ kind: 'cell', id, lod }); for (const id of o.chunks) await add({ kind: 'far', id }); for (const s of o.spots) if (Math.hypot(s.cx - first.x, s.cz - first.z) < first.r) for (const lod of [0, 1, 2]) await add({ kind: 'place', id: s.id, lod }); }
  return out;
}
if (process.argv[1] === me) {
  if (process.argv.includes('--print')) { process.stdout.write(JSON.stringify(await make()), () => process.exit(0)); }
  else if (process.argv.includes('--answers')) { const [, , , from, to] = process.argv; writeFileSync(to, v8.serialize(await answers(from === 'new' ? null : readFileSync(from, 'utf8')))); process.exit(0); }
  else {
    const text = await plan(); console.log('first plan', (text.length / 1e3).toFixed(0), 'kB, packed', (brotliCompressSync(text).length / 1e3).toFixed(1), 'kB');
    if (process.argv.includes('--check')) {
      const T = tmpdir() + '/pindi-first-plan-' + process.pid, run = (from, to) => new Promise((ok, no) => execFile(process.execPath, [me, '--answers', from, to], (e, a, b) => e ? no(Error(b)) : ok(v8.deserialize(readFileSync(to))))); writeFileSync(T, text);
      const [a, b] = await Promise.all([run('new', T + '-a'), run(T, T + '-b')]); let bad = 0, far = 0, n = 0;
      const same = (x, y, at) => { if (typeof x === 'number' && typeof y === 'number') { const d = Math.abs(x - y); n++; if (d > (Number.isInteger(x) ? 1 : .01)) { if (bad++ < 12) console.log('other number', at, x, y); } else far = Math.max(far, d); return; } if (x === undefined && y === null || x === null && y === undefined) return; if (typeof x !== typeof y || x === null || y === null || typeof x !== 'object') { if (x !== y && bad++ < 12) console.log('other', at, x, y); return; }
        const kx = Object.keys(x).filter(k => x[k] !== undefined), ky = Object.keys(y).filter(k => y[k] !== undefined && y[k] !== null || x[k] !== undefined); if (kx.length !== ky.length && bad++ < 12) console.log('other size', at, kx.length, ky.length); for (const k of kx) same(x[k], y[k], at + '.' + k); };
      same(a, b, ''); console.log(Object.keys(a).length, 'answers,', n, 'numbers, the largest difference', far.toFixed(5), bad ? bad + ' ARE OTHERS' : 'ALL THE SAME'); for (const f of [T, T + '-a', T + '-b']) rmSync(f, { force: true }); process.exit(bad ? 1 : 0);
    }
  }
}
