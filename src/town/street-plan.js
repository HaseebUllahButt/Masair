// Decides where everything beside the town streets stands: houses, the houses and walls that close the gaps, parked bikes and
// cars, stalls, poles, wires, people and trees. Runs before the game is made (tools/map/town/life.mjs), over the whole town at
// once, in the same space grid as the rest of the city (city/claims.js), so no two things can meet. The game only reads the
// result (houses.js). What each street sells and how it looks: street-kinds.js. Notes: docs/TOWN-LIFE.md.
import { dice } from '../city/mesh.js';
import { prep } from '../city/building.js';
import { split } from '../city/plots.js';
import { rect, inside, centre, area, carve, whole } from '../city/claims.js';
import { lines } from '../city/lines.js';
import { CELL as BLOCK, FOOT, TREE, SPECIES } from '../city/sizes.js';
import { CM } from './net.js';
import { kindOf } from './street-kinds.js';

const USE = { shop: 'retail', house: 'house', commercial: 'retail' }, BESIDE = 15, POLES = 31, PR = .27, WIRE = 5.1;
const GROUND = /^(plot|landmark|back|metro)/, near8 = (poly, k = .35) => { const o = []; for (let i = 0; i < poly.length; i++) { const a = poly[i], b = poly[(i + 1) % poly.length], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / k)); for (let j = 0; j < n; j++) o.push([a[0] + (b[0] - a[0]) * j / n, a[1] + (b[1] - a[1]) * j / n]); } return o; };

const turnOf = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]), knotted = p => { for (let i = 0, n = p.length; i < n; i++) for (let j = i + 2; j < n; j++) { if (i === 0 && j === n - 1) continue; const a = p[i], b = p[i + 1], c = p[j], d = p[(j + 1) % n]; if (turnOf(a, b, c) * turnOf(a, b, d) < 0 && turnOf(c, d, a) * turnOf(c, d, b) < 0) return true; } return false; };

