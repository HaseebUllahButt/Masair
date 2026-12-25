// Where things stand at the lake. Pure numbers: the city worker reads this too, so that no street tree, pole or
// walker is ever set where a stop, its lane or its view is.
export const LEVEL = 27.32;
const DEG = Math.PI / 180;
/** stretches of the southbound side (metres) where the trees between road and water open: glimpses while riding */
export const GLIMPSES = [[7605, 7680], [7770, 7850], [7915, 7985], [8185, 8250]];

/** a stop with its own frame: u runs along the sea wall, v out over the water (the edge of the wall is v = 0) */
export function placeStop(s) {
  const a = s.wall.az * DEG, fx = Math.sin(a), fz = -Math.cos(a), rx = -fz, rz = fx, o = s.wall, top = LEVEL + o.top;
  const at = (u, v) => [o.x + fx * u + rx * v, o.z + fz * u + rz * v], to = (x, z) => [(x - o.x) * fx + (z - o.z) * fz, (x - o.x) * rx + (z - o.z) * rz];
  const [ex, ez] = at(s.eye[0], s.eye[1]), la = s.look[0] * DEG, lx = Math.sin(la), lz = -Math.cos(la);
  return { ...s, a, fx, fz, rx, rz, top, at, to, ex, ez, lx, lz,
    /** true where nothing of the street may stand */
    keep(x, z) {
      const [u, v] = to(x, z); if (u > o.from - 9 && u < o.to + 9 && v > -o.deep - 14 && v < 12) return true;
      const dx = x - ex, dz = z - ez, d = Math.hypot(dx, dz), w = Math.atan2(dx * -lz + dz * lx, dx * lx + dz * lz) / DEG; if (d < 22 || d < 300 && w > s.open[0] && w < s.open[1]) return true; // w = degrees to the right of the middle of the view
      if (d < 200) for (const p of s.lane) if ((p[0] - x) ** 2 + (p[2] - z) ** 2 < 9) return true; return false;
    } };
}
export const placeStops = list => list.map(placeStop);

/** is this place in one of the open stretches? near = the distance along the southbound side of the closest road point */
export function inGlimpse(route, x, z) {
  if (x < 4040 || x > 4420 || z < -11330 || z > -10600) return false;
  const n = route.south.nearest(x, z, 7560, 8300), p = route.south.at(n.s), side = (x - p.x) * p.rx + (z - p.z) * p.rz; if (side > 0) return false;
  // a rider looks ahead, not sideways: the gap leans forward with the distance from the road
  const s = n.s - n.d * .55; return GLIMPSES.some(g => s > g[0] - 25 && s < g[1]);
}

/** Everything that stands at a stop, as boxes in its own frame: [name, u from, to, v from, to, height from, to]. Heights
 *  count from the paving. stops.js draws them, the city layout claims them, tools/audit/lake.mjs checks them. */
export const PILLARS = { west: [-12.6, -8.4, -4.2, 0, 4.7, 8.65, 11.35, 15, 18.7], park: [-13.7, -9.2, -4.7, 0, 4.7, 10.7] };
export const TREE_AT = { west: [8.3, -5.0], park: [-9.2, -5.0] };
export const BOXES = {
  west: [
    ...PILLARS.west.map((u, i) => ['pillar' + i, u - .3, u + .3, -.62, -.02, 0, 1.3]),
    ['bench', 4.1, 6.0, -2.35, -1.7, 0, .95], ['stall', 12.0, 15.2, -6.6, -1.2, 0, 2.7], ['planter', 7.3, 9.3, -6.0, -4.0, 0, .45],
    ['lamp', 17.6, 18.0, -1.5, -1.1, 0, 3.4], ['steps', 9, 11, -.62, .95, -1, .02], ['jetty', 9, 11, .95, 14.4, -3.5, -.9], ['jetty head', 7.2, 12.8, 14.4, 17.6, -3.5, -.9],
    ['bin', 16.4, 16.9, -7.0, -6.5, 0, 1.0],
  ],
  park: [
    ...PILLARS.park.map((u, i) => ['pillar' + i, u - .3, u + .3, -.62, -.02, 0, 1.35]),
    ['bench', -6.0, -4.1, -2.35, -1.7, 0, .95], ['bench2', 5.0, 6.9, -2.35, -1.7, 0, .95], ['planter', -10.2, -8.2, -6.0, -4.0, 0, .45],
    ['lamp', -12.1, -11.7, -1.6, -1.2, 0, 3.4], ['lamp2', 8.0, 8.4, -1.6, -1.2, 0, 3.4], 
    ['pavilion', -47.4, -40.6, 6.2, 13, -4, 5.2], ['pavilion bridge', -45.1, -42.9, -3.2, 6.2, -3, 1.0],
  ],
};
/** who is there: [kind, u, v, the way they look (degrees from the water, clockwise seen from above), pose, height, seat] */
export const FOLK = {
  west: [[2, 4.6, -1.95, 0, 2, 0, .46], [0, 5.4, -1.95, 0, 2, 0, .46], [1, 14.5, -3.6, 97, 4, 0], [3, 9.6, 16.4, -28, 0, -.95]],
  park: [[4, -5.5, -1.95, 0, 2, 0, .46], [6, -4.7, -1.95, 0, 2, 0, .46], [0, -43.2, 8.2, -70, 0, .02], [5, -45.2, 11.6, 0, 0, .02]],
};
/** beds of reeds that belong to the picture: [u, v, radius] */
export const BEDS = { west: [[21.5, 1.2, 2.2], [26, 2.2, 3], [32.5, 1.2, 2.4], [39, 1.6, 3.4]], park: [[-17.6, 1.4, 1.9], [-21.5, 2.6, 2.6], [-28.5, 1.4, 2.2], [-35, 2.0, 2.6], [-53, 1.5, 3]] };
/** single trees that belong to the picture: [species number of the city, u, v, size] (4 = bougainvillea) */
export const ACCENTS = { west: [[4, 23.5, -6.5, 1.5], [0, 31, -9, 1.25], [5, 43, -8, 1.3], [0, 56, -9, 1.35]], park: [[4, -21, -4.5, 1.5], [4, -27.5, -5, 1.25], [0, -56, -13, 1.35], [2, -66, -10, 1.2]] };
/** the brown board that shows the way: metres before the lay-by, metres from the edge of the road */
export const SIGN = { before: 64, off: 4.5 };
