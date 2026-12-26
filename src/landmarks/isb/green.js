// Use the lake road shrubs here. CITY draws the taller trees from tree-shapes.js.
import { L, mat } from '../../city/placekit.js';
import { shrub } from '../../city/isb.js';
import { SPECIES, TREE } from '../../city/sizes.js';

const grass = mat(L.LEAF, 0x74833b);
const species = { 'paper mulberry': 'mulberry', pine: 'ashok', eucalyptus: 'eucalyptus' };
const radius = kind => TREE[SPECIES.indexOf(kind)][1];

// The shrub extends 12% below its root and its sprays reach 1.15 radii.
export function hedge(F, a, b, d, height, random, lod, limit) {
  if (lod === 2) return;
  const count = Math.min(limit, Math.max(1, Math.floor((b - a) / 1.55)));
  const dx = (b - a) / count, r = Math.min(.87, dx * .42);
  for (let i = 0; i < count; i++) {
    const h = height * random.in(.78, 1);
    const [x, y, z] = F.at(a + (i + .5) * dx, .12 * h, d);
    const detail = count > 13 && i % 3 ? 1 : lod;
    shrub(F.m, { x, y, z, r, h, bloom: random.is(.12) }, detail);
  }
}

export function green(F, { w, d, tree, random, out }, lod) {
  if (F) F.box(-w / 2, w / 2, 0, .04, -d, 0, grass, 'fblru');
  // The mapped roadside rows are only 3.6 m deep before clipping.
  // Alternate trunks and bushes when two parallel bands will not fit.
  if (d < 5) {
    const count = Math.max(1, Math.floor(w / 4.1)), dx = w / count;
    for (let i = 0; i < count; i++) {
      const u = (i + .5) * dx - w / 2;
      const size = Math.min(1.13, d * .46 / radius('ashok'), dx * .28 / radius('ashok'));
      if (out) out.trees.push({ kind: 'ashok', u, d: -d / 2, size });
      if (F && i && (lod === 0 || (lod === 1 && i % 2)))
        hedge(F, u - dx / 2 - .76, u - dx / 2 + .76, -d / 2, 1.4, random, lod, 1);
    }
    return;
  }
  if (F) hedge(F, -w / 2, w / 2, -1.12, 1.78, random, lod, lod ? 5 : 24);
  if (!out) return;
  // A row of narrow, tall trees closes the gaps in the wider belts.
  const rows = d >= 12 ? 2 : 1, inner = d >= 16 ? 3.1 : 0;
  const outer = (d - 2.2 - inner) / rows;
  const bands = inner ? [outer, inner, outer] : Array(rows).fill(outer);
  let start = 2.2;
  for (const [row, depth] of bands.entries()) {
    const small = depth < 4.6;
    const main = small ? 'ashok' : row ? 'eucalyptus' : species[tree] ?? random.of(['neem', 'eucalyptus', 'shisham']);
    const pitch = main === 'ashok' ? 3.4 : Math.min(depth, 7.7);
    const count = Math.max(1, Math.round(w / pitch)), dx = w / count;
    for (let i = 0; i < count; i++) {
      const kind = small || (i + row) % 3 !== 1 ? main :
        random.of(row ? ['eucalyptus', 'shisham'] : ['mulberry', 'neem']);
      const r = Math.min(dx, depth) * .47;
      const size = Math.min(1.42, r / radius(kind)) * random.in(.9, 1);
      const u = (i + random.in(.48, .52)) * dx - w / 2;
      const z = -start - random.in(.48, .52) * depth;
      out.trees.push({ kind, u, d: z, size });
    }
    start += depth;
  }
}
