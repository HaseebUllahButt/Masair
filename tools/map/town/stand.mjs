// Puts everything that stands beside the town streets on the ground that is drawn, wheel by wheel and foot by foot. The plan uses a smooth line; the drawn ground
// (src/town/ground.js and the land under it, a net of 4 m) dips up to 15 cm behind the edge of a street, and bikes and people hung over it.
//   node tools/map/town/stand.mjs [--write]     the last step after cut.mjs and bare.mjs; without --write it only counts. Again after each change of the ground
// Murree Road has its own tool: tools/feet.mjs
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { Vector3 } from 'three';
import { around, town, world } from '../../drawn.mjs';
import { FOOT, PARKED } from '../../../src/city/sizes.js';
import { QUARTER } from '../../../src/city/settle.js';
const LIFE = new URL('../../../public/map/town/life/', import.meta.url), write = process.argv.includes('--write'), CM = .01, OVER = .01, AXLE = .61, MOST = .4, t0 = Date.now();
const HANGS = /pole|wire|roof|tarp|shade|lamp|flood|transformer|clock|chowk|arcade|web/;
const a = new Vector3(), b = new Vector3(), ground = (x, y, z) => { a.set(x, y + .8, z); b.set(x, y - 1.2, z); const t = world.cast(a, b, false); return t >= 1 ? null : y + .8 - 2 * t; };
let wheels = 0; const count = {}, left = [], rest = [], tally = (k, cm) => { const c = count[k] ??= { n: 0, off: 0, most: 0 }; c.n++; if (Math.abs(cm) > 3) c.off++; if (Math.abs(cm) > Math.abs(c.most)) c.most = cm; };
const mean = l => l.reduce((p, q) => p + q) / l.length, tilt = (h, l) => Math.max(-45, Math.min(45, Math.round(Math.asin(Math.max(-.19, Math.min(.19, h / l))) / QUARTER)));
/** one thing [sort, x, y, z, turn, seed, marks, tilt to the front, tilt to the side]. Returns how many centimetres it moved */
function thing(o) {
  const [t, cx, cy, cz, turn] = o, F = FOOT[t]; if (HANGS.test(t) || !F) return 0;
  if (!PARKED.includes(t) && t !== 'bike' && cy * CM - town.height(cx * CM, cz * CM) > .07) return 0; // goods on a shop step, bushes on a raised strip
  const x = cx * CM, y = cy * CM, z = cz * CM, rx = Math.cos(turn / 1e4), rz = Math.sin(turn / 1e4), at = ([u, d]) => ground(x + rx * u - rz * d, y, z + rz * u + rx * d), parked = PARKED.includes(t);
  const F1 = F[1] * .64, F3 = F[3] * .8, big = Math.max(F[1] - F[0], F[3] - F[2]) > 1.2;
  const P = t === 'bike' ? [[0, -AXLE], [0, AXLE]] : parked ? [[F1, F3], [F1, -F3], [-F1, F3], [-F1, -F3]] : big ? [[0, 0], [F[0] * .8, F[2] * .8], [F[0] * .8, F[3] * .8], [F[1] * .8, F[2] * .8], [F[1] * .8, F[3] * .8]] : [[0, 0]], h = P.map(at);
  if (h.includes(null) || Math.abs(mean(h) + OVER - y) > MOST) { left.push(`${t} ${x.toFixed(1)}, ${z.toFixed(1)}`); return 0; }
  const cm = Math.round((mean(h) + OVER - y) * 100); tally(t, cm); o[2] += cm;
  if (t === 'bike') { o[6] = (o[6] ?? 0) & ~384; /* one wheel on a pavement: the tilt says it now */ o[7] = tilt(h[0] - h[1], 2 * AXLE); o[8] = 0; }
  else if (parked) { o[7] = tilt((h[0] + h[1] - h[2] - h[3]) / 2, 2 * F1); o[8] = tilt((h[1] + h[3] - h[0] - h[2]) / 2, 2 * F3); }
  if (t === 'bike' || parked) P.forEach(([u, d], i) => { const p = Math.sin((o[7] ?? 0) * QUARTER), q = Math.sin((o[8] ?? 0) * QUARTER), off = (o[2] * CM + (t === 'bike' ? -d * p : u * p - d * q) - h[i] - OVER) * 100; wheels++; if (Math.abs(off) > 3) rest.push(`${t} ${x.toFixed(1)}, ${z.toFixed(1)}: ${off.toFixed(0)} cm`); });
  if (!o[7] && !o[8]) o.length = 7; return cm;
}
/** the thing under somebody who sits */
function seat(things, x, z) { let best = null, d0 = 1.2; for (const [o, cm] of things) { const F = FOOT[o[0]]; if (!F || HANGS.test(o[0])) continue; const dx = x - o[1] * CM, dz = z - o[3] * CM, c = Math.cos(o[4] / 1e4), s = Math.sin(o[4] / 1e4), u = dx * c + dz * s, d = -dx * s + dz * c, m = .45; if (u > F[0] - m && u < F[1] + m && d > F[2] - m && d < F[3] + m && Math.hypot(dx, dz) < d0) { d0 = Math.hypot(dx, dz); best = cm; } } return best; }
const files = readdirSync(LIFE).filter(f => !/index|sees/.test(f)).sort((p, q) => { const [i, j] = p.split(/[_.]/).map(Number), [k, l] = q.split(/[_.]/).map(Number); return i - k || j - l; });
for (const f of files) { const J = JSON.parse(readFileSync(new URL(f, LIFE))); let changed = false;
  for (const id in J) { const c = J[id], lists = [[c.i, c.m], ...(c.n ? [c.n] : [])]; if (!lists.some(([i, m]) => i.some(o => !HANGS.test(o[0])) || m.length)) continue;
    const [i, j] = id.split('_').map(v => (+v + .5) * 64); around(i, j, 50); changed = true; const moved = [];
    for (const [things, people] of lists) { for (const o of things) moved.push([o, thing(o)]);
      for (let k = 0; k < people.length; k += 9) { const x = people[k + 1] * CM, y = people[k + 2] * CM, z = people[k + 3] * CM, sits = people[k + 5] === 2 || people[k + 5] === 14, on = sits ? seat(moved, x, z) : null, g = on === null ? ground(x, y, z) : null;
        if (on === null && (g === null || Math.abs(g + OVER - y) > MOST)) { left.push(`person ${x.toFixed(1)}, ${z.toFixed(1)}`); continue; } const cm = on ?? Math.round((g + OVER - y) * 100); tally(sits ? 'who sits' : 'person', cm); people[k + 2] += cm; } } }
  if (write && changed) writeFileSync(new URL(f, LIFE), JSON.stringify(J)); }
const by = {}; for (const r of rest) { const [x, z] = r.slice(r.indexOf(' ')).split(':')[0].split(',').map(Number), q = town.near(x, z).sort((p, q) => p.e - q.e)[0], k = q?.S.name ?? 'no street'; by[k] = (by[k] ?? 0) + 1; }
console.log(`${Object.entries(count).map(([k, c]) => `${k} ${c.n}: ${c.off} were more than 3 cm off, the most ${c.most} cm`).join('\n')}\nwheels ${wheels}, still more than 3 cm off ${rest.length} (${Object.entries(by).sort((p, q) => q[1] - p[1]).map(([k, n]) => k + ' ' + n).join(', ')}), the worst: ${rest.sort((p, q) => Math.abs(q.split(': ')[1].split(' ')[0]) - Math.abs(p.split(': ')[1].split(' ')[0])).slice(0, 12).join(' | ')}\nleft as they were ${left.length}: ${left.slice(0, 12).join(' | ')}\n${write ? 'written' : 'not written'}, ${((Date.now() - t0) / 1000).toFixed(0)} s`);
process.exit(0);
