// The whole city in Node, with the town streets planned on top. Used by life.mjs and check_life.mjs.
import { readFileSync, mkdirSync, readdirSync } from 'node:fs';
import v8 from 'node:v8';
import { indexStreets } from './near.mjs';
import { home, digest, forget, modules } from './inputs.mjs';
import { cache, hash, save } from '../../checks/blocks.mjs';
import { Town } from '../../../src/town/net.js';
import { planTown, outsideOf } from '../../../src/town/street-plan.js';
import { Claims } from '../../../src/city/claims.js';
const root = new URL('../../../public/', import.meta.url), used = new Set(), read = p => { const f = String(p).replace(/^.*?(?=\/(map|tex)\/)/, ''); used.add('public' + f); return readFileSync(new URL('.' + f, root)); };
globalThis.fetch = async p => { const b = read(p); return { ok: true, headers: { get: () => 'application/json' }, json: async () => JSON.parse(b), arrayBuffer: async () => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) }; };
globalThis.postMessage = d => { if (d.error) throw new Error(d.error); };
const again = process.argv.includes('--all') || process.argv.includes('--full');
/** Numbers read from a file sit in lists of a slow kind, and the planner asks for these corners all the time. Makes each corner again, once: a house and the
 *  space it claims share their outline, and a wall shares its corner with the outline */
function renew(o) {
  const made = new Map(); for (const { poly } of o.claims) for (let i = 0; i < poly.length; i++) { const p = poly[i]; let q = made.get(p); if (!q) { made.set(p, q = [p[0], p[1]]); made.set(q, q); } poly[i] = q; }
  for (const p of new Set([...o.plots, ...[...o.cells.values()].flatMap(c => c.plots)])) for (const e of p.E ?? []) for (const k in e) { const q = Array.isArray(e[k]) && made.get(e[k]); if (q) e[k] = q; } return o;
}
/** The plan of the main road and all beside it, without the town. It takes longer than the town and changes seldom, so it is kept:
 *  as long as the code of the city and every file that this plan has read are the same. The roads and the land are made each time */
