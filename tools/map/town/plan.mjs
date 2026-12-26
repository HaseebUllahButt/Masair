// The whole city in Node, with the town streets planned on top. Used by life.mjs and check_life.mjs.
import { readFileSync, writeFileSync, mkdirSync, readdirSync, renameSync } from 'node:fs';
import { createHash } from 'node:crypto'; import { homedir } from 'node:os'; import v8 from 'node:v8';
import { Town } from '../../../src/town/net.js';
import { planTown, outsideOf } from '../../../src/town/street-plan.js';
import { Claims } from '../../../src/city/claims.js';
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
// life.mjs keeps the claimed spaces of its plan, so that each part of check_life.mjs does not plan the town again. The file counts only
// while every source, every map file and every saved cell is the same, letter for letter. Otherwise the check plans as before.
const home = new URL('../../../', import.meta.url), CACHE = `${homedir()}/.cache/pindi-checks`, SAVED = () => `${CACHE}/town-plan-${createHash('sha256').update(home.pathname + TOWN).digest('hex').slice(0, 16)}.bin`;
export function stamp(cells = true) { const h = createHash('sha256').update(process.version); for (const dir of ['src/', 'public/map/', 'public/tex/city/', 'tools/map/town/']) for (const f of readdirSync(new URL(dir, home), { recursive: true, withFileTypes: true }).filter(f => f.isFile() && !/\.(png|webp|jpg|ktx2|md)$/.test(f.name) && !/check_life|\/dev$/.test(f.parentPath + '/' + f.name)).filter(f => cells || !f.parentPath.endsWith('/life')).map(f => f.parentPath + '/' + f.name).sort()) h.update(f.slice(home.pathname.length)).update(readFileSync(f)); return h.digest('hex'); }
/** before: stamp(false) from before the plan. An edit in the middle of the run: nothing is kept */
export function keep(P, before) { if (stamp(false) !== before) return console.log('a file changed during the run: the check plans again'); mkdirSync(CACHE, { recursive: true }); const f = SAVED(), all = P.claims.all.map(({ m, in: _, box, n, ...c }) => c); writeFileSync(f + process.pid, v8.serialize({ stamp: stamp(), all })); renameSync(f + process.pid, f); }
/** the plan of the last life.mjs, or null when anything has changed since */
export async function kept() {
  let d; try { d = v8.deserialize(readFileSync(SAVED())); } catch { return null; } if (d.stamp !== stamp()) return null;
  const W = await import('../../../src/city/worker.js'); globalThis.onmessage({ data: { base: '' } }); const w = await W.bare(), json = n => JSON.parse(read('/map/' + n + '.json')), town = new Town(json(TOWN + '/index'), w.route, async n => json(TOWN + '/' + n)); await town.need(town.index.cells);
  const claims = new Claims(); for (const { poly, y0, y1, tag, own, ...more } of d.all) Object.assign(claims.add(poly, y0, y1, tag, own), more); return { claims, w, town, outside: outsideOf(w.net, town) };
}
