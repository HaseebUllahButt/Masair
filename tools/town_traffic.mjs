// --flow=1: how fast the traffic near the rider flows on each 50 m, and who holds the slow rows
// Vehicles on the town streets without a browser: somebody rides through the streets, stands, comes the wrong way, and the traffic must
// not touch him, not touch each other, stay on the asphalt, not appear in sight and not stand for ever.
//   node tools/town_traffic.mjs [--level=normal|rush|quiet] [--at=circular|sixth|sixthin|sixthout|banni|saidpur|market|asghar|mouth|road5|road4|cross5|sarafa|masjid] [--min=3] [--how=ride|stand|wrong|cross|beside] [--seed=7]
//   node tools/town_traffic.mjs --at=road4 --passes=10    he rides the same way into the crossing at the end of the street again and again: how long does he stand behind a row?
//   node tools/town_traffic.mjs --rings [--level=rush]   watch every open roundabout with two seeds
//   node tools/town_traffic.mjs --set=1/2     the usual scenes, two at a time (1/2 and 2/2 are all of them; --more=100 gives other seeds)
import { parentPort, workerData } from 'node:worker_threads';
import { format } from 'node:util';
import { slot } from './checks/slot.mjs';
import { check, savedResult, readInput } from './checks/finished.mjs';
const parse = argv => Object.fromEntries(argv.map(a => a.slice(2).split('=')));
const arg = parse(process.argv.slice(2));
const SCENES = ['market beside normal 5', 'saidpur beside rush 5', 'sixthin ride rush 3', 'over2 stand normal 4', 'over94 stand rush 5', 'over94 wrong normal 6', 'mouth ride normal 8', 'banni ride normal 9', 'banni stand rush 10', 'circular wrong rush 12', 'saidpur ride rush 13', 'saidpur stand normal 14', 'market ride normal 15', 'market wrong rush 16', 'over103 ride rush 17', 'over103 stand normal 18', 'over11 ride rush 19', 'over12 stand normal 20', 'circular ride quiet 21', 'saidpur wrong normal 22', 'mouth stand rush 23', 'mouth ride rush 7', 'over2 ride rush 1', 'turn40 stand normal 3', 'cross5 stand normal 8', 'cross5 ride rush 6', 'turn40 ride rush 2', 'turn1 stand rush 3', 'masjid ride rush 4', 'mall stand normal 4', 'mall stand rush 5'];
if (process.argv.includes('--rings')) {
  const { town } = await import('./drawn.mjs');
  const { Locals } = await import('../src/town/traffic.js');
  const { bare } = await import('../src/town/busy.js');
  const T = new Locals(null, town, {});
  T.read();
  const streets = town.streets.filter(s => !s.shut && T.rings.has(s) && T.rings.get(s).out.some(o => !bare(o.e.S)));
  if (!streets.length) throw Error('No open roundabouts');
  let failed = false;
  for (const s of streets) for (const seed of [1, 2]) {
    const args = [`--ring=${s.id}`, '--how=stand', '--hold=1', '--off=-2', `--seed=${seed}`,
      `--level=${arg.level ?? 'normal'}`, `--min=${arg.min ?? 2}`];
    args.push('--all'); // A cached single scene exits its process. Run all rings here.
    if (await scene(args, console.log)) failed = true;
  }
  process.exitCode = +failed;
} else if (arg.set) {
  const [i, n] = arg.set.split('/').map(Number);
  const list = SCENES.filter((x, k) => k % n === i - 1), known = new Map();
  let failed = 0;
  async function one() {
    const worker = slot(new URL(import.meta.url), { workerData: { scenes: true } });
    try {
      for (let x; (x = list.shift());) {
        const [at, how, level, seed] = x.split(' ');
        const argv = [`--at=${at}`, `--how=${how}`, `--level=${level}`, `--seed=${+seed + +(arg.more ?? 0)}`, `--min=${arg.min ?? 2}`];
        if (process.argv.includes('--all') || process.argv.includes('--full')) argv.push('--all');
        const report = savedResult(import.meta.url, argv, known);
        if (report?.failed) failed++;
        let lines = report?.lines;
        if (!lines) {
          const result = await worker.run(argv);
          if (result.failed) failed++;
          lines = result.lines;
        }
        console.log(`[${x}] ` + lines.filter(l => /^(FAULT|ok)/.test(l)).map(l => l.slice(0, 520)).join('\n   '));
      }
    } finally { await worker.close(); }
  }
  await Promise.all(process.env.PQ_WORKERS === '2' ? [one(), one()] : [one()]);
  console.log(failed ? `FAULTS in ${failed} scenes` : 'no faults');
  process.exit(failed ? 1 : 0);
} else if (workerData?.scenes) {
  parentPort.on('message', async argv => {
    const lines = [];
    const failed = await scene(argv, (...args) => lines.push(format(...args)));
    parentPort.postMessage({ lines, failed });
  });
} else {
  process.exitCode = await scene(process.argv.slice(2), console.log) ? 1 : 0;
}

