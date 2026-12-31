// Cuts the saved town plan down to what a picture shows (src/town/proof.js), without a new plan: owner's word of 30 December 2026.
//   node tools/map/town/bare.mjs [--write]          houses, shops, goods, bikes, cars, people, poles, wires, rows and trees of public/map/town/life
//   node tools/map/town/bare.mjs --main [--write]   the plain houses behind Murree Road that only a bare street would show: into index.json (plans the city first)
// The road, its kerbs, the ground and the modelled places are not in these files, so they stay.
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { buildRoute } from '../../../src/core/route.js';
import { Town } from '../../../src/town/net.js';
import { hasProof, proven } from '../../../src/town/proof.js';
import { inList, onList } from '../../../src/town/real-life.js';
import { betweenRoads } from '../../../src/town/strips.js';
import { realOf } from '../../../src/town/real-place.js';
const ROOT = new URL('../../../public/map/', import.meta.url), LIFE = new URL('town/life/', ROOT), read = n => JSON.parse(readFileSync(new URL(n + '.json', ROOT))), CM = .01, write = process.argv.includes('--write');
const route = buildRoute(read('route')), town = new Town(read('town/index'), route, async n => read('town/' + n)); await town.need(town.index.cells);
const tally = (o, k) => { o[k] = (o[k] ?? 0) + 1; }, list = o => Object.entries(o).sort((a, b) => b[1] - a[1]).map(([k, v]) => k + ' ' + v).join(', ');
/** the closest street, by the edge of its road */
const street = (x, z) => { let b = null; for (const q of town.near(x, z)) if (!b || q.e < b.e) b = q; return b; };
const WORDS = 'shops stalls goods crowd bikes cars wires'.split(' '), shown = (q, word) => !!q && (word ? proven(q.S, q.s, word) : WORDS.some(w => proven(q.S, q.s, w)));
const inside = (P, x, z) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if (P[i][1] > z !== P[j][1] > z && x < (P[j][0] - P[i][0]) * (z - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0]) c = !c; return c; };
const away = (P, x, z) => { if (inside(P, x, z)) return 0; let d = 1e9; for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length], dx = b[0] - a[0], dz = b[1] - a[1], t = Math.min(1, Math.max(0, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1))); d = Math.min(d, Math.hypot(a[0] + dx * t - x, a[1] + dz * t - z)); } return d; };

if (process.argv.includes('--main')) {
  const { city } = await import('./plan.mjs'), w = await city(), index = read('town/life/index'), drop = new Set(index.drop), far = new Set(index.far), n = {};
  const DEEP = 60, VIEW = 130; // metres: the houses so close to Murree Road are its own view; so far from a bare street a house counts as seen from it
  const posts = town.streets.filter(S => S.path && !S.pack).flatMap(S => Array.from({ length: Math.ceil(S.path.length / 15) + 1 }, (_, i) => { const s = Math.min(S.path.length, i * 15), p = S.path.at(s); return [p.x, p.z, proven(S, s, 'shops')]; })), grid = new Map(); for (const p of posts) { const k = (p[0] >> 6) + '_' + (p[1] >> 6); (grid.get(k) ?? grid.set(k, []).get(k)).push(p); }
  const mains = [route.north, route.south, ...(route.ways ?? []).map(q => q.path ?? route[q.id])].filter(Boolean), own = (x, z) => Math.min(...mains.map(Q => Q.nearest(x, z).d));
  /** does only a bare street show this place? */
  const goes = (x, z) => { let bare = false; const i = x >> 6, j = z >> 6; for (let a = i - 3; a <= i + 3; a++) for (let b = j - 3; b <= j + 3; b++) for (const [px, pz, ok] of grid.get(a + '_' + b) ?? []) { const d = Math.hypot(px - x, pz - z); if (ok && d < 45) return false; if (d < VIEW) bare = true; } return bare && own(x, z) > DEEP; };
  const rows = new Set(); for (const c of w.cells.values()) for (const o of c.back ?? []) rows.add(o); for (const l of Object.values(w.behind ?? {})) for (const o of l) rows.add(o);
  for (const o of rows) if (!drop.has(o.own) && o.x !== undefined && goes(o.x, o.z)) { drop.add(o.own); tally(n, 'row ' + o.k); }
  for (const { d } of w.data) for (const b of d.buildings) { const x = b.poly.reduce((s, p) => s + p[0], 0) / b.poly.length, z = b.poly.reduce((s, p) => s + p[1], 0) / b.poly.length; if (b.dist < 75 || !goes(x, z)) continue; if (index.show.includes(b.id)) { index.show.splice(index.show.indexOf(b.id), 1); tally(n, 'shown again'); } if (!b.gone && !far.has(b.id)) { far.add(b.id); tally(n, 'map house'); } }
  index.drop = [...drop]; index.far = [...far]; console.log('go:', list(n), '| left to show', index.show.length); if (write) writeFileSync(new URL('index.json', LIFE), JSON.stringify(index)); else console.log('INDEX ' + JSON.stringify(index)); process.exit(0);
}

