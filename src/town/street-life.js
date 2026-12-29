// Who parks and who stands beside the town streets, and why. Part of the plan (street-plan.js), which gives the tools in K.
// Rules (owner, December 2026): a bike belongs to an open shop, to a visitor or to a house. The way to an open door stays free. A person sells,
// buys, talks, waits, repairs or sits, and looks at what he does. Nobody stands before a closed shutter and looks at it.
// Seen in the films of Circular Road and Commercial Market (docs/TOWN-LIFE.md): dealers put their bikes close together with the front to the road,
// all on the side stand. Visitors park alone, in twos and threes, at 20 to 70 degrees, most with the back to the road, near the kerb or at the step.
import { dice } from '../city/mesh.js';
import { FOOT, FIT } from '../city/sizes.js';
import { KINDS, kindOf } from './street-kinds.js';
import { shopsOf } from '../city/open.js';
import { POSE, clothes } from '../city/people.js';
import { paintFor } from '../ride/mix.js';

/** for 20 m of one side of the street: motorbikes of visitors where shops are open (for the streets of the bike market with the rows of the dealers), parked cars and rickshaws,
 *  people who stand or sit (walkers come on top). Commercial Market has 6 to 16 bikes and 8 to 15 people at night (November 2026), but 2 bikes and 1 to 2 people
 *  at noon (eleven photos of July 2024): the plan takes a number between them. market, arches, bikes, print, chowk, sixth, avenue, leafy, carts, gold: from counts in films and photos (docs/TOWN-LIFE.md; .pindi-data/real/). All others: an estimate */
const COUNT = {
  market: [5.5, 5, 7], arches: [1, 0, 9], archlane: [0, 0, 14], bikes: [20, 1.4, 6.5], print: [5, 3.4, 9], kohati: [6, .5, 9], jamia: [6, .6, 9], carts: [5.5, 2, 10], avenue: [3.4, 5.5, 4.5], leafy: [2.6, 2.4, 7], asghar: [6, 1, 9], sixth: [8, 4.2, 7], homes: [3.5, 1.2, 5], chowk: [2.5, 1.6, 13], kartar: [5, 0, 13], beds: [4, 0, 9],
  street: [6, .9, 8], trunk: [6, .8, 9], kashmir: [9, 1.6, 9], haider: [8, 1.5, 9], adamjee: [9, 1.1, 10], carpets: [6, .9, 8], station: [6, 1.4, 9], clinics: [8, 1.3, 9], saddar: [8, 1.1, 9], gold: [6, .1, 8.5], books: [6, 0, 11], used: [4, 0, 13], bazaar: [5, 0, 11], kalan: [5, 0, 13], walk: [0, 0, 99],
  grain: [4, .5, 10], sweets: [4, .3, 12], medicine: [8, .4, 11], greens: [3, .5, 12], electric: [9, 1.2, 10], parts: [7, 1.4, 7], mixed: [7, .9, 9], lane: [3, .1, 5],
};
/** the same by night, where it is much fuller than by day: Commercial Market (film yHsts0tdhkU of November 2026, 06:10 to 06:35: 6 to 16 bikes, 3 to 6 cars, 8 to 15 people for 20 m) */
const NIGHT = { market: [16, 4.5, 13] };
const nameOf = new Map(Object.entries(KINDS).map(([k, v]) => [v, k]));
/** how many buyers a thing has, and how far its front is from its middle */
const BUYERS = { fruitcart: [0, 1, 1, 2, 2], rehri: [0, 1, 1, 2], cart: [0, 1, 1, 2], fruit: [1, 1, 2], juice: [1, 2, 2, 3], tikka: [1, 2, 2, 3], chai: [0, 1], degh: [1, 1, 2, 3], umbrella: [0, 1, 1, 2], rack: [0, 1, 1, 2], shoewall: [0, 1, 1, 2], swatch: [0, 1, 1, 2], dummies: [0, 0, 1, 2], glasscase: [0, 1, 1, 2], heap: [1, 1, 2, 3], shoerow: [0, 1, 1, 2], bookpile: [0, 1, 1, 2], trunks: [0, 0, 1], rugs: [0, 0, 1, 2], charpai: [0, 0, 1], pots: [0, 0, 1], sacks: [0, 0, 1], crates: [0, 0, 1], spread: [0, 1, 2, 2], barrow: [0, 1, 1] };
const FRONT = { umbrella: .4, chai: 1.5 }, CARTS = /^(fruitcart|rehri|cart|fruit|barrow|umbrella)$/, LADIES = /^(rack|shoewall|swatch|dummies|glasscase|heap|shoerow)$/;
/** a white or pale Mehran: a seed for which choose() of city/parked.js takes that model and that paint */
const FIRST = 5 / 28, paleCar = seed => { for (let n = 0; n < 90; n++) { const id = seed + '-' + n, q = dice('parked' + (dice('car' + id)() * 1e6 | 0)); if (q() >= FIRST) continue; const c = paintFor('mehran', q); if (Math.min(c >> 16, c >> 8 & 255, c & 255) > 190) return id; } return seed; };
/** a seed for the second of two men, so that he wears another colour than the first (person() in street-plan.js draws the clothes from the seed) */
const coat = (kind, seed) => { const R = dice(seed + 'who'); return clothes(kind, R(), R())[0]; }, unlike = (k0, a, k1, b) => { for (let n = 0; n < 12; n++) { const c = coat(k0, a), d = coat(k1, b + (n || '')); if ([16, 8, 0].reduce((s, v) => s + Math.abs((c >> v & 255) - (d >> v & 255)), 0) > 90) return b + (n || ''); } return b; };
/** model and paint of a parked vehicle: as choose() of city/parked.js draws them from its seed. No two alike stand side by side */
const carLook = (t, id) => { const q = dice('parked' + (dice(t + id)() * 1e6 | 0)), list = Object.entries(FIT[t]); let k = q() * list.reduce((a, b) => a + b[1], 0), m = list[0][0]; for (const [n, v] of list) if ((k -= v) < 0) { m = n; break; } return [m, m === 'park-auto' ? dice(t + id)() : paintFor(m.replace('park-', ''), q)]; };
const alike = (a, b) => a && b && a[0] === b[0] && (a[0] === 'park-auto' ? Math.abs(a[1] - b[1]) < .13 : [16, 8, 0].reduce((s, v) => s + Math.abs((a[1] >> v & 255) - (b[1] >> v & 255)), 0) < 110);
const another = (t, id, last) => { for (let n = 0; n < 9; n++) { const s = id + (n ? '.' + n : ''); if (!alike(carLook(t, s), last)) return s; } return id; };
const MIX = ['car', 'car', 'car', 'car', 'car', 'van', 'rickshaw'];
const NOBODY = [0, 0, 0], MEN = [0, 0, 0, 1, 1, 2, 3, 3], ALL = [0, 0, 0, 1, 1, 2, 3, 4, 5, 6], WORK = [0, 0, 3, 3, 6], PI = Math.PI;

