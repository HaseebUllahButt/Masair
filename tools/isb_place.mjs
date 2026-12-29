// Weight and size of the named places on Jinnah Avenue: triangles of the three forms, and whether a part stands outside `size`.  node tools/isb_place.mjs [id]
import { readFileSync } from 'node:fs';
import { Mesh } from '../src/city/mesh.js';
import { PlaceFrame } from '../src/city/placekit.js';
import { blocks } from '../src/town/isb-plots.js';
import avenue from '../src/landmarks/isb/avenue.js';
const MOST = { near: 25000, middle: 4000, far: 400 }; let bad = 0;
for (const p of avenue) if (!process.argv[2] || p.id === process.argv[2]) for (const form in MOST) {
  const m = new Mesh(16384); p[form](new PlaceFrame(m, 0, 0, 0, 1, 0, p.signs));
  const { idx, pos } = m.done(0, 0, 0), lo = [0, 1, 2].map(k => pos.filter((_, i) => i % 3 === k).reduce((a, b) => Math.min(a, b))), hi = [0, 1, 2].map(k => pos.filter((_, i) => i % 3 === k).reduce((a, b) => Math.max(a, b)));
  const out = lo[0] < -p.size[0] / 2 - .1 || hi[0] > p.size[0] / 2 + .1 || hi[2] > .1 || lo[2] < -p.size[1] - .1 || hi[1] > p.size[2] + .1, heavy = idx.length / 3 > MOST[form]; bad += out + heavy;
  console.log(p.id, form, idx.length / 3, 'triangles, u', lo[0].toFixed(1), hi[0].toFixed(1), 'd', lo[2].toFixed(1), hi[2].toFixed(1), 'high', hi[1].toFixed(1), out ? 'OUTSIDE ITS SIZE' : '', heavy ? 'TOO HEAVY' : '');
}
const rows = JSON.parse(readFileSync('public/map/isb/blue.json')), houses = l => l.reduce((n, b) => n + (b.houses?.length ?? 0), 0), gone = houses(blocks(rows)) - houses(blocks(rows, null, avenue));
console.log(gone, 'plain blocks make way for', avenue.length, 'places'); if (gone < avenue.length) bad++;
const near = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]), flat = blocks(rows), all = flat.flatMap(b => b.trees ?? []).map(t => [t[0] / 100, t[1] / 100, t[2] / 100]), posts = flat.flatMap(b => b.posts ?? []).map(t => [t[0] / 100, t[1] / 100, .5]), beds = flat.flatMap(b => b.beds ?? []).map(t => [t[0] / 100, t[1] / 100, t[2] / 100]);
for (const p of avenue) if (p.trees) {
  const more = blocks(rows, null, avenue).reduce((n, b) => n + (b.trees?.length ?? 0), 0) - all.length, hit = p.trees.filter((t, i) => [...all, ...posts].some(o => near(t, o) < t[2] + o[2]) || p.trees.slice(0, i).some(o => near(t, o) < 1.8) || beds.some(b => near(t, b) < b[2] + .4));
  console.log(p.id, p.trees.length, 'trees,', more, 'planted,', hit.length, 'inside another tree, a shrub or a lamp post', hit.join(' ')); if (more !== p.trees.length || hit.length) bad++;
}
console.log(bad ? 'FAULTS ' + bad : 'ok'); process.exit(bad ? 1 : 0);
