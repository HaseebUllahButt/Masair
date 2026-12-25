// Prints the levels, covers, side roads, piers and stations round the underpass. node src/landmarks/underpass/dev/facts.mjs
import { readFileSync } from 'fs';
import { readTerrain } from '../../../../tools/terrain.mjs';
const R = new URL('../../../../', import.meta.url).pathname, J = f => JSON.parse(readFileSync(R + 'public/map/' + f));
const { buildRoute } = await import(R + 'src/core/route.js'), { Net } = await import(R + 'src/core/ground/net.js');
const T = readTerrain(R), route = buildRoute(J('route.json')), metro = J('metro.json'), net = new Net(route, T, metro);
for (const id of J('index.json').chunks) { const [x, z] = id.split('_').map(Number); if (Math.abs(x) < 2 && z <= -5 && z >= -8) net.addChunk(id, J(`chunks/${id}.json`).roads); }
for (const P of [route.north, route.south]) { const c = net.covers(P); console.log(P.tag, 'covers', JSON.stringify(c), c.map(k => k.map(s => { const p = P.at(s); return [p.x, p.y, p.z, T.height(p.x, p.z), p.w].map(v => v.toFixed(2)).join(' '); }))); }
for (const r of net.ribs) { if (r.route) continue; let hit = false; for (const p of r.pts) if (p[2] < -1250 && p[2] > -1670 && Math.abs(p[0] - 8) < 26) hit = true; if (hit) console.log(r.id, r.cls, r.name, r.kind, 'w', r.w, r.oneway, r.pts.filter((_, i) => i % Math.ceil(r.pts.length / 6) === 0).map(p => p.map(v => v.toFixed(0)).join(',')).join(' | ')); }
for (let z = -1240; z > -1680; z -= 20) { let o = z + ''; for (const P of [route.north, route.south]) { let b = 1e9, q; for (let s = 0; s < P.length; s += 1) { const p = P.at(s), d = Math.abs(p.z - z); if (d < b && Math.abs(p.x) < 60) { b = d; q = { ...p, s }; } } o += `  ${P.tag} s${q.s} x${q.x.toFixed(1)} y${q.y.toFixed(2)} land${T.height(q.x, q.z).toFixed(2)} w${q.w}`; } console.log(o); }
console.log(Object.keys(metro), JSON.stringify((metro.zones ?? []).filter(z => z.poly.some(p => p[1] < -1240 && p[1] > -1680)).map(z => ({ ...z, poly: z.poly.map(p => p.map(v => +v.toFixed(1))) }))).slice(0, 6000));