/** somebody rests in the shade of a tree on the middle strip: he squats at the trunk and looks at the road (photos of Commercial Market Road, July 2024) */
export function restAt(person, x, z, trunk, y, S, id, R) { if (!R.is(.4)) return; const n = R.of([1, 1, 1, 2]), a0 = R() * 6.28; for (let i = 0; i < n; i++) { const a = a0 + i * 1.1, r = trunk + .42; person(R.of([0, 0, 1, 2, 3]), x + Math.sin(a) * r, z + Math.cos(a) * r, a + (n > 1 ? (i ? -.5 : .5) : 0), POSE.crouch, id + 'rest' + i, { S, y }); } }

export function lifeOf(K) {
  const { sides, fronts, put, person, turned, look, space, claims, land, count } = K, DOOR = c => c.tag === 'door', tally = new Map(), of = kind => (by ? NIGHT[nameOf.get(kind)] ?? NOBODY : COUNT[nameOf.get(kind)] ?? COUNT.street); let by = ''; /* 'n' while night() works: other dice, other counts */
  /** one person, as long as this part of the street is not full */
  const say = (kind, x, z, face, pose, id, o) => { const n = K.nearest(x, z), k = n && `${n.S.id}${n.lat < 0 ? 'l' : 'r'}${Math.floor(n.s / 20)}`; if (n && (tally.get(k) ?? 0) >= of(kindOf(n.S, n.s))[2] * (.6 + dice(k)() * .8)) return false; const ok = person(kind, x, z, face, pose, id, o); if (ok && n) tally.set(k, (tally.get(k) ?? 0) + 1); return ok; };
  const to = (x, z, ax, az) => Math.atan2(ax - x, az - z), room = (T, s, most = 7.5) => { const e = look(T, s, most); return e === null ? most : e || 0; };

  // ---- the shops: which one is before a place?
  const shops = [], grid = new Map(), key = (i, j) => i * 100003 + j;
  for (const { p, e } of fronts) for (const u of shopsOf(p, e)) { const m = (u.u0 + u.u1) / 2, q = { p, e, u, open: u.state !== 'shut', x: e.a[0] + e.rx * m, z: e.a[1] + e.rz * m }; shops.push(q); const k = key(Math.floor(q.x / 8), Math.floor(q.z / 8)); (grid.get(k) ?? grid.set(k, []).get(k)).push(q); }
  /** the shop whose front lies before this place: { ...shop, at: metres along the front, d: metres before it } */
  const before = (x, z, far = 8, side = .5) => { let b = null; const i = Math.floor(x / 8), j = Math.floor(z / 8); for (let a = i - 1; a <= i + 1; a++) for (let c = j - 1; c <= j + 1; c++) for (const q of grid.get(key(a, c)) ?? []) { const { e, u } = q, dx = x - e.a[0], dz = z - e.a[1], d = dx * e.nx + dz * e.nz, at = dx * e.rx + dz * e.rz; if (d < -.2 || d > far || at < u.u0 - side || at > u.u1 + side || b && b.d <= d) continue; b = { ...q, at, d }; } return b; };
  const X = (e, u, d) => [e.a[0] + e.rx * u + e.nx * d, e.a[1] + e.rz * u + e.nz * d];
  const trade = q => q.u.trade ?? q.p.trade, dealer = q => trade(q) === 'bikes';
  /** how much of a crowd are women */
  const ladies = kind => { const f = kind.folk ?? ALL; return f.filter(k => k === 4 || k === 5).length / f.length; };
  /** some who belong together */
  const together = (R, kind, n) => { const w = ladies(kind); if (R.is(w * 1.3)) return (n > 3 ? R.of([[4, 5, 6, 0], [4, 4, 7, 5], [0, 4, 7, 6], [5, 4, 4, 5]]) : n > 2 ? R.of([[4, 5, 6], [4, 4, 7], [0, 4, 7], [5, 4, 4], [4, 0, 6]]) : R.of([[4, 5], [4, 4], [0, 4], [4, 7], [5, 6], [0, 5]])); return n > 3 ? [0, 1, 3, 0] : n > 2 ? R.of([[0, 1, 0], [3, 3, 3], [0, 2, 1], [0, 0, 6], [3, 0, 1]]) : R.of([[0, 1], [0, 0], [3, 3], [2, 0], [1, 1], [0, 3], [2, 1]]); };
  const lone = (R, kind) => R.of((kind.folk ?? ALL).filter(k => k < 6));

  /** first of all: the way to each open door stays free of bikes and goods. People may stand there */
  function doors() {
    for (const q of shops) { if (!q.open) continue; const { p, e, u } = q, R = dice(p.id + 'door' + e.a[0] + u.u0), w = Math.min(dealer(q) ? .3 : .42, (u.door[1] - u.door[0]) / 2), c = u.door[1] - u.door[0] > 1.7 ? R.in(u.door[0] + w + .1, u.door[1] - w - .1) : (u.door[0] + u.door[1]) / 2; q.way = [c - w, c + w]; const first = p.kind?.level ? .7 : 1; let deep = first; const full = R.is(p.kind?.level ? .16 : .28) ? 5 : first; /* one shop in four also keeps the way to the road open */ for (; deep < full; deep += .3) { const a = X(e, c, (e.low ?? 0) + deep); if (K.outside(...a) < .3 || space.ground(...a, c => c.tag !== 'gone')) break; }
      const a = X(e, c - w, (e.low ?? 0) + .03), b = X(e, c + w, (e.low ?? 0) + .03), poly = [a, b, [b[0] + e.nx * deep, b[1] + e.nz * deep], [a[0] + e.nx * deep, a[1] + e.nz * deep]], y = land(...a); claims.add(poly, y - .3, y + 1.9, 'door', 'door' + p.id); } }

  // ---- motorbikes
  const NARROW = [-.3, .3, -.98, .98, 1.38];
  /** he waits on his bike, stands beside it, or a mechanic squats there. The bike is the thing `it` */
  function rider(it, T, R, id, repairs) {
    const S = T.S, side = R.is(.75) ? -1 : 1, w = { with: 'bike' + it.seed, S }, fx = it.rz, fz = -it.rx;
    if (repairs) { const f = R.in(-.25, .3), ok = [side, -side].find(b => { const x = it.x + it.rx * b * .74 + fx * f, z = it.z + it.rz * b * .74 + fz * f; return say(R.of([0, 3, 3]), x, z, to(x, z, it.x + fx * .1, it.z + fz * .1), POSE.crouch, id + 'fix', { S }); }); if (!ok) return false; const x = it.x + it.rx * ok * .74, z = it.z + it.rz * ok * .74; it.up = true; if (R.is(.6)) { const a = it.x + it.rx * ok * 1.05 - fx * .95, b = it.z + it.rz * ok * 1.05 - fz * .95; say(R.of(MEN), a, b, to(a, b, x, z), R.of([POSE.fold, POSE.stand, POSE.phone]), id + 'watch', { S }); } return true; }
    if (R.is(.5)) { if (say(R.of([0, 0, 3, 3, 1]), it.x - fx * .24, it.z - fz * .24, Math.atan2(fx, fz), POSE.ride, id + 'on', w)) it.up = true; }
    else { const f = R.in(-.35, .25), x = it.x + it.rx * side * .8 + fx * f, z = it.z + it.rz * side * .8 + fz * f; say(R.of([0, 0, 1, 3, 3]), x, z, to(x, z, it.x + fx * .3, it.z + fz * .3), R.of([POSE.look, POSE.look, POSE.phone, POSE.stand]), id + 'own', { S }); }
  }
  /** the bike market of Circular Road (film GrGy3WJ6Aic, 00:11 to 01:50 and 04:57 to 06:14): before nearly every bay new and used bikes stand handlebar to handlebar, the nose to
   *  the road. A second row stands turned at the edge of the asphalt. Between them men sit on chairs and look at the bikes, a mechanic squats beside one, and here and there a white
   *  Mehran takes a place at the edge. 12 to 22 bikes for 20 m. stock: how many stand on each 10 m of a side, for visitors() */
  const stock = new Map(), day = { bike: new Map(), car: new Map() }, bucket = (n, s) => `${n.S.id}${n.lat < 0 ? 'l' : 'r'}${Math.floor(s / 10)}`, note = (it, map) => { const n = K.nearest(it.x, it.z); if (n) { const k = bucket(n, n.s); map.set(k, (map.get(k) ?? 0) + 1); } };
  /** how many stand there already on the 10 m from s: those of the dealers, and by night those of the day */
  const stood = (T, ten, map) => { const c = T.spot(Math.min(T.P.length - .5, ten * 10 + 5), 1), n = K.nearest(c.x, c.z); return n?.S === T.S ? map.get(bucket(n, ten * 10)) ?? 0 : 0; };
  function market(q) {
    const { p, e, u } = q, id = `${p.id}:M${e.a[0] | 0}:${u.i}`, R = dice(id), low = (e.low ?? .1) + .1, W = u.u1 - u.u0, S = p.S, o = { S, kerb: .14, foot: NARROW }, wide = a => .98 * Math.abs(Math.cos(a)) + .34 * Math.abs(Math.sin(a));
    const reach = t => { let d = low; for (; d < 8; d += .1) { const a = X(e, u.u0 + W * t, d + .1); if (K.outside(...a) < .16 || space.ground(...a, c => c.tag !== 'gone' && c.tag !== 'door')) break; } return d - low; }, deep = Math.max(reach(.2), reach(.5), reach(.8)); if (deep < 1.2 || W < 1.4) return;
    const bike = (s, d, a, name) => { const c = Math.cos(a), n = Math.sin(a), [x, z] = X(e, s, d), it = put('bike', x, z, -(e.rx * c + e.nx * n), -(e.rz * c + e.nz * n), `${id}${name}${Math.round(s * 100)}`, o); if (it) note(it, stock); return it; };
    const own = q.open && /^(bikes|auto)$/.test(trade(q)), quota = Math.max(2, Math.round(W / 20 * (own ? R.in(30, 40) : R.in(26, 36)))), a1 = [R.is(.7) ? R.in(-.07, .07) : R.of([1, -1]) * R.in(.16, .34), .8, 1, 1.15, 1.35].find(a => wide(a) * 2 <= deep) ?? 1.45, inner = wide(a1) * 2, left = deep - inner, fits = [.35, .5, .65, .8, .95, 1.1, 1.25, 1.45].filter(a => wide(a) * 2 + .1 <= left), two = fits.length > 0, a2 = two ? R.of(fits.slice(0, 3)) : 0; // turned as little as the ground allows, so that they stand close
    // the car of the film. Where the ground before the shop is too shallow it stands beside the shop, at the same edge
    if (p.real?.edge === 'mehran') { const own = R.is(.8) ? 1 : -1; for (const m of [...(left > 1.9 ? [W / 2] : []), -2.5, W + 2.5, -3.2, W + 3.2, -4, W + 4, -5, W + 5, -6.5, W + 6.5]) if ([.97, 1.2, 1.5].some(back => put('car', ...X(e, u.u0 + m, low + deep - back), e.rx * own, e.rz * own, paleCar(id), { S, kerb: .14 }))) break; }
    // chairs first, at one end of the front: who sits there has the bikes before him
    const end = R.is(.5) ? 1 : -1; if (q.open && W > 3.4 && R.is(.62)) { const it = put('chairs', ...X(e, end > 0 ? u.u1 - .82 : u.u0 + .82, low + .42 + R.in(0, .5)), e.rx, e.rz, id + 'seat', { S }); if (it) sitters(it, S, id); }
    /** one row, from one end to the other: groups without a gap, then room for a man */
    const row = (most, from, to, step, name, place) => { const all = []; let run = R.of([7, 8, 9, 10, 12]); for (let s = from, dir = Math.sign(to - from), i = 0; (to - s) * dir > 0 && all.length < most;) { const it = place(s, i); if (!it) { s += .12 * dir; continue; } all.push(it); i++; s += (step + R.in(-.01, .05)) * dir; if (!--run) { run = R.of([6, 7, 8, 9]); s += R.in(.45, .95) * dir; } } return all; };
    const up = R.is(.72), n1 = two ? Math.ceil(quota * .55) : quota, A = [u.u0 + .22, u.u1 - .22], [f, t] = end > 0 ? A : [A[1], A[0]], first = row(n1, f, t, Math.min(.62 / Math.cos(a1), 1.98 / Math.max(.1, Math.abs(Math.sin(a1)))), 'a', (s, i) => { const it = bike(s, low + inner / 2 + R.in(0, .13), a1 + R.in(-.075, .075), 'a'); if (it) { it.sale = own; it.up = own ? up : R.is(.4); if (two && i % 2) it.plain = true; } return it; });
    let second = []; if (two) {
      const d = low + deep - wide(a2) - .02, way = R.of([1, -1]) * (R.is(.6) ? 1 : -1); // a used bike on its side stand, each a little different
      if (left > 1.9 && W > 5.4 && !p.real && R.is(.2)) { // before a real shop only where the film shows one: above
        const [x, z] = X(e, u.u0 + W / 2 + R.in(-.5, .5) * (W - 5.2), low + deep - .97), r = R.is(.8) ? 1 : -1; put('car', x, z, e.rx * r, e.rz * r, paleCar(id), { S, kerb: .14 }); }
      const nose = R.is(.6) ? 0 : PI; second = row(quota - first.length, t, f, Math.min(.62 / Math.cos(a2), 1.98 / Math.sin(a2)), 'b', (s, i) => { const h = dice(id + 'b' + Math.round(s * 100)); for (const back of [0, .12, .26]) { const it = bike(s, d - back, way * a2 + h.in(-.05, .05) + nose + (h.is(.08) ? PI : 0), 'b'); if (it) { it.up = h.is(.3); it.sale = h.is(.25); return it; } } return null; });
    }
    // at the bikes: a mechanic, somebody on his seat, men who look at one and talk about the price
    const T = { S }, all = [...second, ...first]; if (all.length > 2 && R.is(.34)) for (const it of [second.at(-1), first.at(-1), second[0], first[0]]) if (it && rider(it, T, R, id + 'fix' + it.seed, true)) break;
    if (second.length && R.is(.3)) rider(R.of(second), T, R, id + 'own');
    if (R.is(.7)) { const n = R.of([1, 2, 2, 3]), m = R.in(u.u0 + .7, u.u1 - .7), d = low + inner + (two ? Math.max(.3, (left - wide(a2) * 2) / 2) : .34); for (let i = 0; i < n; i++) { const [x, z] = X(e, m + (i - (n - 1) / 2) * .62, d + (i & 1) * .1), talks = n > 1 && i === n - 1, [ax, az] = talks ? X(e, m - .3, d) : X(e, m, d - 1.3); say(R.of([0, 0, 1, 3, 2]), x, z, to(x, z, ax, az), talks ? POSE.talk : R.of([POSE.look, POSE.fold, POSE.look]), id + 'buy' + i, { S }); } }
  }
  /** dealers: new and used bikes close together before the glass, front to the road, all with the same turn of the handlebar */
  function dealers() {
    for (const q of shops) { if (q.p.kind === KINDS.bikes && (q.open || dice(q.p.id + 'shut' + q.u.i).is(.9))) { market(q); continue; } /* also before another shop or a shutter: 00:55 and 04:57 */ if (!q.open || !dealer(q)) continue; const { p, e, u } = q, R = dice(p.id + 'deal' + e.a[0] + u.u0), low = (e.low ?? .1) + .1; let deep = 0; for (let d = low; d < 9; d += .3) { const a = X(e, (u.u0 + u.u1) / 2, d); if (K.outside(...a) < .35 || space.ground(...a, c => c.tag !== 'gone' && c.tag !== 'door')) break; deep = d; } deep -= low; if (deep < 1.2) continue;
      const up = R.is(.6), wide = a => .98 * Math.cos(a) + .34 * Math.abs(Math.sin(a)), a1 = R.is(.4) ? R.in(-.1, .1) : R.of([1, -1]) * R.in(.26, .72), a0 = [a1, a1 * .6, R.in(-.05, .05)].find(a => wide(a) * 2 < deep) ?? R.of([.95, 1.05, -.95]), row = (d, share, step, name, back) => { for (let s = u.u0 + .1, i = 0; s < u.u1 - .08;) { if (!R.is(share)) { s += step * R.in(.8, 1.5); continue; } // sold: a gap
        const a = a0 + R.in(-.03, .03), c = Math.cos(a), n = Math.sin(a), [x, z] = X(e, s, d + (i & 1 ? .07 : -.05)), it = put('bike', x, z, -(e.rx * c + e.nx * n), -(e.rz * c + e.nz * n), `${p.id}:${name}${e.a[0] | 0}:${u.i}:${Math.round(s * 100)}`, { S: p.S, kerb: .35, foot: NARROW }); if (!it) { s += .14; continue; } it.sale = true; it.up = up; if (back && i % 2) it.plain = true; i++; s += step / Math.cos(a0) + R.in(-.02, .06); } };
      const h = wide(a0), two = deep > h * 4 + .5 && R.is(.75); row(low + h, .94, .62, 'n', two); if (two) row(low + h * 3 + .12, .8, .66, 'm');
      // the buyer and the salesman look at the bikes from the road side
      if (R.is(.45)) { const d = low + h * (two ? 4 : 2) + .55, m = R.in(u.u0 + .6, u.u1 - .6), n = R.of([1, 2, 2, 3]); for (let i = 0; i < n; i++) { const [x, z] = X(e, m + (i - (n - 1) / 2) * .66, d + (i & 1) * .16), talks = n > 1 && i === n - 1; const [bx, bz] = talks ? X(e, m - .3, d) : X(e, m, d - 1.3); say(R.of([0, 0, 1, 3, 2]), x, z, to(x, z, bx, bz), talks ? POSE.talk : R.of([POSE.look, POSE.fold, POSE.stand]), `${p.id}buy${u.i}${e.a[0] | 0}-${i}`, { S: p.S }); } } } }
  /** the first free place for a vehicle at s metres, between lo and hi metres from the asphalt: from the kerb inwards, or from the shops outwards */
  function park(t, T, s, turns, lo0, hi, seed, back, foot) {
    const f = foot ?? FOOT[t], l = (f[1] - f[0]) / 2, w = (f[3] - f[2]) / 2, level = kindOf(T.S, s).level; for (const a of turns) { const h = Math.abs(Math.cos(a)) * w + Math.abs(Math.sin(a)) * l, lo = !level && hi - .95 >= h * 2 ? Math.max(.95, lo0) : lo0, a0 = lo + h, a1 = hi - h; /* behind the raised strip at the kerb, where the ground is deep enough. On level concrete from the road on, so that the shop doors stay free */ for (let k = 0; k * .2 <= a1 - a0 + 1e-6; k++) { const it = put(t, ...turned(T, s, back ? a1 - k * .2 : a0 + k * .2, a), seed, { S: T.S, foot, kerb: level && !foot ? .14 : undefined }); if (it) return { it, a }; } } return null;
  }
  /** the front before which a place lies, and how far it is from the asphalt to its step */
  const frontAt = (T, s) => { const w = room(T, s, 7.5), c = T.spot(s, Math.max(.4, Math.min(w, 4))), q = before(c.x, c.z, 7.5, .2); return { w, q, deep: q ? Math.max(.4, Math.min(w, 4)) + q.d - (q.e.low ?? 0) - .06 : w - .06 }; };
  /** Sarafa Bazar (film idvK3c8V_9Q, July 2025): where the lane is narrow, single bikes stand flush at a closed shutter, 1 to 3 for 20 m. Where it is wide, 6 to 12 stand at an angle on
   *  one side and 1 to 3 on the other. true: here this side has the many, the one with more room */
  const roomy = new Map(), roomOf = (T, k) => { const id = T.tag + k; let v = roomy.get(id); if (v === undefined) { v = 0; for (let s = k * 65 + 3; s < Math.min(T.P.length - 2, k * 65 + 65); s += 6) v += Math.min(5, frontAt(T, s).deep); roomy.set(id, v); } return v; };
  const rich = (T, s) => { const k = Math.floor(s / 65), o = sides.find(o => o.S === T.S && o.sg !== T.sg); return !o || roomOf(T, k) > roomOf(o, k); };
  /** visitors: alone, in twos and threes, each at his own angle, near an open shop. A house without a shop has one bike now and then */
  function visitors() {
    for (const T of sides) { const { S, P } = T, tag = T.tag + by; let wait = 1, want = dice(tag + 'm')() * 2, had = 0, ten = -1; for (let s = 1.2; s < P.length - 1.6; s += .5) { if (Math.floor(s / 10) !== ten) { ten = Math.floor(s / 10); had += stood(T, ten, by ? day.bike : stock); }
      const kind = kindOf(S, s), most = of(kind)[0]; if (!most || K.strip(T, s)) continue; const { w, q, deep } = frontAt(T, s), many = kind.narrow && rich(T, s), lane = kind.narrow && deep < (many ? 1.7 : 2.1), per = kind.narrow ? lane ? 1.6 : many ? 11 : 2.2 : most; want = Math.min(want + per / 40, had + 14); if (deep < (lane ? 1.06 : 1.3)) continue; const open = q?.open, near = !open && [-3.6, 3.6].some(d => frontAt(T, s + d).q?.open);
      let share = lane ? q ? open ? .15 : 1.2 : 0 : open ? 1.2 : q ? near ? per > 9 ? .95 : .5 : .1 : 0; if (!q && w < 6) { const a = T.spot(s, w + .25); if (space.at(a.x, a.z, c => c.tag === 'plot')) share = near ? .3 : .08; }
      // what is still missing on this side comes before the next open shops, in groups with a gap between them
      const owed = want - had; if (!share || owed < wait) continue; const R = dice(tag + 'moto' + Math.round(s * 10)), n = Math.max(1, Math.min(lane || share < .5 ? 1 : 7, Math.round(owed))); if (share < 1 && !R.is(share * .3)) continue;
      // a small group shares one direction. Most have the back to the road; where the ground is narrow they stand more along it
      const base = lane ? R.of([1, -1]) * PI / 2 : deep < 2 ? R.of([1, -1]) * R.in(1.1, 1.5) : R.is(.62) ? R.of([1, -1]) * R.in(.35, 1.05) : R.is(.7) ? R.in(-.22, .22) : R.of([1, -1]) * R.in(1.3, 1.6), nose = R.is(kind === KINDS.market ? .65 : .36) ? 0 : PI, food = open && /^(food|modern)$/.test(trade(q)) && R.is(trade(q) === 'food' ? .22 : .05), back = lane || R.is(.4), side = Math.sign(base || 1), tight = lane || per > 9 && !kind.narrow; /* the bike market: 60 cm from bike to bike, all at nearly the same angle */ let u = s, some = 0;
      for (let i = 0, miss = 0; i < n && miss < 24;) { const flip = nose + (R.is(tight ? .04 : .1) ? PI : 0), own = tight ? R.in(-.05, .05) : R.in(-.17, .17), at = frontAt(T, u + .5), P1 = at.deep > (lane ? 1.06 : 1.3) && park('bike', T, u + .45, [base + own + flip, side * 1.05 + own + flip, side * PI / 2 + own * .4 + flip], .34 + R.in(0, .12), Math.min(at.deep, 6.4), `${tag}v${Math.round(s * 10)}-${i}`, lane || back !== R.is(tight ? .04 : .15), tight ? NARROW : undefined);
        if (!P1) { u += .2; miss++; continue; } const { it, a } = P1; if (!by) note(it, day.bike); const ca = Math.abs(Math.cos(a)), sa = Math.abs(Math.sin(a)); i++; some++; it.up = R.is(.4); if (food && R.is(.75) && !it.front) it.box = true; /* with the front wheel on the kerb the box would reach too far back */ u += tight ? Math.min(.62 / Math.max(.1, ca), 1.96 / Math.max(.1, sa)) - .02 + (R.is(.85) ? R.in(0, .1) : R.in(.3, .8)) : Math.min(ca > .15 ? .84 / ca : 9, sa > .15 ? 1.96 / sa : 9) - .1 + (R.is(.7) ? R.in(0, .3) : R.in(.4, 1.1)); if (open) { const job = /^(bikes|auto)$/.test(trade(q)) ? .13 : 0, r = R(); if (r < job) rider(it, T, R, it.seed, true); else if (r < job + .1) rider(it, T, R, it.seed); } }
      had += some; wait = Math.min(R.of([1, 1, 2, 3, 3, 4, 5]), Math.max(1, per / 2.4)); if (some) s = u + (per > 9 ? R.in(.1, .8) : R.in(.4, 3)); } } }

  /** cars, vans, rickshaws at the kerb, or side by side at an angle where there is room for it: some with the nose to the shops, some with the back */
  function cars() {
    for (const T of sides) { const { S, P } = T, tag = T.tag + by; let wait = 1, want = dice(tag + 'c')(), had = 0, ten = -1, last = null; for (let s = 1.4; s < P.length - 3; s += .5) { const kind = kindOf(S, s), per = of(kind)[1]; if (!per || by && K.strip(T, s)) continue; if (by && Math.floor(s / 10) !== ten) { ten = Math.floor(s / 10); had += stood(T, ten, day.car); }
      const { q, deep, w } = frontAt(T, s + 2); want = Math.min(want + per / 40, had + 8); const owed = want - had; if (owed < wait || deep < 2.3) continue; const R = dice(tag + 'car' + Math.round(s * 10)), id = `${tag}k${Math.round(s * 10)}`; let u = s, some = 0;
      const reach = t => (2.32 * Math.sin(t) + .93 * Math.cos(t)) * 2 + .3, turn = [1.35, 1.1, .85, .62].find(t => reach(t) < deep - (kind.level ? .55 : 0) && (t < 1.3 || R.is(.5))), wish = kind.parks?.filter(t => !/^(loadbike|barrow|donkey)$/.test(t)), near = kind.level ? .16 : .36;
      if (turn && R.is(kind.angled ? .9 : .6)) { const n = Math.min(Math.ceil(owed), R.of([2, 3, 3, 4, 5])), way = R.of([1, 1, -1]); let t = R.of(kind.mix ?? MIX), sort = another(t, id + 'a0', last); /* he waits for the next free place, also when he needs a long one */ for (let i = 0, miss = 0; i < n && miss < (kind.level ? 9 : 4);) { const a = way * turn + R.in(-.06, .06) + (R.is(.3) ? PI : 0), at = frontAt(T, u + 1.2), ok = park(t, T, u + 1.2, [a], .16 + R.in(0, .2), Math.min(at.deep, 7.4), sort); if (!ok) { u += .4; miss++; continue; } if (!by) note(ok.it, day.car); last = carLook(t, sort); i++; some++; t = R.of(kind.mix ?? MIX); sort = another(t, id + 'a' + i, last); u += 1.86 / Math.sin(turn) + R.in(.3, .8); } }
      if (!some) { const t = wish?.length && R.is(.5) ? R.of(wish) : R.of(kind.mix ?? MIX), l = FOOT[t][1], sort = another(t, id, last), ok = park(t, T, s + l, [(R.is(.85) ? 0 : PI) + R.in(-.035, .035)], near + R.in(0, kind.level ? .06 : .14), Math.min(deep, 3.2), sort); if (ok) { if (!by) note(ok.it, day.car); last = carLook(t, sort); some = 1; u = s + l * 2 + R.in(.4, 1.2); } }
      if (some) { had += some; wait = R.of([1, 1, 1, 2, 3]); s = u; } } } }

  // ---- people
  /** those who buy at a thing: before it, or at the two ends of a cart that stands at the kerb */
  function buyers(it, S, seed, R = dice(seed + 'buy')) {
    const list = BUYERS[it.t]; if (!list) return; const kind = K.kindAt(it.x, it.z), f = FOOT[it.t], n = R.of(list), nx = -it.rz, nz = it.rx, d0 = (FRONT[it.t] ?? f[3]) + .36, half = Math.max(.3, f[1] - .25), women = ladies(kind), id = seed + 'b'; let group = null, done = 0;
    if (n > 1 && R.is(.55)) group = together(R, kind, n); for (let i = 0; i < n; i++) { const who = group?.[i] ?? (LADIES.test(it.t) && R.is(women * 1.6) ? R.of([4, 4, 5]) : lone(R, kind));
      for (const [u, d] of [[n > 1 ? (i / (n - 1) - .5) * Math.min(2 * half, n * .62) : R.in(-half, half), d0 + R.in(0, .16)], ...(CARTS.test(it.t) ? [[(i & 1 ? 1 : -1) * (f[1] + .36), R.in(-.2, .3)], [(i & 1 ? -1 : 1) * (f[1] + .36), R.in(-.3, .2)]] : [[R.in(-half, half), d0 + .5]])]) { const x = it.x + it.rx * u + nx * d, z = it.z + it.rz * u + nz * d; if (!say(who, x, z, to(x, z, it.x + it.rx * u * .55, it.z + it.rz * u * .55), who > 5 ? POSE.stand : i === 0 && R.is(.4) ? POSE.talk : R.of([POSE.look, POSE.look, POSE.look, POSE.stand, POSE.bag, POSE.fold]), id + i, { S })) continue; done++; break; } }
    return done; }
  /** two men on the chairs before a shop: they talk to each other */
  function sitters(it, S, seed) {
    const R = dice(seed + 'sit'), w = { with: it.t + it.seed, S }, face = Math.atan2(-it.rz, it.rx), at = (u, d) => [it.x + it.rx * u - it.rz * d, it.z + it.rz * u + it.rx * d];
    if (it.t === 'chairs') { const q = dice(it.t + it.seed); q(); q(); const two = q.is(.55), first = R.is(.8), second = two && R.is(first ? .7 : .3), k0 = R.of([0, 0, 1, 2, 2]), k1 = R.of([0, 1, 2, 3].filter(k => k !== k0)); if (first) say(k0, ...at(-.38, 0), face - (second ? .35 : R.in(-.2, .2)), POSE.sit, seed + 's0', { ...w, seat: .45 }); if (second) say(k1, ...at(.36, 0), face + .35, POSE.sit, unlike(k0, seed + 's0', k1, seed + 's1'), { ...w, seat: .45 }); if (first && !second && R.is(.35)) { const [x, z] = at(-.2, .95); say(R.of(MEN), x, z, to(x, z, ...at(-.38, 0)), R.of([POSE.talk, POSE.tea]), seed + 's2', { S }); } }
    else if (it.t === 'bench') { const n = R.of([0, 1, 1, 2]); for (let i = 0; i < n; i++) say(R.of([0, 1, 2, 2, 4]), ...at(n > 1 ? .4 + i * .85 : R.in(.35, 1.3), .16), face + (n > 1 ? (i ? .3 : -.3) : R.in(-.2, .2)), POSE.sit, seed + 's' + i, { ...w, seat: .46 }); }
    else if (it.t === 'charpai' && R.is(.4)) say(R.of([0, 1, 2]), ...at(R.in(-.5, .5), .3), face + R.in(-.2, .2), POSE.sit, seed + 's', { ...w, seat: .42 }); }
  /** before an open shop: one who looks at what lies there, some who talk to the shopkeeper, or he waits at his door and looks at the street */
  function shoppers(share) {
    for (const q of shops) { if (!q.open) continue; const { p, e, u } = q, kind = p.kind; if (by && !of(kind)[2]) continue; const S = p.S, R = dice(p.id + by + 'shop' + e.a[0] + u.u0), low = Math.max(.1, e.low ?? .1), id = `${p.id}${by}c${e.a[0] | 0}:${u.i}`, m = q.way ? (q.way[0] + q.way[1]) / 2 : (u.u0 + u.u1) / 2, crowd = kind?.crowd ?? .35;
      const out = Math.atan2(e.nx, e.nz), keeper = R.is(.3 * share), n = R.is(crowd * .85 * share) ? R.of([1, 1, 2, 2, 3]) : 0; let k = null; if (keeper) { const a = u.u0 + .35 + (R.is(.5) ? 0 : u.u1 - u.u0 - .7), [x, z] = X(e, a, low + .34); if (say(R.of([0, 0, 1, 1, 2, 3]), x, z, n ? to(x, z, ...X(e, m, low + 1)) : out + R.in(-.5, .5), n ? POSE.talk : R.of([POSE.fold, POSE.stand, POSE.phone, POSE.tea]), id + 'k', { S })) k = [x, z]; }
      const g = n > 1 ? together(R, kind ?? {}, n) : [lone(R, kind ?? {})]; for (let i = 0; i < n; i++) { const [x, z] = X(e, m + (i - (n - 1) / 2) * .64 + R.in(-.06, .06), low + .5 + R.in(0, .5) + (i & 1) * .12); const talks = i === 1 && !k && R.is(.4), [ax, az] = talks ? X(e, m - .4, low + .6) : k && !i ? k : X(e, m + (i - (n - 1) / 2) * .3, -1); say(g[i], x, z, to(x, z, ax, az), g[i] > 5 ? POSE.stand : talks || k && !i ? POSE.talk : R.of([POSE.look, POSE.stand, POSE.stand, POSE.bag, POSE.fold]), id + i, { S }); } } }
  /** some who talk in a circle */
  function circle(T, s, e, R, id, n, o = {}) { const kind = kindOf(T.S, s), g = together(R, kind, n), a0 = R() * 6.28, c = T.spot(s, e), r = n === 2 ? .42 : n === 3 ? .5 : .62, l = R() * n | 0; let some = 0; for (let i = 0; i < n; i++) { const a = a0 + i / n * 6.28, q = T.spot(s + Math.cos(a) * r, Math.max(.6, e + Math.sin(a) * r)); if (say(g[i], q.x, q.z, to(q.x, q.z, c.x, c.z) + R.in(-.2, .2), i === l ? POSE.talk : g[i] > 5 ? POSE.stand : R.of([POSE.stand, POSE.fold, POSE.stand, POSE.bag, POSE.tea]), id + '-' + i, { S: T.S, ...o })) some++; } return some; }
  // what stands near a place: goods to look at, a bike to stand beside
  let things = null; const nearThings = (x, z) => { if (!things) { things = new Map(); for (const b of K.blocks.values()) for (const it of by && b.lateItems ? [...b.items, ...b.lateItems] : b.items) if (BUYERS[it.t] || it.t === 'bike') { const k = key(Math.floor(it.x / 4), Math.floor(it.z / 4)); (things.get(k) ?? things.set(k, []).get(k)).push(it); } } const o = [], i = Math.floor(x / 4), j = Math.floor(z / 4); for (let a = i - 1; a <= i + 1; a++) for (let b = j - 1; b <= j + 1; b++) for (const it of things.get(key(a, b)) ?? []) o.push(it); return o; };
  /** somebody alone at this place: what does he do here? null = nothing, so nobody stands here */
  function reason(x, z, R) {
    let b = null, m = 1.7; for (const it of nearThings(x, z)) { const d = Math.hypot(it.x - x, it.z - z) - (it.t === 'bike' ? .35 : 0); if (d < m) { m = d; b = it; } } if (b) return { face: to(x, z, b.x, b.z), pose: b.t === 'bike' ? R.of([POSE.phone, POSE.phone, POSE.look]) : R.of([POSE.look, POSE.look, POSE.stand, POSE.bag]) };
    const q = before(x, z, 3.2); if (q?.open) return { face: Math.atan2(-q.e.nx, -q.e.nz) + R.in(-.35, .35), pose: R.of([POSE.stand, POSE.bag, POSE.fold, POSE.look]) }; if (q && q.d < 1.1 + (q.e.low ?? 0)) return { face: Math.atan2(q.e.nx, q.e.nz) + R.in(-.3, .3), pose: R.of([POSE.phone, POSE.phone, POSE.fold]) }; /* with his back to the shutter, and his telephone */ return null; }
  /** the free ground between bikes and goods: they talk, or look at what lies there */
  function mingle(name, share, step, only) {
    things = null; for (const T of sides) { const { S, P, tag } = T; for (let s = 1.5; s < P.length - 1.5; s += step) { const kind = kindOf(S, s), R = dice(tag + name + s.toFixed(1)); if (!kind.crowd || by && !of(kind)[2] || only && !kind.full || K.strip(T, s) || !R.is(kind.crowd * share)) continue; /* nobody strolls on the strip between two roads */ const w = room(T, s, 6); if (w < 1.05) continue;
      for (let k = 0; k < 4; k++) { const e = R.in(.62, w - .34), m = s + R.in(-.4, .4), id = tag + name + s.toFixed(1); if (w > 1.5 && R.is(.62)) { if (circle(T, m, e, R, id, R.of(w > 2.2 ? [2, 2, 2, 3, 3, 4] : [2]))) break; continue; } const q = T.spot(m, e), why = reason(q.x, q.z, R); if (why && say(lone(R, kind), q.x, q.z, why.face, why.pose, id, { S })) break; } } } }
  /** they want to cross, or wait for a rickshaw: at the kerb, with their eyes on the vehicles that come */
  function waiting() { for (const T of sides) { const { S, P, tag } = T; if (P.w[0] < 5) continue; for (let s = 9 + dice(tag + 'w')() * 30; s < P.length - 8;) { const kind = kindOf(S, s), R = dice(tag + 'wait' + Math.round(s)); if (kind.crowd && room(T, s, 3) > 1.1 && (!K.strip(T, s) || R.is(.35))) { const [x, z, rx, rz] = turned(T, s, .64, 0), face = Math.atan2(rx * .85 + rz * .5, rz * .85 - rx * .5), g = R.is(.5) ? [lone(R, kind)] : together(R, kind, 2); g.forEach((k, i) => say(k, x + rx * i * -.6, z + rz * i * -.6, face + R.in(-.2, .2), k > 5 ? POSE.stand : R.of([POSE.bag, POSE.stand, POSE.phone]), `${tag}w${Math.round(s)}-${i}`, { S })); } s += R.in(30, 64); } } }
  /** men on the step of an open shop */
  function steps() { for (const q of shops) { const { p, e, u } = q; if (!q.open || !p.kind?.full || (e.low ?? 0) < .45) continue; const R = dice(p.id + 'step' + e.a[0] + u.u0); if (!R.is(p.kind.crowd * .5)) continue; const n = R.of([1, 1, 2]), m = R.in(u.u0 + .5, u.u1 - .5), d = e.low - .2; for (let i = 0; i < n; i++) { const [x, z] = X(e, m + (i ? .72 : 0), d), [ax, az] = X(e, m + (i ? 0 : .72), d); say(R.of(MEN), x, z, n > 1 ? to(x, z, ax, az) + (i ? .5 : -.5) : Math.atan2(e.nx, e.nz) + R.in(-.5, .5), n > 1 && !i ? POSE.talk : R.of([POSE.fold, POSE.stand, POSE.phone, POSE.tea]), `${p.id}step${u.i}${i}`, { S: p.S, y: e.g + .24, with: p.id }); } } }
  /** when the lamps are on, more come to the streets of NIGHT: first the cars, then the bikes, then those who shop. They take only the ground that the day leaves free */
  function night() { by = 'n'; K.late(true); cars(); visitors(); shoppers(1); mingle('nightA', 1, 2.5); mingle('nightB', .9, .65); K.late(false); by = ''; }
  return { doors, night, dealers, visitors, cars, buyers, sitters, shoppers, mingle, waiting, steps, circle, reason, before, DOOR };
}
