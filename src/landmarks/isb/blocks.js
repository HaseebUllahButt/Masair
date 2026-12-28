import { L, mat } from '../../city/placekit.js';
import { stone, steel, sides, ivory, bulb } from './stone.js';
import { board, offices, shop } from './streetParts.js';
import { tinted, officePane, warm, cool, lobby } from './windows.js';

const shadow = stone(0x2e444f), cream = stone(0xe0d4bb), warmStone = stone(0xcfac82);
const fascia = [0x377e91, 0x8d3531, 0x17654b, 0x34548b].map(c => stone(c, .13));

// A continuous pavement reaches the shop doors behind the row of columns.
function walk(F, w, setback, variant, pick, sheet, lod) {
  const count = Math.max(2, Math.min(8, Math.floor(w / 4.2)));
  const bay = (w - .6) / count;
  F.box(-w / 2, w / 2, 0, .16, -setback, 0, cream, 'ub');
  for (let i = 0; i <= count; i++) {
    const x = bay * (i - count / 2);
    F.box(x - .17, x + .17, .16, 4, -.65, -.24, ivory, 'tu');
    if (i === count) break;
    shop(F, sheet, i, pick, x, x + bay, setback, lod);
    F.wall(x + .06, x + bay - .06, 3.18, 4, -.15, fascia[(variant + i) % 4]);
    if (!lod) {
      F.box(x, x + bay, 3.96, 4.1, -setback, -.12, cream, 'tblr');
      F.box(x + .3, x + bay - .3, 3.8, 3.96, -1.42, -1.28, bulb, 't');
      const S = F.sub(x, .16, -setback);
      for (const u of [.05, bay * .35, bay * .65]) S.box(u, u + .08, 0, 3.5, .04, .13, steel, 'b');
      S.box(.12, bay * .32, 0, .6, .06, .34, shadow, 'b');
      S.box(bay * .67, bay - .08, 0, .6, .06, .34, shadow, 'b');
      S.wall(bay * .38, bay * .62, .12, 2.4, .08, tinted(0x43717a));
    }
  }
}

function publicFront(F, w, setback, n, lod) {
  const W = w / 2, z = -setback;
  for (const sign of [-1, 1]) {
    const a = sign > 0 ? 2.5 : -W, b = sign > 0 ? W : -2.5;
    F.box(a, b, 0, 1.05, -.45, -.08, warmStone, 'u');
    F.wall(a, b, 1.05, 2.15, -.22, shadow);
    F.box(a, b, 2.15, 2.28, -.34, -.1, cream, '');
    if (!lod) F.fine(() => {
      for (let x = a + .5; x < b - .1; x += .68)
        F.box(x - .04, x + .04, 1.05, 2.15, -.29, -.15, steel, 'ut');
    });
    F.box(2.65 * sign - .24, 2.65 * sign + .24, 0, 2.72, -.56, 0, ivory, 'u');
    F.tube(2.65 * sign, -.28, 2.72, 3.1, .16, .19, 6, bulb);
  }
  F.box(-3.05, 3.05, 3.65, 4.16, z, z + 2.2, ivory, 'b');
  F.wall(-2.32, 2.32, 0, 3.64, z + .06, lobby);
  if (lod) return;
  for (const x of [-2.65, 2.65]) F.tube(x, z + 1.8, 0, 3.65, .25, .24, 8, ivory);
  const archCount = Math.min(8, 2 * Math.floor(w / 7));
  const stride = (w - 1) / archCount;
  for (let i = 0; i < archCount; i++) {
    const x = -W + .5 + i * stride, y = 4 + (n - 2) * 3.45;
    F.arch(x, x + stride, y, y + 3.54, z + .16, z + .45, { a0: x + .24, a1: x + stride - .24,
      spring: y + 1.9, top: y + 3.05, pointed: true, seg: 6 }, cream);
  }
}

