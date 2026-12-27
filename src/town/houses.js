// Puts the finished plan of the town streets (public/map/town/life, made by tools/map/town/life.mjs) into the 64 m blocks of the
// city, so houses, signs, lamps, bikes, people and falls work as on Murree Road. Runs in the worker of the city. Nothing is decided here.
import { CELL as BLOCK } from '../city/sizes.js';
import { cellOf } from './net.js';
import { unpack } from './street-plan-file.js';
const files = new Map(), also = new Set(); let index = null;
/** plain houses in the way of a map that opens on the ride (packs.js) */
// The pack replaces the loose crowns beside the outbound Faizabad ramp.
// Keep references only to affected lists if the city plans the ramp first.
const pending = [];
const ramp = o => o.k === 'c' && o.x > 1850 && o.x < 1935 && o.z > -7360 && o.z < -6990;
function woods(list) {
  if (!list?.some(ramp)) return;
  if (!also.size) pending.push(new WeakRef(list));
  else for (let i = list.length - 1; i >= 0; i--) if (ramp(list[i])) list.splice(i, 1);
}
export function dropToo(names) {
  for (const n of names) also.add(n);
  for (const ref of pending.splice(0)) woods(ref.deref());
}

/** w: a plan of the city ({ cells, behind, data }), round: { x, z, r }, load(name): a file of the map */
export async function addHouses(w, { x, z, r }, load, zoneOf) {
  index ??= load('town/life/index').then(o => ({ names: new Set(o.cells), drop: new Set(o.drop), far: new Set(o.far) }), e => { index = null; throw e; }); const { names, drop, far } = await index; for (const n of also) drop.add(n);
  // the plain houses behind Murree Road that a street now shows in full, or that stood in its way
  const keep = list => {
    const rest = list.filter(o => !drop.has(o.own));
    woods(rest);
    return rest;
  };
  for (const c of w.cells.values()) {
    if (c.back?.length) c.back = keep(c.back);
    if (c.plots.some(p => !c.town && drop.has(p.id))) c.plots = c.plots.filter(p => !drop.has(p.id));
  }
  for (const id in w.behind ?? {}) w.behind[id] = keep(w.behind[id]);
  for (const { d } of w.data ?? []) for (const b of d.buildings) if (far.has(b.id)) b.gone = true;
  const want = new Map(), near = v => [Math.floor((v - r) / BLOCK), Math.floor((v + r) / BLOCK)];
  if (r > 5000) for (const n of names) want.set(n, null); else { const [i0, i1] = near(x), [j0, j1] = near(z); for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) { const n = cellOf((i + .5) * BLOCK, (j + .5) * BLOCK); if (names.has(n)) want.set(n, null); } }
  await Promise.all([...want.keys()].map(async n => { if (!files.has(n)) { const p = load('town/life/' + n); files.set(n, p); p.catch(() => files.delete(n)); } want.set(n, await files.get(n)); }));
  for (const f of want.values()) for (const id in f) { if (r < 5000) { const [i, j] = id.split('_'), dx = (+i + .5) * BLOCK - x, dz = (+j + .5) * BLOCK - z; if (Math.hypot(dx, dz) > r + BLOCK) continue; }
    let c = w.cells.get(id); if (!c) w.cells.set(id, c = { plots: [], items: [], trees: [], people: [], wires: [], floor: [] }); if (c.town) continue; c.town = true; const q = unpack(f[id], zoneOf((+id.split('_')[1] + .5) * BLOCK)); for (const k in q) c[k] = (c[k] ?? []).concat(q[k]); }
}
