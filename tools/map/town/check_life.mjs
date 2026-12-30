// Fails when anything beside the town streets overlaps anything else or stands on the asphalt. Draws every house, thing and wire
// from the saved files (public/map/town/life) and tests the real corner points against all claimed spaces.
//   node tools/map/town/check_life.mjs [--part=1/2] [--show] [--plan: against the claims of a new full plan, right after life.mjs]
import { readFileSync, readdirSync } from 'node:fs';
import { plan, city, reserve, stamp, TOWN } from './plan.mjs';
import { Town } from '../../../src/town/net.js';
import { outsideOf } from '../../../src/town/street-plan.js';
import { rect } from '../../../src/city/claims.js';
import { TREE, FOOT as SIZE } from '../../../src/city/sizes.js';
import { unpack } from '../../../src/town/street-plan-file.js';
import { carLook } from '../../../src/town/street-life.js';
import { CARS } from '../../../src/city/sizes.js';
import { betweenRoads, mayStand } from '../../../src/town/strips.js';
import { bounds, centre, inside, within, meet, tuck } from '../../../src/city/claims.js';
import { indexStreets } from './near.mjs';
import { report, blocks, distances, hash } from '../../checks/blocks.mjs';
import { split, group } from '../../checks/split.mjs';
const arg = Object.fromEntries(process.argv.slice(2).map(a => a.slice(2).split('=')).map(([k, v]) => [k, v ?? '1'])), [part, parts] = (arg.part ?? '1/1').split('/').map(Number);
const t0 = performance.now(), input = stamp(false);
const key = [input, ...['./check_life.mjs', '../../checks/blocks.mjs', '../../checks/split.mjs']
  .map(path => hash(readFileSync(new URL(path, import.meta.url))))];
