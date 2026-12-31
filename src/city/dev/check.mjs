// Fails when anything in the city overlaps anything else, in any cell. Does not trust the placement grid: it
// draws every building, thing, wire and tree and tests the real corner points.
//   pq cpu node src/city/dev/check.mjs            everything, about a minute
//   node src/city/dev/check.mjs --part=2/4 one part, --show lists every fault, --north=230-1240 only the blocks beside that stretch
// Reuse a passed run with the same inputs and options. Add --all or --full to run it again.
import { drafts } from './drafts.mjs';
import { report, distances } from '../../../tools/checks/blocks.mjs';
import { group, split } from '../../../tools/checks/split.mjs';
import { check, readInput as readFileSync } from '../../../tools/checks/finished.mjs';
import { cellChecks } from './cell-check.mjs';
import { root, loadCity } from './city-inputs.mjs';
if (import.meta.main || group) {
const { log, finish } = check(import.meta.url, ['src/city/dev/cell-check.mjs', 'src/city/dev/city-inputs.mjs', 'src/city/dev/drafts.mjs', 'src/city/known.js', 'tools/checks/blocks.mjs', 'tools/checks/split.mjs'], !!group);
const arg = Object.fromEntries(process.argv.slice(2).map(a => a.slice(2).split('=')).map(([k, v]) => [k, v ?? '1']));
arg.part ??= '1/1'; // one process, one core: the computer is shared. --part=2/4 does a quarter
const failed = await checkCity(await loadCity(), arg, log);
finish(!failed);
process.exit(failed ? 1 : 0);
}

export async function checkCity(city, arg, log, shared = false) {
(await import('../isb.js')).outline.on = true; // small plants have no corner points of their own
const { w } = city, { landmarkChecks } = await import('./placetest.mjs'), testPlace = landmarkChecks(city), { cables } = await import('../roadside.js'), { claims, net, route, signs, env, drawItem, drawPlot, drawSides, Mesh, FOOT } = w, { TREE } = await import('../layout.js'), { treeGeometry, forms } = await import('../tree-shapes.js'), { KINDS } = await import('../foliage.js'), { PLACES } = await import('../places.js'), { Net } = await import('../../core/ground/net.js');
// the people of the lake stops: seated ones belong on their bench, one behind the stall, two in the pavilion. Only at their own places.
const { placeStops, FOLK } = await import('../../look/lake/plan.js'), folk = placeStops(JSON.parse(readFileSync(new URL('map/stops.json', root)))).flatMap(s => FOLK[s.id].map(f => ({ at: s.at(f[1], f[2]), ok: f[6] ? /^lake bench/ : /^lake (stall|pavilion)$/ }))), meant = (x, z, tag) => folk.some(f => f.ok.test(tag) && Math.hypot(f.at[0] - x, f.at[1] - z) < .02);
const stretch = arg.north?.split('-').map(Number), selected = new Map();
function onStretch(id) {
  if (!stretch) return true;
  if (!selected.has(id)) {
    const [a, b] = stretch, [i, j] = id.split('_').map(v => (+v + .5) * 64);
    const q = route.north.nearest(i, j);
    selected.set(id, q.d < 110 && q.s > a - 40 && q.s < b + 40);
  }
  return selected.get(id);
}
const [part, parts] = arg.part.split('/').map(Number);
const where = (x, z) => { let b = null; for (const Q of [route.north, route.south]) { const n = Q.nearest(x, z); if (!b || n.d < b.d) b = { ...n, t: Q.tag }; } return `${b.t} s ${b.s} (${x.toFixed(1)}, ${z.toFixed(1)})`; };
const inside = (p, x, z) => { let c = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i][1] > z) !== (p[j][1] > z) && x < (p[j][0] - p[i][0]) * (z - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) c = !c; return c; };
/** how deep a point is inside an outline, minus = outside by that much */
const deep = (p, x, z) => {
  let d = 1e9;
  for (let i = 0; i < p.length; i++) {
    const a = p[i], b = p[(i + 1) % p.length], dx = b[0] - a[0], dz = b[1] - a[1];
    const t = Math.min(1, Math.max(0, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1)));
    const u = x - a[0] - dx * t, v = z - a[1] - dz * t;
    // Neither component can exceed the distance to this edge.
    if (Math.abs(u) > d || Math.abs(v) > d) continue;
    d = Math.min(d, Math.hypot(u, v));
  }
  return inside(p, x, z) ? d : -d;
};
const lowOnes = new Set(w.plots.filter(p => p.low).map(p => p.id)), G = 8, square = (i, j) => Math.abs(i) < 32768 && Math.abs(j) < 32768 ? i * 65536 + j : i + '_' + j,
  key = (x, z) => square(Math.floor(x / G), Math.floor(z / G)), grid = new Map(); for (const c of claims.all) { if (c.tag === 'walk room') continue; let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const p of c.poly) { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); z0 = Math.min(z0, p[1]); z1 = Math.max(z1, p[1]); } c.box = [x0, z0, x1, z1]; if (c.tag === 'plot') c.top = c.y1 - (lowOnes.has(c.own) ? .9 : 5.5); for (let i = Math.floor(x0 / G); i <= Math.floor(x1 / G); i++) for (let j = Math.floor(z0 / G); j <= Math.floor(z1 / G); j++) { const k = square(i, j); (grid.get(k) ?? grid.set(k, []).get(k)).push(c); } }
