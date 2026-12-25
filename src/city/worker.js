// Builds the city off the main thread. Asked for a cell (64 m square) at a detail level, or a far chunk.
import { strips } from './strips.js';
import { Mesh } from './mesh.js';
import { farBuilding, drawPlot } from './building.js';
import { roadside, cables, drawItem } from './roadside.js';
import { makeLayout, CELL, FOOT, SPECIES } from './layout.js';
import { loadMap } from '../core/maps.js';
import { buildRoute } from '../core/route.js';
import { Roads, ROUTE } from './roads.js';

let stops, net, route, metro, ids, signs, chunkSize, world; const chunks = new Map();
// Files are named from the page, but in a built game this worker lives in assets/: the page says where it stands.
let here; const placed = new Promise(r => { here = r; }), raw = globalThis.fetch; let base = null; if (globalThis.location) globalThis.fetch = (u, o) => raw(new URL(u, base), o);
const ready = (async () => {
  await placed;
  const [r, t, k, ix] = await Promise.all(['route', 'terrain', 'metro', 'index'].map(loadMap));
  stops = await loadMap('stops').catch(() => []); route = buildRoute(r); net = new Roads(route, t, k); ids = new Set(ix.chunks); chunkSize = ix.chunkSize; metro = k;
  signs = await (await fetch((import.meta.env?.BASE_URL ?? '/') + 'tex/city/signs.json')).json();
})();
const zoneOf = z => z > 250 ? 'saddar' : z > -2500 ? 'old' : z > -3650 ? 'mid' : 'north';
function toRoad(x, z) { let b = 1e9, o = null; for (const l of net.route) { const q = near(l, x, z); if (q && q.d < b) { b = q.d; o = q; } } return o ?? { x: 0, z: 1, d: 1e9 }; }
function near(l, x, z) { const q = net.near(x, z, r => r === l); if (!q) return null; const dx = q.x - x, dz = q.z - z, d = Math.hypot(dx, dz) || 1; return { x: dx / d, z: dz / d, d, y: q.y }; }

/** nearest ridable carriageway edge and the way to it */
function edge(x, z) { const q = net.near(x, z, ROUTE); if (!q) return null; const dx = q.x - x, dz = q.z - z, d = Math.hypot(dx, dz) || 1; return { e: q.e, x: dx / d, z: dz / d }; }

/** buildings of a chunk with the centre and cell of each */
async function chunk(id) {
  if (!ids.has(id)) return null; if (chunks.has(id)) return chunks.get(id);
  const p = loadMap('chunks/' + id).then(d => { net.addChunk(id, d.roads); for (const b of d.buildings) { let x = 0, z = 0; for (const q of b.poly) { x += q[0]; z += q[1]; } b.x = x / b.poly.length; b.z = z / b.poly.length; b.shops ??= []; } return d; });
  chunks.set(id, p); return p;
}
const env = z => ({ signs, land: (x, y) => net.land(x, y), toRoad, zone: zoneOf(z) });
/** everything in the city, placed once for the whole road so that no two things meet */
async function layout() { if (world) return world; await ready; const data = []; for (const id of ids) data.push({ id, d: await chunk(id) }); net.seal(); return (world = makeLayout({ net, route, metro, data, zoneOf, toRoad, edge, stops })); }

async function cell(id, lod) {
  const w = await layout(), [i, j] = id.split('_').map(Number), x0 = i * CELL, z0 = j * CELL, c = w.cells.get(id), mesh = new Mesh(lod ? 8192 : 49152), e = env(z0 + CELL / 2); if (!c) return { g: null, at: [x0, 0, z0], n: 0, trees: new Float32Array(0), people: new Float32Array(0) };
  for (const p of c.plots) drawPlot(mesh, p, { ...e, zone: p.zone }, lod); roadside(mesh, c, lod, signs, net);
  return { g: mesh.done(x0, 0, z0), at: [x0, 0, z0], lights: lod ? mesh.lights : null, n: c.plots.length, trees: new Float32Array(c.trees), people: new Float32Array(c.people), verge: new Float32Array(c.verge ?? 0) };
}
async function far(id) {
  await layout(); const d = await chunk(id); if (!d) return { g: null }; const [i, j] = id.split('_').map(Number), x0 = i * chunkSize, z0 = j * chunkSize, mesh = new Mesh(16384), c = env(z0 + chunkSize / 2);
  for (const b of d.buildings) if (b.dist >= 75 && !b.gone) farBuilding(mesh, b, c); return { g: mesh.done(x0, 0, z0), at: [x0, 0, z0] };
}
/** the wires of the whole road, in pieces of about 500 m */
async function wires() { const w = await layout(), by = new Map(); for (const [id, c] of w.cells) { if (!c.wires.length) continue; const k = Math.floor(+id.split('_')[1] / 8); if (!by.has(k)) by.set(k, new Mesh(8192)); cables(by.get(k), c); } return { list: [...by].map(([k, m]) => ({ g: m.done(0, 0, k * 512), at: [0, 0, k * 512] })) }; }
async function plan() { const t = performance.now(), w = await layout(); return { cells: [...w.cells.keys()], chunks: [...ids], walks: w.walks, strips: strips(w.walks, w.plots, route), landmarks: w.landmarks, took: performance.now() - t }; }
/** for the overlap check: the layout itself, with the tools to draw one thing at a time */
export const inspect = async () => ({ ...(await layout()), net, route, signs, env, cables, drawItem, drawPlot, Mesh, FOOT, SPECIES });
let line = Promise.resolve();
globalThis.onmessage = ({ data: q }) => { if (q.base !== undefined) { base = q.base; here(); return; } line = line.then(async () => {
  await ready; const t = performance.now(), o = q.kind === 'plan' ? await plan() : q.kind === 'wires' ? await wires() : q.kind === 'far' ? await far(q.id) : await cell(q.id, q.lod); const move = [];
  if (o.g) for (const k in o.g) if (o.g[k]?.buffer) move.push(o.g[k].buffer); if (o.trees) move.push(o.trees.buffer, o.people.buffer); postMessage({ key: q.key, ms: performance.now() - t, ...o }, move);
}).catch(e => postMessage({ key: q.key, error: String(e.stack ?? e) })); };
