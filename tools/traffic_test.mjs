// Hours of traffic without a browser: a scripted rider weaves through it on each level.
//   node tools/traffic_test.mjs --level=normal [--min=5] [--seed=1] [--speed=22] [--from=0] [--clear: our lane stays empty] [--park: the bike only stands at the kerb]
//   [--wrong: the rider turns round on the own side every 30 s and rides against the traffic half of the time]
//   [--stop50: full brake from 50 km/h with a Corolla or Hiace half a second behind, normal and rush, seeds 1 to 3]
//   [--behind: the rider goes 40, 60 and 76 km/h, crawls, stops in the lane, darts from lane to lane every two seconds, rolls back at 8 km/h and turns through openings; no vehicle may run into the bike]
import { existsSync, readFileSync, readdirSync } from 'fs';
const arg = Object.fromEntries(process.argv.slice(2).map(a => (a.replace(/^--/, '') + (a.includes('=') ? '' : '=1')).split('='))), R = new URL('..', import.meta.url).pathname, J = f => JSON.parse(readFileSync(R + 'public/map/' + f));
const [{ buildRoute }, { Drivers, busStops, lanesOf, WAY, KINDS }, { Ride }, { Tester, Hand, through }] = await Promise.all(['src/core/route.js', 'src/ride/drivers.js', 'src/ride/ride.js', 'src/ride/tester.js'].map(f => import(R + f)));
const route = buildRoute(J('route.json')), points = readdirSync(R + 'public/map/chunks').flatMap(f => J('chunks/' + f).points.filter(p => p.kind === 'bus_stop')), stops = busStops(route, points), roads = lanesOf(route), D = new Drivers(roads, { stops, seed: +(arg.seed ?? 1) * 77 }); D.level = arg.level ?? 'normal';
const sideOf = i => roads[i].way?.side ?? i; // a second way counts as its carriageway
// the game reads the stops from one small file: it must give the same stops as the map pieces
if (existsSync(R + 'public/map/bus.json') && JSON.stringify(busStops(route, J('bus.json'))) !== JSON.stringify(stops)) { console.log('FAULTS: bus.json does not match the map pieces'); process.exitCode = 1; }
const ride = new Ride(route, +(arg.from ?? 100)); ride.v = arg.park ? 0 : 10; if (arg.park) { ride.lat = 1.1 - ride.path.at(ride.s).w / 2; ride.place(); } D.locate(ride.pos.x, ride.pos.z, ride.v, ride.heading, true); const N = Math.round(+(arg.min ?? 5) * 60 * 40), dt = 1 / 40, cruise = +(arg.speed ?? 22);
// corners of a vehicle in the world, and whether two of them meet
const box = c => { const p = roads[c.road].at(c.s, {}), h = p.a + c.yaw, x = p.x + p.rx * c.lat, z = p.z + p.rz * c.lat; return { x, z, c: Math.cos(h), s: Math.sin(h), l: c.size[2] / 2, w: c.size[0] / 2, y: p.y }; };
const meet = (a, b) => { const dx = b.x - a.x, dz = b.z - a.z; for (const [u, v] of [[a, b], [b, a]]) for (const [ax, az, half] of [[u.c, u.s, u.l], [-u.s, u.c, u.w]]) { const o = v.l * Math.abs(v.c * ax + v.s * az) + v.w * Math.abs(-v.s * ax + v.c * az); if (Math.abs(dx * ax + dz * az) > half + o) return false; } return true; };
// Keep the ordinary traffic around the pair. Give the follower half a second
// of clear road between its front bumper and the back of the bike.
if (arg.stop50) {
  const speed = 50 / 3.6, start = 7850, p = roads[0].at(start, {});
  const lat = Drivers.lane(p, Math.floor(p.lanes / 2));
  for (const level of ['normal', 'rush']) for (const kind of ['corolla', 'hiace']) for (const seed of [1, 2, 3]) {
    const traffic = new Drivers(roads, { stops, seed: seed * 77 }), bike = new Ride(route);
    traffic.level = level;
    bike.go(route.toLoop('north', start), lat);
    bike.v = speed;
    const locate = jump => traffic.locate(bike.pos.x, bike.pos.z, bike.pace, bike.heading, jump);
    locate(true);
    traffic.flow();
    const m = traffic.me[0], k = KINDS[kind];
    const car = traffic.add(0, m.s - m.hl - k.size[2] / 2 - speed / 2, k, m.lat, speed);
    if (!car || !m.on || traffic.main !== 0 || car.v !== speed) throw Error('Cannot set up the following vehicle');
    let peak = 0, touch = false, stopped = false;
    for (let i = 0; i < 6 * 40; i++) {
      for (let j = 0; j < 3; j++) bike.update(dt / 3, { steer: 0, throttle: 0, brake: stopped ? 0 : 1 });
      stopped ||= bike.v < 0.01;
      locate(false);
      const before = car.v;
      traffic.step(dt);
      peak = Math.max(peak, (before - car.v) / dt);
      const rider = { x: bike.pos.x, z: bike.pos.z, c: Math.cos(bike.heading), s: Math.sin(bike.heading), l: m.hl, w: m.hw };
      for (const c of traffic.cars) {
        const b = box(c);
        if (Math.abs(b.y - bike.pos.y) < 3 && meet(rider, b)) touch = true;
      }
    }
    console.log(JSON.stringify({ level, kind, seed, stopped, touch, peak }));
    if (!stopped || touch || !traffic.cars.includes(car) || !(peak > 0 && peak <= 7 + 1e-6)) process.exitCode = 1;
  }
  process.exit(process.exitCode ?? 0);
}
const f = { overlap: new Map(), kerb: 0, jam: 0, blocked: 0, pop: 0, jerk: 0 }, seen = new Map(), view = [], kinds = {}; let stopsMade = 0, sum = 0, v = 0, bumps = 0, dist = 0, slow = 0, taps = 0, changes = 0, passes = 0, worstStill = 0, brakes = 0, hits = new Set(); D.onTap = () => taps++; const t0 = performance.now(), dw = new Set(), was = new Map();
const T = new Tester(ride, D, cruise, { clear: !!arg.clear });
// a calm rider who comes the wrong way: along one edge, slower behind and in front of others, and a turn by hand now and then
const W = { t: 0, turn: 0, dir: 1, round: 0, against: 0, stood: 0, input() {
  const r = ride, st = r.st, p = r.road, d = r.dir; this.t += 1 / 120; if (d < 0) { this.against += 1 / 120; if (r.v < 0.3) this.stood += 1 / 120; } if (this.t > 30 && !this.turn && !D.lists[D.main].some(c => Math.abs(c.s - D.me[D.main].s) < c.size[2] / 2 + 5)) { this.t = 0; this.turn = st.lat > 0 ? -1 : 1; this.a = r.heading; }
  if (this.turn) { let a = r.heading - this.a; a -= 2 * Math.PI * Math.round(a / (2 * Math.PI)); if (Math.abs(a) > 2.75 || this.t > 12) { this.turn = 0; this.round++; } else return { steer: this.turn, throttle: r.v > 5 ? 0 : 0.5, brake: r.v > 6 ? 0.7 : 0 }; }
  let v = this.t > 25 && !this.turn ? 2.5 : d < 0 ? 9 : 13; const m = D.me[D.main], hw = p.w / 2 - 0.8, side = d < 0 ? -d : -1, home = hw * side * (d < 0 && ((W.round >> 1) & 1) ? -1 : 1);
  // how far one could go on line x, seen along the road
  const free = (x, pad) => { let f = 40; for (const c of D.lists[D.main]) { const gap = (c.s - m.s) * d - c.size[2] / 2 - 1.05; if (gap > -c.size[2] - 2.3 && gap < f && Math.abs(c.lat - x) < c.size[0] / 2 + 0.43 + pad) f = Math.max(0, gap); } return f; };
  if (this.n = ((this.n ?? 0) + 1) % 12, !this.n || this.line === undefined) { let b = -1e9; for (let k = -6; k <= 6; k++) { const x = hw * k / 6, q = Math.min(free(x, 0.2), d < 0 ? 25 : 40) - Math.abs(x - m.lat) * 1.2 - Math.abs(x - home) * 0.8; if (q > b) { b = q; this.line = x; } } }
  const now = free(m.lat, 0.12); if (r.v < 0.1 && now < 0.36 && !r.loose) { r.lat += Math.sign(this.line - m.lat) * 0.25 / 120; r.place(); } /* the feet push the bike aside */ v = Math.min(v, Math.max(now > 0.35 ? 1.3 : 0, (now - 1.5) * (d < 0 ? 0.35 : 0.7) + (d > 0 ? 6 * Math.min(1, now / 8) : 0))); const line = this.line * d, want = Math.max(-2, Math.min(2, 0.8 * (line - st.lat) - 0.5 * st.latVel)), steer = Math.max(-0.7, Math.min(0.7, Math.atan(p.k * d * r.v * r.v * 0.01) / 0.576 + (want - st.latVel) * 0.3)), dv = v - r.v; return { steer: r.loose ? 0 : steer, throttle: dv > 0 ? Math.min(1, dv * 0.5) : 0, brake: dv < -0.7 ? Math.min(1, -dv * 0.3) : 0 }; } };
