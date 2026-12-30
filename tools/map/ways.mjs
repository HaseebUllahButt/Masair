// The second ways of the ride: real roads beside or below the main one, from a fork to a merge.
// Reads route.json, terrain and metro.json, writes route.json ("ways") and moves the Metro columns that would stand on a way.
//   node tools/map/ways.mjs            write
//   node tools/map/ways.mjs --check    only measure: room to houses and columns, slopes, gaps
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { buildRoute } from '../../src/core/route.js';
import { unpack, withHeight } from '../../src/core/maps.js';
const J = f => JSON.parse(readFileSync('public/map/' + f)), check = process.argv.includes('--check');
const file = J('route.json'), route = buildRoute({ lines: file.lines }), metro = J('metro.json');
const meta = J('terrain.json'), bin = readFileSync('public/map/height.bin'), T = withHeight({ ...meta, fine: [], data: unpack(meta, bin.buffer.slice(bin.byteOffset, bin.byteOffset + bin.length)) });
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

// Each row: metres along the main road, gap from its left edge to the way (below 0: they share the asphalt), width, lanes.
// The line follows OpenStreetMap ways 230837985 and 264419810. Widths are read from Google pictures of 2026 (three lanes at the
// crossing) and cut to the room between the drawn ramp, the houses and the Metro columns.
const WAYS = [
  { id: 'chandni-n', name: 'Chandni Chowk', dir: 'north', replaces: ['230837985'], nose: [4626, 5284], rows: [
    [4560, -3.3, 3.3, 1], [4626, .55, 4.3, 1], [4644, .7, 4.4, 1], [4680, 1.9, 6.6, 2], [4720, 2.4, 9, 3], [4942, 2.4, 9, 3], [4984, 1.9, 6.6, 2], [5080, 1.9, 6.6, 2], [5098, 1.7, 6.0, 2], [5130, 1.9, 6.6, 2], [5235, 1.8, 6.6, 2], [5268, 1.0, 5.2, 1], [5284, .55, 4.4, 1], [5350, -3.4, 3.4, 1]] },
  { id: 'chandni-s', name: 'Chandni Chowk', dir: 'south', replaces: ['264419810', '230847131'], nose: [16258, 16916], rows: [
    [16192, -3.4, 3.4, 1], [16258, .55, 4.4, 1], [16300, 1.4, 5.6, 2], [16340, 1.1, 5.4, 2], [16440, 1.1, 5.4, 2], [16480, 1.6, 6.6, 2], [16516, 1.9, 7.4, 2], [16560, 2.4, 9, 3], [16740, 2.4, 9, 3], [16790, 2.0, 7.2, 2], [16845, 1.5, 6, 2], [16868, .95, 4.7, 1], [16916, .5, 4.1, 1], [16986, -3.2, 3.2, 1]] },
  // OpenStreetMap ways 192219200 and 318323101. Pictures of May 2026 at north 6370 and 6440: about three files of traffic right beside the ramp wall. North of the crossing the map's service road leaves 7.2 m
  { id: 'sixth-n', name: 'Sixth Road', dir: 'north', replaces: ['192219200'], nose: [5998, 6550], rows: [
    [5932, -3.3, 3.3, 1], [5998, .55, 4.3, 1], [6016, .8, 4.6, 1], [6064, 1.7, 6.6, 2], [6110, 1.9, 9, 3], [6262, 1.9, 9, 3], [6340, 1.3, 7.2, 2], [6440, 1.3, 7.2, 2], [6486, 1.3, 6.4, 2], [6530, 1.0, 5.2, 1], [6550, .55, 4.4, 1], [6616, -3.4, 3.4, 1]] },
  // Committee Chowk: the street beside the open cut, OpenStreetMap ways 230837989 and 230837988. Street View of August 2026: two lanes, a grey ledge and the back of the tiled wall on
  // the right, shops and motorbikes on the left. At south 18700 a house leaves 5.5 m.
  { id: 'committee-n', name: 'Committee Chowk', lift: .01, dir: 'north', replaces: ['230837989'], nose: [2652, 3118], rows: [
    [2588, -3.3, 3.3, 1], [2652, .4, 4.3, 1], [2664, .6, 4.3, 1], [2694, .6, 4.4, 1], [2722, .95, 6.2, 2], [2842, .95, 6.2, 2], [2862, .95, 6.8, 2], [2912, .95, 6.8, 2], [2940, .95, 6.2, 2], [3074, .95, 6.2, 2], [3104, .65, 4.7, 1], [3118, .4, 4.4, 1], [3182, -3.4, 3.4, 1]] },
  { id: 'committee-s', name: 'Committee Chowk', lift: .01, dir: 'south', replaces: ['230837988'], nose: [18436, 18852], rows: [
    [18370, -3.4, 3.4, 1], [18436, .4, 4.4, 1], [18448, .6, 4.4, 1], [18462, .6, 4.5, 1], [18490, .95, 5.8, 2], [18508, .95, 5.8, 2], [18520, .85, 5.4, 2], [18594, .85, 5.4, 2], [18616, .9, 5.9, 2], [18672, .95, 6.0, 2], [18698, .55, 4.35, 1], [18718, .55, 4.35, 1], [18742, .95, 6.0, 2], [18806, .95, 6.0, 2], [18838, .65, 4.6, 1], [18852, .4, 4.1, 1], [18918, -3.2, 3.2, 1]] },
  { id: 'sixth-s', name: 'Sixth Road', dir: 'south', replaces: ['318323101'], nose: [14996, 15548], rows: [
    [14930, -3.4, 3.4, 1], [14996, .55, 4.4, 1], [15034, .95, 5.4, 2], [15470, .95, 5.4, 2], [15500, .95, 5, 1], [15524, .85, 4.5, 1], [15548, .5, 4.1, 1], [15614, -3.2, 3.2, 1]] },
];
// Short roads below the deck from one way to the other, where people turn round. Seen on Google's 2026 picture south of the crossing.
const NARROW = { '230837991-0': 3.4 }; // a one-way side street at Committee Chowk: a Metro column stands between it and the new road
const LINKS = [{ id: 'chandni-turn', from: 'chandni-n', to: 'chandni-s', s: 4840, w: 10 },
  { id: 'sixth-turn', from: 'sixth-n', to: 'sixth-s', s: 6222, w: 8 }]; // OpenStreetMap way 1302809174
