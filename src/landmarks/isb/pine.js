// Open whorls of hanging needles. Each bough folds along its lighter spine.
// The same silhouette fits the tree box [.38, 2.65, 1.8, 10] in both forms.
import { bar, L } from '../../city/mesh.js';

export function pine(M, R, near) {
  bar(M, [0, 0, 0], [0, 9.7, 0], .21, { l: L.BARK, c: 0x765640, r1: .035 }, .85, 0, near ? 7 : 4);
  const count = near ? 8 : 5;
  for (let tier = 0; tier < 6; tier++) {
    const high = 4.28 + tier * 1.1, span = [2.35, 2.49, 2.18, 1.86, 1.32, .84][tier];
    const spin = tier * 2.4 + R() * .3;
    for (let j = 0; j < count; j++) {
      const a = spin + (j + R.in(-.11, .11)) * 6.283 / count;
      const x = Math.cos(a), z = Math.sin(a), length = span * R.in(.81, 1);
      const fall = R.in(1.42, 2.03), col = R.of([0x738348, 0x7f934c, 0x60814b, 0x526f47]);
      const vertex = (t, side, down, tone) => {
        const d = side * length, s = t * length, y = high - fall * t - down;
        return M.v(x * s - z * d, y, z * s + x * d, .6 * x, .8, .6 * z, d, y,
          col, tone, L.LEAF, 0, 0, 12 + t * 65);
      };
      const root = vertex(0, 0, 0, .56), tip = vertex(1, 0, 0, 1);
      const mid = vertex(.53, 0, -.12, .93);
      for (const side of [-1, 1]) {
        let p = root;
        const wing = near ? [[.32, .24], [.56, .34], [.51, .19], [.79, .29], [.73, .14], [.94, .14]] : [[.65, .38]];
        for (const [t, w] of wing) {
          const v = vertex(t, side * w, .28 * w + .08, .68 + .29 * t);
          if (side > 0) M.tri(p, v, mid);
          else M.tri(v, p, mid);
          p = v;
        }
        if (side > 0) M.tri(p, tip, mid);
        else M.tri(tip, p, mid);
      }
    }
  }
}