const SOLID = /^(plot|back|landmark|metro|crown|trunk|walk|pole|transformer)/;
const depth = distances(deep);
const { count, faults, fault, measure, combine } = report({ plots: 0, things: 0, people: 0, trees: 0, wires: 0, points: 0, walkers: 0 });
/** is a drawn point inside something it does not belong to? */
const poke = (x, y, z, own, tol, what, skip, extra) => { count.points++; for (const c of nearby(key(x, z)) ?? []) { if (c.own === own && own != null || y <= c.y0 + tol || y >= (c.top ?? c.y1) - tol) continue; if (what === 'building' && c.tag === 'wire') continue; if (x < c.box[0] || x > c.box[2] || z < c.box[1] || z > c.box[3] || skip?.(c)) continue; if (deep(c.poly, x, z) > tol) { fault(`${what} in ${c.tag}`, `${own}${extra?.() ?? ''} in ${c.own}, ${deep(c.poly, x, z).toFixed(2)} m, space ${c.y0.toFixed(1)}..${c.y1.toFixed(1)}, at ${where(x, z)} y ${y.toFixed(1)}`); return true; } } return false; };

// Every object is drawn in isolation. Reuse the vertex and index storage only.
// Reset all counters, groups and signs before the next draw.
const scratch = new Mesh(16384);
function emptyMesh() {
  scratch.n = scratch.t = scratch.quiet = scratch.small = scratch.off = 0;
  scratch.soft.length = scratch.tiny.length = scratch.lights.length = 0;
  scratch.ids.clear();
  return scratch;
}

