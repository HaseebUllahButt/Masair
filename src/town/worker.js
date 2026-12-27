// Builds the ground of the town cells away from the pictures: one question is the name of a cell, the answer its shapes.
import '../core/steady.js';
import { loadMap } from '../core/maps.js';
import { buildRoute } from '../core/route.js';
import { Blocks } from '../core/ground/net.js';
import { Town, CELL, CM } from './net.js';
import { openPack } from './packs.js';
import { buildCell } from './ground.js';

let ready; const S = 256;
async function init() { const [r, index, ix] = await Promise.all(['route', 'town/index', 'index'].map(loadMap)); return { ids: new Set(ix.chunks), town: new Town(index, buildRoute(r), n => loadMap('town/' + n)) }; }
/** what stands round a cell takes light from the ground */
export async function make(name, { town, ids }) {
  const [i, j] = name.slice(name.indexOf(':') + 1).split('_').map(Number), x0 = i * CELL, z0 = j * CELL, M = 45, names = town.within(x0 - M, z0 - M, x0 + CELL + M, z0 + CELL + M).filter(n => n !== name); await town.need([name, ...names]);
  const near = [name, ...names].map(n => town.cells.get(n)), houses = near.flatMap(c => c.plots.map(p => ({ poly: p[0].map(([x, z]) => [x * CM, z * CM]), base: town.height(p[0][0][0] * CM, p[0][0][1] * CM) ?? -1e3, h: p[5] * 3.3 })));
  const chunks = []; for (let a = Math.floor((x0 - M) / S); a <= Math.floor((x0 + CELL + M) / S); a++) for (let b = Math.floor((z0 - M) / S); b <= Math.floor((z0 + CELL + M) / S); b++) if (ids.has(`${a}_${b}`)) chunks.push(loadMap(`chunks/${a}_${b}`));
  for (const c of await Promise.all(chunks)) for (const b of c.buildings) if (Number.isFinite(b.base)) houses.push(b); const blocks = new Blocks(x0, z0, CELL, M, houses); return buildCell(town, near, (x, y, z) => blocks.sky(x, y, z));
}
let line = Promise.resolve();
if (typeof WorkerGlobalScope !== 'undefined') onmessage = ({ data: name }) => { line = line.then(async () => {
  if (name.pack) return void await openPack(name.pack, { town: (await (ready ??= init())).town, load: loadMap });
  const o = await make(name, await (ready ??= init().catch(e => { ready = null; throw e; }))), move = []; for (const g of [o.road, o.hard]) if (g) for (const k in g) if (g[k]?.buffer) move.push(g[k].buffer); postMessage({ name, ...o }, move);
}).catch(e => postMessage({ name, error: String(e.stack ?? e) })); };
