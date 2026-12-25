import '../steady.js';
import { loadMap } from '../maps.js';
import { buildRoute } from '../route.js';
import { Net } from './net.js';
import { buildChunk } from './build.js';

let net, route, ids;
let ready;
async function init() {
  const [r, t, m, ix] = await Promise.all(['route', 'terrain', 'metro', 'index'].map(loadMap));
  route = buildRoute(r); net = new Net(route, t, m); ids = new Set(ix.chunks);
}
let line = Promise.resolve();
onmessage = ({ data: id }) => { line = line.then(() => make(id)).catch(e => postMessage({ id, error: String(e.stack ?? e) })); };
async function make(id) {
  await (ready ??= init()); const [cx, cz] = id.split('_').map(Number), near = [];
  for (let r = 0; r <= 1; r++) for (let i = -r; i <= r; i++) for (let j = -r; j <= r; j++) if (Math.max(Math.abs(i), Math.abs(j)) === r) near.push(`${cx + i}_${cz + j}`);
  const got = await Promise.all(near.filter(n => ids.has(n)).map(async n => { const c = await loadMap('chunks/' + n); net.addChunk(n, c.roads); return c; }));
  const o = buildChunk(id, net, got, route), move = [];
  for (const g of [o.road, o.hard]) if (g) for (const k in g) if (g[k]?.buffer) move.push(g[k].buffer);
  postMessage(o, move);
}