// 1. two claimed spaces that share room, tested corner by corner and by crossing edges
const cross = (a, b, c, d) => { const s = (p, q, r) => (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]); return s(a, b, c) * s(a, b, d) < -1e-3 && s(c, d, a) * s(c, d, b) < -1e-3; }, pull = p => { const m = [p.reduce((s, q) => s + q[0], 0) / p.length, p.reduce((s, q) => s + q[1], 0) / p.length]; return p.map(q => { const l = Math.hypot(q[0] - m[0], q[1] - m[1]) || 1, k = Math.max(0, 1 - .09 / l); return [m[0] + (q[0] - m[0]) * k, m[1] + (q[1] - m[1]) * k]; }); };
const outlines = new WeakMap();
function outline(c) {
  if (!outlines.has(c)) outlines.set(c, pull(c.poly));
  return outlines.get(c);
}
const beside = (a, b) => a.tag === 'landmark room' && (b.tag === 'landmark' || b.tag.startsWith('metro')); // free ground keeps the city out, not a measured neighbour
const onOwn = (x, z) => (w.spots ?? []).some(l => l.people.some(q => Math.hypot(l.x + l.rx * q.u + l.nx * q.d - x, l.z + l.rz * q.u + l.nz * q.d - z) < .05)); // a person that a landmark puts on the street it paves
const mine = c => c.n % parts === part - 1 && (!arg.north || onStretch(Math.floor(c.poly[0][0] / 64) + '_' + Math.floor(c.poly[0][1] / 64))), wired = /^(wire|pole|transformer)$/; if (!group) for (const c of claims.all) { if (!mine(c) || c.tag === 'walk room' || c.tag.startsWith('metro') || c.tag === 'retaining wall') continue; const A = outline(c), seen = new Set([c]); for (let i = Math.floor(c.box[0] / G); i <= Math.floor(c.box[2] / G); i++) for (let j = Math.floor(c.box[1] / G); j <= Math.floor(c.box[3] / G); j++) for (const o of grid.get(square(i, j)) ?? []) { if (seen.has(o) || o.box[0] > c.box[2] + .001 || o.box[2] < c.box[0] - .001 ||
    o.box[1] > c.box[3] + .001 || o.box[3] < c.box[1] - .001) continue; seen.add(o); if (o.n < c.n && !o.tag.startsWith('metro') || o.own != null && o.own === c.own || c.y1 <= (c.tag === 'landmark' ? o.low ?? o.y0 : o.y0) + .02 || o.y1 <= c.y0 + .02 || /walk|room/.test(c.tag) && /walk|room/.test(o.tag) || beside(c, o) || beside(o, c) || wired.test(c.tag) && wired.test(o.tag) || (c.own === 'web' && /front|lean/.test(o.tag) || o.own === 'web' && /front|lean/.test(c.tag)) || c.to && c.to === o.own || o.to && o.to === c.own || c.from && c.from === o.own || o.from && o.from === c.own || /front|wall|blade/.test(c.tag + o.tag) && /walk/.test(c.tag + o.tag) || o.tag === 'lane' && /^(car|van|rickshaw)$/.test(c.tag) && c.own.includes('lane') || c.tag === 'lane' && /^(car|van|rickshaw)$/.test(o.tag) && o.own.includes('lane') || c.tag === 'lane' && o.tag === 'lane') continue; const B = outline(o); let hit = A.some(p => inside(B, ...p)) || B.some(p => inside(A, ...p)); if (!hit) for (let a = 0; a < A.length && !hit; a++) for (let b = 0; b < B.length && !hit; b++) hit = cross(A[a], A[(a + 1) % A.length], B[b], B[(b + 1) % B.length]); if (hit) fault(`space: ${[c.tag, o.tag].sort().join(' + ')}`, `${c.own} / ${o.own} at ${where(...c.poly[0])}`); } }

