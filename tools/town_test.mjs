// The town streets without a browser: riding from Murree Road into Circular Road to Banni Chowk and back, turning round there,
// wild riding in the streets, and the ground: no hole, no step where two pieces meet.
//   node tools/town_test.mjs [--part=there,mouths,joins,island,round,ends,wild,ground,cells,same] [--all: the whole town, not only Circular Road] [--seed=1] [--min=4]
//   --show=999: every fault, not only a few
//   --isb --all [--box=x0,z0,x1,z1] [--share=1/3]: joins, ground and wild on the streets of Islamabad only
// --whole selects all streets and keeps saved checks. --all or --full forces a fresh run.
import { ASGHAR_WEST, BED, mallBed } from '../src/town/asghar.js';
import { check, inputKey, readInput } from './checks/finished.mjs';
import { blocks } from './checks/blocks.mjs';
import { group, split } from './checks/split.mjs';
const { log, finish, part } = check(import.meta.url, ['tools/checks/blocks.mjs', 'tools/checks/split.mjs',
  ...['terrain.json', 'terrain.bin', 'terrain_fine.bin'].map(n => 'public/map/' + n)], !!group);
const THREE = await import('three');
const { crosses } = await import('../src/ride/solids.js');
const drawn = await import('./drawn.mjs');
const { route, town, around, rider } = drawn;
let { world } = drawn;
const arg = Object.fromEntries(process.argv.slice(2).map(a => (a.replace(/^--/, '') + (a.includes('=') ? '' : '=1')).split('='))), parts = group ? [group] : (arg.part ?? 'there,mouths,joins,island,round,ends,wild,ground,cells,same').split(','), TICK = 1 / 120, wrap = a => a - 2 * Math.PI * Math.round(a / (2 * Math.PI)), clamp = (x, a, b) => Math.max(a, Math.min(b, x)), t0 = performance.now(), bad = [];
arg.all ??= arg.whole;
const measure = (() => {
  if (!parts.some(k => ['ground', 'mouths', 'joins'].includes(k))) return;
  // A ride can cross a tile boundary. Include the whole connected map,
  // including chunks already loaded in a different order by another ride.
  const index = JSON.parse(readInput(new URL('../public/map/index.json', import.meta.url)));
  const key = inputKey(index.chunks.map(n => 'public/map/chunks/' + n + '.json'));
  return blocks('town-streets', !arg.trace && key && [key, arg.isb]);
})();
const say = (ok, text) => { log(ok ? '  ok ' : 'FAULT', text); if (!ok) bad.push(text); }, a = new THREE.Vector3(), b = new THREE.Vector3(), C = town?.by[0]; // Circular Road
const box = arg.box?.split(',').map(Number), [part_, of_] = (arg.share ?? '1/1').split('/').map(Number), mine = (l, at) => arg.isb ? l.filter(o => (o.pack ?? o.ends?.[0].S.pack) && (!arg.ids || arg.ids.split(',').includes(String(o.id))) && (!box || at(o).x > box[0] && at(o).z > box[1] && at(o).x < box[2] && at(o).z < box[3])).filter((_, i) => i % of_ === part_ - 1) : l;
const where = r => r.frame.street ? `${r.frame.street.name || 'lane ' + r.frame.street.id} ${r.at.toFixed(0)}` : `${r.frame.side ? 'south' : 'north'} ${r.frame.loop ? route.side(r.at).s.toFixed(0) : r.at.toFixed(0)}`;
/** one step, and what must hold in every step */
function step(r, input, note) {
  const x = r.pos.x, y = r.pos.y, z = r.pos.z, h = r.heading; r.update(TICK, input); const d = Math.hypot(r.pos.x - x, r.pos.z - z); if (![r.pos.x, r.pos.y, r.pos.z, r.heading, r.pitch, r.leanTotal].every(Number.isFinite)) return note('not a number');
  if (d > Math.max(r.v, 1.5) * TICK * 1.7 + 0.1) note(`jumped ${d.toFixed(2)} m`); if (Math.abs(r.pos.y - y) > 0.03 + d * 0.15) note(`step of ${((r.pos.y - y) * 100).toFixed(1)} cm`); if (Math.abs(wrap(r.heading - h)) > 0.09) note('turned in a jerk');
  a.set(x, y + 0.13, z); b.set(r.pos.x, r.pos.y + 0.13, r.pos.z); if (d > 1e-4 && !(r.hop > 0) /* a rider who is stuck lifts the bike over a low kerb */ && world.cast(a, b, false) < 1) note('went through a kerb');
  if (!(r.n = (r.n ?? 0) + 1) || r.n % 12) return; around(r.pos.x, r.pos.z); a.set(r.pos.x, r.pos.y + 0.4, r.pos.z); b.set(r.pos.x, r.pos.y - 0.4, r.pos.z); const t = world.cast(a, b, false); if (t >= 1) note('no ground under the wheels'); else if (Math.abs(0.4 - 0.8 * t) > (Math.abs(r.lat) < r.road.w / 2 ? 0.12 : 0.2)) note(`ground ${((0.4 - 0.8 * t) * 100).toFixed(0)} cm off`);
}
/** a person: keeps a line on the present road at a speed, and holds the key at a mouth until the bike points into it */
function drive(r, v, line = null) { const w = r.road?.w ?? 6, L = line ?? -w / 4, st = r.st, want = clamp((L - st.lat) * 0.16, -0.3, 0.3), dv = v - r.v; return { steer: r.loose ? 0 : clamp((want - st.heading) * 2.2, -0.8, 0.8), throttle: dv > -0.4 ? clamp(0.35 + dv * 0.6, 0, 1) : 0, brake: dv < -1.2 ? Math.min(1, -dv * 0.25) : 0 }; }
/** rides along until the mouth is near, holds the key to that side until the bike is on the other road. Gives seconds, or null */
function turnInto(r, sd, v, ok, fa, late = 0) { const x0 = r.pos.x, z0 = r.pos.z; let t = 0, held = 0; while (t < 9) { step(r, { steer: sd, throttle: r.v < v ? 0.6 : 0.2, brake: 0 }, x => fa.push(x + ' at ' + where(r))); t += TICK; if (ok(r) && ++held > late * 120) return { t, d: Math.hypot(r.pos.x - x0, r.pos.z - z0) }; } return null; }

