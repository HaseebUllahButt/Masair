// Houses have a body behind their front: at least 9 m deep where the ground is free, never less than 5 m (owner, 30 December 2026: 'buildings with just small thin facades').
//   node tools/map/town/deep.mjs                 the check: fails when a house is thinner than 5 m (Murree Road, the town and Islamabad)
//   node tools/map/town/deep.mjs --main --write  makes the houses of Murree Road deeper: src/city/deep.js, which layout.js reads. First this, then
//   node tools/map/town/deep.mjs --write         the houses of the saved town plan. After it: bare.mjs --write (walls and goods of houses that went)
// A house grows straight back from its own side walls, over free ground only: no road, no other house, tree, pole, thing or person, no place, no park or water.
// Its front stays letter for letter. Where 9 m do not fit it takes what fits; under 5 m it goes. Not counted: yard walls, far fronts that are parts of a long house,
// a house whose back stands against another house or place (together they are one body), and pictured houses (real:) without room: these are listed.
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { Claims, area, centre, inside, rect } from '../../../src/city/claims.js';
import { unpack } from '../../../src/town/street-plan-file.js';
const ROOT = new URL('../../../public/map/', import.meta.url), LIFE = new URL('town/life/', ROOT), read = n => JSON.parse(readFileSync(new URL(n + '.json', ROOT))), CM = .01, has = a => process.argv.includes('--' + a), only = process.argv.find(a => a.startsWith('--only='))?.slice(7), chosen = ps => only ? ps.filter(p => p.id.startsWith(only)) : ps;
export const DEEP = 9, LEAST = 5, WANT = DEEP + .15;
const files = readdirSync(LIFE).filter(f => !/index|sees/.test(f)).sort(), saved = files.map(f => [f, JSON.parse(readFileSync(new URL(f, LIFE)))]), index = read('town/life/index');

// ---- how deep a house is: eleven straight lines go from the front through the house, and at least four are so long. A house with a wing behind a part of its front has a body
const longest = E => [...E].sort((a, b) => b.len - a.len)[0], mainOf = p => p.main ?? longest(p.E);
const ray = (P, x, z, dx, dz) => { let best = 1e9; for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length], ex = b[0] - a[0], ez = b[1] - a[1], det = dx * ez - dz * ex; if (Math.abs(det) < 1e-9) continue; const t = ((a[0] - x) * ez - (a[1] - z) * ex) / det, u = ((a[0] - x) * dz - (a[1] - z) * dx) / det; if (t > .02 && u >= -1e-6 && u <= 1 + 1e-6) best = Math.min(best, t); } return best > 1e8 ? 0 : best; };
export const depthOf = (poly, e) => { const l = []; for (let i = 0; i < 11; i++) { const u = e.len * (.05 + .09 * i); l.push(ray(poly, e.a[0] + e.rx * u - e.nx * .01, e.a[1] + e.rz * u - e.nz * .01, -e.nx, -e.nz)); } return l.sort((a, b) => b - a)[3]; };
const isWall = p => p.real && !p.real.levels, exempt = p => isWall(p) || p.part || p.civic;
/** its back stands against another house or place that is at least 0.6 as high: together they are one body */
const backed = (p, houses) => { const e = mainOf(p); let n = 0, k = 0; for (let i = 0; i < 9; i++) { const u = e.len * (.1 + .1 * i), x = e.a[0] + e.rx * u - e.nx * .01, z = e.a[1] + e.rz * u - e.nz * .01, d = ray(p.poly, x, z, -e.nx, -e.nz); n++; if ([.15, .4, .7].some(o => { const c = houses.at(x - e.nx * (d + o), z - e.nz * (d + o), c => c.own !== p.id); return c && c.top - p.base > p.h * .6; })) k++; } return k >= n * .8; };
const list = (ps, w) => { const C = new Claims(); for (const c of w?.claims.all ?? []) if (c.tag === 'landmark') C.add(c.poly, -99, 999, 'plot', c.own).top = c.y1; for (const p of ps) C.add(p.poly, -99, 999, 'plot', p.id).top = p.top; return C; };
const townHouses = J => Object.entries(J).flatMap(([id, c]) => unpack(c, null).plots.map((p, n) => Object.assign(p, { block: id, n })));
const town = saved.flatMap(([, J]) => townHouses(J)), drop = new Set(index.drop);
const murree = w => [...w.cells.values()].flatMap(c => c.plots).filter(p => p.E?.length && !drop.has(p.id));

