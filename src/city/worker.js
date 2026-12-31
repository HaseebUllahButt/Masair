// Builds the city off the main thread. Asked for a cell (64 m square) at a detail level, or a far chunk.
import '../core/steady.js';
import { strips } from './strips.js'; import { QUARTER, packTilt } from './settle.js';
import { Mesh, openSheet, dice, handheld } from './mesh.js';
import { farBuilding, drawPlot } from './building.js';
import { roadside, cables, drawItem } from './roadside.js';
import { drawSides, drawFar, loadBacks, knowRoad } from './sides.js';
import { PARKED, CELL, FOOT, SPECIES, MARGIN, zoneOf } from './sizes.js';
import { unpackPlan } from './first-plan.js';
import { retryImport } from '../core/retry-import.js';
import { loadMap } from '../core/maps.js';
import { allTrees } from './tree-shapes.js';
import { bikeLooks, packLook } from './bikeshapes.js';
import saddar from '../landmarks/saddar/index.js';
import { PlaceFrame, mat, L } from './placekit.js';
import closed from '../landmarks/closed.js'; import { closeBacks } from '../landmarks/close.js';
import { buildRoute } from '../core/route.js';
import { keeper } from '../core/kept.js';
import { Roads, ROUTE } from './roads.js';
import { Town, cellOf } from '../town/net.js';
import { addHouses, dropToo } from '../town/houses.js';

