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

// Visible runs of black and yellow kerb, in metres west of the fork.
// KartaView 9103993 and 9179753. The ends are estimates from the nearest
// photo and the gates. Leave hidden or unpainted sections plain.
const paintedKerbs = {
  south: [
    [39,45], [162,178], [266,275],                    // 1999491545, 1999491689, 1999491209
    [295,318], [357,366], [433,440], [486,497],       // 1999491801, 1999491849, 1999491913, 1999491945
    [573,624], [650,665], [739,783], [806,843],       // 1999492041..2105, 1999492169, 2014035737..5785, 2014035817..5865
    [858,889], [904,936],                             // 1999476537, 1999490345, 2014035961..5977
    [963,975], [997,1064], [1075,1095], [1109,1133],  // 2014036025, 1999476713..6809, 1999476825..6841
    [1141,1195], [1278,1369], [1376,1383]             // 2014036233..6297, 1999477033, 2014036441..6537
  ],
  north: [
    [118,126], [164,191], [276,281],                  // 1999491385, 1999491689..1705, 1999491209
    [307,330], [385,391], [401,415], [423,473],       // 1999491161..1177, 1999491097, 1999491065, 1999491913, 1999490985
    [478,519], [538,603], [613,632], [650,668],       // 1999490953..0905, 1999492009..2025, 1999490761, 1999490713
    [695,714], [752,803], [813,884], [900,922],       // 1999490649..0633, 2014035753..5801, 1999490393..0361, 2014035961
    [965,1067], [1073,1103], [1137,1210],             // 1999490249..0201, 2014036073..6185, 2014036233..6329
    [1256,1263], [1271,1383]                          // 1999489881, 2014036409..6521
  ]
};

export function asgharPaint(q) {
  const m = (q.S.edges[0][15] === ASGHAR_WEST ? WEST_ORIGIN : q.S.path.length) - q.s;
  return m >= PIR_CHOA || (q.lat > 0 ? paintedKerbs.south : paintedKerbs.north).some(([a,b]) => m >= a && m <= b);
}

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