const files = readdirSync(LIFE).filter(f => !/index|sees/.test(f)).sort(), all = files.map(f => [f, JSON.parse(readFileSync(new URL(f, LIFE)))]), blocks = all.flatMap(([, J]) => Object.values(J)), gone = {}, left = {};
// 1. houses: one stays where a picture shows the shops of its street, or the house or wall itself (real-shops.js) on a street whose pictures have a sure place
// Sarafa Bazar: the film idvK3c8V_9Q shows these jewellers, but not the whole way, so only they stand there, with what stands right before them
const kept = [], lost = [], real = [], GOLD = /^real:sarafa-bazar:/, gold = [], beside = (x, z) => gold.some(P => away(P, x, z) < 4);
for (const c of blocks) c.p = c.p.filter(p => { const P = []; for (let i = 0; i < p[1].length; i += 2) P.push([p[1][i] * CM, p[1][i + 1] * CM]);
  const sides = p[10].filter(e => e[4] > 0).map(([i, , , , , hide]) => { const a = P[i], b = P[(i + 1) % P.length], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz); return { hide, q: street((a[0] + b[0]) / 2 - dz / l * 2, (a[1] + b[1]) / 2 + dx / l * 2) }; }), r = realOf(p[0]), ok = !!r?.along /* its exact place comes from a picture */ || sides.some(e => e.hide < 200 && shown(e.q, 'shops') || r && e.q && hasProof(e.q.S)) || r && town.near(r.x, r.z).some(q => q.S.name === r.street && hasProof(q.S)) /* its own street, when a side lane is closer */ || GOLD.test(p[0]);
  P.top = (p[4] + p[5]) * CM; if (r && !ok) real.push(p[0].replace(/^real:/, '')); if (ok) { kept.push(P); if (GOLD.test(p[0])) gold.push(P); return true; } lost.push(P); return false; });
gone.houses = lost.length; left.houses = kept.length;
const cellOf = (x, z) => (x >> 5) + '_' + (z >> 5), near = new Map(); for (const P of kept) { const X = P.map(p => p[0]), Z = P.map(p => p[1]); for (let i = Math.min(...X) - 3 >> 5; i <= Math.max(...X) + 3 >> 5; i++) for (let j = Math.min(...Z) - 3 >> 5; j <= Math.max(...Z) + 3 >> 5; j++) { const k = i + '_' + j; (near.get(k) ?? near.set(k, []).get(k)).push(P); } }
const house = (x, z, r = 0, y = -99) => (near.get(cellOf(x, z)) ?? []).some(P => away(P, x, z) <= r && P.top >= y);
// a wall that a neighbour covered is whole again when the neighbour is gone
let walls = 0; for (const c of blocks) for (const p of c.p) { const n = p[1].length / 2; for (const e of p[10]) { if (!e[5]) continue; const a = [p[1][e[0] * 2] * CM, p[1][e[0] * 2 + 1] * CM], k = (e[0] + 1) % n, b = [p[1][k * 2] * CM, p[1][k * 2 + 1] * CM], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1; if (![.06, .3, .5, .7, .94].every(t => house(a[0] + dx * t - dz / l * .4, a[1] + dz * t + dx / l * .4))) { e[5] = 0; walls++; } } }
// 2. things. On the strip between the two roads of a street with pictures, plants, lamps and fences stay: every photo of these streets shows them
const CARS = /^(car|van|rickshaw|qingqi|pickup|hiace|truck)$/, BIKES = /^(bike|loadbike)$/, STRIP = /^(bush|broadBush|roundBush|shrub|palmBox|shortPalm|planter|rail|polelamp|lamppost|flood|floodpole)$/, CLOTH = /^(shade[SL]|tarp\d)$/, cut = [];
const LISTED = /^real:tyre-bazaar:/, RAGS = /rags\d/, stalls = []; // the two stalls with red cloth at the first crossing of Haider Road: photo 1999535673
const things = l => l.filter(([t, cx, , cz, , seed]) => { const x = cx * CM, z = cz * CM, q = street(x, z); let ok;
  if (t === 'kerbBlock' || t === 'chowk' || onList(seed)) ok = true; // the kerb round the island of Banni Chowk, and its tower (film GrGy3WJ6Aic)
  else if (LISTED.test(seed)) ok = true; // the gas pipes of Tyre Bazaar: photo 2014038329
  else if (RAGS.test(seed)) { ok = true; stalls.push([x, z]); }
  else if (t === 'umbrella' || beside(x, z) && !/^(pole|transformer)$/.test(t)) ok = !CLOTH.test(t) || house(x, z, 1.6);
  else if (STRIP.test(t) && betweenRoads(town, x, z)) ok = !!q && hasProof(q.S);
  else if (BIKES.test(t)) ok = shown(q, 'bikes'); else if (CARS.test(t)) ok = shown(q, 'cars');
  else if (CLOTH.test(t) || t === 'arcade') ok = shown(q, 'shops') && house(x, z, t === 'arcade' ? 6 : 1.6); else if (/^(pole|transformer|polelamp|lamppost|flood|floodpole)$/.test(t)) ok = shown(q); else ok = shown(q, 'goods');
  tally(ok ? left : gone, t); if (!ok) cut.push([x, z]); return ok; });
