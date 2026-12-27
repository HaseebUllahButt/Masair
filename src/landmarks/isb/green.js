// Use the lake road shrubs here. CITY draws the taller trees from tree-shapes.js.
import { L, mat, dice } from '../../city/placekit.js';
import { shrub } from '../../city/isb.js';
import { spray, trunk } from '../../city/tree-shapes.js';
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

// A few separate sprays on the horizon. Keep the trunk, the species height,
// and an irregular rim in the same place when the shared city tree replaces it.
function distant(F, r, k, h, base, R) {
  const [x, y, z] = F.o, M = F.m;
  const palette = k === 2 ? [0x4b663d, 0x84974b] : k ? [0x617549, 0x9eab73] : [0x5d742e, 0xb5be58];
  if (k === 2) base = h * .53;
  const span = h - base;
  trunk(M, [[x, y - .45, z], [x, y + base + span * .6, z]], [.135, .06], 0x80664b, 3);
  const n = 9, start = R() * 6.28;
  for (let i = 0; i < n; i++) {
    const a = start + i * 2.4, u = Math.cos(a), v = Math.sin(a);
    const layer = i / n, w = 1 - Math.abs(layer - .44) * .6;
    const length = r * w * R.in(.86, 1);
    const b = [x, y + base + span * (.21 + layer * .66), z];
    spray(M, b, [u, (layer - .42) * span / length * .36, v], [.8 * u, .6, .8 * v],
      length, 1.33, palette[i % 2], .94, false, .16, R.in(-.6, .6));
  }
}

// Long, dry tufts. As in the lake grass, each blade bends further near
// the tip. Opposite faces keep the cut edges visible in the city material.
function tuft(M, x, y, z, R) {
  for (let i = 0; i < 11; i++) {
    const t = i * 2.4, c = Math.cos(t), s = Math.sin(t), h = R.in(.41, .98);
    const reach = R.in(.17, .42);
    const corner = (v, w, colour) => M.v(x + c * (.1 + reach * v * v) - s * w,
      y + h * v - .09, z + s * (.1 + reach * v * v) + c * w,
      c * .6, .8, s * .6, w, v, colour, .58 + v * .42, L.LEAF, 0, 0, v * 42);
    const a = corner(0, -.044, 0x5d652c), b = corner(0, .044, 0x5d652c);
    const p = corner(.58, -.029, 0xa7a94d), q = corner(.58, .029, 0xa7a94d);
    const tip = corner(1, 0, 0xd4c681);
    M.quad(a, b, q, p); M.quad(p, q, b, a);
    M.tri(p, q, tip); M.tri(tip, q, p);
  }
}

// All trees in the two closer forms go through city.guest.fill. That keeps
// the same leaf material, shade, wind, mirrors and tree detail as in Saddar.
export function woodland(F, r, k, lod, height, shared) {
  const [x, y, z] = F.o, R = dice(x + '/' + z);
  const kind = k === 2 && SPECIES.includes('pine') ? 'pine' : k ? 'eucalyptus' :
    R.of(['shisham', 'mulberry', 'neem']);
  const species = SPECIES.indexOf(kind), [, radius, bottom, top] = TREE[species];
  const size = r / radius * R.in(.91, .995), angle = R() * 6.283, tone = R.in(.77, 1);
  if (shared) shared.push(species, x, y, z, size, angle, tone);
  if (lod === 2) {
    distant(F, size * radius, k, top * size, bottom * size, R);
    return;
  }
  // On the ramp the plan has separate measured roots for the undergrowth.
  if (!height) return;
  const point = a => {
    const u = x + Math.cos(a) * r * .55, v = z + Math.sin(a) * r * .55;
    return [u, height(u, v), v];
  };
  const [u, v, w] = point(angle);
  shrub(F.m, { x: u, y: v + .03, z: w, r: Math.min(1.15, r * .34),
    h: R.in(.64, 1.48), bloom: R.is(.1) }, lod);
  if (!lod) F.fine(() => {
    for (let i = 0; i < 3; i++) tuft(F.m, ...point(angle + 1.6 + i * 1.48), R);
  });
}
