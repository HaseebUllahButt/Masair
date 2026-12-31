// Tyre Bazaar, KartaView 2014038281 to 2014038521, 19 July 2024.
// The map gives the kerbs. The shop rows give the back edges of the walks.
// Coordinates in metres. Both cells must use the same point at x = -1000.
export const TYRE = 23526315;
export const tyreLane = s => Math.max(0, Math.min(1, 2*(s-103.5), 2*(109.5-s)));

// The white shop faces Bansoon Wala Chowk. The kerb turns round its
// front instead of projecting a narrow tip into the square.
const turn = [[-893.65,-1923.44],[-892.03,-1923.97],[-890.41,-1923.94],
  [-889.15,-1923.35],[-885.12,-1919.82],[-884.38,-1918.54],[-884.05,-1916.6]];
const corner = ([x,z]) => x === -88393 && z === -192909;
export function tyreRoad(map, ring) {
  const i = map.findIndex(corner);
  if (i >= 0) ring.splice(i,1,...turn);
}

// Split the walk across the side lane. The two half-metre ramps and
// the rough concrete meet the road at the same points as the kerb.
const wallEnd = [-937.61,-1892.56];
function mouth(ring, add) {
  const start = ring.indexOf(wallEnd), end = ring.indexOf(turn[0]);
  const back = ring.slice(start,start+2), front = ring.slice(end,end+2);
  // Distance along the last straight, measured from Hamilton Road.
  const at = ([x,z]) => 97.38 + .8643*(x+941.89) - .503*(z+1899.71);
  const section = s => {
    const point = (a,b) => {
      const t = (s-at(a))/(at(b)-at(a));
      return a.map((v,i) => v+(b[i]-v)*t);
    };
    return [point(...back),point(...front)];
  };
  const cuts = [103.5,104,109,109.5].map(section);
  for (let i=0;i<3;i++) {
    const [a,b] = cuts[i], [c,d] = cuts[i+1];
    add([a,c,d,b],i===1);
  }
  const far = ring.splice(start+1,end-start,...cuts[0]);
  add([cuts[3][0],...far,cuts[3][1]]);
}

export function tyreWalk(map, ring, add) {
  const i = map.findIndex(([x,z]) => x === -100000 && z === -184191);
  if (i >= 0) {
    ring[i] = [-1000,-1838.2];
    const j = map.findIndex(corner);
    if (j < 0) {
      ring[i-1] = [-1000.58,-1837.29];
      return;
    }
    // South-east, 6.2 to 7.7 m from the road centre to the shutters.
    ring.splice(j,1,...turn.slice().reverse());
    const last = map.findIndex(([x,z]) => x === -88485 && z === -192752);
    ring.splice(i+1,last-i,[-995.01,-1845.67],[-987.5,-1856.02],[-986.51,-1857.57],
      [-985.48,-1859.18],[-983.45,-1861.08],[-966.33,-1873.24],[-952.81,-1881.83],
      wallEnd,[-893.19,-1918.67],[-889.8,-1917.65],[-887,-1915.4],[-884.96,-1912]);
    mouth(ring,add);
    return;
  }
  const k = map.findIndex(([x,z]) => x === -100000 && z === -185924);
  if (k < 0) return;
  // North-west, a narrower walk. Taper back before the two crossings.
  ring[k] = [-1000,-1861.36];
  const first = map.findIndex(([x,z]) => x === -94423 && z === -190373);
  if (first < 0) ring.splice(k+1,0,[-1011.57,-1843.18],[-1011.15,-1841.73]);
  else ring.splice(first,k-first,[-895.28,-1932.21],[-901.99,-1929.81],[-930.55,-1913.26],
    [-945.49,-1904.48],[-962.79,-1892.07],[-995.34,-1867.62],[-997.15,-1865.59]);
}
