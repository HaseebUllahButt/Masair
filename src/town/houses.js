// The houses along the town streets, from the plots of the map (docs/TOWN.md). They go into the same 64 m blocks as the rest of the
// city, drawn by the same kit (city/building.js), so near and far forms, signs, lamps and falls work as they do there. Runs in the
// worker of the city.
import { dice } from '../city/mesh.js';
import { prep } from '../city/building.js';
import { split } from '../city/plots.js';
import { inside, centre, meet, tuck } from '../city/claims.js';
import PLACES from '../landmarks/town/index.js';
import { facing, solidsOf } from '../city/spots.js';
import { CELL as BLOCK } from '../city/sizes.js';
import { CM } from './net.js';
const USE = { shop: 'retail', house: 'house' }, WALK = 1;

const BESIDE = 15, MARKET = /tertiary|secondary/; // metres to a street where a house of the old plan gets its full form; streets full of shops
const rect = (x, z, rx, rz, a, b, c, d) => [[a, c], [b, c], [b, d], [a, d]].map(([u, v]) => [x + rx * u - rz * v, z + rz * u + rx * v]);

/** the ground of the real places on the town streets: no guessed house may stand there */
const TAKEN = PLACES.flatMap(m => { const f = facing(m.at.heading); return [...solidsOf(m).map(b => b.box), ...m.room ?? []].map(([a, b, c, d]) => tuck(rect(m.at.x, m.at.z, f.rx, f.rz, a, b, c, d), .3)); });
const onPlace = poly => TAKEN.some(q => meet(poly, q));
/** w: a plan of the city ({ cells, behind, data }), round: { x, z, r }, town: Town, land(x, z): the ground without the streets */
export async function addHouses(w, { x, z, r }, town, land, zoneOf, net) {
  // how far outside every road: the town streets, Murree Road with the streets beside it, and the older side streets that no town street covers
  const RIB = q => q.route, OLD = q => !q.route, away = (x, z) => { let e = town.outside(x, z); const m = net.near(x, z, RIB), o = net.near(x, z, OLD); if (m && m.e < e) e = m.e; if (o && o.e < e && town.outside(o.x, o.z) > 0) e = o.e; return e; };
  const names = town.within(x - r, z - r, x + r, z + r); await town.need(names); const all = [], level = (x, z) => town.land(x, z, land(x, z)), nearest = (x, z) => { let b = null; for (const q of town.near(x, z)) if (!b || q.e < b.e) b = q; return b; };
  // the plain houses that the map found in the way of a street are gone
  const gone = new Set(town.index.replaceBacks); for (const c of w.cells.values()) if (c.back?.length) c.back = c.back.filter(o => !gone.has(o.own)); for (const id in w.behind ?? {}) w.behind[id] = w.behind[id].filter(o => !gone.has(o.own));
  const inReach = (a, b, m = 0) => Math.hypot(a - x, b - z) < r + BLOCK * 2 - m;
  /** a house beside a street, from its outline */
  const add = (id, poly, S, from, to, o) => { const m = centre(poly); if (!inReach(...m)) return false; if (onPlace(poly)) return true; all.push({ id, poly, m, S, from, to, ...o }); return true; };
  for (const n of names) town.cells.get(n).plots.forEach((p, i) => add(`town${n}:${i}`, p[0].map(([x, z]) => [x * CM, z * CM]), town.by[p[1]], town.along(p[1]) - 60, town.along(p[1]) + town.length(p[1]) + 60, { use: p[6], source: p[7], levels: p[5], h: p[5] * 3.25, whole: p[7] === 'estimate' }));
  // Behind Murree Road the city shows plain forms. Beside a town street they become full houses with shops
  const old = (id, poly, o) => { let q = null; for (const [a, b] of poly) { const n = nearest(a, b); if (n && (!q || n.e < q.e)) q = { ...n }; } return !!q && q.e < BESIDE && q.e > 0 && add(id, poly, q.S, q.s - 60, q.s + 60, o); };
  const plain = o => (o.k === 'h' || o.k === 'p') && old('back' + o.own, rect(o.x, o.z, o.rx, o.rz, -o.w / 2 + .3, o.w / 2 - .3, -o.d / 2 + .3, o.d / 2 - .3), { use: 'house', source: 'osm', levels: o.lv ?? 2, h: o.h, base: o.y });
  for (const c of w.cells.values()) if (c.back?.length) c.back = c.back.filter(o => !plain(o)); for (const id in w.behind ?? {}) w.behind[id] = w.behind[id].filter(o => !plain(o));
  for (const { d } of w.data ?? []) for (const b of d.buildings) if (b.dist >= 75 && !b.gone && old('far' + b.id, b.poly, { use: b.use, source: b.source, levels: b.levels || Math.max(1, Math.round(b.h / 3.3)), h: b.h, name: b.name, base: b.base })) b.gone = true;

  const plots = [];
  const onRoad = poly => poly.some(([a, b], i) => { const [c, d] = poly[(i + 1) % poly.length]; for (let t = 0; t < 1; t += .25) { const q = net.near(a + (c - a) * t, b + (d - b) * t, RIB); if (q && q.e < .1) return true; } return false; });
  for (const o of all) {
    if (onRoad(o.poly)) continue; // the map knows the street beside an underpass only roughly
    const P = o.S.path, toRoad = (x, z) => { const s = P.nearest(x, z, Math.max(0, o.from), o.to).s, dx = P.x[s] - x, dz = P.z[s] - z, d = Math.hypot(dx, dz) || 1; return { x: dx / d, z: dz / d, d, y: P.y[s] }; }, c = { toRoad, land: level, zone: zoneOf(o.m[1]) }, R = dice(o.id + 'use');
    let use = USE[o.use] ?? o.use; if ((use === 'house' || use === 'residential' || use === 'yes' || !use) && R.is(MARKET.test(o.S.cls) ? .8 : .25)) use = 'retail';
    const b = { id: o.id, poly: o.poly, front: -1, use, source: 'osm', levels: o.levels, h: o.h, dist: Math.max(0, town.outside(...o.m)), base: NaN, shops: [], name: o.name ?? '' };
    for (const q of o.whole ? [b] : split({ ...b, source: 'map' }, { ...c, zone: null })) { if (q.poly.length < 3) continue; const e = prep({ ...q, shops: [], row: q.poly !== o.poly || undefined }, c); if (e.E.length) plots.push(e); }
  }
  // how far a wall may reach out: over the pavement above, not onto it below, and never into a neighbour
  const near = new Map(), key = (a, b) => a * 1e5 + b; for (const p of plots) { let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const [a, b] of p.poly) { x0 = Math.min(x0, a); x1 = Math.max(x1, a); z0 = Math.min(z0, b); z1 = Math.max(z1, b); } for (let a = Math.floor(x0 / 12); a <= Math.floor(x1 / 12); a++) for (let b = Math.floor(z0 / 12); b <= Math.floor(z1 / 12); b++) { const k = key(a, b); (near.get(k) ?? near.set(k, []).get(k)).push(p); } }
  const other = (x, z, p) => (near.get(key(Math.floor(x / 12), Math.floor(z / 12))) ?? []).find(q => q !== p && inside(q.poly, x, z)), block = (x, z) => { const id = Math.floor(x / BLOCK) + '_' + Math.floor(z / BLOCK); let c = w.cells.get(id); if (!c) w.cells.set(id, c = { plots: [], items: [], trees: [], people: [], wires: [], floor: [] }); return c; };
  for (const p of plots) {
    for (const e of p.E) {
      const at = (t, d) => [e.a[0] + e.rx * e.len * t + e.nx * d, e.a[1] + e.rz * e.len * t + e.nz * d]; let hide = 1e9; for (const t of [.06, .3, .5, .7, .94]) { const q = other(...at(t, .4), p); hide = Math.min(hide, q ? q.top : -1e9); } e.hide = Math.max(0, Math.min(p.h, hide - e.g));
      const free = most => { let d = 0; for (; d < most; d += .2) if ([.02, .25, .5, .75, .98].some(t => { const q = at(t, d + .25); return other(...q, p) || away(...q) < .35; })) break; return d; }, room = free(2.4), clear = Math.min(room, Math.min(...[.02, .5, .98].map(t => away(...at(t, 0)))) - WALK - .2);
      e.dg = e.du = e.ds = 0; if (e.street) { for (const d of [2.1, 1.7, 1.3, .95, .4]) if (d <= clear) { e.dg = d; break; } for (const d of [1.56, .8, .5, .2]) if (d <= room) { e.du = d; break; } } else for (const d of [.62, .26]) if (d <= room) { e.ds = d; break; }
    }
    const c = block(...centre(p.poly)); if (!c.plots.some(q => q.id === p.id)) c.plots.push(p);
  }
  // ---- a few parked bikes and people, between the asphalt and the walls ----
  const taken = []; for (const c of w.cells.values()) for (const i of c.items) taken.push([i.x, i.z, i.t === 'bike' ? .9 : 1.6]);
  const stands = (x, z, r) => { if (TAKEN.some(q => inside(q, x, z)) || away(x, z) < r - .15 || !inReach(x, z, BLOCK) || other(x, z, null)) return false; for (let k = 0; k < 6; k++) if (other(x + Math.cos(k * 1.05) * r, z + Math.sin(k * 1.05) * r, null)) return false; for (const t of taken) if (Math.abs(t[0] - x) < t[2] + r && Math.abs(t[1] - z) < t[2] + r) return false; return true; }, p = {};
  for (const n of new Set(names.flatMap(n => town.of.get(n) ?? []))) { const P = n.path, busy = MARKET.test(n.cls); if (!P || P.length < 30) continue;
    for (const sg of [-1, 1]) { const R = dice('street' + n.id + sg); for (let s = R.in(6, 14); s < P.length - 6; s += R.in(4, busy ? 13 : 26)) {
      P.at(s, p); if (!inReach(p.x, p.z, BLOCK)) { R(); continue; } const top = n.walk ? .15 : .02, spot = (u, e) => { const l = (p.w / 2 + e) * sg; return [p.x + p.dx * u + p.rx * l, p.z + p.dz * u + p.rz * l]; }, y = (x, z) => { const e = town.outside(x, z); return e < 1.05 ? town.height(x, z) + top : level(x, z) + .02; };
      if (R.is(.55)) { const k = R.of([1, 2, 2, 3, 4]); for (let i = 0; i < k; i++) { let [x, z] = spot(i * .85, 1.95), a = Math.PI / 2 + R.in(-.12, .12); if (!stands(x, z, .95)) { [x, z] = spot(i * 2.1, .5); a = 0; if (!n.walk || !stands(x, z, .5)) continue; } taken.push([x, z, .45]); const c = Math.cos(a) * sg, d = Math.sin(a) * sg; block(x, z).items.push({ t: 'bike', x, y: y(x, z), z, rx: p.rx * c + p.dx * d, rz: p.rz * c + p.dz * d, seed: 'street' + n.id + sg + (s | 0) + i }); } }
      else if (R.is(busy ? .85 : .5)) { const k = R.of([1, 1, 2, 3]), face = Math.atan2(-p.rx * sg, -p.rz * sg); for (let i = 0; i < k; i++) { const [x, z] = spot(i * .62, R.in(.55, 1.5)); if (!stands(x, z, .32)) continue; taken.push([x, z, .3]); block(x, z).people.push(R.of([0, 0, 1, 1, 2, 3, 3, 4, 5, 6]), x, y(x, z), z, k > 1 ? Math.atan2(p.dx, p.dz) + (i % 2 ? Math.PI : 0) : face + R.in(-.7, .7), k > 1 ? 3 : R.of([0, 0, 6]), R(), R(), .45); } } } } }
  return plots;
}