const whole = blocks('town-overlap', key);
const initial = stamp();
const result = !group && whole(arg.part ?? '1/1', initial);
if (result) {
  console.error('Reused town overlap check (saved times, --all runs again)');
  console.log(result);
  process.exit(0);
}
/** the ground as the saved files take it. Not the claims of the plan: after it cut.mjs, bare.mjs and deep.mjs change the files */
async function truth() {
  const json = n => JSON.parse(readFileSync(new URL('../../../public/map/' + n + '.json', import.meta.url))), w = await city(), town = new Town(json(TOWN + '/index'), w.route, async n => json(TOWN + '/' + n)); await town.need(town.index.cells); indexStreets(town); await reserve(w, town);
  const { claims } = w, I = json(TOWN + '/life/index'), away = new Set([...I.drop, ...I.far]), drawn = new Set(); for (const c of w.cells.values()) for (const o of c.back ?? []) drawn.add(o.own); for (const l of Object.values(w.behind ?? {})) for (const o of l) drawn.add(o.own);
  for (const c of claims.all) if (away.has(c.own) || c.tag === 'back' && !drawn.has(c.own) && /:\d+[lr]$|end-?1$|^f-?[\d.]+_-?[\d.]+$/.test(c.own ?? '')) { c.y0 = 1e9; c.y1 = -1e9; c.tag = 'gone'; }
  const show = new Set(I.show); for (const { d } of w.data) for (const b of d.buildings) if (show.has(b.id)) claims.add(b.poly, -90, 900, 'old house', b.id);
  for (const f of readdirSync(new URL(`../../../public/map/${TOWN}/life/`, import.meta.url)).filter(f => !/index|sees/.test(f)).sort()) { const J = json(TOWN + '/life/' + f.slice(0, -5)); for (const id in J) { const c = unpack(J[id], null);
    for (const p of c.plots) claims.add(p.poly, p.base - 2, p.base + p.h + 5.5, 'plot', p.id);
    for (const it of [...c.items, ...c.lateItems ?? []]) { let k = SIZE[it.t]; if (it.t === 'car') { const l = CARS[carLook('car', it.seed)[0]]?.[0] / 2 + .08; if (l) k = [-l, l, k[2], k[3], k[4]]; /* the car that is drawn */ } if (k && !/^(tarp|shade|umbrella|arcade|chowk)/.test(it.t)) claims.add(rect(it.x, it.z, it.rx, it.rz, ...k.slice(0, 4)), it.y, it.y + k[4], it.t, it.t + it.seed); }
    for (const [n, m] of [c.people, c.latePeople ?? []].entries()) for (let i = 0; i < m.length; i += 9) claims.add(rect(m[i + 1], m[i + 3], 1, 0, -.25, .25, -.25, .25), m[i + 2], m[i + 2] + 1.7, 'person', 'person' + id + n + '_' + i);
    for (let i = 0; i < c.trees.length; i += 7) { const [k, x, y, z, size] = c.trees.slice(i, i + 5), Q = TREE[k], t = Q[0] * size * .95, q = Q[1] * size, own = 'ttree' + id + i; claims.add(rect(x, z, 1, 0, -t, t, -t, t), y, y + Q[2] * size, 'trunk', own); claims.add(Array.from({ length: 8 }, (_, j) => [x + Math.cos(j * .785 + .39) * q, z + Math.sin(j * .785 + .39) * q]), y + Q[2] * size, y + Q[3] * size * .98, 'crown', own); } } }
  return { claims, w, town, outside: outsideOf(w.net, town) };
}
const old = null, P = arg.plan ? await plan() : await truth(), t1 = performance.now(), { claims, w, town } = P;
// A wall or pole has many points above the same ground. Check every height,
// but ask about the asphalt once per exact (x, z). Collisions only cost time.
const ground = distances((_, x, z) => P.outside(x, z));
const outside = (x, z) => ground(P, x, z);
const { signs, env, cables, drawItem, drawPlot, drawSides, Mesh, FOOT, net } = w;
const { count, faults, fault, measure, combine } = report({ plots: 0, things: 0, points: 0, wires: 0, people: 0, triangles: 0 });
const scratch = new Mesh(16384);
function emptyMesh() {
  scratch.n = scratch.t = scratch.quiet = scratch.small = scratch.off = 0;
  scratch.soft.length = scratch.tiny.length = scratch.lights.length = 0;
  scratch.ids.clear();
  return scratch;
}
const deep = (p, x, z) => { let d = 1e9, c = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const a = p[j], b = p[i]; if ((b[1] > z) !== (a[1] > z) && x < (a[0] - b[0]) * (z - b[1]) / (a[1] - b[1]) + b[0]) c = !c; const dx = b[0] - a[0], dz = b[1] - a[1], t = Math.min(1, Math.max(0, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1))); d = Math.min(d, Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t)); } return c ? d : -d; };
const depth = distances(deep);
const where = (x, z) => { let b = null; for (const q of town.near(x, z)) if (!b || q.d < b.d) b = q; return b ? `${b.S.name || b.S.cls} ${b.S.id} s ${Math.round(b.s)} lat ${b.lat.toFixed(1)} (${x.toFixed(1)}, ${z.toFixed(1)})` : `(${x.toFixed(1)}, ${z.toFixed(1)})`; };
const files = readdirSync(new URL(`../../../public/map/${TOWN}/life/`, import.meta.url)).filter(f => !/index|sees/.test(f)).sort();
const grid = (x, z) => claims.grid.get(Math.floor(x / 8) * 100003 + Math.floor(z / 8)) ?? [];
/** a drawn point inside a space of another owner? */
const poke = (x, y, z, own, tol, what, skip) => { count.points++; for (const c of grid(x, z)) { if (c.own === own || c.tag === 'gone' || y <= c.y0 + tol || y >= (c.tag === 'plot' ? c.y1 - 5.5 : c.y1) - tol || !within(c.box, x, z) || skip?.(c)) continue; if (deep(c.poly, x, z) > tol) { fault(`${what} in ${c.tag}`, `${own} in ${c.own} at ${where(x, z)} y ${(y - c.y0).toFixed(1)}`); return true; } } return false; };
/** which asphalt lies here: Murree Road, a second way beside or below it, an older side street that no town street covers, or a town street */
const RIDDEN = r => r.route && r.cls !== 'way', WAY = r => r.cls === 'way', OLDER = r => !r.route && r.cls !== 'way'; const streetAt = (x, z, k) => { if ((net.near(x, z, RIDDEN)?.e ?? 9) < k) return 'Murree Road'; if ((net.near(x, z, WAY)?.e ?? 9) < k) return 'a second way'; const o = net.near(x, z, OLDER); if (o && o.e < k && town.outside(o.x, o.z) > 0) return 'an older street'; return town.outside(x, z) < k ? 'a town street' : null; };
const road = (x, y, z, own, what, free) => { const e = outside(x, z); if (e > -.02) return false; const h = town.height(x, z) ?? net.near(x, z)?.y ?? y; if (y - h > free || y < h - .3) return false; fault(`${what} over the road`, `${own} ${where(x, z)} ${(y - h).toFixed(1)} m up`); return true; };
// 1. claimed spaces of the town against everything
// meet() also asks if the middle of the corners of one outline lies in the other. The middle of a hollow house can lie outside that house,
// in its neighbour, so there it calls two houses that share no ground a fault. Here such a middle counts only if it lies in its own outline
const middle = p => { const m = centre(p); return inside(p, m[0], m[1]) ? p : null; }, turn = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]), crossed = (A, B) => A.some((a, i) => { const b = A[(i + 1) % A.length]; return B.some((c, j) => { const d = B[(j + 1) % B.length]; return turn(a, b, c) * turn(a, b, d) < 0 && turn(c, d, a) * turn(c, d, b) < 0; }); });
const share = (A, B) => meet(A, B) && (A.some(p => inside(B, p[0], p[1])) || B.some(p => inside(A, p[0], p[1])) || crossed(A, B) || !!middle(A) && inside(B, ...centre(A)) || !!middle(B) && inside(A, ...centre(B)));
// The outline of a hollow house, pulled in towards its middle, can bulge out at the hollow side. So where one of the two is hollow, the shared ground must
// also be deeper than 2 cm in both. The depth changes by no more than the way one goes, so a square whose middle is too shallow by more than its half
// diagonal holds nothing: the search leaves it out and cuts the others in four, down to 1 mm. Two outlines without a hollow need no such test
const hollow = p => { let a = 0, b = 0; for (let i = 0; i < p.length; i++) { const k = turn(p[i], p[(i + 1) % p.length], p[(i + 2) % p.length]); if (k > 1e-3) a++; else if (k < -1e-3) b++; } return a > 0 && b > 0; };
const deeper = (A, B, least = .02) => { const a = bounds(A), b = bounds(B), x0 = Math.max(a[0], b[0]), x1 = Math.min(a[1], b[1]), z0 = Math.max(a[2], b[2]), z1 = Math.min(a[3], b[3]), size = Math.min(.5, Math.max(.05, Math.min(x1 - x0, z1 - z0)));
  const look = (x, z, h) => { const d = Math.min(deep(A, x, z), deep(B, x, z)); if (d > least) return true; if (d + h * 1.4143 <= least || h < .0005) return false; const q = h / 2; return look(x - q, z - q, q) || look(x + q, z - q, q) || look(x - q, z + q, q) || look(x + q, z + q, q); };
  for (let x = x0; x < x1; x += size) for (let z = z0; z < z1; z += size) if (look(x + size / 2, z + size / 2, size / 2)) return true; return false; };
