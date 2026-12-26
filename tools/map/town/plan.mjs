// The whole city in Node, with the town streets planned on top. Used by life.mjs and check_life.mjs.
import { readFileSync } from 'node:fs';
import { Town } from '../../../src/town/net.js';
import { planTown } from '../../../src/town/street-plan.js';
const root = new URL('../../../public/', import.meta.url), read = p => readFileSync(new URL('.' + String(p).replace(/^.*?(?=\/(map|tex)\/)/, ''), root));
globalThis.fetch = async p => { const b = read(p); return { ok: true, headers: { get: () => 'application/json' }, json: async () => JSON.parse(b), arrayBuffer: async () => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) }; };
globalThis.postMessage = d => { if (d.error) throw new Error(d.error); };
/** the map of the town below public/map. TOWN=expansion/raja plans a map that is still off */
export const TOWN = process.env.TOWN ?? 'town';
export async function plan() {
  const W = await import('../../../src/city/worker.js'); globalThis.onmessage({ data: { base: '' } }); const w = await W.inspect(), json = n => JSON.parse(read('/map/' + n + '.json'));
  const town = new Town(json(TOWN + '/index'), w.route, async n => json(TOWN + '/' + n)); await town.need(town.index.cells);
  // real places whose street is not open yet: their ground stays free, as in city.mjs
  const { default: waiting } = await import('../../../src/landmarks/town/waiting.js'), { solidsOf, facing } = await import('../../../src/city/spots.js'), { rect } = await import('../../../src/city/claims.js');
  for (const m of waiting) { if (w.claims.all.some(c => c.own === m.id)) continue; const { rx, rz } = facing(m.at.heading), y = town.land(m.at.x, m.at.z, w.net.land(m.at.x, m.at.z)), add = (b, tag) => w.claims.add(rect(m.at.x, m.at.z, rx, rz, ...b.slice(0, 4)), y - 2, y + 24, tag, m.id); for (const s of solidsOf(m)) add(s.box, 'landmark'); for (const b of m.room ?? []) add(b, 'landmark room'); const all = [...solidsOf(m).map(s => s.box), ...(m.room ?? []), [-m.size[0] / 2, m.size[0] / 2, -m.size[1], 0]], side = (i, f) => f(...all.map(b => b[i])); add([side(0, Math.min) - .15, side(1, Math.max) + .15, side(2, Math.min) - .15, side(3, Math.max) + .15], 'landmark room'); } // and its whole outline
  return { ...planTown({ w, town, net: w.net, route: w.route, zoneOf: z => w.env(z).zone }), w, town };
}
