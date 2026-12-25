// Writes public/map/backs.json: the real houses behind the ones of the map, out to 1000 m from Murree Road.
// Source: Microsoft building outlines in ../.pindi-data/bldgs/window.gz (see docs/MAP.md). Kept are only houses that a rider
// on the road can see over or between the others. One house = 8 bytes: x, z (half metres), width, depth (half metres),
// turn (half circle / 256), floors (guessed). Also the places of mosques and water towers.
//   node tools/map/backs.mjs [--data=../.pindi-data]
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { dice } from '../../src/city/mesh.js';
import { area, centre, inside, meet, tuck } from '../../src/city/claims.js';
const arg = Object.fromEntries(process.argv.slice(2).map(a => a.slice(2).split('='))), M = 'public/map/', read = f => JSON.parse(readFileSync(M + f)), t0 = Date.now();
const REACH = 1000, C = 4; // metres from the road, size of one square of the height picture
const xy = ([lon, lat]) => [(lon - 73.065) * 111320 * Math.cos(33.6 * Math.PI / 180), (33.6 - lat) * 110574];
const meta = read('terrain.json'), raw = readFileSync(M + 'height.bin'), n = meta.nx * meta.nz, land = new Float32Array(n), first = raw.readInt32LE(0);
for (let i = 0, h = 0; i < n; i++) { h = ((i % meta.nx ? h : 0) + raw[4 + i] + 256 * raw[4 + n + i]) & 65535; land[i] = (first + h) / 200; }
const ground = (x, z) => land[Math.max(0, Math.min(meta.nz - 1, Math.round((z - meta.z0) / meta.step))) * meta.nx + Math.max(0, Math.min(meta.nx - 1, Math.round((x - meta.x0) / meta.step)))];
const lines = read('route.json').lines.map(l => l.pts.filter(p => p[2] > -8900)), road = lines.flat();
// distance to the road, looked up in squares of 32 m
const R = 32, wide = Math.ceil(REACH / R), near = new Map(); for (const p of road) { const a = Math.round(p[0] / R), b = Math.round(p[2] / R); for (let i = -wide; i <= wide; i++) for (let j = -wide; j <= wide; j++) { const d = Math.hypot(i, j) * R, k = (a + i) * 1e5 + b + j; if (d < REACH && d < (near.get(k) ?? 1e9)) near.set(k, d); } }
const away = (x, z) => near.get(Math.round(x / R) * 1e5 + Math.round(z / R)) ?? 1e9;
// the houses of the map, and the squares they fill
const old = []; for (const f of readdirSync(M + 'chunks')) for (const b of read('chunks/' + f).buildings) old.push(b);
const X0 = Math.min(...road.map(p => p[0])) - REACH - 40, Z0 = Math.min(...road.map(p => p[2])) - REACH - 40, NX = Math.ceil((Math.max(...road.map(p => p[0])) + REACH + 40 - X0) / C), NZ = Math.ceil((Math.max(...road.map(p => p[2])) + REACH + 40 - Z0) / C);
const top = new Float32Array(NX * NZ).fill(-1e4), who = new Int32Array(NX * NZ).fill(-1);
const fill = (poly, h, id) => { const xs = poly.map(p => p[0]), zs = poly.map(p => p[1]); for (let i = Math.max(0, Math.floor((Math.min(...xs) - X0) / C)); i <= Math.min(NX - 1, (Math.max(...xs) - X0) / C); i++) for (let j = Math.max(0, Math.floor((Math.min(...zs) - Z0) / C)); j <= Math.min(NZ - 1, (Math.max(...zs) - Z0) / C); j++) { const k = j * NX + i; if (inside(poly, X0 + (i + .5) * C, Z0 + (j + .5) * C) && h > top[k]) { top[k] = h; who[k] = id; } } };
for (const b of old) { const m = centre(b.poly); fill(b.poly, ground(...m) + Math.max(3.2, b.dist < 75 ? Math.min(b.h * .6, 6) : b.h * .85), -2); } // what is guessed may turn out lower
/** smallest box round an outline: [x, z, width, depth, turn] */
function box(p) { let best = null; for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l < 1) continue; const c = (b[0] - a[0]) / l, s = (b[1] - a[1]) / l; let u0 = 1e9, u1 = -1e9, v0 = 1e9, v1 = -1e9; for (const [x, z] of p) { const u = x * c + z * s, v = z * c - x * s; u0 = Math.min(u0, u); u1 = Math.max(u1, u); v0 = Math.min(v0, v); v1 = Math.max(v1, v); } const A = (u1 - u0) * (v1 - v0); if (!best || A < best.A) { const u = (u0 + u1) / 2, v = (v0 + v1) / 2; best = { A, at: [u * c - v * s, v * c + u * s, u1 - u0, v1 - v0, Math.atan2(s, c)] }; } } return best; }
const corners = ([x, z, w, d, t]) => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => { const u = a * w / 2, v = b * d / 2; return [x + u * Math.cos(t) - v * Math.sin(t), z + v * Math.cos(t) + u * Math.sin(t)]; });
const all = [], add = q => { const m = away(q[0], q[1]); if (m > REACH || q[2] < 3.5 || q[3] < 3.5) return; const g = dice('back' + Math.round(q[0]) + '_' + Math.round(q[1])), A = q[2] * q[3], lv = A > 900 ? g.of([1, 1, 2, 3]) : A < 45 ? 1 : g.of([1, 2, 2, 2, 3, 3, 4]); all.push({ q, lv, seen: 0 }); };
for (const l of gunzipSync(readFileSync((arg.data ?? '../.pindi-data') + '/bldgs/window.gz')).toString().split('\n')) {
  if (!l) continue; const p = JSON.parse(l).slice(0, -1).map(xy), m = centre(p); if (away(...m) > REACH) continue;
  const i = Math.floor((m[0] - X0) / C), j = Math.floor((m[1] - Z0) / C); if (who[j * NX + i] === -2 || old.some(b => Math.abs(b.poly[0][0] - m[0]) < 90 && Math.abs(b.poly[0][1] - m[1]) < 90 && (inside(b.poly, ...m) || inside(p, ...centre(b.poly))))) continue; // stands in the map already
  const b = box(p); if (!b) continue; const A = Math.abs(area(p));
  if (Math.max(b.at[2], b.at[3]) < 26 || A / b.A > .82 && Math.max(b.at[2], b.at[3]) < 60) { add(b.at); continue; }
  // several houses in one outline: cut into plots of about 13 m along its long side
  const [x, z, w, d, t] = b.at, nu = Math.max(1, Math.round(w / 13)), nv = Math.max(1, Math.round(d / 13)); for (let u = 0; u < nu; u++) for (let v = 0; v < nv; v++) { const a = ((u + .5) / nu - .5) * w, c = ((v + .5) / nv - .5) * d, X = x + a * Math.cos(t) - c * Math.sin(t), Z = z + c * Math.cos(t) + a * Math.sin(t); if (inside(p, X, Z)) add([X, Z, w / nu, d / nv, t]); }
}
// boxes round crooked outlines can touch each other: make the later one smaller, or leave it out
{ const grid = new Map(), keep = []; for (const b of all) { let ok = false; for (const k of [1, .88, .76, .64]) { const q = [b.q[0], b.q[1], b.q[2] * k, b.q[3] * k, b.q[4]]; if (Math.min(q[2], q[3]) < 3.5) break; const c = corners(q), r = Math.hypot(q[2], q[3]) / 2, near = []; for (let i = Math.floor((q[0] - r) / 40); i <= (q[0] + r) / 40; i++) for (let j = Math.floor((q[1] - r) / 40); j <= (q[1] + r) / 40; j++) near.push(...grid.get(i + '_' + j) ?? []); if (near.some(o => meet(tuck(c, .3), o))) continue; b.q = q; for (let i = Math.floor((q[0] - r) / 40); i <= (q[0] + r) / 40; i++) for (let j = Math.floor((q[1] - r) / 40); j <= (q[1] + r) / 40; j++) (grid.get(i + '_' + j) ?? grid.set(i + '_' + j, []).get(i + '_' + j)).push(c); ok = true; break; } if (ok) keep.push(b); } all.length = 0; all.push(...keep); }
all.forEach((b, i) => fill(corners(b.q), ground(b.q[0], b.q[1]) + b.lv * 3.2 + .9, i));
// look round from the road, every 12 m, in 900 directions
for (const pts of lines) for (let k = 0; k < pts.length; k += 3) { const [x, y, z] = pts[k], eye = y + 1.5; for (let a = 0; a < 900; a++) { const c = Math.cos(a / 900 * 6.28318), s = Math.sin(a / 900 * 6.28318); let hi = -1; for (let d = 12; d < REACH; d += C) { const i = (x + c * d - X0) / C | 0, j = (z + s * d - Z0) / C | 0; if (i < 0 || j < 0 || i >= NX || j >= NZ) break; const h = top[j * NX + i]; if (h < -9e3) continue; const e = (h - eye) / d; if (e > hi + .0012) { const w = who[j * NX + i]; if (w >= 0) all[w].seen++; } if (e > hi) hi = e; } } }
const seen = all.filter(b => b.seen >= 3).sort((a, b) => a.q[1] - b.q[1] || a.q[0] - b.q[0]), buf = Buffer.alloc(seen.length * 8);
seen.forEach(({ q: [x, z, w, d, t], lv }, i) => { buf.writeInt16LE(Math.round(x * 2), i * 8); buf.writeInt16LE(Math.round(z * 2), i * 8 + 2); buf[i * 8 + 4] = Math.min(255, Math.floor(w * 2)); buf[i * 8 + 5] = Math.min(255, Math.floor(d * 2)); buf[i * 8 + 6] = Math.round(((t / Math.PI) % 1 + 1) % 1 * 256) & 255; buf[i * 8 + 7] = lv; });
// real mosques of the map (a minaret shows over the roofs) and water towers: one of the map, two seen from above in a picture of September 2025
const poi = JSON.parse(readFileSync((arg.data ?? '../.pindi-data') + '/osm/poi.json')).elements.map(e => ({ t: e.tags ?? {}, p: xy([e.lon ?? e.center?.lon, e.lat ?? e.center?.lat]) })).filter(e => Number.isFinite(e.p[0]) && away(...e.p) < 900 && away(...e.p) > 60).map(e => ({ t: e.t, p: e.p.map(Math.round) }));
const mosques = poi.filter(e => e.t.amenity === 'place_of_worship' && e.t.religion !== 'christian').map(e => e.p).sort((a, b) => a[1] - b[1] || a[0] - b[0]).filter((p, i, L) => !L.slice(0, i).some(q => Math.hypot(p[0] - q[0], p[1] - q[1]) < 45)), towers = [...poi.filter(e => e.t.man_made === 'water_tower').map(e => e.p), [1008, -5282], [1545, -5646]];
// pieces of the map without far houses, down to Faizabad: the game gives them none of its own either, or each would be one more thing to draw
const bare = readdirSync(M + 'chunks').filter(f => +f.split('_')[1].replace('.json', '') > -36 && !read('chunks/' + f).buildings.some(b => b.dist >= 75)).map(f => f.replace('.json', ''));
writeFileSync(M + 'backs.json', JSON.stringify({ n: seen.length, step: .5, bare, mosques, towers, b: buf.toString('base64') }));
console.log(`${mosques.length} mosques, ${towers.length} water towers, ${all.length} houses within ${REACH} m, ${seen.length} can be seen from the road, ${(seen.length * 8 / 1024).toFixed(0)} KB, ${Date.now() - t0} ms`);
