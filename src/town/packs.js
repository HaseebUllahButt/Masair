// Maps beside the town: Islamabad has files of its own (public/map/isb, docs/ISB.md) in the form of the town, and they load only when the
// rider comes near. Its streets then join the same network (Town.add in net.js). There is no other page and no menu: one just rides there.
// The switch: ON = true since 27 December 2026, for the part from Faizabad to Zero Point and I-8 (isb-part.js). ?isb=0 keeps the map shut, ?isb=all opens every road for a test.
import { unpacking } from '../core/maps.js';
import { atOnce } from '../core/parts.js';
import { redBed } from './red.js';
import { BLUE, CUTS, LOOP, shut } from './isb-part.js';
const ON = true;
/** box: the streets of the map [x0, z0, x1, z1]. near: metres to it where the files load: before the city plans its houses there. The entry at Faizabad is on its edge */
export const PACKS = { isb: { box: [-2700, -14450, 2650, -6950], near: 2600 } };
export const FIRST = 1400; // metres: nearer than this no land is built before the map is there. The ground looks 1.3 km ahead
/** the maps that this ride may open. q: URLSearchParams of the page */
export const packsOf = q => ['1', 'all'].includes(q.get('isb') ?? (ON ? '1' : '0')) ? ['isb'] : [];
export const away = (name, p) => { const [x0, z0, x1, z1] = PACKS[name].box; return Math.hypot(Math.max(x0 - p.x, 0, p.x - x1), Math.max(z0 - p.z, 0, p.z - z1)); };

/** the land under the streets of a pack: the wide grid holds real heights only near Murree Road and the lake */
export async function addLand(land, name, load, bytes, run = atOnce) {
  if (land.packs?.has(name)) return; const [meta, buf] = await Promise.all([load(name + '/land'), bytes(name + '/land.bin')]), data = await run(unpacking(meta, buf));
  if (!land.packs?.has(name)) { (land.packs ??= new Set()).add(name); land.more({ ...meta, data }); }
}
/** puts a pack into the network. The page and each worker with a Town do this once. land: the heights, for whoever builds ground.
 *  slow: parts() of core/parts.js, when somebody rides: the land, the streets and what follows then come in different pictures */
export async function openPack(name, { town, land, load, bytes, slow }) {
  const all = name.endsWith('!'); if (all) name = name.slice(0, -1); // 'isb!': also the roads that are still closed (isb-part.js)
  const [index, red] = await Promise.all([load(name + '/index'), (all || BLUE) && name === 'isb' && load('isb/red'),
    land && addLand(land, name, load, bytes, slow?.run)]);
  if (red) town.red = redBed(red);
  if (LOOP) index.cuts = CUTS;
  await slow?.rest(); town.add(index, name, n => load(name + '/' + n), all ? null : (S, e) => shut(S, index, e)); await slow?.rest(); return index;
}

/** the page: which maps are there, and who has to know. off: `left` is empty, and every question ends at once */
export class Packs {
  constructor(names, all) { this.left = names; this.all = all ? '!' : ''; /* the workers open the same part */ this.open = null; this.jobs = new Map(); this.list = []; this.done = []; this.lost = 0; }
  /** f(name, index) for each map that opens, also for one that is open already */
  on(f) { this.list.push(f); for (const [n, i] of this.done) f(n, i); }
  /** loads what is near. A promise while something is on its way, or null */
  need(p) {
    if (!this.left.length) return null; let wait = null;
    for (const n of this.left) { if (away(n, p) > PACKS[n].near) continue; let j = this.jobs.get(n); if (!j) this.jobs.set(n, j = this.fetch(n)); wait = wait ? Promise.all([wait, j]) : j; } return wait;
  }
  async fetch(n) {
    for (let k = 0; ; k++) try { const i = await this.open(n); this.left = this.left.filter(o => o !== n); this.done.push([n, i]); for (const f of this.list) f(n, i); return; }
    catch (e) { console.error('map ' + n, e); if (k >= 5) { this.left = this.left.filter(o => o !== n); return; } await new Promise(f => setTimeout(f, 2000)); } // a lost download: again. Without the map the road stays as it was
  }
  /** the maps within reach of p that are not open yet, by name */
  near(p) { return this.left.filter(n => away(n, p) <= PACKS[n].near); }
  /** is a map so near that land built now would lack its streets? */
  soon(p) { return this.left.some(n => away(n, p) < FIRST); }
}
