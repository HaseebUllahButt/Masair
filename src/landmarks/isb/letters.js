// Names on roofs and walls as real block letters, so that they need no room on the sign sheet. Strokes on a grid 4 wide and 6 high.
const S = {
  A: [[0, 0, 1.4, 6], [4, 0, 2.6, 6], [1.4, 5.6, 2.6, 5.6], [.7, 2.2, 3.3, 2.2]], C: [[4, 5.6, .4, 5.6], [.4, 6, .4, 0], [.4, .4, 4, .4]],
  D: [[.4, 0, .4, 6], [.4, 5.6, 2.8, 5.6], [2.6, 5.7, 3.6, 4.4], [3.6, 4.6, 3.6, 1.4], [3.6, 1.6, 2.6, .3], [2.8, .4, .4, .4]],
  E: [[.4, 0, .4, 6], [.4, 5.6, 4, 5.6], [.4, 3, 3.4, 3], [.4, .4, 4, .4]], F: [[.4, 0, .4, 6], [.4, 5.6, 4, 5.6], [.4, 3, 3.4, 3]],
  G: [[4, 5.6, .4, 5.6], [.4, 6, .4, 0], [.4, .4, 4, .4], [3.6, 0, 3.6, 2.9], [2.2, 2.6, 4, 2.6]], I: [[2, 0, 2, 6]], L: [[.4, 0, .4, 6], [.4, .4, 4, .4]],
  O: [[.4, 0, .4, 6], [3.6, 0, 3.6, 6], [.4, 5.6, 3.6, 5.6], [.4, .4, 3.6, .4]], S: [[4, 5.6, .4, 5.6], [.4, 6, .4, 2.7], [.4, 3.1, 3.6, 3.1], [3.6, 3.5, 3.6, 0], [3.6, .4, 0, .4]],
  T: [[2, 0, 2, 6], [0, 5.6, 4, 5.6]],
};
/** text from its left edge u and foot v, letters h high, thick metres in front of depth d. down: the letters stand under each other */
export function letters(F, text, u, v, d, h, mat, { thick = .15, down = false, step = down ? 1.35 : .85, wide = .4 } = {}) {
  const k = h / 6;
  [...text].forEach((c, i) => {
    const a = u + (down ? 0 : i * h * step), b = v - (down ? i * h * step : 0);
    for (const [x0, y0, x1, y1] of S[c] ?? []) {
      const l = Math.hypot(x1 - x0, y1 - y0), p = -(y1 - y0) / l * wide, q = (x1 - x0) / l * wide, P = [[x0 - p, y0 - q], [x1 - p, y1 - q], [x1 + p, y1 + q], [x0 + p, y0 + q]].map(([x, y]) => [a + x * k, b + y * k]);
      F.face(P.map(([x, y]) => [x, y, d + thick]), mat);
      if (thick > .05) P.forEach(([x, y], n) => { const [X, Y] = P[(n + 1) % 4]; F.face([[x, y, d], [X, Y, d], [X, Y, d + thick], [x, y, d + thick]], mat, .7); });
    }
  });
}
/** how wide a text is */
export const reach = (text, h, step = .85) => (text.length - 1) * h * step + h * 4 / 6;
