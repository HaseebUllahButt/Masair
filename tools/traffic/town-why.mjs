// Masair. Why is a town street slow? The rider stands beside it, as in town-flow.mjs. For each vehicle in the strip this says what keeps it
// below the speed that it wants. A row counts for the first vehicle of the row: its reason is the reason of all behind it.
// node tools/traffic/town-why.mjs --street=2 --at=1050 [--mode=normal] [--seed=1] [--seconds=240] [--half=150]
import { readFileSync } from 'node:fs';
import { route, town } from '../drawn.mjs';
import { Drivers, KINDS, lanesOf } from '../../src/ride/drivers.js';
import { Locals } from '../../src/town/traffic.js';

const arg = Object.fromEntries(process.argv.slice(2).map(a => { const [k, v] = a.replace(/^--/, '').split('='); return [k, v ?? true]; }));
const S = town.streets.find(o => o.id === +arg.street), at = +arg.at, mode = arg.mode ?? 'normal', seed = +(arg.seed ?? 1), seconds = +(arg.seconds ?? 240), half = +(arg.half ?? 150), hz = 40;
const sizes = Object.fromEntries(Object.entries(KINDS).map(([id, k]) => [id, k.size]));
const D = new Drivers(lanesOf(route), { sizes, seed }), T = D.locals = new Locals(D, town, sizes, seed); T.read();
D.use(Object.keys(KINDS), mode === 'night'); D.level = mode === 'night' ? 'normal' : mode;
await T.walkers.read(async n => JSON.parse(readFileSync(new URL('../../public/map/' + n + '.json', import.meta.url))), [...town.cells.keys()]);

const p = S.path.at(at, {}), off = p.w / 2 + 2.5, now = new WeakMap(); let set = '';
// Who lowers the speed limit of this moment? Watch each step of drive() that can do it
for (const name of ['carts', 'goRound', 'passing', 'squeeze', 'against', 'resting', 'keepPassing', 'ownSide', 'pullOut', 'slowFor', 'noseToNose', 'rollBack', 'askAside', 'tailPasses', 'leanOn', 'bendAhead']) {
  const was = T[name]; T[name] = function (c, P, ...rest) { const before = P?.crawl; if (name === 'carts') set = ''; const out = was.call(this, c, P, ...rest); if (P?.crawl < before) set = name; return out; };
}
const advance = T.advance;
T.advance = function (c, P, dt, v0) { now.set(c, { want: c.v0, limit: v0, set, gap: P.gap, lead: P.lead, who: P.fore ?? P.who, zone: P.zone ? P.zone.a - c.u - c.hl : 99, rests: P.rests }); return advance.call(this, c, P, dt, v0); };
const reason = (c, o) => {
  if (!o) return ['?'];
  if (o.rests) return ['stops at the edge for somebody (' + c.kind.id + ')'];
  const wantGap = 1.3 + c.v + Math.max(0, c.v * (c.v - o.lead) / 3.6), near = o.gap < Math.max(6, wantGap * 1.6);
  if (near && o.who?.c && o.who.c !== c) return [null, o.who.c];
  if (near && o.who?.person) { const w = o.who.person; return ['a person: ' + w.mode + ', ' + (Math.abs((w.x - c.x) * -c.sh + (w.z - c.z) * c.ch) < c.hw + .2 ? 'in front of him' : 'beside his way')]; }
  if (near && o.who?.soft === 1) return ['the rider'];
  if (near && o.who) return ['a thing: ' + (o.who.kind ?? o.who.what ?? (o.who.soft ? 'soft ' + o.who.soft : 'solid'))];
  if (near && o.zone < o.gap + 4) return ['the crossing'];
  if (near) return ['the way ahead is short: ' + (c.ask ? 'asks' : 'no body')];
  if (o.limit < o.want - .4) return ['drives slowly: ' + (o.set || 'bend or narrow place')];
  return ['own speed of ' + c.kind.id];
};
const sum = new Map(), kinds = new Map(), bins = new Map(); let samples = 0, speed = 0, want = 0, lost = 0;
for (let tick = -60 * hz; tick < seconds * hz; tick++) {
  D.locate(p.x - p.rx * off, p.z - p.rz * off, 0, p.a, tick === -60 * hz, p.y); D.step(1 / hz); T.step(1 / hz, { heading: p.a });
  if (tick < 0 || tick % 8) continue;
  for (const c of T.cars) {
    const q = S.path.nearest(c.x, c.z); if (Math.abs(q.s - at) > half) continue; const e = S.path.at(q.s, {}); if (q.d > e.w / 2 + .4 || Math.abs(c.ch * Math.cos(e.a) + c.sh * Math.sin(e.a)) < .5) continue;
    samples++; speed += c.v; want += c.v0; const loss = Math.max(0, c.v0 - c.v); lost += loss;
    let b = c, r = reason(c, now.get(c)), n = 0; const seen = new Set([c]); while (r[0] === null) { b = r[1]; if (seen.has(b)) { r = ['two wait for each other']; break; } seen.add(b); n++; r = reason(b, now.get(b)); }
    const key = r[0] + (n && r[0].startsWith('own') ? ' ahead' : ''), o = sum.get(key) ?? { n: 0, lost: 0, v: 0, own: 0 }; sum.set(key, o); o.n++; o.lost += loss; o.v += c.v; if (!n) o.own++;
    const k = kinds.get(c.kind.id) ?? { n: 0, v: 0, want: 0 }; kinds.set(c.kind.id, k); k.n++; k.v += c.v; k.want += c.v0;
    const i = Math.floor((q.s - at) / 25) * 25, g = bins.get(i) ?? { n: 0, v: 0, still: 0 }; bins.set(i, g); g.n++; g.v += c.v; if (c.v < .3) g.still++;
  }
}
console.log(`${S.name}, street ${S.id} at ${at}, ${mode}, seed ${seed}, ${seconds} s: ${(samples / (seconds * 5) / (2 * half) * 1000).toFixed(0)} per km, ${(speed / samples * 3.6).toFixed(1)} km/h, they want ${(want / samples * 3.6).toFixed(1)} km/h`);
console.log('what takes the speed away (share of the loss, share of the vehicles, their km/h, first in the row)');
for (const [k, o] of [...sum].sort((a, b) => b[1].lost - a[1].lost).slice(0, 16)) console.log(`  ${(100 * o.lost / lost).toFixed(0).padStart(3)} %  ${(100 * o.n / samples).toFixed(0).padStart(3)} %  ${(o.v / o.n * 3.6).toFixed(0).padStart(3)}  ${(100 * o.own / o.n).toFixed(0).padStart(3)} %  ${k}`);
console.log('kinds: ' + [...kinds].sort((a, b) => b[1].n - a[1].n).map(([k, o]) => `${k} ${(100 * o.n / samples).toFixed(0)} % ${(o.v / o.n * 3.6).toFixed(0)} of ${(o.want / o.n * 3.6).toFixed(0)}`).join(', '));
console.log('along the street, km/h (still %): ' + [...bins].sort((a, b) => a[0] - b[0]).map(([i, o]) => `${i}: ${(o.v / o.n * 3.6).toFixed(0)} (${(100 * o.still / o.n).toFixed(0)})`).join(', '));
