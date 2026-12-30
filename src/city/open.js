// The shops of one front: where each one is, what it sells, if it is open, where its door is and how many boards it has. The drawing
// (building.js) and the plan of the town streets (src/town/street-plan.js) ask here, so a customer never stands before a closed shop.
import { dice } from './mesh.js';
import { groupOf } from './kinds.js';
import { FRONTS, MIX, LOOK_MIX, GOODS, SOLD } from './fronts.js';

/** a town street without a row of its own takes the row of the old lanes or the general one */
export const factsOf = p => FRONTS[p.street] ?? (p.look ? p.look === 'lane' ? FRONTS.lane : FRONTS.any : FRONTS[p.zone]) ?? FRONTS.any;
/** half the width of the wall between two doors: wide and painted in the bike market */
export const pierOf = p => p.street === 'bikes' ? .3 : .17;
/** width of one shop of this house, in metres, before it is fitted to the front */
export const pitchOf = p => dice(p.id + 'pitch').of([2.9, 3.3, 3.7, 4.2]);
/** the white verandas of Commercial Market are in the film of November 2026. The photos of 2024 show none south of this line, so they stand north of it. The exact place is a guess */
const NORTH = -3950;
/** depth of the veranda with white pillars before the shops of this front, 0 without one. The floor (floorOf) reaches from the wall line inwards */
export const verandaOf = (p, e) => { if (p.real || e.a[1] > NORTH && p.street === 'market') return 0; const K = factsOf(p), deep = (e.inner ?? 3) - 1.15; return K.veranda && p.lv > 1 && deep > .95 && e.len > 3 && e.dg > .3 && dice(p.id + 'veranda').is(K.veranda) ? Math.min(1.7, deep) : 0; };
/** height of that floor above the ground: four steps where there is room for them */
export const floorOf = e => { const low = e.low ?? 9; return low > 1.2 ? .62 : low > .74 ? .46 : low > .36 ? .31 : .16; };
const pick = (q, [a, b]) => { const v = q(); return v < a ? 0 : v < a + b ? 1 : 2; }, STATE = ['open', 'half', 'shut'];

/** p = a house of prep(), e = one of its walls. u0, u1 and door: metres along the wall from e.a. shop: the real shop of shops.json, if one hangs here.
 *  boards: how many over each other. spare: real shops that found no door. [] for a wall without shops */
export function shopsOf(p, e) {
  if (!p.shopish || p.civic || !e.street || e.yard || e.hide > 2) return [];
  if (e.units) return e.units; const W = e.len, K = factsOf(p), n = Math.max(1, Math.round(W / pitchOf(p))), bw = W / n, slot = Array(n).fill(null), spare = [], units = [], seen = [];
  for (const s of e.shops.slice().sort((a, b) => a.t - b.t || (a.id < b.id ? -1 : 1))) { let i = Math.min(n - 1, Math.max(0, Math.floor(s.t * n))), k = 0; while (slot[i] && k++ < n) i = (i + 1) % n; if (slot[i]) spare.push(s); else slot[i] = s; }
  for (let i = 0; i < n; i++) { const shop = slot[i], u = { i, k: 1, shop }; if (shop?.big && bw < 5) { if (i + 1 < n && !slot[i + 1]) { u.k = 2; i++; } else if (units.length && !units.at(-1).shop && units.at(-1).k === 1) { units.pop(); u.i--; u.k = 2; } } units.push(u); } // a big shop takes two bays
  if (p.real) { units.length = 0; const k = W / p.real.w; if (e === p.main && p.real.open !== false) p.real.shops?.forEach((s, i) => units.push({ i, k: 1, real: s, u0: s.u[0] * k, u1: i === p.real.shops.length - 1 ? W : s.u[1] * k, shop: s.board ? { id: p.id + '/s' + i, front: s.open ? 'stall' : p.real.face || !/food|tea|auto|grocery|home/.test(s.trade) ? 'glass' : undefined } : null })); } // a building of src/town/real-shops.js
  if (!p.real && !p.board && n > 1 && n < 4 && W < 9.5 && units.filter(u => u.shop).length < 2 && dice(p.id + 'one').is(K.one)) { const shop = units.find(u => u.shop)?.shop ?? null; units.length = 0; units.push({ i: 0, k: n, shop }); } // one owner, one board over the whole front
  for (const u of units) {
    const q = dice(p.id + ':' + e.a[0].toFixed(1) + u.i), type = u.shop?.front; if (!u.real) { u.u0 = u.i * bw; u.u1 = (u.i + u.k) * bw; } u.trade = u.real ? u.real.trade : u.shop ? groupOf(u.shop.kind) : tradeOf(p, q, seen, K);
    u.state = (e.inner ?? 9) < .6 ? 'shut' : u.real?.wall ? 'shut' : u.real?.state ? u.real.state : u.real && u.shop ? 'open' : type === 'glass' || type === 'stall' ? 'open' : type === 'shutter' ? q.is(.6) ? 'open' : 'shut' : STATE[pick(q, K.open)];
    const o = pierOf(p), w = u.u1 - u.u0 - o * 2, d = Math.min(w, q.in(.95, 1.5)), a = u.u0 + o + (w - d) * q.of([.15, .5, .5, .85]); u.glass = type === 'glass' || type !== 'stall' && (verandaOf(p, e) > 0 || p.look === 'lane' && u.trade === 'jewel' || !/food|tea|grocery|auto|landa/.test(u.trade) && !(p.row && !p.look) && q.is(K.glass)); u.door = u.state === 'open' && !u.glass ? [u.u0 + o, u.u1 - o] : [a, a + d]; // an open shop without glass is open from wall to wall
    if (u.real && p.real.face && !u.shop) u.glass = !u.real.open; const v = q(), [one, two, three] = K.boards; u.boards = u.real && p.real.face ? 1 : u.shop ? Math.max(1, v < one ? 1 : v < one + two ? 2 : 1) : v < one ? 1 : v < one + two ? 2 : v < one + two + three ? 3 : 0;
  }
  if (e.names) units.forEach((u, i) => { const c = e.names[i]; if (c === '_') u.boards = 0; else if (c && c !== '-') u.name = c < '{' ? parseInt(c, 36) : c.charCodeAt(0) - 220; }); // dealt out along the street (src/town/shop-names.js). _: no board
  Object.defineProperty(units, 'spare', { value: spare }); Object.defineProperty(e, 'units', { value: units, configurable: true }); return units; // not part of the saved plan
}
/** neighbouring shops sell different things, but a street keeps to its trade */
function tradeOf(p, q, seen, K) {
  const own = p.trade; if (p.look) return q.is(.84) && own ? own : q.of(K.mix ?? LOOK_MIX[p.look] ?? MIX.mid); if (own && q.is(p.row ? .85 : .55)) return own;
  const list = MIX[p.zone] ?? MIX.mid; let k = q.of(list); for (let i = 0; i < 5 && seen.slice(-3).includes(k); i++) k = q.of(list); seen.push(k); return k;
}