const mine = c => c.n % parts === part - 1, fresh = c => /^(town|main|back|far|gap|st\d|wall|p?st|ttree|\w+st\d)/.test(c.own ?? '') || c.tag === 'person';
const wired = /^(wire|pole|transformer)/, thin = c => (c.in ??= tuck(c.poly, .07)), SOLID = /^(plot|landmark|metro|back|old house|retaining|crown|trunk|lake)/, apart = (c, q) => q === c || !arg.plan && !SOLID.test(c.tag) && !SOLID.test(q.tag) /* thing beside thing: bikes in a row lean into each other's box. The plan places them with the finer rules of street-life.js, and nothing moves them later */ || q.own === c.own || q.tag === 'gone' || /^walk/.test(q.tag) || q.tag === 'landmark room' && /^rajaWalk/.test(q.own) && /mk[ABCp]/.test(c.own) /* the market on the paving of the walking street */ || wired.test(c.tag) && wired.test(q.tag) || c.to && c.to === q.own || q.to && q.to === c.own || c.from && c.from === q.own || q.from && q.from === c.own || (q.tag === 'plot' ? q.y1 - 5.5 : q.y1) <= c.y0 + .06 || (c.tag === 'plot' ? c.y1 - 5.5 : c.y1) <= q.y0 + .06;
if (!group) for (const c of claims.all) { if (c.tag === 'gone' || !mine(c) || !fresh(c)) continue; const seen = new Set(), b = bounds(c.poly); claims.each(c.poly, k => { for (const q of claims.grid.get(k) ?? []) { if (seen.has(q)) continue; seen.add(q); if (q.box[0] > b[1] || q.box[1] < b[0] || q.box[2] > b[3] || q.box[3] < b[2] || apart(c, q) || !share(thin(c), thin(q)) || !share(c.poly, q.poly) || (hollow(c.poly) || hollow(q.poly)) && !deeper(c.poly, q.poly)) continue; /* the thinner outline of a very pointed plot can reach out of the plot */ fault(`${c.tag} meets ${q.tag}`, `${c.own} / ${q.own} ${where(...c.poly[0])}`); } return false; }); }
// 1b. houses of the old map 260 m or more from Murree Road are drawn without a space of their own (layout.js): none may stand inside a house of the town
if (!group) { const { far } = JSON.parse(readFileSync(new URL(`../../../public/map/${TOWN}/life/index.json`, import.meta.url))), gone = new Set(far), had = new Set(); const chunks = new URL('../../../public/map/chunks/', import.meta.url); for (const f of readdirSync(chunks).sort()) if (f.endsWith('.json')) for (const b of JSON.parse(readFileSync(new URL(f, chunks))).buildings ?? []) { if (b.dist < 260 || gone.has(b.id) || had.has(b.id)) continue; had.add(b.id); if (had.size % parts !== part - 1) continue; const seen = new Set(); claims.each(b.poly, k => { for (const q of claims.grid.get(k) ?? []) { if (seen.has(q)) continue; seen.add(q); if (q.tag === 'plot' && /^(town|gap)/.test(q.own) && share(b.poly, q.poly) && deeper(b.poly, q.poly, .3)) { fault('old far house in a town house', `${b.id} / ${q.own} ${where(...q.poly[0])}`); return true; } } return false; }); } }
// 2. what is drawn
const read = blocks('town-blocks', [...key, initial]); // a block also counts what stands in the blocks beside it: any change of the saved files measures all again
const selected = files.filter((_, n) => n % parts === part - 1);
const jobs = [];
for (const f of selected) {
  const cell = JSON.parse(readFileSync(new URL(`../../../public/map/${TOWN}/life/${f}`, import.meta.url)));
  for (const id in cell) jobs.push({ id, data: cell[id] });
}
combine(await split(import.meta.url, 'town', jobs, ({ id, data }) => read(id, data, () => measure(() => {
    const z = (+id.split('_')[1] + .5) * 64, e = env(z), c = unpack(data, e.zone); if (c.lateItems) { c.items = c.items.concat(c.lateItems); c.people = c.people.concat(c.latePeople); } // those of the night stand between those of the day
    for (const p of c.plots) { count.plots++; const M = emptyMesh(); drawPlot(M, p, { ...e, zone: p.zone }, 0); count.triangles += M.t / 3 | 0; let a = 0, b = 0; for (let i = 0; i < M.n && !(a && b); i++) { const x = M.pos[i * 3], y = M.pos[i * 3 + 1], z = M.pos[i * 3 + 2]; if (!Number.isFinite(x + y + z)) { fault('broken point', p.id); break; } if (y < p.base + .1 || depth(p.poly, x, z) > .15) continue; a ||= poke(x, y, z, p.id, .15, 'house', c => c.tag === 'wire' || c.tag === 'landmark room' && y > p.base + 2.4 && deep(c.poly, x, z) < .25); /* a ledge may reach over the free ground of a landmark */ b ||= road(x, y, z, p.id, 'house', 3.3); } }
    for (const p of c.plots) for (let i = 0; i < p.poly.length; i++) { const a = p.poly[i], b = p.poly[(i + 1) % p.poly.length], k = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / .4); let bad = null; for (let j = 0; j < k && !bad; j++) { const x = a[0] + (b[0] - a[0]) * j / k, z = a[1] + (b[1] - a[1]) * j / k; bad = streetAt(x, z, .1); } if (bad) { fault(`plot on ${bad}`, `${p.id} ${where(...a)}`); break; } }
    for (const it of c.items) { if (/^(tarp|chowk|umbrella|arcade)/.test(it.t)) continue; /* cloth hangs over the lane: its height is tested below. The tower stands on the island */ const true_ = it.t === 'car' && CARS[carLook('car', it.seed)[0]]?.[0] / 2 + .08, k = true_ ? [-true_, true_, FOOT.car[2], FOOT.car[3]] /* the car that is drawn and that a rider can hit, not the longest one */ : FOOT[it.t]; for (const [u, d] of [[k[0], k[2]], [k[1], k[2]], [k[1], k[3]], [k[0], k[3]], [(k[0] + k[1]) / 2, (k[2] + k[3]) / 2]]) { const x = it.x + it.rx * u - it.rz * d, z = it.z + it.rz * u + it.rx * d, bad = streetAt(x, z, .1); if (bad) { fault(`${it.t} on ${bad}`, `${it.t}${it.seed} ${where(it.x, it.z)}`); break; } } }
    for (let i = 0; i < c.people.length; i += 9) { const bad = streetAt(c.people[i + 1], c.people[i + 3], .15); if (bad) fault(`person on ${bad}`, where(c.people[i + 1], c.people[i + 3])); }
    for (const it of c.items) if (!mayStand(it) && betweenRoads(town, it.x, it.z)) fault(`${it.t} between the two roads of a street`, where(it.x, it.z)); // the owner: no stall, cart, umbrella or vehicle there
    for (const it of c.items) { count.things++; const M = emptyMesh(), k = FOOT[it.t]; drawItem(M, it, 0, signs); let out = 0, r = 0; for (let i = 0; i < M.n; i++) { const x = M.pos[i * 3], y = M.pos[i * 3 + 1], z = M.pos[i * 3 + 2], u = (x - it.x) * it.rx + (z - it.z) * it.rz, d = -(x - it.x) * it.rz + (z - it.z) * it.rx; if (!/pole|transformer/.test(it.t)) out = Math.max(out, k[0] - u, u - k[1], k[2] - d, d - k[3]); r ||= it.t !== 'chowk' && road(x, y, z, it.t + it.seed, it.t, it.t === 'umbrella' ? 2.85 : 5); } if (out > .06) fault(`${it.t} larger than its space`, `${out.toFixed(2)} m ${where(it.x, it.z)}`); }
    for (let i = 0; i < c.people.length; i += 9) { count.people++; const [, x, y, z] = c.people.slice(i, i + 4); if (outside(x, z) < .15) fault('person on the road', where(x, z)); }
    if (c.wires.length) { const M = emptyMesh(); cables(M, { wires: c.wires }); count.wires += c.wires.length; for (let i = 0; i < M.n; i++) { const x = M.pos[i * 3], y = M.pos[i * 3 + 1], z = M.pos[i * 3 + 2]; if (!(outside(x, z) < 0)) continue;
      const height = y - town.height(x, z);
      if (height < 4.95 && height < (/Sarafa|Kartarpura|Charpai|Landa|Urdu|Kalan|Sootar|Tal Wali|Qasai|Sabzi Mandi|Narankari|Dalgiran|Namak|Naswari|Talwaran|Bohar|Ganj Mandi/.test(where(x, z)) ? 3.6 : 4.95) /* the low bundles of the crowded lane */) { fault('wire too low over the road', `${where(x, z)} ${(y - town.height(x, z)).toFixed(1)} m`); break; } } }
})), !!old));
let all = 0; for (const [k, l] of [...faults].sort((a, b) => b[1].length - a[1].length)) { all += l.length; console.log(l.length, k, arg.show ? '\n   ' + l.slice(0, 4).join('\n   ') : l[0]); }
const line = `part ${part}/${parts}: ${all} faults in ${JSON.stringify(count)}, ${old ? 'saved plan read' : 'planned'} in ${Math.round((t1 - t0) / 1e3)} s, checked in ${Math.round((performance.now() - t1) / 1e3)} s`;
console.log(line);
if (!all && stamp() === initial) whole(arg.part ?? '1/1', initial, () => line);
process.exit(all ? 1 : 0);
