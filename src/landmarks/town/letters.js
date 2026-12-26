// Letters that stand on a wall without a frame, in the colour of that wall. key = the sign, w = its width; the letters lie at d + .115 like those of F.board.
import { L, mat } from '../road/parts.js';
export function letters(F, key, u, v, w, d, glow = 0) {
  const s = F.signs[key]; if (!s) throw new Error('no sign ' + key); const h = w / (s.shape ?? 4);
  if (s.rect) F.sign(u, u + w, v, v + h, d + .115, s.rect, glow); else F.plain(() => F.box(u, u + w, v, v + h, d + .1, d + .115, mat(L.METAL, parseInt(s.bg.slice(1), 16), glow), 'b'));
}
/** the left half of a wide sign alone, for a board that repeats only its first word. w = the width of that half */
export function half(F, key, u, v, w, d, glow = 0) {
  const s = F.signs[key]; if (!s) throw new Error('no sign ' + key); const h = w * 2 / (s.shape ?? 4), r = s.rect;
  if (r) F.sign(u, u + w, v, v + h, d + .115, [r[0], r[1], r[2] / 2, ...r.slice(3)], glow); else F.plain(() => F.box(u, u + w, v, v + h, d + .1, d + .115, mat(L.METAL, parseInt(s.bg.slice(1), 16), glow), 'b'));
}
