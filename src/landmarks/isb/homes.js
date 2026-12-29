import { L, mat } from '../../city/placekit.js';
import { stone, steel, ivory, bulb } from './stone.js';
import { rooms, tinted, warm } from './windows.js';
import { hedge } from './green.js';
import { shrub } from '../../city/isb.js';
import { tank, cooler2, solar, laundry } from '../../city/props.js';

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
  if (lod) {
    for (const x of [-W+.19,end+.18,W-.19]) F.wall(x-.18,x+.18,0,2.34,-.07,wall);
    return;
  }
  for (const x of [-W + .19, end + .18, W - .19]) {
    F.box(x - .18, x + .18, 0, 2.22, -.44, -.07, wall, 'u');
    F.box(x - .17, x + .17, 2.22, 2.42, -.4, -.08, bulb, 'u');
  }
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

const blot = mat(L.STAIN, 0x77624d), brass = mat(L.METAL, 0xc19c5e);
const foliage = mat(L.LEAF, 0x597237);

function strip(F, a, b, lod, R) {
  if (lod) {
    F.wall(a,b,0,.67,.89,foliage);
    return;
  }
  F.box(a,b,0,.24,.08,.98,ivory,'u');
  F.box(a+.06,b-.06,.24,.62,.17,.89,foliage,'u');
  for (let x=a+.6; x<b-.45; x+=Math.max(1.42,(b-a)/2)) {
    const [u,y,v] = F.at(x,.58,.53);
    shrub(F.m,{ x:u, y, z:v, r:.38, h:R.in(.33,.91), bloom:R.is(.28) },true);
  }
}

// Keep the wall, its planting and all projections inside the surveyed
// rectangle. Many I-8 houses face a lane and show their end to the rider.
export function home(F, options, lod) {
  const { sector, kind, w, d, out, solid, random } = options;
  if (!sector) return house(F,options,lod);
  const villa = kind === 'villa';
  const side = w >= 11 ? 1.48 : 0;
  const front = d >= (villa ? 10 : 7.2) ? 1.11 : 0;
  const W = w/2-side;
  const shift = (a,b,c,e,y,h) => solid(a,b,c-front,e-front,y,h);
  house(F?.sub(0,0,-front), { ...options, w: W*2, d: d-front, solid:shift, inset:side }, lod);
  if (out) for (const list of [out.things,out.trees,out.lights]) for (const item of list) item.d -= front;
  if (front) {
    const end = Math.min(5.4,W*.96)-W, a = end+.46;
    solid(a,W-.08,-front,0,0,1.55);
    if (!villa) solid(-W,W,-front-.44,-front-.07,0,2.42);
    if (F && lod<2) {
      const S = F.sub(0,0,-front);
      if (!villa) yard(S,W,end,paint[1],lod,0,1);
      strip(S,a,W-.08,lod,random);
      // Slope the tiled apron down from the gate to the edge of the plot.
      const l = .38-W, r = end-.04;
      S.face([[l,.012,front],[r,.012,front],[r,.135,0],[l,.135,0]],fronts[1]);
      for (const x of [l,r]) {
        const u = x===l ? x-.1 : x+.1;
        const edge = [[x,.012,front],[u,.012,front],[u,.135,0],[x,.135,0]];
        S.face(u>x ? edge : edge.reverse(),ivory);
        const lip = [[u,0,front],[u,.012,front],[u,.135,0],[u,0,0]];
        S.face(u<x ? lip : lip.reverse(),ivory);
      }
    }
  }
  if (!side) return;
  for (const sign of [-1,1]) {
    const u = sign*(W+.34), half = (d-front)/2-.02;
    solid(Math.min(sign*W,sign*w/2), Math.max(sign*W,sign*w/2), -d,-front,0,2.02);
    if (!F || lod===2) continue;
    const S = F.sub(u,0,-front-half,-sign*Math.PI/2);
    if (lod) {
      S.wall(-half,half,0,1.77,0,paint[1]);
      strip(S,-half+.16,half-.16,lod,random);
      continue;
    }
    S.box(-half,half,0,1.66,-.29,-.045,paint[1],'u');
    S.box(-half,half,1.66,1.79,-.32,0,steel,'u');
    for (let x=-half+.18; x<half-.13; x+=3.37) {
      S.box(x-.13,x+.13,0,1.96,-.32,.06,fronts[0],'u');
      S.wall(x+.16, Math.min(half,x+1.66),.01,1.52,-.027,blot);
    }
    strip(S,-half+.16,half-.16,lod,random);
  }
}