// The main entry often faces an inner lane at I-8 Markaz. The rider
// sees the ends of the plaza first. Continue the shop windows and signs
// around these corners, inside the same plot.
const displays = [L.PHONES, L.CLOTHES, L.BOOKS, L.MEDS];
const trades = ['phone', 'cloth', 'books', 'health'];
function shopEnds(F, w, depth, setback, sheet, pick, party, lod) {
  const mid = F.sub(0, 0, -(depth + setback) / 2);
  sides(mid, w, depth - setback, (S, half, i) => {
    if (!i || (i === 1 && party.r) || (i === 3 && party.l)) return;
    const count = Math.min(4, Math.max(1, Math.floor(half / 2.3)));
    const bay = (2 * half - .46) / count;
    for (let j = 0; j < count; j++) {
      const a = -half + .23 + j * bay, b = a + bay, key = pick + i * 7 + j;
      const k = key % trades.length;
      S.wall(a + .13, b - .13, .34, 3, -.12, mat(displays[k], 0xe0d8ca, 58), .72, .94, [1, 1]);
      S.wall(a + .04, b - .04, 3, 3.87, -.11, fascia[k]);
      board(S, sheet, trades[k], key, a + .12, b - .12, 3.04, .78, -.036, 60, lod);
      if (!lod) {
        S.wall(a + .09, b - .09, .1, .34, -.09, steel);
        S.wall(a + bay * .5 - .05, a + bay * .5 + .05, .34, 3, -.085, steel);
      }
    }
  });
}

