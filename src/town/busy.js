import { hasProof, proven } from './proof.js';
// How crowded each street is: vehicles for each km of street on a normal day (cars), and people who walk on the road or cross it (folk).
// Estimated from still pictures of street films of 2025 (.pindi-data/ref/town): Banni and Circular Road show about 8 to 14 moving vehicles in one view, most of them bikes.
import { walkers } from './counts.js';
// Only on the walking strips. The part still open to traffic keeps its usual numbers.
// The arch lane beside the Al Janat Mall: 4 to 10 people walk on each 20 m in the film yHsts0tdhkU (15 pictures, 01:55 to 03:35, November 2026, evening). Its day is not seen.
// Only what a picture shows (proof.js): on a street without one nobody drives and nobody walks. Islamabad has its own counts.
const runs = new WeakMap(), ALL = [[0, Infinity]], NONE = [];
/** a roundabout on the map joins the roads round it, so it is no street of its own */
const ring = S => S.oneway && S.path?.length < 90 && S.a.kind === 'roundabout' && S.b.kind === 'roundabout';
export const bare = S => !S.pack && !ring(S) && !hasProof(S);
/** the parts of a street, in metres, where a picture shows people on foot */
export function crowds(S) {
  if (S.pack) return ALL;
  if (!S.path || !hasProof(S)) return NONE;
  let l = runs.get(S);
  if (!l) {
    runs.set(S, l = []);
    for (let s = 0, a = -1; s <= S.path.length + 1; s++) {
      const on = s <= S.path.length && proven(S, s, 'crowd');
      if (on && a < 0) a = s; else if (!on && a >= 0) { l.push([a, s - 1]); a = -1; }
    }
  }
  return l;
}
// Raja Bazaar: pictures of August 2026 show four to six people on each 20 m of the whole width, with those who sit. It has two ways, so each has half of the moving ones.
export const WALK = { 'Raja Bazar': 88, 'Commercial Market lane': 350 };
const CALM = { cars: 52, folk: 0 };
// Estimated foot traffic along the new shop fronts. Use the existing
// vehicle count and give bikes a larger share, even on short links.
const offices = { cars: CALM.cars, folk: 80, bike: 1.5 };
const shops = { cars: CALM.cars, folk: 110, bike: 1.8 };
// before the shops of Saddar the photos show 0 to 3 people for 20 m, those who stand there included
const saddar = { ...shops, folk: 80, walls: true };
const FRONTAGES = {
  'Sixth Road': offices,
  'Fifth Road': offices,
  'Fourth B Road': offices,
  'Asghar Mall Road': offices,
  'Jamia Masjid al-Hanan Road': offices,
  'Imam Barra Road': offices,
  'Iqbal Road': shops,
  'Kashmir Road (Dalhousie Road)': saddar,
  'Haider Road (Lawrence Road)': saddar,
  'Haider Road': saddar,
  'Adamjee Street': shops,
  'Mackeson Road': shops,
  'Naseer ud Din Road (Canning Road)': shops,
  'Railway Road': offices,
  'Station Road': offices,
  'Hospital Road': offices,
  'Bakery Road': shops,
  'Brownlow Street': shops,
  'Nashtar Street (Lytton Street)': shops,
  'Burton Road': shops,
  'Police Station Road': shops,
  'Hari Road': shops,
  'Garden Road': shops,
};
// Only the original bazaars reserve more traffic for the rider's own road.
// A new row of shop fronts does not reduce traffic in neighbouring streets.
const BUSY = {
  // Raja Bazaar estimates. Leave room for bikes to pass in the three lanes under 3.3 m.
  'Ganj Mandi Road': { cars: 85, folk: 230 },
  'Dalgiran Bazar': { cars: 75, folk: 290 },
  'Namak Mandi Bazar': { cars: 48, folk: 290 },
  'Naswari Bazaar': { cars: 55, folk: 300 },
  'Narankari Bazaar': { cars: 48, folk: 290 },
  'Bohar Bazaar': { cars: 80, folk: 310 },
  'Liaqat Road': { cars: 85, folk: 230 },
  'Sarafa Bazar': { cars: 85, folk: 330, day: .3 /* film idvK3c8V_9Q, July 2025: by day 1 to 4 people in the middle for 30 m, the others at the doors. Its night is not seen */ }, 'New Sarafa Bazar': { cars: 75, folk: 310 }, 'Urdu Bazar': { cars: 85, folk: 270 }, 'Landa Bazaar': { cars: 80, folk: 330 }, 'Bazaar Kalan': { cars: 80, folk: 300 }, 'Sootar Gali': { cars: 55, folk: 270 }, 'Tal Wali Gali': { cars: 50, folk: 230 },
  'Circular Road': { cars: 105, folk: 115 }, 'Kohati Bazaar': { cars: 105, folk: 170 }, 'Saidpur Road': { cars: 95, folk: 105 }, 'Jamia Masjid Road': { cars: 90, folk: 120 }, 'Kartarpura Road': { cars: 80, folk: 160 }, 'Commercial Market Road': { cars: 95, folk: 125 },
};
// Haider Road and Kashmir Road: long walls without shops, ends as x and z (real-shops.js). 24 photos of June and July 2024 show 0 or 1 person there
const WALLS = [
  [-1530, 301, -1695, 152], [-1715, 133, -1747, 105], [-963, 822, -1089, 703], [-1102, 690, -1282, 523], [-1724, 80, -1656, 142], [-1616, 179, -1575, 216], [-1106, 646, -946, 797],
  [-203, 3, -256, -19], [-260, -20, -318, -25], [-400, -7, -520, -11], [-524, -11, -604, -2], [-613, 2, -651, 24], [-656, 27, -734, 80],
  [-659, -7, -562, -41], [-562, -41, -457, -39], [-457, -39, -363, -38], [-363, -38, -271, -55], [-266, -54, -174, -20],
];
/** which part of the usual people walk at this place of the street (x, z and width w of its middle): few along such a wall */
export function calm(S, p) {
  if (!FRONTAGES[S.name]?.walls) return 1;
  for (const [x0, z0, x1, z1] of WALLS) { const dx = x1 - x0, dz = z1 - z0, f = ((p.x - x0) * dx + (p.z - z0) * dz) / (dx * dx + dz * dz); if (f > 0 && f < 1 && Math.hypot(p.x - x0 - f * dx, p.z - z0 - f * dz) < p.w / 2 + 9) return .2; }
  return 1;
}
/** the people on foot come from counts.js alone: a street that nobody has counted has none */
const known = new Map();
export const busy = S => { let b = known.get(S); if (!b) known.set(S, b = { ...(BUSY[S.name] ?? FRONTAGES[S.name] ?? CALM), day: 1, folk: walkers(S) }); return b; };
export const bazaar = name => !!BUSY[name];
