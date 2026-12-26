import { L, mat } from '../../city/placekit.js';
import { stone, steel, ivory, bulb } from './stone.js';
import { rooms, tinted, warm } from './windows.js';
import { treeAt } from './green.js';

const terracotta = stone(0xb4774d), gate = mat(L.METAL, 0x57483f);
const paint = [0xeadabd, 0xe0e0d6, 0xd1c1ab, 0xf1e6cc].map(c => stone(c));
const tank = stone(0x495259);

function yard(F, W, end, wall, lod) {
  F.box(-W, end, 0, 2.03, -.31, -.12, gate, 'u');
  F.box(end, W, 0, 1.75, -.35, -.1, wall, 'u');
  for (const x of [-W + .19, end + .18, W - .19]) {
    F.box(x - .18, x + .18, 0, 2.22, -.44, -.07, wall, 'u');
    F.box(x - .17, x + .17, 2.22, 2.42, -.4, -.08, bulb, 'u');
  }
  if (lod) return;
  F.fine(() => {
    for (let x = -W + .48; x < end - .05; x += .18)
      F.wall(x, x + .048, .08, 1.98, -.085, steel);
  });
  F.box(end + .36, W - .37, 1.75, 1.87, -.38, -.07, terracotta, 'u');
  for (let x = end + .86; x < W - .86; x += 1.15)
    F.wall(x - .4, x + .4, .48, 1.46, -.08, mat(L.JALI, 0x997257));
}

export function home(F, { w, d, n, random, kind, solid, sides }, lod) {
  const villa = kind === 'villa', W = w / 2, step = villa ? 3.4 : 3.12, h = n * step;
  const variant = Math.floor(random() * paint.length), wall = paint[variant];
  const front = villa ? Math.min(5.5, .43 * d) : 1.7;
  const gateEnd = -W + Math.min(5.4, w * .48), r = Math.min(1.85, (front - 1.9) * .43, .2 * w);
  const x = (gateEnd + W) / 2, z = -front / 2 + .43;
  const bays = Math.max(2, Math.min(6, Math.floor(w / 3.1)));
  const stride = (w - .8) / bays;
  solid(-W, W, -d, -front, 0, h + .38);
  if (villa) {
    solid(-W, W, -.44, -.07, 0, 2.42);
    solid(x - .16, x + .16, z - .16, z + .16, 0, 4.75);
  }
  if (n > 1) solid(-W + .26, W - .26, -front, -front + 1.18, step - .19, h);
  if (!F) return;
  F.box(.04 - W, W - .04, 0, h + .38, .04 - d, -front, wall, 'u', 1, .66);
  if (lod === 2) {
    F.wall(-W + .45, W - .45, .65, h - .47, .04 - front, tinted(0x446374));
    F.wall(-W + .5, -.1, .7, 2.28, .06 - front, warm);
    if (villa) F.box(-W, W, 0, 2, -.32, -.07, wall, 'u');
    else F.box(-W * .4, W * .4, h + .38, h + 2, -d * .8, -d * .45, wall, 'u');
    return;
  }
  if (villa) {
    yard(F, W, gateEnd, wall, lod);
    treeAt(F, x, z, r, 4.75, 0, random, lod);
  }
  const S = F.sub(0, 0, -front);
  const accent = variant % 2 ? terracotta : stone(0x946d58);
  for (let i = 0; i < bays; i++) {
    const u = (i - bays / 2) * stride, v = u + stride;
    const balcony = villa ? i === 0 : (i + variant) % 2 === 0;
    if (!balcony) S.wall(u + .14, v - .14, .3, h, .025, accent);
    for (let j = 0; j < n; j++) {
      const y = j * step, door = i === 0 && j === 0;
      S.wall(u + .28, v - .28, y + (door || balcony ? .06 : .74), y + 2.58, .08, rooms(j, i, variant));
      if (!lod) {
        S.wall(u + .5 * stride - .04, u + .5 * stride + .04, y + .1, y + 2.58, .1, steel);
        S.box(u + .15, v - .15, y + 2.6, y + 2.78, 0, .26, ivory, 'b');
      }
      if (!balcony || !j) continue;
      S.box(u, v, y - .19, y, 0, 1.18, wall, 'b');
      S.wall(u, v, y, y + .82, 1.16, villa ? wall : steel);
      if (!lod) S.fine(() => {
        for (const a of [u, v]) S.box(a - .04, a + .04, y, y + 1, 0, 1.18, steel, 'b');
        S.bar([u, y + 1, 1.14], [v, y + 1, 1.14], .055, steel);
        S.wall(u + .05, v - .05, y + .09, y + .75, 1.17, mat(L.JALI, 0xd7c6ad));
      });
    }
  }
  F.box(-W * .4, W * .4, h + .38, h + 2, -.8 * d, -.51 * d, wall, 'u');
  if (lod) return;
  F.tube(0, -.65 * d, h + 2, h + 3.4, .79, .79, 12, tank);
  for (let j = 0; j < n; j++) {
    const y = j * step;
    for (const s of [-1, 1]) {
      const X = s * (W - .12);
      if (!(s > 0 ? sides.r : sides.l))
        F.sub(X, y, -(d + front) / 2, -s * Math.PI / 2).wall(-.9, .9, .86, 2.4, .12, tinted(0x426574));
      F.sub(0, y, -d, Math.PI).wall(s * W * .51 - .89, s * W * .51 + .89, .8, 2.33, 0, rooms(j, s + 2, variant));
    }
  }
}
