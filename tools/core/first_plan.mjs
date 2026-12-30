// The plan of the streets round the first start, made ahead: src/city/first-plan.js says why. vite.config.js calls plan() for each build, so it always fits the game.
//   With --plan=2: the plan after it, for the next kilometre and a half. It loads when Ride is shown, so no computer plans in its first minute
//   node tools/core/first_plan.mjs            how large it is
//   node tools/core/first_plan.mjs --check    builds every house of the first start from the ready plan and from a new one, and compares them
import { readFileSync, rmSync, writeFileSync } from 'node:fs'; import { execFile } from 'node:child_process'; import { brotliCompressSync } from 'node:zlib'; import v8 from 'node:v8';
const here = new URL('../../', import.meta.url), me = new URL(import.meta.url).pathname;
/** the city worker, run in node */
async function start(plan) {
  globalThis.fetch = async p => { const b = readFileSync(new URL('public' + String(p).replace(/^.*?(?=\/(map|tex)\/)/, ''), here)); return { ok: true, headers: { get: () => 'application/json' }, json: async () => JSON.parse(b), arrayBuffer: async () => b.buffer.slice(b.byteOffset, b.byteOffset + b.length) }; };
  const wait = new Map(); let n = 0; globalThis.postMessage = d => { const [ok, no] = wait.get(d.key); d.error ? no(new Error(d.error)) : ok(d); };
  const W = await import('../../src/city/worker.js'), ask = q => new Promise((ok, no) => { q.key = ++n; wait.set(q.key, [ok, no]); globalThis.onmessage({ data: q }); }); globalThis.onmessage({ data: { base: '' } });
  const { buildRoute } = await import('../../src/core/route.js'), { FIRST_R, SECOND } = await import('../../src/city/desk.js'), route = buildRoute(JSON.parse(readFileSync(new URL('public/map/route.json', here)))), at = route.loop.at(route.toLoop('north', 160) + (plan === 2 ? SECOND.on : 0));
  return { W, ask, at, first: { kind: 'window', x: at.x, z: at.z, r: plan === 2 ? SECOND.r : FIRST_R } };
}
async function make(n) {
  const { W, ask, first, at } = await start(n), { packPlan, drawnPlace } = await import('../../src/city/first-plan.js'), o = await ask(first), w = W.lastPlan, raw = id => JSON.parse(readFileSync(new URL(`public/map/chunks/${id}.json`, here))).buildings;
  const cells = o.cells.map(id => { const c = w.cells.get(id); return [id, { ...c, back: c.back?.filter(b => !(b.k === 'g' && b.gone)) }]; }), behind = {}, changed = {};
  for (const id of o.chunks) { if (w.behind[id]) behind[id] = w.behind[id]; const was = raw(id); changed[id] = w.data.find(d => d.id === id).d.buildings.map((b, i) => { const c = {}; for (const k in b) if (!['x', 'z'].includes(k) && JSON.stringify(b[k]) !== JSON.stringify(was[i][k] ?? (k === 'shops' ? [] : undefined))) c[k] = b[k]; return Object.keys(c).length ? c : 0; }); }
  // Keep the street ahead and the blocks around both sides of the rider.
  // ID order matters for wires. The check joins both parts in the old order.
  const near = [], later = [], order = [];
  const { CELL } = await import('../../src/city/sizes.js');
  for (const pair of cells) {
    const [i,j] = pair[0].split('_').map(Number);
    const dx = (i+.5)*CELL-at.x, dz = (j+.5)*CELL-at.z;
    const forward = dx*at.dx + dz*at.dz, side = Math.abs(dx*at.rx + dz*at.rz);
    if (n === 1 && Math.hypot(dx,dz) > 135 && (forward < -55 || side > 100 + forward*.55 || forward > 390)) {
      order.push(1); later.push(pair);
    } else { order.push(0); near.push(pair); }
  }
  return { at: [first.x, first.z, first.r], ...(later.length ? { later: packPlan(later), order } : {}),
    plan: packPlan({ cells:near, landmarks: w.landmarks, spots: w.spots.map(drawnPlace), behind, changed, strips: o.strips }) };
}
/** as text, from a process of its own: the build goes on meanwhile */
export const plan = (n = 1) => new Promise((ok, no) => execFile(process.execPath, [me, '--print', '--plan=' + n], { maxBuffer: 1e8 }, (e, out) => e ? no(e) : ok(out)));
/** every answer round the first start */
async function answers(given, n) {
  const { W, ask, first } = await start(n), out = {}; if (given) { W.setFirst(JSON.parse(given)); first.first = n; } const o = await ask(first); out.window = { ...o, spots: o.spots.map((await import('../../src/city/first-plan.js')).drawnPlace), cost: 0, key: 0, ms: 0, given: 0 };
  const few = l => n === 2 ? l.filter((_, i) => i % 4 === 0) : l; // the second plan is large: every fourth block tells enough
  for (const low of n === 2 ? [false] : [false, true]) { globalThis.onmessage({ data: { low } }); const add = async q => { out[`${low} ${q.kind} ${q.id} ${q.lod}`] = { ...await ask(q), key: 0, ms: 0 }; }; for (const id of few(o.cells)) for (const lod of [0, 1]) await add({ kind: 'cell', id, lod }); for (const id of few(o.chunks)) await add({ kind: 'far', id }); for (const s of few(o.spots)) if (Math.hypot(s.cx - first.x, s.cz - first.z) < first.r) for (const lod of [0, 1, 2]) await add({ kind: 'place', id: s.id, lod }); }
  return out;
}
const which = process.argv.includes('--plan=2') ? 2 : 1;
if (process.argv[1] === me) {
  if (process.argv.includes('--print')) { process.stdout.write(JSON.stringify(await make(which)), () => process.exit(0)); }
  else if (process.argv.includes('--answers')) { const [, , , from, to] = process.argv; writeFileSync(to, v8.serialize(await answers(from === 'new' ? null : readFileSync(from, 'utf8'), which))); process.exit(0); }
  else {
    const text = await plan(which); console.log(which === 2 ? 'second plan' : 'first plan', (text.length / 1e3).toFixed(0), 'kB, packed', (brotliCompressSync(text).length / 1e3).toFixed(1), 'kB');
    if (process.argv.includes('--check')) {
      const T = new URL('node_modules/.cache/pindi-plan-check-', here).pathname + which + '-' + process.pid, /* some 100 MB: not in the memory of the computer */ clean = () => { for (const f of [T, T + '-a', T + '-b']) rmSync(f, { force: true }); }, run = (from, to) => new Promise((ok, no) => execFile(process.execPath, [me, '--answers', from, to, '--plan=' + which], (e, a, b) => e ? no(Error(b)) : ok(v8.deserialize(readFileSync(to))))); writeFileSync(T, text);
      const [a, b] = await Promise.all([run('new', T + '-a'), run(T, T + '-b')]).catch(e => { clean(); throw e; }); let bad = 0, far = 0, n = 0;
      const same = (x, y, at) => { if (typeof x === 'number' && typeof y === 'number') { const d = Math.abs(x - y); n++; if (d > (Number.isInteger(x) ? 1 : .01)) { if (bad++ < 12) console.log('other number', at, x, y); } else far = Math.max(far, d); return; } if (x === undefined && y === null || x === null && y === undefined) return; if (typeof x !== typeof y || x === null || y === null || typeof x !== 'object') { if (x !== y && bad++ < 12) console.log('other', at, x, y); return; }
        const kx = Object.keys(x).filter(k => x[k] !== undefined), ky = Object.keys(y).filter(k => y[k] !== undefined && y[k] !== null || x[k] !== undefined); if (kx.length !== ky.length && bad++ < 12) console.log('other size', at, kx.length, ky.length); for (const k of kx) same(x[k], y[k], at + '.' + k); };
      // the short lists for far away (SLIM, src/city/mesh.js) come from the full list, which must be equal. A part exactly at a limit may be in one of them only: their lengths may differ by 1 %
      for (const k in a) { const p = a[k]?.g, q = b[k]?.g; if (!p?.slim || !q?.slim) continue; p.slim.forEach((l, i) => { for (const j of [1, 2]) if (Math.abs(l[j] - (q.slim[i]?.[j] ?? 1e9)) > Math.max(60, l[j] * .01) && bad++ < 12) console.log('other short list', k, i, l, q.slim[i]); }); for (const g of [p, q]) { g.idx = g.idx.subarray(0, g.all); delete g.slim; } }
      same(a, b, ''); console.log(Object.keys(a).length, 'answers,', n, 'numbers, the largest difference', far.toFixed(5), bad ? bad + ' ARE OTHERS' : 'ALL THE SAME'); clean(); process.exit(bad ? 1 : 0);
    }
  }
}