const at = (rows, s) => { let i = 0; while (i < rows.length - 2 && s > rows[i + 1][0]) i++; const a = rows[i], b = rows[i + 1], t = smooth(a[0], b[0], s); return { gap: a[1] + (b[1] - a[1]) * t, w: a[2] + (b[2] - a[2]) * t, lanes: s < (a[0] + b[0]) / 2 ? a[3] : b[3] }; };

const ways = WAYS.map(d => {
  const P = route[d.dir], s0 = d.rows[0][0], s1 = d.rows.at(-1)[0], raw = [];
  for (let s = s0; s <= s1; s += 2) {
    const p = P.at(s, {}), q = at(d.rows, s), lat = -(p.w / 2 + q.gap + q.w / 2), x = p.x + p.rx * lat, z = p.z + p.rz * lat, land = T.height(x, z);
    // the way leaves the ramp at its height, then comes down to the street within 50 m
    const low = smooth(d.nose[0] - 14, d.nose[0] + 48, s) * (1 - smooth(d.nose[1] - 48, d.nose[1] + 14, s)); raw.push({ s, x, z, y: p.y, land, low, ...q });
  }
  const g = raw.map(r => r.land); for (let i = 0; i < raw.length; i++) { let a = 0, n = 0; for (let k = -12; k <= 12; k++) { const j = i + k; if (j < 0 || j >= g.length) continue; const w = Math.exp(-k * k / 60); a += g[j] * w; n += w; } raw[i].y += (a / n + (d.lift ?? .06) - raw[i].y) * raw[i].low; }
  const r2 = v => Math.round(v * 100) / 100, pts = raw.filter((_, i) => i % 2 === 0 || i === raw.length - 1).map(r => [r2(r.x), r2(r.y), r2(r.z), r2(r.w), r.lanes, 'road']);
  return { id: d.id, name: d.name, dir: d.dir, from: s0, to: s1, nose: d.nose, replaces: d.replaces, pts };
});

