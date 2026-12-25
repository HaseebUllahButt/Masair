// Iqbal Road against the two streets at Committee Chowk, without a browser: does anybody meet, does it flow, does everybody wait for the rider?
//   node tools/crossing_test.mjs [--min=4] [--seed=1] [--level=normal]
import { readFileSync } from 'fs';
const arg = Object.fromEntries(process.argv.slice(2).map(a => a.replace(/^--/, '').split('='))), J = f => JSON.parse(readFileSync(new URL('../public/map/' + f, import.meta.url)));
const { buildRoute } = await import('../src/core/route.js'), { Drivers, lanesOf } = await import('../src/ride/drivers.js'), { Crossing } = await import('../src/ride/iqbal.js'), route = buildRoute(J('route.json')), roads = lanesOf(route);
const SIZE = { auto: [1.35, 1.75, 2.7], cd70: [.75, 1.6, 1.95], cg125: [.75, 1.6, 2], alto: [1.48, 1.5, 3.4], bolan: [1.4, 1.85, 3.3], mehran: [1.4, 1.42, 3.3] }, H = 1 / 40, flat = { height: () => 0 }, m = { elements: [] };
const meet = (a, b) => { const dx = b.x - a.x, dz = b.z - a.z; for (const [u, v] of [[a, b], [b, a]]) for (const [ax, az, half] of [[u.c, u.s, u.l], [-u.s, u.c, u.w]]) if (Math.abs(dx * ax + dz * az) > half + v.l * Math.abs(v.c * ax + v.s * az) + v.w * Math.abs(-v.s * ax + v.c * az)) return false; return true; };
const box = c => { const p = roads[c.road].at(c.s, {}), h = p.a + c.yaw; return { x: p.x + p.rx * c.lat, z: p.z + p.rz * c.lat, c: Math.cos(h), s: Math.sin(h), l: c.size[2] / 2, w: c.size[0] / 2 }; };
let bad = 0;
// [name, where the rider is at time t: road, metres, side place, speed]
const plans = [['nobody near', () => ['committee-n', 200, -30, 0]], ['rides north again and again, 40 km/h', t => ['committee-n', (t * 11) % 590, 0, 11]], ['rides south again and again, 60 km/h', t => ['committee-s', (t * 17) % 540, 0, 17]], ['stands on the north crossing', () => ['committee-n', 296, 0, 0]], ['in the underpass', t => ['north', 2600 + (t * 12) % 560, 0, 12]]];
for (const [name, at] of plans) {
  const D = new Drivers(roads, { seed: +(arg.seed ?? 1) * 77 }); D.level = arg.level ?? 'normal'; const X = D.crossing = new Crossing(D, SIZE), N = +(arg.min ?? 4) * 2400, hit = new Map(), rider = new Set(), stood = {}, laps = {}, still = new Map(); let longest = 0, street = 0, who = '', last = -1, wayV = 0, n = 0;
  for (let i = 0; i < N; i++) {
    const [road, s, lat, v] = at(i * H), p = route[road].at(s, {}), r = { x: p.x + p.rx * lat, z: p.z + p.rz * lat, c: p.dx, s: p.dz, l: 1, w: .4 }, jump = i === 0 || s < last; last = s; D.locate(r.x, r.z, v, p.a, jump, p.y); X.step(H); D.step(H); if (jump || !X.active) continue;
    const B = X.cars.map(c => { X.pose(c, 1, flat, m); if (c.u < c.pu || c.pu < 0) laps[c.kind.id] = (laps[c.kind.id] ?? 0) + 1; stood[c.kind.id] = c.v < .2 ? (stood[c.kind.id] ?? 0) + H : 0; if (stood[c.kind.id] > longest) { longest = stood[c.kind.id]; who = c.kind.id; } return { x: c.x, z: c.z, c: c.ch, s: c.sh, l: c.hl, w: c.hw }; });
    for (let a = 0; a < B.length; a++) { for (let b = a + 1; b < B.length; b++) if (meet(B[a], B[b])) hit.set('crossers ' + a + b, i * H); if (p.y > 0 && lat > -20 && meet(B[a], r) && X.cars[a].v > 0.3 && v === 0) rider.add(X.cars[a].kind.id + ' runs into the rider at ' + (i * H).toFixed(0)); }
    for (const c of D.cars) if (c.road > 1 && Math.abs(c.s - 290) < 40 && /^committee/.test(roads[c.road].way.id)) { wayV += c.v; n++; still.set(c.id, c.v < .3 ? (still.get(c.id) ?? 0) + H : 0); street = Math.max(street, still.get(c.id)); const q = box(c); for (let a = 0; a < B.length; a++) if (meet(B[a], q)) hit.set(X.cars[a].kind.id + '/' + c.kind.id + c.id, `${(i * H).toFixed(1)}s x ${B[a].x.toFixed(1)} v ${X.cars[a].v.toFixed(1)}/${c.v.toFixed(1)} road ${c.road} s ${c.s.toFixed(1)}`); }
  }
  const L = Object.values(laps).reduce((a, b) => a + b, 0), ok = !hit.size && !rider.size && (v => v)(longest < (name.startsWith('stands') ? 1e9 : 60)) && L >= (name.startsWith('stands') ? 0 : 6); if (!ok) bad++;
  console.log(ok ? 'ok  ' : 'FAULT', name, '| rounds', L, '| longest wait', longest.toFixed(0), 's', who, '| street', n ? (wayV / n * 3.6).toFixed(0) : '-', 'km/h, longest stop', street.toFixed(0), 's | meetings', hit.size, 'rider', rider.size); for (const h of [...hit].slice(0, 6)) console.log('    ', ...h); for (const h of [...rider].slice(0, 4)) console.log('    ', h);
}
process.exitCode = bad ? 1 : 0;
