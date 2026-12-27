import { L, mat } from '../../city/placekit.js';
import { stone, steel, ivory, bulb } from './stone.js';
import { rooms, tinted, warm } from './windows.js';
import { hedge } from './green.js';
import { tank } from '../../city/props.js';

const terracotta = stone(0xb4774d), gate = mat(L.METAL, 0x57483f);
const paint = [0xeadabd, 0xe0e0d6, 0xd1c1ab, 0xf1e6cc].map(c => stone(c));
const fronts = [
  mat(L.STONE, 0xbe997b), mat(L.TILE, 0x6b7980), mat(L.BRICK, 0x9d533c),
  mat(L.WOOD, 0x885739), mat(L.STONE, 0xd6cdb4),
];

// The entry bay changes shape as well as finish. Keep the ground floor
// behind the parked car. The first projection starts above the gate.
function entry(S, w, h, style, lod) {
  const a = -w / 2 + .28, b = Math.min(w / 2 - .28, a + Math.min(w * .58, 6.8));
  const panel = fronts[style];
  if (h < 4) {
    S.box(a, b, 2.94, 3.31, 0, 1.25, panel, 'b');
  } else if (style === 0) {
    S.box(a, a + .35, 3, h + .85, 0, 1.34, panel, 'b');
    S.box(a + .35, b, h + .26, h + .85, 0, 1.34, panel, 'b');
    S.box(b - .3, b, 3, h + .26, 0, 1.34, panel, 'b');
  } else if (style === 1) {
    for (let y = 3.1; y < h; y += 3.4)
      S.box(a, w / 2 - .28, y, y + .22, 0, 1.3, ivory, 'b');
    S.box(w * .26, w * .41, 2.95, h + 1.3, 0, .53, panel, 'b');
  } else if (style === 2) {
    S.box(a, b, h - 3.64, h - 3.4, 0, 1.41, panel, 'b');
    S.box(a, b, h + .21, h + .56, 0, 1.4, panel, 'b');
    if (lod) return;
    const count = b - a > 4.6 ? 2 : 1;
    for (let i = 0; i < count; i++) {
      const u = a + (b - a) * i / count, v = u + (b - a) / count;
      S.arch(u, v, h - 3.4, h + .21, 1.2, 1.38,
        { a0: u + .17, a1: v - .17, spring: h - 1.62, top: h - .06, seg: 7 }, panel);
    }
  } else if (style === 3) {
    S.box(a, b, h, h + .3, 0, 1.31, panel, 'b');
    if (!lod) for (let x = a + .12; x < b - .05; x += .37)
      S.box(x - .05, x + .05, h + .3, h + .54, 0, 1.46, panel, 'u');
  } else {
    S.box(-b, -a, h - 2.88, h + .71, 0, .37, panel, 'b');
    S.wall(.31 - b, -a - .31, h - 2.52, h - .12, .39, tinted(0x547988));
    S.box(-b, -a, h - 2.98, h - 2.78, 0, .88, ivory, 'b');
  }
}

function yard(F, W, end, wall, lod, gap, style) {
  const start = -W + gap;
  F.box(start, end, 0, 2.03, -.31, -.12, gate, 'u');
  F.box(end, W, 0, 1.75, -.35, -.1, wall, 'u');
  for (const x of [-W + .19, end + .18, W - .19]) {
    F.box(x - .18, x + .18, 0, 2.22, -.44, -.07, wall, 'u');
    F.box(x - .17, x + .17, 2.22, 2.42, -.4, -.08, bulb, 'u');
  }
  if (lod) return;
  F.fine(() => {
    if (style % 2) {
      for (let y = .16; y < 1.93; y += .22) F.wall(start + .08, end - .08, y, y + .056, -.083, ivory);
    } else {
      for (let x = start + .18; x < end - .05; x += .18)
        F.wall(x, x + .048, .08, 1.98, -.085, steel);
    }
  });
  F.box(end + .36, W - .37, 1.75, 1.87, -.38, -.07, terracotta, 'u');
  if (style === 1 || style === 4) {
    for (const y of [.29, .52, 1.48]) F.wall(end + .37, W - .37, y, y + .1, -.08, ivory);
  } else {
    const screen = mat(L.JALI, style === 2 ? 0xeacfb4 : 0x997257);
    for (let x = end + .86; x < W - .86; x += 1.15)
      F.wall(x - .4, x + .4, .48, 1.46, -.08, screen);
  }
}

