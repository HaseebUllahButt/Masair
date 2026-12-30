// Takes away what the saved town plan has on the ground of a real road or a modelled place that comes next (coming.js): node tools/map/town/clear.mjs [--roads | --places] [--write]
// A pictured house (real:) is never taken away here, it is only named. Then run bare.mjs --write: walls, cloth and wires of the houses that went.
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { inside, meet, rect } from '../../../src/city/claims.js';
import { FOOT } from '../../../src/city/sizes.js';
import { unpack } from '../../../src/town/street-plan-file.js';
import { OPEN, PLACES, ROADS } from './coming.js';
const LIFE = new URL('../../../public/map/town/life/', import.meta.url), CM = .01, write = process.argv.includes('--write'), gone = {}, note = (k, n) => { (gone[k] ??= []).push(n); };
const box = ([x0, z0, x1, z1]) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]], strips = ROADS.flatMap(([half, line]) => line.slice(1).map((b, i) => { const a = line[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return rect(a[0], a[1], (b[0] - a[0]) / l, (b[1] - a[1]) / l, -half * .3, l + half * .3, -half, half); })), has = a => process.argv.includes('--' + a), all = [...(has('places') ? [] : strips), ...(has('roads') ? [] : [...PLACES, ...OPEN].map(box))], bare = has('roads') ? [] : OPEN.map(box) /* poles and bushes stay on open ground */, stays = i => /pole|transformer|bush|shrub/i.test(i.t) && bare.some(Q => inside(Q, i.x, i.z)), on = P => all.some(Q => meet(P, Q)), at = (x, z) => all.some(Q => inside(Q, x, z));
const before = [], files = new Map(); // before: the ground right in front of a house that goes
for (const f of readdirSync(LIFE)) if (!/index|sees/.test(f)) files.set(f, JSON.parse(readFileSync(new URL(f, LIFE))));
for (const J of files.values()) for (const c of Object.values(J)) {
  const out = new Set();
  for (const p of unpack(c, null).plots) {
    if (!on(p.poly)) continue;
    if (p.real) { console.log('PICTURED HOUSE STAYS', p.id); continue; }
    out.add(p.id); note('house', p.id);
    for (const e of p.E) if (e.street) before.push(rect(e.a[0], e.a[1], e.rx, e.rz, -.3, e.len + .3, -.5, 3.6));
  }
  c.p = c.p.filter(q => !out.has(q[0]));
}
const off = (x, z) => at(x, z) || before.some(Q => inside(Q, x, z)), spot = i => i.t + ' ' + i.x.toFixed(1) + ' ' + i.z.toFixed(1);
const every = (list, n, keep) => { const o = []; for (let k = 0; k < list.length; k += n) if (keep(list.slice(k, k + n))) o.push(...list.slice(k, k + n)); return o; };
for (const J of files.values()) for (const c of Object.values(J)) {
  const things = list => { const u = unpack({ ...c, i: list, n: undefined }, null).items; return list.filter((_, k) => { const i = u[k], [a0, a1, b0, b1] = FOOT[i.t] ?? [-.3, .3, -.3, .3], hit = !stays(i) && (off(i.x, i.z) || on(rect(i.x, i.z, i.rx, i.rz, a0, a1, b0, b1))); if (hit) note('thing', spot(i)); return !hit; }); };
  const folk = list => every(list, 9, q => { const hit = off(q[1] * CM, q[3] * CM); if (hit) note('person', q[1] * CM + ' ' + q[3] * CM); return !hit; });
  c.i = things(c.i); c.m = folk(c.m); if (c.n) c.n = [things(c.n[0]), folk(c.n[1])];
  c.t = every(c.t, 7, q => { const hit = at(q[1] * CM, q[3] * CM); if (hit) note('tree', q[1] * CM + ' ' + q[3] * CM); return !hit; });
  c.b = c.b.filter(o => { const hit = on(rect(o.x, o.z, o.rx, o.rz, -o.w / 2, o.w / 2, -1, 1)); if (hit) note('back row', o.own); return !hit; });
}
if (write) for (const [f, J] of files) writeFileSync(new URL(f, LIFE), JSON.stringify(J));
for (const k in gone) console.log(k, gone[k].length, gone[k].join(', ')); console.log(write ? 'WRITTEN' : 'only looked');
