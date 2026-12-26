// Letters that stand on a wall without a frame, in the colour of that wall. key = the sign, w = its width; the letters lie at d + .115 like those of F.board.
import { L, mat } from '../road/parts.js';
export function letters(F, key, u, v, w, d, glow = 0) {
  const s = F.signs[key]; if (!s) throw new Error('no sign ' + key); const h = w / (s.shape ?? 4);
  if (s.rect) F.sign(u, u + w, v, v + h, d + .115, s.rect, glow); else F.plain(() => F.box(u, u + w, v, v + h, d + .1, d + .115, mat(L.METAL, parseInt(s.bg.slice(1), 16), glow), 'b'));
}
/** a part of a sign alone: only its first word, or large letters without the empty edge. cut = [left, top, width, height] as shares of the sign; w = the width of that part; wide = how much the letters are drawn out */
export function part(F, key, u, v, w, d, glow = 0, cut = [0, 0, .5, 1], wide = 1) {
  const s = F.signs[key]; if (!s) throw new Error('no sign ' + key); const h = w * cut[3] / cut[2] / (s.shape ?? 4) / wide, r = s.rect;
  if (r) { const c = [r[0] + r[2] * cut[0], r[1] + r[3] * cut[1], r[2] * cut[2], r[3] * cut[3], ...r.slice(4)]; c.id = r.id; F.sign(u, u + w, v, v + h, d + .115, c, glow); } // the number of the sign brings its colours
  else F.plain(() => F.box(u, u + w, v, v + h, d + .1, d + .115, mat(L.METAL, parseInt(s.bg.slice(1), 16), glow), 'b'));
}