let town, land, net, route, metro, ids, signs, chunkSize, world; const chunks = new Map();
// Files are named from the page, but in a built game this worker lives in assets/: the page says where it stands.
let low = false; // low = a phone: the far houses have no backs
let here; const placed = new Promise(r => { here = r; }), raw = globalThis.fetch; let base = null; if (globalThis.location) globalThis.fetch = (u, o) => raw(new URL(u, base ?? undefined), o);
const ready = (async () => {
  await placed;
  const [r, t, k, ix] = await Promise.all(['route', 'terrain', 'metro', 'index'].map(loadMap));
  const t0 = performance.now(); land = t; route = buildRoute(r); net = new Roads(route, t, k); netTime = performance.now() - t0; ids = new Set(ix.chunks); chunkSize = ix.chunkSize; metro = k; town = await loadMap('town/index').then(i => new Town(i, route, n => loadMap('town/' + n))).catch(e => { console.warn('no town streets', e.message); return null; });
  signs = openSheet(await (await fetch((import.meta.env?.BASE_URL ?? '/') + 'tex/city/sheet.json')).json());
})();
/** all that only a new plan needs. The first start has its plan ready (first-plan.js), so this loads after Ride */
const planner = () => retryImport(() => import('./planner.js'));
/** the plan of the first start and the one after it, made with the game (vite.config.js): 1 and 2. A game that runs from its sources has none, and plans */
let ahead = n => (n === 2 ? import('virtual:second-plan') : import('virtual:first-plan')).then(m => m.default).catch(() => null); export const setFirst = f => { ahead = async () => f; };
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
const env = z => ({ signs, land: (x, y) => town ? town.land(x, y, net.land(x, y)) : net.land(x, y), toRoad, zone: zoneOf(z) });
/** everything in the city, placed once for the whole road so that no two things meet */
async function layout(known = true) { if (world) return world; await ready; const w = await planned(null, known); if (town && known) await addHouses(w, { x: 0, z: 0, r: 1e5 }, loadMap, zoneOf); return (world = w); }
/** the pieces of the map in a window. Their lanes go to the net */
async function pieces(win) {
  const list = [...ids].filter(id => !win || dist(id, win) < win.r), data = (await Promise.all(list.map(id => loadMap('chunks/' + id)))).map((d, i) => ({ id: list[i], d })); for (const { id, d } of data) await chunk(id, d); net.seal(); return data;
}
// A saved window already contains the roof and shop choices. Only the
// first window planned on this device needs their source lists.
let roofs;
async function planned(win, known, bare) {
  await land.whole();
  const [{ makeLayout, PLACED, SPOTS, settle }, data, stops, { shops }] = await Promise.all([
    planner(), pieces(win), loadMap('stops').catch(() => []), loadMap('shops'),
    roofs ??= loadBacks(loadMap).catch(e => console.warn('no far roofs', e.message)),
  ]);
  // planning writes into the buildings, and the next window needs them untouched
  if (win) for (const q of data) q.d = { ...q.d, buildings: q.d.buildings.map(b => ({ ...b, shops: b.shops.map(s => ({ ...s })) })) };
  const w = makeLayout({ net, route, metro, data, zoneOf, toRoad, edge, stops, win, known: known ? PLACED : null, spots: SPOTS, shops }); return { ...w, data, old: known && !bare ? settle(w.cells) : [] }; // old: blocks whose saved heights no longer fit (tools/feet.mjs)
}
const middle = (id, S) => id.split('_').map(v => (+v + .5) * S), dist = (id, p, S = chunkSize) => { const [x, z] = middle(id, S); return Math.hypot(Math.max(0, Math.abs(x - p.x) - S / 2), Math.max(0, Math.abs(z - p.z) - S / 2)); };
/** plans the road round one place and adds the inner part to the city. What already stands there stays */
let parts = null, origin = null; const blocks = new Map();
const ROUND = 200; // metres round the start. Farther off, the signs beside the town streets stand behind the houses of the main road: Ride does not wait for them
let netTime = 0; const PLAN = 6; // the first plan takes 4 to 6 times as long as the net of roads: with a ready plan the page still learns how quick this computer is
/** the plan that came with the game, as planned() returns it */
async function given({ x, z, r, first }) {
  const f = first && await first; if (!f || Math.hypot(f.at[0] - x, f.at[1] - z) > .02 || f.at[2] !== r) return null; const R = r + MARGIN + chunkSize + 100; await land.need(x - R, z - R, x + R, z + R); const data = await pieces({ x, z, r: r + MARGIN }), { cells, changed, ...o } = unpackPlan(f.plan);
  for (const q of data) { const c = changed[q.id]; if (c) q.d = { ...q.d, buildings: q.d.buildings.map((b, i) => c[i] ? { ...b, ...c[i] } : b) }; } knowRoad(route);
  if (f.later) { // first_plan --check also compares every deferred block
    const later = unpackPlan(f.later); let a=0, b=0;
    return { ...o, cells:new Map(f.order.map(k => k ? later[b++] : cells[a++])), data, given:true };
  }
  return { ...o, cells:new Map(cells), data, given:true, split:f.split };
}
export let lastPlan = null; // for tools/core/first_plan.mjs
async function window_({ x, z, r, first }) {
  await ready; const t = performance.now(); parts ??= { cells: new Map() }; world = parts; const w = lastPlan = await given({ x, z, r, first }) ?? await planned({ x, z, r: r + MARGIN }, true); parts.spots ??= w.spots; origin ??= { x, z }; if (town && !w.given /* the ready plan holds the houses of the town streets too */) await addHouses(w, { x, z, r: r + CELL }, loadMap, zoneOf).catch(e => console.error('town houses', e)); if (!w.strips) w.strips = (await planner()).STRIPS; const cells = [], chunks_ = [], fresh = new Map();
  for (const [id, c] of w.cells) { const [a, b] = middle(id, CELL); if (Math.hypot(a - x, b - z) > r || parts.cells.has(id)) continue; parts.cells.set(id, c); fresh.set(id, c); cells.push(id); }
  for (const { id, d } of w.data) { const [a, b] = middle(id, chunkSize); if (blocks.has(id) || Math.hypot(Math.abs(a - x) + chunkSize / 2, Math.abs(b - z) + chunkSize / 2) > r + MARGIN - 40) continue; blocks.set(id, d.buildings); if (w.behind[id]) (parts.behind ??= {})[id] = w.behind[id]; chunks_.push(id); }
  return { cells, chunks: chunks_, strips: w.strips, landmarks: w.landmarks, spots: w.spots, wires: hang(fresh), given: w.given, ...(w.split ? { split:true } : {}), cost: Math.max(performance.now() - t, w.given ? PLAN * netTime : 0) };
}