/** w: the finished plan of the city with its claims. town: Town with all cells loaded. net: the old roads. zoneOf(z) */
export function planTown({ w, town, net, route, zoneOf }) {
  const { claims } = w, land = (x, z) => town.land(x, z, net.land(x, z)), blocks = new Map(), drop = new Set(town.index.replaceBacks), far = [], count = { plots: 0, fill: 0, walls: 0, items: 0, people: 0, poles: 0, wires: 0, trees: 0 };
  const block = (x, z) => { const id = Math.floor(x / BLOCK) + '_' + Math.floor(z / BLOCK); let c = blocks.get(id); if (!c) blocks.set(id, c = { plots: [], items: [], trees: [], people: [], wires: [], back: [] }); return c; };
  const forget = own => { for (const c of claims.all) if (own.has(c.own)) { c.y0 = 1e9; c.y1 = -1e9; c.tag = 'gone'; } };
  const nearest = (x, z) => { let b = null; for (const q of town.near(x, z)) if (!b || q.e < b.e) b = q; return b && { ...b }; };
  /** metres outside every road, old or new */
  const outside = (x, z) => Math.min(town.outside(x, z), net.near(x, z)?.e ?? 99);

  // ---- 1. houses. Those of the town map, and those behind Murree Road that now stand beside a street
  const all = [], add = (id, poly, S, from, to, o) => { all.push({ id, poly, m: centre(poly), S, from, to, ...o }); return true; };
  for (const [n, c] of town.cells) c.plots.forEach((p, i) => p[7] === 'estimate' && kindOf(town.by[p[1]], town.along(p[1]) + p[3] * CM).back || add(`town${n}:${i}`, p[0].map(([x, z]) => [x * CM, z * CM]), town.by[p[1]], town.along(p[1]) - 60, town.along(p[1]) + town.length(p[1]) + 60, { use: p[6], levels: p[5], h: p[5] * 3.25, whole: p[7] === 'estimate' }));
  const old = (id, poly, o) => { let q = null; for (const [a, b] of poly) { const n = nearest(a, b); if (n && (!q || n.e < q.e)) q = n; } return !!q && q.e < BESIDE && q.e > 0 && add(id, poly, q.S, q.s - 60, q.s + 60, o); }, taken = new Set(drop);
  const plain = o => { if (drop.has(o.own)) return; if (/^high/.test(o.own ?? '')) { if (town.outside(o.x, o.z) < 28) { drop.add(o.own); taken.add(o.own); } return; } /* a tower shape for the far skyline of Murree Road is too plain to stand beside a street */ if ((o.k === 'h' || o.k === 'p') && old('back' + o.own, rect(o.x, o.z, o.rx, o.rz, -o.w / 2 + .3, o.w / 2 - .3, -o.d / 2 + .3, o.d / 2 - .3), { use: 'house', levels: o.lv ?? 2, h: o.h })) { drop.add(o.own); taken.add(o.own); } else if (o.k === 'w' && town.outside(o.x, o.z) < BESIDE && o.own != null) { drop.add(o.own); taken.add(o.own); } };
  for (const c of w.cells.values()) for (const o of c.back ?? []) plain(o); for (const l of Object.values(w.behind ?? {})) l.forEach(plain);
  for (const { d } of w.data) for (const b of d.buildings) if (b.dist >= 75 && !b.gone && old('far' + b.id, b.poly, { use: b.use, levels: b.levels || Math.max(1, Math.round(b.h / 3.3)), h: b.h, name: b.name })) { far.push(b.id); taken.add(b.id); }
  // second-row houses of Murree Road beside a street: they turn their front to it. Those with a real shop name stay
  for (const c of w.cells.values()) for (const p of c.plots) if (p.E && !p.civic && p.dist >= 38 && !p.shops.length && !p.E.some(e => e.shops.length) && !drop.has(p.id) && old('main' + p.id, p.poly, { use: p.use, levels: p.lv, h: p.h, name: '', was: p.id })) { drop.add(p.id); taken.add(p.id); }
  // sides.js leaves out houses that nobody sees from Murree Road, but their ground stays claimed: it is free for the street
  const real = new Set(); for (const c of w.cells.values()) for (const o of c.back ?? []) real.add(o.own); for (const l of Object.values(w.behind ?? {})) for (const o of l) real.add(o.own);
  for (const c of claims.all) if (c.tag === 'back' && /:\d+[lr]$/.test(c.own) && !real.has(c.own) && c.poly.some(p => town.outside(...p) < BESIDE + 4)) taken.add(c.own);
  forget(taken);
  const plots = [], zoneAt = (S, s) => kindOf(S, s);
  /** one finished house: claims its ground, keeps its walls */
  const house = (q, S, s, kind) => {
    const P = S.path, toRoad = (x, z) => { const s1 = P.nearest(x, z, Math.max(0, s - 90), Math.min(P.length, s + 90)).s, dx = P.x[s1] - x, dz = P.z[s1] - z, d = Math.hypot(dx, dz) || 1; const n = nearest(x, z); /* a long house with its narrow end at another street has a front there too */ if (n && n.S !== S && n.e < BESIDE && d > 22) { const q = n.S.path.at(n.s), ex = q.x - x, ez = q.z - z, l = Math.hypot(ex, ez) || 1; return { x: ex / l, z: ez / l, d: l, y: q.y }; } return { x: dx / d, z: dz / d, d, y: P.y[s1] }; }, c = { toRoad, land, zone: zoneOf(q.poly[0][1]) };
    let poly = q.poly; for (let k = 0; k < 12; k++) { const y = land(...centre(poly)), hit = claims.hit(poly, y - 1, y + q.h + 1, c => /^(wire|walk)/.test(c.tag)); if (!hit) break; poly = whole(carve(poly, hit.poly, .06)); if (poly.length < 3 || k === 11) return null; }
    if (Math.abs(area(poly)) < (poly.length < 4 ? 24 : 12) || knotted(poly) || claims.hit(poly, land(...centre(poly)), land(...centre(poly)) + q.h + .5, c => !/^wire/.test(c.tag) || c.to && c.to === q.was)) return null; // too small, crosses itself, or an old wire hangs through it
    if (near8(poly).some(p => outside(...p) < .25)) return null;
    const p = prep({ ...q, poly, front: -1, shops: [], source: 'osm', dist: Math.max(0, Math.min(town.outside(...centre(poly)), 12 + Math.min(...near8(poly, 3).map(p => town.outside(...p))))) }, c); /* the middle of a long house may be far from the road */ if (!p.E.length) return null; p.look = kind.look; p.S = S; p.kind = kind; claims.add(p.poly, p.base - 2, p.base + p.h + 5.5, 'plot', p.id); plots.push(p); return p;
  };
  const tall = (o, kind) => { const R = dice(o.id + 'floors'), lv = R.of(kind.floors); return { levels: lv, h: lv * 3.15 + R.in(-.2, .9) }; };
  for (const o of all.sort((a, b) => (/^town/.test(b.id) ? 1 : 0) - (/^town/.test(a.id) ? 1 : 0))) {
    const kind = zoneAt(o.S, Math.min(o.S.path.length, Math.max(0, (o.from + o.to) / 2))), R = dice(o.id + 'use'); let use = USE[o.use] ?? o.use; if ((use === 'house' || use === 'residential' || use === 'yes' || !use) && R.is(kind.share)) use = 'retail';
    const P = o.S.path, toRoad = (x, z) => { const s = P.nearest(x, z, Math.max(0, o.from), o.to).s, dx = P.x[s] - x, dz = P.z[s] - z, d = Math.hypot(dx, dz) || 1; return { x: dx / d, z: dz / d, d, y: P.y[s] }; }, b = { id: o.id, poly: o.poly, front: -1, use, source: 'map', levels: o.levels, h: o.h, dist: Math.max(0, town.outside(...o.m)), base: NaN, shops: [], name: o.name ?? '' };
    const s = P.nearest(...o.m, Math.max(0, o.from), o.to).s; for (const q of o.whole || Math.abs(area(o.poly)) < 40 ? [b] : split(b, { toRoad, zone: null })) if (q.poly.length > 2 && house({ ...q, ...(o.levels > 4 || o.was ? {} : tall(q, kind)), was: o.was, trade: dice(q.id + 'trade').of(kind.trade), row: kind.trade[0] === 'bikes' || undefined }, o.S, s, kind)) count.plots++;
  }

  // ---- 2. every street side as a row of places, from the asphalt outwards
  const sides = town.streets.filter(S => S.path && S.path.length > 12).flatMap(S => [-1, 1].map(sg => {
    const P = S.path, at = {}, spot = (s, e) => { const p = P.at(Math.min(P.length, Math.max(0, s)), at), l = (p.w / 2 + e) * sg, x = p.x + p.rx * l, z = p.z + p.rz * l; return { x, z, rx: p.dx * sg, rz: p.dz * sg, w: p.w }; }; // rx, rz: along the street, so that the way out (-rz, rx) leads from the road to the houses
    return { S, P, sg, tag: 'st' + S.id + (sg < 0 ? 'L' : 'R'), spot };
  }));
  const areas = [...town.cells.values()].flatMap(c => c.areas).map(a => ({ kind: a[0], poly: a[1][0].map(([x, z]) => [x * CM, z * CM]) })), areaAt = (x, z) => areas.find(a => inside(a.poly, x, z));
  const crossing = (q, S) => { let o = null; for (const n of town.near(q.x, q.z)) if (n.S !== S && n.e < 1.3) o = n; if (o) return o; const r = net.near(q.x, q.z); return !!r && r.e < 1 && !town.near(r.x, r.z).some(n => n.S === S && n.e < .5); }; // the old map often holds this same street once more: that is no crossing
  /** closed = the first wall seen from the road, in metres from the asphalt; null = open ground; false = a road goes off here */
  const look = (T, s, most = 11) => { for (let e = .4; e < most; e += .4) { const q = T.spot(s, e); if (e < 7 && crossing(q, T.S)) return false; if (claims.at(q.x, q.z, c => GROUND.test(c.tag))) return e; } return null; };
  for (const T of sides) {
    const { S, P, tag, spot } = T, n = Math.floor(P.length), V = Array.from({ length: n + 1 }, (_, s) => { const e = look(T, s), back = kindOf(S, s).back; return back && e > back + 3.75 ? null : e; }); // a house far behind the row leaves room for one in the row
    for (let i = 1; i < n; i++) { if (V[i] !== null) continue; let j = i; while (j < n && V[j + 1] === null) j++; const kind = kindOf(S, (i + j) / 2), R = dice(tag + 'gap' + i), a = V[i - 1] || 0, b = V[j + 1] || 0, green = areaAt(...(q => [q.x, q.z])(spot((i + j) / 2, 7)));
      const f = Math.max(S.walk ? 1.5 : .7, kind.back ?? 0, Math.min(4, a && b ? (a + b) / 2 : a || b || 1.6)); let s = i - .45; const end = j + .45;
      while (end - s > 2.6) { let wd = R.in(4.4, 7.6); if (end - s - wd < 3) wd = Math.min(end - s, 9); const m = s + wd / 2; let done = null;
        if (!green && wd > 3) for (const deep of [9, 7, 5, 3.6]) { const c = [[s + .03, f], [s + wd - .03, f], [s + wd - .03, f + deep], [s + .03, f + deep]].map(([u, e]) => { const q = spot(u, e); return [q.x, q.z]; }); if (near8(c).some(p => outside(...p) < .5) || claims.hit(c, land(...c[0]) - 1, land(...c[0]) + 9, c => /^wire/.test(c.tag))) continue; const id = `gap${tag}:${Math.round(m)}`; done = house({ id, poly: c, use: R.is(kind.share) ? 'retail' : 'house', name: '', trade: dice(id + 'trade').of(kind.trade), row: kind.trade[0] === 'bikes' || undefined, ...tall({ id }, kind) }, S, m, kind); if (done) { count.fill++; break; } }
        if (!done) { const q = spot(s, f), r = spot(s + wd, f), l = Math.hypot(r.x - q.x, r.z - q.z), rx = (r.x - q.x) / l, rz = (r.z - q.z) / l, poly = rect(q.x, q.z, rx, rz, 0, l, -.16, .16), ys = near8(poly, 1).map(p => land(...p)), y = Math.min(...ys), top = Math.max(...ys); if (l > .8 && top - y < 2 && !near8(poly).some(p => outside(...p) < .3) && !(l > 1 && claims.hit(rect(q.x, q.z, rx, rz, .3, l - .3, -.36, .36), y, top + 2.7)) && claims.take(poly, y - 1, top + 2.7, 'back', 'wall' + tag + Math.round(s))) { block((q.x + r.x) / 2, (q.z + r.z) / 2).back.push({ own: 'wall' + tag + Math.round(s), k: 'w', x: q.x, y, z: q.z, rx, rz, w: l, h: top - y + 2.1, sort: green ? 1 : 0 }); count.walls++; } }
        s += wd; }
      i = j; }
  }

  // ---- 3. walls: what hides them, how far boards, balconies and awnings may reach out
  const box = (e, u0, u1, d0, d1) => rect(e.a[0], e.a[1], e.rx, e.rz, u0, u1, d0, d1), clear = (poly, k) => !near8(poly, 1.2).some(p => outside(...p) < k), own = p => c => c.own === p.id;
  const beside = (p, e, u) => { for (const d of [.13, .4]) { const c = claims.at(e.a[0] + e.rx * u + e.nx * d, e.a[1] + e.rz * u + e.nz * d, c => c.tag === 'plot' && c.own !== p.id); if (c) return c; } return null; };
  // a wall that a neighbour covers only in part is cut in two where the neighbour ends: one part is free, one is closed
  for (const p of plots) for (let i = 0; i < p.E.length && p.E.length < 40; i++) { const e = p.E[i]; if (e.len < 1.2) continue; const at = u => !!beside(p, e, u), first = at(.12); let u = .3; while (u < e.len - .1 && at(u) === first) u += .1;
    if (u >= e.len - .5 || u < .5) continue; const cut = [e.a[0] + e.rx * u, e.a[1] + e.rz * u]; p.poly.splice(p.poly.indexOf(e.a) + 1, 0, cut); p.E.splice(i + 1, 0, { ...e, a: cut, len: e.len - u }); e.len = u; for (const q of [e, p.E[i + 1]]) if (q.len < 2.2) q.street = false; }
  for (const p of plots) p.main = p.E.filter(e => e.street).sort((a, b) => b.len - a.len)[0];
  for (const p of plots) for (const e of p.E) { let hide = 1e9; for (const t of [.06, .3, .5, .7, .94]) { const c = beside(p, e, e.len * t); hide = Math.min(hide, c ? c.y1 - 5.5 : -1e9); if (hide < -1e8) break; } e.hide = Math.max(0, Math.min(p.h, hide - e.g)); e.dg = e.du = e.ds = 0; }
  const fronts = plots.flatMap(p => p.E.filter(e => e.street && e.hide < p.h - 2.5).map(e => ({ p, e }))).sort((a, b) => (b.e === b.p.main) - (a.e === a.p.main) || b.e.len - a.e.len || (a.p.id < b.p.id ? -1 : 1));
  for (const { p, e } of fronts) {
    for (const u of [.17, e.len - .17]) for (let d = .15; d < e.inner; d += .15) if (!inside(p.poly, e.a[0] + e.rx * u - e.nx * d, e.a[1] + e.rz * u - e.nz * d)) { e.inner = Math.max(.16, d - .15); break; }
    for (const d of [2.1, 1.7, 1.3, .95, .4]) { const b = box(e, 0, e.len, .02, d), low = p.shopish ? Math.min(d, .95) : d, step = box(e, 0, e.len, .02, low); if (clear(step, .45) && clear(b, .1) && !claims.hit(step, e.g - .5, e.g + 2, own(p)) && claims.take(b, e.g + 1.8, e.g + 3.3, 'front', p.id, own(p))) { claims.add(step, e.g - .5, e.g + 1.8, 'front', p.id); e.dg = d; e.low = low; break; } } // only the step reaches the ground, the awning hangs above
    for (const d of [1.56, .8, .5, .2]) { const b = box(e, 0, e.len, .02, d); if (clear(b, .1) && claims.take(b, e.g + 2.9, e.g + p.h + 1.2, 'front', p.id, own(p))) { e.du = d; break; } }
    const R = dice(p.id + 'blade' + e.a[0]); if (p.lv > 1 && p.shopish && e.du >= .5 && R.is(.4)) { const fh = (p.h - 4) / Math.max(1, p.lv - 1), hh = Math.min((p.lv - 1) * fh - .5, R.of([2.4, 3, 3.6])), wd = hh / 3, u = R.is(.5) ? .12 : e.len - .3, v = 5, b = box(e, u - .1, u + .3, e.du, e.du + wd + .15); if (hh > 1.7 && clear(b, .1) && claims.take(b, e.g + v - .1, e.g + v + hh + .1, 'blade', p.id, own(p))) e.blade = { u, v, hh, w: wd, d: e.du }; }
  }
  // a front with a neighbour directly before it has no room for a shop: it is a plain wall
  for (const { p, e } of fronts) if (!e.dg && !e.du && [.06, .25, .5, .75, .94].some(t => beside(p, e, e.len * t))) { e.street = false; if (p.main === e) p.main = p.E.filter(e => e.street).sort((a, b) => b.len - a.len)[0]; }
  for (const p of plots) for (const e of p.E) if (!e.street && e.len > 2.5 && e.hide < p.h - 1.5) for (const d of [.62, .26]) { const b = box(e, .1, e.len - .1, .02, d); if (clear(b, .3) && !claims.hit(box(e, -.12, e.len + .12, .2, d + .18), e.g + Math.max(e.hide, .1), e.g + p.h + 1, c => c.own === p.id || c.tag !== 'plot') && claims.take(b, e.g + Math.max(e.hide, .1), e.g + p.h + 1, 'wall', p.id, own(p))) { e.ds = d; break; } }
  for (const p of plots) block(...centre(p.poly)).plots.push(p);

  // ---- 4. loose things. (rx, rz) is the right hand of a thing, its back looks to (-rz, rx)
  const put = (t, x, z, rx, rz, seed, o = {}) => { const f = FOOT[t], poly = rect(x, z, rx, rz, f[0], f[1], f[2], f[3]), ys = poly.map(p => land(...p)), y = o.y ?? (town.outside(x, z) < 1 && o.S?.walk ? town.height(x, z) + .15 : land(x, z) + .02); if (Math.max(...ys) - Math.min(...ys) > .5 || near8(poly).some(p => outside(...p) < (o.kerb ?? .3))) return null; const id = t + seed, head = t === 'pole' ? rect(x, z, rx, rz, -.94, .94, -.18, .18) : null;
    if (head && claims.hit(head, y + 7.1, y + 9.55) || !claims.take(poly, y - .2, y + f[4], t, id)) return null; const it = { t, x, y, z, rx, rz, seed };
    if (head) { claims.add(head, y + 7.1, y + 9.55, t, id); const arm = rect(x, z, rx, rz, .3, 2.35, -.16, .16); if (claims.hit(arm, y + 5.8, y + 6.85, c => c.own === id)) it.dark = true; else claims.add(arm, y + 5.8, y + 6.85, t, id); } block(x, z).items.push(it); count.items++; return it; };
  const person = (kind, x, z, face, pose, seed, o = {}) => { const e = town.outside(x, z), y = o.y ?? (e < 1 && o.S?.walk ? town.height(x, z) + .15 : land(x, z) + .02), poly = rect(x, z, 1, 0, -PR, PR, -PR, PR); if (!o.with && near8(poly).some(p => outside(...p) < .2) || !claims.take(poly, y, y + 1.8, 'person', o.with ?? 'p' + seed, c => o.with && c.own === o.with && c.tag !== 'person')) return false; const R = dice(seed + 'who'); block(x, z).people.push(kind, x, y, z, face, pose, R(), R(), o.seat ?? .45); count.people++; return true; };
  const MEN = [0, 0, 0, 1, 1, 2, 3, 3], ALL = [0, 0, 0, 1, 1, 2, 3, 4, 5, 6], turned = (T, s, e, t) => { const q = T.spot(s, e), c = Math.cos(t), n = Math.sin(t); return [q.x, q.z, q.rx * c - q.rz * n, q.rz * c + q.rx * n]; };

  // poles first: lattice masts and concrete poles close to the houses, their wires over everything else
  const L = lines({ net: { onOther: (x, z, y, self, m, tol) => net.onOther(x, z, y, self, m, tol) || town.outside(x, z) < .6 && y < town.height(x, z) + WIRE, nearMain: (x, z) => net.nearMain(x, z) }, claims, cell: block }), hung = [];
  for (const T of sides) { const { S, P, sg, tag } = T, kind = kindOf(S, P.length / 2); if (kind.look !== 'lane' && P.length < 40 || sg !== (S.id % 2 ? 1 : -1)) continue; let last = null; // one side of each street
    for (let k = 0; k * POLES + 7 < P.length - 4; k++) { let e = null; for (const ds of [0, 4, -4, 8, -8, 12]) { const s = k * POLES + 7 + ds; if (s < 3 || s > P.length - 3) continue; for (const o of [.75, 1.2, 1.9, 2.8, 4]) { const [x, z, rx, rz] = turned(T, s, o, -Math.PI / 2), it = (k % 6 === 3 && put('transformer', x, z, rx, rz, tag + k, { S })) || put('pole', x, z, rx, rz, tag + k, { S }); if (it) { it.steel = dice(tag + 'steel' + k).is(.55) || undefined; count.poles++; e = { it, s }; break; } } if (e) break; }
      if (e && last && e.s - last.s < POLES * 1.7) { if (L.hang(last.it, e.it, tag, tag + k)) count.wires++; } last = e ?? last; } }
  // before the shops, in the frame of each front: rows of parked bikes, all at the same angle
  for (const { p, e } of fronts) { const kind = p.kind, R = dice(p.id + 'fr' + e.a[0]); if (!p.shopish || e.len < 2.6 || !R.is(kind.bikes)) continue; const X = (u, d) => [e.a[0] + e.rx * u + e.nx * d, e.a[1] + e.rz * u + e.nz * d], d0 = (e.low ?? .3) + .1;
    let room = 0; for (let d = d0; d < 9; d += .3) { const q = X(e.len / 2, d); if (outside(...q) < .5 || claims.at(...q, c => GROUND.test(c.tag))) break; room = d; }
    const P_ = (u, d, turn, k) => { const c = Math.cos(turn), s = Math.sin(turn), [x, z] = X(u, d); return put('bike', x, z, e.rx * c + e.nx * s, e.rz * c + e.nz * s, p.id + ':' + (e.a[0] | 0) + ':' + k, { S: p.S, kerb: .4 }); };
    const lean = R.of([.4, -.4, .28, -.28, 0]), gap = .76 / Math.cos(lean) + .02, n = Math.floor((e.len - .7) / gap), row = (d, full, k) => { for (let i = 0; i < n; i++) if (R.is(full)) { const b = P_(.6 + i * gap, d + R.in(-.06, .08), lean + R.in(-.05, .05) + (R.is(.08) ? Math.PI : 0), k + i); if (b && i && i < n - 1 && (k === 'B' ? i % 3 : kind.rows > 1 && room - d0 > 4 || i % 2)) b.plain = true; } };
    if (room - d0 > 1.9) { row(d0 + 1.06, .92, 'b'); if (kind.rows > 1 && room - d0 > 4) row(d0 + 3.1, .8, 'B'); } else if (room - d0 > .8) for (let u = 1.1, i = 0; u < e.len - .9; u += R.in(2.05, 2.7), i++) P_(u, d0 + .5, Math.PI / 2 + R.in(-.06, .06) + (R.is(.4) ? Math.PI : 0), 'a' + i); }
  // the edge of the street: bikes in rows, stalls, cars, things, people
  for (const T of sides) { const { S, P, tag, spot } = T;
    for (let s = 2.5; s < P.length - 2.5;) { const kind = kindOf(S, s), R = dice(tag + 'edge' + Math.round(s * 10)), room = look(T, s, 7.5) || (look(T, s, 7.5) === null ? 7.5 : 0), id = tag + '-' + Math.round(s * 10), r = R(); let step = R.in(.8, 2.6);
      if (room < .9) { s += 1.5; continue; }
      if (r < kind.bikes) { const n = R.of([3, 4, 5, 6, 8, 11]), turn = R.in(-.16, .16), rows = Math.min(kind.rows, room > 4.7 ? 2 : 1); let put_ = 0, row = []; // a row of one shop: all bikes stand the same way, near enough
        for (let i = 0; i < n; i++) { const u = s + i * .78; if (u > P.length - 2) break; if (room > 2.5) { for (let j = 0; j < rows; j++) { const b = R.is(.93) && put('bike', ...turned(T, u, Math.min(1.52, room - 1.12) + j * 2.1, turn + R.in(-.06, .06) + (R.is(.12) ? Math.PI : 0)), id + 'b' + i + '-' + j, { S }); row.push(b); if (b) put_++; } } else if (i % 3 === 0) { if (put('bike', ...turned(T, u + .4, Math.max(.8, room - .62), Math.PI / 2 + R.in(-.05, .05)), id + 'a' + i, { S })) put_++; } }
        row.forEach((b, i) => { if (b && row[i - rows] && row[i + rows] && (i / rows | 0) % 2) b.plain = true; }); // the simple form only between two others
        step = put_ ? n * .78 + R.in(.4, 2.2) : 1.4; if (put_ && R.is(kind.people)) { const q = spot(s + R.in(0, step), Math.max(.6, Math.min(room - .4, 2.9))); person(R.of(MEN), q.x, q.z, R() * 6.28, R.of([0, 3, 6, 0]), id + 'by', { S }); } }
      else if (R.is(kind.stalls) && room > 2.4) { const t = R.of(['cart', 'cart', 'fruit', 'juice', 'chai', 'tikka']), f = FOOT[t], it = put(t, ...turned(T, s + f[1], Math.min(room - .1, f[3] + .55 + (f[3] - f[2]) * .1), Math.PI), id, { S }); if (it) { step = f[1] * 2 + .8; const a = [it.x - (-it.rz) * .78, it.z - it.rx * .78]; person(R.of(MEN), a[0], a[1], Math.atan2(-it.rz, it.rx), 5, id + 'v', { with: t + id, S }); } }
      else if (kind.angled && room > 6.2 && R.is(kind.cars)) { const n = R.of([2, 3, 4, 6]), turn = R.of([.95, .95, -.95]); let some = 0; for (let i = 0; i < n; i++) if (R.is(.85) && put(R.of(['car', 'car', 'car', 'van']), ...turned(T, s + 1.6 + i * 2.75, 2.98, turn), id + 'c' + i, { S })) some++; if (some) step = n * 2.75 + 1.2; }
      else if (R.is(kind.cars) && room > 2.5) { const t = R.of(['car', 'car', 'car', 'van', 'rickshaw', 'rickshaw']), f = FOOT[t]; if (put(t, ...turned(T, s + f[1], .45 + f[3], R.is(.8) ? 0 : Math.PI), id, { S })) step = f[1] * 2 + .7; }
      else if (R.is(kind.people)) { const n = R.of([1, 2, 2, 3]), e = Math.min(room - .5, R.in(.7, 2.2)), a0 = R() * 6.28; for (let i = 0; i < n; i++) { const a = a0 + i / n * 6.28, rr = n === 1 ? 0 : n === 2 ? .48 : .7, q = spot(s + .7 + Math.cos(a) * rr, e), x = q.x - q.rz * Math.sin(a) * rr, z = q.z + q.rx * Math.sin(a) * rr, m = spot(s + .7, e); person(R.of(n > 1 ? MEN : ALL), x, z, n === 1 ? R() * 6.28 : Math.atan2(m.x - x, m.z - z), n === 1 ? R.of([0, 6, 0]) : i ? R.of([0, 3]) : 3, id + 'g' + i, { S }); } step = 2.2; }
      else if (R.is(.7)) { const t = R.of(kind.things), f = FOOT[t]; if (put(t, ...turned(T, s + .6, Math.max(.35 - f[2], room - f[3] - .15), Math.PI), id, { S })) step = f[1] - f[0] + .4; }
      s += step; } }
  // a market street is full of people: shoppers who stand and look, in twos and threes, between the bikes and at the shop doors
  for (const T of sides) for (let s = 3; s < T.P.length - 3; s += 3) { const kind = kindOf(T.S, s), R = dice(T.tag + 'crowd' + s); if (!kind.crowd || !R.is(kind.crowd)) continue; const room = look(T, s, 8) || 0; if (room < 1.2) continue; const e = R.in(.5, room - .45), n = R.of([1, 1, 2, 2, 3]), m = R() * 6.28;
    for (let i = 0; i < n; i++) { const a = m + i * 6.28 / n, r = n > 1 ? .46 : 0, q = T.spot(s + Math.cos(a) * r, Math.max(.45, e + Math.sin(a) * r)), c = T.spot(s, e); person(R.of(ALL), q.x, q.z, n > 1 ? Math.atan2(c.x - q.x, c.z - q.z) + R.in(-.3, .3) : R() * 6.28, R.of([0, 0, 3, 6]), T.tag + 'crowd' + s + '-' + i, { S: T.S }); } }
  // the strip between the two roads of a wide street: flower bushes
  for (const T of sides) for (let s = 4; s < T.P.length - 4; s += 3.5) { const kind = kindOf(T.S, s); if (!kind.median || !dice(T.tag + 'bush' + s).is(kind.median)) continue; let gap = 0; for (let e = .6; e < 9 && !gap; e += .2) { const q = T.spot(s, e); if (town.near(q.x, q.z).some(n => n.S !== T.S && n.S.name === T.S.name && n.S.id > T.S.id && n.e < .05)) gap = e; } if (gap < 1.7) continue; const q = T.spot(s, gap / 2); put('bush', ...turned(T, s, gap / 2, 0), T.tag + 'bush' + Math.round(s), { S: T.S, y: (town.height(q.x, q.z) ?? land(q.x, q.z)) + .15 }); }
  // trees only on green ground of the map, behind its wall
  areas.forEach((a, i) => { if (!/park|grass|cemetery|school|college/.test(a.kind)) return; const X = a.poly.map(p => p[0]), Z = a.poly.map(p => p[1]), R = dice('area' + i), D = /park|cemetery/.test(a.kind) ? 9 : 13; for (let x = Math.min(...X); x < Math.max(...X); x += D) for (let z = Math.min(...Z); z < Math.max(...Z); z += D) { const px = x + R.in(0, D * .7), pz = z + R.in(0, D * .7), sp = R.of([0, 0, 1, 2, 5, 5, 3]), size = R.in(.75, 1.1), tone = R(), spin = R() * 6.28; if (!inside(a.poly, px, pz) || town.outside(px, pz) > 45) continue; const Q = TREE[sp], y = land(px, pz) - .05, t = Q[0] * size, r = Q[1] * size * 1.09, tr = rect(px, pz, 1, 0, -t, t, -t, t), oct = Array.from({ length: 8 }, (_, k) => [px + Math.cos(k * .785 + .39) * r, pz + Math.sin(k * .785 + .39) * r]); if (outside(px, pz) < r + .3 || claims.hit(tr, y, y + Q[2] * size + .5) || claims.hit(oct, y + Q[2] * size, y + Q[3] * size)) continue; claims.add(tr, y, y + Q[2] * size, 'trunk', 'ttree' + i); claims.add(oct, y + Q[2] * size, y + Q[3] * size, 'crown', 'ttree' + i); block(px, pz).trees.push(sp, px, y, pz, size, spin, tone - 2); count.trees++; } });
  L.join(blocks, fronts);
  // narrow lanes: bundles of wire from house to house, above the balconies of the first floor
  for (const T of sides) { if (T.sg < 0 || T.S.path.w[0] > 6) continue; const U = sides.find(o => o.S === T.S && o.sg < 0); for (let s = 4; s < T.P.length - 4; s += 5) { const kind = kindOf(T.S, s), R = dice(T.tag + 'web' + s); if (!kind.web || !R.is(kind.web)) continue;
    const end = (T, s) => { const e = look(T, s, 6); if (!e) return null; const q = T.spot(s, e + .15), c = claims.at(q.x, q.z, c => c.tag === 'plot'); return c && { x: q.x, z: q.z, own: c.own, top: c.y1 - 5.8, rx: q.rx, rz: q.rz }; }, a = end(T, s), b = end(U, Math.min(T.P.length - 1, Math.max(1, s + R.in(-3.5, 3.5)))); if (!a || !b) continue;
    const g = Math.max(land(a.x, a.z), land(b.x, b.z), town.height(...(p => [p.x, p.z])(T.P.at(s))) ?? -99), v = g + R.in(6, 8.6), w = v + R.in(-.5, .5); if (v > a.top - .2 || w > b.top - .2) continue; const dx = b.x - a.x, dz = b.z - a.z, l = Math.hypot(dx, dz); if (l < 3 || l > 13) continue;
    const poly = rect(a.x, a.z, dx / l, dz / l, 0, l, -.2, .2), lo = Math.min(v, w) - .65, hi = Math.max(v, w) + .2; if (lo < g + 5.2 || claims.hit(poly, lo, hi, c => (c.own === a.own || c.own === b.own) && /plot|front/.test(c.tag) || c.tag === 'wire')) continue; Object.assign(claims.add(poly, lo, hi, 'wire', 'web'), { to: a.own, from: b.own }); // it may touch the two houses it hangs from, nothing else
    block(a.x, a.z).wires.push({ a: { t: 'eye', x: a.x, y: v, z: a.z, rx: a.rx, rz: a.rz, seed: 0 }, to: [b.x, w, b.z], seed: T.tag + 'web' + s }); } }
  for (const c of blocks.values()) count.wires += c.wires.length;
  return { blocks, drop: [...drop], far, claims, count, plots, outside, land };
}
