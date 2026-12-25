// The whole city in Node, with the town streets planned on top. Used by life.mjs and check_life.mjs.
import { readFileSync } from 'node:fs';
import { Town } from '../../../src/town/net.js';
import { planTown } from '../../../src/town/street-plan.js';
const root = new URL('../../../public/', import.meta.url), read = p => readFileSync(new URL('.' + String(p).replace(/^.*?(?=\/(map|tex)\/)/, ''), root));
globalThis.fetch = async p => { const b = read(p); return { ok: true, headers: { get: () => 'application/json' }, json: async () => JSON.parse(b), arrayBuffer: async () => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) }; };
globalThis.postMessage = d => { if (d.error) throw new Error(d.error); };
export async function plan() {
  const W = await import('../../../src/city/worker.js'); globalThis.onmessage({ data: { base: '' } }); const w = await W.inspect(), json = n => JSON.parse(read('/map/' + n + '.json'));
  const town = new Town(json('town/index'), w.route, async n => json('town/' + n)); await town.need(town.index.cells);
  return { ...planTown({ w, town, net: w.net, route: w.route, zoneOf: z => w.env(z).zone }), w, town };
}
