// How much traffic is near the rider? By number, once a second, on a ride from Saddar to Faizabad and back, without a browser.
//   node tools/near_test.mjs [--medium] [--counts: road lists near and far] [--north=1900-3400] [--south=a-b: only this piece] [--level=normal,rush] [--kmh=45,70] [--seed=1] [--secs=900: at most this long each way] [--night] [--list: the slow pairs one by one] [--root=/another/copy/ to compare]
// near: vehicles on the rider's side of the road, from 4 m behind to 40 m ahead; across: the same stretch of the other side.
// pairs: two vehicles that keep side by side for more than 5 seconds, slower than 25 km/h, although one of them has 15 m free in front (a queue does not count).
import { readFileSync } from 'fs';
import { resolve } from 'node:path';
const arg = Object.fromEntries(process.argv.slice(2).map(a => (a.replace(/^--/, '') + (a.includes('=') ? '' : '=1')).split('='))), R = arg.root ? resolve(arg.root) + '/' : new URL('..', import.meta.url).pathname, J = f => JSON.parse(readFileSync(R + 'public/map/' + f));
const [{ buildRoute }, { Drivers, busStops, lanesOf }, { Ride }, { Tester }] = await Promise.all(['src/core/route.js', 'src/ride/drivers.js', 'src/ride/ride.js', 'src/ride/tester.js'].map(f => import(R + f)));
const route = buildRoute(J('route.json')), stops = busStops(route, J('bus.json')), CITY = { north: [150, 10250], south: [11300, route.south.length - 150] }, dt = 1 / 40, only = arg.dir;
const mid = (a, q) => a.length ? a[Math.min(a.length - 1, Math.floor(a.length * q))] : 0, stat = a => { a = a.slice().sort((x, y) => x - y); return { mean: +(a.reduce((x, y) => x + y, 0) / Math.max(1, a.length)).toFixed(1), p10: mid(a, 0.1), mid: mid(a, 0.5), p90: mid(a, 0.9), empty: +(a.filter(x => x < 3).length / Math.max(1, a.length) * 100).toFixed(0) + '%' }; };
let bad = 0;
for (const level of (arg.level ?? 'normal,rush').split(',')) for (const kmh of (arg.kmh ?? '45,70').split(',').map(Number)) {
  const near = [], bikes = [], across = [], slow = [], pairs = [], kinds = {}, speeds = [], radius = [], ahead = [], stopsByKind = {}; let peak = 0; let alive = 0, steps = 0, ms = 0, km = 0, secs = 0, stopsSeen = 0;
  for (const dir of ['north', 'south']) {
    if (only && only !== dir) continue; const roads = lanesOf(route), D = new Drivers(roads, { stops, thin: arg.medium ? 11 / 13 : 1, seed: +(arg.seed ?? 1) * 77 + (dir === 'south' ? 5 : 0) }); D.use(null, !!arg.night); D.level = level; const ride = new Ride(route), [a, b] = arg[dir] ? arg[dir].split('-').map(Number) : CITY[dir]; ride.go(route.toLoop(dir, a), 0); ride.v = kmh / 3.6;
    D.locate(ride.pos.x, ride.pos.z, ride.v, ride.heading, true); const T = new Tester(ride, D, kmh / 3.6), beside = new Map(), stopped = new Set(); let t = 0;
    for (let n = 0; n < +(arg.secs ?? 1500) * 40; n++) {
      for (let k = 0; k < 3; k++) ride.update(1 / 120, T.input()); km += ride.v * dt / 1000; t += dt; secs += dt; D.locate(ride.pos.x, ride.pos.z, ride.v, ride.heading); const t0 = performance.now(); D.step(dt); ms += performance.now() - t0; steps++; alive += D.cars.length; peak = Math.max(peak, D.cars.length);
      if (arg.counts && n % 400 === 0) {
        const byRoad = D.lists.map((list, i) => {
          const counts = [0, 0, 0];
          for (const c of list) {
            const p = roads[i].at(c.s, {}), d = Math.hypot(p.x - ride.pos.x, p.z - ride.pos.z);
            counts[d < 100 ? 0 : d < 420 ? 1 : 2]++;
          }
          return counts.join('/');
        });
        console.log('within 100 / to 420 / beyond 420', dir, Math.round(route.side(ride.at).s), D.cars.length, byRoad.join(' '));
      }
      if (n % 10 === 0) for (const L of D.lists) for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length && L[j].s - L[i].s < 14; j++) { // slow pairs, four times a second
        const x = L[i], y = L[j], key = Math.min(x.id, y.id) * 1e6 + Math.max(x.id, y.id), on = q => q.v > 0.8 && q.v < 6.95 && !q.loop && !(q.dwell > 0) && !q.bike; if (y.s - x.s < x.hl + y.hl && on(x) && on(y) && Math.abs(x.v - y.v) < 1.2 && Math.max(x.room, y.room) > 15) { const p = beside.get(key) ?? { from: t, s: x.s, m: 0, road: x.road, v: 0, k: 0, who: x.kind.id + ' and ' + y.kind.id }; p.last = t; p.m = x.s - p.s; p.v += (x.v + y.v) / 2; p.k++; beside.set(key, p); } }
      if (n % 40 === 0) { for (const [k, p] of beside) if (t - p.last > 1) { if (p.last - p.from > 5) pairs.push({ ...p, dir, for: p.last - p.from, kmh: p.v / p.k * 3.6 }); beside.delete(k); } }
      const s = route.side(ride.at)?.s ?? 0; if (n % 40 || t < 5) { if ((dir === 'north' || s > 0) && (route.side(ride.at).s > b)) break; continue; }
      let c1 = 0, c2 = 0, c3 = 0, c4 = 0, in40 = 0, in25 = 0; const ch = Math.cos(ride.heading), sh = Math.sin(ride.heading), p = {}; for (const c of D.cars) { roads[c.road].at(c.s, p); const x = p.x + p.rx * c.lat - ride.pos.x, z = p.z + p.rz * c.lat - ride.pos.z, f = x * ch + z * sh; if (Math.abs(p.y - ride.pos.y) > 3.5 || Math.hypot(x, z) > 55) continue; if (f > -4 - c.hl && f < 40 + c.hl) { if (p.dx * ch + p.dz * sh > 0) { c1++;
          if (Math.hypot(x, z) <= 40) in40++;
          if (f > 0 && Math.hypot(x, z) <= 25) in25++;
          if (c.dwell > 0 && !stopped.has(c.id)) {
            stopped.add(c.id);
            stopsByKind[c.kind.id] = (stopsByKind[c.kind.id] ?? 0) + 1;
          }
          if (!(c.dwell > 0)) speeds.push(c.v * 3.6);
          if (c.bike) c2++; if (c.v < 3) c4++; kinds[c.kind.id] = (kinds[c.kind.id] ?? 0) + 1; } else c3++; } }
      ahead.push(in25); radius.push(in40); near.push(c1); bikes.push(c2); across.push(c3); slow.push(c4); if (c4) stopsSeen++;
    }
  }
  const longest = pairs.reduce((a, p) => Math.max(a, p.for), 0); if (longest > 12) bad++;
  console.log(JSON.stringify({ level, kmh, night: !!arg.night, trafficKmh: stat(speeds).mean, in40: stat(radius).mean, in25: stat(ahead).mean, true: +(km / secs * 3600).toFixed(0), near: stat(near), bikes: stat(bikes).mean, slowOrStanding: stat(slow).mean, across: stat(across).mean, alive: +(alive / steps).toFixed(0), peak, stopsByKind, slowPairs: pairs.length, longestPair: +longest.toFixed(1), ms: +(ms / steps).toFixed(3) }));
  if (arg.kinds) console.log('  ', JSON.stringify(kinds)); if (arg.list) for (const p of pairs.sort((a, b) => b.for - a.for).slice(0, 8)) console.log(`   ${p.who}, road ${p.road}, s ${p.s.toFixed(0)} for ${p.m.toFixed(0)} m, ${p.for.toFixed(0)} s at ${p.kmh.toFixed(0)} km/h`);
}
if (bad) { console.log('FAULTS'); process.exitCode = 1; }
