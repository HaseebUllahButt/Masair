// Three addresses on Jinnah Avenue. Each retains its own footprint and distance switch.
import { L, mat, night } from '../../city/placekit.js';
import { landmark, sides, stone, bulb, ivory, steel } from './stone.js';
import { officePane, cool, tinted } from './windows.js';

const cladding = mat(L.METAL, 0xd9dede), teal = 0x5298ac, blue = 0x316f9e;
const tile = stone(0x226788, .1), sandstone = stone(0xe6d3aa, .07);
const dark = stone(0x253641), red = stone(0xab4341, .09);

function ribbon(F, w, low, top, floors, lod, color, gap, seed) {
  const n = lod === 2 ? 2 : floors;
  for (let j = 0; j < n; j++) {
    const y = low + j * (top - low) / n;
    F.wall(-w, w, y, low + (j + 1) * (top - low) / n - gap, .06, officePane(color, j, seed), .8, 1, [w / 2, 1]);
    if (!lod) for (let x = -w + 2.5; x < w - .1; x += 2.5)
      F.wall(x, x + .07, y, low + (j + 1) * (top - low) / n - gap, .08, steel);
    if (!lod && j) F.box(-w, w, y - .16, y, .06, .25, cladding, 'b');
  }
}

function entrance(F, w, h, rim, lod) {
  F.wall(-w, w, .08, h, .08, cool, .8, 1, [w / 2, 3]);
  for (const s of [-1, 1]) F.box(s * 5 - .76, s * 5 + .76, 0, h, .1, 1.9, rim, 'bu');
  F.box(-5.76, 5.76, h, h + 1.9, .1, 1.9, rim, 'b');
  if (lod < 2) {
    F.box(-4.24, 4.24, 4.2, 4.6, .09, 2, cladding, 'b');
    F.box(-4, 4, 4, 4.2, 1.8, 2, bulb, 't');
    for (let x = -4; x <= 4; x += 2) F.box(x - .09, x + .09, 0, 4.2, .11, .25, steel, 'bt');
  }
}

function exchange(F, lod) {
  F.box(-19.6, 19.6, 0, 12, -65, -2.2, cladding, 'u');
  entrance(F.sub(0, 0, -2.2), 18.6, 12, red, lod);
  F.box(-9, 9, 12, 67, -38, -29.1, dark, 'fb');
  for (const [z, d, h] of [[-17.1, 24, 76], [-51.4, 26.8, 71]]) {
    const B = F.sub(0, 0, z);
    B.box(-19, 19, 12, h, -d / 2, d / 2, cladding, 'u');
    sides(B, 38, d, (S, w, i) => {
      if (i % 2 && lod < 2) {
        const B = S.sub(-2.1, 0, 0);
        ribbon(B, w - 4.7, 13, h - 1.5, 17, lod, blue, .26, z < -30 ? 3 : 1);
        S.wall(w - 5.6, w - 2.4, 13, h - 1.5, .08, tinted(0x1d506c), 1, 1, [1, 16]);
        if (!lod) for (let x = -5; x <= 1; x++) S.bar([x, h - 13, .12], [x, h - 1.5, .12], .06, ivory);
        return;
      }
      if (i !== 0 || z < -30) {
        ribbon(S, w - 3, 13, h - 1.5, 17, lod, blue, .26, z < -30 ? 3 : 1);
        return;
      }
      // Shallow bowed face between two tall stone cheeks.
      const n = [10, 6, 3][lod], count = lod === 2 ? 2 : 18;
      const p = (j, y) => [24 * j / n - 12, y, .1 + 1.75 * Math.sin(j * Math.PI / n)];
      for (let j = 0; j < n; j++) for (let k = 0; k < count; k++) {
        const a = 12 + 62 * k / count, b = 12 + 62 * (k + 1) / count;
        S.face([p(j, a), p(j + 1, a), p(j + 1, b), p(j, b)], officePane(blue, k, 1));
        if (lod < 2) S.bar(p(j, b), p(j + 1, b), .085, ivory);
        if (!lod) S.bar(p(j, a), p(j, b), .046, steel);
      }
      if (lod < 2) for (let j = 2; j < n - 1; j++) S.bar(p(j, 62), p(j, 74), .055, ivory);
      S.box(12.4, 18.6, 29, 46, 0, 1.5, dark, 'b');
      S.wall(12.6, 18.4, 29.2, 45.8, 1.51, mat(L.METAL, 0x376488, night(.36)));
    });
  }
}

