// The signs that stand near the first start, as small sheets of their own: a first start loads only these before Ride.
//   pq cpu node tools/core/first_signs.mjs          make_signs.mjs calls it by itself; run it again when the houses near Saddar change
// It builds the houses round the start as the game does and looks which signs they hold. Then it writes src/city/first-signs.js
// (where each sign lies on the small and on the whole sheet) and the pictures first_letters and first_marks. The painted boards are
// not split: nearly all of them stand there.
// A sign that is missing here does no harm: the game then waits for the whole sheet before Ride (sheets.js).
import { readFileSync, writeFileSync } from 'node:fs'; import { execFileSync } from 'node:child_process';
const root = new URL('../../public/', import.meta.url), here = p => new URL('../../' + p, import.meta.url).pathname, json = p => JSON.parse(readFileSync(new URL(p, root)));
globalThis.fetch = async p => { const b = readFileSync(new URL('.' + String(p).replace(/^.*?(?=\/(map|tex)\/)/, ''), root)); return { ok: true, headers: { get: () => 'application/json' }, json: async () => JSON.parse(b), arrayBuffer: async () => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) }; };
const wait = new Map(); let n = 0; globalThis.postMessage = d => { const [ok, no] = wait.get(d.key); d.error ? no(new Error(d.error)) : ok(d); };
await import('../../src/city/worker.js'); const ask = q => new Promise((ok, no) => { q.key = ++n; wait.set(q.key, [ok, no]); globalThis.onmessage({ data: q }); }); globalThis.onmessage({ data: { base: '' } });
const { buildRoute } = await import('../../src/core/route.js'), { FIRST_R, NEAR, NEXT, SIGNS } = await import('../../src/city/desk.js'), { CELL } = await import('../../src/city/layout.js');
const route = buildRoute(json('map/route.json')), at = route.loop.at(route.toLoop('north', 160)), S = json('map/index.json').chunkSize ?? 256;
const plan = await ask({ kind: 'window', x: at.x, z: at.z, r: FIRST_R }), ids = new Set(), take = o => { for (const i of o.signs ?? []) ids.add(i); };
const box = (id, size) => { const [i, j] = id.split('_').map(v => (+v + .5) * size); return Math.hypot(Math.max(0, Math.abs(i - at.x) - size / 2), Math.max(0, Math.abs(j - at.z) - size / 2)); };
for (const low of [false, true]) { globalThis.onmessage({ data: { low } }); // a phone draws some houses in another way
for (const id of plan.cells) { const d = box(id, CELL); if (d < SIGNS + 10) take(await ask({ kind: 'cell', id, lod: 1 })); if (d < NEAR.at(-1) + NEXT + 30) take(await ask({ kind: 'cell', id, lod: 0 })); }
for (const id of plan.chunks) if (box(id, S) < SIGNS + 10) take(await ask({ kind: 'far', id })); }
for (const l of plan.spots) if (Math.hypot(l.cx - at.x, l.cz - at.z) - l.r < SIGNS + 10) for (const lod of [0, 1, 2]) take(await ask({ kind: 'place', id: l.id, lod }));
// one row after the other, the high ones first. Steps of 8, so that every size of the sheets can hold them
const { rects } = json('tex/city/sheet.json'), up = v => Math.ceil(v / 8) * 8; function pack(list, W) { let x = 0, y = 0, h = 0; const out = []; for (const r of list.sort((a, b) => b[3] - a[3] || b[2] - a[2])) { if (x + r[2] > W) { x = 0; y += h; h = 0; } out.push([r[0], r[1], r[2], r[3], x, y]); h = Math.max(h, up(r[3] + 4)); x += up(r[2] + 4); } return { w: W, h: y + h, list: out }; }
const mine = [...ids].sort((a, b) => a - b), once = new Map(mine.map(i => [rects[i].slice(0, 4).join(), rects[i]])), small = pack([...once.values()], 1024); // signs that differ only in colour share one picture
writeFileSync(here('src/city/first-signs.js'), `// Made by tools/core/first_signs.mjs, do not edit: the signs near the first start, and where they lie on the small sheets.
// list: [x, y, wide, high] on the whole sheet, then x, y on the small one (w x h). at: the place of the first start. ids: their numbers.
export const FIRST = ${JSON.stringify({ at: [+at.x.toFixed(1), +at.z.toFixed(1)], ids: mine, ...small })};\n`);
execFileSync('python3', ['-I', here('tools/core/first_signs.py'), here('public/tex')], { input: JSON.stringify(small) });
const names = ['city', 'low'].flatMap(d => ['letters', 'marks'].map(k => `${d}/first_${k}`)); execFileSync('python3', ['-I', here('tools/core/avif.py'), '-', here('public/tex'), '/tmp/pindi-first-avif.txt', ...names]);
execFileSync('python3', ['-I', here('tools/core/avif_again.py'), ...names.filter(n => n.startsWith('low/'))], { stdio: 'inherit' }); // a phone waits for these two
console.log(mine.length, 'signs near the first start,', once.size, 'pictures, sheet', small.w, 'x', small.h);
console.log(readFileSync('/tmp/pindi-first-avif.txt', 'utf8'));
process.exit(0);
