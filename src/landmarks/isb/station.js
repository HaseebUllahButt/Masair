// These two models need their own sites. Do not put either on a housing plot.
import { L, mat, night } from '../../city/placekit.js';
import { stone, steel, ivory, bulb } from './stone.js';
import { board } from './streetParts.js';
import { tinted, warm, cool } from './windows.js';

const red = stone(0xb42b31, .11), yellow = stone(0xeac351, .26), ink = stone(0x222e38);
const paving = mat(L.CONCRETE, 0xb5b1a7), white = mat(L.METAL, 0xe6f2ed, night(.64));

// Sample prices in two rows of white digits. No sign texture or brand art.
const segments = ['abcdef', 'bc', 'abged', 'abgcd', 'fgbc', 'afgcd', 'afgecd', 'abc', 'abcdefg', 'abcdfg'];
function price(F, color, lod) {
  F.box(-.86, .86, 0, 4.82, -.18, .18, ink, 'u');
  F.box(-.9, .9, 4.82, 5.42, -.21, .21, color[0], 'u');
  for (const S of [F, F.sub(0, 0, 0, Math.PI)]) {
    S.wall(-.86, .86, 1.1, 1.36, .19, color[1]);
    for (let i = 0; i < 2; i++) {
      const y = 1.8 + i * 1.38;
      S.wall(-.79, .79, y + .81, y + 1.02, .19, color[i]);
      if (lod) continue;
      S.fine(() => {
        for (let j = 0; j < 3; j++) {
          const x = -.59 + j * .43;
          const list = segments[[[2, 7, 6], [2, 6, 4]][i][j]];
          for (const [k, dy] of [['a', .62], ['g', .31], ['d', 0]])
            if (list.includes(k)) S.wall(x, x + .32, y + dy, y + dy + .046, .2, white);
          for (const [k, dx, dy] of [['b', .274, .31], ['c', .274, 0], ['e', 0, 0], ['f', 0, .31]])
            if (list.includes(k)) S.wall(x + dx, x + dx + .046, y + dy + .046, y + dy + .31, .2, white);
        }
      });
    }
  }
}

function pumps(F, { w, d, random, solid, out, sheet }, lod) {
  const W = w / 2, z = -d * .4, a = -.66 * d, b = -.14 * d;
  const n = w < 24 ? 2 : 3;
  const color = random() < .5 ? [stone(0x23875a, .23), stone(0x3276bd, .33)] : [red, yellow];
  const sign = W - 1.06;
  solid(sign - .9, sign + .9, -1.06, -.64, 0, 5.42);
  if (out) for (const side of [-1, 1]) {
    const x = (.325 * w - 2.78) * side;
    out.things.push({ t: 'car', u: x, d: z, turn: side * 90, v: .035 });
    out.people.push({ kind: side < 0 ? 'man' : 'youth', pose: 'stand', u: x + side * 1.42, d: z + side * 1.35, look: -90 * side, v: .035 });
    out.lights.push({ u: x, v: 0, d: z, colour: 0xe8f7ff, power: 1, radius: 7 });
  }
  solid(-W + .6, W - .6, a, b, 5.3, 6.25);
  solid(-W * .68, W * .68, -d, -.76 * d, 0, 4);
  for (let i = 0; i < n; i++) {
    const x = .65 * w * (i / (n - 1) - .5);
    solid(x - .75, x + .75, z - 2.55, z + 2.55, 0, 2.4);
    solid(x - .24, x + .24, z - .24, z + .24, 2.4, 5.3);
    if (!F || (lod === 2 && i === 1 && n === 3)) continue;
    F.box(x - .24, x + .24, 0, 5.3, z - .24, z + .24, ivory, 'ut');
    if (lod === 2) continue;
    F.box(x - .75, x + .75, 0, .18, z - 2.55, z + 2.55, paving, 'u');
    for (const s of [-1, 1]) {
      const S = F.sub(x, .18, z + 1.57 * s, s * Math.PI / 2);
      S.box(-.66, .66, 0, 2.1, -.38, .38, ivory, 'u');
      S.box(-.69, .69, 2.1, 2.22, -.39, .39, color[0], 'u');
      for (const T of [S, S.sub(0, 0, 0, Math.PI)]) {
        T.wall(-.45, .45, 1.23, 1.83, .4, ink);
        if (lod) continue;
        T.fine(() => {
          T.wall(-.37, .37, 1.42, 1.68, .42, cool);
          T.wall(-.62, .62, .12, .78, .4, color[1]);
          T.bar([-.59, 1.72, .46], [-.86, .36, .45], .04, ink);
          T.bar([-.86, .36, .45], [-.62, .73, .46], .04, ink);
        });
      }
    }
    if (!lod) for (const s of [-1, 1]) for (const t of [-1, 1])
      F.box(x + s * 1.7 - .33, x + s * 1.7 + .33, 5.16, 5.23, z + t * 3 - .54, z + t * 3 + .54, white, 't');
  }
  if (!F) return;
  F.box(.6 - W, W - .6, 5.3, 6.25, a, b, color[0], '');
  F.box(-W * .68, W * .68, 0, 4, -d, -.76 * d, ivory, 'u');
  F.wall(-W * .61, W * .61, .2, 2.85, .08 - .76 * d, warm);
  if (lod === 2) return;
  price(F.sub(sign, 0, -.85), color, lod);
  board(F, sheet, 'grocery', Math.floor(random() * 301), -1.72, 1.72, 3.09, .78, .19 - .76 * d, 67, lod);
  F.box(.55 - W, W - .55, 5.28, 5.51, a - .05, b + .05, color[1], 'tu');
  F.box(.59 - W, W - .59, 5.23, 5.28, a, b, ink, 't');
  F.box(-W, W, 0, .035, -d, 0, paving, 'fblru');
  F.wall(-W * .68, W * .68, 3.04, 3.92, .09 - .76 * d, color[0]);
  if (!lod) for (let x = -.56 * W; x <= .56 * W; x += 2)
    F.box(x - .05, x + .05, 0, 2.95, .08 - .76 * d, .19 - .76 * d, steel, 'b');
}