function telecom(F, lod) {
  F.box(-15, 14, 0, 9, -62, -2.1, cladding, 'u');
  entrance(F.sub(0, 0, -2.1), 13.6, 7, steel, lod);
  F.box(-9, 9, 9, 94, -32, -23, dark, 'fb');
  for (const rear of [false, true]) {
    const w = rear ? 32 : 25, d = rear ? 30 : 20;
    const S = F.sub(rear ? 0 : 1, 0, rear ? -47 : -13);
    const ledge = rear ? 78 : 70, top = ledge + 13;
    S.box(-w / 2, w / 2, 9, ledge, -d / 2, d / 2, cladding, 'u');
    sides(S, w, d, (B, half) => ribbon(B, half - .45, 9, ledge, rear ? 16 : 15, lod, teal, rear ? 1.55 : .72, rear ? 2 : 0));
    S.tube(0, 0, ledge, top, 9.5, 9.5, lod === 2 ? 6 : 16, tinted(teal), false);
    if (lod < 2) for (let j = 1; j <= 3; j++)
      S.tube(0, 0, ledge + j * 3, ledge + j * 3 + .46, 9.66, 9.66, 16, steel);
    S.box(-w / 2, w / 2, top, top + 2, -d / 2, d / 2, cladding, '');
    if (rear) {
      for (let j = -1; j <= 1; j++) {
        const x = j * 10.5;
        const R = S.sub(x, 0, 0);
        R.prism([[-5.25, -15], [-5.25, 15], [5.25, 15], [5.25, -15]], 93, 97, ivory);
        R.face([[-5.25, 97, 15], [5.25, 97, 15], [5.25, 113, -7], [-5.25, 113, -7]], tinted(teal));
        R.box(-5.25, 5.25, 97, 113, -15, -7, cladding, 'fu');
        for (const s of [-1, 1]) {
          const side = [[5.25 * s, 97, 15], [5.25 * s, 97, -7], [5.25 * s, 113, -7]];
          if (s === j) R.face(s > 0 ? side : side.reverse(), cladding);
          if (lod < 2 && s === j) R.bar(side[0], side[2], .21, ivory);
        }
      }
    } else {
      const orange = stone(0xec803a, .15);
      S.box(-12.5, 12.5, 85, 101, -10, 10, orange, 'u');
      S.box(-.36, .36, 9, 101, 10, 10.55, dark, '');
      S.wall(-4.5, 4.5, 86, 95, 10.1, cool);
      S.box(-12.5, -8.6, 10, 83, 10, 10.5, ivory, '');
      if (lod < 2) for (let k = 0; k < 6; k++) S.wall(-12, -9, 22 + k * 7, 27 + k * 7, 10.51, orange);
    }
  }
}

function arches(F, y, r) {
  for (let j = -1; j <= 1; j++) {
    const x = j * 2.1;
    const p = [[x - .9, y, r], [x - .9, y + 1.55, r], [x, y + 2.2, r], [x + .9, y + 1.55, r], [x + .9, y, r]];
    for (let i = 0; i < 4; i++) F.bar(p[i], p[i + 1], .075, tile);
  }
}

function saudi(F, lod) {
  F.box(-15.3, 15.3, 0, 10, -73.5, -2.1, sandstone, 'u');
  entrance(F.sub(0, 0, -2.1), 11, 8, tile, lod);
  F.box(-12.4, 12.4, 10, 15, -24, -4, sandstone, 'u');
  if (lod < 2) for (const x of [-8, 0, 8]) arches(F.sub(x, 0, -4), 11, .09);
  for (let i = -1; i <= 1; i++) {
    const h = i ? 66 : 72;
    const B = F.sub(i * 10, 0, -47);
    const d = i ? 22 : 20;
    B.prism([[-5, d - 1.3], [-3.7, d], [3.7, d], [5, d - 1.3], [5, -d + 1.3], [3.7, -d], [-3.7, -d], [-5, -d + 1.3]], 10, h, sandstone);
    for (const S of [B.sub(0, 0, d), B.sub(0, 0, -d, Math.PI)]) {
      if (lod < 2) arches(S, h - 3.8, .08);
      for (const s of [-1, 1]) {
        const x = s * 3.3;
        if (i) S.wall(x - .35, x + .35, 11, h - 5, .04, tinted(0x394a52), .8, 1, [1, 15]);
        else S.box(x - .15, x + .15, 11, h - 6, 0, .14, tile, 'b');
      }
      if (!i && lod < 2) for (const y of [16, 34, 52]) {
        S.wall(-3, 3, y - 2.9, y, .03, dark);
        S.wall(-2.6, 2.6, y, y + 7, .06, mat(L.JALI, 0xc6a47d, night(.11)));
        for (const v of [2.3, 4.6]) S.wall(-2.6, 2.6, y + v, y + v + .25, .08, sandstone);
        const p = [[-2.66, y, .1], [-2.66, y + 7, .1], [0, y + 9, .1], [2.66, y + 7, .1], [2.66, y, .1]];
        for (let k = 0; k < 5; k++) S.bar(p[k], p[(k + 1) % 5], .11, tile);
        arches(S, y + 10, .08);
      }
    }
    if (i) {
      const S = B.sub(i * 5, 0, 0, -i * Math.PI / 2);
      for (let u = -18; u <= 18; u += 4) S.wall(u - .45, u + .45, 11, h - 5, .04, tinted(0x364455), 1, 1, [1, 15]);
    }
  }
}

const lights = [{ u: 0, v: 0, d: 2, colour: 0xffdfab, power: .8, radius: 9 }];
export default [
  landmark('ufoneTower', -700.5, -12312.5, 148, [33.9, 63.1, 113.3], telecom, { lights }),
  landmark('iseTower', -655.4, -12340.8, 147.4, [39.7, 65.2, 76.2], exchange, { lights }),
  landmark('saudiPakTower', -122.9, -12668.8, 147.1, [31, 73.8, 72], saudi, { lights }),
];
