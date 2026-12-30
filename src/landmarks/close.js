// Draws the plain walls of closed.js: the closed back and sides of a modelled place, seen from outside only.
/** form 0 near, 1 middle, 2 far. The first list is for near and middle, the second adds what the middle form leaves open, the far form has only the third. base = how far the ground falls away */
export function closeBacks(F, list, form, base) {
  const [l, c] = list.t, m = { l, c, g: 0 };
  for (const i of form === 1 ? [0, 1] : [form]) for (const [u0, d0, u1, d1, v0, v1] of list.w[i]) { const low = v0 ? v0 : -base; F.face([[u0, low, d0], [u1, low, d1], [u1, v1, d1], [u0, v1, d0]], m, [.72, .72, 1, 1]); }
}
