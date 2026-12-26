// Plans everything beside the town streets and saves it for the game: node tools/map/town/life.mjs [--dry]
// Run it again after a change of the town map, of the plan (src/town/street-plan.js, street-kinds.js) or of the city beside it.
import { writeFileSync, mkdirSync, readdirSync, rmSync } from 'node:fs';
import { plan, keep, stamp, TOWN } from './plan.mjs';
import { pack } from '../../../src/town/street-plan-file.js';
import { lookRound, ROAD } from '../../../src/town/sees.js';
import { cellOf } from '../../../src/town/net.js';
const before = stamp(false), t = performance.now(), P = await plan(), t1 = performance.now() - t, out = new Map(), S = 64; // one block of the city
for (const [id, c] of [...P.blocks].sort((a, b) => (a[0] < b[0] ? -1 : 1))) { const [i, j] = id.split('_').map(Number), n = cellOf((i + .5) * S, (j + .5) * S); if (!out.has(n)) out.set(n, {}); out.get(n)[id] = pack(c); }
const dir = new URL(`../../../public/map/${TOWN}/life/`, import.meta.url); let bytes = 0, most = [0, ''];
const homes = new Map(); for (const all of [P.w.cells, P.blocks]) for (const [id, c] of all) for (const o of [...c.plots, ...(c.back ?? [])]) homes.set(o.id ?? o.own, id);
// Murree Road where houses stand close on both sides. South metres count from the other end
const { route } = P.w, back = ROAD.map(s => { const q = route.north.at(s); return route.south.nearest(q.x, q.z).s; }), roads = [{ path: route.north, from: ROAD[0], to: ROAD[1] }, { path: route.south, from: back[1], to: back[0] }];
// the side roads there, below the flyover at Chandni Chowk and above the underpass at Committee Chowk
for (const { path } of route.ways ?? []) { const q = path.at(path.length / 2), at = route.north.nearest(q.x, q.z).s; if (at > ROAD[0] && at < ROAD[1]) roads.push({ path, from: 0, to: path.length }); }
// a road on a bridge shows above the houses: its blocks count as ground wherever they are seen
const high = new Set(), SIDE = [[0, 0], [24, 0], [-24, 0], [0, 24], [0, -24]]; for (const Q of [route.north, route.south, ...(route.ways ?? []).map(w => w.path), ...P.town.streets.filter(s => s.path).map(s => s.path)]) for (let s = 0; s < Q.length; s += 6) { const q = Q.at(s); if (q.y > P.land(q.x, q.z) + 2) for (const [a, b] of SIDE) high.add(Math.floor((q.x + a) / S) * 1e5 + Math.floor((q.z + b) / S)); }
const sees = lookRound({ roads, decks: b => high.has(b), claims: P.claims, town: P.town, land: P.land, homes }), t2 = performance.now() - t, squares = Object.values(sees);
const files = [['index', { cells: [...out.keys()], drop: P.drop, far: P.far }], ['sees', sees], ...out];
if (!process.argv.includes('--dry')) { mkdirSync(dir, { recursive: true }); for (const f of readdirSync(dir)) if (f.endsWith('.json')) rmSync(new URL(f, dir)); }
for (const [n, d] of files) { const s = JSON.stringify(d); bytes += s.length; if (s.length > most[0]) most = [s.length, n]; if (!process.argv.includes('--dry')) writeFileSync(new URL(n + '.json', dir), s); }
console.log(JSON.stringify(P.count), 'cells', out.size, 'KB', bytes >> 10, 'largest', most[0] >> 10, most[1], 'dropped', P.drop.length, P.far.length, Math.round(performance.now() - t), 'ms');
console.log('squares', squares.length, 'blocks seen from one', (squares.reduce((n, s) => n + (s.indexOf('|') >> 1), 0) / squares.length).toFixed(1), 'ground', (squares.reduce((n, s) => n + s.length - s.indexOf('|') - 1, 0) / squares.length).toFixed(1), 'bridges', high.size, 'KB', JSON.stringify(sees).length >> 10, 'after', Math.round(t2), 'ms');
process.exit(0);
if (!process.argv.includes('--dry')) keep(P, before); // for check_life.mjs
console.log('plan', Math.round(t1 / 1e3), 's, look round', Math.round((t2 - t1) / 1e3), 's, all', Math.round((performance.now() - t) / 1e3), 's');