// Drivers, timers, diagnostic histories and fault counters belong to one scene.
async function scene(argv, print) {
const state = {};
const arg = parse(argv), H = 1 / 40, level = arg.level ?? 'normal', minutes = +(arg.min ?? 3), how = arg.how ?? 'ride', wrap = a => a - 2 * Math.PI * Math.round(a / (2 * Math.PI)), bad = new Map(), fault = (k, x) => { const e = bad.get(k) ?? [0, []]; e[0]++; if (e[1].length < 4) e[1].push(x); bad.set(k, e); };
const { log, finish } = check(import.meta.url, ['tools/checks/slot.mjs'], !!workerData?.scenes, argv, print);
const console = { log };
const { route, town } = await import('./drawn.mjs');
const { Drivers, KINDS, lanesOf } = await import('../src/ride/drivers.js');
const { Locals } = await import('../src/town/traffic.js'), { bare, crowds } = await import('../src/town/busy.js'), { BED, mallBed } = await import('../src/town/asghar.js');
const BEDS = town.streets.find(S => S.path && mallBed(S, BED.start)), BEDP = BEDS?.path.at((BED.start + BED.end) / 2, {});
const PLACES = { circular: ['Circular Road', 300], sixth: ['Sixth Road', 300], banni: ['Circular Road', 540], saidpur: ['Saidpur Road', 200], market: ['Commercial Market Road', 200], asghar: ['Asghar Mall Road', 200], mouth: ['Circular Road', 20], sixthout: ['Sixth Road', 770, 6], sixthin: ['Sixth Road', 40, 7], road5: ['Fifth Road', 700], road4: ['Fourth B Road', 640, 9], road4in: ['Fourth B Road', 560, 9], sarafa: ['Sarafa Bazar', 300], lane: ['Commercial Market lane', 40], tight: ['Sarafa Bazar', 180] /* 2.6 m wide, two crossings close together */, masjid: ['Jamia Masjid Road', 150], circle: ['Commercial Market Road', 560, 11], circleback: ['Commercial Market Road', 60, 12], nose: ['', 229, 15], nose2: ['', 226, 15], pair: ['Commercial Market Road', 612, 11] /* two crossings 10 m apart, 59 and 60 */, over2: ['Saidpur Road', 1640, 2], over94: ['Kashmir Road (Dalhousie Road)', 380, 94], over103: ['Haider Road (Lawrence Road)', 360, 103], over11: ['Commercial Market Road', 590, 11], over12: ['Commercial Market Road', 560, 12], turn1: ['Saidpur Road', 40, 1], turn40: ['Kohati Bazaar', 380, 40], /* where the proven streets end and drivers turn round */ cross5: ['Saidpur Road', 90, 3] /* towards the Fifth Road crossing */, mall: ['Asghar Mall Road', 45, 19] /* the planted kerb and the turning place at Bagh Sardaran */ };
const sizes = Object.fromEntries(Object.entries(KINDS).map(([id, k]) => [id, k.size])), D = new Drivers(lanesOf(route), { sizes, seed: +(arg.seed ?? 7) }), T = new Locals(D, town, sizes, +(arg.seed ?? 7)); D.locals = T; D.use(Object.keys(KINDS), !!arg.night); D.level = level; let gone = 0; D.gone = () => { gone++; };
T.read();
const ring = T.rings.get(town.streets[+arg.ring]);
if (arg.ring != null) {
  if (!ring) throw Error('No roundabout on ' + arg.ring);
  // Park off the road on a long approach. Leave the entry and both lanes free.
  const road = ring.out.map(o => o.e).filter(e => !e.S.shut && e.S.lanes && e.s > 25)
    .sort((a,b) => b.s - a.s)[0];
  if (!road) throw Error('No approach to ' + ring.id);
  arg.at = 'ring';
  PLACES.ring = [ring.id, Math.max(1, road.s - 45), road.S.id];
}
const way = /^way\/(-?\d+)\/(\d+)$/.exec(arg.at ?? '') /* --isb --at=way/<OSM way>/<metres>: a street of Islamabad */, [name, s0, id] = way ? (S => [S.name || S.cls, +way[2], S.id])(town.streets.find(S => S.pack && S.edges[0][15] === +way[1])) : PLACES[arg.at ?? 'circular'], S0 = id != null ? town.streets[id] : town.streets.filter(S => S.name === name).sort((a, b) => b.path.length - a.path.length)[0], p = {};
// the rider: along the streets on the left side like everybody else, on the way that goes on; or he stands; or he keeps to the wrong side; or he turns into every side street
const R = { S: S0, s: Math.min(s0, S0.path.length - 20), d: 1, v: how === 'stand' ? 0 : 9, out: 0, still: 0, x: 0, z: 0, h: 0, i: 0, k: 0, bend: 0 }, rnd = (() => { let s = 77 + +(arg.seed ?? 7); return () => (s = Math.imul(s, 1664525) + 1013904223 >>> 0) / 2 ** 32; })();
const riderSide = width => R.d * (how === 'wrong' && !R.S.oneway && !(R.off > 0) ? 1 : -1) * Math.max(.6, width / 2 - (how === 'stand' ? +(arg.off ?? 1) : width / 4 + (.6 - width / 4) * R.out));
const place = () => { const q = R.S.path.at(R.s, p), side = riderSide(q.w); R.x = q.x + q.rx * side; R.z = q.z + q.rz * side; if (town.layered) R.y = q.y; R.h = q.a + (R.d < 0 ? Math.PI : 0); }; place();
// --how=legs: he rides a soft line through the crossing again and again, as tools/tour.mjs does with real keys, and waits politely for whoever is before him
const LINE = how !== 'legs' ? null : (() => { const pts = []; (arg.legs ?? '11:560-625,15:225-230,12:5-60').split(',').forEach(l => { const [id, r] = l.split(':'), [a, b] = r.split('-').map(Number), S = town.streets[+id], d = b > a ? 1 : -1; for (let s = a; (b - s) * d >= 0; s += d * 1.5) { const q = S.path.at(s, p), lat = -q.w / 4 * (S.oneway ? .9 : d); pts.push([q.x + q.rx * lat, q.z + q.rz * lat, S, s, d]); } }); const l = []; for (const q of pts) { const o = l.at(-1), n = o ? Math.floor(Math.hypot(q[0] - o[0], q[1] - o[1]) / 1.5) : 0; for (let i = 1; i < n; i++) l.push([o[0] + (q[0] - o[0]) * i / n, o[1] + (q[1] - o[1]) * i / n, ...q.slice(2)]); l.push(q); } for (let n = 0; n < 30; n++) { for (let i = 1; i < l.length - 1; i++) for (const c of [0, 1]) l[i][c] = (l[i - 1][c] + 2 * l[i][c] + l[i + 1][c]) / 4;
  if (n > 9) for (const q of l) { /* in a tight lane the soft line stays in the middle part of his own half, also in a bend */ const o = q[2].oneway ? null : town.near(q[0], q[1]).find(o => o.S === q[2]); if (!o || o.w >= 3.4) continue; const own = -o.lat * q[4], m = Math.max(.45, Math.min(o.w / 2 - .65, own)) - own; if (m) { const h = town.dir(o); q[0] += Math.sin(h) * m * q[4]; q[1] -= Math.cos(h) * m * q[4]; } } } return l; })();
const along = () => { const i = Math.min(LINE.length - 2, Math.floor(R.k)), f = R.k - i, a = LINE[i], b = LINE[i + 1], c = LINE[Math.max(0, i - 1)], e = LINE[Math.min(LINE.length - 1, i + 2)]; R.x = a[0] + (b[0] - a[0]) * f; R.z = a[1] + (b[1] - a[1]) * f; R.h = Math.atan2(e[1] - c[1], e[0] - c[0]); R.S = a[2]; R.s = a[3]; R.d = a[4]; const g = LINE[Math.min(LINE.length - 1, i + 6)]; R.bend = Math.abs(wrap(Math.atan2(g[1] - e[1], g[0] - e[0]) - R.h)); };
// every number of a vehicle must be a number, also when it is drawn between two steps and when it taps its horn. The game draws first and thinks then, so the test does too
const M16 = { elements: new Float64Array(16) }, NUM = ['x', 'z', 'y', 'h', 'ch', 'sh', 'v', 'u', 'pu', 'side', 'pside', 'tilt', 'still', 'wait', 'latV', 'cp', 'sp'], odd = (c, when) => { for (const k of NUM) if (c[k] !== undefined && !Number.isFinite(c[k])) { fault('not a number', `${k} ${when} of ${c.kind.id} ${c.id}, age ${c.age?.toFixed(2)}, half ${c.half} late ${c.late}, u ${c.u} of ${c.line?.x.length}, from ${c.home ?? 'the street'}`); return true; } return false; };
D.onTap = c => { if (!odd(c, 'at the horn') && !Number.isFinite((c.x - R.x) ** 2 + (c.z - R.z) ** 2)) fault('not a number', 'how far the horn is'); };
const draw = f => { for (const c of T.cars) { T.pose(c, f, M16); if (!odd(c, 'drawn') && !M16.elements.every(Number.isFinite)) fault('not a number', `the drawn place of ${c.kind.id} ${c.id}`); } for (const o of T.walkers.shown(f * H)) if (!Number.isFinite(o.x + o.y + o.z + o.face + o.go)) fault('not a number', 'the drawn place of a person'); };
const legs = () => { let free = 60; R.lap = (R.lap ?? 0) - H; const near = T.cars.filter(c => Math.abs(c.x - R.x) < 32 && Math.abs(c.z - R.z) < 32); for (let i = Math.floor(R.k) + 1; free > 50 && i < Math.min(LINE.length, R.k + 20); i++) { const x = LINE[i][0], z = LINE[i][1]; for (const c of near) { const dx = x - c.x, dz = z - c.z; if ((c.x - R.x) * Math.cos(R.h) + (c.z - R.z) * Math.sin(R.h) > 0 && Math.abs(dx * c.ch + dz * c.sh) < c.hl + .62 && Math.abs(dz * c.ch - dx * c.sh) < c.hw + .62) { const f = Math.max(0, (i - R.k) * 1.5 - .6); if (f < free) { free = f; R.by = `${c.id} ${c.kind.id} at ${c.x.toFixed(1)}, ${c.z.toFixed(1)} to ${(c.h * 57.3).toFixed(0)} by ${c.by}`; } } } const ux = x - LINE[i - 1][0], uz = z - LINE[i - 1][1], ul = Math.hypot(ux, uz) || 1; for (const w of T.walkers.list) if (Math.abs((w.z - z) * ux - (w.x - x) * uz) / ul < .67 /* people keep .65 from him */ && Math.abs((w.x - x) * ux + (w.z - z) * uz) / ul < .9 && (w.x - R.x) * Math.cos(R.h) + (w.z - R.z) * Math.sin(R.h) > 0) { const f = Math.max(0, (i - R.k) * 1.5 - .6); if (f < free) { free = f; R.by = `person ${w.id} at ${w.x.toFixed(1)}, ${w.z.toFixed(1)} ${w.mode} lat ${w.lat.toFixed(2)} yield ${w.yield?.toFixed(1)} held ${w.held?.toFixed(1)} asked ${w.asked?.toFixed(1)}`; } } /* he brakes for people too */ } if (R.still > 8) R.push = 5; R.push = (R.push ?? 0) - H; /* after 8 s he rolls forward slowly, and drivers have to brake for him */ const want = Math.max(0, Math.min(R.bend > .25 ? 4 : 11, R.push > 0 ? Math.min(1.2, (free - .9) * .7) : (free - 2.4) * .7)); R.v += Math.max(-7 * H, Math.min(2.5 * H, want - R.v)); R.still = R.v < .3 ? R.still + H : 0; R.k += R.v * H / 1.5; if (R.k >= LINE.length - 2) { stands.push(pass); pass = { t: 0, most: 0, all: 0, at: '' }; R.k = 0; R.v = 6; R.lap = 2; } along(); };
const box = c => ({ x: c.x, z: c.z, c: c.ch, s: c.sh, l: c.hl, w: c.hw }), hits = (a, b, pad = 0) => { const dx = b.x - a.x, dz = b.z - a.z, cc = Math.abs(a.c * b.c + a.s * b.s), ss = Math.abs(a.c * b.s - a.s * b.c); return Math.abs(dx * a.c + dz * a.s) < a.l + b.l * cc + b.w * ss + pad && Math.abs(dz * a.c - dx * a.s) < a.w + b.l * ss + b.w * cc + pad && Math.abs(dx * b.c + dz * b.s) < b.l + a.l * cc + a.w * ss + pad && Math.abs(dz * b.c - dx * b.s) < b.w + a.l * ss + a.w * cc + pad; };
// The stand scene jumps to the next test site every 40 seconds. Keep the
// crowd in place and choose the closest clear stretch of the same kerb.
let site = R.s;
function nextStand() {
  const length = R.S.path.length;
  site = 30 + (site + 70) % Math.max(40, length - 60);
  const old = R.s;
  for (let i = 0; i <= 40; i++) {
    const s = site + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * .5;
    if (s < 1 || s > length - 1) continue;
    R.s = s;
    place();
    const bike = {x:R.x, z:R.z, c:Math.cos(R.h), s:Math.sin(R.h), l:1, w:.35};
    const blocked = T.walkers.list.filter(w => hits(bike, {x:w.x, z:w.z, c:Math.cos(w.h), s:Math.sin(w.h), l:.14, w:.2}));
    if (arg.why && !i && blocked.length) console.log('occupied before jump', site, blocked.map(w => [w.id,w.mode,w.s,w.lat]));
    if (!blocked.length) {
      if (arg.why && i) console.log('standing at', s);
      return;
    }
  }
  R.s = old;
  place();
  fault('no clear place for the standing bike', site);
}
// --how=beside: every 14 s he stands still against the flank of a vehicle that has come to a stop, on its left or its right, with his nose along it or turned to it. It must drive on after two seconds, when nobody else is in its way
const SIDE = { n: 0, left: 0, late: [], most: 0 }, beside = t => {
  const a = R.at; if (a) { const c = a.c, f = (c.x - a.x) * a.ch + (c.z - a.z) * a.sh; if (c.by !== 'rider' && c.v < .3) a.other += H; const gap = Math.abs((a.x0 - c.x) * -c.sh + (a.z0 - c.z) * c.ch); a.g0 ??= gap; if (gap < a.g0 - .12 && f < c.hl && !a.in) { a.in = true; fault('comes closer to the rider beside it', `${c.kind.id} ${c.id} by ${(a.g0 - gap).toFixed(2)} m, side ${a.k} turned ${a.turn}`); } a.mine += c.by === 'rider' && c.v < .3 ? H : 0; if (f > 2.5 || !T.cars.includes(c)) { SIDE.left++; SIDE.most = Math.max(SIDE.most, a.mine); a.done = true; } else if (a.mine > 4) { SIDE.late.push(`${c.kind.id} ${c.id} at ${c.x.toFixed(1)}, ${c.z.toFixed(1)} side ${a.k} turned ${a.turn}: stood ${a.mine.toFixed(1)} s for the rider beside it`); a.done = true; } else if (t - a.t > 13) a.done = true; if (a.done) R.at = null; return; }
  R.v = 0; if (t < 20 || (R.next = (R.next ?? 0) - H) > 0) return; R.next = 1; const c = T.cars.filter(c => !c.bike && c.leg !== null && !c.zones.some(o => o.held) && !c.pass && !c.rest && !c.halt && c.v > 2 && c.age > 4 && Math.hypot(c.x - R.x, c.z - R.z) < 60).sort((a, b) => a.id - b.id)[SIDE.n % 3]; if (!c) return;
  const k = SIDE.n % 2 ? 1 : -1, turn = [0, 25, 60][SIDE.n % 3], h = c.h - k * turn / 57.3, off = c.hw + .47 + .6 * Math.sin(turn / 57.3), on = c.hl * [.5, .1, .7][(SIDE.n >> 1) % 3]; c.v = 0; R.x = c.x + c.ch * on - c.sh * off * k; R.z = c.z + c.sh * on + c.ch * off * k; if (T.cars.some(q => q !== c && Math.hypot(q.x - R.x, q.z - R.z) < q.hl + 1)) { place(); return; } R.h = h; SIDE.n++; R.at = { c, x0: R.x, z0: R.z, x: c.x, z: c.z, ch: c.ch, sh: c.sh, t, k, turn, mine: 0, other: 0 }; };
const passes = +(arg.passes ?? 0), stands = []; let again = -9, leapt = -9 /* the step in which the test put him back at the start */, pass = { t: 0, most: 0, all: 0, at: '' };
{ const readFileSync = readInput; await T.walkers.read(async n => JSON.parse(readFileSync(new URL(`../public/map/${n}.json`, import.meta.url))), [...town.cells.keys()]); }
// A long moving queue is different from a closed chain of drivers who
// wait for each other. Count a lock only after ten continuous seconds.
const { watchWaits } = await import('./traffic_wait.mjs');
const checkWaits = watchWaits(D, T, line => fault('closed queue', line), console.log);
const cycles = new Map(), passed = new Set();
let longestCycle = 0;
function watchRings(t) {
  for (const c of T.cars) {
    const zone = c.zones.find(o => o.held && o.nodes.some(n => n.open != null));
    if (!zone) continue;
    if (ring && zone.nodes.includes(ring) && c.u >= zone.b) passed.add(zone);
    if (c.v > .3 || !T.waits(c,c)) continue;
    const record = cycles.get(c) ?? { since:t };
    record.last = t;
    cycles.set(c, record);
    const { since } = record;
    longestCycle = Math.max(longestCycle, t-since);
    if (t-since > 10 && !state.lock) {
      state.lock = true;
      fault('roundabout lock', `${zone.N.id}, ${c.id} at ${c.x.toFixed(0)}, ${c.z.toFixed(0)} from second ${since.toFixed(1)}`);
    }
  }
  for (const [c,record] of cycles) if (record.last !== t) cycles.delete(c);
}
const island = new Map(), seen = new Set(); let folk = 0, crossing = 0, by = 0, shops = 0; let sum = 0, near = 0, n = 0, most = 0, longest = 0, moved = 0, into = 0, out = 0, slow = 0, worst = 0, cost = 0, born = 0; const passing = new Map(), old = new Map(), t0 = performance.now(), was = { enter: T.enter, leave: T.leave }; T.enter = function (c, I) { into++; return was.enter.call(this, c, I); }; T.leave = function (c, o) { out++; old.delete(c.id); return was.leave.call(this, c, o); };
const top = {}; for (const k of ['read', 'crowd', 'mouths', 'extend', 'add', 'room', 'leads']) { const f = T[k]; T[k] = function (...a) { const s = performance.now(), v = f.apply(this, a), e = performance.now() - s; if (n > 200 && e > (top[k] ?? 0)) top[k] = e; return v; }; }
if (LINE) along(); for (let t = 0; passes && !LINE ? stands.length < passes : t < minutes * 60; t += H) {
  const oldX = R.x, oldZ = R.z;
  if (LINE) legs(); else if (how === 'beside') beside(t); else if (how !== 'stand') { // he slows down for whoever is in front of him, as a rider does
    let ahead = 99; for (const c of T.cars) { if (Math.abs(c.y - R.y) > 3) continue; const dx = c.x - R.x, dz = c.z - R.z, a = dx * Math.cos(R.h) + dz * Math.sin(R.h), b = Math.abs(dz * Math.cos(R.h) - dx * Math.sin(R.h)); const C = Math.abs(Math.cos(c.h - R.h)), S = Math.sqrt(1 - C * C), l = c.hl * C + c.hw * S; if (a > 0 && a < 25 && b < c.hw * C + c.hl * S + .55) ahead = Math.min(ahead, a - l - 1.2); }
    const space = R.still > 2 || R.squeeze > 0 ? .56 : .72;
    for (const w of T.walkers.list) {
      const dx = w.x - R.x, dz = w.z - R.z, a = dx * Math.cos(R.h) + dz * Math.sin(R.h), b = Math.abs(dz * Math.cos(R.h) - dx * Math.sin(R.h));
      if (a > 0 && a < 20 && b < space) ahead = Math.min(ahead, a - 1.6);
      // On a bend the bike follows the street. Check that path too while there is still room to brake.
      const along = (w.s - R.s) * R.d;
      if (w.S === R.S && along > 0 && along < 2.6 + R.v * R.v / 14 && Math.abs(w.lat - riderSide(R.S.path.at(w.s, p).w)) < space)
        ahead = Math.min(ahead, along - 1.6);
    }
    const ring = T.rings.get(R.S), w = Math.max(0, Math.min(ring ? 5 : 9, how === 'wrong' ? 5 : 9, (ahead - 1) * .8)); R.still = R.v < .3 ? R.still + H : 0; R.off = R.still > 12 ? 12 : (R.off ?? 0) - H; R.out = Math.max(0, Math.min(1, R.out + (R.still > 3 ? H : -R.v * H * .012))); /* who stands in the way goes to the edge */ R.v += Math.max(-7 * H, Math.min(2.5 * H, w - R.v)); if (R.hit > .3) { R.v = 0; R.s = Math.max(1, Math.min(R.S.path.length - 1, R.s - R.d * 1.2 * H)); R.out = 1; R.hit -= .2 * H; if ((R.back = (R.back ?? 0) + H) > 2) R.hit = R.back = 0; } /* he touched somebody who stands: he rolls back, as a player does */ R.s += R.d * R.v * H; const end = R.d > 0 ? R.S.path.length - 2 : 2;
    if (ring) { /* round it to one of its streets */ R.go ??= (l => l[rnd() * l.length | 0])(ring.out.filter(o => (o.e.s < 30 || !o.e.S.oneway) && (!ring.open || o.at > R.s))); if (R.s >= ring.L) R.s -= ring.L; if (Math.abs(R.s - R.go.at) < .3) { const e = R.go.e; R.go = null; R.S = e.S; R.d = e.s < e.S.path.length / 2 ? 1 : -1; R.s = e.s + R.d * 2; } } else if ((R.s - end) * R.d >= 0) { const N = (T.stops.get(R.S) ?? []).at(R.d > 0 ? -1 : 0)?.N, l = (N?.ends ?? []).flatMap(e => [1, -1].map(g => ({ S: e.S, s: e.s, d: g }))).filter(o => T.rings.has(o.S) ? o.d > 0 : (o.d > 0 ? o.S.path.length - o.s : o.s) > 30 && !(o.S.oneway && o.d < 0) && !(o.S === R.S && o.d === -R.d) && o.S.path.at(o.s, p).w > 4.5 && (T.stops.get(o.S)?.length ?? 0) > 1); const o = l[rnd() * l.length | 0]; if (o) { R.S = o.S; R.d = o.d; R.s = o.s + o.d * (T.rings.has(o.S) ? .1 : 2); } else if (!R.S.oneway) { R.d = -R.d; } else { R.s = 4; T.fresh = true; } }
  } else if (n % 1600 === 1599 && !arg.hold) { nextStand(); }
  const x = LINE ? R.ox ?? R.x : oldX, z = LINE ? R.oz ?? R.z : oldZ; if (!LINE && !R.at) place(); R.ox = R.x; R.oz = R.z; const hop = how === 'beside' ? 0 : Math.hypot(R.x - x, R.z - z), jump = hop > 6 || !n; if (jump) leapt = n; if (how === 'beside' && n && Math.hypot(R.x - x, R.z - z) > 6) again = n; /* the test puts him beside the next vehicle: whoever came a moment ago behind the houses may now be in sight */ if (hop > .5) for (const c of T.cars.slice()) if (Math.hypot(c.x - R.x, c.z - R.z) < c.hl + 5) T.remove(c); /* at a crossing he is put into his new lane */ if (jump) D.locate(R.x, R.z, R.v, R.h, true, null); D.locate(R.x, R.z, R.v, R.h, false, null); if (jump && n) for (const c of T.cars.slice()) if (Math.hypot(c.x - R.x, c.z - R.z) < c.hl + 14) T.remove(c);
  if (town.layered) D.rider.y = R.y; const a = performance.now(); D.step(H); for (const c of D.cars) { const q = D.roads[c.road].at(c.s, p); c.x = q.x + q.rx * c.lat; c.z = q.z + q.rz * c.lat; c.h = q.a + c.yaw; c.ch = Math.cos(c.h); c.sh = Math.sin(c.h); } const b = performance.now(); draw(n * .37 % 1), T.step(H, { heading: R.h }), T.cars.forEach(c => T.set(c, c.u, c.side)); const e = performance.now() - b; cost += e; if (n > 200) worst = Math.max(worst, e); if (n % 40 === 0) for (const N of town.joins) if (Math.hypot(N.x - R.x, N.z - R.z) < 240) { const i = D.roads.findIndex((r, i) => (r.way?.id ?? (i ? 'south' : 'north')) === N.join.road); passing.set(N.join.road, (passing.get(N.join.road) ?? 0) + D.lists[i].filter(c => Math.abs(c.s - N.join.s) < 60).length); } void a; n++; sum += T.cars.length; most = Math.max(most, T.cars.length);
  if (n % 10 === 0) { if (T.claims.length) watchRings(t); checkWaits(t); }
  else if (!T.claims.length) cycles.clear();
  if (arg.why && n % 16 === 0) for (const c of T.cars) { const l = (state.trail ??= new Map()).get(c.id) ?? []; l.push(t.toFixed(1) + ' ' + T.tell(c.x, c.z, .01)[0]); if (l.length > 12) l.shift(); state.trail.set(c.id, l); }
  if (arg.why) for (const c of T.cars) if (c.zones.some(o => o.held && o.road >= 0)) for (const q of D.cars) if (Math.abs(q.x - c.x) < 12 && Math.abs(q.z - c.z) < 12) { const k = c.id + ' ' + q.id, w = (state.near2 ??= {})[k] ??= []; if (w.done) continue; w.push(`${t.toFixed(1)}: ${c.kind.id} ${c.x.toFixed(1)}, ${c.z.toFixed(1)} to ${(c.h * 57.3).toFixed(0)} v ${c.v.toFixed(1)} side ${c.side.toFixed(1)} by ${c.by} lets ${c.lets.toFixed(1)} | ${q.kind.id} ${q.x.toFixed(1)}, ${q.z.toFixed(1)} v ${q.v.toFixed(1)} lat ${q.lat.toFixed(1)} yaw ${q.yaw.toFixed(2)} by ${q.why ?? ''}`); if (hits(box(c), box(q))) { w.done = true; console.log('touch on the big road\n' + w.filter((x, i) => (w.length - 1 - i) % 16 === 0).slice(-9).join('\n')); } }
  if (arg.why && R.still > 30 && R.still - H <= 30 || arg.why && T.cars.some(c => c.still > 38 && c.still - H <= 38) && (state.dumps = (state.dumps ?? 0) + 1) < 2) { console.log(`--- at ${t.toFixed(0)} s the rider stands ${R.still.toFixed(0)} s at ${R.x.toFixed(1)}, ${R.z.toFixed(1)} to ${(R.h * 57.3).toFixed(0)}`); const at = T.cars.reduce((a, b) => b.still > a.still ? b : a); console.log(T.tell(at.x, at.z).join('\n')); } // --why: who waits for whom
  if (n % 10 === 0) { /* two that stand nose to nose: one of them must give way soon */ const P = state.pairs ??= new Map(); for (const c of T.cars) for (const q of T.cars) if (q.id > c.id && c.v < .5 && q.v < .5 && c.ch * q.ch + c.sh * q.sh < -.6 && !(Math.abs(q.y - c.y) > 3)) { const dx = q.x - c.x, dz = q.z - c.z, a = dx * c.ch + dz * c.sh, b = Math.abs(dz * c.ch - dx * c.sh); if (a < 0 || a - c.hl - q.hl > 4 || b > c.hw + q.hw + .25 || Math.hypot(R.x - c.x, R.z - c.z) > 120) continue; const k = c.id + ' ' + q.id, e = P.get(k) ?? { t: 0 }; e.t += H * 10; e.n = n; P.set(k, e); if (e.t > 12 && !e.told) { e.told = true; fault('nose to nose', `${c.kind.id} ${c.id} and ${q.kind.id} ${q.id} at ${c.x.toFixed(0)}, ${c.z.toFixed(0)} from second ${(t - e.t).toFixed(0)}`); if (arg.nose) console.log(`--- nose to nose at ${t.toFixed(0)} s\n` + T.tell(c.x, c.z, 25).join('\n')); } if (e.t > (state.nose ?? 0)) state.nose = e.t; } for (const [k, e] of P) if (n - e.n > 80) P.delete(k); }
  if (arg.flow && n % 10 === 0) for (const c of T.cars) { /* --flow: how fast the street flows, and who holds the slow rows: the first one of each row tells */
    const F = state.flow ??= { bins: new Map(), roots: new Map(), v: 0, n: 0 }; if (Math.hypot(c.x - R.x, c.z - R.z) > 90) continue; const q = T.here(c); if (!q) continue; const key = `${q.S.id}:${String(Math.floor(q.s / 50) * 50).padStart(3)}`, b = F.bins.get(key) ?? [0, 0]; b[0] += c.v; b[1]++; F.bins.set(key, b); F.v += c.v; F.n++;
    if (c.v < 1.5) { let h = c, k = 0; while (h.front?.zones && h.front !== c && k++ < 20) h = h.front; const what = h.ask ? `crossing ${h.ask.N.id}: ${(h.why ?? '').replace(/[0-9]+/g, '').trim()}` : h.front && !h.front.zones ? 'a vehicle of Murree Road' : h.zones.some(o => o.held && o.b > h.u - h.hl) && h.v > .5 ? `drives through crossing ${h.zones.find(o => o.held && o.b > h.u - h.hl).N.id}, by ${String(h.by || 'nothing').replace(/^[0-9]+/, 'vehicle')}, bend ${Math.abs(h.zones.find(o => o.held && o.b > h.u - h.hl).bend) > .5 ? 'yes' : 'no'}, line ${Math.min(9, h.line.v?.[Math.round(h.u)] ?? 9).toFixed(0)} m/s` : `${h.v > 1.5 ? 'its row starts' : String(h.by || 'nothing').replace(/^[0-9]+/, 'vehicle')}${h.rest ? ', stops at the kerb' : ''}${h.pass ? ', is passing' : ''} (${h.kind.id})`; F.roots.set(what, (F.roots.get(what) ?? 0) + 1); } }
  if (passes || LINE) { pass.t += H; if (R.v < .4) pass.all += H; if (R.still > pass.most) { pass.most = R.still; pass.at = `${R.S.name || 'the roundabout'} ${R.s.toFixed(0)} (${R.by ?? ''}): ${T.cars.filter(c => Math.hypot(c.x - R.x, c.z - R.z) < 45 && (c.x - R.x) * Math.cos(R.h) + (c.z - R.z) * Math.sin(R.h) > 0 && Math.cos(c.h - R.h) > .3 && c.v < .4).sort((a, b) => Math.hypot(b.x - R.x, b.z - R.z) - Math.hypot(a.x - R.x, a.z - R.z)).slice(0, 6).map(c => `${c.kind.id} ${c.still.toFixed(0)} s by ${c.by}`).join(', ')}`; }
    if (process.env.SHOW && R.S !== pass.S) { pass.S = R.S; console.log(`   ${pass.t.toFixed(0)} s: ${R.S.name || 'lane'} ${R.S.id} at ${R.s.toFixed(0)} way ${R.d}, ring ${T.rings.has(R.S)}`); } if (!LINE && R.S !== S0 && !T.rings.has(R.S) && Math.abs(R.s - (R.d > 0 ? 0 : R.S.path.length)) > 45 || !LINE && pass.t > 200) { stands.push(pass); pass = { t: 0, most: 0, all: 0, at: '' }; R.S = S0; R.s = s0; R.d = 1; R.v = 9; R.go = null; R.still = R.off = R.out = 0; again = n; T.reset(); place(); D.locate(R.x, R.z, R.v, R.h, true, null); old.clear(); continue; } }
  if (n % 2 === 0) for (const w of T.walkers.list) { const W = { x: w.x, z: w.z, c: Math.cos(w.h), s: Math.sin(w.h), l: .14, w: .2 }, d = Math.hypot(w.x - R.x, w.z - R.z); folk++; if (w.mode === 'cross') crossing++; if (w.mode === 'shop') shops++; if (d < 25) by++; if (!(w.x + w.y + w.z + w.h + w.lat < 1e9)) fault('a walker is not a number', w.mode); if (!seen.has(w.id)) { seen.add(w.id); if (n > 5 && n - again > 5 && n - leapt > 2 && d < 100 && !T.hidden(w.x, w.z)) fault('a walker appears in sight', `${d.toFixed(0)} m`); }
    for (const c of T.cars) if (Math.abs(c.x - w.x) < 7 && Math.abs(c.z - w.z) < 7 && hits(box(c), W)) fault('a vehicle touches a walker', `${c.kind.id} v ${c.v.toFixed(1)}${c.pass ? ' pass' : ''}${c.rest ? ' rest' : ''}, ${w.mode} lat ${w.lat.toFixed(2)} at ${w.x.toFixed(0)}, ${w.z.toFixed(0)} on ${w.S.name} ${w.S.path.at(w.s, p).w.toFixed(1)}`);
    if (how !== 'beside' && !jump && t > 2 && !(R.lap > 0) /* he starts at full speed, wherever somebody stands */ && hits({ x: R.x, z: R.z, c: Math.cos(R.h), s: Math.sin(R.h), l: 1, w: .35 }, W)) fault('the rider touches a walker', `${w.mode} lat ${w.lat.toFixed(2)}, rider v ${R.v.toFixed(1)} at ${R.x.toFixed(0)}, ${R.z.toFixed(0)}, he comes ${(((R.x - w.x) * Math.cos(w.S.path.at(w.s, p).a) + (R.z - w.z) * Math.sin(w.S.path.at(w.s, p).a))).toFixed(1)} along and turned ${(R.h - w.S.path.at(w.s, p).a).toFixed(2)}, wait ${w.wait.toFixed(1)} pin ${w.pin ?? 0} on ${w.S.name} ${w.s.toFixed(0)}`); { w.inside = T.walkers.wayOut(w) && Math.abs(w.lat) < w.S.path.at(w.s, p).w / 2 ? (w.inside ?? 0) + H * 2 : 0; if (w.inside > 30 && w.inside - H * 2 <= 30) fault('stands in a crossing', `${w.mode} at ${w.x.toFixed(0)}, ${w.z.toFixed(0)} on ${w.S.name}`); } if (w.mode !== 'walk' && w.mode !== 'turn' && w.mode !== 'shop' && w.wait > 40) fault('a walker waits too long', w.mode); for (const o of T.walkers.list) if (o.id > w.id && (o.x - w.x) ** 2 + (o.z - w.z) ** 2 < .22 ** 2 /* closer is no longer shoulder to shoulder */) {
      if (arg.why && !state.walkPair) {
        state.walkPair = true;
        for (const a of [w,o]) console.log('walk pair', t.toFixed(2), a.id, a.S.name, a.S.id, a.mode, a.d, a.s, a.lat, a.v, a.px, a.pz, a.x, a.z, a.dodge, a.over);
      }
      fault('two walkers in one place', `${w.mode} ${o.mode} lat ${w.lat.toFixed(2)} ${o.lat.toFixed(2)}`);
    } }
  const me = { x: R.x, z: R.z, c: Math.cos(R.h), s: Math.sin(R.h), l: 1, w: .4 }; for (const c of T.cars) {
    if (town.layered && n % 4 === 0 && c.leg?.S.pack) { const h = town.near(c.x, c.z).filter(q => q.e < .5).reduce((m, q) => Math.min(m, Math.abs(q.y - c.y)), 99), far = Math.abs(c.y - (c.py0?.[1] ?? c.y)); if (h > .8) fault('off its level', `${c.kind.id} at ${c.x.toFixed(0)}, ${c.z.toFixed(0)} y ${c.y.toFixed(1)}, ${h.toFixed(1)} m`); if (c.py0 && far > .12 * Math.hypot(c.x - c.py0[0], c.z - c.py0[2]) + .1) fault('a step in the height', `${c.kind.id} ${far.toFixed(2)} m at ${c.x.toFixed(0)}, ${c.z.toFixed(0)} y ${c.y.toFixed(1)}`); c.py0 = [c.x, c.y, c.z]; }
    if (c.leg && bare(c.leg.S) && c.road < 0) fault('drives on a bare street', `${c.kind.id} on ${c.leg.S.id} ${c.leg.S.name}`); odd(c, 'after a step'); const o = old.get(c.id), d = Math.hypot(c.x - R.x, c.z - R.z); if (d < 40) near++; if (!o) { born++; if (n > 5 && n - again > 5 && !jump && !c.from && d < 74 && c.home == null && !T.hidden(c.x, c.z)) fault('appears in sight', `${c.kind.id} ${d.toFixed(0)} m`); } else { const m = Math.hypot(c.x - o.x, c.z - o.z); moved += m; if (m > (c.vs ?? c.v) * H * (c.half ? 2 : 1) + (c.half ? .2 : .12)) /* half: far away they step 20 times a second */ fault('jumps', `${c.kind.id} ${m.toFixed(2)} m at ${c.x.toFixed(0)}, ${c.z.toFixed(0)}`); if (Math.abs(wrap(c.h - o.h)) > (c.bike ? .2 : .09) * (c.half ? 1.6 : 1) && c.v < 14) fault('turns in a jerk', `${c.kind.id} ${(wrap(c.h - o.h) * 57.3).toFixed(0)} deg at ${c.x.toFixed(0)}, ${c.z.toFixed(0)} v ${c.v.toFixed(1)} side ${c.side.toFixed(2)} latV ${(c.latV ?? 0).toFixed(2)} before v ${o.v.toFixed(1)} side ${o.s.toFixed(2)} latV ${(o.l ?? 0).toFixed(2)} u ${o.u.toFixed(1)}, u ${c.u.toFixed(1)}${c.pass ? ' pass' : ''}${c.rest ? ' rest' : ''}`); }
    old.set(c.id, { x: c.x, z: c.z, h: c.h, l: c.latV, v: c.v, s: c.side, u: c.u }); longest = Math.max(longest, c.still); if (c.still > (how === 'wrong' || level === 'rush' ? (LINE ? 80 /* a bazaar in rush: one row through many short pieces */ : 60) /* in rush a row waits long for a gap on the big road */ : LINE || how === 'stand' /* the rider stands in the way */ ? 50 : 40) /* a rider on the wrong side drives them back before him */ && Math.abs(c.still % 10) < H) { slow++; fault('stands too long', `${c.kind.id} at ${c.x.toFixed(0)}, ${c.z.toFixed(0)} ${c.still.toFixed(0)} s, ask ${c.ask?.N.id ?? '-'}, in the way ${c.by} ${T.cars.find(q => q.id === c.by) ? (q => `${q.kind.id} v ${q.v.toFixed(1)} by ${q.by} still ${q.still.toFixed(0)} at ${q.x.toFixed(0)}, ${q.z.toFixed(0)} ask ${q.ask?.N.id ?? '-'} held ${q.zones.filter(o => o.held).map(o => o.N.id)}`)(T.cars.find(q => q.id === c.by)) : (q => q ? `BIG ${q.kind.id} v ${q.v.toFixed(1)} lat ${q.lat.toFixed(1)} s ${q.s.toFixed(0)} stopAt ${q.stopAt} dwell ${q.dwell} still ${q.still.toFixed(0)}` : '')(D.cars.find(q => q.id === c.by))} held ${c.zones.filter(o => o.held).map(o => o.N.id)}`); }
    if (n % 4 === 0 && BEDS && Math.hypot(c.x - BEDP.x, c.z - BEDP.z) < 25) for (let i = 0; i < 9; i++) { // a wheel or a side over the planted kerb in the middle of the road
      const l = (i % 3 - 1) * c.hl, w = (Math.floor(i / 3) - 1) * c.hw, q = BEDS.path.nearest(c.x + c.ch * l - c.sh * w, c.z + c.sh * l + c.ch * w);
      if (q.s > BED.start && q.s < BED.end && q.d < BED.half) { fault('drives on the planted kerb', `${c.kind.id} at ${q.s.toFixed(0)}`); break; }
    }
    if (n % 4 === 0 && !c.zones.some(o => o.road >= 0 || c.home >= 0)) { let e = town.outside(c.x, c.z); const O = town.island(c.x, c.z, 12); if (O) { const dx = O.x - c.x, dz = O.z - c.z; e = Math.min(e, Math.hypot(dx, dz) - O.rim); if (Math.hypot(Math.max(0, Math.abs(dx * c.ch + dz * c.sh) - c.hl), Math.max(0, Math.abs(dz * c.ch - dx * c.sh) - c.hw)) < O.r + .1) fault('touches the island', `${c.kind.id} at ${c.x.toFixed(1)}, ${c.z.toFixed(1)} side ${c.side.toFixed(2)} most ${c.most?.toFixed(2)} v ${c.v.toFixed(1)}${c.pass ? ' pass ' + c.pass.side.toFixed(2) : ''} zones ${c.zones.map(o => `${(o.a - c.u).toFixed(0)}..${(o.b - c.u).toFixed(0)}${o.held ? 'h' : ''}`)}`); if (Math.hypot(dx, dz) < 7) island.set(c.id, [...(island.get(c.id) ?? []), [c.x - O.x, c.z - O.z]]); } if (e > (c.bike ? town.lane(c.x, c.z) < 2 ? .35 : .2 /* beside a lane the paving is flat */ : -c.hw + .45)) fault('off the asphalt', `${c.kind.id} ${(e + c.hw).toFixed(2)} m at ${c.x.toFixed(0)}, ${c.z.toFixed(0)} v ${c.v.toFixed(1)} side ${c.side.toFixed(2)} like ${c.like.toFixed(2)}${c.pass ? ' pass ' + c.pass.side.toFixed(2) : ''}${c.zones.some(o => o.held) ? ' crossing' : ''}`); }
    if (how !== 'beside' && !jump && (!LINE || c.v > .3 && (R.x - c.x) * c.ch + (R.z - c.z) * c.sh > 0) && !(Math.abs(c.y - R.y) > 3) && hits(box(c), me) && (how !== 'wrong' || c.v > 1) && !((R.x - c.x) * c.ch + (R.z - c.z) * c.sh < -c.hl * .8 && R.still > 0) /* he came up behind it himself */ && !(R.v > c.v + 1 && Math.cos(R.h - c.h) > .9 && (c.x - R.x) * Math.cos(R.h) + (c.z - R.z) * Math.sin(R.h) > .3) /* the test rider runs into the back of a slower one */) { if (c.v <= .3) R.hit = (R.hit ?? 0) + H; if (c.v > .3 || R.hit > 4) fault(c.v > .3 ? 'drives into the rider' : 'the rider touches it', `${c.kind.id} v ${c.v.toFixed(1)}, rider ${R.v.toFixed(1)} at ${c.x.toFixed(0)}, ${c.z.toFixed(0)} on ${R.S.name} ${R.s.toFixed(0)}`); }
    for (const q of T.cars) if (q.id > c.id && !(Math.abs(q.y - c.y) > 3) && Math.abs(q.x - c.x) < 9 && Math.abs(q.z - c.z) < 9 && hits(box(c), box(q)) && (arg.why && !state.told2 ? (state.told2 = true, console.log(['two touch', ...state.trail?.get(c.id) ?? [], '', ...state.trail?.get(q.id) ?? []].join('\n')), true) : true)) fault('two touch', `${c.kind.id} ${q.kind.id} at ${c.x.toFixed(0)}, ${c.z.toFixed(0)}, v ${c.v.toFixed(1)} ${q.v.toFixed(1)}`);
    if (c.zones.some(o => o.held && (o.road >= 0 || o.from != null))) for (const q of D.cars) if (Math.abs(q.x - c.x) < 9 && Math.abs(q.z - c.z) < 9 && hits(box(c), box(q))) fault('touches a vehicle of the big road', `${[.05, .1, .2, .4].filter(m => hits(box(c), box(q), -m)).at(-1) ?? 0} m deep, sees ${c.by}, zones ${c.zones.map(o => `${(o.a - c.u).toFixed(0)}..${(o.b - c.u).toFixed(0)}${o.held ? 'held' : ''} road ${o.road}`)} other lat ${q.lat.toFixed(1)} yaw ${q.yaw.toFixed(2)} ${c.kind.id} ${q.kind.id} at ${c.x.toFixed(0)}, ${c.z.toFixed(0)}, v ${c.v.toFixed(1)} ${q.v.toFixed(1)}`);
  }
}
{ let left = 0, wrong = 0; for (const l of island.values()) { let t = 0; for (let i = 1; i < l.length; i++) t += wrap(Math.atan2(l[i][1], l[i][0]) - Math.atan2(l[i - 1][1], l[i - 1][0])); if (l.length > 3) t > -.2 ? left++ : wrong++; } if (left + wrong) { console.log(`${left} vehicles kept left round the island, ${wrong} went the wrong way round`); if (wrong) fault('wrong way round the island', wrong); } }
if (arg.flow) { const F = state.flow, all = [...F.roots.values()].reduce((a, b) => a + b, 0); console.log(`flow within 90 m: ${(F.v / F.n * 3.6).toFixed(1)} km/h, slow ${(all / F.n * 100).toFixed(0)} percent of the time`); console.log('km/h on each 50 m: ' + [...F.bins].filter(([, b]) => b[1] > 60).sort().map(([k, b]) => `${k} ${(b[0] / b[1] * 3.6).toFixed(0)}`).join(' | ')); for (const [k, v] of [...F.roots].sort((a, b) => b[1] - a[1]).slice(0, 16)) console.log(`  ${(v / all * 100).toFixed(0).padStart(3)} %  ${k}`); }
if (how === 'beside') { console.log(`${SIDE.left} of ${SIDE.n} vehicles drove on past the rider beside them, the slowest after ${SIDE.most.toFixed(1)} s`); if (SIDE.late.length) fault('waits for the rider beside it', SIDE.late.join('; ')); if (SIDE.n < 4) fault('too few vehicles', SIDE.n); }
if (passes || LINE) { if (LINE) stands.push(pass); const l = stands.map(p => p.most).sort((a, b) => a - b); console.log(`the rider's longest stand on each way: ${stands.map(p => p.most.toFixed(0)).join(' ')} s, whole way ${stands.map(p => p.t.toFixed(0)).join(' ')} s`); for (const p of stands.filter(p => p.most > (LINE ? level === 'rush' ? 30 : 20 /* a polite rider waits a while for a gap in the stream; the real rider just goes. tools/tour.mjs checks him, with 10 s */ : 10)).slice(0, 5)) fault('the rider stands for more than 10 s', `${p.most.toFixed(0)} s at ${p.at}`); void l; }
if (ring) {
  if (!passed.size) fault('no vehicle through', ring.id);
  console.log(ring.id, 'seed', arg.seed, 'through', passed.size, 'longest cycle', longestCycle.toFixed(2), 's');
}
for (const [k, [m, l]] of bad) console.log(`FAULT ${k}: ${m} times: ${l.join(' | ')}`); console.log(`${bad.size ? 'FAULTS' : 'ok'} ${name} ${how} ${level}: ${minutes} min, ${(sum / n).toFixed(1)} vehicles (most ${most}, wanted ${T.want}), ${(near / n).toFixed(1)} within 40 m, ${(folk / n * 2).toFixed(0)} walkers (${(by / n * 2).toFixed(1)} within 25 m, ${(crossing / n * 2).toFixed(1)} cross, ${(shops / n * 2).toFixed(1)} at shops, wanted ${T.walkers.want}), mean speed ${(moved / (sum * H) * 3.6).toFixed(0)} km/h, longest wait ${longest.toFixed(0)} s, nose to nose at most ${(state.nose ?? 0).toFixed(0)} s, turned in from the big road ${into}, went out ${out}, at the mouths ${[...passing].map(e => e.join(' ')).join(', ')}, a step ${(cost / n).toFixed(3)} ms, worst ${worst.toFixed(1)} [${Object.entries(top).map(e => e[0] + ' ' + e[1].toFixed(1)).join(', ')}] (${((performance.now() - t0) / 1000).toFixed(0)} s)`);
finish(!bad.size, true);
return !!bad.size;
}