function metro(F, { w, d, random, solid }, lod) {
  const W = w / 2, count = Math.max(4, Math.min(16, Math.round(w / 5)));
  const step = (w - 1) / count, high = 4.5 + random() * .55;
  solid(-W, W, -d, 0, 0, .8);
  solid(-W, W, -d, 0, high, high + .72);
  for (const s of [-1, 1]) {
    const z = s > 0 ? -.4 : .4 - d;
    solid(.4 - W, W - .4, z - .1, z + .1, .8, high);
  }
  if (!F) return;
  F.box(-W, W, 0, .8, -d, 0, paving, 'u');
  if (lod === 2) {
    F.box(-W, W, high, high + .6, -d, 0, red, '');
    F.box(.45 - W, W - .45, .8, high, .42 - d, -.42, tinted(0x527b86), 'ut');
    F.wall(.45 - W, W - .45, high - .38, high, -.4, cool);
    return;
  }
  const panels = lod ? 4 : 10;
  const end = (x, j) => [x, high + .72 * Math.sin(Math.PI * j / panels), -d * j / panels];
  for (let j = 0; j < panels; j++) {
    const roof = [end(-W, j), end(W, j), end(W, j + 1), end(-W, j + 1)];
    F.face(roof, red);
    F.face(roof.reverse(), ivory);
  }
  for (const s of [-1, 1]) {
    const S = s > 0 ? F.sub(0, 0, -.4) : F.sub(0, 0, .4 - d, Math.PI);
    S.box(.4 - W, W - .4, high - .3, high, -.11, .11, ivory, 't');
    S.wall(.41 - W, W - .41, high - .38, high - .3, .08, white);
    S.wall(.41 - W, W - .41, high - .28, high - .05, .12, red);
    for (let j = 0; j < count; j++) {
      const x = .5 - W + j * step;
      S.wall(x, x + step, .8, high - .38, 0, j % 5 === 2 ? cool : tinted(0x7198a3));
      if (lod) continue;
      S.box(x - .095, x + .095, .8, high, -.09, .09, ivory, 'ut');
      S.wall(x, x + step, 1.25, 1.48, .04, red);
      S.wall(x, x + step, 3.15, 3.27, .04, ivory);
      S.wall(x + step * .49, x + step * .51, .8, 3.15, .04, ivory);
      if (j % 4 === 1) {
        S.box(x + .24, x + step - .24, 3.28, 4.05, 0, .16, ink, 'b');
        S.wall(x + .4, x + step - .4, 3.42, 3.5, .17, yellow);
        S.wall(x + .4, x + .7, 3.61, 3.89, .17, bulb);
      }
    }
    if (!lod) {
      S.box(W - .6, W - .4, .8, high, -.09, .09, ivory, 'ut');
      const x = s * (W - .1);
      const edge = j => {
        const [u, y, v] = end(x, j);
        return [u, y, Math.max(.09 - d, Math.min(-.09, v))];
      };
      for (let j = 0; j < panels; j++) F.bar(edge(j), edge(j + 1), .09, ivory);
    }
  }
}

export function station(F, plot, lod) {
  if (plot.kind === 'metro') metro(F, plot, lod);
  else pumps(F, plot, lod);
}