// ---- the ground that is taken
// real roads of the map that wait for their place in the town map: half of the asphalt, the walk and 1.2 m, then the middle line in x, z. The rest of way 23131119:
const COMING = [[5.6, [[-551.35, -4100.5], [-515.75, -4112.46], [-487.14, -4124.19], [-440.47, -4144.84], [-402.77, -4155.72], [-367.25, -4162.27], [-287.68, -4176.94], [-190.18, -4173.41], [-175.21, -4172.17], [-123.89, -4165.5], [-99.43, -4162.58], [-28.42, -4152.94], [72.28, -4144.35], [127.73, -4149.04], [168.27, -4165.33], [215.99, -4195.72], [327.09, -4243.31]]],
  [4.45, [[268.2, -3476.5], [279.5, -3450.5], [286.7, -3433.9], [290.3, -3410.5], [264.7, -3309.9], [253.2, -3255.8], [240.1, -3205]]]]; // way 833360043, Malik Asif Road
// and modelled places that wait for their ground on Saidpur Road: Qasr-e-Sultan, Grand Avenue, Masha Allah Mall, D. Watson, Save Mart
const PLACES = [[-344, -3135.5, -309, -3105.5], [-339.5, -3203.8, -302, -3163.8], [-217.5, -3730.8, -203.5, -3715.7], [-173.3, -4156, -146.3, -4140.2], [-236.5, -4217.5, -196.5, -4181.5]];
async function taken(w, forMurree) {
  const { TREE, FOOT } = await import('../../../src/city/sizes.js'), { Town } = await import('../../../src/town/net.js'), { outsideOf } = await import('../../../src/town/street-plan.js'), { reserve } = await import('./plan.mjs');
  const T = new Town(read('town/index'), w.route, async n => read('town/' + n)); await T.need(T.index.cells); await reserve(w, T);
  const C = new Claims(), far = new Set(index.far), HARD = /^(plot|landmark|metro|retaining wall|lake|sign view|way)/;
  // what Murree Road places after its houses makes way for them by itself
  for (const c of w.claims.all) if (!/^(walk$|walk room|gone)/.test(c.tag) && !drop.has(c.own) && !far.has(c.own) && (!forMurree || HARD.test(c.tag))) C.add(c.poly, c.y0, c.y1, c.tag, c.own);
  const had = new Set(w.claims.all.map(c => c.own)); for (const f of readdirSync(new URL('chunks/', ROOT))) for (const b of read('chunks/' + f.slice(0, -5)).buildings ?? []) if (b.dist >= 75 && !had.has(b.id) && !far.has(b.id)) { had.add(b.id); C.add(b.poly, -99, 999, 'old house', b.id); }
  for (const p of town) { C.add(p.poly, -99, 999, 'plot', p.id); for (const e of p.E) { const d = e.street ? Math.max(e.dg, e.du) : e.ds; if (d > .05 && (e.street || forMurree)) C.add(rect(e.a[0], e.a[1], e.rx, e.rz, .05, e.len - .05, .02, d), -99, 999, 'wall', p.id); } } // and what reaches out of its front. A side wall loses its ledges and cooling boxes where a neighbour grows beside it (where the files are written)
  for (const [x0, z0, x1, z1] of PLACES) C.add([[x0, z0], [x1, z0], [x1, z1], [x0, z1]], -99, 999, 'landmark', 'coming place');
  for (const [half, line] of COMING) for (let i = 1; i < line.length; i++) { const [a, b] = [line[i - 1], line[i]], l = Math.hypot(b[0] - a[0], b[1] - a[1]); C.add(rect(a[0], a[1], (b[0] - a[0]) / l, (b[1] - a[1]) / l, -half, l + half, -half, half), -99, 999, 'way', 'coming road'); }
  for (const [, J] of saved) for (const id in J) { const c = unpack(J[id], null);
    for (const it of [...c.items, ...c.lateItems ?? []]) { const k = FOOT[it.t]; if (k && !/^(tarp|shade)/.test(it.t)) C.add(rect(it.x, it.z, it.rx, it.rz, ...k), -99, 999, it.t, it.t + it.seed); }
    for (const m of [c.people, c.latePeople ?? []]) for (let i = 0; i < m.length; i += 9) C.add(rect(m[i + 1], m[i + 3], 1, 0, -.3, .3, -.3, .3), -99, 999, 'person', 'person');
    for (let i = 0; i < c.trees.length; i += 7) { const [k, x, , z, size] = c.trees.slice(i, i + 5), r = Math.max(.5, TREE[k][1] * size * .8); C.add(rect(x, z, 1, 0, -r, r, -r, r), -99, 999, 'tree', 'tree'); }
    for (const q of c.wires) { const b = q.b ?? { x: q.to[0], z: q.to[2] }, l = Math.hypot(b.x - q.a.x, b.z - q.a.z); if (l > .5) C.add(rect(q.a.x, q.a.z, (b.x - q.a.x) / l, (b.z - q.a.z) / l, 0, l, -.3, .3), -99, 999, 'wire', q.seed); } }
  const green = [...[...T.cells.values()].flatMap(c => c.areas).filter(a => !/school|college|university|military/.test(a[0])).map(a => [a[1][0].map(([x, z]) => [x * CM, z * CM]), a[0]]), ...w.data.flatMap(d => d.d.areas ?? []).filter(a => !/military|brownfield|scrub|parking|fuel/.test(a.kind)).map(a => [a.poly, a.kind])].map(([p, kind]) => [p, Math.min(...p.map(q => q[0])), Math.max(...p.map(q => q[0])), Math.min(...p.map(q => q[1])), Math.max(...p.map(q => q[1])), kind]);
  const road = outsideOf(w.net, T), land = (x, z) => T.land(x, z, w.net.land(x, z));
  return { C, land, bar: (x, z, room) => { if (road(x, z) < room) return 'road'; const g = green.find(([p, a, b, c, d]) => x > a && x < b && z > c && z < d && inside(p, x, z)); return g ? g[5] : ''; } };
}

