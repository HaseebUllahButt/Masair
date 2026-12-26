// Leaf clusters have a darker skirt and a lighter crown. Vary the edge
// and the height together so each branch keeps the same shape from both sides.
import { L, mat } from '../../city/placekit.js';
const foliage = [0x6f973e, 0x386e50, 0x7a9e69].map(c => mat(L.LEAF, c));
const wood = [0x846747, 0x70594b, 0xb4ab8e].map(c => mat(L.BARK, c));
const grass = mat(L.LEAF, 0x87a550);
const species = ['paper mulberry', 'pine', 'eucalyptus'];

function crown(F, x, z, y, r, h, type, n, random) {
  const ring = [];
  for (let i = 0; i < n; i++) {
    const a = Math.PI * 2 * i / n, radius = r * (.79 + random() * .21);
    ring.push([x + radius * Math.sin(a), y + h * (.21 + random() * .16), z + radius * Math.cos(a)]);
  }
  const leaf = foliage[type];
  for (let i = 0; i < n; i++) {
    const a = ring[i], b = ring[(i + 1) % n];
    F.face([a, b, [x, y + h, z]], leaf, [.77, .83, 1]);
    F.face([b, a, [x, y, z]], leaf, [.78, .75, .38]);
  }
}

export function treeAt(F, x, z, r, h, type, random, lod) {
  const pine = type === 1;
  const foot = h * (pine ? .16 : type === 2 ? .56 : .33);
  const radius = Math.min(.29, r * .11);
  F.tube(x, z, 0, foot + .22 * h, radius, radius * .6, lod ? 3 : 6, wood[type], false);
  if (lod === 2) {
    crown(F, x, z, foot, r, h - foot, type, 3, random);
    return;
  }
  if (pine) {
    const tiers = lod ? 3 : 6;
    for (let i = 0; i < tiers; i++) {
      const u = i / tiers, y = foot + (h - foot) * u;
      crown(F, x, z, y, r * (1 - u * .7), Math.min(h - y, h * .41), type, lod ? 5 : 9, random);
    }
    return;
  }
  const count = lod ? 4 : 9;
  crown(F, x, z, foot, r * .7, h - foot, type, lod ? 5 : 9, random);
  for (let i = 0; i < count; i++) {
    const angle = i * 2.4, u = x + Math.cos(angle) * r * .51, v = z + Math.sin(angle) * r * .51;
    const y = foot + (h - foot) * random() * .3;
    const rise = (h - foot) * (.39 + random() * .29);
    if (!lod) F.fine(() => F.bar([x, foot * .67, z], [u, y + rise * .27, v], radius * .45, wood[type]));
    crown(F, u, v, y, r * .49, rise, type, lod ? 5 : 8, random);
  }
}

export function green(F, { w, d, tree, solid, random }, lod) {
  const count = Math.min(3, Math.max(1, Math.floor(w / 8)));
  const stride = w / count;
  if (F) F.box(-w / 2, w / 2, 0, .04, -d, 0, grass, 'fblru');
  const list = [];
  for (let i = 0; i < count; i++) {
    const type = tree == null ? (i + Math.floor(random() * 3)) % 3 : species.indexOf(tree);
    if (type < 0) throw new Error('Unknown tree ' + tree);
    const h = [9, 14, 16][type] * (.87 + .21 * random());
    const r = Math.min([5.5, 3.1, 4.2][type], stride * .45, d * .42);
    const x = -w / 2 + stride * (i + .46 + random() * .08), z = d * (-.57 + random() * .14);
    const trunk = Math.min(.29, r * .11);
    solid(x - trunk, x + trunk, z - trunk, z + trunk, 0, h);
    list.push([x, z, r, h, type]);
  }
  if (F) for (const args of list) treeAt(F, ...args, random, lod);
}