// The lower walls stop behind the covered walk. Offices have stone floor
// edges. Newer buildings have vertical fins and an offset service core.
export function block(F, { kind, w, d, n, random, solid, sides: party, sheet, sector, out }, lod) {
  const civic = kind === 'government', glass = kind === 'glass';
  const setback = civic ? 4.4 : glass ? 1.65 : 2.45;
  const front = civic ? setback : .5, W = w / 2;
  const step = glass ? 3.7 : 3.45, h = 4 + (n - 1) * step;
  const variant = Math.floor(4 * random());
  const trim = civic ? cream : [ivory, stone(0xc2b5a9), stone(0xa4b3bc), cream][variant];
  const tint = [0x478f9d, 0x487990, 0x5595af, 0x467872][variant];
  solid(-W, W, -d, -setback, 0, 4);
  solid(-W, W, -d, -front, 4, h);
  if (glass) {
    const x = variant % 2 ? W * .56 : -W * .56;
    solid(x - .8, x + .8, -setback, -.04, 0, 4);
    solid(-1.9, 1.9, -setback, -.14, 3.4, 3.62);
  } else if (civic) {
    solid(-W, -2.4, -.56, 0, 0, 3.1);
    solid(2.4, W, -.56, 0, 0, 3.1);
    solid(-3.05, 3.05, -setback, -setback + 2.2, 3.65, 4.16);
    for (const x of [-2.65, 2.65]) solid(x - .25, x + .25, -setback + 1.55, -setback + 2.05, 0, 3.65);
  } else {
    const bays = Math.max(2, Math.min(8, Math.floor(w / 4.2)));
    for (let i = 0; i <= bays; i++) {
      const x = (w - .6) * (i / bays - .5);
      solid(x - .17, x + .17, -.65, -.24, 0, 4);
    }
  }
  if (out && !civic) for (const u of (w > 14 ? [-w * .24, w * .24] : [0])) {
    out.lights.push({ u, v: 0, d: -1, colour: 0xffe0af, power: .46, radius: 5 });
  }
  if (!F) return;
  if (lod === 2) {
    F.box(-W, W, 0, h, -d, -front, trim, 'u');
    F.wall(-W + .45, W - .45, 4, h - .6, .05 - front, tinted(tint));
    F.wall(-W + .3, W - .3, .25, 3.3, .06 - front, civic ? cool : warm);
    if (glass) F.box(-W * .7, W * .2, h, h + 2, -d * .75, -d * .35, trim, 'u');
    return;
  }
  const shops = kind === 'office' && (n <= 5 || sector === 4);
  const inset = shops ? .14 : 0;
  F.box(-W + inset, W - inset, 0, 4, -d + inset, -setback, trim, 'ut');
  F.box(-W + .14, W - .14, 4, h, .14 - d, -front, trim, '');
  const upper = F.sub(0, 0, -(d + front) / 2);
  sides(upper, w, d - front, (S, half, i) => {
    if ((i === 1 && party.r) || (i === 3 && party.l)) return;
    // Inset the side and rear windows so no part passes the boundary.
    const B = i ? S.sub(0, 0, -.16) : S;
    const margin = glass ? .27 : civic ? .8 : .48;
    const count = Math.max(1, Math.min(7, Math.floor(half * 2 / 3)));
    for (let k = 1; k < n; k++) {
      const y = 4 + step * (k - 1), sill = y + (glass ? .12 : .68);
      const pane = officePane(tint, k, variant);
      B.wall(-half + margin, half - margin, sill, y + step - .32, .12, pane);
    }
    // End walls at Markaz face the main streets. Use the same shop pools
    // as the arcade. Mount signs on the spandrels between glazing bands.
    if ((sector === 2 || sector === 4) && shops && i && half>3.5) {
      const count = Math.min(3,Math.floor(half/3.5));
      const bay = (2*half-.9)/count;
      for (let j=0;j<count;j++) {
        const a = -half+.45+j*bay;
        board(S,sheet,['office','health','print'][j],variant*5+j+i,a,a+bay-.22,7.22,.65,-.013,58,lod);
      }
      if (sector === 4 && n >= 4 && half > 5 && (i + variant) % 2) {
        board(S,sheet,'modern',variant+i,-half*.68,half*.68,10.67,.69,-.013,68,lod);
      }
      if ((!lod || sector === 4) && half>5) {
        const mid = half*(variant%2 ? .44 : -.44);
        if (!lod) for (const x of [mid-2.24,mid+2.24]) S.box(x-.04,x+.04,h-.19,h+1.6,-.34,-.18,steel,'u');
        board(S,sheet,'modern',i+variant,mid-2.6,mid+2.6,h+.28,1.33,-.15,69,lod);
      }
    }
    if (sector === 4 && glass && half > 4 && i && n >= 5) {
      // A tenant name on the top band facing the avenue.
      board(S,sheet,'office',variant+i,-3.4,3.4,h-1.77,1.35,-.013,67,lod);
    }
    // Leave the openings between the stone arches clear.
    const finTop = civic && !i ? h - step : h;
    if ((!lod || (shops && i)) && finTop > 4) for (let j = 1; j < count; j++) {
      const x = (j / count - .5) * (half * 2 - 2 * margin);
      const r = glass ? .08 : .145;
      if (lod) B.wall(x - r, x + r, 4, finTop, .154, trim);
      else B.box(x - r, x + r, 4, finTop, .12, i ? .155 : .33, glass ? steel : trim, 'bt');
    }
  });
  if (civic) publicFront(F, w, setback, n, lod);
  else if (glass) {
    F.wall(-W + .25, W - .25, .1, 4, .04 - setback, tinted(0x366371));
    const x = variant % 2 ? W * .56 : -W * .56;
    F.box(x - .8, x + .8, 0, 4, -setback, -.04, trim, 'bu');
    F.box(x - .8, x + .8, 4, h + 1.1, -front, -.04, trim, 'bu');
    F.box(-W * .7, W * .2, h, h + 2, -d * .75, -d * .35, trim, 'u');
    F.wall(-1.5, 1.5, 0, 3.4, .1 - setback, lobby);
    board(F, sheet, 'office', Math.floor(random() * 601), -1.49, 1.49, 2.6, .69, .24 - setback, 62, lod);
    F.box(-1.9, 1.9, 3.4, 3.62, -setback, -.14, steel, 'b');
  } else {
    const pick = Math.floor(random() * 601);
    walk(F, w, setback, variant, pick, sheet, lod);
    if (shops) shopEnds(F, w, d, setback, sheet, pick, party, lod);
    offices(F, sheet, w, n, step, random, lod);
  }
}
