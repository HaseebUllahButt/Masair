// Draws the plain walls of closed.js: the closed back and sides of a modelled place, seen from outside only.
/** form 0 near, 1 middle, 2 far. The first list is for all forms, the others add what a simpler form leaves open. base = how far the ground falls away */
export function closeBacks(F, list, form, base) {
  const [l, c] = list.t, m = { l, c, g: 0 };
  for (const i of new Set([0, form])) for (const [u0, d0, u1, d1, v0, v1] of list.w[i]) { const low = v0 ? v0 : -base; F.face([[u0, low, d0], [u1, low, d1], [u1, v1, d1], [u0, v1, d0]], m, [.72, .72, 1, 1]); }
}