let moved = 0;
const links = LINKS.map(l => { const b = buildRoute({ lines: file.lines, ways }).ways, A = b.find(w => w.id === l.from), B = b.find(w => w.id === l.to), m = route[A.dir].at(l.s, {}), p = A.path.at(A.path.nearest(m.x, m.z).s, {}), n = B.path.nearest(p.x + p.rx * 34, p.z + p.rz * 34), q = B.path.at(n.s, {}), r = v => Math.round(v * 100) / 100;
  // it starts and ends in the lane beside the island, so that no asphalt lies twice
  const a = [p.x + p.rx * (p.w / 2 - .4), p.y, p.z + p.rz * (p.w / 2 - .4)], c = [q.x + q.rx * (q.w / 2 - .4), q.y, q.z + q.rz * (q.w / 2 - .4)], N = 12, pts = []; for (let i = 0; i <= N; i++) pts.push(a.map((v, k) => r(v + (c[k] - v) * i / N))); return { id: l.id, w: l.w, pts }; });

// Committee west entrance only. Keep all other roads and piers unchanged
// when updating an existing map with --committee.
{
  const i=metro.stations.findIndex(st=>st.name.includes('Committee'));
  const st=metro.stations[i], a=Math.PI-st.heading, c=Math.cos(a), s=Math.sin(a);
  const entry=metro.access[i].find(e=>e[0]>0), [oldU,oldV]=entry;
  const at=(u,v)=>[st.x+c*u+s*v,st.z-s*u+c*v].map(n=>+n.toFixed(2));
  const rect=(u,v,U,V)=>[at(u,v),at(U,v),at(U,V),at(u,V)];
  // OpenStreetMap 1302809165 and 1302809164. The last number is stair run.
  const u=42.7,v=-56.45,run=20.4;
  if(oldU!==u || oldV!==v || entry[3]!==run){
    const near=(kind,[x,z])=>metro.zones.find(o=>o.kind===kind&&o.poly.some(([X,Z])=>Math.hypot(X-x,Z-z)<4));
    const stairs=near('stairs',at(oldU,oldV)), bridge=near('landing',at(oldU,oldV));
    stairs.poly=rect(u-2,v-1.75,u+2,v+run+.95);
    bridge.poly=rect(7.7,v-1.6,u,v+1.6);
    metro.zones.push({...bridge,poly:rect(7.7,v+1.6,10.7,-38.5)});
    entry.splice(0,entry.length,u,v,2,run);
    moved++;
  }
  if(process.argv.includes('--committee')){
    if(!check&&moved)writeFileSync('public/map/metro.json',JSON.stringify(metro));
    process.exit(0);
  }
}