function house(F, { w, d, n, random, kind, solid, sides, out, sector, inset }, lod) {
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
  if (villa && sector && front>3.5) solid(.18-W,gateEnd,-front,-.46,2.59,2.82);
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
    if (sector && front>3.5) {
      if (!lod) F.box(.18-W, gateEnd,2.59,2.82,-front,-.46,fronts[style],'b');
      F.wall(.28-W,gateEnd-.14,2.65,2.73,-.45,bulb);
      if (!lod) {
        F.box(.14-W,.33-W,0,2.59,-.76,-.49,ivory,'ut');
        F.box(gateEnd-.22,gateEnd-.03,0,2.59,-.76,-.49,ivory,'ut');
        F.wall(gateEnd+.39,W-.4,.02,1.44,-.095,blot);
        for (let x=gap-W+.4; x<gateEnd-.22; x+=.72) {
          F.wall(x-.17,x+.17,.64,1.36,-.062,brass);
          F.wall(x-.1,x+.1,.75,1.25,-.051,gate);
        }
      }
    }
    if (d >= 8) {
      const a = gateEnd + .39, b = W - .4;
      F.box(a, b, .03, 2.11, -1.53, -.71, mat(L.LEAF, 0x4a702e), 'u');
      if (!sector || !lod) hedge(F, a, b, -1.34, 2.91, random, lod, sector ? 2 : lod ? 1 : 5);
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
      if (sector && !villa && (i+j+variant)%3===1 && !lod)
        laundry(S,u+.12,v-.36,y+2.21,.95,random);
      if (!lod) S.fine(() => {
        for (const a of [u, v]) S.box(a - .04, a + .04, y, y + 1, 0, 1.18, steel, 'b');
        S.bar([u, y + 1, 1.14], [v, y + 1, 1.14], .055, steel);
        S.wall(u + .05, v - .05, y + .09, y + .75, 1.17, mat(L.JALI, 0xd7c6ad));
      });
    }
  }
  F.box(-W * .4, W * .4, h + .38, h + 2, -.8 * d, -.51 * d, wall, 'u');
  if (!lod) {
    const roof = F.sub(0, h + 2, -.65 * d);
    if (sector) {
      tank(roof,random,true);
      if (w>8.4 && d>=9) solar(F.sub(W*.67,h+.38,-.66*d,Math.PI/2),random);
      else if (d>13) solar(F.sub(0,h+.38,-.9*d),random);
    } else F.fine(() => tank(roof, random, false));
  }
  // The narrow walls face the through roads on many I-8 plots. Keep
  // windows on all exposed walls even from the opposite carriageway.
  const depth = d - front;
  for (const side of [-1, 1]) {
    const end = F.sub(side * W, 0, -(d + front) / 2, -side * Math.PI / 2);
    const back = F.sub(0, 0, -d, Math.PI);
    const blank = side > 0 ? sides.r : sides.l;
    const count = Math.min(lod ? 2 : 4, Math.max(1, Math.floor(depth / 3.4)));
    const bay = depth / count;
    if (!blank && inset && depth>3.4 && !lod) {
      const u = -depth/2+.2;
      end.wall(u,u+.86,.12,h+.16,-.031,blot);
      cooler2(end.sub(0,0,-.06),u,step-.78,.47,random);
    }
    for (let j = 0; j < n; j++) {
      const y = j * step;
      back.wall(side * W * .51 - .89, side * W * .51 + .89, y + .8, y + 2.33, -.01, rooms(j, side + 2, variant));
      if (blank) continue;
      for (let i = 0; i < count; i++) {
        const x = (i + .5 - count / 2) * bay, r = Math.min(1.25, bay * .34);
        end.wall(x - r, x + r, y + .81, y + 2.43, -.022, rooms(j, i + 2 + side, variant));
        if (!villa && inset && i===count-1 && j>0 && bay>2.2 && (!lod || j===1)) {
          end.box(x-r-.14,x+r+.14,y-.17,y,-.04,1.08,ivory,'b');
          end.wall(x-r-.14,x+r+.14,y,y+.88,1.065,mat(L.JALI,0x586167));
          if (!lod) {
            for (const u of [x-r-.12,x+r+.12]) end.box(u-.02,u+.02,y,y+.92,-.04,1.08,steel,'ut');
            if ((j+variant+side)%2===0) laundry(end,x-r+.06,x+r-.27,y+2.25,.9,random);
          }
        }
        if (lod) continue;
        end.wall(x - .045, x + .045, y + .81, y + 2.43, -.006, steel);
        end.wall(x - r - .11, x + r + .11, y + 2.43, y + 2.61, -.014, ivory);
      }
      if (!lod) end.wall(-depth / 2 + .06, depth / 2 - .05, y + step - .16, y + step, -.015, accent);
    }
  }
}
