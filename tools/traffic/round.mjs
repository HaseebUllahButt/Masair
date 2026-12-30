// Masair. Does the large roundabout of Faisal and Jinnah Avenue keep moving? Somebody stands beside it, and this counts who drives round and who stands.
// node tools/traffic/round.mjs --isb [--street=501] [--level=normal] [--seed=1] [--seconds=300]
import { readFileSync } from 'node:fs';
import { route, town } from '../drawn.mjs';
import { Drivers, KINDS, lanesOf } from '../../src/ride/drivers.js';
import { Locals } from '../../src/town/traffic.js';

const arg = Object.fromEntries(process.argv.slice(2).map(a => { const [k, v] = a.replace(/^--/, '').split('='); return [k, v ?? true]; }));
/** how deep two vehicles stand in each other, in metres; below 0: free */
const deep = (a, b) => { let d = 9; for (const [c, s] of [[a.ch, a.sh], [-a.sh, a.ch], [b.ch, b.sh], [-b.sh, b.ch]]) { const r = q => q.hl * Math.abs(q.ch * c + q.sh * s) + q.hw * Math.abs(q.ch * s - q.sh * c); d = Math.min(d, r(a) + r(b) - Math.abs((b.x - a.x) * c + (b.z - a.z) * s)); } return d; };
const S = town.streets.find(o => o.id === +(arg.street ?? 501)), seed = +(arg.seed ?? 1), level = arg.level ?? 'normal', seconds = +(arg.seconds ?? 300), hz = 40;
const sizes = Object.fromEntries(Object.entries(KINDS).map(([id, k]) => [id, k.size]));
const D = new Drivers(lanesOf(route), { sizes, seed }), T = D.locals = new Locals(D, town, sizes, seed); T.read(); D.use(Object.keys(KINDS), level === 'night'); D.level = level === 'night' ? 'normal' : level;
let cx = 0, cz = 0; for (let i = 0; i < 40; i++) { const p = S.path.at(S.path.length * i / 40, {}); cx += p.x / 40; cz += p.z / 40; }
let most = 0, sum = 0, n = 0, still = 0, long = 0, left = 0, stuck = 0; const pairs = new Set(); let hits = 0, worst = 0;
const rows = {}, on = new Set(), why = {}, laps = {}; let slow = 0, speed = 0;
for (let t = -15 * hz; t < seconds * hz; t++) { // the first 15 s let the traffic settle
  D.locate(cx, cz, 0, 0, t === -15 * hz, S.path.at(0, {}).y); D.step(1 / hz); T.step(1 / hz, { heading: 0 }); if (t < 0 || t % 20) continue;
  let k = 0; for (const c of T.cars) { const q = S.path.nearest(c.x, c.z), here = q.d < 5.2; if (here) { on.add(c); k++; speed += c.v; { let b = c, m = 0; const ids = new Map(T.cars.map(q => [q.id, q])); while (ids.has(b.by) && b.by !== c.id && m++ < 30 && b.v < 5 && !(b.ask && !b.ask.held && !/^row/.test(b.why ?? ''))) b = ids.get(b.by); if (c.v < 4) { const z = b.zones.find(o => o.b > b.u), g = (m ? 'behind ' : '') + (b.v >= 5 ? 'one who drives' : b.ask && !b.ask.held ? (b.ask.way >> 1 === S.id ? 'on it: ' : 'outside: ') + String(b.why).replace(/[0-9]+/g, '') + ' at ' + b.ask.N.id : `by ${typeof b.by === 'number' ? 'a car' : b.by} ${z ? (z.held ? 'in ' : 'before ') + z.N.id : ''} street ${T.here(b)?.S.id}`), w = laps[g] ??= [0, 0]; w[0]++; w[1] += b.v; } const g = c.ask ? (c.ask.way >> 1 === S.id ? 'on it, ' : 'coming in, ') + (c.ask.held ? 'drives' : String(c.why).replace(/[0-9]+/g, '') + ' at ' + c.ask.N.id) : 'follows'; const w = why[g] ??= [0, 0]; w[0]++; w[1] += c.v; } still = Math.max(still, c.still); if (c.still > 20) stuck++; } else if (on.delete(c)) left++; if (Math.hypot(c.x - cx, c.z - cz) < 110 && c.still > long) long = c.still; const H = !here && Math.hypot(c.x - cx, c.z - cz) < 110 && T.here(c); if (H) { const w = rows[H.S.id] ??= { name: H.S.name, n: 0, still: 0, long: 0, why: {}, id: new Set() }; w.n++; w.id.add(c.id); if (c.v < .3) w.still++; w.long = Math.max(w.long, c.still); if (c.ask && !c.ask.held && c.v < 1) { const y = String(c.why).replace(/[0-9]+/g, ''); w.why[y] = (w.why[y] ?? 0) + 1; } } }
  for (let i = 0; i < T.cars.length; i++) for (let j = 0; j < i; j++) { const a = T.cars[i], b = T.cars[j]; if (Math.abs(a.x - b.x) + Math.abs(a.z - b.z) < 12 && Math.abs((a.y ?? 0) - (b.y ?? 0)) < 2) { const d = deep(a, b); if (d > .05) { hits++; worst = Math.max(worst, d); pairs.add(`${a.id} ${a.kind.id} and ${b.id} ${b.kind.id} at ${a.x.toFixed(0)}, ${a.z.toFixed(0)}`); } } }
  most = Math.max(most, k); sum += k; n++;
}
console.log(`street ${S.id} ${level} seed ${seed}: ${Math.round(left * 3600 / seconds)} leave it in an hour, ${(sum / n).toFixed(1)} on it, at most ${most}, longest stand on it ${still.toFixed(0)} s, before it ${long.toFixed(0)} s${stuck ? ', STUCK' : ''}${hits ? `, OVERLAP ${hits} times, ${worst.toFixed(2)} m` : ', no overlap'}, ${(speed * 3.6 / sum).toFixed(0)} km/h`);
if (arg.why) for (const [k, w] of Object.entries(rows)) console.log(`  road ${k} ${w.name}: ${(w.n / n).toFixed(0)} there, ${Math.round(w.id.size * 3600 / seconds)} an hour, ${(100 * w.still / w.n).toFixed(0)} % stand, longest ${w.long.toFixed(0)} s, ${Object.entries(w.why).sort((a, b) => b[1] - a[1]).slice(0, 3).map(e => e.join(' ')).join(', ')}`);
if (arg.why) console.log('who drives under 14 km/h, by the first of his row:\n' + Object.entries(laps).sort((a, b) => b[1][0] - a[1][0]).slice(0, 14).map(([k, o]) => `  ${o[0]} ${(o[1] / o[0] * 3.6).toFixed(0)} km/h ${k}`).join('\n'));
if (arg.why) console.log(Object.entries(why).sort((a, b) => b[1][0] - a[1][0]).slice(0, 16).map(([k, o]) => `  ${(100 * o[0] / sum).toFixed(0)} % ${(o[1] / o[0] * 3.6).toFixed(0)} km/h ${k}`).join('\n'));
if (arg.tell) console.log(T.tell(cx, cz, 60).slice(0, 40).join('\n'));
if (hits) console.log([...pairs].slice(0, 8).join('\n'));
if (hits || stuck) process.exitCode = 1;
