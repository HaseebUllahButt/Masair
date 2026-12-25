// Traffic round the second ways without a browser: do vehicles meet, does it flow, who goes below?
//   node tools/ways_traffic.mjs [--min=4] [--seed=1] [--level=normal] [--way=chandni-n]
import { readFileSync } from 'fs';
const arg = Object.fromEntries(process.argv.slice(2).map(a => (a.replace(/^--/, '') + (a.includes('=') ? '' : '=1')).split('='))), J = f => JSON.parse(readFileSync(new URL('../public/map/' + f, import.meta.url)));
const { buildRoute } = await import('../src/core/route.js'), { Drivers, lanesOf } = await import('../src/ride/drivers.js'), route = buildRoute(J('route.json')), roads = lanesOf(route);
const box = c => { const p = roads[c.road].at(c.s, {}), h = p.a + c.yaw; return { x: p.x + p.rx * c.lat, z: p.z + p.rz * c.lat, y: p.y, c: Math.cos(h), s: Math.sin(h), l: c.size[2] / 2, w: c.size[0] / 2 }; };
const meet = (a, b) => { const dx = b.x - a.x, dz = b.z - a.z; for (const [u, v] of [[a, b], [b, a]]) for (const [ax, az, half] of [[u.c, u.s, u.l], [-u.s, u.c, u.w]]) if (Math.abs(dx * ax + dz * az) > half + v.l * Math.abs(v.c * ax + v.s * az) + v.w * Math.abs(-v.s * ax + v.c * az)) return false; return true; };
let bad = 0;
for (const w of route.ways) { if (arg.way && arg.way !== w.id) continue;
  // the rider stands beside the road at the fork, in the middle and at the merge, so that all of it is alive
  const D = new Drivers(roads, { seed: +(arg.seed ?? 1) * 77 }); D.level = arg.level ?? 'normal'; const N = +(arg.min ?? 4) * 2400, spots = [w.from + 20, (w.from + w.to) / 2, w.to - 20], hit = new Map(), way = roads.findIndex(r => r.way === w), below = new Map(), jump = []; let stood = 0, sum = 0, n = 0, over = 0, max = 0; const was = new Map(), done = new Set(), kinds = {}, speed = {};
  for (let i = 0; i < N; i++) {
    const p = route[w.dir].at(spots[Math.floor(i / N * 3)], {}), at = { x: p.x - p.rx * 40, z: p.z - p.rz * 40 }; D.locate(at.x, at.z, 0, p.a, i % Math.ceil(N / 3) === 0, p.y); D.step(1 / 40);
    for (const c of D.cars) { const b = box(c), o = was.get(c.id); if (o && Math.hypot(b.x - o.x, b.z - o.z) > c.v / 40 + 0.25) jump.push(`${c.kind.id} ${Math.hypot(b.x - o.x, b.z - o.z).toFixed(2)} m on ${c.road} at ${c.s.toFixed(0)}`); was.set(c.id, b); if (c.road === way) { below.set(c.id, c.kind.id); max = Math.max(max, c.still); } if (c.road === w.side && c.s > w.nose[0] + 40 && c.s < w.nose[1] - 40 && !done.has(c.id)) { done.add(c.id); kinds[c.kind.id] = (kinds[c.kind.id] ?? 0) + 1; } }
    if (i % 4 === 0) { const L = [...D.lists[way], ...D.lists[w.side].filter(c => c.s > w.from - 60 && c.s < w.to + 60)], B = L.map(box); n += D.lists[way].length; sum++; for (const c of D.lists[way]) { stood += c.v < 0.3 && c.dwell <= 0; over += c.v; } for (let a = 0; a < L.length; a++) for (let b = a + 1; b < L.length; b++) if (Math.abs(B[a].x - B[b].x) + Math.abs(B[a].z - B[b].z) < 14 && Math.abs(B[a].y - B[b].y) < 2.5 && meet(B[a], B[b])) { const k = L[a].id + '-' + L[b].id; if (!hit.has(k)) hit.set(k, `${L[a].kind.id}/${L[b].kind.id} roads ${L[a].road},${L[b].road} at ${L[a].s.toFixed(0)},${L[b].s.toFixed(0)} t${(i / 40).toFixed(0)}`); } }
  }
  const count = {}; for (const k of below.values()) count[k] = (count[k] ?? 0) + 1; void speed; console.log(`${w.id}: ${below.size} went below, ${done.size} over; ${(n / sum).toFixed(1)} below at a time, ${(over / n * 3.6).toFixed(0)} km/h, stood ${(stood / n * 100).toFixed(1)}%, longest stop ${max.toFixed(0)} s, overlaps ${hit.size}, jumps ${jump.length}`); console.log('  below', JSON.stringify(count)); console.log('  over ', JSON.stringify(kinds)); for (const h of [...hit.values()].slice(0, 8)) console.log('  overlap', h); for (const h of jump.slice(0, 5)) console.log('  jump', h); bad += hit.size + jump.length;
}
process.exitCode = bad ? 1 : 0;