// Preserve the original order even for --part=... in a different order.
let faults = 0;
for (const name of ['there','mouths','edges','closed','joins','island','round','ends','wild','ground','cells','same','sameline']) {
  if (parts.includes(name)) faults += await part(name, () => run([name]));
}
log(faults ? `FAULTS ${faults}` : 'no faults', ((performance.now() - t0) / 1000).toFixed(0) + ' s');
process.exitCode = faults ? 1 : 0;
finish(!faults, true);

async function run(parts) {
const before = bad.length;
if (parts.includes('there')) for (const v of [5, 8, 11]) for (const early of [5, 9]) {
  const n = C.a.join, fa = [], r = rider(route.toLoop('north', n.s - 60), -1.8); r.v = v; let t = 0; while (r.at < route.toLoop('north', n.s - early) && t < 30) { step(r, drive(r, v, -1.8), x => fa.push(x)); t += TICK; }
  const into = turnInto(r, -1, v, q => q.frame.street === C && !q.loose, fa), at = r.at; let top = 0, off = 0; for (t = 0; t < 200 && r.frame.street === C && r.at < C.path.length - 14; t += TICK) { step(r, drive(r, v), x => fa.push(x + ' at ' + where(r))); if (r.at > 40) { top = Math.max(top, Math.abs(r.st.heading)); off = Math.max(off, Math.abs(r.lat) - r.road.w / 2); } }
  say(!fa.length && into && into.t < 3.5 && r.at > C.path.length - 20 && r.dir > 0 && !r.crash.count.touch, `into Circular Road at ${(v * 3.6).toFixed(0)} km/h, key ${early} m before: ${into ? into.t.toFixed(2) + ' s' : 'never'}, on it from ${at.toFixed(0)} m, then to ${where(r)}, touches ${r.crash.count.touch}, fell ${r.crash.fell?.kind ?? 'no'} ${[...new Set(fa)].slice(0, 3).join('; ')}`);
}
/** the bike on a street, for a test that begins there */
const onStreet = (S, at, dir, v, lat) => { const r = rider(route.toLoop('north', 3387), 0); r.streets.put(S, at, lat ?? -dir * S.path.at(at).w / 4, dir); around(r.pos.x, r.pos.z); r.v = v; return r; };
// back again: the streets meet at a sharp angle, so the way north is a tight turn to the left and the way across needs no hand
if (parts.includes('there')) for (const v of [5, 8, 12]) for (const hand of [-1, 0]) {
  const r = onStreet(C, C.path.length - 15, -1, v), fa = []; let t = 0; while (r.frame.street === C && r.at > 9 && t < 200) { step(r, drive(r, r.at < 30 ? Math.min(v, 7) : v), x => fa.push(x + ' at ' + where(r))); t += TICK; }
  for (t = 0; t < 8 && (hand ? !(r.dir > 0 && !r.frame.street && !r.loose) : r.frame.street || r.loose); t += TICK) step(r, { steer: hand, throttle: .4, brake: 0 }, x => fa.push(x + ' at ' + where(r))); const time = t; for (t = 0; t < 5; t += TICK) step(r, { steer: 0, throttle: .4, brake: 0 }, x => fa.push(x + ' at ' + where(r)));
  say(!fa.length && time < 6 && !r.frame.street && !r.loose && !r.crash.fell && (!hand || r.dir > 0), `back from Banni at ${(v * 3.6).toFixed(0)} km/h, ${hand ? 'left to the north' : 'hand still'}: on Murree Road after ${time.toFixed(2)} s, then ${where(r)}, side ${r.lat.toFixed(1)}, way ${r.dir}, touches ${r.crash.count.touch} ${[...new Set(fa)].slice(0, 3).join('; ')}`);
}
// every crossing: from each arm into each other arm, left, right and straight on, as a person does it
// every mouth from the ride roads into the streets: slow and fast, from the kerb and from the middle of the lane, early key and late key
if (parts.includes('mouths')) { let n = 0; const off = [], slow = []; const [part, of] = (arg.share ?? '1/1').split('/').map(Number); const list = town.joins.filter((_, i) => i % of === part - 1);
  const rows = await split(import.meta.url, 'mouths', list, N => measure('mouth-' + N.id, null, () => {
    let n = 0; const off = [], slow = [];
    for (const e of N.ends) { if (e.s > 5 && e.S.oneway) continue; const S = e.S, d = e.s > 5 ? -1 : 1, q = S.path.at(clamp(e.s + d * 12, 0, S.path.length)), out = q.a + (d < 0 ? Math.PI : 0);
  for (const v of [4, 6, 8, 10]) for (const lat of [-1.9, -1, 0]) for (const sec of [.9, 1.5, 2.6]) { const early = 3 + v * sec, r = rider(100, 0), g = r.ways.list.find(l => l.way.id === N.join.road); if (g) { r.frame = g; r.at = N.join.s - 45; r.dir = 1; r.lat = lat; r.place(); } else { r.go(route.toLoop(N.join.road, N.join.s - 45)); r.lat = lat; r.place(); } around(r.pos.x, r.pos.z); r.v = v; const fa = [], x0 = r.pos.x, z0 = r.pos.z, bend = wrap(out - r.heading); if (Math.abs(bend) > 2.4) continue;
    let t = 0, ok = false, least = 99, seen = false, hold = 0, k = 0; while (t < 30 && !ok) { const near = Math.hypot(r.pos.x - N.x, r.pos.z - N.z), onIt = r.frame.street === S; if (k++ % 6 === 0) { const b = town.near(r.pos.x, r.pos.z).find(q => q.S === S), aim = S.path.at(clamp((b ? b.s : e.s) + d * 9, 0, S.path.length - 1), {}), off = wrap(Math.atan2(aim.z - r.pos.z, aim.x - r.pos.x) - r.heading); seen ||= near < early; hold = seen && Math.abs(off) > .15 && (onIt || off * bend > 0) ? Math.sign(off) : 0; } // he looks at a point 9 m along the street
      if (onIt || r.loose) least = Math.min(least, r.v); step(r, hold ? { steer: hold, throttle: r.v < v ? .5 : 0, brake: 0 } : r.loose ? { steer: 0, throttle: .4, brake: 0 } : { steer: 0, throttle: r.v < v ? .5 : 0, brake: 0 }, x => fa.push(x)); t += TICK; { const T = r.frame.street; ok = !!T && !r.loose && (T === S ? Math.abs(r.at - e.s) > Math.min(25, S.path.length - 6) : T.name === S.name && S.name && Math.hypot(r.pos.x - N.x, r.pos.z - N.z) > 28) || !!T && T !== S && S.path.length < 40; } if (Math.hypot(r.pos.x - x0, r.pos.z - z0) > 130) break; }
    n++; const name = `${N.join.road} ${N.join.s.toFixed(0)} into ${S.name || 'lane ' + S.id} (${S.path.at(clamp(e.s + d * 3, 0, S.path.length)).w.toFixed(1)} m, bend ${(bend * 57.3).toFixed(0)}) at ${(v * 3.6).toFixed(0)} km/h from ${lat}, key ${sec} s before`; if (!ok || fa.length || r.crash.fell) off.push(`${name}: ${fa[0] ?? (r.crash.fell ? 'fell' : 'not there')}, now ${where(r)}`); else if (least < .8) slow.push(`${name} ${t.toFixed(0)} s`); } }
    return { n, off, slow };
  }));
  for (const row of rows) { n += row.n; off.push(...row.off); slow.push(...row.slow); }
  say(off.length <= n * .04, `${n - off.length} of ${n} rides into ${town.joins.length} mouths${off.slice(0, +(arg.show ?? 8)).map(x => '\n       ' + x).join('')}`); say(slow.length < n * .03, `${slow.length} of them stood still at a corner${slow.slice(0, +(arg.show ?? 8)).map(x => '\n       ' + x).join('')}`); }
// Islamabad: a rider near each edge of a wide road goes straight on over its end with still hands. No kerb may stand in his way
if (arg.isb && parts.includes('edges')) { let n = 0; const hit = []; for (const S of mine(town.streets, S => S.b)) { const L = S.path.length, w = S.path.at(L, {}).w; if (L < 60 || w < 7.5) continue;
  for (const sd of [-1, 1]) { const r = onStreet(S, L - 30, 1, 12, sd * (S.path.at(L - 30, {}).w / 2 - 1.4)); for (let t = 0; t < 5; t += TICK) step(r, { steer: 0, throttle: r.v < 12 ? .4 : 0, brake: 0 }, () => {}); n++; if (r.crash.count.touch || r.crash.fell) hit.push(`${S.name || 'lane'} ${S.id} way ${S.edges[0][15]} ends at ${S.b.x.toFixed(0)}, ${S.b.z.toFixed(0)}, ${w.toFixed(1)} m wide, ${sd < 0 ? 'left' : 'right'} edge: ${r.crash.fell ? 'fell' : r.crash.last?.kind + ' ' + r.crash.last?.type}, then ${where(r)}`); } }
  log(`${n} rides along the edges, ${hit.length} touch`); for (const h of hit) log('    ' + h); }
// Islamabad: the roads behind the barriers stay closed (src/town/isb-part.js). Nobody falls there at full speed, a held key finds the slip road back, and wild riders do not get in
if (arg.isb && town.part && parts.includes('closed')) {
  const doors = []; for (const N of town.nodes) { const E = town.edges.filter(e => e[1] === N.id || e[2] === N.id).map(e => town.by[e[0]]), out = E.filter(S => S.shut); if (!out.length || !N.ends.length) continue; const A = N.ends.filter(e => e.s > 60).sort((a, b) => b.S.path.at(b.s, {}).w - a.S.path.at(a.s, {}).w)[0]; if (A) doors.push({ N, A, out }); }
  const deep = r => { let m = 0; for (const q of town.near(r.pos.x, r.pos.z)) if (q.S.shut && q.e < -.6 && Math.abs(q.y - r.pos.y) < 1.5) { let open = 99; for (const o of town.near(r.pos.x, r.pos.z)) if (!o.S.shut) open = Math.min(open, o.e); m = Math.max(m, open); } return m; };
  for (const { N, A, out } of doors) { if (arg.node && !arg.node.split(',').includes(String(N.id))) continue; const at = `${N.x.toFixed(0)}, ${N.z.toFixed(0)}: ${A.S.name || 'lane ' + A.S.id} to ${out.map(S => S.name || 'lane ' + S.id).join(' + ')}`; let falls = 0, touch = 0, inside = 0, back = 0, n = 0, m = 0; const L = Math.min(A.s - 5, 130), hw = A.S.path.at(A.s, {}).w / 2, end = A.S.a !== A.S.b && A.s > A.S.path.length - 2; const corner = end && onStreet(A.S, A.s - L, 1, 0).streets.corner(N, A.S);
    const B = N.ends.filter(e => e.S !== A.S && (e.s < 1 || !e.S.oneway)).sort((a, b) => b.S.path.at(b.s, {}).w - a.S.path.at(a.s, {}).w)[0], aim = {}; // the way that is open. With the key: he looks along it and steers there
    for (const f of [-.85, -.5, 0, .5, .85]) for (const keys of corner ? [true] /* nobody gets round it with still hands */ : end && !onStreet(A.S, A.s - L, 1, 0).streets.barred(N, A.S) ? [false] /* the road goes on: nobody has to steer */ : [false, true]) { const r = onStreet(A.S, A.s - L, 1, 15, f * hw); let t = 0, d = 0, hand = 0, round = false; for (let k = 0; t < 40; t += TICK, k++) { const near = Math.hypot(r.pos.x - N.x, r.pos.z - N.z);
      if (keys && B && k % 6 === 0) { const q = town.near(r.pos.x, r.pos.z).find(q => q.S === B.S), g = B.s < 1 ? 1 : -1, u = q ? Math.max(0, (q.s - B.s) * g) : 0; B.S.path.at(clamp(B.s + g * (u + 8), 0, B.S.path.length), aim); const off = wrap(Math.atan2(aim.z - r.pos.z, aim.x - r.pos.x) - r.heading); hand = near < 40 && r.frame.street !== B.S && Math.abs(off) > .13 ? Math.sign(off) : 0; }
      step(r, { steer: hand, throttle: r.v < 15 && !(near < 40 && r.v > 7) ? .4 : 0, brake: 0 }, () => {}); if (t % .25 < TICK) d = Math.max(d, deep(r)); if (arg.trace && t % 1 < TICK && near < 60) log(`   ${f} ${keys ? 'keys' : 'still'} ${t.toFixed(0)} s ${where(r)} lat ${r.lat.toFixed(1)}${r.loose ? ' loose' : ''} hand ${hand} v ${r.v.toFixed(1)} way ${(r.heading * 57.3).toFixed(0)} deep ${d.toFixed(1)} touch ${r.crash.count.touch} ${r.crash.last ? r.crash.last.kind + ' ' + r.crash.last.part + ' ' + r.crash.last.at.toArray().map(v => v.toFixed(1)) : ''}`); if (corner && B && r.frame.street === B.S && !r.loose && near > 6) { round = true; break; } if (r.crash.fell || r.frame.street !== A.S && near > 45) break; }
      if (r.crash.fell && arg.trace) log(`   FELL ${f} ${keys} after ${t.toFixed(1)} s at ${where(r)}, ${r.pos.x.toFixed(1)}, ${r.pos.y.toFixed(1)}, ${r.pos.z.toFixed(1)}: ${r.crash.fell.kind} ${r.crash.fell.part} ${r.crash.fell.vn.toFixed(1)} m/s`);
      n++; falls += !!r.crash.fell; touch += r.crash.count.touch > 0; inside += d > 3; const out = !r.crash.fell && (corner ? round : r.frame.street !== A.S && !r.loose); if (end) { m++; back += out; } }
    const rnd = ((q) => () => (q = q * 16807 % 2147483647) / 2147483647)(N.id + 7); let wild = 0, most = 0; for (let k = 0; k < 6; k++) { const r = onStreet(A.S, A.s - 25, 1, 6, (rnd() - .5) * hw); let h = 0, d = 0; for (let t = 0; t < 45; t += TICK) { if (t % .6 < TICK) h = rnd() < .4 ? 0 : rnd() < .5 ? -1 : 1; step(r, { steer: h, throttle: r.v < 7 ? .5 : 0, brake: 0 }, () => {}); if (t % .25 < TICK) { const e = deep(r); if (e > 3 && d <= 3 && arg.trace) log(`   wild ${k} gets in at ${r.pos.x.toFixed(1)}, ${r.pos.z.toFixed(1)} after ${t.toFixed(0)} s`); d = Math.max(d, e); } } wild += d > 16; most = Math.max(most, d); }
    say(!falls && !inside && !wild && back === m, `closed at ${at}: ${n} rides, ${falls} falls, ${touch} touch, ${inside} got in; ${back} of ${m} go on; wild riders ${wild} of 6 got further than 16 m behind, at most ${most.toFixed(1)} m`); }
}
if (parts.includes('joins')) {
  const list = arg.node ? arg.node.split(',').map(i => town.nodes.find(n => n.id === +i)) /* --node=434,507 --trace */ : arg.all ? mine(town.nodes.filter(n => n.ends.length), n => n) : town.nodes.filter(n => n.ends.some(e => e.S === C)); let n = 0, good = 0; const why = new Map();
  const rows = await split(import.meta.url, 'joins', list, N => measure('join-' + N.id, null, () => {
    let n = 0, good = 0; const why = new Map();
    const arms = []; for (const { S, s } of N.ends) { if (S.path.length < 26) continue; if (s > 24) arms.push({ S, s, d: 1 }); if (s < S.path.length - 24) arms.push({ S, s, d: -1 }); } // d: the way that leads to the crossing
    for (const A of arms) for (const B of arms) { if (A === B || A.S.oneway && A.d < 0 || B.S.oneway && B.d > 0) continue; const pa = A.S.path.at(clamp(A.s - A.d * 6, 0, A.S.path.length)), pb = B.S.path.at(clamp(B.s - B.d * 6, 0, B.S.path.length)), ha = pa.a + (A.d < 0 ? Math.PI : 0), hb = pb.a + (B.d > 0 ? Math.PI : 0), bend = wrap(hb - ha); if (Math.abs(bend) > 2.3) continue;
      const v = Math.min(pa.w, pb.w) < 3.2 ? 3.5 : 6, r = onStreet(A.S, A.s - A.d * 20, A.d, v), fa = [], sd = Math.sign(bend), far = pa.w / 2 + 3; let t = 0, ok = false; const done = () => r.frame.street === B.S && (r.at - B.s) * -B.d > Math.max(8, open + 8); const near = () => Math.hypot(r.pos.x - N.x, r.pos.z - N.z); let open = 0, slip = 0; if (arg.isb && Math.abs(bend) < .6 && A.S !== B.S && A.d > 0) { /* a slip road: a rider holds the key when he sees it leave the edge, not at the point on the map. The road that he leaves may go on under another number */
        const on = [], m = {}; for (let T = A.S, s = A.s, g = 0; g < 4 && T; g++) { on.push(T); if (T.path.length - s > 60) break; const end = T.path.at(T.path.length, m).a, E = T.b; let b = null, k = .35; for (const e of E.ends) if (e.S !== T && e.S !== B.S && e.s < e.S.path.length - 5) { const d = Math.abs(wrap(e.S.path.at(clamp(e.s + 5, 0, e.S.path.length), m).a - end)); if (d < k && e.S.path.at(e.s, m).w >= 6) { k = d; b = e; } } T = b?.S; s = b?.s ?? 0; }
        if (on.length > 1 || A.S.path.length - A.s > 60) while (open < Math.min(90, (B.d < 0 ? B.S.path.length - B.s : B.s) - 2)) { B.S.path.at(clamp(B.s - B.d * open, 0, B.S.path.length), pb); let d = 99, w = 0, side = 0; for (const T of on) { const q = T.path.nearest(pb.x, pb.z); if (q.d < d) { d = q.d; T.path.at(q.s, m); w = m.w; side = Math.sign((pb.x - m.x) * m.rx + (pb.z - m.z) * m.rz); } } if (d > w / 2 - 1.2) { if (open > 4) slip = side; break; } open += 2; } }
      const away = A.S.path.length - A.s > 14 && A.d > 0 && A.S !== B.S ? Math.abs(wrap(A.S.path.at(A.s + 12, {}).a - hb)) : 0; /* the road that he is on bends away from the way straight on */
      const reach = v * .9 * Math.tan(Math.min(1.2, Math.abs(bend) / 2)) + 2.2, aim = {}; let k = 0, hand = 0, seen = false; while (t < (open > 4 ? 26 : 14) && !ok) { // he looks at a point some metres along the new street and holds the key until the bike points there
        if (k++ % 6 === 0) { const q = town.near(r.pos.x, r.pos.z).find(q => q.S === B.S), u = q ? (q.s - B.s) * -B.d : 0; B.S.path.at(clamp(B.s - B.d * (Math.max(0, u) + 5 + v * .5), 0, B.S.path.length - 1), aim); let off = wrap(Math.atan2(aim.z - r.pos.z, aim.x - r.pos.x) - r.heading); const O = N.island; if (O) { const to = Math.atan2(O.z - r.pos.z, O.x - r.pos.x), d = near(), g = wrap(to - r.heading - off), R = O.r + 1; if (Math.cos(g) > 0 && Math.abs(Math.sin(g)) * d < R) off = wrap(to - Math.asin(Math.min(1, R / d)) - r.heading); } /* past the left of the island */ seen ||= slip ? u > Math.max(1, open - 14) || r.frame.street === B.S : near() < (O ? 9 : reach); hand = slip ? seen && r.frame.street !== B.S ? slip : 0 : seen && (Math.abs(bend) > .15 || away > .25 || r.loose) && Math.abs(off) > .13 && !(r.frame.street === B.S && !r.loose && Math.abs(off) < .4) ? Math.sign(off) : 0; }
        step(r, hand ? { steer: hand, throttle: r.v < v ? .4 : 0, brake: 0 } : r.loose ? { steer: 0, throttle: .4, brake: 0 } : drive(r, v), x => fa.push(x)); t += TICK; ok = done(); if (arg.trace && (k % 60 === 1 || arg.trace === 'fine' && Math.abs(r.at - A.s) < 8 && k % 6 === 1)) log(`   ${N.id} ${A.S.id} to ${B.S.id} ${t.toFixed(1)} s: ${where(r)} (${r.frame.street?.id}) lat ${r.lat.toFixed(1)} of ${(r.road.w / 2).toFixed(1)} hand ${hand}${r.loose ? ' loose' : ''} v ${r.v.toFixed(1)} way ${(r.heading * 57.3).toFixed(0)}; B e ${(town.near(r.pos.x, r.pos.z).find(q => q.S === B.S)?.e ?? 99).toFixed(1)} y ${r.pos.y.toFixed(2)}`); }
      n++; if (ok && !fa.length && !r.crash.fell) good++; else { const k = fa[0]?.replace(/[-\d.]+/g, '#') ?? (r.crash.fell ? 'fell' : 'did not come out there'); if (!why.has(k)) why.set(k, []); why.get(k).push(`crossing ${N.id} (${N.x.toFixed(0)}, ${N.z.toFixed(0)}) ${A.S.name || 'lane ' + A.S.id} to ${B.S.name || 'lane ' + B.S.id}, bend ${(bend * 57.3).toFixed(0)}: ${fa[0] ?? where(r)}`); } }
    return { n, good, why: [...why] };
  }), !arg.trace);
  for (const row of rows) {
    n += row.n; good += row.good;
    for (const [k, faults] of row.why) {
      if (!why.has(k)) why.set(k, []);
      why.get(k).push(...faults);
    }
  }
  for (const [k, l] of why) log(`  ${k}: ${l.length} times\n    ${l.slice(0, +(arg.show ?? 5)).join('\n    ')}`); say(good > n * .97, `${good} of ${n} ways over ${list.length} crossings`);
}
// a round island in a crossing: with still hands the bike goes round it on the left and on into a street; and nobody rides over it
if (parts.includes('island')) for (const O of town.islands) { let n = 0; const off = []; for (const { S, s } of O.N.ends) for (const g of [1, -1]) { if (g > 0 ? s > S.path.length - 70 : s < 70 || S.oneway) continue; for (const v of [4, 7, 11, 14]) for (const lat of [-.4, -1.9, -2.8]) {
  const r = onStreet(S, s + g * 60, -g, v, lat * -g), fa = [], id = `${S.name} at ${(v * 3.6).toFixed(0)} km/h, side ${lat}`; let least = 99, jerk = 0, there = false, t = 0, h = r.heading; for (; t < 60; t += TICK) { step(r, { steer: 0, throttle: r.v < v ? .5 : 0, brake: 0 }, x => fa.push(x)); const d = Math.hypot(r.pos.x - O.x, r.pos.z - O.z); least = Math.min(least, d); jerk = Math.max(jerk, Math.abs(wrap(r.heading - h)) / TICK); h = r.heading; there ||= d < 8; if (there && d > 30 || r.crash.fell) break; }
  n++; if (fa.length || r.crash.fell || r.crash.count.touch || t > 40 || least < O.r + .6 || jerk > 1.6) off.push(`${id}: ${fa[0] ?? ''} touches ${r.crash.count.touch}, nearest ${least.toFixed(1)} m, turns ${jerk.toFixed(1)} rad/s, ${t.toFixed(0)} s, now ${where(r)}`); } }
  say(!off.length, `round the island at ${O.x.toFixed(0)}, ${O.z.toFixed(0)}: ${n - off.length} of ${n} ways with still hands ${off.slice(0, 5).map(x => '\n       ' + x).join('')}`); }
// Ride towards both tips from the paint and beside the planted kerb.
if (parts.includes('island') && !arg.isb) {
  const road = town.streets.find(s => s.edges[0][15] === ASGHAR_WEST);
  const faults = [];
  for (const dir of [1,-1]) for (const speed of [20,50,90]) for (const lat of [0,-.73]) {
    const start = dir > 0 ? BED.start-10 : BED.end+10;
    const end = dir > 0 ? BED.end+2 : BED.start-2;
    const bike = onStreet(road,start,dir,speed/3.6,lat*dir);
    const notes = [];
    let gap = Infinity;
    for (let t=0; t<12 && (end-bike.at)*dir>0; t+=TICK) {
      step(bike,{steer:0,throttle:.5,brake:0},note => notes.push(note));
      if (mallBed(road,bike.at)) gap = Math.min(gap,Math.abs(bike.lat)-BED.half);
    }
    if (notes.length || gap < .08 || !Number.isFinite(gap) || bike.frame.street !== road ||
        (end-bike.at)*dir>0 || bike.crash.fell || bike.crash.count.touch)
      faults.push(dir+' at '+speed+' km/h, side '+lat+': '+(notes[0] ?? 'gap '+gap));
  }
  say(!faults.length, 'Asghar Mall centre kerb: '+(12-faults.length)+' of 12 passes '+faults.join(' | '));
}
// turning round on the street, from both sides, as on Murree Road
if (parts.includes('round')) { let n = 0, long = 0; for (const s of [60, 170, 300, 440, 520]) for (const dir of [1, -1]) for (const sd of [1, -1]) for (const v0 of [0, 4, 7]) {
  const r = onStreet(C, s, dir, v0), fa = []; let t = 0, turn = 0, h = r.heading; while (t < 9 && Math.abs(turn) < 2.8) { step(r, { steer: sd, throttle: 1, brake: 0 }, x => fa.push(x)); turn += wrap(r.heading - h); h = r.heading; t += TICK; } n++; long = Math.max(long, t); if (turn * sd < 2.8 || t > 5 || r.crash.fell || fa.length) say(false, `round at ${s}, way ${dir}, hand ${sd}, from ${v0} m/s: ${t.toFixed(1)} s, fell ${r.crash.fell?.kind ?? 'no'}, now ${where(r)} ${[...new Set(fa)].slice(0, 2)}`); } say(true, `${n} turns round on Circular Road, the longest ${long.toFixed(1)} s`); }
// Ride to both ends of every new town street and turn back. Also try
// missing the turn at speed, as on lane 179. Map b1d6c7da
// had 506 edges. Street numbers change when a way splits.
if (parts.includes('ends') && !arg.isb) {
  const holes = new Set(), missed = [];
  let ends = 0, runs = 0;
  for (const S of town.streets) {
    const original = S.edges[0][15] === 833367085;
    if (!original && !S.edges.some(e => e[0] >= 506)) continue;
    const L = S.path.length;
    for (const dir of [1, -1]) {
      const id = S.id + (dir > 0 ? ' end' : ' start'), tip = dir > 0 ? S.b : S.a;
      const start = (back, v) => {
        const r = rider(route.toLoop('north', 3387), 0, false);
        r.streets.put(S, dir > 0 ? L - back : back, 0, dir);
        around(r.pos.x, r.pos.z);
        r.v = v;
        return r;
      };
      const note = x => { if (x === 'no ground under the wheels') holes.add(id); };
      ends++;
      for (const v of original ? [10, 15.3] : [15.3]) {
        const r = start(Math.min(20, L - 1), v);
        let drop = 0;
        for (let k = 0; k < 480; k++) {
          const speed = r.v;
          step(r, { steer: 0, throttle: .5, brake: 0 }, note);
          drop = Math.max(drop, speed - r.v);
        }
        if (original && dir > 0 && drop > 1.5) say(false, `bike stopped beyond ${id} at ${v} m/s`);
        runs++;
      }
      let back = false;
      // At a fork a held key can select a side street. Try the other
      // hand and approach speeds. Keep any missing contact on all attempts.
      turn: for (const [v, lead] of [[2, 1.2], [4, 1.2], [.5, 1.2], [2, 1.8], [4, 1.8], [6, 1.8], [3, 2.5]]) for (const hand of [1, -1]) {
        const r = start(3, v), heading = r.heading;
        let near = false;
        for (let k = 0; k < 720; k++) {
          const distance = Math.hypot(r.pos.x - tip.x, r.pos.z - tip.z);
          if (distance > 25) break;
          near ||= distance < lead;
          step(r, { steer: near ? hand : 0, throttle: near ? 1 : .3, brake: 0 }, note);
          if (r.crash.fell) break;
          if (near && Math.abs(wrap(r.heading - heading)) >= 2.8) { back = true; break turn; }
        }
      }
      if (!back) missed.push(id);
    }
  }
  say(ends && !holes.size, `${ends} ends, ${runs} straight rides, missing ground at ${holes.size}${holes.size ? ' ' + [...holes].join(', ') : ''}`);
  say(!missed.length, `turned round at ${ends - missed.length} of ${ends} ends${missed.length ? '. Missed ' + missed.join(', ') : ''}`);
}
if (parts.includes('wild')) {
  let seed = +(arg.seed ?? 1) * 7919; const rnd = (p = 0, q = 1) => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return p + seed / 4294967296 * (q - p); }; const min = +(arg.min ?? 4), found = new Map(), some = arg.all ? mine(town.streets, S => S.a) : town.streets.filter(S => S === C || S.edges.some(e => C.edges.some(c => [c[1], c[2]].some(k => k === e[1] || k === e[2])))); let falls = 0, touches = 0, stuck = 0, n = 0; const spots = [];
  for (let k = 0; k < min * 3; k++) { const S = k % 2 && !arg.all ? C : some[rnd(0, some.length) | 0], r = onStreet(S, rnd(2, S.path.length - 2), rnd() < .5 ? 1 : -1, rnd(2, 7), 0); let inp = { steer: 0, throttle: .5, brake: 0 }, w = 0, held = 0, px = r.pos.x, pz = r.pos.z, back = false;
    for (let i = 0; i < 2400; i++) { if (--w < 0) { w = rnd(30, 240); inp = { steer: rnd() < .3 ? 0 : rnd() < .6 ? Math.sign(rnd(-1, 1)) : rnd(-1, 1), throttle: rnd() < .75 ? rnd(.3, 1) : 0, brake: rnd() < .08 ? 1 : 0 }; back = false; } if (r.v < .1 && r.nose > 0 && inp.throttle > 0) { held++; if (held > 60 && !back) { back = true; w = 220; inp = { steer: inp.steer, throttle: 0, brake: 1 }; } } else if (!back) held = 0;
      step(r, inp, x => { const q = x.replace(/[-\d.]+/g, '#'); if (!found.has(q)) found.set(q, []); found.get(q).push(`${x} at ${where(r)} lat ${r.lat.toFixed(1)} (${r.pos.x.toFixed(1)}, ${r.pos.z.toFixed(1)}) v ${r.v.toFixed(1)}`); }); n++; if (r.crash.fell) { falls++; r.crash.fell = null; } if (i % 600 === 599) { if (Math.hypot(r.pos.x - px, r.pos.z - pz) < .05) { stuck++; spots.push(`${where(r)} lat ${r.lat.toFixed(1)} heading ${(r.st.heading * 57).toFixed(0)} (${r.pos.x.toFixed(1)}, ${r.pos.z.toFixed(1)}) loose ${r.loose} nose ${r.nose.toFixed(1)} thr ${inp.throttle.toFixed(1)} brake ${inp.brake} steer ${inp.steer.toFixed(1)}`); } px = r.pos.x; pz = r.pos.z; } } touches += r.crash.count.touch; }
  for (const [k, l] of found) say(false, `${k}: ${l.length} times, ${l.filter((x, i) => !i || i % 40 === 0).slice(0, 4).join(' | ')}`); say(stuck < min * .5, `wild riding: ${(n / 7200).toFixed(1)} min, ${touches} touches, ${falls} hard hits, stood still for 5 s ${stuck} times ${spots.slice(0, 5).join(" | ")}`);
}
// the ground itself: under every point of the streets lies a road, level with the numbers, and next to it no hole
/** a wall between two places, half a metre above the higher one: the top of a parapet is narrower than the half metre between two samples */
const wall = (x, z, u, v, y) => { for (const [m, n, o, q] of [[x, z, u, v], [u, v, x, z]]) { a.set(m, y, n); b.set(o, y, q); if (world.cast(a, b, false) < 1) return true; } return false; };
// Check the concrete feet separately. A deliberate block at a map end
// may span its own lane. Every other open lane needs a metre of space.
if (parts.includes('ground') && town.part) {
  const { barriers } = await import('../src/town/isb-part.js');
  const hits = new Set();
  let source, tested = 0;
  const map = Object.create(town);
  map.streetOf = (cell, e) => source = town.streetOf(cell, e);
  const mesh = {
    v(x, y, z) { return { x, y, z }; },
    q(a, b, c) {
      if (Math.abs(c.y - a.y - .3) > 1e-6) return; // bottom face of each side
      for (let i = 0; i <= 8; i++) {
        const x = a.x + (b.x - a.x)*i/8, z = a.z + (b.z - a.z)*i/8;
        tested++;
        for (const q of town.near(x,z)) {
          if (q.S === source || q.S.shut || q.e >= 1 || Math.abs(q.y - a.y - .2) >= 3) continue;
          hits.add(`street ${source.id} near ${q.S.id} at ${x.toFixed(1)},${z.toFixed(1)}`);
        }
      }
    }
  };
  for (const cell of town.cells.values()) if (cell.pack === 'isb') barriers(mesh, map, cell);
  say(tested && !hits.size, `blocks within 1 m of open lanes: ${hits.size} of ${tested} points ${[...hits].slice(0, 8).join(' | ')}`);
  drawn.resetGround(true);
  world = drawn.world;
}
// The rider can reach the drops beside the lane up to the first
// vertical face. Check the face itself, including thin wall tops.
// A rising bank that crosses the same ray must not hide a drop.
const faces = {t:[], i:[]};
function behindWall(p, lateral) {
  const edge = Math.sign(lateral)*(p.w/2-.3);
  if (Math.abs(lateral) <= Math.abs(edge)) return false;
  const x = p.x+p.rx*edge, z = p.z+p.rz*edge, y = p.y+.5;
  const dx = p.rx*(lateral-edge), dz = p.rz*(lateral-edge);
  return vertical(x,y,z,dx,dz);
}
function vertical(x,y,z,dx,dz) {
  world.find(Math.min(x,x+dx),y,Math.min(z,z+dz),Math.max(x,x+dx),y,Math.max(z,z+dz),faces);
  for (let k=0; k<faces.n; k++) {
    const v=faces.t[k], i=faces.i[k];
    const ny=(v[i+5]-v[i+2])*(v[i+6]-v[i])-(v[i+3]-v[i])*(v[i+8]-v[i+2]);
    if (Math.abs(ny)<1e-6 && crosses(v,i,x,y,z,dx,0,dz)<=1) return true;
  }
  return false;
}
// At the end of a bridge the ray can run along the parapet and
// land on its cap. Verify a vertical side within one wall width.
function wallTop(p,l,y) {
  if (y < p.y+.7 || Math.abs(l)<p.w/2) return false;
  const x=p.x+p.rx*l, z=p.z+p.rz*l;
  return vertical(x,y-.36,z,.35,0) || vertical(x,y-.36,z,-.35,0) ||
    vertical(x,y-.36,z,0,.35) || vertical(x,y-.36,z,0,-.35);
}
// A ground ray from saddle height also hits the underside of a deck.
// Only an upward face supports a wheel on the shoulder below it.
function shoulder(x,y,z) {
  world.find(x,y-1.5,z,x,y+1.2,z,faces);
  let t=1;
  for (let k=0; k<faces.n; k++) {
    const v=faces.t[k], i=faces.i[k];
    const ny=(v[i+5]-v[i+2])*(v[i+6]-v[i])-(v[i+3]-v[i])*(v[i+8]-v[i+2]);
    if (ny>0) t=Math.min(t,crosses(v,i,x,y+1.2,z,0,-2.7,0));
  }
  return t>=1 ? null : y+1.2-2.7*t;
}
// A bank can rise above the 1.2 m ray origin at the last sample.
// Accept only a continuous triangle under both points, with the same
// 34 cm limit. A gap between two triangles still fails.
function sameBank(p,x,z,y,last) {
  const top = Math.max(y,last);
  if (top <= p.y+1.2-.34) return false;
  const u=x-.5*p.rx, v=z-.5*p.rz, start=top+.34;
  world.find(Math.min(x,u),top,Math.min(z,v),Math.max(x,u),start,Math.max(z,v),faces);
  for (let k=0; k<faces.n; k++) {
    const t=faces.t[k], i=faces.i[k];
    const h = (a,b) => start-crosses(t,i,a,start,b,0,-1,0);
    const a=h(x,z), b=h(u,v);
    if (Math.abs(a-b)<=.34 && (Math.abs(a-top)<1e-5 && b>p.y+1.2 ||
                              Math.abs(b-top)<1e-5 && a>p.y+1.2)) return true;
  }
  return false;
}
if (parts.includes('ground')) { let n = 0; const hole = [], step_ = [], over = []; const list = arg.all ? mine(town.streets, S => S.a) : town.streets.filter(S => S === C || S.edges.some(e => C.edges.some(c => [c[1], c[2]].some(k => k === e[1] || k === e[2]))));
  const rows = await split(import.meta.url, 'ground', list, S => measure('ground-' + S.id, null, () => {
    let n = 0; const hole = [], step_ = [], over = [];
    const p = {};
    for (let s = .5; s < S.path.length; s += 1.5) {
      S.path.at(s, p);
      around(p.x, p.z);
      let last = null;
      for (let l = -p.w/2-3; l <= p.w/2+3.01; l += .5) {
        const x = p.x+p.rx*l, z = p.z+p.rz*l;
        // Measure the raised planting bed below its leaves.
        const bed = Math.abs(l) < BED.half && mallBed(S,s);
        const above = bed ? .18 : 1.2;
        a.set(x, p.y+above, z);
        b.set(x, p.y-1.5, z);
        const outside = arg.isb && Math.abs(l) >= p.w/2;
        const t = outside ? null : world.cast(a,b,false);
        const y = outside ? shoulder(x,p.y,z) : t >= 1 ? null : above-(above+1.5)*t+p.y;
        const at = () => `${S.name || 'lane '+S.id} ${s.toFixed(0)} side ${l.toFixed(1)} (${x.toFixed(1)}, ${z.toFixed(1)})`;
        n++;
        if (y === null) {
          if (!arg.isb || !behindWall(p,l)) hole.push(at());
        } else if (Math.abs(l) < p.w/2-.3 && !town.island(x,z,2.8)) {
          const h = town.height(x,z,S.level) + (bed ? .15 : 0);
          if (Math.abs(y-h) > .035) over.push(`${((y-h)*100).toFixed(0)} cm ${at()}`);
        } else if (last !== null && Math.abs(y-last) > .34 &&
                   !wall(x-p.rx*.5,z-p.rz*.5,x,z,Math.max(y,last)+.5) &&
                   !(arg.isb && (behindWall(p,l < 0 ? l-.5 : l) ||
                     wallTop(p,l,y) || wallTop(p,l-.5,last) || sameBank(p,x,z,y,last)))) {
          step_.push(`${((y-last)*100).toFixed(0)} cm ${at()}`);
        }
        last = y;
      }
    }
    return { n, hole, step_, over };
  }));
  for (const row of rows) {
    n += row.n;
    for (const [dst, src] of [[hole, row.hole], [step_, row.step_], [over, row.over]]) for (const entry of src) dst.push(entry);
  }
  for (const [k, l] of [['no ground', hole], ['not level with the street', over], ['a step beside the street', step_]]) say(!l.length, `${k}: ${l.length} of ${n} points ${arg.show ? l.map(x => '\n    ' + x).join('') : l.filter((x, i) => i % Math.max(1, l.length / 6 | 0) === 0).slice(0, 6).join(' | ')}`); }
