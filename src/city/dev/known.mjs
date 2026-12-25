// Saves what a quick start must know about the whole road before it is planned: where the known places stand, and the
// strips where people walk. Run it when the map or the placement changed. check.mjs fails when the file is out of date.
//   node src/city/dev/known.mjs [--draft=1]     with --draft it writes known.draft.js
import './drafts.mjs'; import { readFileSync, writeFileSync } from 'node:fs';
const root = new URL('../../../public/', import.meta.url), file = new URL(process.argv.some(a => a.startsWith('--draft')) ? '../known.draft.js' : '../known.js', import.meta.url);
/** the text of known.js for a full plan */
export const text = (w, route) => { const L = w.landmarks.map(l => ({ id: l.id, front: l.front, how: l.how, more: l.at ? { at: l.at, cost: l.cost, y: l.y, drop: l.drop } : {} })), S = w.strips(w.walks, w.plots, route).map(s => ({ side: s.side, s0: +s.s0.toFixed(1), s1: +s.s1.toFixed(1), busy: +s.busy.toFixed(2), kind: s.kind }));
  return `// Made by dev/known.mjs, do not edit: the places and the walking strips of the whole road.\nexport const PLACED = ${JSON.stringify(L)};\nexport const STRIPS = ${JSON.stringify(S)};\n`; };
export const saved = () => readFileSync(file, 'utf8');
if (process.argv[1]?.endsWith('known.mjs')) {
  globalThis.fetch = async p => { const b = readFileSync(new URL('.' + String(p).replace(/^.*?(?=\/(map|tex)\/)/, ''), root)); return { ok: true, headers: { get: () => 'application/json' }, json: async () => JSON.parse(b), arrayBuffer: async () => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) }; };
  globalThis.postMessage = d => { if (d.error) throw new Error(d.error); }; const W = await import('../worker.js'); globalThis.onmessage({ data: { base: '' } });
  const w = await W.inspect(), t = text(w, w.route); writeFileSync(file, t); console.log(w.landmarks.length, 'places,', JSON.stringify(t).length, 'letters');
}
