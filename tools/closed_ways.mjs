// Bare streets (no picture shows them, src/town/proof.js) and closed streets: no driver may start in one or turn into one.
// No driver may come to a place with no way on, and nobody walks where no picture shows people.
// This check needs no time to pass. It follows every way that each kind of vehicle can choose, from every place where it can start.
//   node tools/closed_ways.mjs [--shut=19,20,21]    also closes these streets (to try a plan before it is on the map)
//   node tools/closed_ways.mjs --turns=1            also prints where vehicles turn round
import { town, route } from './drawn.mjs';
import { Drivers, KINDS, lanesOf } from '../src/ride/drivers.js';
import { Locals } from '../src/town/traffic.js';
import { streetList } from '../src/town/traffic-kinds.js';
import { bare, crowds } from '../src/town/busy.js';
import { close } from './closed.mjs';

const arg = Object.fromEntries(process.argv.slice(2).map(a => a.slice(2).split('=')));
if (arg.shut) close(town, arg.shut.split(',').map(Number));
const sizes = Object.fromEntries(Object.entries(KINDS).map(([id, k]) => [id, k.size]));
const D = new Drivers(lanesOf(route), { sizes, seed: 1 }), T = new Locals(D, town, sizes, 1);
D.locals = T; D.use(Object.keys(KINDS), false); T.read();

const name = S => `${S.id} ${S.name || 'lane'}`, faults = new Map();
const fault = (kind, place, k) => { const id = kind + ' | ' + place; (faults.get(id) ?? faults.set(id, new Set()).get(id)).add(k); };

for (const o of T.spots) { if (bare(o.S) && o.cars > 0) fault('a vehicle can start in a bare street', name(o.S), 'all'); if (o.folk > 0 && !crowds(o.S).some(([a, b]) => a <= o.s && o.s <= b)) fault('a walker can start where no picture shows people', name(o.S), 'all'); }
for (const o of T.spots) if (o.S.shut) fault('a vehicle can start in a closed street', name(o.S), 'all');
for (const N of town.nodes) for (const e of N.ends) if (e.S.shut) fault('a crossing leads into a closed street', name(e.S), 'all');

let ways = 0; const used = new Set(); const turns = new Map();
for (const [kind] of streetList(D)) {
  const id = kind.id; if (!sizes[id]) continue;
  const size = sizes[id], c = { kind, bike: !!kind.bike, size, hw: size[0] / 2, hl: size[2] / 2, side: 0, like: .5, zones: [], line: { x: [], z: [] } };
  const seen = new Set(), list = [];
  const go = (S, s, d, from) => { const at = T.next(S, s, d), key = `${S.id} ${d} ${at ? at.s.toFixed(1) : 'end'}`; if (seen.has(key)) return; seen.add(key); list.push({ S, s, d, at, from }); };
  for (const o of T.spots) if (o.cars > 0 && !o.S.pack) for (const d of o.S.oneway ? [1] : [1, -1]) if (T.fits(kind, o.S, o.s) && T.leads(c, o.S, o.s, d)) go(o.S, o.s, d, 'start');
  for (const N of town.joins) for (const a of T.arms(c, N, null, 1)) if (a.S && !a.S.pack) go(a.S, a.s, a.d, 'Murree Road');
  for (let i = 0; i < list.length; i++) {
    const { S, s, d, at, from } = list[i]; ways++;
    used.add(S); if (bare(S)) fault('drives into a bare street', `${name(S)}, from ${from}`, id);
    if (S.shut) fault('drives into a closed street', `${name(S)}, from ${from}`, id);
    const turn = () => {
      const note = () => turns.set(name(S), (turns.get(name(S)) ?? new Set()).add(id)), q = at && T.crossOver(c, S, at.N); if (q) { note(); go(q.S, q.s, 1, name(S) + ' (turned over)'); return true; }
      const o = T.turnAt(c, S, d, at ?? { N: null, s: d > 0 ? S.path.length : 0 }); if (o) { note(); go(S, o.s, -d, name(S) + ' (turned round)'); } return !!o;
    };
    if (!at) { if (!turn()) fault('comes to an end', `${name(S)} ${d > 0 ? 'up' : 'down'}, from ${from}`, id); continue; }
    if (at.N.back) { if (!T.canReturn(c, S, at.N)) fault('cannot turn round', `${name(S)}`, id); continue; }
    let l = T.arms(c, at.N, S, d), forced = false;
    if (!l.length) l = T.arms(c, at.N, S, d, false, 2.9);
    if (!l.length && turn()) continue;
    if (!l.length) { forced = true; l = T.arms(c, at.N, S, d, true, 2.9); }
    if (!l.length) { T.any = true; l = T.arms(c, at.N, S, d, true, 2.9); T.any = false; }
    if (!l.length && !turn()) fault('no way on at a crossing', `${name(S)} ${d > 0 ? 'up' : 'down'} at ${Math.round(at.s)} m, ${Math.round(at.N.x)}, ${Math.round(at.N.z)}, from ${from}`, id);
    for (const a of l) if (a.S && !a.S.pack) go(a.S, a.s, a.d, name(S) + (forced ? ' (no better way)' : ''));
  }
}
const shown = town.streets.filter(S => S.path && !S.pack && !S.shut && !bare(S)), empty = shown.filter(S => !used.has(S) && !T.rings.has(S));
if (empty.length) console.log('note: no vehicle can drive here, the way on is a bare street:', empty.map(name).join(', '));
console.log(`streets with a picture: ${shown.length}, with people: ${shown.filter(S => crowds(S).length).length}`);
for (const [k, v] of faults) console.log('FAULT', k, '|', [...v].join(' '));
if ('turns' in arg) for (const [k, v] of turns) console.log('turns round:', k, '|', [...v].join(' '));
console.log(`${faults.size ? 'FAULTS ' + faults.size : 'ok'}: ${ways} ways, ${town.streets.filter(S => S.shut).length} closed streets, ${T.spots.length} places to start`);
process.exit(faults.size ? 1 : 0);
