// Everything the ground needs to know about a place: which road surface is here, how high the land
// lies, what stands around it. Pure numbers, runs in the worker.
import { ASGHAR_WEST, asgharYard } from '../../town/asghar.js';
import { hamiltonEdge, JAMIA, kohatiWalk } from '../../town/market.js';
import { officeLevel, officeLand, roadsideRise } from './murree.js';
import { covered } from '../../landmarks/underpass/shell.js';
const clamp = (x, a, b) => (x < a ? a : x > b ? b : x);
export const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const CELL = 24;
const key = (i, j) => i * 100003 + j;
/** a piece of a road between two of its points, and the cells it lies in: [x0, x1, z0, z1] */
function piece(r, i) {
  const a = r.pts[i], b = r.pts[i + 1], hw = r.hwAt ? Math.max(r.hwAt(r.s[i]), r.hwAt(r.s[i + 1])) : r.hw, g = { r, i, hw, ax: a[0], ay: a[1], az: a[2], bx: b[0] - a[0], by: b[1] - a[1], bz: b[2] - a[2], l2: 0 }; g.l2 = g.bx * g.bx + g.bz * g.bz || 1e-9; return g;
}
const reach = (a, b, R) => [Math.floor((Math.min(a[0], b[0]) - R) / CELL), Math.floor((Math.max(a[0], b[0]) + R) / CELL), Math.floor((Math.min(a[2], b[2]) - R) / CELL), Math.floor((Math.max(a[2], b[2]) + R) / CELL)];
const PART = 32, WIDE = 8; // points in one part of a long road; cells in one wide square, on each side
/** The road pieces of each cell. The long roads (all 26 km are there from the start) are cut into pieces for a cell when somebody asks for it the first time:
 *  a start needs a few hundred metres of them. Until then each wide square only knows which parts come near it. Roads that come later are cut at once */
class Cells {
  constructor() { this.map = new Map(); this.wide = new Map(); }
  /** a long road, before anybody asks */
  road(r, cut = new Map()) {
    const P = r.pts, R = r.hw + 26, size = CELL * WIDE;
    for (let i = 0; i < P.length - 1; i += PART) {
      let x0 = Infinity, x1 = -x0, z0 = x0, z1 = -x0; const e = Math.min(i + PART, P.length - 1); for (let k = i; k <= e; k++) { const p = P[k]; if (p[0] < x0) x0 = p[0]; if (p[0] > x1) x1 = p[0]; if (p[2] < z0) z0 = p[2]; if (p[2] > z1) z1 = p[2]; }
      const part = { r, R, cut, i, e, x0: x0 - R, x1: x1 + R, z0: z0 - R, z1: z1 + R }; for (let x = Math.floor(part.x0 / size); x <= Math.floor(part.x1 / size); x++) for (let z = Math.floor(part.z0 / size); z <= Math.floor(part.z1 / size); z++) { const k = key(x, z), L = this.wide.get(k); if (L) L.push(part); else this.wide.set(k, [part]); }
    }
    return cut;
  }
  /** the list of a cell, or undefined where no road is near */
  get(k) { let L = this.map.get(k); if (L === undefined) this.map.set(k, L = this.fill(k)); return L ?? undefined; }
  /** the same, for a road that comes in */
  open(k) { let L = this.get(k); if (!L) this.map.set(k, L = []); return L; }
  fill(k) {
    const x = Math.round(k / 100003), z = k - x * 100003, near = this.wide.get(key(Math.floor(x / WIDE), Math.floor(z / WIDE))); if (!near) return null; const X = x * CELL, Z = z * CELL; let L = null;
    for (const { r, R, cut, i: from, e, x0, x1, z0, z1 } of near) {
      if (x0 > X + CELL || x1 < X || z0 > Z + CELL || z1 < Z) continue; const P = r.pts;
      for (let i = from; i < e; i++) {
        const a = P[i], b = P[i + 1]; if ((a[0] < b[0] ? a[0] : b[0]) - R >= X + CELL || (a[0] > b[0] ? a[0] : b[0]) + R < X || (a[2] < b[2] ? a[2] : b[2]) - R >= Z + CELL || (a[2] > b[2] ? a[2] : b[2]) + R < Z) continue;
        let g = cut.get(i); if (!g) cut.set(i, g = piece(r, i)); (L ??= []).push(g);
      }
    }
    return L;
  }
}
const kept = () => ({ test: null /* the last answer to one question */, x: NaN, z: NaN, g: null, d: 0, t: 0, e: 0 });
/** The road pieces of one cell in groups of up to eight that follow each other, each with its box: [x0, x1, z0, z1, widest half]. A town cell has hundreds of pieces, and a question needs only a few */
function groups(L) {
  const had = L.groups; if (had && had.count === L.length) return had;
  const box = [], road = [], from = []; let r = null, n = 8;
  for (let i = 0; i < L.length; i++) {
    const g = L[i], b = box.length - 5, x0 = Math.min(g.ax, g.ax + g.bx), x1 = Math.max(g.ax, g.ax + g.bx), z0 = Math.min(g.az, g.az + g.bz), z1 = Math.max(g.az, g.az + g.bz);
    if (g.r !== r || n === 8) { box.push(x0, x1, z0, z1, g.hw); road.push(r = g.r); from.push(i); n = 1; continue; }
    n++; if (x0 < box[b]) box[b] = x0; if (x1 > box[b + 1]) box[b + 1] = x1; if (z0 < box[b + 2]) box[b + 2] = z0; if (z1 > box[b + 3]) box[b + 3] = z1; if (g.hw > box[b + 4]) box[b + 4] = g.hw;
  }
  from.push(L.length); for (let b = 0; b < box.length; b += 5) { box[b] -= 1e-6; box[b + 1] += 1e-6; box[b + 2] -= 1e-6; box[b + 3] += 1e-6; box[b + 4] += 1e-6; } // no piece is lost to rounding
  return L.groups = { count: L.length, box: new Float64Array(box), road, from, kept: [kept(), kept(), kept(), kept(), kept()] };
}

