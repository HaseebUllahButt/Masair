// Use the lake road shrubs here. CITY draws the taller trees from tree-shapes.js.
import { L, mat, dice } from '../../city/placekit.js';
import { shrub } from '../../city/isb.js';
import { crown, trunk } from '../../city/tree-shapes.js';
import { SPECIES, TREE } from '../../city/sizes.js';

const grass = mat(L.LEAF, 0x74833b);
const broad = ['mulberry', 'neem', 'shisham'];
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
  const choose = i => i % 3 === 1 ? 'eucalyptus' : tree === 'paper mulberry' && i % 3 === 0 ? 'mulberry' : random.of(broad);
  // The mapped roadside rows are only 3.6 m deep before clipping.
  // Alternate trunks and bushes when two parallel bands will not fit.
  if (d < 5) {
    const count = Math.max(1, Math.floor(w / 4.1)), dx = w / count;
    for (let i = 0; i < count; i++) {
      const u = (i + .5) * dx - w / 2;
      const kind = choose(i), size = Math.min(1.13, d * .46 / radius(kind), dx * .28 / radius(kind)) * random.in(.78, 1);
      if (out) out.trees.push({ kind, u, d: -d / 2, size });
      if (F && i && (lod === 0 || (lod === 1 && i % 2)))
        hedge(F, u - dx / 2 - .76, u - dx / 2 + .76, -d / 2, 1.4, random, lod, 1);
    }
    return;
  }
  if (F) hedge(F, -w / 2, w / 2, -1.12, 1.78, random, lod, lod ? 5 : 24);
  if (!out) return;
  const rows = d >= 12 ? 2 : 1, depth = (d - 2.2) / rows;
  for (let row = 0; row < rows; row++) {
    const pitch = Math.min(depth, 7.7);
    const count = Math.max(1, Math.round(w / pitch)), dx = w / count;
    for (let i = 0; i < count; i++) {
      const kind = choose(i + row);
      const r = Math.min(dx, depth) * .47;
      const size = Math.min(1.42, r / radius(kind)) * random.in(.74, 1);
      const u = (i + random.in(.48, .52)) * dx - w / 2;
      const z = -2.2 - row * depth - random.in(.48, .52) * depth;
      out.trees.push({ kind, u, d: z, size });
    }
  }
}

// A wood can contain more trees than the shared lists can hold. Use the
// city trunk and leaf sprays in the block itself. k: broad, gum or pine.
export function woodland(F, r, k, lod) {
  const [x, y, z] = F.o, R = dice(x + '/' + z);
  const pine = k === 2, tall = k !== 0;
  const h = (tall ? 7 + r * 1.9 : 3.2 + r * 1.55) * R.in(.82, 1.18);
  const colour = pine ? [0x223d31, 0x688343] : tall ? [0x354934, 0x9eaf71] :
    R.of([[0x2d4823, 0x92b33d], [0x334a29, 0xabb655], [0x21451d, 0x76a94c]]);
  const w = r * .8, base = h * (pine ? .28 : tall ? .48 : .4);
  const top = h - base;
  trunk(F.m, [[x, y - .6, z], [x, y + base + top * .37, z]], [.085 + .026 * r, .065], 0x66513a, lod ? 3 : 6);
  if (lod === 2) {
    F.tube(0, 0, base, base + top * .46, w * .7, w, 4, mat(L.LEAF, colour[0]), false);
    F.tube(0, 0, base + top * .46, h, w, pine ? .04 : w * .55, 4, mat(L.LEAF, colour[1]));
    return;
  }
  const masses = [];
  if (pine) {
    for (let i = 0; i < 3; i++) {
      const a = w * (1 - i * .26);
      masses.push([x, y + base + top * (.14 + i * .26), z, a, top * .36, a]);
    }
  } else {
    masses.push([x, y + h - top * .49, z, w, top * .62, w]);
    if (!lod) for (let i = 0; i < 3; i++) {
      const a = i * 2.094 + R.in(-.3, .3);
      const b = [x + Math.cos(a) * w * .5, y + base + top * R.in(.18, .55), z + Math.sin(a) * w * .5];
      masses.push([...b, w * .48, top * .38, w * .48]);
      trunk(F.m, [[x, y + base * .72, z], b], [.085, .035], 0x614935, 4);
    }
  }
  crown(F.m, R, masses, { col: colour, count: lod ? 33 : 24, size: w * (lod ? .085 : .17),
    core: .93, flat: .85, droop: pine ? .54 : .23 }, !lod);
  if (!lod && r > 1.4) F.fine(() => shrub(F.m, {
    x: x + r * .5, z, y: y + .08, r: Math.min(.92, r * .35), h: R.in(.8, 1.62), bloom: R.is(.08),
  }, 0));
}