const spotOf = (p, M, i, x, z) => (() => { let b = null; p.E.forEach((e, k) => { const u = (x - e.a[0]) * e.rx + (z - e.a[1]) * e.rz, q = (x - e.a[0]) * e.nx + (z - e.a[1]) * e.nz; if (q > 0 && u > -3 && u < e.len + 3 && (!b || q < b.q)) b = { q, t: `wall ${k}${e.street ? ' street' : ''} u ${u.toFixed(2)} of ${e.len.toFixed(1)} d ${q.toFixed(2)}, dg ${e.dg} du ${e.du} ds ${e.ds} hide ${e.hide.toFixed(1)}, layer ${M.aux[i * 4]}` }; }); return b?.t; })();
const ofOwner = new Map(); for (const q of claims.all) if (q.own != null) (ofOwner.get(q.own) ?? ofOwner.set(q.own, []).get(q.own)).push(q);
// Some owners claim hundreds of separate spaces. Index their polygons once.
// The extra centimetre keeps the full 8 cm margin across grid boundaries.
// Include walk rooms too, even though the collision grid leaves them out.
const regions = new Map();
function contains(owner) {
  if (regions.has(owner)) return regions.get(owner);
  const all = ofOwner.get(owner) ?? [], index = new Map();
  let useGrid = all.length > 8;
  if (useGrid) for (const q of all) {
    let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
    for (const [x, z] of q.poly) {
      x0 = Math.min(x0, x); x1 = Math.max(x1, x);
      z0 = Math.min(z0, z); z1 = Math.max(z1, z);
    }
    if (!Number.isFinite(x0 + x1 + z0 + z1) || Math.max(x1 - x0, z1 - z0) > 512) {
      useGrid = false;
      break;
    }
    for (let i = Math.floor((x0 - .09) / G); i <= Math.floor((x1 + .09) / G); i++) {
      for (let j = Math.floor((z0 - .09) / G); j <= Math.floor((z1 + .09) / G); j++) {
        const k = square(i, j);
        if (!index.has(k)) index.set(k, []);
        index.get(k).push(q);
      }
    }
  }
  const fits = (x, z) => {
    const list = useGrid ? index.get(key(x, z)) : all;
    if (list) for (const q of list) if (inside(q.poly, x, z) || depth(q.poly, x, z) > -.08) return true;
    return false;
  };
  regions.set(owner, fits);
  return fits;
}
const backOf = (c, b, e) => { count.back = (count.back ?? 0) + 1; const M = emptyMesh(); drawSides(M, { ...c, back: [b] }, 0, { ...e, net }); if (b.own === 'soil' || b.own === 'track') { for (let i = 0; i < M.n; i++) { const x = M.pos[i * 3], z = M.pos[i * 3 + 2], r = net.near(x, z); if (r && r.e < .05 && Math.abs(r.y - M.pos[i * 3 + 1]) < 1.5) return fault('back: dust on a road', where(x, z)); } return; } if (!b.own) return fault('back: no owner', JSON.stringify(b).slice(0, 120)); const fits = contains(b.own); for (let i = 0; i < M.n; i++) { const x = M.pos[i * 3], y = M.pos[i * 3 + 1], z = M.pos[i * 3 + 2]; if (poke(x, y, z, b.own, .06, 'back')) return; if (!fits(x, z)) return fault('back: outside its space', `${b.own} at ${where(x, z)}`); const r = net.near(x, z); if (r && r.e < .1 && Math.abs(r.y - y) < 3) return fault('back: in a road', `${b.own} at ${where(x, z)}`); } };
const { cell, nearby } = cellChecks(grid, ofOwner, w.spots);
if (!group) {
  const rows = [];
  let k = 0;
  for (const [id, list] of Object.entries(w.behind ?? {})) {
    const selected = list.filter(b => b.k && k++ % parts === part - 1);
    if (selected.length) rows.push(cell('behind-' + id + '-' + arg.part, { back: selected }, () => measure(() => {
      for (const b of selected) backOf({}, b, env(b.z));
    })));
  }
  combine(rows);
}
const ids = [...w.cells.keys()].sort().filter((id, i) => i % parts === part - 1 && onStretch(id));
combine(await split(import.meta.url, 'city', ids, id => cell(id, w.cells.get(id), () => measure(() => {
  const c = w.cells.get(id), e = env(+id.split('_')[1] * 64 + 32);
  // 2. every corner point of every building
  for (const p of c.plots) { count.plots++; const M = emptyMesh(); drawPlot(M, p, { ...e, zone: p.zone }, 0); for (let i = 0; i < M.n; i++) { const x = M.pos[i * 3], y = M.pos[i * 3 + 1], z = M.pos[i * 3 + 2], d = depth(p.poly, x, z); if (!Number.isFinite(x + y + z)) { fault('broken point', p.id); break; } if (d < .15 && y > p.base + .1 && poke(x, y, z, p.id, .12, 'building', null, () => ' [' + spotOf(p, M, i, x, z) + ']')) break; if (d < -.12 && y > Math.max(p.base, net.land(x, z)) + .4) { let ok = false; for (const q of nearby(key(x, z)) ?? []) if (q.own === p.id && q.tag !== 'plot' && y > q.y0 - .15 && y < q.y1 + 2 && deep(q.poly, x, z) > -.1) { ok = true; break; } if (!ok) { fault(`part outside, ${y - p.base > p.h - .5 ? 'roof' : y - p.base > 3.4 ? 'upper' : 'low'}`, `${p.id} at ${where(x, z)} y ${(y - p.base).toFixed(1)} of ${p.h.toFixed(1)}, ${(-d).toFixed(2)} m out, ` + spotOf(p, M, i, x, z)); break; } } }
    for (const q of p.poly) { const r = net.near(q[0], q[1]); if (r && r.e < .2 && Math.abs(r.y - p.base) < 4) { fault('building in a road', `${p.id} at ${where(...q)}`); break; } } }
  // 3. every loose thing stays inside its own box, off the roads
  for (const it of c.items) { count.things++; const M = emptyMesh(), f = FOOT[it.t]; if (!f) { fault('thing without a size', it.t); continue; } drawItem(M, it, 0, signs); let out = null; for (let i = 0; i < M.n && !out; i++) { const x = M.pos[i * 3] - it.x, y = M.pos[i * 3 + 1] - it.y, z = M.pos[i * 3 + 2] - it.z, u = x * it.rx + z * it.rz, d = -x * it.rz + z * it.rx, k = Math.max(f[0] - u, u - f[1], f[2] - d, d - f[3], y - f[4]); if (k > .06 && !(y > (it.t === 'pole' ? 5.75 : 6.4) && /pole|transformer/.test(it.t))) out = `${it.t} ${k.toFixed(2)} m out: u ${u.toFixed(2)} d ${d.toFixed(2)} y ${y.toFixed(2)}`; } for (let a = 0; a <= 4 && !out; a++) for (let b = 0; b <= 4 && !out; b++) { const u = f[0] + (f[1] - f[0]) * a / 4, d = f[2] + (f[3] - f[2]) * b / 4, x = it.x + it.rx * u - it.rz * d, z = it.z + it.rz * u + it.rx * d, r = net.near(x, z); if (r && r.e < .1 && Math.abs(r.y - it.y) < 3) out = `${it.t} in a road at ${where(it.x, it.z)}`; } if (out) fault('thing: ' + out.split(' ')[0] + (out.includes('road') ? ' in a road' : ' larger than its box'), out); }
  // 3b. what stands behind the front row: inside its own space, in nobody else's, off the roads
  for (const b of c.back ?? []) backOf(c, b, e);
  // 4. people: none in another, in a thing, in a wall or in a lane
  for (let i = 0; i < c.people.length; i += 9) { count.people++; const [, x, y, z] = c.people.slice(i, i + 4), pose = c.people[i + 5], r = net.near(x, z); if (r && r.e < .25 && Math.abs(r.y - y) < 3 && !(!r.r?.route && onOwn(x, z))) fault('person in a road', where(x, z)); const me = (nearby(key(x, z)) ?? []).filter(q => q.tag === 'person' && Math.hypot((q.box[0] + q.box[2]) / 2 - x, (q.box[1] + q.box[3]) / 2 - z) < .01)[0]; for (const q of nearby(key(x, z)) ?? []) { if (q === me || q.y1 < y + .1 || q.y0 > y + 1.7) continue; if (q.own !== me?.own && deep(q.poly, x, z) > -.2 && !/walk/.test(q.tag) && !meant(x, z, q.tag)) fault('person in ' + q.tag, where(x, z)); if (q.tag === 'person' && Math.hypot((q.box[0] + q.box[2]) / 2 - x, (q.box[1] + q.box[3]) / 2 - z) < .42) fault('two people in one place', where(x, z)); } void pose; }
  // 5. trees: size of the real shape against the claimed one
  for (let i = 0; i < c.trees.length; i += 7) { count.trees++; const [k, x, , z, s] = c.trees.slice(i, i + 5), r = net.near(x, z); if (r && r.e < TREE[k][0] * s + .1) fault('tree in a road', where(x, z)); }
  // 6. wires: points along the drawn cable. A wire may touch the house at its end; one of a bundle from house to house also at its beginning
  const end = (q, x, z) => Math.min(Math.hypot(x - q.to[0], z - q.to[2]), q.a?.t === 'eye' ? Math.hypot(x - q.a.x, z - q.a.z) : 1e9);
  for (const q of c.wires) { count.wires++; const M = emptyMesh(), one = { plots: [], items: [], floor: [], wires: [q] }; cables(M, one); for (let i = 0; i < M.n; i += 3) if (poke(M.pos[i * 3], M.pos[i * 3 + 1], M.pos[i * 3 + 2], null, .16, 'wire', o => /wire|pole|transformer|person/.test(o.tag) || q.walls && /front|lean/.test(o.tag) /* what really hangs there: tools/map/town/wire_ends.mjs */ || q.own && o.own === q.own || q.k !== 'tower' && q.to && o.tag === 'plot' && end(q, M.pos[i * 3], M.pos[i * 3 + 2]) < .8 || q.k !== 'tower' && q.to && /front|wall/.test(o.tag) && end(q, M.pos[i * 3], M.pos[i * 3 + 2]) < 2.6)) break; }
})), !shared && ids.length > 100));
// the near and the medium form of a building must be the same building: the same signs in the same places
{ const { Frame } = await import('../mesh.js'), old = Frame.prototype.picture; let list = null; Frame.prototype.picture = function (u0, u1, v0, v1, d, r, ...a) { if (list && !this.m.off) list.push([u0, v0].map(q => q.toFixed(2)) + ':' + r[0] + ':' + r[1]); return old.call(this, u0, u1, v0, v1, d, r, ...a); };
  let k = 0; for (const [id, c] of w.cells) for (const p of c.plots) { if (k++ % parts !== part - 1 || !onStretch(id)) continue; const [a, b] = cell('sign-' + p.id, p, () => [0, 1].map(lod => { const q = { ...p, E: p.E.map(e => ({ ...e, spare: undefined })) }; q.main = q.E[p.E.indexOf(p.main)]; list = []; drawPlot(emptyMesh(), q, { ...env(p.E[0].a[1]), zone: p.zone }, lod); return list.sort().join('|'); })); if (a !== b) fault('building changes with the distance', p.id + ' ' + where(...p.E[0].a)); } list = null; Frame.prototype.picture = old; }