/** questions that are asked for every point of the ground: one function each, so that the city can keep the answers (city/roads.js) */
const WAY = r => !!r.way;
export const RIDDEN = r => r.route || r.cls === 'uturn', BESIDE = r => !r.route;
export class Net {
  constructor(route, terrain, metro) {
    this.footings=(metro.zones??[]).filter(z=>['stairs','pier'].includes(z.kind)).map(({poly})=>{
      const X=poly.map(p=>p[0]),Z=poly.map(p=>p[1]);
      return [Math.min(...X),Math.max(...X),Math.min(...Z),Math.max(...Z)];
    });
    this.terrain = terrain; this.grid = new Cells(); this.main = new Cells(); /* the two ridable carriageways alone, in the same cells */ this.ids = new Set(); this.metro = [];
    this.lines = [route.north, route.south]; this.ribs = [];
    route.north.tag = 'north'; route.south.tag = 'south';
    const carriageway = (P, more) => {
      const pts = [], { x, y, z } = P; for (let s = 0; s < P.length; s += 2) pts.push([x[s], y[s], z[s]]); if (P.length % 2 === 0) pts.push([x, y, z].map(row => P.point(row, P.length)));
      return this.add({ P, w: P.w[0], hwAt: s => P.point(P.w, s) / 2, pts, step: 2, ...more });
    };
    this.route = this.lines.map((P, i) => carriageway(P, { id: P.tag, route: i + 1, cls: 'route' }));
    // second ways, beside or below the main road (route.js). They count as ride roads for everybody who keeps clear of the traffic
    this.ways = (route.ways ?? []).map((w, i) => carriageway(w.path, { id: w.id, route: 3 + i, cls: 'way', way: w, main: this.route[w.side], deep: this.lines[w.side].at((w.nose[0] + w.nose[1]) / 2, {}).kind === 'underpass' /* it runs beside an open cut, not below a deck */ }));
    for (const l of route.links ?? []) this.add({ id: l.id, route: 0, w: l.w, pts: densify(l.pts, 2), cls: 'service', lanes: 2, oneway: false, kind: 'road' });
    this.replaced = new Set((route.ways ?? []).flatMap(w => w.replaces ?? []));
    route.uturns.forEach((u, i) => this.add({ id: 'uturn' + i, route: 0, w: 8.4, pts: u.raw.map(p => [p[0], p[1], p[2]]), cls: 'uturn' }));
    this.officeLevel = officeLevel(this);
    this.built = true; this.mgrid = new Map(); this.mnear = new Map();
    for (let i = 0; i < metro.track.length; i++) { const t = metro.track[i], k = key(Math.floor(t[0] / CELL), Math.floor(t[2] / CELL)); (this.mgrid.get(k) ?? this.mgrid.set(k, []).get(k)).push(t); }
  }
  add(r) {
    r.hw = r.w / 2; const p = r.pts; r.s = [0]; for (let i = 1; i < p.length; i++) r.s.push(r.s[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][2] - p[i - 1][2]));
    this.ribs.push(r); if (!this.built) { const cut = this.grid.road(r); if (r.route) this.main.road(r, cut); return r; }
    const R = r.hw + 26; let X0 = NaN, X1, Z0, Z1, near;
    for (let i = 0; i < p.length - 1; i++) {
      const seg = piece(r, i), [x0, x1, z0, z1] = reach(p[i], p[i + 1], R);
      // the next piece mostly lies in the same cells
      if (x0 !== X0 || x1 !== X1 || z0 !== Z0 || z1 !== Z1) { X0 = x0; X1 = x1; Z0 = z0; Z1 = z1; near = []; for (let x = x0; x <= x1; x++) for (let z = z0; z <= z1; z++) near.push(this.grid.open(key(x, z))); }
      for (const L of near) L.push(seg);
    }
    return r;
  }
  /** Adds the side roads of one map chunk (once). Copies of the ridable carriageways are left out. */
  addChunk(id, roads) {
    if (this.ids.has(id)) return; this.ids.add(id);
    for (const o of roads) {
      if (!o.pts || o.pts.length < 2 || /foot|path|steps|cycle|busway|track|pedestrian/.test(o.class)) continue;
      if (this.replaced.has(String(o.id).split('-')[0])) continue; // drawn as a second way
      if (/Metro/i.test(o.name ?? '') && /bus/i.test(o.name)) continue;
      let on = 0, n = 0; for (let i = 0; i < o.pts.length; i++) { const p = o.pts[i], q = this.nearMain(p[0], p[2]); n++; if (q && q.d < q.hw * 0.55 && Math.abs(q.y - p[1]) < 1.6) on++; }
      if (n > 2 && on / n > 0.6) continue;
      const width=clamp(o.width || 4,3,24);
      // Start the descent on Tipu Road, outside the southbound lane.
      // The mapped junction is on the centre line of Murree Road.
      const samples=o.id==='1302809155-0'
        ? densify([[81,-4.65,-300.82],[79.6,-4.65,-297.6],[75.55,-5.37,-288.4],...o.pts.slice(2)],2)
        : densify(o.pts,2);
      // A service lane alongside a rising deck must pass outside its retaining wall.
      const pts=samples.map(([x,y,z],i)=>{
        // Lift the two bypass decks so their 1.1 m soffits clear both lanes.
        if (x>8150 && x<8470 && o.kind==='bridge' && z < -14650) {
          y+=1.4*smooth(0,1,(135-Math.abs(z+14822))/100);
        }
        const main=this.nearMain(x,z);
        if(!main||main.e>width/2+1.2||main.d<.1)return [x,y,z];
        const a=samples[Math.max(0,i-1)],b=samples[Math.min(samples.length-1,i+1)];
        const k=main.r.pts[main.i],l=main.r.pts[main.i+1];
        const dx=b[0]-a[0],dz=b[2]-a[2],u=l[0]-k[0],v=l[2]-k[2];
        const parallel=Math.abs(dx*u+dz*v)>.78*Math.hypot(dx,dz)*Math.hypot(u,v);
        const rise=Math.abs(main.y-y);
        if(parallel&&rise>.3&&rise<6.6&&main.d>main.hw*.6){
          const gap=(width/2+1.2-main.e)*smooth(.3,.85,rise)/main.d;
          x+=(x-main.x)*gap;z+=(z-main.z)*gap;
        }
        return [x,y,z];
      });
      // Beside an open cut a side street ends at the street above it. It does not hang over the wall.
      const over=([x,,z])=>{ const m=this.nearMain(x,z,r=>!r.way); const box=m&&covered(m.r.P), at=m?(m.i+m.t)*2:0; if(!m||m.e>width/2+1.3||this.terrain.height(m.x,m.z)-m.y<.2||box&&at>box[0]&&at<box[1] /* on the roof */)return false; const w=this.nearMain(x,z,WAY); return !!w?.r.deep && w.e<3; }; // seen from its whole width
      if(this.ways.some(w=>w.deep)){ while(pts.length>2 && over(pts[0]))pts.shift(); while(pts.length>2 && over(pts[pts.length-1]))pts.pop(); }
      this.add({ id: o.id, route: 0, w: width, pts, cls: o.class, lanes: o.lanes || 1, oneway: o.oneway, kind: o.kind, chunk: id, name: o.name });
    }
  }
  /** nearest road (by distance to its centre line, less its half width) that passes the test */
  near(x, z, test) { return this.best(this.grid.get(key(Math.floor(x / CELL), Math.floor(z / CELL))), x, z, test); }
  /** the same for the ridable carriageways only: most questions are about them, and in a town the other list is ten times longer */
  nearMain(x, z, test) { return this.best(this.main.get(key(Math.floor(x / CELL), Math.floor(z / CELL))), x, z, test); }
  best(L, x, z, test) {
    if (!L) return null; const R = groups(L), A = R.kept[test === undefined ? 0 : test === RIDDEN ? 1 : test === BESIDE ? 2 : test === WAY ? 3 : 4];
    // the same place is often asked twice in a row. A place close by cannot be further from a road than this one, plus the way between them: what lies beyond that is not looked at
    if (A.test !== test || A.x !== x || A.z !== z) {
      const cap = A.test === test ? A.e + Math.sqrt((x - A.x) * (x - A.x) + (z - A.z) * (z - A.z)) + 1e-6 : 1e9, B = R.box, O = R.road; let g = null, d = 0, t = 0, bd = 1e9;
      for (let k = 0, b = 0; k < O.length; k++, b += 5) {
        const m = (bd < cap ? bd : cap) + B[b + 4]; if (!(m > 0)) continue;
        const X = x < B[b] ? B[b] - x : x > B[b + 1] ? x - B[b + 1] : 0, Z = z < B[b + 2] ? B[b + 2] - z : z > B[b + 3] ? z - B[b + 3] : 0;
        if (X * X + Z * Z > m * m || test && !test(O[k])) continue;
        for (let i = R.from[k], n = R.from[k + 1]; i < n; i++) {
          const q = L[i]; let u = ((x - q.ax) * q.bx + (z - q.az) * q.bz) / q.l2; u = u < 0 ? 0 : u > 1 ? 1 : u;
          const dx = x - q.ax - q.bx * u, dz = z - q.az - q.bz * u, l = Math.sqrt(dx * dx + dz * dz), e = l - q.hw;
          if (e < bd) { bd = e; g = q; d = l; t = u; }
        }
      }
      A.test = test; A.x = x; A.z = z; A.g = g; A.d = d; A.t = t; A.e = bd;
    }
    const g = A.g, t = A.t;
    return g && { r: g.r, d: A.d, e: A.e, hw: g.hw, y: g.ay + g.by * t, x: g.ax + g.bx * t, z: g.az + g.bz * t, i: g.i, t, side: (x - g.ax) * -g.bz + (z - g.az) * g.bx };
  }
  /** how far outside the ridable carriageways (below 0: on one), or 1e9 when that is more than far. at.y is its height there. No new object: for checks of every triangle */
  outside(x, z, at, far = 1e9) {
    const L = this.main.get(key(Math.floor(x / CELL), Math.floor(z / CELL))); let bd = 1e9; if (!L) return bd;
    const R = groups(L), B = R.box;
    for (let k = 0, b = 0; b < B.length; k++, b += 5) {
      const m = (bd < far ? bd : far) + B[b + 4]; if (!(m > 0)) continue;
      const X = x < B[b] ? B[b] - x : x > B[b + 1] ? x - B[b + 1] : 0, Z = z < B[b + 2] ? B[b + 2] - z : z > B[b + 3] ? z - B[b + 3] : 0; if (X * X + Z * Z > m * m) continue;
      for (let i = R.from[k], n = R.from[k + 1]; i < n; i++) {
        const q = L[i]; let u = ((x - q.ax) * q.bx + (z - q.az) * q.bz) / q.l2; u = u < 0 ? 0 : u > 1 ? 1 : u;
        const dx = x - q.ax - q.bx * u, dz = z - q.az - q.bz * u, e = Math.sqrt(dx * dx + dz * dz) - q.hw;
        if (e < bd) { bd = e; at.y = q.ay + q.by * u; }
      }
    }
    return bd;
  }
  /** is this point on another road surface at about height y? */
  onOther(x, z, y, self, margin = 0, tol = 1.3, skip = null) {
    const L = this.grid.get(key(Math.floor(x / CELL), Math.floor(z / CELL))); if (!L) return false;
    const R = groups(L), B = R.box, O = R.road, ridden = self?.cls === 'route';
    for (let k = 0, b = 0; k < O.length; k++, b += 5) {
      const m = margin + 1.3 + B[b + 4]; if (!(m > 0)) continue; // a road counts up to 1.2 m beyond its end
      const X = x < B[b] ? B[b] - x : x > B[b + 1] ? x - B[b + 1] : 0, Z = z < B[b + 2] ? B[b + 2] - z : z > B[b + 3] ? z - B[b + 3] : 0; if (X * X + Z * Z > m * m) continue;
      const r = O[k]; if (r === self || skip !== null && r.cls === skip || ridden && r.cls === 'route') continue;
      for (let i = R.from[k], n = R.from[k + 1]; i < n; i++) {
        const g = L[i], u = ((x - g.ax) * g.bx + (z - g.az) * g.bz) / g.l2, end = (g.i === 0 && u < 0) || (g.i === r.pts.length - 2 && u > 1); let t = u < 0 ? 0 : u > 1 ? 1 : u, w = t;
        if (end) { const m = 1.2 / Math.sqrt(g.l2); if (u < -m || u > 1 + m) continue; w = u; }
        const dx = x - g.ax - g.bx * w, dz = z - g.az - g.bz * w;
        if (Math.sqrt(dx * dx + dz * dz) < g.hw + margin && Math.abs(g.ay + g.by * t - y) < tol) return true;
      }
    }
    return false;
  }
  /** the land without cuts: terrain, drawn up or down to meet the ridable road where that lies on the ground */
  land(x, z) {
    const q = this.nearMain(x, z);
    return this.landAt(x, z, q, q?.r.deep ? .04 : .10);
  }
  landAt(x, z, q, rise) {
    let y = this.terrain.height(x, z);
    if (q) {
      const e = q.y - this.terrain.height(q.x, q.z), g = 1 - smooth(.5, 1.3, Math.abs(e));
      if (g > 0) y += (q.y + roadsideRise(q, rise) - y) * g * (1 - smooth(6, 24, q.e));
    }
    return z > -1040 && z < -970 && x > -40 && x < 30 ? officeLand(x, z, y, this.officeLevel) : y;
  }
  /** the ground mesh: as land(), but tucked under road and pavement and cut away in an underpass */
  floor(x, z) {
    let y = this.land(x, z); const q = this.near(x, z, RIDDEN);
    if (q) {
      const e = q.y - this.terrain.height(q.x, q.z);
      if (e < -0.7) { if (q.e < 0.9) y = Math.min(y, q.y - 0.5); } // build.js leaves these cells open
      else if (e < 1.4) { if (q.e < 3.4) y = Math.min(y, q.y - 0.20 + 0.18 * smooth(2.2, 3.4, q.e)); }
    }
    // The street beside an open cut lies nearer to this point than the cut itself: the ground still stays below the ramp and behind its wall.
    if (q?.r.deep && q.e < 6) { const m = this.nearMain(x, z, r => r === q.r.main); if (m) { if (m.y - this.terrain.height(m.x, m.z) < -0.7) { if (m.e < 0.9) y = Math.min(y, m.y - 0.5); } else if (m.e < 3.4) y = Math.min(y, m.y - 0.20 + 0.18 * smooth(2.2, 3.4, m.e)); } }
    if(q?.r.route && q.side>0 && q.e>0 && q.e<9){
      const other=this.nearMain(x,z,r=>r!==q.r);
      if(other?.side>0 && other.e+q.e<15 && Math.abs(other.y-q.y)<.7)y=Math.min(y,Math.min(q.y,other.y)-.16);
    }
    // Between a flyover ramp and the road below it, the ground goes under the lower one: no earth through the kerb.
    if (q?.r.route && !q.r.way && q.e < 6) { const w = this.nearMain(x, z, WAY); if (w && w.e < 3.4) y = Math.min(y, w.y - .20 + .18 * smooth(2.2, 3.4, w.e)); }
    // The four-metre ground grid must pass below the sloping side asphalt.
    if(z < -8400 && q && q.e<6){
      for(const rib of this.route){
        const edge=this.nearMain(x,z,r=>r===rib);
        if(edge && edge.e<6 && Math.abs(edge.y-y)<1.6)y=Math.min(y,edge.y-.24);
      }
    }
    const side=this.near(x,z,BESIDE);
    if(side&&side.e<2.5&&Math.abs(side.y-y)<1.5)y-=.12*(1-smooth(1,2.5,side.e));
    return this.town ? this.townFloor(x,z,y) : y;
  }
  /** beside the town streets (src/town) the land is level with them, and below them it lies 14 cm lower */
  townFloor(x, z, y) {
    if (this.town.layered && this.town.inPack(x,z)) {
      // The mesh cuts the Red Line separately at its exact width.
      const bed = this.town.streetBed(x,z,y,true), m = this.nearMain(x,z);
      if (!m || m.e > 10) return bed;
      // Keep the original cut under Murree Road, including both ramps.
      let low = Math.min(y,bed,m.y-.22);
      // At the fork the ramp and the main road share an embankment.
      // The uncut valley floor can be six metres below both roads.
      for (const n of this.town.joins) {
        const d = (x-n.x)**2 + (z-n.z)**2;
        if (d >= 3600 || !n.ends.some(({S}) => S.pack === 'isb')) continue;
        const edge = this.town.outside(x,z);
        // Match the 14 cm inset on the road shoulder at the join.
        const bank = Math.min(bed+.08,m.y-.14);
        low += (bank-low)*(1-smooth(5,12,edge))*(1-smooth(1600,3600,d));
      }
      return low + (bed-low)*smooth(3,10,m.e);
    }
    const e = this.town.outside(x, z); if (e > 24) return y; const h = this.town.height(x, z), m = this.nearMain(x, z), far = m && Math.abs(m.y - h) < 3 ? smooth(3, 10, m.e) : 1; if (Math.abs(h - y) > 3) return y;
    // Cover the full shop apron, including the terrain grid diagonal.
    // The petrol station paving reaches 14.7 m beyond the asphalt.
    if (e < 21 && this.town.near(x,z).some(q => (q.S.marketMedian && q.lat < 0 && q.e < 18) ||
      (q.S.name === 'Commercial Market lane' && q.e < 10) ||
      (q.S.edges[0][15] === ASGHAR_WEST && asgharYard(q,6))))
      return Math.min(y,h-.14);
    const t = h + .03, level = t + (y - t) * smooth(6, 24, e);
    const bed = Math.min(y + (level - y) * far, h - .14 + .17 * smooth(1.8, 5.5, e) + 9 * smooth(5.5, 7, e));
    // Jamia Masjid and Circular Roads have level forecourts. The usual 14 cm
    // cut below the road makes a ditch behind the narrow walk on the 4 m grid.
    // Leave clearance under the concrete. Blend back behind the shop steps.
    // The south shop steps on Hamilton Road are 10 m beyond the asphalt.
    const gate = hamiltonEdge(x,z);
    if (gate < 4) return bed + (h - .02 + .02*smooth(0,5,e) - bed) * far * (1-smooth(0,4,gate));
    if (e < 10 && far > 0) {
      let edge = 10;
      for (const q of this.town.near(x,z)) {
        const way = q.S.edges[0][15];
        if (way === JAMIA || way === 23013908) edge = Math.min(edge,q.e);
        // Keep the Haq Bahoo row on its existing ground at the north corner.
        const kohati = kohatiWalk(q);
        if (kohati && (q.lat > 0 || q.s > 40))
          edge = Math.min(edge, Math.max(q.e, 10 - 4 * kohati));
      }
      if (edge < 10) return bed + (h - .02 + .02*smooth(0,5,e) - bed) * far * (1-smooth(6,10,edge));
    }
    return bed;
  }
  /** the open crossing on the roof of an underpass, between the two streets beside it: one plain surface (landmarks/underpass/shell.js) */
  roof(x, z) {
    if (!this.ways.some(w => w.deep)) return false; const m = this.nearMain(x, z, r => !r.way); if (!m || m.e > 9) return false;
    const box = covered(m.r.P), at = (m.i + m.t) * 2; if (!box || at < box[0] || at > box[1]) return false; const w = this.nearMain(x, z, r => r.deep); return !w || w.side > 0 && w.e > -.5;
  }
  /** is this point over an underpass cut? */
  cut(x, z) { const q = this.nearMain(x, z); return !!q && q.e < 0.35 && q.y - this.terrain.height(q.x, q.z) < -0.7; }
  /** stretches where the streets above close the underpass: [from, to] in metres along one carriageway */
  covers(P) {
    if (P.covers) return P.covers; const o = []; let a = null, last = null, rib = this.route.find(r => r.id === P.tag);
    for (let s = 0; s <= P.length; s += 2) { const T = this.terrain.height(P.point(P.x, s), P.point(P.z, s)); if (P.point(P.y, s) - T > -5.8) { if (a != null) { o.push([a - 1.5, last + 1.5]); a = null; } continue; } const p = P.at(s); let hit = false; for (const l of [-p.w / 2, 0, p.w / 2]) if (this.onOther(p.x + p.rx * l, p.z + p.rz * l, T, rib, 0, 1.6)) hit = true; if (hit) { if (a != null && s - last > 34) { o.push([a - 1.5, last + 1.5]); a = null; } a ??= s; last = s; } }
    if (a != null) o.push([a - 1.5, last + 1.5]);
    const box = covered(P); return (P.covers = box ? o.map(c => (c[0] < box[1] && c[1] > box[0] ? box : c)) : o); // Committee Chowk: the whole concrete box, not only the two lanes on it
  }
  metroNear(x, z) {
    const i = Math.floor(x / CELL), j = Math.floor(z / CELL), k = key(i, j); let L = this.mnear.get(k), b = 1e18, y = 0;
    if (!L) { L = []; for (let a = i - 1; a <= i + 1; a++) for (let c = j - 1; c <= j + 1; c++) for (const t of this.mgrid.get(key(a, c)) ?? []) L.push(t); this.mnear.set(k, L); }
    for (let n = 0; n < L.length; n++) { const t = L[n], u = t[0] - x, v = t[2] - z, d = u * u + v * v; if (d < b) { b = d; y = t[1]; } }
    return { d: Math.sqrt(b), y };
  }
}

