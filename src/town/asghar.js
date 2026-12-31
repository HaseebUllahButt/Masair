// Asghar Mall Road, KartaView 9103993 (June 2024). Count metres west
// from the fork at Murree Road. The map way runs in the other direction.
export const ASGHAR = 233822659;

// Match the two tapers in tools/map/town/asghar.py. The one-way
// approaches at the fork keep their original widths.
export function asgharWidth(P) {
  for (let i = 0; i < P.n; i++) {
    const m = P.length - i;
    if (m > 610) continue;
    const width = m > 378 ? 7.9 : 7.6;
    const t = Math.max(0, Math.min(1, m/10, (590-m)/30));
    P.w[i] = width + (13-width)*t*t*(3-2*t);
    P.lanes[i] = t > .5 ? 4 : 2;
  }
}

// Rough ground on the north side at 226 to 275 m, with low ends.
export function asgharYard(q) {
  if (q?.S.edges[0][15] !== ASGHAR || q.lat >= 0) return 0;
  const m = q.S.path.length - q.s;
  return Math.max(0, Math.min(1, (m-220)/4, (281-m)/4));
}