if (parts.includes('ground') && town.part) {
  drawn.resetGround();
  world = drawn.world;
}
// each map cell alone, as the game loads them: every plot has its street
if (parts.includes('cells')) { const { Town } = await import('../src/town/net.js'), off = []; let n = 0; for (const c of town.index.cells) { const T = new Town(town.index, route, async k => town.cells.get(k)); await T.need([c]); for (const p of T.cells.get(c).plots) { n++; if (!T.by[p[1]]?.path) off.push(`${c} street piece ${p[1]}`); } } say(!off.length, `${n} plots, without a street when their cell comes alone: ${off.length} ${off.slice(0, 5).join(', ')}`); }
// Murree Road rides exactly as before: the same hands with and without the town give the same line, except when somebody turns into a street
if (parts.includes('same') || parts.includes('sameline')) {
  const line = []; for (const dir of ['north', 'south']) for (const v of [6, 14, 21]) for (const s0 of dir === 'north' ? [200, 3200, 4300, 5700] : [200, 13000, 15500, 17300]) { const r = rider(route.toLoop(dir, s0), -1.5); r.v = v; for (let i = 0; i < 120 * 26; i++) { const k = i % 480; r.update(TICK, { steer: k < 50 ? .6 : k > 240 && k < 290 ? -.6 : 0, throttle: r.v < v ? .7 : 0, brake: 0 }); if (i % 60 === 0) around(r.pos.x, r.pos.z); if (i % 240 === 0) line.push([dir, r.at.toFixed(2), r.lat.toFixed(2)].join(' ')); } }
  if (parts.includes('sameline')) { log('LINE' + JSON.stringify(line)); process.exit(0); }
  const { execFileSync } = await import('child_process'), o = execFileSync(process.execPath, [new URL(import.meta.url).pathname, '--part=sameline', '--notown', '--full'], { stdio: ['ignore', 'pipe', 'ignore'] }).toString(), was = JSON.parse(o.slice(o.indexOf('LINE') + 4)), off = line.filter((l, i) => l !== was[i]); say(!off.length, `Murree Road with and without the streets: ${line.length} places on 24 rides, ${off.length} differ ${off.slice(0, 4).join(' | ')}`);
}
return bad.length - before;
}
