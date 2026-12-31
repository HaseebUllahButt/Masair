import '../steady.js';
import { loadMap, mapBytes, mapped } from '../maps.js';
import { buildRoute } from '../route.js';
import { Net } from './net.js';
import { buildChunk } from './build.js';
import { pieces, tilesApart } from './pieces.js';
import { keeper } from '../kept.js';
import { Town } from '../../town/net.js';
import { openPack } from '../../town/packs.js';

let net, route, ids, land; const kept = keeper('ground');
let ready;
async function init() {
  const [r, t, m, ix] = await Promise.all(['route', 'terrain', 'metro', 'index'].map(loadMap));
  land = t; route = buildRoute(r); net = new Net(route, t, m); ids = new Set(ix.chunks); net.town = new Town(await loadMap('town/index'), route, n => loadMap('town/' + n));
}
mapped.then(() => kept.empty(400)).then(none => { if (none) ready ??= init(); }); // a first visit: this worker prepares before the page asks for a piece
let line = Promise.resolve();
let more = ''; // the maps beside the town that are open: a kept piece from before does not know their streets
onmessage = ({ data: [id, keep, low, pack] }) => { if (pack) { line = line.then(async () => { await (ready ??= init()); await openPack(pack, { town: net.town, land, load: loadMap, bytes: mapBytes }); more += '+' + pack; }).catch(e => console.error('ground map', pack, e)); return; } line = line.then(() => answer(id, keep, low)).catch(e => postMessage({ id, error: String(e.stack ?? e) })); };
/** keep: a piece of the first place of the ride. It stays in the browser for the next start */
async function answer(id, keep, low) {
  let o = keep ? await kept.get(id + more, keep) : null; if (!o) { o = await make(id); if (keep) await kept.put(id + more, o, keep); }
  // The cache holds the original so a change of quality is safe.
  // Around Chandni Chowk the flyover and the shops hide most of each
  // 256 m tile. Give the visibility map smaller pieces on both roads.
  const [cx, cz] = id.split('_').map(Number);
  const chandni = cx >= -1 && cx <= 6 && cz >= -18 && cz <= -9;
  const raja = cx >= -7 && cx <= 1 && cz >= -9 && cz <= -2; // the narrow streets round Raja Bazaar and Liaquat Road: the same
  if (low || chandni || raja) {
    o.parts = [...pieces(o.road), ...pieces(o.hard)];
    for (const g of o.parts) g.box ??= boxOf(g);
    o.road = o.hard = null;
  }
  const own = (o.parts ?? [o.road, o.hard]).filter(Boolean).flatMap(tilesApart);
  if (own.some(g => g.tiles)) { o.parts = own; o.road = o.hard = null; for (const g of own) g.box ??= boxOf(g); }
  const move = []; for (const g of o.parts ?? [o.road, o.hard]) if (g) for (const k in g) if (g[k]?.buffer) move.push(g[k].buffer);
  postMessage(o, move);
}
async function make(id) {
  await (ready ??= init()); const [cx, cz] = id.split('_').map(Number), near = []; await land.need(cx * 256 - 600, cz * 256 - 600, cx * 256 + 856, cz * 256 + 856);
  for (let r = 0; r <= 1; r++) for (let i = -r; i <= r; i++) for (let j = -r; j <= r; j++) if (Math.max(Math.abs(i), Math.abs(j)) === r) near.push(`${cx + i}_${cz + j}`);
  const got = await Promise.all(near.filter(n => ids.has(n)).map(async n => { const c = await loadMap('chunks/' + n); net.addChunk(n, c.roads); return c; }));
  const M = 40, x = cx * 256, z = cz * 256; await net.town.need(net.town.within(x - M, z - M, x + 256 + M, z + 256 + M)); // the streets of the town that lie on this piece
  const o = buildChunk(id, net, got, route);
  for (const g of [o.road, o.hard]) if (g) g.box = boxOf(g);
  return o;
}
/** on its own, or the browser prepares all of make() for this loop */
function boxOf({ pos: p, at }) {
  // Positions are local. Include a small margin for rounding.
  let x0 = Infinity, y0 = x0, z0 = x0, x1 = -x0, y1 = x1, z1 = x1;
  for (let i = 0; i < p.length; i += 3) { const x = p[i], y = p[i + 1], z = p[i + 2]; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; if (z < z0) z0 = z; if (z > z1) z1 = z; }
  const min = [x0, y0, z0], max = [x1, y1, z1];
  for (let k = 0; k < 3; k++) { min[k] += at[k] - .01; max[k] += at[k] + .01; }
  return { min, max };
}