/** the crowd of Saddar on a phone: about half of the loose goods at the walls and of the people who only stand there. Bikes, stalls, sellers and sitters stay */
const thin = c => { const people = []; for (let i = 0; i < c.people.length; i += 9) if (!(/^[036]$/.test(c.people[i + 5]) && c.people[i + 6] < .5)) people.push(...c.people.slice(i, i + 9)); return { ...c, people, items: c.items.filter(i => !(/^(north|south)bw\d/.test(i.seed) && dice('few' + i.seed).is(.5))) }; };
async function cell(id, lod) {
  const w = await layout(), [i, j] = id.split('_').map(Number), x0 = i * CELL, z0 = j * CELL, whole = w.cells.get(id), c = whole && low && z0 > 40 && z0 < 990 && Math.abs(x0) < 1100 ? thin(whole) : whole, mesh = new Mesh(lod ? 8192 : 49152), e = env(z0 + CELL / 2); if (!c) return { g: null, at: [x0, 0, z0], n: 0, trees: new Float32Array(0), people: new Float32Array(0) };
  const hid = !!origin && Math.hypot(x0 + CELL / 2 - origin.x, z0 + CELL / 2 - origin.z) > ROUND;
  for (const p of c.plots) { const was = hid && p.look ? new Set(mesh.ids) : null; drawPlot(mesh, p, { ...e, zone: p.zone }, lod); if (was) mesh.ids = was; } roadside(mesh, c, lod, signs, net); mesh.dim = 0; if (c.back?.length) drawSides(mesh, c, lod, { ...e, net, low });
  return { g: mesh.done(x0, 0, z0, lod === 1), at: [x0, 0, z0], signs: [...mesh.ids], lights: lod ? mesh.lights : null, n: c.plots.length, trees: new Float32Array(c.trees), people: new Float32Array(c.people), parked: standing(c), bikes: lod ? null : bikesOf(c), late: later(c, lod), verge: new Float32Array(c.verge ?? 0) };
}
/** what comes to this block when the lamps are on (night() in town/street-life.js). A phone shows every second person */
const later = (c, lod) => { if (!c.lateItems?.length && !c.latePeople?.length) return null; const L = { items: c.lateItems ?? [] }, m = c.latePeople ?? []; return { people: new Float32Array(low ? m.filter((_, i) => (i / 9 | 0) % 2 === 0) : m), parked: standing(L), bikes: lod ? null : bikesOf(L) }; };
/** the parked vehicles of a cell: place, way of the nose, sort, and a number that picks model and paint */
const standing = c => new Float32Array(c.items.filter(i => PARKED.includes(i.t)).flatMap(i => [i.x, i.y, i.z, i.rx, i.rz, packTilt(PARKED.indexOf(i.t), i), dice(i.t + i.seed)() * 1e6 | 0]));
/** the parked bikes of a cell: place, direction, look (the same paint as in the far form), tilt to the front */
const bikesOf = c => new Float32Array(bikeLooks(c.items).flatMap(o => [o.it.x, o.it.y, o.it.z, o.it.rx, o.it.rz, packLook(o), (o.it.pitch ?? 0) * QUARTER]));
/** one modelled landmark in one of its three forms, on a plain base where the ground falls away */
export function drawPlace(m, l, lod, signs) {
  const mesh = new Mesh(8192), own = {}; for (const k in m.signs ?? {}) own[k] = { ...m.signs[k], rect: signs.rects[signs.places?.[m.id + ':' + k]] }; const F = new PlaceFrame(mesh, l.x, l.y, l.z, l.rx, l.rz, own); F.land = m.follows ? env(0).land : (x, z) => net.land(x, z); // follows: a yard beside a town street lies on the ground that is drawn there
  if (l.base && lod < 2) for (const [a, b, c, d] of l.solids) F.box(a, b, -l.base, .01, c, d, mat(L.CONCRETE, 0xb0a798), 'u', .9, .6); m[['near', 'middle', 'far'][lod]](F); if (closed[m.id]) closeBacks(F, closed[m.id], lod, l.base ?? 0); return mesh;
}
async function place(id, lod) { if (!parts) await layout(); const l = (parts ?? world).spots.find(q => q.id === id), m = saddar.find(q => q.id === id) ?? (await planner()).SPOTS.find(q => q.id === id); if (m.follows && town) await town.need([-90, 0, 90].flatMap(i => [-90, 0, 90].map(j => cellOf(l.x + i, l.z + j)))); const mesh = drawPlace(m, l, lod, signs); return { g: mesh.done(l.x, 0, l.z), at: [l.x, 0, l.z], signs: [...mesh.ids] }; }
async function far(id) {
  if (!parts) await layout(); const d = blocks.has(id) ? { buildings: blocks.get(id) } : await chunk(id); if (!d) return { g: null }; const [i, j] = id.split('_').map(Number), x0 = i * chunkSize, z0 = j * chunkSize, mesh = new Mesh(16384), c = env(z0 + chunkSize / 2);
  for (const b of d.buildings) if (b.dist >= 75 && !b.gone) farBuilding(mesh, b, low ? { ...c, front: true } : c); const more = (parts ?? world).behind?.[id]; if (more?.length) drawFar(mesh, more, { ...c, net, low }); return { g: mesh.done(x0, 0, z0), at: [x0, 0, z0], signs: [...mesh.ids] };
}
/** the wires, in squares of 256 m: a long piece is always partly in view, and then all of it is drawn. A phone gets 256 x 128 m, so that it can leave out the far ones */
const wires = async () => ({ list: hang((await layout()).cells) });
function hang(cells) { const by = new Map(), Z = low ? 2 : 4; for (const [id, c] of cells) { if (!c.wires.length) continue; const k = Math.floor(+id.split('_')[1] / Z) * 1e3 + Math.floor(+id.split('_')[0] / 4); if (!by.has(k)) by.set(k, new Mesh(8192)); cables(by.get(k), c); } return [...by].map(([k, m]) => { const z = Math.round(k / 1e3) * Z * CELL; return { g: m.done(0, 0, z), at: [0, 0, z] }; }); }
async function plan() { const t = performance.now(), w = await layout(); return { cells: [...w.cells.keys()], chunks: [...ids], walks: w.walks, strips: (await planner()).STRIPS, landmarks: w.landmarks, spots: w.spots, took: performance.now() - t }; }
/** for the overlap check: the layout itself, with the tools to draw one thing at a time */
export const landNow = (x, z) => env(z).land(x, z), planWindow = window_, world_ = () => parts.cells, whole = () => layout(true), /* with the town houses, as the game shows it */ /** the plan before it takes the saved heights, for tools/feet.mjs */ unsettled = async () => { await ready; return { ...await planned(null, true, true), strips: (await planner()).STRIPS, net, route }; }, inspect = async () => ({ ...(await layout(false)), strips, net, route, signs, env, cables, drawItem, drawPlot, drawSides, Mesh, FOOT, SPECIES }),
  /** the same without a plan: roads, land and the means to draw. For tools/map/town/check_life.mjs, which reads a saved plan */ bare = async () => { await ready; await land.whole(); await pieces(null); return { net, route, signs, env, cables, drawItem, drawPlot, drawSides, Mesh, FOOT }; };