// what comes from behind: does it keep clear of a bike that is slow, stands, or crosses the road?
if (arg.behind) {
  const bad = [], p = {}, seen = new Map(), out = {}; let now = '', t = 0, side = 9, hard = 0, mine = 0;
  const look = () => { const c = Math.cos(ride.heading), s = Math.sin(ride.heading), me = { x: ride.pos.x, z: ride.pos.z, c, s, l: 1, w: 0.36 };
    for (const o of D.cars) { const b = box(o), dx = me.x - b.x, dz = me.z - b.z; if (Math.abs(dx) + Math.abs(dz) > 30 || Math.abs(roads[o.road].at(o.s, {}).y - ride.pos.y) > 3) { seen.delete(o.id); continue; }
      const f = dx * b.c + dz * b.s, r = -dx * b.s + dz * b.c, along = ride.pace * (c * b.c + s * b.s), q = seen.get(o.id), O = out[now] ??= { passedBy: 0, passes: 0, carsBy: 0, carsPassed: 0 }, same = c * b.c + s * b.s > 0.5;
      if (meet(me, b)) { if (!q?.hit) { const theirs = f > b.l * 0.6 && Math.abs(r) < b.w + 0.45 && o.v > Math.max(0.4, along + 0.3); /* its front reached the bike; a bike that rides into a flank is not counted here */ if (theirs) bad.push(`${now}: ${o.kind.id} at ${(o.v * 3.6).toFixed(0)} km/h ran into the bike at ${(ride.pace * 3.6).toFixed(0)}, s ${o.s.toFixed(0)}, side ${r.toFixed(1)}, ahead ${f.toFixed(1)}, t ${t.toFixed(1)}`); else mine++; } seen.set(o.id, { ...(q ?? {}), hit: true, f }); continue; }
      if (same && q && q.f > 0 && f <= 0 && o.v > along) { O.passedBy++; if (!o.bike) O.carsBy++; } if (same && q && q.f < 0 && f >= 0 && along > o.v) { O.passes++; if (!o.bike && o.dwell <= 0) O.carsPassed++; } if (same && Math.abs(f) < b.l + 1 && o.v > along + 2) side = Math.min(side, Math.abs(r) - b.w - 0.36); if (f > 0 && f < 30 && Math.abs(r) < 2 && o.acc < hard) hard = o.acc; seen.set(o.id, { f }); } };
  // both keys of a quick player: one lane over in a second, wherever there is a gap at this moment
  const dart = { n: 0, to: 0, made: 0, input() { const i = T.input(), m = D.me[D.main], d = ride.dir, hw = ride.road.w / 2 - 1; ride.hand.raw = false; if (this.n++ % 240 === 0) { const open = x => Math.abs(x) < hw && !D.lists[D.main].some(c => { const f = (c.s - m.s) * d, near = c.size[2] / 2 + 1; return f > -near - 2 && f < near + 8 && Math.abs(c.lat - x) < c.size[0] / 2 + 0.75; }), a = this.made % 2 ? 1 : -1, x = [a * 2.8, -a * 2.8, a * 1.6, -a * 1.6].map(q => m.lat + q).find(open); if (x !== undefined) { this.to = x; this.made++; } else this.to = m.lat; }
    const e = (this.to - m.lat) * d - ride.st.latVel * 0.22; if (ride.v < 8) { ride.hand.raw = true; return i; } return { ...i, steer: Math.abs(e) > 0.3 ? Math.sign(e) : 0 }; } };
  // rolls back with the brake held, straight and with the bar turned; between two goes it rides on. A vehicle that stands behind stops it, as crash.js does in the game
  const roll = { n: 0, went: 0, stops: 0, input() { const k = this.n++ % 2640, i = T.input(); if (k < 960) return i; if (k < 1200) return { ...i, throttle: 0, brake: 1 }; return { steer: [0, 0.6, -0.6, 1][(this.n / 2640 | 0) % 4], throttle: 0, brake: 1 }; },
    hold() { if (!(ride.back > 0)) return; this.went += ride.back / 120; const c = Math.cos(ride.heading), s = Math.sin(ride.heading), me = { x: ride.pos.x - c * 0.12, z: ride.pos.z - s * 0.12, c, s, l: 1, w: 0.36 }; for (const o of D.cars) { const b = box(o); if (Math.abs(b.x - me.x) + Math.abs(b.z - me.z) < 20 && (b.x - me.x) * c + (b.z - me.z) * s < 0 && meet(me, b)) { ride.back = 0; this.stops++; } } } };
  const go = (secs, input) => { for (let n = 0; n < secs * 40; n++) { for (let k = 0; k < 3; k++) { ride.update(1 / 120, input()); if (now === 'rolls back') roll.hold(); } D.locate(ride.pos.x, ride.pos.z, ride.pace, ride.heading); D.step(dt); t += dt; look(); if (input.done?.()) break; } };
  for (const [name, v, secs] of [['40 km/h', 40, 50], ['60 km/h', 60, 50], ['76 km/h', 78, 40], ['crawls at 12', 12, 30], ['40 again', 40, 12], ['stands in the lane', 0, 25], ['60 again', 60, 15], ['brakes hard', 0, 12], ['darts at 50', 50.1, 60], ['darts at 65', 65.1, 40], ['rolls back', 41, 110], ['50 km/h', 50, 40]]) { if (arg.only && !arg.only.split(',').includes(String(v | 0))) continue; now = name; T.speed = v / 3.6; go(secs, () => { if (v % 1) return dart.input(); if (v === 41) return roll.input(); if (v) { return T.input(); } const i = T.input(); return { steer: i.steer, throttle: 0, brake: 1 }; }); }
  const { default: list } = await import(R + 'src/core/ground/turns.js').then(m => ({ default: m.turns })); now = 'turns through openings'; let made = arg.only ? 1 : 0;
  for (const turn of list.filter(o => o.north && o.south && !arg.only).slice(+(arg.first ?? 0), +(arg.first ?? 0) + (D.level === "rush" ? 5 : 9))) for (const from of ['north', 'south']) { const line = through(route, turn, from), A = route[from], a = turn[from].s, pre = []; if (a < 120 || a > A.length - 60) continue; for (let s = a - 95; s < a - 25; s += 3) { const q = A.at(s, p), l = q.w / 2 - 2.2; pre.push([q.x + q.rx * l, q.z + q.rz * l]); } ride.go(route.toLoop(from, a - 100), 0); const q0 = ride.road; ride.lat = q0.w / 2 - 2.2; ride.v = 9; ride.place(); D.reset(); D.keep = 26; D.locate(ride.pos.x, ride.pos.z, ride.v, ride.heading, true); seen.clear(); T.line = ride.lat; const fast = new Hand(ride, pre, { speed: 9, reach: 5 }), slow = new Hand(ride, line); const f = () => fast.done ? slow.input() : fast.input(); f.done = () => slow.done; go(45, f); if (slow.done) made++; go(3, () => ({ steer: 0, throttle: 0.4, brake: 0 })); }
  console.log(JSON.stringify({ level: D.level, ranIntoUs: bad.length, turnsMade: made, darts: dart.made, rolledBack: Math.round(roll.went) + ' m', stoppedByCar: roll.stops, closestPass: +side.toFixed(2), hardestBrake: +hard.toFixed(1), riderTouched: mine, ...out })); for (const b of bad.slice(0, 12)) console.log('  ', b); if (bad.length || !made) { console.log('FAULTS'); process.exitCode = 1; } process.exit();
}
// Measure the actual speed after collision checks. At north 7000 use
// --from=6795 --level=rush --speed=14 --seed=3 --min=.35 --brake=7
let peakBrake = 0, worst = null;
function checkBrake(c, previous, time) {
  const brake = (previous - c.v) / dt;
  if (brake <= peakBrake) return;
  peakBrake = brake;
  const p = box(c);
  worst = { time, id:c.id, kind:c.kind.id, distance:Math.hypot(p.x-ride.pos.x,p.z-ride.pos.z), fromKmh:previous*3.6, toKmh:c.v*3.6 };
}
let face = 1, turned = -99; for (let n = 0; n < N; n++) {
  if (!arg.park) for (let k = 0; k < 3; k++) ride.update(1 / 120, arg.wrong ? W.input() : T.input()); dist += ride.v * dt; if (ride.v < 2.5) slow += dt; D.locate(ride.pos.x, ride.pos.z, ride.v, ride.heading); D.step(dt); const m = D.me[D.main];
  if (D.me[D.main].face !== face) { face = D.me[D.main].face; turned = n * dt; } const ids = new Set(); for (const c of D.cars) { ids.add(c.id); if (!seen.has(c.id)) { seen.set(c.id, 1); kinds[c.kind.id] = (kinds[c.kind.id] ?? 0) + 1; const w = roads[c.road].way, q = D.me[sideOf(c.road)], cs = w ? w.from + c.s / roads[c.road].length * (w.to - w.from) : c.s, d = Math.abs(cs - q.s), end = !w && (c.s < D.lim[c.road][0] + 8 || c.s > D.lim[c.road][1] - 8); /* on a second way the distance counts along the main road */ if (n > 1 && d < (n * dt - turned < 20 ? 185 : (sideOf(c.road) === sideOf(D.main)) === (cs < q.s) === (D.me[D.main].face > 0) ? 150 : 400) && !end) f.pop++; } if (c.dwell > 0 && !dw.has(c.id)) { dw.add(c.id); stopsMade++; } if (c.dwell <= 0) dw.delete(c.id); worstStill = Math.max(worstStill, c.still); if (c.still > 45) f.jam++; const o = was.get(c.id); let from = o?.from ?? c.lat; if (Math.abs(c.lat - from) > 1.4) { changes++; from = c.lat; } if (o && Math.abs(o.v - c.v) > 0.5) f.jerk++; if (arg.brake && o) checkBrake(c, o.v, n * dt); if (o && c.braking && !o.b) brakes++; was.set(c.id, { aim: c.aim, v: c.v, b: c.braking, from }); sum++; v += c.v; }
  if (n % 4) continue; const B = D.cars.map(c => [c, box(c)]);
  for (let i = 0; i < B.length; i++) { const [c, a] = B[i], P = roads[c.road].at(c.s, {}); if (!c.loop && Math.abs(c.lat) + c.size[0] / 2 > P.w / 2 - 0.02 && !f.kerb++) console.log('  kerb', c.kind.id, c.road, c.s.toFixed(1), c.lat.toFixed(2), c.aim.toFixed(2), P.w.toFixed(2), c.fixed); for (let j = i + 1; j < B.length; j++) { const b = B[j][1]; if (Math.abs(a.x - b.x) + Math.abs(a.z - b.z) < 18 && Math.abs(a.y - b.y) < 3 && meet(a, b)) { const key = c.id + '-' + B[j][0].id; if (!f.overlap.has(key)) f.overlap.set(key, `t=${(n * dt).toFixed(1)} ${c.kind.id}/${B[j][0].kind.id} road ${c.road}/${B[j][0].road} s ${c.s.toFixed(0)}/${B[j][0].s.toFixed(0)} lat ${c.lat.toFixed(1)}/${B[j][0].lat.toFixed(1)} v ${c.v.toFixed(1)}/${B[j][0].v.toFixed(1)}`); } } }
  for (const c of D.lists[D.main]) if (Math.abs(c.s - m.s) < c.size[2] / 2 + 1 && Math.abs(c.lat - m.lat) < c.size[0] / 2 + 0.43) { bumps++; if (c.latV * (m.lat - c.lat) > 0.1) hits.add(c.id); }
  // is there always a way through? free strips, slice by slice, that a bike can follow
  if (n % 40 === 0) { const up = D.me[D.main].face; view.push(D.cars.filter(c => { const d = (c.s - D.me[c.road].s) * D.me[c.road].face; return d > 0 && d < 160; }).length); let can = [[-9, 9]]; const P = roads[D.main].at(m.s, {}), hw = P.w / 2; for (let d = 4; d < 90 && can.length; d += 1) { const T = []; for (const c of D.lists[D.main]) if (Math.abs((c.s - m.s) * up - d) < c.size[2] / 2 + 0.8) T.push([c.lat - c.size[0] / 2 - 0.5, c.lat + c.size[0] / 2 + 0.5]); T.sort((a, b) => a[0] - b[0]); const free = []; let x = -hw + 0.55; for (const [a, b] of T) { if (a > x) free.push([x, a]); x = Math.max(x, b); } if (x < hw - 0.55) free.push([x, hw - 0.55]); const nx = []; for (const [a, b] of free) for (const [q, r] of can) { const lo = Math.max(a, q - 0.45), hi = Math.min(b, r + 0.45); if (hi - lo > 0.02) nx.push([lo, hi]); } can = nx; } if (!can.length) f.blocked++; }
}
const looks = view.length, S = view.slice().sort((a, b) => a - b); console.log(JSON.stringify({ level: D.level, overlaps: f.overlap.size, kerb: f.kerb, popIns: f.pop, stillOver45s: f.jam, longestStill: +worstStill.toFixed(0), noWayThrough: `${f.blocked}/${looks}`, suddenStops: f.jerk, inView: { p10: S[Math.floor(looks * 0.1)], mid: S[looks >> 1], p90: S[Math.floor(looks * 0.9)] }, alive: +(sum / N).toFixed(0), meanSpeed: +(v / sum * 3.6).toFixed(0), lineChanges: changes, stops: stopsMade, taps, brakes, ends: D.lim.flat(), rider: { km: +(dist / 1000).toFixed(1), kmh: +(dist / N / dt * 3.6).toFixed(0), touching: bumps, pushedByCar: hits.size, crawling: +slow.toFixed(0), ...(arg.wrong ? { turns: W.round, againstTraffic: +W.against.toFixed(0), stood: +W.stood.toFixed(0) } : {}) }, ms: +((performance.now() - t0) / N).toFixed(2) })); if (arg.kinds) console.log(kinds); for (const o of [...f.overlap.values()].slice(0, 6)) console.log('  overlap', o); void WAY; void passes;
if (f.overlap.size || f.kerb || f.pop || f.jam || hits.size || (N > 9000 && (!changes || !stopsMade))) { console.log('FAULTS'); process.exitCode = 1; }

if (arg.brake) {
  console.log(JSON.stringify({ peakBrake, dt, worst }));
  if (!(peakBrake <= Number(arg.brake) + 1e-6)) process.exitCode = 1;
}
