// Builds the city off the main thread. Asked for a cell (64 m square) at a detail level, or a far chunk.
import { Mesh, Frame, dice } from './mesh.js';
import { building, inside } from './building.js';
import * as P from './props.js';
import { roadside, CELL } from './roadside.js';
import { loadMap } from '../core/maps.js';
import { buildRoute } from '../core/route.js';
import { Net } from '../core/ground/net.js';

let net, route, ids, signs, chunkSize; const chunks = new Map(), metroPts = [];
// Files are named from the page, but in a built game this worker lives in assets/: the page says where it stands.
let here; const placed = new Promise(r => { here = r; }), raw = globalThis.fetch; let base = null; if (globalThis.location) globalThis.fetch = (u, o) => raw(new URL(u, base), o);
const ready = (async () => {
  await placed;
  const [r, t, k, ix] = await Promise.all(['route', 'terrain', 'metro', 'index'].map(loadMap));
  route = buildRoute(r); net = new Net(route, t, k); ids = new Set(ix.chunks); chunkSize = ix.chunkSize; metroPts.push(...k.stations);
  signs = await (await fetch((import.meta.env?.BASE_URL ?? '/') + 'tex/city/signs.json')).json();
})();
const zoneOf = z => z > 250 ? 'saddar' : z > -2500 ? 'old' : z > -3650 ? 'mid' : 'north';
function toRoad(x, z) { let b = 1e9, o = null; for (const l of net.route) { const q = near(l, x, z); if (q && q.d < b) { b = q.d; o = q; } } return o ?? { x: 0, z: 1, d: 1e9 }; }
function near(l, x, z) { const q = net.near(x, z, r => r === l); if (!q) return null; const dx = q.x - x, dz = q.z - z, d = Math.hypot(dx, dz) || 1; return { x: dx / d, z: dz / d, d, y: q.y }; }

/** nearest ridable carriageway edge and the way to it */
function edge(x, z) { const q = net.near(x, z, r => r.route); if (!q) return null; const dx = q.x - x, dz = q.z - z, d = Math.hypot(dx, dz) || 1; return { e: q.e, x: dx / d, z: dz / d }; }

/** buildings of a chunk with the centre and cell of each */
async function chunk(id) {
  if (!ids.has(id)) return null; if (chunks.has(id)) return chunks.get(id);
  const p = loadMap('chunks/' + id).then(d => { net.addChunk(id, d.roads); for (const b of d.buildings) { let x = 0, z = 0; for (const q of b.poly) { x += q[0]; z += q[1]; } b.x = x / b.poly.length; b.z = z / b.poly.length; b.shops ??= []; const cl = (v, c) => Math.min((+c + 1) * chunkSize - .01, Math.max(+c * chunkSize, v)), [cx, cz] = id.split('_'); b.cell = Math.floor(cl(b.x, cx) / CELL) + '_' + Math.floor(cl(b.z, cz) / CELL); } return d; });
  chunks.set(id, p); return p;
}
const around = async (x, z) => { const cx = Math.floor(x / chunkSize), cz = Math.floor(z / chunkSize), out = []; for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) out.push(chunk(`${cx + i}_${cz + j}`)); return (await Promise.all(out)).filter(Boolean); };
const env = z => ({ signs, land: (x, y) => net.land(x, y), toRoad, edge, zone: zoneOf(z) });

async function cell(id, lod) {
  const [i, j] = id.split('_').map(Number), x0 = i * CELL, z0 = j * CELL, near = await around(x0 + CELL / 2, z0 + CELL / 2), mesh = new Mesh(lod ? 8192 : 65536), c = env(z0 + CELL / 2), extra = {};
  const own = `${Math.floor((x0 + 1) / chunkSize)}_${Math.floor((z0 + 1) / chunkSize)}`, d = await chunk(own); let n = 0;
  if (d) for (const b of d.buildings) if (b.cell === id && b.dist < 75) { building(mesh, b, c, lod); n++; }
  const blocks = near.flatMap(q => q.buildings).filter(b => Math.abs(b.x - x0 - CELL / 2) < 90 && Math.abs(b.z - z0 - CELL / 2) < 90), free = (x, z, r = .6) => { for (const b of blocks) for (const [a, e] of [[0, 0], [r, 0], [-r, 0], [0, r], [0, -r]]) if (inside(b.poly, x + a, z + e)) return false; return true; };
  roadside({ mesh, lod, x0, z0, net, route, zone: c.zone, free, stations: metroPts, points: near.flatMap(q => q.points), dice, Frame, P, extra, signs, inside, areas: near.flatMap(q => q.areas).filter(a => a.poly && /park|garden|grass|cemet|wood|forest/.test(a.kind)) });
  return { g: mesh.done(x0, 0, z0), at: [x0, 0, z0], n, ...extra };
}
async function far(id) {
  const d = await chunk(id); if (!d) return { g: null }; const [i, j] = id.split('_').map(Number), x0 = i * chunkSize, z0 = j * chunkSize, mesh = new Mesh(16384), c = env(z0 + chunkSize / 2);
  await around(x0 + 1, z0 + 1); for (const b of d.buildings) if (b.dist >= 75) building(mesh, b, c, 2); return { g: mesh.done(x0, 0, z0), at: [x0, 0, z0] };
}
/** all cells that hold a front row building or part of the road */
async function plan() {
  await ready; const set = new Set(); for (const P of [route.north, route.south]) for (let s = 0; s < P.length; s += 12) { const p = P.at(s); for (const o of [-14, 0, 14]) set.add(Math.floor((p.x + p.rx * o) / CELL) + '_' + Math.floor((p.z + p.rz * o) / CELL)); }
  await Promise.all([...ids].map(async id => { for (const b of (await chunk(id)).buildings) if (b.dist < 75) set.add(b.cell); })); return { cells: [...set], chunks: [...ids] };
}
let line = Promise.resolve();
globalThis.onmessage = ({ data: q }) => { if (q.base !== undefined) { base = q.base; here(); return; } line = line.then(async () => {
  await ready; const t = performance.now(), o = q.kind === 'plan' ? await plan() : q.kind === 'far' ? await far(q.id) : await cell(q.id, q.lod); const move = [];
  if (o.g) for (const k in o.g) if (o.g[k]?.buffer) move.push(o.g[k].buffer); if (o.trees) move.push(o.trees.buffer); postMessage({ key: q.key, ms: performance.now() - t, ...o }, move);
}).catch(e => postMessage({ key: q.key, error: String(e.stack ?? e) })); };
