// Builds the city off the main thread. Asked for a cell (64 m square) at a detail level, or a far chunk.
import '../core/steady.js';
import { strips } from './strips.js';
import { Mesh, openSheet, dice } from './mesh.js';
import { farBuilding, drawPlot } from './building.js';
import { roadside, cables, drawItem } from './roadside.js';
import { drawSides, drawFar, loadBacks } from './sides.js';
import { makeLayout, PARKED, CELL, FOOT, SPECIES, MARGIN } from './layout.js';
import { loadMap } from '../core/maps.js';
import { allTrees } from './tree-shapes.js';
import { PLACED, STRIPS } from './known.js';
import { SPOTS } from '../landmarks/index.js';
import { PlaceFrame, mat, L } from './placekit.js';
import { buildRoute } from '../core/route.js';
import { keeper } from '../core/kept.js';
import { Roads, ROUTE } from './roads.js';

let stops, shops, net, route, metro, ids, signs, chunkSize, world; const chunks = new Map();
// Files are named from the page, but in a built game this worker lives in assets/: the page says where it stands.
let low = false; // low = a phone: the far houses have no backs
let here; const placed = new Promise(r => { here = r; }), raw = globalThis.fetch; let base = null; if (globalThis.location) globalThis.fetch = (u, o) => raw(new URL(u, base), o);
const ready = (async () => {
  await placed;
  const [r, t, k, ix] = await Promise.all([...['route', 'terrain', 'metro', 'index'].map(loadMap), loadBacks(loadMap).catch(e => console.warn('no far roofs', e.message))]);
  stops = await loadMap('stops').catch(() => []); shops = (await loadMap('shops')).shops; route = buildRoute(r); net = new Roads(route, t, k); ids = new Set(ix.chunks); chunkSize = ix.chunkSize; metro = k;
  signs = openSheet(await (await fetch((import.meta.env?.BASE_URL ?? '/') + 'tex/city/sheet.json')).json());
})();
const zoneOf = z => z > 250 ? 'saddar' : z > -2500 ? 'old' : z > -3650 ? 'mid' : 'north';
function toRoad(x, z) { let b = 1e9, o = null; for (const l of net.route) { const q = near(l, x, z); if (q && q.d < b) { b = q.d; o = q; } } return o ?? { x: 0, z: 1, d: 1e9 }; }
function near(l, x, z) { const q = net.line(l, x, z); if (!q) return null; const dx = q.x - x, dz = q.z - z, d = Math.hypot(dx, dz) || 1; return { x: dx / d, z: dz / d, d, y: q.y }; }

/** nearest ridable carriageway edge and the way to it */
function edge(x, z) { const q = net.near(x, z, ROUTE); if (!q) return null; const dx = q.x - x, dz = q.z - z, d = Math.hypot(dx, dz) || 1; return { e: q.e, x: dx / d, z: dz / d }; }

/** buildings of a chunk with the centre and cell of each */
async function chunk(id) {
  if (!ids.has(id)) return null; if (chunks.has(id)) return chunks.get(id);
  const p = loadMap('chunks/' + id).then(d => { net.addChunk(id, d.roads); for (const b of d.buildings) { let x = 0, z = 0; for (const q of b.poly) { x += q[0]; z += q[1]; } b.x = x / b.poly.length; b.z = z / b.poly.length; b.shops ??= []; } return d; });
  chunks.set(id, p); p.catch(() => chunks.delete(id)); return p;
}
const env = z => ({ signs, land: (x, y) => net.land(x, y), toRoad, zone: zoneOf(z) });
/** everything in the city, placed once for the whole road so that no two things meet */
async function layout(known = null) { if (world) return world; await ready; return (world = await planned(null, known)); }
async function planned(win, known) {
  const list = [...ids].filter(id => !win || dist(id, win) < win.r), data = (await Promise.all(list.map(id => loadMap('chunks/' + id)))).map((d, i) => ({ id: list[i], d })); for (const { id, d } of data) await chunk(id, d); net.seal();
  // planning writes into the buildings, and the next window needs them untouched
  if (win) for (const q of data) q.d = { ...q.d, buildings: q.d.buildings.map(b => ({ ...b, shops: b.shops.map(s => ({ ...s })) })) };
  return { ...makeLayout({ net, route, metro, data, zoneOf, toRoad, edge, stops, win, known, spots: SPOTS, shops }), data };
}
const middle = (id, S) => id.split('_').map(v => (+v + .5) * S), dist = (id, p, S = chunkSize) => { const [x, z] = middle(id, S); return Math.hypot(Math.max(0, Math.abs(x - p.x) - S / 2), Math.max(0, Math.abs(z - p.z) - S / 2)); };
/** plans the road round one place and adds the inner part to the city. What already stands there stays */
let parts = null; const blocks = new Map();
async function window_({ x, z, r }) {
  await ready; const t = performance.now(); parts ??= { cells: new Map() }; world = parts; const w = await planned({ x, z, r: r + MARGIN }, PLACED); parts.spots ??= w.spots; const cells = [], chunks_ = [], fresh = new Map();
  for (const [id, c] of w.cells) { const [a, b] = middle(id, CELL); if (Math.hypot(a - x, b - z) > r || parts.cells.has(id)) continue; parts.cells.set(id, c); fresh.set(id, c); cells.push(id); }
  for (const { id, d } of w.data) { const [a, b] = middle(id, chunkSize); if (blocks.has(id) || Math.hypot(Math.abs(a - x) + chunkSize / 2, Math.abs(b - z) + chunkSize / 2) > r + MARGIN - 40) continue; blocks.set(id, d.buildings); if (w.behind[id]) (parts.behind ??= {})[id] = w.behind[id]; chunks_.push(id); }
  return { cells, chunks: chunks_, strips: STRIPS, landmarks: w.landmarks, spots: w.spots, wires: hang(fresh), cost: performance.now() - t }; 
}