// Metro columns: a frame over the road becomes one column when the way leaves room for it
const built = buildRoute({ lines: file.lines, ways }).ways, roads = [...built.map(w => w.path), route.north, route.south], hits = (poly, pad, list = roads) => list.some(P => poly.some(p => { const n = P.nearest(p[0], p[1]); return n.d < P.w[n.s] / 2 + pad; })), inside = (z, pad) => hits(z.poly, pad, built.map(w => w.path));
// the small roads of the map stay free as well
for (const f of readdirSync('public/map/chunks')) { const c = J('chunks/' + f), r = c.roads.filter(r => NARROW[r.id] && r.width !== NARROW[r.id]); if (!r.length) continue; for (const o of r) o.width = NARROW[o.id]; if (check) console.log('width still to be written', f); else writeFileSync('public/map/chunks/' + f, JSON.stringify(c)); }
const gone = new Set(ways.flatMap(w => w.replaces)), small = readdirSync('public/map/chunks').flatMap(f => J('chunks/' + f).roads).filter(r => !gone.has(r.id.replace(/-[^-]*$/, ''))).map(r => ({ r, x: r.pts[0][0], z: r.pts[0][2] }));
const onSmall = poly => small.some(({ r, x, z }) => Math.abs(x - poly[0][0]) + Math.abs(z - poly[0][1]) < 400 && r.pts.some((q, i) => { const a = r.pts[i - 1]; if (!a) return false; for (let k = 0, n = Math.ceil(Math.hypot(q[0] - a[0], q[2] - a[2]) / .5); k <= n; k++) { const X = a[0] + (q[0] - a[0]) * k / n, Z = a[2] + (q[2] - a[2]) * k / n; if (far(poly, X, Z) < r.width / 2 + .05) return true; } return false; }));
const far = (poly, x, z) => { let d = 1e9, inside = false; poly.forEach((a, i) => { const b = poly[(i + 1) % poly.length], dx = b[0] - a[0], dz = b[1] - a[1], t = Math.min(1, Math.max(0, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz))); d = Math.min(d, Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t)); if ((a[1] > z) !== (b[1] > z) && x < (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]) + a[0]) inside = !inside; }); return inside ? 0 : d; };
let L = 0; const seg = metro.track.slice(1).map((q, i) => { const p = metro.track[i], d = Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]), o = { p, q, d, s: L }; L += d; return o; }), pitch = L / Math.round(L / metro.pierSpacing);
const legs = i => { const g = seg.find(g => i * pitch < g.s + g.d + 1e-5), t = (i * pitch - g.s) / g.d, x = g.p[0] + (g.q[0] - g.p[0]) * t, z = g.p[2] + (g.q[2] - g.p[2]) * t, a = Math.atan2(g.q[0] - g.p[0], g.q[2] - g.p[2]), c = Math.cos(a), n = Math.sin(a); return { rect: (u0, u1, along, h) => [[u0, -h], [u1, -h], [u1, h], [u0, h]].map(([u, v]) => [x + u * c + (along + v) * n, z - u * n + (along + v) * c].map(k => Math.round(k * 100) / 100)), x, z }; };
metro.supports.forEach((sup, i) => {
  const near = metro.zones.filter(z => z.kind === 'pier' && !z.stair), f = legs(i); if (!built.some(w => w.path.nearest(f.x, f.z).d < 30)) return;
  const own = near.filter(z => { const cx = z.poly.reduce((a, p) => a + p[0], 0) / 4, cz = z.poly.reduce((a, p) => a + p[1], 0) / 4; return sup.slice(1).some(t => { const q = f.rect(t, t, sup[0], 0)[0]; return Math.hypot(q[0] - cx, q[1] - cz) < .4; }); });
  if (own.length !== sup.length - 1) throw Error('support ' + i + ' does not match its zones'); if (!own.some(z => inside(z, sup.length > 2 ? .4 : .45))) return;
  const free = (t, along, r, h, pad = .45) => { const poly = f.rect(t - r, t + r, along, h); return hits(poly, pad) || onSmall(poly) ? null : poly; }; let done = null;
  for (const along of [0, -2, 2, -4, 4, -6, 6]) for (let k = 0; k <= 15 && !done; k++) for (const sg of [1, -1]) { const t = sg * k / 10, poly = free(t, along, .7, 1.18); if (poly && !done) done = [[along, t], [poly]]; }
  // no room for one column under the deck: the frame stays, and the leg in the way steps aside
  let best = 1e9; if (!done) for (const pad of [.42, .4]) for (const d of [0, -1, 1, -2, 2, -3, 3, -4, 4, -6, 6, -9, 9]) { const along = sup[0] + d, L = sup.slice(1).map(t => { const old = d === 0 && own.find(z => { const c = [0, 1].map(j => z.poly.reduce((a, p) => a + p[j], 0) / 4), q = f.rect(t, t, along, 0)[0]; return Math.hypot(q[0] - c[0], q[1] - c[1]) < .4; }); if (old && !inside(old, .4)) return [t, old.poly]; /* this leg may stay */ for (let k = 40; k <= 300; k++) { const u = Math.sign(t) * k / 10, poly = free(u, along, .95, .99, pad); if (poly) return [u, poly]; } return null; }); if (!L.every(Boolean) || L.some(l => l[1].some(p => Math.abs(p[0]) < 40 && p[1] > -1469.4 && p[1] < -1444.1 /* the roof of the underpass at Committee Chowk and its rails */))) continue;
    const cost = (pad < .42 ? .5 : 0) + Math.abs(d) * 1.2 + L.reduce((n, l) => n + Math.abs(l[0]), 0); if (cost < best - 1e-6) { best = cost; done = [[along, ...L.map(l => l[0])], L.map(l => l[1])]; } } // the shortest beam, close to the old place
  if (!done) throw Error('no place for Metro support ' + i); console.log(`Metro support ${i}: ${JSON.stringify(sup)} -> ${JSON.stringify(done[0])}`); metro.supports[i] = done[0]; own.forEach((z, k) => { if (done[1][k]) z.poly = done[1][k]; else metro.zones.splice(metro.zones.indexOf(z), 1); }); moved++;
});

