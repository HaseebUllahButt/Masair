// The photographed parts of the paired Pindi streets. Distances and
// sources are in docs/TOWN-LIFE.md. Never put a strip on the shop side.
const roads = new Map();
function pair(kind, ...ways) { for (const id of ways) roads.set(id,kind); }
pair('sixth',318323095,318323098);
// Haider Road (Lawrence Road) faces three pieces of Haider Road.
const haiderThrough = 10316238;
pair('haider',haiderThrough,230172022,230172024,230172025);
pair('kashmir',203048384,230805727,203058393,688983175);
pair('liaqat',230824100,230824103);
pair('bakery',230805723,773659568,264416235);
pair('iqbal',22703379,318321579);
pair('fourth',22752409,230847141);

// KartaView 1999535785 and 1999536473. The kerb height is an estimate.
export const stripHeight = kind => kind === 'haider' ? .25 : .15;
export const stripRoad = S => roads.get(S.edges[0][15]);
export const yellowEdge = (kind,x,z) => (kind === 'haider' || kind === 'kashmir' && z > 510) && stretch(kind,x,z);
// Split at the limits of the photographed section too. Otherwise a
// long pavement edge can leave a gap in the last metre of the bed.
const limits = {
  sixth: [280,1083], kashmir: [-618,-352],
  liaqat: [-882,-497], bakery: [-36,151], iqbal: [-394,-15], fourth: [163,548]
};
const mall = [-1356,-1278];
export function stretch(kind,x,z) {
  if (!kind) return false;
  if (kind === 'haider') return true;
  const ends = kind === 'kashmir' && z > 510 ? mall : limits[kind];
  const t = kind === 'bakery' ? z : x;
  return t > ends[0] && t < ends[1];
}

// Kashmir Road 94 faces 96 and then 95. The narrow part has room
// only for stone. The wider part has small paving blocks and bushes.
export const kashmir94 = S => S.edges[0][15] === 203058397;
export const kashmirBed = s => s >= 94 && s <= 198 ? 'stone'
  : s >= 250 && s <= 400 ? 'paved' : undefined;

// Require the two facing halves. A side road or a turn can pass through
// this area too. The map supplies the outline of every opening.
export function stripAt(town,x,z) {
  let first, haiderSide, bed, facing;
  for (const q of town.near(x,z)) {
    if (q.lat <= 0 || q.e > 10) continue;
    if (x < -680 && x > -960 && z > 20 && z < 240 && q.e <= 4) {
      if (kashmir94(q.S)) bed = kashmirBed(q.s);
      const way = q.S.edges[0][15];
      if (way === 230805727 || way === 203048381) facing = true;
      if (bed && facing) return bed;
    }
    const k = stripRoad(q.S);
    if (!stretch(k,x,z)) continue;
    if (k === 'haider') {
      // Two pieces on the same side also meet at each junction.
      const side = q.S.edges[0][15] === haiderThrough;
      if (haiderSide !== undefined && side !== haiderSide) return k;
      haiderSide = side;
      continue;
    }
    if (first === k) return k;
    first = k;
  }
}