async function cell(id, lod) {
  const w = await layout(PLACED), [i, j] = id.split('_').map(Number), x0 = i * CELL, z0 = j * CELL, c = w.cells.get(id), mesh = new Mesh(lod ? 8192 : 49152), e = env(z0 + CELL / 2); if (!c) return { g: null, at: [x0, 0, z0], n: 0, trees: new Float32Array(0), people: new Float32Array(0) };
  for (const p of c.plots) drawPlot(mesh, p, { ...e, zone: p.zone }, lod); roadside(mesh, c, lod, signs, net); if (c.back?.length) drawSides(mesh, c, lod, { ...e, net, low });
  return { g: mesh.done(x0, 0, z0), at: [x0, 0, z0], signs: [...mesh.ids], lights: lod ? mesh.lights : null, n: c.plots.length, trees: new Float32Array(c.trees), people: new Float32Array(c.people), parked: standing(c), verge: new Float32Array(c.verge ?? 0) };
}
/** the parked vehicles of a cell: place, way of the nose, sort, and a number that picks model and paint */
const standing = c => new Float32Array(c.items.filter(i => PARKED.includes(i.t)).flatMap(i => [i.x, i.y, i.z, i.rx, i.rz, PARKED.indexOf(i.t), dice(i.t + i.seed)() * 1e6 | 0]));
/** one modelled landmark in one of its three forms, on a plain base where the ground falls away */
export function drawPlace(m, l, lod, signs) {
  const mesh = new Mesh(8192), own = {}; for (const k in m.signs ?? {}) own[k] = { ...m.signs[k], rect: signs.rects[signs.places?.[m.id + ':' + k]] }; const F = new PlaceFrame(mesh, l.x, l.y, l.z, l.rx, l.rz, own); F.land = (x, z) => net.land(x, z);
  if (l.base && lod < 2) for (const [a, b, c, d] of l.solids) F.box(a, b, -l.base, .01, c, d, mat(L.CONCRETE, 0xb0a798), 'u', .9, .6); m[['near', 'middle', 'far'][lod]](F); return mesh;
}
async function place(id, lod) { if (!parts) await layout(PLACED); const l = (parts ?? world).spots.find(q => q.id === id), m = SPOTS.find(q => q.id === id); const mesh = drawPlace(m, l, lod, signs); return { g: mesh.done(l.x, 0, l.z), at: [l.x, 0, l.z], signs: [...mesh.ids] }; }
async function far(id) {
  if (!parts) await layout(PLACED); const d = blocks.has(id) ? { buildings: blocks.get(id) } : await chunk(id); if (!d) return { g: null }; const [i, j] = id.split('_').map(Number), x0 = i * chunkSize, z0 = j * chunkSize, mesh = new Mesh(16384), c = env(z0 + chunkSize / 2);
  for (const b of d.buildings) if (b.dist >= 75 && !b.gone) farBuilding(mesh, b, low ? { ...c, front: true } : c); const more = (parts ?? world).behind?.[id]; if (more?.length) drawFar(mesh, more, { ...c, net, low }); return { g: mesh.done(x0, 0, z0), at: [x0, 0, z0], signs: [...mesh.ids] };
}
/** the wires of the whole road, in pieces of about 500 m */
const wires = async () => ({ list: hang((await layout(PLACED)).cells) });
function hang(cells) { const by = new Map(); for (const [id, c] of cells) { if (!c.wires.length) continue; const k = Math.floor(+id.split('_')[1] / 8); if (!by.has(k)) by.set(k, new Mesh(8192)); cables(by.get(k), c); } return [...by].map(([k, m]) => ({ g: m.done(0, 0, k * 512), at: [0, 0, k * 512] })); }
async function plan() { const t = performance.now(), w = await layout(PLACED); return { cells: [...w.cells.keys()], chunks: [...ids], walks: w.walks, strips: STRIPS, landmarks: w.landmarks, spots: w.spots, took: performance.now() - t }; }
/** for the overlap check: the layout itself, with the tools to draw one thing at a time */
export const planWindow = window_, world_ = () => parts.cells, inspect = async () => ({ ...(await layout()), strips, net, route, signs, env, cables, drawItem, drawPlot, drawSides, Mesh, FOOT, SPECIES });
// The blocks of the first place stay in the browser for the next start (q.keep). When the plan itself came from there,
// it is made later, as soon as a block is asked for that nobody kept.
const kept = keeper('city'), named = q => `${low ? 'low ' : ''}${q.kind} ${q.id ?? [q.x, q.z, q.r].map(v => v?.toFixed(2))} ${q.lod ?? ''}`; let owed = null;
/** q is a question of the page; the answer holds lists that are sent away, not copied */
async function answer(q) {
  let o = q.keep ? await kept.get(named(q), q.keep) : null; if (o && q.kind === 'window') owed = q; if (o) return o;
  await ready; if (owed) { await window_(owed); owed = null; } // still owed when the connection breaks here
  o = q.kind === 'plan' ? await plan() : q.kind === 'window' ? await window_(q) : q.kind === 'wires' ? await wires() : q.kind === 'far' ? await far(q.id) : q.kind === 'place' ? await place(q.id, q.lod) : await cell(q.id, q.lod); if (q.keep) await kept.put(named(q), o, q.keep); return o;
}
// At the start the page is busy for long moments and cannot ask. So the worker goes on by itself after the first plan: it builds the
// houses round the start in the order in which the page will ask (wants() in index.js), and has the answers ready.
const made = new Map(), gap = (id, S, p) => { const [x, z] = middle(id, S), dx = x - p.x, dz = z - p.z; return Math.hypot(Math.max(0, Math.abs(dx) - S / 2), Math.max(0, Math.abs(dz) - S / 2)) * (1.25 + .35 * dz / (Math.hypot(dx, dz) || 1)); }; let soon = [], open = 0, bell = null;
async function foresee(o, q) {
  const { near, reach } = q.next, list = [], S = (await loadMap('index')).chunkSize ?? 256; // a kept plan comes before the map is read
  for (const id of o.cells) { const d = dist(id, q, CELL), k = gap(id, CELL, q); if (d < near) list.push([k, { kind: 'cell', id, lod: 0 }]); if (d < reach) list.push([k + 40, { kind: 'cell', id, lod: 1 }]); }
  for (const id of o.chunks) if (dist(id, q, S) < reach) list.push([gap(id, S, q) * 1.1 + 90, { kind: 'far', id }]);
  bell ??= new MessageChannel(); bell.port1.onmessage = next; soon = list.sort((a, b) => a[0] - b[0]).map(([, n]) => ({ ...n, keep: q.keep }));
}
function next() { if (open || !soon.length) return; const q = soon.shift(); work(async () => { made.set(named(q), await answer(q)); }).catch(() => {}); } // lost: the page asks for it, and again
let line = Promise.resolve(); const work = f => { open++; const p = line.then(f); line = p.catch(() => {}).then(() => { if (!--open && soon.length) bell.port2.postMessage(0); }); return p; };
globalThis.onmessage = ({ data: q }) => { if (q.base !== undefined) { base = q.base; here(); return; } if (q.low !== undefined) { low = q.low; return; }
  if (q.kind === 'trees') { const shapes = allTrees(); postMessage({ key: q.key, shapes }, shapes.flat().flatMap(g => Object.values(g).filter(a => a?.buffer).map(a => a.buffer))); return; } // needs no map: done while the map is on its way
  work(async () => {
    const t = performance.now(), name = named(q); if (q.kind === 'window') { soon = []; made.clear(); } else soon = soon.filter(n => named(n) !== name);
    const o = made.get(name) ?? await answer(q), move = []; made.delete(name); if (q.next) await foresee(o, q);
    if (o.g) for (const k in o.g) if (o.g[k]?.buffer) move.push(o.g[k].buffer); if (o.trees) move.push(o.trees.buffer, o.people.buffer); postMessage({ ...o, key: q.key, ms: performance.now() - t }, move);
  }).catch(e => postMessage({ key: q.key, error: String(e.stack ?? e) })); };