// measure
const cross = (x, z, dx, dz, p) => { let b = 60; for (let i = 0; i < p.length; i++) { const a = p[i], c = p[(i + 1) % p.length], ex = c[0] - a[0], ez = c[1] - a[1], D = dx * ez - dz * ex; if (Math.abs(D) < 1e-9) continue; const t = ((a[0] - x) * ez - (a[1] - z) * ex) / D, u = ((a[0] - x) * dz - (a[1] - z) * dx) / D; if (t > 0 && u >= 0 && u <= 1) b = Math.min(b, t); } return b; };
const chunks = readdirSync('public/map/chunks'); let bad = 0;
for (const w of built) { const P = w.path, near = chunks.filter(f => { const [a, b] = f.split(/[_.]/).map(Number); return P.nearest(a * 256 + 128, b * 256 + 128).d < 330; }).map(f => J('chunks/' + f)), B = near.flatMap(c => c.buildings), Z = metro.zones.filter(z => /pier|stairs/.test(z.kind)); let house = 99, hs = 0, col = 99, cs = 0, grade = 0, k = 0;
  for (let s = 0; s <= P.length; s += 1) { const p = P.at(s, {}), f = (list, r, sg) => Math.min(...list.map(b => cross(p.x, p.z, sg * p.rx, sg * p.rz, b.poly))) - p.w / 2, a = f(B, 0, -1), c = Math.min(f(Z, 0, -1), f(Z, 0, 1)); if (a < house) { house = a; hs = s; } if (c < col) { col = c; cs = s; } grade = Math.max(grade, Math.abs(p.grade)); k = Math.max(k, Math.abs(p.k)); }
  console.log(`${w.id}: ${P.length} m, house ${house.toFixed(2)} m at ${hs}, column ${col.toFixed(2)} m at ${cs}, slope ${(grade * 100).toFixed(1)}%, tightest bend ${(1 / k).toFixed(0)} m`); if (house < .5 || col < .4 || grade > .06) bad++; }
// a small road that runs alongside may not lie under the way
for (const w of built) { let t = '', low = 99, at = 0, run = []; for (let s = 0; s <= w.path.length; s += 2) { const p = w.path.at(s, {}); let e = 99; for (const { r, x, z } of small) { if (Math.abs(x - p.x) + Math.abs(z - p.z) > 400) continue; r.pts.forEach((q, i) => { const a = r.pts[i - 1]; if (!a) return; const dx = q[0] - a[0], dz = q[2] - a[2], n = Math.hypot(dx, dz); if (n < 1 || Math.abs(dx * p.dx + dz * p.dz) / n < .94) return; const al = -(((a[0] - p.x) * p.dx + (a[2] - p.z) * p.dz) / (dx * p.dx + dz * p.dz)); if (al < 0 || al > 1) return; const l = (a[0] + dx * al - p.x) * p.rx + (a[2] + dz * al - p.z) * p.rz; if (Math.abs(l) < 30) e = Math.min(e, Math.abs(l) - r.width / 2 - p.w / 2); }); } run.push(e); if (run.length > 10) run.shift(); const worst = run.length < 10 ? 99 : Math.max(...run); /* 20 m alongside: a road that only joins does not count */ if (worst < low) { low = worst; at = s; } if (s % 20 === 0) t += `${w.from + s}:${e.toFixed(1)} `; } console.log(`${w.id}: small road alongside ${low.toFixed(2)} m at ${w.from + at}${process.argv.includes('--room') ? ' | ' + t : ''}`); if (low < .2) bad++; }
if (!check) { file.ways = ways; file.links = links; writeFileSync('public/map/route.json', JSON.stringify(file)); if (moved) writeFileSync('public/map/metro.json', JSON.stringify(metro)); console.log('written'); }
process.exit(bad ? 1 : 0);