// ---- a deeper house: a new back wall between two corners of the old outline, straight behind them
const STEPS = [WANT, 8.4, 7.6, 6.8, 6, 5.5, 5.05];
/** without spikes that go out and back on one line, and without corners closer than 20 cm; the two ends of the front stay */
const tidy = P => { let Q = P.slice(); for (let again = true; again;) { again = false; for (let i = 2; i < Q.length && Q.length > 4; i++) { const a = Q[i - 1], b = Q[i], c = Q[(i + 1) % Q.length], ux = b[0] - a[0], uz = b[1] - a[1], vx = c[0] - b[0], vz = c[1] - b[1], l = Math.hypot(ux, uz), k = Math.hypot(vx, vz); if (l < .2 || k < .2 || (ux * vx + uz * vz) / l / k < -.985) { Q.splice(i, 1); again = true; break; } } } return Q; };
function grow(p, { C, land, bar }, e = mainOf(p), why = {}, room = 1.2, steps = STEPS, fine = d => d >= LEAST) {
  const no = k => { why[k] = (why[k] ?? 0) + 1; }, P = p.poly, n = P.length, i0 = P.findIndex(q => Math.hypot(q[0] - e.a[0], q[1] - e.a[1]) < .02), V = P.map((_, i) => P[(i0 + i) % n]), loc = q => [(q[0] - e.a[0]) * e.rx + (q[1] - e.a[1]) * e.rz, -((q[0] - e.a[0]) * e.nx + (q[1] - e.a[1]) * e.nz)], L = V.map(loc), put = ([u, v]) => [e.a[0] + e.rx * u - e.nx * v, e.a[1] + e.rz * u - e.nz * v];
  const old = depthOf(P, e), open_ = new Set(p.E.filter(f => f !== e && f.street && f.hide < 2).map(f => V.findIndex(q => Math.hypot(q[0] - f.a[0], q[1] - f.a[1]) < .02))), y = land(...centre(P)); let best = null, most = Math.abs(area(P)) + .8;
  // V[0], V[1] are the ends of the front; the way back goes 1, 2, .. n - 1, 0. The corners i..j are replaced; a second open front is never replaced
  for (let i = 1; i < n; i++) for (let j = i; j <= n; j++) { const a = L[i], b = L[j % n]; if (a[0] - b[0] < 1.6 || a[0] - b[0] < .36 * e.len) { no('narrow'); continue; } let ok = true; for (let k = i; k < j && ok; k++) if (open_.has(k)) ok = false; for (let k = i + 1; k < j && ok; k++) if (L[k][0] > a[0] + .02 || L[k][0] < b[0] - .02) ok = false; if (!ok) { no('second front or corner'); continue; }
    const deepest = Math.max(...L.slice(i, j).map(q => q[1]), b[1]); for (const [s, t] of [[0, 0], [.4, 0], [0, .4], [.4, .4], [1, 0], [0, 1], [1, 1], [1.8, 0], [0, 1.8]]) { if (a[0] - s - b[0] - t < Math.max(1.6, .36 * e.len, .75 * (a[0] - b[0]))) continue; for (const da of steps) for (const db of steps) { if (Math.min(da, db) < deepest + .08 || Math.abs(da - db) > (a[0] - b[0]) * .6) continue;
      const A = [a[0] - s, da], B = [b[0] + t, db], Q = tidy([...V.slice(0, i + 1), put(A), put(B), ...(j < n ? V.slice(j) : [])]), size = Math.abs(area(Q)); if (size <= most) continue;
      const quad = [put(a), put(A), put(B), put(b)], strip = [put([a[0], a[1] - .3]), put(A), put(B), put([b[0], b[1] - .3])]; const hit = C.hit(quad, y - 1, y + p.h + 1, c => c.own === p.id) || C.hit(strip, y - 1, y + p.h + 1, c => c.own === p.id || c.tag === 'plot'); if (hit) { no(hit.tag + ':' + hit.own); continue; }
      let free = true; const g = []; for (let k = 0; k <= 8 && free; k++) for (let m = 1; m <= 8 && free; m++) { const f = k / 8, h = m / 8, u0 = a[0] + (b[0] - a[0]) * f, v0 = a[1] + (b[1] - a[1]) * f, u1 = A[0] + (B[0] - A[0]) * f, v1 = da + (db - da) * f, q = put([u0 + (u1 - u0) * h, v0 + (v1 - v0) * h]); const w = bar(...q, room); if (w) { free = false; no(w); } g.push(land(...q)); } if (!free) continue; if (Math.max(...g) > p.base + 1.6 || Math.min(...g) < p.base - 3) { no('slope'); continue; }
      const d = depthOf(Q, e); if (d < old + .08 || !fine(d, Q)) { no('still thin'); continue; } best = { poly: Q, depth: d }; most = size; } } }
  return best;
}
const report = {}, note = k => { report[k] = (report[k] ?? 0) + 1; };
/** grows all thin houses, the thinnest first. gone: the ids that find no room */
function work(ps, G, w) {
  const all = list([...ps, ...town.filter(p => !ps.includes(p))], w), made = new Map(), gone = new Set(), short = new Set(), deepOf = p => depthOf(made.get(p)?.poly ?? p.poly, mainOf(p)), now = p => ({ ...p, main: mainOf(p), poly: made.get(p)?.poly ?? p.poly });
  const body = p => (depth, poly) => depth >= LEAST || backed({ ...p, main: mainOf(p), poly }, all), leave = p => { for (const C of [all, G.C]) for (const c of C.all) if (c.own === p.id) { c.poly = [[1e7, 1e7], [1e7 + 1, 1e7], [1e7, 1e7 + 1]]; c.box = [1e7, 1e7 + 1, 1e7, 1e7 + 1]; c.top = -1e9; } };
  const todo = ps.filter(p => !exempt(p)).map(p => [deepOf(p), p]).filter(([d]) => d < DEEP - .05).sort((a, b) => a[0] - b[0] || (a[1].id < b[1].id ? -1 : 1));
  const one = (d, p) => { const why = {}, thin = d < LEAST - .02; let b = grow(p, G, mainOf(p), why);
    if (!b && thin && !p.main) { const m = mainOf(p); for (const e of p.E) if (!b && e.len > m.len * .5 && e.nx * m.nx + e.nz * m.nz < -.8) b = grow(p, G, e, why); } // no front at a road: it may grow to either side
    if (!b && thin && !backed(now(p), all)) b = grow(p, G, mainOf(p), why, .75); // rather close to a side road behind it than no house
    if (!b && thin && !backed(now(p), all)) b = grow(p, G, mainOf(p), why, .75, Array.from({ length: 14 }, (_, i) => 5 - i * .12).filter(v => v > d), body(p)); // or right up to the house behind it, so that the two are one body
    if (b) { made.set(p, b); G.C.add(b.poly, -99, 999, 'plot', p.id); all.add(b.poly, -99, 999, 'plot', p.id).top = p.top; return true; }
    if (thin && !backed(now(p), all)) { if (p.real) short.add(p); else { gone.add(p); leave(p); if (has('why')) console.log(p.id, d.toFixed(1), 'front', mainOf(p).len.toFixed(1), 'h', p.h.toFixed(1), 'from the road', Math.round(p.dist), p.main ? '' : 'no front', Object.entries(why).sort((a, b) => b[1] - a[1]).slice(0, 5).map(q => q.join(' ')).join(', ')); } } return false; };
  for (const [d, p] of todo) one(d, p);
  // a house that went leaves ground, and it may have been the body behind another one
  for (let k = 0, n = -1; k < 6 && n !== gone.size; k++) { n = gone.size; for (const [, p] of todo) { const d = deepOf(p); if (!gone.has(p) && !made.has(p) && d < LEAST - .02 && !backed(now(p), all)) one(d, p); } }
  for (const [d, p] of todo) note(gone.has(p) ? 'no room, goes' : made.has(p) ? d < LEAST ? 'thin house made deeper' : 'house made deeper' : d < LEAST ? 'thin, but against another house' : '5 to 9 m, no more room');
  return { made, gone: [...gone], short: [...short] };
}

