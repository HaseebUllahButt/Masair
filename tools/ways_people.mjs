// Nothing of the city may stand on a second way or on its links: people, things, trees, houses.
//   pq cpu node tools/ways_people.mjs
import { readFileSync } from 'node:fs';
const root = new URL('../public/', import.meta.url); globalThis.fetch = async p => { const b = readFileSync(new URL('.' + String(p).replace(/^.*?(?=\/(map|tex)\/)/, ''), root)); return { ok: true, headers: { get: () => 'application/json' }, json: async () => JSON.parse(b), arrayBuffer: async () => b.buffer.slice(b.byteOffset, b.byteOffset + b.length) }; };
globalThis.postMessage = d => { if (d.error) throw new Error(d.error); };
const W = await import('../src/city/worker.js'); globalThis.onmessage({ data: { base: '' } }); const w = await W.inspect(), { route, FOOT } = w;
const n = { people: 0, things: 0, trees: 0, houses: 0 }, near = { people: 0, things: 0 }, bad = [];
const test = (kind, x, z, room, name) => { for (const way of route.ways) { const q = way.path.nearest(x, z); if (q.s < .5 || q.s > way.path.length - .5) continue; const p = way.path.at(q.s, {}), e = Math.abs((x - p.x) * p.rx + (z - p.z) * p.rz) - p.w / 2; if (e < 12 && kind in near) near[kind]++; if (e < room) { n[kind]++; bad.push(`${kind} ${name} on ${way.id} ${q.s.toFixed(0)} m, ${(-e).toFixed(2)} m inside the kerb`); } } };
for (const c of w.cells.values()) {
  for (let i = 0; i < c.people.length; i += 9) test('people', c.people[i + 1], c.people[i + 3], .2, 'pose ' + c.people[i + 5]);
  for (const it of c.items) test('things', it.x, it.z, .1, it.t);
  for (let i = 0; i < c.trees.length; i += 7) test('trees', c.trees[i + 1], c.trees[i + 3], .15, c.trees[i]);
  for (const p of c.plots) for (const q of p.poly) test('houses', q[0], q[1], .1, p.id);
}
console.log(bad.slice(0, 30).join('\n')); console.log('on the second ways:', JSON.stringify(n), 'within 12 m of them:', JSON.stringify(near)); process.exit(bad.length ? 1 : 0);