export function home(F, { w, d, n, random, kind, solid, sides, out }, lod) {
  const villa = kind === 'villa', W = w / 2, step = villa ? 3.4 : 3.12, h = n * step;
  const variant = Math.floor(random() * paint.length), wall = paint[variant];
  const style = Math.floor(random() * fronts.length);
  const front = villa ? (d < 8 ? 2.12 : Math.min(6.25, .48 * d)) : 1.7;
  const drive = Math.min(5.4, w * .48), gateEnd = drive - W;
  const parked = front >= 5.52 && drive > 3.4 && random.is(.76);
  const gap = parked ? Math.min(drive - .44, 3.8) : 0;
  const bays = Math.max(2, Math.min(6, Math.floor(w / 3.1)));
  const stride = (w - .8) / bays;
  solid(-W, W, -d, -front, 0, h + .38);
  if (villa) {
    if (gap) solid(-W, .37 - W, -.44, -.07, 0, 2.42);
    solid(gap - W, W, -.44, -.07, 0, 2.42);
    if (d >= 8) solid(gateEnd + .39, W - .4, -2.35, -.38, 0, 3.26);
    if (out) {
      if (parked) out.things.push({ t: 'car', u: (gap + .37) / 2 - W, d: -front / 2, turn: 90 });
      if (front > 6) out.trees.push({ kind: 'ashok', u: W - 1.2, d: -3.56, size: .71 });
      out.lights.push({ u: gateEnd, v: 0, d: -.55, colour: 0xffcd85, power: .36, radius: 4 });
    }
  }
  if (n > 1) solid(-W + .26, W - .26, -front, -front + (villa ? 1.46 : 1.18), villa ? 2.9 : step - .19, h);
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
    yard(F, W, gateEnd, fronts[style], lod, gap, style);
    if (d >= 8) {
      const a = gateEnd + .39, b = W - .4;
      F.box(a, b, .03, 2.11, -1.53, -.71, mat(L.LEAF, 0x4a702e), 'u');
      hedge(F, a, b, -1.34, 2.91, random, lod, lod ? 1 : 5);
    }
  }
  const S = F.sub(0, 0, -front);
  if (villa) entry(S, w, h, style, lod);
  const accent = villa ? fronts[style] : variant % 2 ? terracotta : stone(0x946d58);
  for (let i = 0; i < bays; i++) {
    const u = (i - bays / 2) * stride, v = u + stride;
    const balcony = villa ? i === 0 || (style === 1 && i === bays - 1) : (i + variant) % 2 === 0;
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
  if (!lod) F.fine(() => tank(F.sub(0, h + 2, -.65 * d), random, false));
  // The narrow walls face the through roads on many I-8 plots. Keep
  // windows on all exposed walls even from the opposite carriageway.
  const depth = d - front;
  for (const side of [-1, 1]) {
    const end = F.sub(side * W, 0, -(d + front) / 2, -side * Math.PI / 2);
    const back = F.sub(0, 0, -d, Math.PI);
    const blank = side > 0 ? sides.r : sides.l;
    const count = Math.min(lod ? 2 : 4, Math.max(1, Math.floor(depth / 3.4)));
    const bay = depth / count;
    for (let j = 0; j < n; j++) {
      const y = j * step;
      back.wall(side * W * .51 - .89, side * W * .51 + .89, y + .8, y + 2.33, -.01, rooms(j, side + 2, variant));
      if (blank) continue;
      for (let i = 0; i < count; i++) {
        const x = (i + .5 - count / 2) * bay, r = Math.min(1.25, bay * .34);
        end.wall(x - r, x + r, y + .81, y + 2.43, -.022, rooms(j, i + 2 + side, variant));
        if (lod) continue;
        end.wall(x - .045, x + .045, y + .81, y + 2.43, -.006, steel);
        end.wall(x - r - .11, x + r + .11, y + 2.43, y + 2.61, -.014, ivory);
      }
      if (!lod) end.wall(-depth / 2 + .06, depth / 2 - .05, y + step - .16, y + step, -.015, accent);
    }
  }
}