// The ground between the two roads of one street, whichever street it is: the two halves run in opposite directions,
// lie on opposite sides of the point and leave at most 10 m between them. The owner of the game: nobody parks or sells there.
const bare = name => name?.replace(/ \(.*/,'');
export const STRIP = 10;
export function betweenRoads(town,x,z,most = STRIP) {
  const near = [];
  for (const q of town.near(x,z)) {
    if (!q.S.oneway || !q.S.name || !q.S.path || q.e < -.02 || q.e > most) continue;
    if (q.s < .5 || q.s > q.S.path.length-.5) continue; // beyond its end
    const p = q.S.path.at(q.s), l = Math.hypot(p.x-x,p.z-z) || 1;
    near.push({ q, name: bare(q.S.name), ux: (p.x-x)/l, uz: (p.z-z)/l, dx: p.dx, dz: p.dz });
  }
  for (const a of near) for (const b of near) {
    if (a.q.S === b.q.S || a.name !== b.name || a.q.e+b.q.e > most) continue;
    if (a.ux*b.ux+a.uz*b.uz < -.85 && a.dx*b.dx+a.dz*b.dz < -.5) return a.q.S;
  }
  return null;
}
/** what may stand there: plants, lamps, poles, signs, fences and kerb stones. A thing that a photo shows there has ':real' in its seed */
export const STRIP_THINGS = /^(plants|planter|palmBox|palmpot|whitepot|bush|shrub|roundBush|broadBush|shortPalm|sapling|polelamp|lamppost|pole|transformer|flood|floodpole|rail|bollard|kerbBlock|chowk)$/;
export const mayStand = it => STRIP_THINGS.test(it.t) || /:real\d/.test(it.seed);

// The map supplies two 90 cm footpaths. Where they do not meet,
// fill only the empty part between their inside edges. Slice the cell
// at each outline vertex. Between slices every edge is a straight line.
export function fillStrips(town, S, lists, size, half, vertical, haider = false) {
  const own = lists[0], w = own.walks[0];
  if (!w) return;
  // Bakery Road runs almost north. Cut across it, not along it.
  const u = vertical ? 1 : 0, v = 1-u;
  const origin = [(w.x0+w.x1)/2,(w.z0+w.z1)/2].map(t => size*Math.floor(t/size));
  // Haider runs diagonally. A north-south slice misses one of the
  // rounded ends. Cut across both carriageways, then clip to the cell.
  // The two rounded ends at the crossing run along the diagonal of
  // the map. Parallel cuts keep the short returns in the same slice.
  const skew = haider ? 1 : 0;
  const project = p => haider ? [p[0]+skew*p[1],p[1]] : p;
  const z0 = origin[v], z1 = z0+size;
  const x0 = origin[u]+skew*z0, x1 = origin[u]+size+skew*z1;
  const edges = [], cuts = new Set([x0,x1]);
  const ends = haider ? [] : vertical ? limits.bakery : [...Object.values(limits).flat(), ...mall];
  for (const end of ends) if (end > x0 && end < x1) cuts.add(end);
  // The opposite pavement may be just over the cell boundary.
  for (const list of lists) for (const shape of [...list.walks,...list.asphalt,...list.junctions]) {
    for (const ring of shape.rings) for (let i=0;i<ring.length;i++) {
      const a=project(ring[i]), b=project(ring[(i+1)%ring.length]);
      if (Math.min(a[u],b[u])>=x1 || Math.max(a[u],b[u])<=x0 ||
          Math.min(a[v],b[v])>z1+12 || Math.max(a[v],b[v])<z0-12) continue;
      if (a[u]>x0 && a[u]<x1) cuts.add(a[u]);
      if (b[u]>x0 && b[u]<x1) cuts.add(b[u]);
      if (a[u] !== b[u]) edges.push({a,b,walk:shape.kind==='walk'});
    }
  }
  const at = ({a,b},x) => a[v]+(b[v]-a[v])*(x-a[u])/(b[u]-a[u]);
  const point = (x,z) => vertical ? [z,x] : [x-skew*z,z];
  const xs = [...cuts].sort((a,b)=>a-b);
  for (let i=1;i<xs.length;i++) {
    const lo=xs[i-1], hi=xs[i], x=(lo+hi)*.5;
    const lines=edges.filter(({a,b})=>(a[u]<x)!==(b[u]<x)).sort((a,b)=>at(a,x)-at(b,x));
    for (let j=1;j<lines.length;j++) {
      const a=lines[j-1], b=lines[j];
      // Sometimes the saved walk stops short. In that case the
      // asphalt itself bounds the strip and needs a kerb face.
      const start=at(a,x), end=at(b,x);
      if (end-start<.0001 || end-start>12) continue;
      const mid=point(x,(start+end)*.5);
      if (S.at(...mid)) continue;
      const kind = stripAt(town,...mid);
      if (!kind || (kind === 'haider') !== haider) continue;
      let ring=[point(lo,at(a,lo)),point(hi,at(a,hi)),point(hi,at(b,hi)),point(lo,at(b,lo))];
      ring = half(half(ring,v,z0,1),v,z1,-1);
      if (haider) ring = half(half(ring,0,origin[0],1),0,origin[0]+size,-1);
      if (ring.length >= 3) own.walks.push(Object.assign(S.add([ring],'walk'),{fill:true, kerb:!a.walk || !b.walk}));
    }
  }
}
