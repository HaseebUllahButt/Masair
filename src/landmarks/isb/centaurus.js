// The long roof dips between the two outer towers. The narrow ends face Jinnah Avenue.
import { L, mat } from '../../city/placekit.js';
import { landmark, stone, glass, bulb, ivory, steel } from './stone.js';

const silver = mat(L.METAL, 0xd1d7d7), shadow = stone(0x283640);
const panels = [0xad8a62, 0xd1af7d, 0x926d52, 0xe1bf8c, 0xc09366].map(c => stone(c, .07));
const pane = i => glass([0x29617c, 0x347595, 0x4b849b][i % 3], i);
const wave = x => 21.5 - 4.8 * Math.cos(x * Math.PI / 54) - 8 * (Math.abs(x) / 89) ** 8;
const towers = [[-72.5, -42.8, 23, 54], [-15.6, -41.4, 22, 54], [36.7, -43.4, 23.6, 52]];

function podium(F, lod) {
  const n = [72, 24, 12][lod];
  for (let j = 0; j < n; j++) {
    const a = 177.8 * j / n - 88.9, b = 177.8 * (j + 1) / n - 88.9;
    const h = wave(a), k = wave(b);
    F.face([[a, h, -.6], [b, k, -.6], [b, k, -75.3], [a, h, -75.3]], silver);
    for (const s of [-1, 1]) {
      const z = s === 1 ? -1 : -74.9;
      const face = (p, mt) => F.face(s === 1 ? p : p.reverse(), mt);
      face([[a, 0, z], [b, 0, z], [b, k, z], [a, h, z]], panels[1]);
      if (lod === 2) continue;
      const r = z + s * .32;
      face([[a, h - .95, r], [b, k - .95, r], [b, k, r], [a, h, r]], steel);
      if (!lod) {
        for (let i = 0; i * .84 < Math.min(h, k) - 2; i++) {
          const y = .84 * i;
          const color = panels[(j * 17 + i * 11 + (j ^ i) * 3) % 5];
          face([[a, y, z], [b, y, z], [b, y + .81, z], [a, y + .81, z]]
            .map(([x, v]) => [x, v, z + .05 * s]), color);
        }
        F.bar([a, h, r], [b, k, r], .12, ivory);
      }
    }
  }
  for (let i = 0; i < 2; i++) {
    const S = i ? F.sub(0, 0, -74.9, Math.PI) : F.sub(0, 0, -1);
    S.wall(-88.9, 88.9, .14, 4.2, .1, pane(5), .6, 1, [48, 1]);
    S.wall(-88, 88, 9.2, 11.2, .1, pane(1), 1, 1, [44, 1]);
    if (lod < 2) for (const x of [-31, 27]) {
      S.box(x - 5.5, x + 5.5, 0, 17.8, 0, .32, shadow, 'bu');
      S.wall(x - 5, x + 5, .08, 17.6, .35, pane(2), 1, 1, [4, 4]);
      for (const sign of [-1, 1]) S.box(x + sign * 5 - .13, x + sign * 5 + .13, 0, 17.8, .35, .57, bulb, 'b');
      S.box(x - 5.13, x + 5.13, 17.55, 17.8, .35, .57, bulb, 'b');
      if (!lod) for (let t = -4; t <= 4; t += 2) S.box(x + t - .06, x + t + .06, 0, 17.55, .36, .42, silver);
    }
    const E = F.sub(i ? -88.9 : 88.9, 0, -37.95, i ? Math.PI / 2 : -Math.PI / 2);
    E.wall(-36.95, 36.95, 0, wave(88.9), 0, panels[2]);
    E.wall(-28, 28, .2, wave(88.9) - .8, .05, pane(4), .7, 1, [16, 3]);
  }
}

// Walk clockwise in plan. The curved bay at each end stands proud of the flat shoulders.
function shell(F, w, d, lod, hotel) {
  const a = w / 2, b = d / 2;
  const end = lod === 2 ? [[-a, b - 2], [-4, b], [4, b], [a, b - 2]]
    : [[-a, b - 2], [-6, b - 2], [-4, b - .7], [-1.5, b], [1.5, b], [4, b - .7], [6, b - 2], [a, b - 2]];
  const ring = end.concat(end.map(([x, z]) => [-x, -z]));
  const h = hotel ? 102 : 100;
  for (let i = 0; i < ring.length; i++) {
    const [x, z] = ring[i], [u, v] = ring[(i + 1) % ring.length];
    const side = x === u, slot = !side && Math.abs(x + u) < 4;
    const band = (y, top, mt, scale = 1) => F.face([[x * scale, y, z * scale], [u * scale, y, v * scale],
      [u * scale, top, v * scale], [x * scale, top, z * scale]], mt);
    band(13, 29, silver);
    const count = [22, 11, 1][lod];
    for (let k = 0; k < count; k++) {
      const y = 29 + k * (h - 29) / count, top = 29 + (k + 1) * (h - 29) / count;
      if (slot) band(y, top, shadow);
      else {
        const rim = lod === 2 ? .8 : (top - y) * .39;
        band(y, top - rim, pane(k + i));
        band(top - rim, top, silver);
      }
    }
    band(h, 110, hotel ? pane(1) : mat(L.METAL, 0x8bafc3), .88);
    if (lod < 2) {
      F.bar([x, 29, z], [x, h, z], .2, side ? ivory : steel);
      if (side) for (const t of [-13, 13])
        F.box(x - .24, x + .24, 29, h, t - .48, t + .48, silver, 'ut');
    }
    if (!lod && side) for (let j = 1; j < 24; j++) {
      const t = z + (v - z) * j / 24;
      F.bar([x, 29, t], [x, h, t], .065, steel);
    }
  }
  for (const [y, scale] of [[h, 1], [110, .88]]) {
    const edge = ring.map(([x, z]) => [x * scale, y, z * scale]);
    edge.forEach((p, j) => F.face([[0, y, 0], p, edge[(j + 1) % edge.length]], silver));
  }
}

function draw(F, lod) {
  podium(F, lod);
  towers.forEach(([u, z, w, d], i) => shell(F.sub(u, 0, z), w, d, lod, i === 2));
}
export default landmark('centaurus', -1383.3, -11898.3, 148.2, [178, 75.5, 110], draw, {
  lights: [-31, 27].map(u => ({ u, v: 0, d: 2, colour: 0xffd48c, power: .9, radius: 12 })),
});
