// Names on roofs and walls as real block letters, so that they need no room on the sign sheet. Strokes on a grid 4 wide and 6 high.
const S = {
  A: [[0, 0, 1.4, 6], [4, 0, 2.6, 6], [1.4, 5.6, 2.6, 5.6], [.7, 2.2, 3.3, 2.2]], C: [[4, 5.6, .4, 5.6], [.4, 6, .4, 0], [.4, .4, 4, .4]],
  D: [[.4, 0, .4, 6], [.4, 5.6, 2.8, 5.6], [2.6, 5.7, 3.6, 4.4], [3.6, 4.6, 3.6, 1.4], [3.6, 1.6, 2.6, .3], [2.8, .4, .4, .4]],
  E: [[.4, 0, .4, 6], [.4, 5.6, 4, 5.6], [.4, 3, 3.4, 3], [.4, .4, 4, .4]], F: [[.4, 0, .4, 6], [.4, 5.6, 4, 5.6], [.4, 3, 3.4, 3]],
  G: [[4, 5.6, .4, 5.6], [.4, 6, .4, 0], [.4, .4, 4, .4], [3.6, 0, 3.6, 2.9], [2.2, 2.6, 4, 2.6]], I: [[2, 0, 2, 6]], L: [[.4, 0, .4, 6], [.4, .4, 4, .4]],
  O: [[.4, 0, .4, 6], [3.6, 0, 3.6, 6], [.4, 5.6, 3.6, 5.6], [.4, .4, 3.6, .4]], S: [[4, 5.6, .4, 5.6], [.4, 6, .4, 2.7], [.4, 3.1, 3.6, 3.1], [3.6, 3.5, 3.6, 0], [3.6, .4, 0, .4]],
  T: [[2, 0, 2, 6], [0, 5.6, 4, 5.6]], 1: [[2.2, 0, 2.2, 6], [2.2, 5.4, .8, 4.4]], P: [[.4, 0, .4, 6], [.4, 5.6, 3.2, 5.6], [3.4, 5.8, 3.4, 2.6], [.4, 2.8, 3.2, 2.8]],
  B: [[.4, 0, .4, 6], [.4, 5.6, 3, 5.6], [3.2, 5.8, 3.2, 3], [.4, 3.1, 3.4, 3.1], [3.6, 3.2, 3.6, .2], [.4, .4, 3.4, .4]], R: [[.4, 0, .4, 6], [.4, 5.6, 3.2, 5.6], [3.4, 5.8, 3.4, 2.8], [.4, 3, 3.2, 3], [1.8, 3, 3.8, 0]],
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

// The curly name of the restaurant, drawn by hand from the look of its board: [width, lines...], each line runs through its points
const RING = [2, 3.6, .8, 3, .4, 1.8, .9, .6, 2, .2, 3.1, .8, 3.5, 2, 3, 3.2, 2, 3.6], CURL = [.2, 5.95, -.6, 5.3, -.2, 4.5, .5, 4.8];
const HAND = {
  S: [4.8, [4.2, 5, 3.4, 5.75, 2.2, 5.8, 1.4, 5, 1.6, 3.9, 2.8, 3.1, 3.9, 2.3, 4, 1, 3, .2, 1.4, .2, .5, 1], [1.9, 5.8, ...CURL]], F: [4.7, [4.7, 5.2, 3.6, 5.75, 1.4, 5.7, ...CURL], [2.3, 5.7, 2, 2.6, 1.5, .2], [.9, .2, 2.5, .2], [2, 3.3, 3.5, 3.3]],
  a: [4.1, [3.2, 3.2, 1.8, 3.6, .6, 2.7, .4, 1.3, 1.3, .2, 2.5, .7, 3.2, 1.8], [3.4, 3.7, 3.1, .9, 3.8, .2]], v: [3.6, [.1, 3.4, .8, 3.3, 1.7, .3, 2.9, 2, 3.2, 3.6]], o: [4, RING], u: [4.2, [.2, 3.4, .9, 3.3, .7, 1.1, 1.4, .2, 2.5, .7, 3.2, 2], [3.4, 3.6, 3.1, .9, 3.8, .2]],
  r: [3, [.2, 3.4, .9, 3.4, .8, .1], [.9, 2.3, 1.7, 3.5, 2.6, 3.2]], d: [4.4, RING, [4.1, 6, 3.6, 3.2, 3.4, .9, 4.1, .2]], s: [3.4, [3, 3, 2.2, 3.6, 1.1, 3.3, 1, 2.5, 2.2, 1.9, 3, 1.2, 2.3, .3, 1, .2, .4, .8]], ' ': [1.5],
};
/** the same with rounded hand strokes: a pale edge behind and the colour before it */
export function hand(F, text, u, v, d, h, mat, rim, thick = .14) {
  const k = h / 6; let a = u;
  for (const c of text) {
    const [step, ...lines] = HAND[c];
    for (const l of lines) for (let i = 0; i + 3 < l.length; i += 2) {
      const [x0, y0, x1, y1] = l.slice(i, i + 4), n = Math.hypot(x1 - x0, y1 - y0), ex = (x1 - x0) / n, ey = (y1 - y0) / n;
      for (const [w, m, z] of rim ? [[.68, rim, thick * .6], [.42, mat, thick]] : [[.5, mat, thick]]) {
        const p = -ey * w, q = ex * w, e = w * .55; // each piece runs a little over its ends, so that the bends close
        F.face([[x0 - ex * e - p, y0 - ey * e - q], [x1 + ex * e - p, y1 + ey * e - q], [x1 + ex * e + p, y1 + ey * e + q], [x0 - ex * e + p, y0 - ey * e + q]].map(([x, y]) => [a + x * k, v + y * k, d + z + i * .0004]), m);
      }
    }
    a += step * k;
  }
}
