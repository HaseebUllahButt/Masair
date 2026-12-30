// Commercial Market Road runs north and south through four map cells.
// Between the end turns its outside edges never double back. Use the
// saved edge of the asphalt so the apron also fills each missing kerb.
export const NORTH = -4166, SOUTH = -3580;
export const marketWay = id => id === 229815097 || id === 233822661;

export const marketStreet = id => marketWay(id) || id === 230847140 || id === 230847142;
// Two ways with a planted strip between them: Saidpur Road and Sixth Road. The film euoOVKo0HQc and the photos of
// 30 June 2024 show worn concrete level with the road before the shops. The strip keeps its yellow and black kerb.
const pairs = new Set([233822657, 233822658, 217317592, 233822656, 318323095, 318323098,
  // Saddar. Haider and Kashmir Roads, 30 June and 1 July 2024.
  10316238, 230172022, 230172024, 230172025,
  203048384, 203058397, 203048381, 230805727, 203058393, 688983175]);
export const pairedEdge = id => pairs.has(id);
// Circular Road, Saidpur Road to Banni (film _Q4QXtnsSo4), Sarafa Bazar and its two side lanes (film idvK3c8V_9Q): no kerb at all.
// Jamia Masjid Road, KartaView 9179897. Both edges meet the shop steps at road level.
export const JAMIA = 836341712;
// August and September 2026 views from Banni. The concrete meets the
// shop steps for 100 m. Blend into the raised walk over the next 4 m.
export const kohatiWalk = q => q?.S.edges[0][15] === 263939308 && q.s > 0 ? Math.min(1, Math.max(0, (104 - q.s) / 4)) : 0;
// Hamilton Road from Dingi Khoi to Tyre Bazaar. Local metres west and north
// of the map node. The open gate lies 20 m east, on the Raja Bazaar side.
export const HAMILTON = 1020614430;
export function hamiltonEdge(x,z) {
  if (x < -1010 || x > -855 || z < -1846 || z > -1803) return Infinity;
  const dx = x+882.01, dz = z+1824.70;
  const s = -.99778*dx-.0667*dz, side = .0667*dx-.99778*dz;
  return Math.max(-21-s,s-114,side-5.6,-13.6-side);
}
const level = new Set([HAMILTON, JAMIA, 23013908, 23013762, 23494137, 625705901, 625705929, 203058395]);
export const flatEdge = id => marketStreet(id) || level.has(id) || pairs.has(id);
/** true for a place on the side of the planted strip. q: an answer of town.near() */
export const byStrip = q => (q.S.marketMedian || q.S.flatPair) && q.lat > 0;

// Outer walks at the three compound walls. Limits are estimates from
// KartaView. Keep the existing kerb height where the photo gives no scale.
export function wallKerb(q) {
  // KartaView 2014038521 shows tiles and a painted kerb at the last corner.
  if (q.S.edges[0][15] === HAMILTON && q.s >= 118) return 'paint';
  if (q.lat >= 0) return null;
  const way = q.S.edges[0][15], s = q.s;
  if (way === 230172022) {
    if (s >= 225 && s <= 270) return 'paint'; // 1999536601, brick wall
    if (s >= 360 && s <= 405) return 'grey';  // 1999536473, garden
  }
  if (way === 203058397 && s >= 95 && s <= 150) return 'grey'; // 2000069369
  return null;
}
export const raisedEdge = q => byStrip(q) || !!wallKerb(q);

export function aprons(roads, lane) {
  const lines = [], cuts = new Set();
  for (const road of roads) {
    if (road === lane) continue;
    const [ring] = road.rings;
    for (let i=0;i<ring.length;i++) {
      let a = ring[i], b = ring[(i+1)%ring.length];
      if (a[1] > b[1]) [a,b] = [b,a];
      const lo = Math.max(NORTH,a[1]), hi = Math.min(SOUTH,b[1]);
      if (hi <= lo) continue;
      lines.push([a,b]);
      cuts.add(lo);
      cuts.add(hi);
      // Long straight sides have no intermediate vertices. End the taper
      // after six metres even on an unbroken hundred-metre segment.
      for (const end of [NORTH+6,SOUTH-6]) if (lo < end && end < hi) cuts.add(end);
    }
  }
  const edges = [[],[]];
  for (const z of [...cuts].sort((a,b) => a-b)) {
    let left = Infinity, right = -Infinity;
    for (const [[x0,z0],[x1,z1]] of lines) {
      if (z < z0 || z > z1) continue;
      const x = x0 + (x1-x0)*((z-z0)/(z1-z0));
      left = Math.min(left,x);
      right = Math.max(right,x);
    }
    edges[0].push([left,z]);
    edges[1].push([right,z]);
  }
  // Leave room under the shop steps. Taper back into the old footpath
  // at the two ends. Match the width on either side of a cell boundary.
  return edges.flatMap((edge,i) => {
    const outer = edge.map(([x,z]) => {
      const width = Math.min(13,1+2*Math.min(z-NORTH,SOUTH-z));
      return [x+(i ? width : -width),z];
    });
    outer.reverse();
    if (!i || !lane) return [edge.concat(outer)];
    // Both sides of the lane meet the concrete at an angle. Keep each
    // shared corner from the map, including the bend on the shop side.
    // Each cut has a bend. The last two vertices follow the main road.
    const r = lane.rings[0], [a,m,b] = r, [c,n,d] = r.slice(-5,-2);
    return [
      [...edge.filter(p => p[1]<a[1]), a,m,b, ...outer.filter(p => p[1]<b[1])],
      [d, ...edge.filter(p => p[1]>d[1]), ...outer.filter(p => p[1]>c[1]), c,n]
    ];
  });
}
