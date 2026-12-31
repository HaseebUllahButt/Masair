// Count west from the Murree fork. The two map ways run east.
// The June and July 2024 rides show four lanes as far as Saidpur.
// Four lanes start again after the Pir Choa turn.
export const ASGHAR = 233822659, ASGHAR_WEST = 23013759;
export const SAIDPUR_CROSSING = 727;
export const PIR_CHOA = 1383;

// KartaView 9103993 and 9179753. From, to, estimated depth from the
// centre in metres. The southern forecourt includes the petrol station.
// The street runs east. The last metre of the map line rounds down in Path.
export const WEST_ORIGIN = 1752;
// KartaView 1999477577 and 1999477593. Distances here run east
// from Bagh Sardaran, as in the ride. Leave room to turn at both arms.
export const BED = { start: 16, end: 40, half: .42 };
export const mallBed = (S,s,margin=0) => s >= BED.start-margin && s <= BED.end+margin && S?.edges?.[0][15] === ASGHAR_WEST;
export const brickYard = q => q.lat < 0 && WEST_ORIGIN-q.s >= 1539 && WEST_ORIGIN-q.s <= 1587;

export const APRONS = {
  south: [[986,996,7.7], [1133,1141,14], [1203,1232,15.3], [1232,1256,20], [1256,1268,14.3], [1369,1376,7.7],
          [1395,1411,12.7], [1465,1510,15], [1603,1613,14]],
  north: [[1067,1073,12], [1226,1237,7.7], [1391,1405,14], [1461,1475,12], [1541,1585,15]],
};

function rise(t) {
  t = Math.max(0, Math.min(1, t));
  return t*t*(3-2*t);
}

// The map builder uses these same widths to draw the kerbs.
export function asgharWidth(P, west, end = Infinity) {
  for (let i = 0; i < P.n; i++) {
    const d = west ? P.length - i : -i;
    const fork = rise((P.length-i)/10);
    const outer = west ? rise((WEST_ORIGIN-i-PIR_CHOA)/20) : 0;
    const width = 13 - 2.4*rise((d+9)/18) + 2.4*outer;
    const taper = rise((end-SAIDPUR_CROSSING-d)/30);
    P.w[i] = west ? 7 + (width-7)*taper : 7.6 + (width-7.6)*fork;
    P.lanes[i] = (west ? outer : fork) > .5 ? 4 : 2;
  }
}

// Let each walk slope down over two metres. Keep adjoining yards level.
export function asgharYard(q, margin = 0) {
  const way = q?.S.edges[0][15];
  if (way === ASGHAR_WEST) {
    const m = WEST_ORIGIN - q.s;
    if (m < 955-margin || m > WEST_ORIGIN+margin) return 0;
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