export async function city() {
  const code = hash(JSON.stringify([process.version, process.arch, 1, ...modules('src/city/worker.js').map(f => [f, digest(f)]), digest('package-lock.json')])), file = cache + '/city-' + code;
  const W = await import('../../../src/city/worker.js'); used.clear(); let had = null; if (!again) try {
    const { files, sum } = JSON.parse(readFileSync(file + '.json')); if (files.every(([f, h]) => digest(f) === h)) { const b = readFileSync(file + '.bin'); if (hash(b) === sum) { had = renew(v8.deserialize(b)); for (const [f] of files) used.add(f); } }
  } catch { /* nothing kept */ }
  globalThis.onmessage({ data: { base: '' } });
  if (had) { const w = await W.bare(), { strips } = await import('../../../src/city/strips.js'), { SPECIES } = await import('../../../src/city/sizes.js'), claims = new Claims(); for (const { poly, y0, y1, tag, own, ...more } of had.claims) Object.assign(claims.add(poly, y0, y1, tag, own), more); return { ...w, strips, SPECIES, ...had, claims }; }
  const w = await W.inspect(), made = {}; for (const k of ['cells', 'walks', 'wires', 'plots', 'landmarks', 'spots', 'dropped', 'lost', 'behind', 'data']) made[k] = w[k];
  try { const b = v8.serialize({ claims: w.claims.all.map(({ m, box, n, ...c }) => c), ...made }); mkdirSync(cache, { recursive: true }); save(file + '.bin', b); save(file + '.json', JSON.stringify({ files: [...used].sort().map(f => [f, digest(f)]), sum: hash(b) })); } catch (e) { console.error('The city plan is not kept:', e.message); }
  return w;
}
/** the map of the town below public/map. TOWN=expansion/raja plans a map that is still off */
export const TOWN = process.env.TOWN ?? 'town';
/** claims the ground of the places that wait for their street */
export async function reserve(w, town) {
  // real places whose street is not open yet: their ground stays free, as in city.mjs
  const { default: waiting } = await import('../../../src/landmarks/town/waiting.js'), { solidsOf, facing } = await import('../../../src/city/spots.js'), { rect } = await import('../../../src/city/claims.js');
  const owners = new Set(w.claims.all.map(c => c.own)); for (const m of waiting) { if (owners.has(m.id)) continue; owners.add(m.id); const { rx, rz } = facing(m.at.heading), y = town.land(m.at.x, m.at.z, w.net.land(m.at.x, m.at.z)), add = (b, tag) => w.claims.add(rect(m.at.x, m.at.z, rx, rz, ...b.slice(0, 4)), y - 2, y + 24, tag, m.id); for (const s of solidsOf(m)) add(s.box, 'landmark'); for (const b of m.room ?? []) add(b, 'landmark room'); const all = [...solidsOf(m).map(s => s.box), ...(m.room ?? []), [-m.size[0] / 2, m.size[0] / 2, -m.size[1], 0]], side = (i, f) => f(...all.map(b => b[i])); add([side(0, Math.min) - .15, side(1, Math.max) + .15, side(2, Math.min) - .15, side(3, Math.max) + .15], 'landmark room'); } // and its whole outline
}
export async function plan() {
  const w = await city(), json = n => JSON.parse(read('/map/' + n + '.json'));
  const town = new Town(json(TOWN + '/index'), w.route, async n => json(TOWN + '/' + n)); await town.need(town.index.cells); indexStreets(town);
  await reserve(w, town);
  return { ...planTown({ w, town, net: w.net, route: w.route, zoneOf: z => w.env(z).zone }), w, town };
}
// life.mjs keeps the claimed spaces of its plan, so that each part of check_life.mjs does not plan the town again. The file counts only
// while every source, every map file and every saved cell is the same, letter for letter. Otherwise the check plans as before.
const saved = key => cache + '/plan-' + key + '.bin';
const outputs = 'public/map/' + TOWN + '/life';
// Everything the plan can read. keep() looks after the run whether the list was complete
const data = f => /^public\/(map\/(?!isb\/|expansion\/|town\/)|tex\/city\/sheet)/.test(f) || f.startsWith('public/map/' + TOWN + '/') || f.startsWith('public/map/town/') && !f.startsWith('public/map/town/life/');
export function stamp(cells = true) {
  forget(); const files = ['package.json', 'package-lock.json', ...modules('tools/map/town/life.mjs', 'src/city/worker.js', 'src/landmarks/town/waiting.js')];
  for (const dir of ['public/map/', 'public/tex/city/']) for (const f of readdirSync(new URL(dir, home), { recursive: true, withFileTypes: true })) { const name = f.isFile() && f.parentPath.slice(home.pathname.length).replace(/\/?$/, '/') + f.name; if (name && !/\.(png|webp|jpg|ktx2|md)$/.test(name) && data(name) && (cells || !name.startsWith(outputs + '/'))) files.push(name); }
  return hash(JSON.stringify([process.version, process.arch, TOWN, files.sort().map(f => [f, digest(f)])]));
}
/** before: stamp(false) from before the plan. An edit in the middle of the run: nothing is kept */
export function keep(P, before, files, lines) {
  const other = [...used].filter(f => !data(f)); if (other.length) return console.log('files that stamp() does not know: ' + other.slice(0, 5));
  if (stamp(false) !== before) return console.log('a file changed during the run: the check plans again');
  mkdirSync(cache, { recursive: true });
  const all = P.claims.all.map(({ m, in: _, box, n, ...c }) => c);
  const bytes = v8.serialize({ all });
  // Store the generated bytes separately from the claims. Repeating life
  // (even in another checkout) needs no city worker or large object graph.
  const result = JSON.stringify({ files, lines, digest: hash(bytes), stamp: stamp() });
  save(saved(before), bytes);
  save(saved(before) + '.json', JSON.stringify([hash(before + result), result]));
}
export function previous(key) {
  try {
    const [sum, json] = JSON.parse(readFileSync(saved(key) + '.json'));
    if (sum === hash(key + json)) return JSON.parse(json);
  } catch { /* no complete run */ }
}
export async function kept(key = stamp(false)) {
  let d;
  try {
    const data = previous(key);
    if (!data || data.stamp !== stamp()) return null;
    const bytes = readFileSync(saved(key));
    if (hash(bytes) !== data.digest) return null;
    d = v8.deserialize(bytes);
  } catch { return null; }
  const W = await import('../../../src/city/worker.js'); globalThis.onmessage({ data: { base: '' } }); const w = await W.bare(), json = n => JSON.parse(read('/map/' + n + '.json')), town = new Town(json(TOWN + '/index'), w.route, async n => json(TOWN + '/' + n)); await town.need(town.index.cells); indexStreets(town);
  const claims = new Claims(); for (const { poly, y0, y1, tag, own, ...more } of d.all) Object.assign(claims.add(poly, y0, y1, tag, own), more); return { claims, w, town, outside: outsideOf(w.net, town) };
}
