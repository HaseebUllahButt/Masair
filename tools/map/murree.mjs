// Plans Murree Road as the game does and says which fronts of src/town/real-murree.js stand, how much of their width is left, and which names of shops.json hang nowhere.
//   pq cpu node tools/map/murree.mjs        about half a minute
import { loadCity } from '../../src/city/dev/city-inputs.mjs';
import { MURREE, idOf } from '../../src/town/real-murree.js';
const { w } = await loadCity(), all = new Map(); for (const c of w.cells.values()) for (const p of c.plots ?? []) all.set(p.id, p);
let bad = 0; for (const r of MURREE) { const p = all.get(idOf(r)), e = p?.main; if (!e) { bad++; console.log('LEFT OUT', idOf(r)); continue; }
  const cut = e.len < r.w * .9, hidden = (e.hide ?? 0) > 1; if (cut || hidden) bad++;
  console.log(String(r.s).padEnd(6), r.name.padEnd(20), 'front', e.len.toFixed(1), 'of', r.w, 'm', 'floors', p.levels, 'room before it', (e.dg ?? 0).toFixed(1), cut ? 'CUT' : '', hidden ? 'HIDDEN ' + e.hide.toFixed(1) : ''); }
const near = [...all.values()].filter(p => !p.real && p.E.some(e => e.street) && MURREE.some(r => { const m = p.poly[0], q = all.get(idOf(r))?.poly[0]; return q && Math.hypot(m[0] - q[0], m[1] - q[1]) < 22; }));
console.log('made-up houses beside them:', near.map(p => p.id + ' ' + p.levels).join(', ') || 'none'); console.log('shops without a front:', (w.lost ?? []).map(s => s.name).join(', ') || 'none'); process.exit(bad ? 1 : 0);
