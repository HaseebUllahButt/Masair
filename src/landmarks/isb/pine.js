// Mature chir pine. The lower trunk is bare. The branches turn up, then
// break into separate rounded pads of long, hanging needles.
import { bar, L } from '../../city/mesh.js';

export function pine(M, R, near) {
  const wood = (a, b, r, tip, n) => bar(M, a, b, r, { l: L.BARK, c: 0x70543e, r1: tip }, .82, 0, n);
  const fork = [.09, 5.7, -.05];
  wood([0, 0, 0], fork, .205, .145, near ? 7 : 4);
  wood(fork, [-.04, 8.8, .04], .15, .052, near ? 5 : 3);
  // Keep the same branch centres in both forms.
  const pads = Array.from({ length: 7 }, (_, i) => {
    const a = i * 2.4 + R.in(-.2, .2), span = i === 6 ? 0 : R.in(.95, 1.36);
    return [span*Math.cos(a), 6.32 + i*.407 + R.in(-.19,.19), span*Math.sin(a)];
  });
  for (const [x,y,z] of pads) {
    if (x || z) {
      const joint = [x*.8,y-.84,z*.8];
      if (near) {
        wood([.04,y-1.5,0], joint, .085, .058, 4);
        wood(joint, [x,y,z], .059, .028, 3);
      } else wood([.04,y-1.5,0], [x,y,z], .075, .032, 3);
    }
    const turn = R()*6.28, count = near ? 22 : 6;
    for (let i = 0; i < count; i++) {
      const t = i / count, a = turn + 2.4*i, c = Math.cos(a), s = Math.sin(a);
      const length = (1.13 - .62*t*t) * R.in(.81,1);
      const rise = .2 + .81*t, dip = R.in(.39,.64);
      const col = R.of([0x535f36,0x6c783c,0x798745,0x657a43]);
      const v = (f, w, h, light) => M.v(x + length*(f*c - w*s), y + h + f*rise - dip*f*f,
        z + length*(f*s + w*c), .6*c, .8, .6*s, f, w, col, light, L.LEAF, 0, 0, 15 + 54*f);
      const root = v(0,0,-.12,.55), tip = v(1,0,0,1);
      if (!near) {
        M.quad(root, v(.48,.63,.13,.81), tip, v(.48,-.63,.13,.9));
        continue;
      }
      const mid = v(.55,0,.16,.94);
      for (const side of [-1,1]) {
        let p = root;
        for (const [f,w] of [[.31,.27],[.62,.44],[.53,.2],[.83,.34],[.72,.1],[.95,.16],[1,0]]) {
          const q = w ? v(f,side*w,-.08,.69+.25*f) : tip;
          if (side > 0) M.tri(p,q,mid);
          else M.tri(q,p,mid);
          p = q;
        }
      }
    }
  }
}