/** Yard walls and shop fronts do not go together. A wall right before a row of shops goes away: the ground before the shops is open, as
 *  before the plazas of the real streets. A wall that hides only a part of a front stays, and the house behind it is a home: no shop, no board.
 *  Returns the walls that go. walls: things { k: 'w', x, z, rx, rz, w } of the plan */
export function yards(plots, walls) {
  const F = plots.flatMap(p => p.E.filter(e => e.street && p.shopish && !p.civic && !(e.hide > 2)).map(e => ({ p, e, x: e.a[0] + e.rx * e.len / 2, z: e.a[1] + e.rz * e.len / 2 }))), gone = new Set(), of = new Map();
  for (const o of walls) { if (o.k !== 'w') continue; const mx = o.x + o.rx * o.w / 2, mz = o.z + o.rz * o.w / 2, hit = [];
    for (const f of F) { const { e } = f; if (Math.hypot(f.x - mx, f.z - mz) > 14 + (e.len + o.w) / 2) continue; const at = (x, z) => { const a = x - e.a[0], b = z - e.a[1]; return [a * e.rx + b * e.rz, a * e.nx + b * e.nz]; }, [u0, d0] = at(o.x, o.z), [u1, d1] = at(o.x + o.rx * o.w, o.z + o.rz * o.w); if (Math.max(d0, d1) < .15 || Math.min(d0, d1) < -.6 || Math.min(d0, d1) > 11 || Math.abs(o.rx * e.rx + o.rz * e.rz) < .7) continue; const a = Math.max(0, Math.min(u0, u1)), b = Math.min(e.len, Math.max(u0, u1)); if (b - a > .4) hit.push([f, a, b]); }
    if (!hit.length) continue; of.set(o, hit); if (hit.reduce((n, [, a, b]) => n + b - a, 0) > o.w - .7) gone.add(o); }
  for (const [o, hit] of of) if (!gone.has(o)) for (const [f, a, b] of hit) if (b - a > Math.min(1.2, f.e.len * .3)) f.e.yard = true;
  return gone;
}

/** finds the open shop that a place on the ground lies before, up to 7 m from its door. fronts: [{ p, e }] */
export function shopFinder(fronts) {
  const G = 8, grid = new Map(), key = (x, z) => Math.floor(x / G) * 100003 + Math.floor(z / G);
  for (const { p, e } of fronts) for (const u of shopsOf(p, e)) { if (u.state === 'shut') continue; const o = { p, e, u }, had = new Set(); for (let a = u.u0; a <= u.u1 + .01; a += (u.u1 - u.u0) / 3) for (let d = 0; d <= 7; d += 3.5) { const k = key(e.a[0] + e.rx * a + e.nx * d, e.a[1] + e.rz * a + e.nz * d); if (!had.has(k)) { had.add(k); (grid.get(k) ?? grid.set(k, []).get(k)).push(o); } } }
  return (x, z) => { let b = null, bd = 7; for (const o of grid.get(key(x, z)) ?? []) { const { e, u } = o, a = x - e.a[0], c = z - e.a[1], v = a * e.rx + c * e.rz, d = a * e.nx + c * e.nz; if (d > 0 && d < bd && v > u.u0 - .1 && v < u.u1 + .1) { bd = d; b = o; } } return b; };
}
/** the thing t for a place before this shop: itself, another thing that the shop sells, or null where nothing is sold. kinds: what the street has at all */
export const soldAt = (shop, t, R, kinds) => { if (!SOLD.has(t)) return t; const own = shop && GOODS[shop.u.trade]; if (!own) return null; if (own.includes(t)) return t; const both = own.filter(k => kinds.includes(k)); return both.length ? R.of(both) : own.length && R.is(.5) ? R.of(own) : null; };
