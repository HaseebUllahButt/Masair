// The glass ends bow towards Jinnah Avenue. A silver cap slopes down to the rear.
import { L, mat } from '../../city/placekit.js';
import { landmark, stone, bulb, ivory, steel } from './stone.js';
import { lobby, warm, rooms, tinted } from './windows.js';

const silver = mat(L.METAL, 0xccd7db), zinc = mat(L.METAL, 0x859eaa);
const midnight = tinted(0x234655), marine = tinted(0x528698);
const bronze = stone(0xb59369, .08);
const wave = x => 17.3 - 3.6 * Math.cos(x * Math.PI / 51) - 5.05 * (x / 89) ** 8;

function mall(F, lod) {
  const n = [60, 24, 10][lod];
  for (let j = 0; j < n; j++) {
    const a = 177.6 * j / n - 88.8, b = 177.6 * (j + 1) / n - 88.8;
    const h = wave(a), k = wave(b);
    F.face([[a, h, -1], [b, k, -1], [b, k, -74.5], [a, h, -74.5]], silver);
    for (const s of [-1, 1]) {
      const z = s > 0 ? -1.7 : -73.8;
      function band(y, v, top, end, offset, mt) {
        const d = z + s * offset;
        const face = [[a, y, d], [b, v, d], [b, end, d], [a, top, d]];
        F.face(s > 0 ? face : face.reverse(), mt);
      }
      if (lod === 2) {
        band(0, 0, h, k, 0, marine);
        band(.3, .3, 3, 3, .1, warm);
        continue;
      }
      band(0, 0, 4.3, 4.3, 0, j % 6 < 4 ? warm : marine);
      band(4.3, 4.3, 5.1, 5.1, 0, bronze);
      band(5.1, 5.1, 8.7, 8.7, 0, marine);
      band(8.7, 8.7, h - .9, k - .9, 0, j % 8 < 3 ? midnight : marine);
      band(h - .9, k - .9, h, k, .66, zinc);
      if (!lod) {
        F.bar([a, h, z + s * .66], [b, k, z + s * .66], .15, ivory);
        F.bar([a, h - .9, z + s * .66], [b, k - .9, z + s * .66], .09, bulb);
        F.bar([a, 0, z + s * .07], [a, h - .7, z + s * .07], .1, steel);
        for (let t = 0; t < 3; t++) {
          const y = 9.4 + t * .48;
          if (y + 1.2 < Math.min(h, k)) band(y, y, y + .18, y + .18, .16, bronze);
        }
      }
    }
  }
  for (let i = 0; i < 2; i++) {
    const S = i ? F.sub(0, 0, -73.8, Math.PI) : F.sub(0, 0, -1.7);
    const E = F.sub(i ? -88.8 : 88.8, 0, -37.75, i ? Math.PI / 2 : -Math.PI / 2);
    E.wall(-36.05, 36.05, 0, wave(88.8), 0, marine);
    if (lod === 2) continue;
    E.wall(-29, 29, .2, 4.3, .04, warm);
    for (const x of [-29, 26]) {
      S.box(x - 5.5, x + 5.5, 0, 14, 0, .32, midnight, 'bu');
      for (const sign of [-1, 1]) S.box(x + sign * 5 - .13, x + sign * 5 + .13, 0, 14, .32, .52, bulb, 'b');
      S.box(x - 5.13, x + 5.13, 14, 14.25, .32, .52, bulb, 'b');
      S.wall(x - 4.8, x + 4.8, .1, 4.4, .35, lobby);
      S.box(x - 7, x + 7, 4.5, 4.9, .32, 1.65, silver, 'b');
      if (!lod) for (let t = -4; t <= 4; t += 2) S.box(x + t - .06, x + t + .06, 0, 14, .36, .42, zinc);
    }
  }
}

// Two elliptical ends joined by long, gently convex sides. The matching
// points on all floors form continuous ribbons, including across corners.
function outline(a, b, lod) {
  const n = [10, 4, 2][lod], m = [8, 1, 1][lod], half = [];
  for (let i = 0; i < n; i++) {
    const t = Math.PI * i / n;
    half.push([-a * Math.cos(t), b - 8 + 8 * Math.sin(t)]);
  }
  for (let i = 0; i < m; i++) {
    const t = i / m;
    half.push([a + .62 * Math.sin(t * Math.PI), (b - 8) * (1 - 2 * t)]);
  }
  return half.concat(half.map(([x, z]) => [-x, -z]));
}

function tower(F, index, lod) {
  const ring = outline(index === 1 ? 11.3 : 11.7, index === 2 ? 26 : 27, lod);
  const floors = [23, 11, 1][lod], foot = 22, top = 100;
  const peak = (x, z) => 106.2 + .13 * z - .015 * x * x;
  ring.forEach(([x, z], j) => {
    const [u, v] = ring[(j + 1) % ring.length];
    const band = (a, b, mt) => F.face([[x, a, z], [u, a, v], [u, b, v], [x, b, z]], mt);
    band(10, foot, zinc);
    const group = Math.floor(j * 12 / ring.length);
    for (let k = 0; k < floors; k++) {
      const y = foot + k * (top - foot) / floors, end = foot + (k + 1) * (top - foot) / floors;
      const edge = end - [ .5, .82, 1.1 ][lod];
      band(y, edge, lod === 2 ? marine : rooms(k, group, index));
      band(edge, end, ivory);
    }
    const p = [x * .92, peak(x, z), z * .92], q = [u * .92, peak(u, v), v * .92];
    F.face([[x, top, z], [u, top, v], q, p], index === 2 ? marine : silver);
    F.face([[0, 108, 0], p, q], zinc);
    if (!lod) {
      F.bar([x, foot, z], [x, top, z], .087, steel);
      F.bar(p, q, .14, ivory);
      F.bar([x, top, z], p, .08, zinc);
    }
  });
  if (lod < 2) for (const s of [-1, 1]) {
    const S = F.sub(0, 0, 0, s < 0 ? Math.PI : 0);
    const d = index === 2 ? 26 : 27;
    S.box(-1.12, 1.12, foot, top, d - .14, d + .16, midnight, 'b');
  }
}

function draw(F, lod) {
  mall(F, lod);
  // Keep the mapped mall outline. Bring the upper floors closer to the centre of the wave.
  [[-61, -42.8], [-12, -41.4], [37, -43.4]].forEach(([u, z], i) => tower(F.sub(u, 0, z), i, lod));
}
export default landmark('centaurus', -1383.3, -11898.3, 148.2, [178, 75.5, 110], draw, {
  lights: [-29, 26].map(u => ({ u, v: 0, d: 2, colour: 0xffd48c, power: .9, radius: 12 })),
});
