// Count west from the Murree fork. The two map ways run east.
// The June and July 2024 rides show four lanes as far as Saidpur.
// West of the crossing there is a double line and no lane dashes.
export const ASGHAR = 233822659, ASGHAR_WEST = 23013759;
export const SAIDPUR_CROSSING = 727;

function rise(t) {
  t = Math.max(0, Math.min(1, t));
  return t*t*(3-2*t);
}

// The map builder uses these same widths to draw the kerbs.
export function asgharWidth(P, west) {
  for (let i = 0; i < P.n; i++) {
    const d = west ? P.length - i : -i;
    if (d > 258) continue;
    const fork = rise((P.length-i)/10);
    const width = 13 - 2.4*rise((d+9)/18);
    P.w[i] = west ? 7 + (width-7)*rise((258-d)/30) : 7.6 + (width-7.6)*fork;
    P.lanes[i] = !west && fork > .5 ? 4 : 2;
  }
}

// Rough ground on the north side at 226 to 275 m, with low ends.
export function asgharYard(q) {
  if (q?.S.edges[0][15] !== ASGHAR || q.lat >= 0) return 0;
  const m = q.S.path.length - q.s;
  return Math.max(0, Math.min(1, (m-220)/4, (281-m)/4));
}