// The blocks of the first place stay in the browser for the next start (q.keep). When the plan itself came from there,
// it is made later, as soon as a block is asked for that nobody kept.
let less = ''; /* some houses are left out for a map that is open: these blocks are kept under a name of their own */ const kept = keeper('city'), named = q => `${less}${low ? 'low ' : ''}${q.kind} ${q.id ?? [q.x, q.z, q.r].map(v => v?.toFixed(2))} ${q.lod ?? ''}`; let owed = [];
/** q is a question of the page; the answer holds lists that are sent away, not copied */
async function answer(q) {
  let o = q.keep ? await kept.get(named(q), q.keep) : null; if (o && q.kind === 'window') owed.push(q); if (o) return o;
  await ready; while (owed.length) { await window_(owed[0]); owed.shift(); } // still owed when the connection breaks here
  if (q.kind === 'sides') {
    const extra = unpackPlan((await retryImport(() => import('virtual:side-plan'))).default);
    const fresh = new Map(extra.filter(([id]) => !parts.cells.has(id)));
    for (const [id,c] of fresh) parts.cells.set(id,c);
    return { cells:[...fresh.keys()], chunks:[], wires:hang(fresh) };
  }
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
globalThis.onmessage = ({ data: q }) => { if (q.base !== undefined) { base = q.base; here(); return; } if (q.low !== undefined) { low = handheld.on = q.low; return; } if (q.drop) { dropToo(q.drop); less = 'isb '; return; } if (q.first) q.first = ahead(q.first); // on its way while the net of roads is made
  if (q.kind === 'trees') { const shapes = allTrees(); postMessage({ key: q.key, shapes }, shapes.flat(2).flatMap(g => Object.values(g).filter(a => a?.buffer).map(a => a.buffer))); return; } // needs no map: done while the map is on its way
  work(async () => {
    const t = performance.now(), name = named(q); if (q.kind === 'window') { soon = []; made.clear(); } else soon = soon.filter(n => named(n) !== name);
    const o = made.get(name) ?? await answer(q), move = []; made.delete(name); if (q.next) await foresee(o, q);
    if (o.g) for (const k in o.g) if (o.g[k]?.buffer) move.push(o.g[k].buffer); if (o.trees) move.push(o.trees.buffer, o.people.buffer); postMessage({ ...o, key: q.key, ms: performance.now() - t }, move);
  }).catch(e => postMessage({ key: q.key, error: String(e.stack ?? e) })); };
