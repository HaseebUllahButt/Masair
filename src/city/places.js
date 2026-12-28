// The known places of Murree Road at their real spots. Each takes its ground before any building does.
// size = [width along the front, depth, height] of the model in src/models (tower and yard: made here).
import { ROUTE } from './roads.js';
import { rect, meet, area, centre, cut } from './claims.js';

export const PLACES = { flashmans: [42.5, 15, 9.7], stpauls: [30, 16, 29.2], liaquat: [30, 28, 9.3], hospital: [30, 5, 7], mall: [34.8, 17.4, 19.3], arid: [30, 6, 8], clock: [7.6, 7.6, 19],
  coachTerminal: [36, 24, 6.9], roadsideHotel: [18, 12, 15.9], workshops: [24, 10, 4.8], loopGarden: [13.8, 13.8, 1.4] };

/** known = the answers of an earlier search (known.js), so that a start does not have to look for them again */
export function findLandmarks({ net, route, claims, buildings, land, known, replaced = [] }) {
  const out = [], by = id => buildings.find(b => String(b.id).includes(id));
  const share = (b, poly) => { let p = b.poly; const s = Math.sign(area(poly)); for (let i = 0; i < 4; i++) { const a = poly[i], q = poly[(i + 1) % 4], l = Math.hypot(q[0] - a[0], q[1] - a[1]); p = cut(p, a[0], a[1], -(q[1] - a[1]) / l * s, (q[0] - a[0]) / l * s); if (p.length < 3) return 0; } return Math.abs(area(p)) / Math.abs(area(b.poly)); };
  /** what a spot would cost: real buildings and the Metro must stay */
  const cost = poly => { let k = 0; const m = centre(poly), top = land(...m) + 8; for (const c of claims.all) if (Math.abs(c.poly[0][0] - m[0]) < 60 && Math.abs(c.poly[0][1] - m[1]) < 60 && c.y0 < top && meet(poly, c.poly)) k += 400; for (const b of buildings) if (Math.abs(b.x - m[0]) < 90 && Math.abs(b.z - m[1]) < 90 && meet(poly, b.poly)) k += share(b, poly) * (b.source === 'osm' ? 300 : b.source === 'ml' ? 40 : 12) + (b.source === 'osm' ? 60 : 3); for (const p of [...poly, m, ...poly.map((q, i) => { const r = poly[(i + 1) % poly.length]; return [(q[0] + r[0]) / 2, (q[1] + r[1]) / 2]; })]) { const q = net.near(...p); if (q && q.e < 2.4) k += 90; } return k; };
  /** (x, z) = middle of the front, (nx, nz) = the way it looks */
  const box = (id, x, z, nx, nz) => { const [w, d] = PLACES[id]; return rect(x, z, nz, -nx, -w / 2 - .4, w / 2 + .4, -d - .4, .4); };
  const add = (id, x, z, nx, nz, how) => { if (replaced.includes(id)) return; const [w, d, h] = PLACES[id], poly = box(id, x, z, nx, nz), cx = x - nx * d / 2, cz = z - nz * d / 2, y = Math.min(land(x, z), land(cx, cz)) + .03; claims.add(poly, y - 3, y + h, 'landmark', id).gap = .6; for (const b of buildings) if (Math.abs(b.x - cx) < 90 && Math.abs(b.z - cz) < 90) { if (share(b, poly) > .45) b.gone = true; } out.push({ id, x: cx, y, z: cz, turn: Math.atan2(nx, nz), poly, h, w, d, how, front: [x, z, nx, nz] }); };
  /** best spot along one carriageway: s from .. to, front o metres from the kerb */
  const along = (Q, id, s0, s1, offs, want, how) => { let b = null; for (let s = s0; s <= s1; s += 4) for (const o of offs) { const p = Q.at(s, {}), k = p.w / 2 + o, x = p.x - p.rx * k, z = p.z - p.rz * k, c = cost(box(id, x, z, p.rx, p.rz)) + Math.abs(s - want) * .06 + o * .8; if (!b || c < b.c) b = { c, x, z, nx: p.rx, nz: p.rz }; } if (b) add(id, b.x, b.z, b.nx, b.nz, how); };
  const look = (x, z) => { let b = null; for (const Q of [route.north, route.south]) { const n = Q.nearest(x, z); if (!b || n.d < b.d) { const p = Q.at(n.s, {}); b = { d: n.d, x: p.x, z: p.z }; } } const l = Math.hypot(b.x - x, b.z - z); return [(b.x - x) / l, (b.z - z) / l]; };

  const police = by('1232837140'); if (police) police.gone = true; // the map draws the whole ground of the traffic police as one house; pictures show trees
  if (known) { const c = by('128511709'), m = by('498798721'); if (c) c.gone = true; if (m) { m.name = ''; m.shops = m.shops.filter(s => !/shopping mall/i.test(s.name)); } for (const k of known) { if (replaced.includes(k.id)) continue; add(k.id, ...k.front, k.how); Object.assign(out.at(-1), k.more); } } else {
  { const b = by('128511709'); if (b) { // the church stands on its mapped outline, long side to the road
    let e = null; for (let i = 0; i < b.poly.length; i++) { const p = b.poly[i], q = b.poly[(i + 1) % b.poly.length], l = Math.hypot(q[0] - p[0], q[1] - p[1]); if (!e || l > e.l) e = { l, r: [(q[0] - p[0]) / l, (q[1] - p[1]) / l] }; }
    const xs = b.poly.map(p => p[0]), zs = b.poly.map(p => p[1]), m = [(Math.min(...xs) + Math.max(...xs)) / 2, (Math.min(...zs) + Math.max(...zs)) / 2], t = look(...m); let n = [-e.r[1], e.r[0]]; if (n[0] * t[0] + n[1] * t[1] < 0) n = [-n[0], -n[1]]; b.gone = true; add('stpauls', m[0] + n[0] * 8, m[1] + n[1] * 8, n[0], n[1], 'map outline'); } }
  { const b = by('498798721'); if (b) { const m = centre(b.poly), t = look(...m); let f = -1e9, lo = 1e9, hi = -1e9; for (const p of b.poly) { f = Math.max(f, p[0] * t[0] + p[1] * t[1]); const u = p[0] * -t[1] + p[1] * t[0]; lo = Math.min(lo, u); hi = Math.max(hi, u); } const u = (lo + hi) / 2, x = t[0] * f - t[1] * u, z = t[1] * f + t[0] * u; b.name = ''; b.shops = b.shops.filter(s => !/shopping mall/i.test(s.name)); add('mall', x, z, t[0], t[1], 'front of the map outline'); } }
  along(route.north, 'flashmans', 95, 165, [5, 7, 10, 14, 18], 125, 'mapped hotel grounds, spot by the hotel point');
  along(route.north, 'liaquat', 2030, 2120, [5, 6, 8, 11], 2080, 'road side of the mapped park');
  { const Q = route.south, from = Q.length - 10363; /* where Faizabad is: the road from the lake comes first */ along(Q, 'hospital', from + 5470, from + 5960, [5, 7, 9, 12], from + 5720, 'road side of the mapped hospital grounds, gate spot guessed'); }
  { const Q = route.south, a = Q.nearest(1450, -5560).s, b = Q.nearest(1290, -5050).s; along(Q, 'arid', Math.min(a, b), Math.max(a, b), [5, 7, 9, 12], (a + b) / 2, 'road side of the mapped campus, gate spot guessed'); }
  { let b = null; const [w, d] = PLACES.clock; for (let x = 1040; x < 1112; x += 3) for (let z = -4690; z < -4590; z += 3) { const p = rect(x, z, 1, 0, -w / 2, w / 2, -d / 2, d / 2), n = net.near(x, z, ROUTE), c = cost(p) + Math.hypot(x - 1082, z + 4640) * .5 + (n && n.e < 7 ? 60 : 0); if (!b || c < b.c) b = { c, x, z }; } const t = look(b.x, b.z); add('clock', b.x + t[0] * d / 2, b.z + t[1] * d / 2, t[0], t[1], 'corner of 6th Road, exact island guessed'); }
  // Faizabad: wide lots on open ground. They need level ground, a clear metre to every road, and stand on its highest point
  const lot = (id, x, z, reach, offs, how) => { const [w, d] = PLACES[id]; let b = null, Q = null, n = null; for (const q of [route.north, route.south]) { const m = q.nearest(x, z); if (!n || m.d < n.d) { n = m; Q = q; } }
    for (let s = Math.max(20, n.s - reach); s <= Math.min(Q.length - 20, n.s + reach); s += 4) for (const o of offs) { const p = Q.at(s, {}), k = p.w / 2 + o, X = p.x - p.rx * k, Z = p.z - p.rz * k; let lo = 1e9, hi = -1e9, free = true; for (let i = 0; i <= 6 && free; i++) for (let j = 0; j <= 4; j++) { const u = (i / 6 - .5) * (w + .8), v = -d * j / 4, ax = X + p.rz * u + p.rx * v, az = Z - p.rx * u + p.rz * v, y = land(ax, az), e = net.near(ax, az); if (e && e.e < 1.2 && Math.abs(e.y - y) < 6) { free = false; break; } lo = Math.min(lo, y); hi = Math.max(hi, y); } if (!free) continue;
      const c = cost(box(id, X, Z, p.rx, p.rz)) + (hi - lo) * 60 + Math.max(0, Math.abs(hi - p.y) - .6) * 60 + Math.abs(s - n.s) * .12 + o * 2.5; if (!b || c < b.c) b = { c, s, o, Q: Q.tag, x: X, z: Z, nx: p.rx, nz: p.rz, hi, lo }; }
    if (b && b.c < 400) { if (replaced.includes(id)) return; add(id, b.x, b.z, b.nx, b.nz, how); Object.assign(out.at(-1), { at: `${b.Q} ${b.s | 0} + ${b.o}`, cost: b.c | 0, y: b.hi + .03, drop: b.hi - b.lo + .1 }); } };
  lot('coachTerminal', 1755, -6870, 120, [5, 7, 10, 14, 18, 24], 'the mapped coach terminal, moved to the road');
  lot('roadsideHotel', 1764, -6847, 160, [5, 7, 10, 14, 18, 24], 'the mapped row of hotels beside the bus stand');
  lot('workshops', 1947, -6918, 160, [5, 7, 10, 14, 18, 24], 'the mapped alignment workshop, moved to the road');
  lot('loopGarden', 2220, -7420, 260, [4, 7, 10, 14], 'grass inside the interchange, exact bed guessed');
  }
  // riders must see them: blocks that the map only guessed do not stand between a landmark and the road
  for (const o of out) { const sn = Math.sin(o.turn), cs = Math.cos(o.turn), at = k => [o.x + sn * o.d / 2 + cs * o.w / 2 * k, o.z + cs * o.d / 2 - sn * o.w / 2 * k]; let Q = null, n = null; for (const q of [route.north, route.south]) { const m = q.nearest(o.x, o.z); if (!n || m.d < n.d) { n = m; Q = q; } } const road = ds => { const p = Q.at(Math.max(1, Math.min(Q.length - 1, n.s + ds)), {}); return [p.x, p.z]; };
    const L = at(-1), R = at(1), A = road(-70), B = road(20), far = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]); o.view = far(L, A) + far(R, B) < far(L, B) + far(R, A) ? [L, R, B, A] : [R, L, B, A]; if (area(o.view) < 0) o.view.reverse();
    for (const b of buildings) if (b.source === 'infill' && Math.hypot(b.x - o.x, b.z - o.z) < 130 && meet(o.view, b.poly)) b.gone = true; }
  return out;
}
