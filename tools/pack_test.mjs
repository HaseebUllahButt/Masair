// The Islamabad map beside the town, without a browser (docs/ISB.md, src/town/packs.js).
//   node tools/pack_test.mjs
// 1 same: Pindi's streets, heights and cells are number for number the same with and without the pack.
// 2 net: every street of the pack gets its path, its cells and its level; no number of Pindi changes; loading by cell gives the same network.
// 3 joins: at Faizabad the streets meet Murree Road.
// 4 rider: put on every street and every bridge and underpass, the bike stands on the height of that level.
// 5 land: the ground lies below the asphalt of the lowest street, and close to it.
import { readFileSync } from 'node:fs';
import { buildRoute } from '../src/core/route.js';
import { Town } from '../src/town/net.js';
import { Streets } from '../src/ride/streets.js';
import { Ride } from '../src/ride/ride.js';
import { openPack } from '../src/town/packs.js';
import { readTerrain } from './terrain.mjs';
const R = new URL('..', import.meta.url).pathname, J = f => JSON.parse(readFileSync(`${R}public/map/${f}.json`)), load = async n => J(n), bytes = async f => { const b = readFileSync(`${R}public/map/${f}`); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length); };
const route = buildRoute(J('route')), land = readTerrain(R + ''), bad = [], say = (ok, t) => { console.log(ok ? '  ok ' : 'FAULT', t); if (!ok) bad.push(t); };
const make = () => new Town(J('town/index'), route, async n => J('town/' + n)); let seed = 5; const rnd = () => (seed = Math.imul(seed, 1664525) + 1013904223 >>> 0) / 2 ** 32, p = {}, q = {};
const a = make(), b = make(), count = [a.nodes.length, a.edges.length, a.streets.length, a.names.size];
await openPack('isb!' /* the whole map, also what is still closed */, { town: b, land, load, bytes }); await a.need(a.index.cells); await b.need([...b.names]);
{ let n = 0, off = 0; for (let i = 0; i < 60000; i++) { const S = a.streets[rnd() * a.streets.length | 0]; S.path.at(rnd() * S.path.length, p); const x = p.x + (rnd() - .5) * 70, z = p.z + (rnd() - .5) * 70, y = p.y + (rnd() - .5) * 8; n++; if (![[a.height(x, z), b.height(x, z)], [a.land(x, z, y), b.land(x, z, y)], [a.outside(x, z), b.outside(x, z)]].every(([u, v]) => Object.is(u, v))) off++; }
  say(!off && a.streets.every((S, i) => b.streets[i].name === S.name && b.streets[i].path.length === S.path.length), `same: ${n} points round Pindi's streets, ${off} differ`); }
{ const index = J('isb/index'), own = b.streets.slice(count[2]), lv = new Map(index.structures.map(([i, l]) => [i, l])); let wrong = 0; index.edges.forEach((e, i) => { const S = b.by[count[1] + i], o = S?.edges.find(o => o[0] === count[1] + i); if (!S || S.pack !== 'isb' || !o || o[15] !== e[15] || S.level !== (lv.get(i) ?? 0) || b.nodes[o[1]].x !== index.nodes[e[1]][1] * .01 || b.streetOf({ pack: 'isb' }, i) !== S) wrong++; });
  say(!wrong && own.every(S => S.path) && b.names.size === count[3] + index.cells.length, `net: ${index.edges.length} pieces in ${own.length} streets, ${wrong} wrong, ${own.filter(S => !S.path).length} without a path`);
  const c = make(); await openPack('isb!' /* the whole map, also what is still closed */, { town: c, load, bytes }); const some = c.within(300, -8800, 1300, -7600).filter(n => n.startsWith('isb:')); await c.need(some); let off = 0, n = 0; for (const S of c.streets) if (S.path) { n++; if (S.path.length !== b.streets[S.id].path.length) off++; } say(n > 5 && !off, `net: ${some.length} cells round I-8 alone give ${n} streets, ${off} differ`);
  const ends = b.nodes.slice(count[0]).filter(n => !n.ends.length).length; say(!ends, `net: ${ends} crossings without a street`); }
for (const N of b.joins.filter(n => n.id >= count[0])) { const m = b.main(N, N.x, N.z); let worst = 0; for (const { S, s } of N.ends) for (let d = 0; d < 12; d += .5) { S.path.at(s > 5 ? s - d : s + d, p); const h = b.height(p.x, p.z, S.level), g = b.main(N, p.x, p.z); if (g.e <= 0) worst = Math.max(worst, Math.abs(h - g.y)); } say(m.e < .6 && Math.abs(m.y - N.y) < .1 && worst < .001, `join: node ${N.id} on ${N.join.road} ${N.join.s.toFixed(0)}: ${m.e.toFixed(2)} m from the kerb line, ${((N.y - m.y) * 100).toFixed(1)} cm, on Murree Road ${(worst * 100).toFixed(1)} cm off its surface`); }
{ const r = new Ride(route, 200); new Streets(r, b); let n = 0, worst = 0, where = '', line = 0, at = ''; for (const S of b.streets.slice(count[2])) for (let s = 1; s < S.path.length - 2; s += 7) { r.streets.put(S, s); const h = b.height(r.pos.x, r.pos.z, S.level); n++; const d = Math.abs(r.pos.y - h); if (d > worst) { worst = d; where = `${S.name} ${s}`; }
    if (S.a.join || S.b.join) continue; S.path.at(s, p); const e = Math.abs(r.pos.y - p.y); if (e > line) { line = e; at = `street ${S.id} ${S.name} level ${S.level} at ${s} of ${S.path.length.toFixed(0)}`; } }
  say(worst < .05, `rider: ${n} places, at most ${(worst * 100).toFixed(1)} cm from the drawn surface ${where}`); say(line < 1, `rider: at most ${line.toFixed(2)} m from the middle line of the street (${at})`); }
{ let n = 0, above = 0, w = 0, wl = '', deep = 0, dl = ''; for (const S of b.streets.slice(count[2])) { if (S.a.join || S.b.join) continue; for (let s = 2; s < S.path.length - 2; s += 5) { S.path.at(s, p); for (const l of [-.45, 0, .45]) { const x = p.x + p.rx * p.w * l, z = p.z + p.rz * p.w * l, g = b.land(x, z, land.height(x, z)), low = Math.min(...b.near(x, z).filter(o => o.e < 0).map(o => o.y)); n++; if (g > low + .3) { above++; if (g - low > w) { w = g - low; wl = `${S.name} ${S.id}:${s}`; } } if ((S.level ?? 0) === 0 && low - g > deep) { deep = low - g; dl = `${S.name} ${S.id}:${s}`; } } } }
  say(above < n * .002, `land: ${n} places on the asphalt, ${above} with land more than 30 cm above the lowest street (${w.toFixed(1)} m, ${wl})`); say(deep < 4, `land: at most ${deep.toFixed(1)} m below a street on the ground (${dl})`); }
console.log(bad.length ? `FAULTS ${bad.length}` : 'no faults'); process.exitCode = bad.length ? 1 : 0;
