// Count west from the Murree fork. The two map ways run east.
// The June and July 2024 rides show four lanes as far as Saidpur.
// West of the crossing there is a double line and no lane dashes.
export const ASGHAR = 233822659, ASGHAR_WEST = 23013759;
export const SAIDPUR_CROSSING = 727;
export const ASGHAR_END = 1383, TAPER_END = ASGHAR_END + 30;

// KartaView 9103993 and 9179753. From, to, estimated depth from the
// centre in metres. The southern forecourt includes the petrol station.
// The street runs east. The last metre of the map line rounds down in Path.
export const WEST_ORIGIN = 1752;
export const APRONS = {
  south: [[986,996,7.7], [1133,1141,14], [1203,1232,15.3], [1232,1256,20], [1256,1268,14.3], [1369,1376,7.7]],
  north: [[1067,1073,12], [1226,1237,7.7]],
};

function rise(t) {
  t = Math.max(0, Math.min(1, t));
  return t*t*(3-2*t);
}

// The map builder uses these same widths to draw the kerbs.
export function asgharWidth(P, west, end = TAPER_END) {
  for (let i = 0; i < P.n; i++) {
    const d = west ? P.length - i : -i;
    if (d > end - SAIDPUR_CROSSING) continue;
    const fork = rise((P.length-i)/10);
    const width = 13 - 2.4*rise((d+9)/18);
    P.w[i] = west ? 7 + (width-7)*rise((end-SAIDPUR_CROSSING-d)/30) : 7.6 + (width-7.6)*fork;
    P.lanes[i] = !west && fork > .5 ? 4 : 2;
  }
}

// Let each walk slope down over two metres. Keep adjoining yards level.
export function asgharYard(q, margin = 0) {
  const way = q?.S.edges[0][15];
  if (way === ASGHAR_WEST) {
    const m = WEST_ORIGIN - q.s;
    if (m < 955-margin || m > ASGHAR_END+margin) return 0;
    let low = 0;
    for (const [a,b,depth] of q.lat > 0 ? APRONS.south : APRONS.north) {
      if (Math.abs(q.lat) > depth+margin+.3) continue;
      low = Math.max(low, Math.min(1,(m-a+margin+2)/2,(b+margin+2-m)/2));
    }
    return low;
  }
  // The north side at 226 to 275 m has rough ground.
  if (way !== ASGHAR || q.lat >= 0) return 0;
  const m = q.S.path.length - q.s;
  return Math.max(0, Math.min(1, (m-220)/4, (281-m)/4));
}
