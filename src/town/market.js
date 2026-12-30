// Commercial Market Road runs north and south through four map cells.
// Between the end turns its outside edges never double back. Use the
// saved edge of the asphalt so the apron also fills each missing kerb.
export const NORTH = -4166, SOUTH = -3580;
export const marketWay = id => id === 229815097 || id === 233822661;

export const marketStreet = id => marketWay(id) || id === 230847140 || id === 230847142;
// Two ways with a planted strip between them: Saidpur Road and Sixth Road. The film euoOVKo0HQc and the photos of
// 30 June 2024 show worn concrete level with the road before the shops. The strip keeps its yellow and black kerb.
const pairs = new Set([233822657, 233822658, 217317592, 233822656, 318323095, 318323098]);
export const pairedEdge = id => pairs.has(id);
// Circular Road, Saidpur Road to Banni (film _Q4QXtnsSo4), Sarafa Bazar and its two side lanes (film idvK3c8V_9Q): no kerb at all.
const level = new Set([23013908, 23013762, 23494137, 625705901, 625705929]);
export const flatEdge = id => marketStreet(id) || level.has(id) || pairs.has(id);
/** true for a place on the side of the planted strip. q: an answer of town.near() */
export const byStrip = q => (q.S.marketMedian || q.S.flatPair) && q.lat > 0;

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
