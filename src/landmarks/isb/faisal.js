// The hall is 200 m behind the front of the court. Its four roof ridges
// meet above the triangular screens. Each valley runs to a minaret.
import { L, mat, night } from '../../city/placekit.js';
import { bulb, ivory, landmark, stone, steel } from './stone.js';

const marble = stone(0xebe9de, .08), sunlit = stone(0xfffbf0, .17);
const joint = stone(0x6f726c), recess = stone(0x353e40), floor = mat(L.STONE, 0xe0d5bf);
const grille = mat(L.JALI, 0xf5ead3, night(.11));
const bronze = mat(L.METAL, 0xaa813c, night(.4));

function needle(F, lod) {
  const n = lod === 2 ? 4 : 8;
  F.lathe(0, 0, [[5, 4], [2.9, 13], [2.45, 70]], n, marble);
  F.tube(0, 0, 70, 74, 2.45, 2.45, n, recess, false);
  F.tube(0, 0, 74, 89, 2.45, .12, n, sunlit, false);
  if (lod === 2) return;
  F.tube(0, 0, 89, 90, .15, .04, n, bronze);
  for (let i = 0; i < 4; i++) {
    const S = F.sub(0, 0, 0, i * Math.PI / 2);
    S.bar([0, 4, 5], [0, 13, 2.9], .46, sunlit);
    S.bar([0, 13, 2.9], [0, 74, 2.45], .37, sunlit);
    S.bar([0, 74, 2.45], [0, 88.5, .19], .2, ivory);
    if (!lod) {
      S.bar([.42, 13, 2.8], [.42, 70, 2.35], .07, joint);
      S.bar([-.42, 13, 2.8], [-.42, 70, 2.35], .07, joint);
    }
  }
  for (const y of [70, 72, 74]) F.tube(0, 0, y - .15, y + .15, 2.53, 2.53, n, bulb);
  if (!lod) for (let y = 15; y < 70; y += 3.5) {
    const r = 2.94 - (y - 13) * .45 / 57;
    F.tube(0, 0, y, y + .08, r, r, n, joint, false);
  }
}

function tent(F, lod) {
  const peak = [0, 44, 0], crown = [0, 33, 35];
  for (let i = 0; i < 4; i++) {
    const S = F.sub(0, 0, 0, i * Math.PI / 2);
    const a = [-38, 4, 38], b = [38, 4, 38];
    S.face([a, b, crown], recess);
    S.face([a, crown, peak], sunlit);
    S.face([crown, b, peak], marble);
    const step = [2, 4, 7][lod];
    for (let x = -34; x <= 34; x += step) {
      const h = 29 * (1 - Math.abs(x) / 38);
      const z = 38.15 - h * 3 / 29;
      const w = lod === 2 ? 1.9 : step * .36;
      S.face([[x - w, 4, 38.15], [x + w, 4, 38.15], [x + w, 3 + h, z],
        [x, 4 + h, z], [x - w, 3 + h, z]], i === 0 ? grille : marble);
      if (!lod) S.bar([x, 4, 38.2], [x, 4 + h, z + .1], .24, ivory);
    }
    if (lod < 2) {
      for (const p of [a, b]) S.bar(p, crown, .93, sunlit);
      S.bar(b, peak, .48, joint);
      S.bar(crown, peak, .39, ivory);
      S.bar([0, 43, 2.5], [0, 49, 1.9], .9, sunlit);
      for (let j = -2; j <= 2; j++) {
        const x = j * 3.4;
        S.wall(x - 1.48, x + 1.48, 4, 7.8, 38.55, i === 0 ? bronze : grille);
      }
    }
  }
  F.tube(0, 0, 44, 53, .66, .09, 6, bronze, false);
}

function gallery(F, length, lod) {
  const a = length / 2;
  F.box(-a, a, 9.1, 9.65, -5, 5, marble, '');
  if (lod === 2) return;
  const count = Math.round(length / (lod ? 9 : 5));
  for (let i = 0; i <= count; i++) {
    const u = (length - .6) * (i / count - .5);
    F.box(u - .28, u + .28, 4, 9.1, -4.6, -4, ivory, 'ut');
    if (!lod) {
      F.box(u - .28, u + .28, 4, 9.1, 4, 4.6, ivory, 'ut');
      F.box(u - .12, u + .12, 9.65, 9.83, -5, 5, ivory, 'u');
      if (i % 2) F.box(u - .6, u + .6, 8.95, 9.1, -.45, .45, bulb, 't');
    }
  }
  if (!lod) for (let z = -4; z <= 4; z += 2) F.box(-a, a, 9.65, 9.78, z - .09, z + .09, ivory, 'u');
}

function court(F, lod, landing) {
  F.box(-54, 54, 0, 4, -53, 51, floor, 'u');
  F.box(-67.96, 67.96, 0, 4, 51, 193, floor, 'u');
  for (const s of [-1, 1]) {
    gallery(F.sub(s * 62.96, 0, 119, Math.PI / 2), 136, lod);
    if (lod < 2) {
      const side = F.sub(s * 67.96, 0, 122, -s * Math.PI / 2);
      for (let i = -67; i < 68; i += lod ? 10 : 4)
        side.wall(i, i + (lod ? 8 : 3.3), .45, 3.45, .03, grille);
    }
  }
  gallery(F.sub(0, 0, 192), 135.3, lod);
  if (lod === 2) return;
  // Steps reach the open central court. Pale marble bands run to the fountain.
  for (let i = 0; i < 20; i++) {
    const y = 4 + (landing-4)*i/20;
    F.box(-22,22,landing-.25,y,193+.35*i,193.35+.35*i,marble,'ub');
  }
  for (const s of [-1, 1]) {
    F.box(s * 19 - 1, s * 19 + 1, 4, 4.03, 51, 193, ivory, 'fblru');
    F.box(-58, 58, 4, 4.035, 126 + s * 19 - 1, 126 + s * 19 + 1, ivory, 'fblru');
  }
  const pool = F.sub(0, 4, 126);
  pool.prism([[-17, 11], [-11, 17], [11, 17], [17, 11], [17, -11], [11, -17], [-11, -17], [-17, -11]], 0, .42, ivory,
    { top: mat(L.METAL, 0x3699a3, night(.14)) });
  pool.tube(0, 0, .42, 1.2, 3.8, 2, 12, marble);
  pool.tube(0, 0, 1.2, 2.2, 2, 3.2, 12, sunlit);
  if (!lod) {
    for (let i = 0; i < 8; i++) {
      const P = pool.sub(0, 0, 0, i * Math.PI / 4);
      P.bar([0, .42, 9], [0, 1.95, 6], .12, sunlit);
      P.bar([0, 1.95, 6], [0, 2.2, 3], .12, sunlit);
    }
    for (const x of [-46, 46]) for (const z of [66, 96, 156, 176]) {
      F.tube(x, z, 4, 8.5, .12, .08, 6, steel);
      F.tube(x, z, 8.5, 9.2, .38, .32, 8, bulb);
      F.dome(x, z, 9.2, .38, .27, bronze);
    }
  }
}

function draw(frame, lod) {
  const F = frame.sub(0, 0, -200);
  court(F, lod, Math.min(0,frame.ground(0,0)));
  tent(F, lod);
  for (const x of [-46.5, 46.5]) for (const z of [-46.5, 46.5]) needle(F.sub(x, 0, z), lod);
}

export default landmark('faisalMosque', -2391.2, -14387.1, 76, [136, 260, 90], draw, {
  lights: [-18, 18].map(u => ({ u, v: 0, d: 1, colour: 0xffda9c, power: .65, radius: 11 })),
});
