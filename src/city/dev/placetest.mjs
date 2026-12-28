// The rules for one modelled landmark (docs/CITY.md, "New landmarks"): size, triangles, roads, Metro, neighbours.
import { SPOTS } from '../../landmarks/index.js'; import { solidsOf } from '../spots.js'; import { rect, meet, tuck } from '../claims.js';
const LIMIT = [25000, 4000, 400], NAME = ['near', 'middle', 'far'];
// These are the only neighbours a landmark checks. Keep their original order.
// The layout report and the detailed landmark report use the same results.
export function landmarkChecks(city) {
  if (city.testPlace) return city.testPlace;
  const { w, W } = city, neighbours = w.claims.all.filter(q => /^(metro|retaining|landmark$|lake)/.test(q.tag));
  const results = new Map();
  return city.testPlace = l => {
    if (!results.has(l)) results.set(l, testPlace(w, W, l, neighbours));
    return results.get(l);
  };
}
function testPlace(w, W, l, neighbours) {
  const m = SPOTS.find(q => q.id === l.id), { net, claims } = w, faults = [], info = [], solids = solidsOf(m), [sw, sd, sh] = m.size;
  for (const k of ['near', 'middle', 'far']) if (typeof m[k] !== 'function') faults.push('no form ' + k); if (faults.length) return { faults, info }; faults.push(...l.problems);
  for (let i = 0; i < 3; i++) { let M; try { M = W.drawPlace(m, l, i, w.signs); } catch (e) { faults.push(`${NAME[i]} does not draw: ${e.stack?.split('\n').slice(0, 2).join(' ')}`); continue; } const n = M.n; let tris = 0, out = 0, worst = '', bare = 0, where = '';
    const done = M.done(0, 0, 0); if (done) tris = done.idx.length / 3; info.push(`${NAME[i]}: ${tris} triangles`); if (tris > LIMIT[i]) faults.push(`${NAME[i]} has ${tris} triangles, the limit is ${LIMIT[i]}`); if (!tris && i < 2) faults.push(NAME[i] + ' is empty');
    for (let q = 0; q < n; q++) { const x = done.pos[q * 3] - l.x, y = done.pos[q * 3 + 1] - l.y, z = done.pos[q * 3 + 2] - l.z; if (!Number.isFinite(x + y + z)) { faults.push(NAME[i] + ' has a broken point'); break; } const u = x * l.rx + z * l.rz, d = x * l.nx + z * l.nz, k = Math.max(Math.abs(u) - sw / 2, d, -sd - d, y - sh), at = `u ${u.toFixed(1)} v ${y.toFixed(1)} d ${d.toFixed(1)}`; if (Math.abs(done.pos[q * 3 + 1] - net.land(done.pos[q * 3], done.pos[q * 3 + 2])) < .4 && l.room.some(b => u > b[0] - .1 && u < b[1] + .1 && d > b[2] - .1 && d < b[3] + .1)) continue; /* paving on its free ground */ if (k > out) { out = k; worst = at; }
      let b = 1e9; for (const s of solids) b = Math.min(b, Math.max(s.box[0] - u, u - s.box[1], s.box[2] - d, d - s.box[3], (s.y0 || -9) - y, y - s.y1)); if (b > bare) { bare = b; where = at; } }
    if (out > .08) faults.push(`${NAME[i]} sticks ${out.toFixed(2)} m out of its size at ${worst}`); else if (bare > .25) faults.push(`${NAME[i]} is ${bare.toFixed(2)} m outside every solid at ${where}`); }
  for (const s of solids) { const [a, b, c, d] = s.box, poly = tuck(rect(l.x, l.z, l.rx, l.rz, a, b, c, d), .05), y0 = s.y0 ? l.y + s.y0 : l.y - 1, y1 = l.y + s.y1; let road = 0, kerb = 9; const nu = Math.ceil((b - a) / 1.5), nd = Math.ceil((d - c) / 1.5);
    for (let i = 0; i <= nu; i++) for (let j = 0; j <= nd; j++) { const u = a + (b - a) * i / nu, e = c + (d - c) * j / nd, x = l.x + l.rx * u + l.nx * e, z = l.z + l.rz * u + l.nz * e; for (const main of [true, false]) { const r = net.near(x, z, q => !!q.route === main); if (!r) continue; if (r.e < .3 && r.y + 5 > y0 && r.y < y1) road++; if (main && !s.y0 && Math.abs(r.y - l.y) < 2) kerb = Math.min(kerb, r.e); } }
    if (road) faults.push(`a solid stands in a road, or hangs lower than 5 m over it (${road} points)`); else if (kerb < 2.2) faults.push(`a solid is ${kerb.toFixed(1)} m from the kerb: walkers need 2.2 m`);
    const seen = new Set(); for (const q of neighbours) if (q.own !== l.id && q.y1 > y0 && (q.low ?? q.y0) < y1 && !seen.has(q.tag + q.own) && meet(poly, q.poly)) { seen.add(q.tag + q.own); faults.push(`a solid meets ${q.tag} ${q.own ?? ''}`); } }
  if (l.hi > l.y + .06) faults.push(`the ground rises ${(l.hi - l.y).toFixed(2)} m above the floor inside the footprint`); if (l.base) info.push(`the ground falls ${l.base.toFixed(2)} m: a plain base fills it`); info.push(`makes way: ${l.cleared.join('; ') || 'no mapped building'}`); const bare = Object.keys(m.signs ?? {}).filter(k => w.signs.places?.[m.id + ':' + k] === undefined); if (bare.length) info.push('signs that City has not drawn yet: ' + bare.join(', '));
  return { faults, info };
}