const tell = (ps, name, w) => { const H = list(ps, w), h = [0, 0, 0, 0]; const thin = []; for (const p of ps) { if (exempt(p)) continue; const d = depthOf(p.poly, mainOf(p)); h[d < 2 ? 0 : d < LEAST - .02 ? 1 : d < DEEP - .05 ? 2 : 3]++; if (d < LEAST - .02 && !backed(p, H)) thin.push([d, p]); } const bad = thin.filter(([, p]) => !p.real); console.log(`${name}: ${ps.length} houses. Deep behind the front: under 2 m ${h[0]}, 2 to 5 m ${h[1]}, 5 to 9 m ${h[2]}, 9 m or more ${h[3]}. Thin with an open back ${bad.length}`, bad.slice(0, 8).map(([d, p]) => p.id + ' ' + d.toFixed(1)).join(', '), thin.length > bad.length ? '| pictured houses without room: ' + thin.filter(([, p]) => p.real).map(([d, p]) => p.id.replace(/^real:/, '') + ' ' + d.toFixed(1)).join(', ') : ''); return bad.length; };
if (has('main')) {
  const { city } = await import('./plan.mjs'), w = await city(), ps = murree(w), { made, gone, short } = work(ps, await taken(w, true), w);
  let had = {}; try { ({ DEEPER: had } = await import('../../../src/city/deep.js')); } catch { /* the first time */ }
  const out = Object.fromEntries(Object.entries(had).map(([id, d]) => [id, d && tidy(Array.from({ length: d.length / 2 }, (_, i) => [d[i * 2] / 100, d[i * 2 + 1] / 100])).flatMap(q => q.map(v => Math.round(v * 100)))])); for (const [p, b] of made) out[p.id] = b.poly.flatMap(q => q.map(v => Math.round(v * 100))); for (const p of gone) out[p.id] = 0;
  console.log(JSON.stringify(report), 'gone', gone.length, gone.map(p => p.id).join(' '), '| pictured, no room', short.map(p => p.id).join(' '));
  const text = `// Made by tools/map/town/deep.mjs --main: the houses beside Murree Road with a deeper body behind their front, in cm, the front first. 0: a thin house that finds no room is not built.\nexport const DEEPER = ${JSON.stringify(out, Object.keys(out).sort()).replace(/(\]|:0),/g, '$1,\n')};\n`; if (has('write')) writeFileSync(new URL('../../../src/city/deep.js', import.meta.url), text); console.log(Object.keys(out).length, 'entries', text.length >> 10, 'KB');
} else if (has('write')) {
  const { city } = await import('./plan.mjs'), w = await city(), G = await taken(w, false), { made, gone, short } = work(chosen(town), G, w), out = new Set(gone.map(p => p.id)), ids = new Map([...made].map(([p, b]) => [p.id, [p, b]])), cm = v => Math.round(v * 100), all = list(town.map(p => ({ ...p, poly: ids.get(p.id)?.[1].poly ?? p.poly })).filter(p => !out.has(p.id))), near = [], grown = new Claims(); for (const [p, b] of made) grown.add(b.poly, -99, 999, 'plot', p.id);
  for (const p of gone) for (const e of p.E) if (e.street) near.push(rect(e.a[0], e.a[1], e.rx, e.rz, -.3, e.len + .3, -.5, 3.6));
  const before = (x, z) => near.some(P => inside(P, x, z)), KEEP = /^(bike|loadbike|car|van|rickshaw|qingqi|pickup|hiace|truck|pole|polelamp|transformer|lamppost|flood|floodpole|bush|broadBush|roundBush|shrub|palmBox|shortPalm|kerbBlock|chowk|rail)$/;
  for (const [, J] of saved) for (const id in J) { const c = J[id]; c.p = c.p.filter(q => !out.has(q[0]));
    for (const q of c.p) for (const e of q[10]) { if (e[4] || !(e[8] > 5)) continue; const n = q[1].length / 2, k = (e[0] + 1) % n, a = [q[1][e[0] * 2] * CM, q[1][e[0] * 2 + 1] * CM], b = [q[1][k * 2] * CM, q[1][k * 2 + 1] * CM], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l > .3 && grown.hit(rect(a[0], a[1], (b[0] - a[0]) / l, (b[1] - a[1]) / l, 0, l, .02, e[8] * CM + .05), 0, 1, c => c.own === q[0])) { e[8] = 0; note('side wall without ledges now'); } }
    for (const q of c.p) { const m = ids.get(q[0]); if (!m) continue; const [p, { poly }] = m, was = q[1].length / 2, E = [], base = q[10], pts = poly.flatMap(v => v.map(cm)), at = (x, z) => { for (let i = 0; i < pts.length; i += 2) if (Math.abs(pts[i] - x) < 2 && Math.abs(pts[i + 1] - z) < 2) return i / 2; return -1; }, done = new Set(), len = poly.length;
      for (const e of base) { const i = at(q[1][e[0] * 2], q[1][e[0] * 2 + 1]), k = (e[0] + 1) % was, j = at(q[1][k * 2], q[1][k * 2 + 1]); if (i < 0 || j !== (i + 1) % len) continue; done.add(i); E.push([i, ...e.slice(1)]); }
      const f = mainOf(p); for (let i = 0; i < len; i++) { if (done.has(i)) continue; const a = poly[i], b = poly[(i + 1) % len], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz); if (l < .05) continue; const nx = -dz / l, nz = dx / l, mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2; let hide = 1e9; for (const t of [.06, .3, .5, .7, .94]) { const c = all.at(a[0] + dx * t + nx * .3, a[1] + dz * t + nz * .3, c => c.own !== p.id); hide = Math.min(hide, c ? c.top : -1e9); } const g = G.land(mx + nx * 1.5, mz + nz * 1.5); E.push([i, cm(g), Math.round((nx * f.nx + nz * f.nz) * 100), Math.round((f.d ?? 0) + 9), 0, cm(Math.max(0, Math.min(p.h, hide - g))), [0, 0], 0, 0, 0]); }
      q[1] = pts; q[10] = E.sort((a, b) => a[0] - b[0]); }
    const things = l => l.filter(i => KEEP.test(i[0]) || !before(i[1] * CM, i[3] * CM) || (note('thing before a house that went'), false)), folk = m => { const o = []; for (let i = 0; i < m.length; i += 9) if (!before(m[i + 1] * CM, m[i + 3] * CM)) o.push(...m.slice(i, i + 9)); else note('person before a house that went'); return o; };
    c.i = things(c.i); c.m = folk(c.m); if (c.n) { c.n[0] = things(c.n[0]); c.n[1] = folk(c.n[1]); } }
  for (const [f, J] of saved) writeFileSync(new URL(f, LIFE), JSON.stringify(J));
  console.log(JSON.stringify(report), 'gone', gone.length, gone.map(p => p.id).join(' '), '| pictured, no room', short.map(p => p.id).join(' '));
} else {
  const { city } = await import('./plan.mjs'), w = await city(); let bad = tell(murree(w), 'Murree Road', w) + tell(town, 'Town', w);
  const isb = ['scenery', 'loop-side', 'mosque'].flatMap(n => { const J = read('isb/' + n); return Array.isArray(J) ? J : Object.values(J).filter(Array.isArray).flat(); }).filter(r => Array.isArray(r) && Array.isArray(r[2])).flatMap(r => r[2]).filter(h => h.length > 6 && typeof h[5] === 'string'), thin = isb.filter(h => h[4] < LEAST * 100); console.log(`Islamabad: ${isb.length} houses, thin ${thin.length}, the least ${Math.min(...isb.map(h => h[4])) / 100} m`); bad += thin.length;
  console.log(bad ? 'THIN HOUSES ' + bad : 'NO THIN HOUSE'); process.exit(bad ? 1 : 0);
}
process.exit(0);