for (const c of blocks) { c.i = things(c.i); if (c.n) c.n[0] = things(c.n[0]); }
const cuts = new Map(); for (const p of cut) { const k = Math.floor(p[0] / 4) + '_' + Math.floor(p[1] / 4); (cuts.get(k) ?? cuts.set(k, []).get(k)).push(p); }
const lonely = (x, z) => { const i = Math.floor(x / 4), j = Math.floor(z / 4); for (let a = i - 1; a <= i + 1; a++) for (let b = j - 1; b <= j + 1; b++) for (const p of cuts.get(a + '_' + b) ?? []) if (Math.hypot(p[0] - x, p[1] - z) < .6) return true; return false; };
// 3. people, the places where walkers look at goods, trees, plain rows
const folk = m => { const o = []; for (let i = 0; i < m.length; i += 9) { const x = m[i + 1] * CM, z = m[i + 3] * CM, ok = stalls.some(p => Math.hypot(p[0] - x, p[1] - z) < 2) || inList(x, z) || beside(x, z) && !lonely(x, z) || shown(street(x, z), 'crowd') && !(m[i + 5] !== 0 && m[i + 5] !== 3 && lonely(x, z)); tally(ok ? left : gone, 'people'); if (ok) o.push(...m.slice(i, i + 9)); } return o; };
const green = [...town.cells.values()].flatMap(c => c.areas).filter(a => /park|grass|cemetery/.test(a[0])).map(a => ({ poly: a[1][0].map(p => [p[0] * CM, p[1] * CM]) })); // green ground of the map
for (const c of blocks) { c.m = folk(c.m); if (c.n) c.n[1] = folk(c.n[1]);
  if (c.g) { const g = []; for (let i = 0; i < c.g.length; i += 4) if (shown(street(c.g[i] * CM, c.g[i + 1] * CM), 'goods')) g.push(...c.g.slice(i, i + 4)); if (g.length) c.g = g; else delete c.g; }
  const t = []; for (let i = 0; i < c.t.length; i += 7) { const x = c.t[i + 1] * CM, z = c.t[i + 3] * CM, q = street(x, z), ok = green.some(a => inside(a.poly, x, z)) || (betweenRoads(town, x, z) ? !!q && hasProof(q.S) : shown(q, 'shops') || shown(q, 'trees')); tally(ok ? left : gone, 'tree'); if (ok) t.push(...c.t.slice(i, i + 7)); } c.t = t;
  c.b = c.b.filter(o => { const ok = shown(street(o.x, o.z), 'shops') && house(o.x, o.z, 12); tally(ok ? left : gone, 'row'); return ok; }); }
// 4. wires: both ends need something that holds them. The house of an end must be as high as the wire: a lower neighbour does not hold the wire of a house that is gone. Between houses only where a picture shows them
const posts = new Set(blocks.flatMap(c => c.i.filter(i => /pole|transformer|flood|chowk/.test(i[0])).map(i => i[5])));
const holds = (e, seed) => Array.isArray(e) && typeof e[0] === 'string' && e[0] !== 'eye' ? posts.has(e[5]) : house(...(e.length === 3 ? [e[0] * CM, e[2] * CM, 1.2, e[1] * CM] : [e[1] * CM, e[3] * CM, 1.2, e[2] * CM])) || /^chowk/.test(seed);
for (const c of blocks) c.w = c.w.filter(([a, b, seed]) => { const web = /web|^chowk/.test(seed), q = street(a[1] * CM, a[3] * CM), end = b.length === 3 ? [b[0] * CM, b[2] * CM] : [b[1] * CM, b[3] * CM]; const ok = holds(a, seed) && (/^chowk/.test(seed) && b.length === 3 ? house(...end, 1.2, b[1] * CM) : holds(b, '')) && (!web || shown(q, 'wires') || beside(a[1] * CM, a[3] * CM) && beside(...end)); tally(ok ? left : gone, web ? 'web' : 'wire'); return ok; });
console.log('go:', list(gone), '\nstay:', list(left), '\nwalls whole again', walls, '\nreal houses that go', real.length, real.join(' | '));
if (write) { for (const [f, J] of all) writeFileSync(new URL(f, LIFE), JSON.stringify(J)); writeFileSync(new URL('sees.json', LIFE), '{}'); /* which blocks the houses hide: they are gone, so nothing is hidden */ }