export function densify(p, step) {
  const o = [p[0]]; for (let i = 1; i < p.length; i++) { const a = p[i - 1], b = p[i], d = Math.hypot(b[0] - a[0], b[2] - a[2]), n = Math.max(1, Math.round(d / step)); if (d < 0.05) continue; for (let k = 1; k <= n; k++) { const t = k / n; o.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]); } }
  return o;
}

/** Heights of buildings on a 2 m raster round one chunk: used for how much sky a spot sees and for shop fronts. */
export class Blocks {
  constructor(x0, z0, size, pad, buildings) {
    this.r = 2; this.top = -1e3; this.last = new Float64Array(4).fill(NaN); this.x0 = x0 - pad; this.z0 = z0 - pad; this.n = Math.ceil((size + pad * 2) / this.r); this.h = new Float32Array(this.n * this.n).fill(-1e3);
    for (const b of buildings) this.fill(b.poly, b.base + b.h);
  }
  fill(poly, top) {
    if (top > this.top) this.top = Math.fround(top);
    const { r, n, h } = this; let a = 1e9, b = -1e9; for (const p of poly) { a = Math.min(a, p[1]); b = Math.max(b, p[1]); }
    for (let j = Math.max(0, Math.floor((a - this.z0) / r)); j <= Math.min(n - 1, Math.floor((b - this.z0) / r)); j++) {
      const z = this.z0 + (j + 0.5) * r, xs = [];
      for (let i = 0; i < poly.length; i++) { const p = poly[i], q = poly[(i + 1) % poly.length]; if ((p[1] > z) !== (q[1] > z)) xs.push(p[0] + (z - p[1]) / (q[1] - p[1]) * (q[0] - p[0])); }
      xs.sort((u, v) => u - v);
      for (let k = 0; k + 1 < xs.length; k += 2) for (let i = Math.max(0, Math.ceil((xs[k] - this.x0) / r - 0.5)); i <= Math.min(n - 1, Math.floor((xs[k + 1] - this.x0) / r - 0.5)); i++) if (h[j * n + i] < top) h[j * n + i] = top;
    }
  }
  at(x, z) { const i = Math.floor((x - this.x0) / this.r), j = Math.floor((z - this.z0) / this.r); return i < 0 || j < 0 || i >= this.n || j >= this.n ? -1e3 : this.h[j * this.n + i]; }
  /** share of the sky seen from here, 0..1 */
  sky(x, y, z) {
    if (!(this.top > y)) return 1; const { h: H, n, r, x0, z0, last } = this; if (last[0] === x && last[1] === y && last[2] === z) return last[3]; let v = 0; // the land asks twice for each point
    for (let a = 0, k = 0; a < 10; a++) {
      let t = 0; for (let d = 0; d < 7; d++, k++) {
        const i = Math.floor((x + AX[k] - x0) / r), j = Math.floor((z + AZ[k] - z0) / r); if (i < 0 || j < 0 || i >= n || j >= n) continue;
        const h = H[j * n + i]; if (h > y) { const q = (h - y) / STEPS[d]; if (q > t) t = q; }
      }
      v += 1 / (1 + t * t);
    }
    last[0] = x; last[1] = y; last[2] = z; return last[3] = v / 10;
  }
  /** free width from a point outwards, up to max */
  room(x, z, nx, nz, max) { for (let d = 0.5; d < max; d += 1) if (this.at(x + nx * d, z + nz * d) > -900) return Math.max(0, d - 0.6); return max; }
}
const STEPS = [2.5, 5, 8, 12, 18, 27, 40], COS = [], SIN = []; for (let a = 0; a < 10; a++) { COS.push(Math.cos(a * Math.PI / 5 + 0.2)); SIN.push(Math.sin(a * Math.PI / 5 + 0.2)); }
const AX = new Float64Array(70), AZ = new Float64Array(70); for (let k = 0; k < 70; k++) { AX[k] = COS[k / 7 | 0] * STEPS[k % 7]; AZ[k] = SIN[k / 7 | 0] * STEPS[k % 7]; }
