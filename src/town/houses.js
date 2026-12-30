// Puts the finished plan of the town streets (public/map/town/life, made by tools/map/town/life.mjs) into the 64 m blocks of the
// city, so houses, signs, lamps, bikes, people and falls work as on Murree Road. Runs in the worker of the city. Nothing is decided here.
import { CELL as BLOCK } from '../city/sizes.js';
import { cellOf } from './net.js';
import { unpack } from './street-plan-file.js';
const within = (polys, x, z) => polys.some(P => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if (P[i][1] > z !== P[j][1] > z && x < (P[j][0] - P[i][0]) * (z - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0]) c = !c; return c; });
const files = new Map(), also = new Set(); let index = null;
// In I-8 the pack replaces these four long background blocks with houses
// on the local ground. Keep earlier lists until the pack opens too.
const haroon = new Set(['f1405.5_-7773','f1418_-7752','f1440_-7719','f1453_-7699']);
const pending = [];
// The two generated houses on the bend cover trees in the overhead view.
const falseHouse = o => o.k === 'h' && (
    (Math.abs(o.x-1863.66) < 2 && Math.abs(o.z+7369.53) < 2) ||
    (Math.abs(o.x-1883.90) < 2 && Math.abs(o.z+7391.46) < 2));
// On the other side of the interchange the return ramp runs between
// an open loop and a wood. Remove the whole generated row, including its
// walls and the detailed plots that draw their own roofs and water tanks.
const replaced = o => {
  if (o.k === 'f') return haroon.has(o.own);
  if (o.k === 'c' && o.x > 1850 && o.x < 1935 && o.z > -7360 && o.z < -6990) return true;
  if (o.x < 1900 || o.x > 2130 || o.z < -7470 || o.z > -7350) return false;
  const centre = -7394 + .14*(o.x-1980) + .3*Math.min(0,o.x-1950);
  return o.z < centre+32 && o.z > centre-58 && ['h','w','p','g','c'].includes(o.k);
};

// The power poles and cable ends can share a point, or arrive separately
// in saved cells. The destination lies outside each source box.
const ends = [];
function movePole(o) {
  if (o?.t !== 'pole') return;
  const a = Math.abs(o.x-1892.22) < .5 && Math.abs(o.z+6979.91) < .5;
  const b = Math.abs(o.x-1897.03) < .5 && Math.abs(o.z+7007.28) < .5;
  if (!a && !b) return;
  if (!also.size) ends.push(new WeakRef(o));
  else Object.assign(o, a ? { x:1889.9, y:14.21, z:-6979.91 } : { x:1894.8, y:14.18, z:-7005.7 });
}
function woods(list) {
  if (!list?.some(replaced)) return;
  if (!also.size) pending.push(new WeakRef(list));
  else for (let i = list.length - 1; i >= 0; i--) if (replaced(list[i])) list.splice(i, 1);
}
export function dropToo(names) {
  for (const n of names) also.add(n);
  if (names.length) for (const id of haroon) also.add(id);
  for (const ref of ends.splice(0)) movePole(ref.deref());
  for (const ref of pending.splice(0)) woods(ref.deref());
}

/** w: a plan of the city ({ cells, behind, data }), round: { x, z, r }, load(name): a file of the map */
export async function addHouses(w, { x, z, r }, load, zoneOf) {
  index ??= load('town/life/index').then(o => ({ names: new Set(o.cells), drop: new Set(o.drop), far: new Set(o.far), show: new Set(o.show) }), e => { index = null; throw e; }); const { names, drop, far, show } = await index; for (const n of also) drop.add(n);
  // the plain houses behind Murree Road that a street now shows in full, or that stood in its way
  const keep = list => {
    const rest = list.filter(o => !drop.has(o.own) && !falseHouse(o));
    woods(rest);
    return rest;
  };
  // a wall that such a house covered is seen now: the town may have nothing in its place
  const out = []; for (const c of w.cells.values()) if (!c.town) for (const p of c.plots) if (drop.has(p.id)) out.push(p.poly);
  if (out.length) for (const c of w.cells.values()) if (!c.town) for (const p of c.plots) if (!drop.has(p.id)) for (const e of p.E ?? []) if (e.hide > 0 && [.06, .3, .5, .7, .94].some(t => within(out, e.a[0] + e.rx * e.len * t + e.nx * .4, e.a[1] + e.rz * e.len * t + e.nz * .4))) { if (e.hide > 2 && e !== p.main) e.street = false; /* a plain back wall, no new shop front */ e.hide = 0; }
  for (const [id, c] of w.cells) {
    if (id === '29_-110') for (const p of c.items) movePole(p);
    for (const wire of c.wires ?? []) {
      movePole(wire.a);
      movePole(wire.b);
    }
    if (c.back?.length) c.back = keep(c.back);
    if (c.plots.some(p => !c.town && drop.has(p.id))) c.plots = c.plots.filter(p => !drop.has(p.id));
  }
  for (const id in w.behind ?? {}) w.behind[id] = keep(w.behind[id]);
  for (const { d } of w.data ?? []) for (const b of d.buildings) if (far.has(b.id)) b.gone = true; else if (show.has(b.id)) b.gone = false; // a town street shows it
  const want = new Map(), near = v => [Math.floor((v - r) / BLOCK), Math.floor((v + r) / BLOCK)];
  if (r > 5000) for (const n of names) want.set(n, null); else { const [i0, i1] = near(x), [j0, j1] = near(z); for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) { const n = cellOf((i + .5) * BLOCK, (j + .5) * BLOCK); if (names.has(n)) want.set(n, null); } }
  await Promise.all([...want.keys()].map(async n => { if (!files.has(n)) { const p = load('town/life/' + n); files.set(n, p); p.catch(() => files.delete(n)); } want.set(n, await files.get(n)); }));
  for (const f of want.values()) for (const id in f) { if (r < 5000) { const [i, j] = id.split('_'), dx = (+i + .5) * BLOCK - x, dz = (+j + .5) * BLOCK - z; if (Math.hypot(dx, dz) > r + BLOCK) continue; }
    let c = w.cells.get(id); if (!c) w.cells.set(id, c = { plots: [], items: [], trees: [], people: [], wires: [], floor: [] }); if (c.town) continue; c.town = true; const q = unpack(f[id], zoneOf((+id.split('_')[1] + .5) * BLOCK)); for (const k in q) c[k] = (c[k] ?? []).concat(q[k]); }
}