// the goods inside a shop follow the name on its board, by its place in the list
if (part === 1) { const { WARES } = await import('../wares.js'), { EVERYDAY } = await import('./sign-names.js'); for (const [g, l] of Object.entries(EVERYDAY)) if (l.map(n => n[0]).join() !== Object.keys(WARES[g] ?? {}).join()) fault('wares.js and sign-names.js differ', g); }
// what a walker must pass at half a metre: poles and everything that stands loose on the pavement
const LOOSE = /^(pole|transformer|crates|board|bike|car|van|rickshaw|coach|cart|fruit|juice|tikka|chai|tyres|drum|bricks|sacks|plants|dustbin|cooler|bench|barber|cobbler|bollard|shelter)$/;
// 7. the way of every walker, and the shapes of the trees
if (part === 1) { const { text, saved } = await import('./known.mjs'); if (!drafts && text(w, route) !== saved()) fault('known.js is out of date', 'run: node src/city/dev/known.mjs'); }
if (part === 1) { const models = ['landmarks', 'faizabad'].map(f => readFileSync(new URL(`../../models/${f}.js`, import.meta.url), 'utf8')).join('\n'); for (const id of Object.keys(PLACES)) { if ((w.spots ?? []).some(l => l.replaces.includes(id))) continue; if (!w.landmarks.some(l => l.id === id)) fault('landmark without a place', id); if (id === 'clock' ? ![...w.cells.values()].some(c => c.items.some(i => i.t === 'clock')) : !new RegExp('\\b' + id + ': ?entry').test(models)) fault('landmark that nothing draws', id); } let odd = 0; for (const Q of [route.north, route.south]) for (let s = 0; s < Q.length; s += 9.7) { const p = Q.at(s, {}); for (const o of [-21, -9, 3, 13]) { const x = p.x + p.rx * o, z = p.z + p.rz * o, a = Net.prototype.near.call(net, x, z), b = net.near(x, z); if (Math.abs((a?.e ?? 0) - (b?.e ?? 0)) > 1e-6) odd++; } } if (odd) fault('roads.js differs from Net.near', odd + ' places: src/core/ground/net.js has changed'); const T = {}; TREE.forEach((t, k) => { for (let v = 0; v < forms(k); v++) for (const near of (KINDS[w.SPECIES[k]] ? [true, false, 2] : [true])) { const g = treeGeometry(k, near, v); let r = 0, low = 9; for (let i = 0; i < g.pos.length; i += 3) { const q = Math.hypot(g.pos[i], g.pos[i + 2]); if (g.leafy ? g.uv[i / 3 * 2] < .75 : g.aux[i / 3 * 4] === 21) { r = Math.max(r, q); low = Math.min(low, g.pos[i + 1]); } } if (r > t[1] + .12 || g.box[4] > t[3] + .05 || low < t[2] - .1) fault('tree larger than its box', `${w.SPECIES[k]} r ${r.toFixed(2)} low ${low.toFixed(2)} high ${g.box[4].toFixed(2)}, box ${t.join(' ')}`); } }); void T;
  for (const l of w.walks) for (let s = l.s0; s <= l.s1; s += 1) for (const o of [.66, 1.54]) { count.walkers++; const p = route[l.side].at(s, {}), k = p.w / 2 + o, x = p.x - p.rx * k, z = p.z - p.rz * k; for (const q of nearby(key(x, z)) ?? []) if (q.tag !== 'walk' && q.tag !== 'landmark room' && q.y0 < p.y + 1.9 && q.y1 > p.y + .3 && deep(q.poly, x, z) > (LOOSE.test(q.tag) ? -.5 : -.08)) fault('walker meets ' + q.tag, where(x, z) + ` y ${p.y.toFixed(1)} space ${q.y0.toFixed(1)}..${q.y1.toFixed(1)} lane ${o} deep ${deep(q.poly, x, z).toFixed(2)}`); const r = net.near(x, z); if (r && r.e < .3 && Math.abs(r.y - p.y) < 2) fault('walker in a road', where(x, z)); }
  for (const l of w.spots ?? []) for (const t of testPlace(l).faults) fault('new landmark', l.id + ': ' + t);
  for (const l of w.landmarks) { const [a, b] = PLACES[l.id]; for (const q of l.poly) { const r = net.near(...q); if (r && r.e < 0 && Math.abs(r.y - l.y) < 4) fault('landmark in a road', l.id + ' ' + where(...q)); } void a; void b; } }
if (part === 1 && w.lost?.length) log('real shops with no front near them:', w.lost.map(s => `${s.name} (${s.side} ${s.s})`).join(', '));
let sum = 0; for (const [k, v] of [...faults].sort((a, b) => b[1].length - a[1].length)) { sum += v.length; log(`  ${v.length} x ${k}`); for (const t of v.slice(0, arg.show ? 99 : 2)) log('      ' + t); }
log(`part ${arg.part}:`, sum, 'faults in', JSON.stringify(count)); log(sum ? 'FAULTS FOUND' : 'NO OVERLAP IN ANY CELL'); return sum;
}
