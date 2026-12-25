// Everything the ground needs to know about a place: which road surface is here, how high the land
// lies, what stands around it. Pure numbers, runs in the worker.
import { covered } from '../../landmarks/underpass/shell.js';
const clamp = (x, a, b) => (x < a ? a : x > b ? b : x);
export const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const CELL = 24;
const key = (i, j) => i * 100003 + j;

/** questions that are asked for every point of the ground: one function each, so that the city can keep the answers (city/roads.js) */
const WAY = r => !!r.way;
export const RIDDEN = r => r.route || r.cls === 'uturn', BESIDE = r => !r.route;
export class Net {
  constructor(route, terrain, metro) {
    this.footings=(metro.zones??[]).filter(z=>['stairs','pier'].includes(z.kind)).map(({poly})=>{
      const X=poly.map(p=>p[0]),Z=poly.map(p=>p[1]);
      return [Math.min(...X),Math.max(...X),Math.min(...Z),Math.max(...Z)];
    });
    this.terrain = terrain; this.grid = new Map(); this.main = new Map(); /* the two ridable carriageways alone, in the same cells */ this.ids = new Set(); this.metro = [];
    this.lines = [route.north, route.south]; this.ribs = [];
    route.north.tag = 'north'; route.south.tag = 'south';
    const carriageway = (P, more) => {
      const pts = []; for (let s = 0; s <= P.length; s += 2) { const p = P.at(s); pts.push([p.x, p.y, p.z]); }
      return this.add({ P, w: P.w[0], hwAt: s => P.at(s).w / 2, pts, step: 2, ...more });
    };
    this.route = this.lines.map((P, i) => carriageway(P, { id: P.tag, route: i + 1, cls: 'route' }));
    // second ways, beside or below the main road (route.js). They count as ride roads for everybody who keeps clear of the traffic
    this.ways = (route.ways ?? []).map((w, i) => carriageway(w.path, { id: w.id, route: 3 + i, cls: 'way', way: w, main: this.route[w.side] }));
    for (const l of route.links ?? []) this.add({ id: l.id, route: 0, w: l.w, pts: densify(l.pts, 2), cls: 'service', lanes: 2, oneway: false, kind: 'road' });
    this.replaced = new Set((route.ways ?? []).flatMap(w => w.replaces ?? []));
    route.uturns.forEach((u, i) => this.add({ id: 'uturn' + i, route: 0, w: 8.4, pts: u.raw.map(p => [p[0], p[1], p[2]]), cls: 'uturn' }));
    this.mgrid = new Map();
    for (let i = 0; i < metro.track.length; i++) { const t = metro.track[i], k = key(Math.floor(t[0] / CELL), Math.floor(t[2] / CELL)); (this.mgrid.get(k) ?? this.mgrid.set(k, []).get(k)).push(t); }
  }
  add(r) {
    r.hw = r.w / 2; const p = r.pts; r.s = [0]; for (let i = 1; i < p.length; i++) r.s.push(r.s[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][2] - p[i - 1][2]));
    this.ribs.push(r); const R = r.hw + 26;
    for (let i = 0; i < p.length - 1; i++) {
      const a = p[i], b = p[i + 1], seg = { r, i, hw: r.hwAt ? Math.max(r.hwAt(r.s[i]), r.hwAt(r.s[i + 1])) : r.hw, ax: a[0], ay: a[1], az: a[2], bx: b[0] - a[0], by: b[1] - a[1], bz: b[2] - a[2] }; seg.l2 = seg.bx * seg.bx + seg.bz * seg.bz || 1e-9;
      const x0 = Math.floor((Math.min(a[0], b[0]) - R) / CELL), x1 = Math.floor((Math.max(a[0], b[0]) + R) / CELL), z0 = Math.floor((Math.min(a[2], b[2]) - R) / CELL), z1 = Math.floor((Math.max(a[2], b[2]) + R) / CELL);
      for (let x = x0; x <= x1; x++) for (let z = z0; z <= z1; z++) { const k = key(x, z); (this.grid.get(k) ?? this.grid.set(k, []).get(k)).push(seg); if (r.route) (this.main.get(k) ?? this.main.set(k, []).get(k)).push(seg); }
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
      const samples=densify(o.pts,2);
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
      this.add({ id: o.id, route: 0, w: width, pts, cls: o.class, lanes: o.lanes || 1, oneway: o.oneway, kind: o.kind, chunk: id, name: o.name });
    }
  }
  /** nearest road (by distance to its centre line, less its half width) that passes the test */
  near(x, z, test) { return this.best(this.grid.get(key(Math.floor(x / CELL), Math.floor(z / CELL))), x, z, test); }
  /** the same for the ridable carriageways only: most questions are about them, and in a town the other list is ten times longer */
  nearMain(x, z, test) { return this.best(this.main.get(key(Math.floor(x / CELL), Math.floor(z / CELL))), x, z, test); }
  best(L, x, z, test) {
    if (!L) return null; let g = null, d = 0, t = 0, bd = 1e9;
    for (let i = 0; i < L.length; i++) {
      const q = L[i]; if (test && !test(q.r)) continue;
      const u = clamp(((x - q.ax) * q.bx + (z - q.az) * q.bz) / q.l2, 0, 1), dx = x - q.ax - q.bx * u, dz = z - q.az - q.bz * u, l = Math.sqrt(dx * dx + dz * dz), e = l - q.hw;
      if (e < bd) { bd = e; g = q; d = l; t = u; }
    }
    return g && { r: g.r, d, e: bd, hw: g.hw, y: g.ay + g.by * t, x: g.ax + g.bx * t, z: g.az + g.bz * t, i: g.i, t, side: (x - g.ax) * -g.bz + (z - g.az) * g.bx };
  }
  /** how far outside the ridable carriageways (below 0: on one). at.y is its height there. No new object: for checks of every triangle */
  outside(x, z, at) {
    const L = this.main.get(key(Math.floor(x / CELL), Math.floor(z / CELL))); let bd = 1e9; if (!L) return bd;
    for (let i = 0; i < L.length; i++) {
      const q = L[i], u = clamp(((x - q.ax) * q.bx + (z - q.az) * q.bz) / q.l2, 0, 1), dx = x - q.ax - q.bx * u, dz = z - q.az - q.bz * u, e = Math.sqrt(dx * dx + dz * dz) - q.hw;
      if (e < bd) { bd = e; at.y = q.ay + q.by * u; }
    }
    return bd;
  }
  /** is this point on another road surface at about height y? */
  onOther(x, z, y, self, margin = 0, tol = 1.3, skip = null) {
    const L = this.grid.get(key(Math.floor(x / CELL), Math.floor(z / CELL))); if (!L) return false;
    for (const g of L) {
      if (g.r === self || skip !== null && g.r.cls === skip || g.r.cls === 'route' && self?.cls === 'route') continue;
      const u = ((x - g.ax) * g.bx + (z - g.az) * g.bz) / g.l2, m = 1.2 / Math.sqrt(g.l2), end = (g.i === 0 && u < 0) || (g.i === g.r.pts.length - 2 && u > 1);
      if (end && (u < -m || u > 1 + m)) continue;
      const t = clamp(u, 0, 1), dx = x - g.ax - g.bx * u, dz = z - g.az - g.bz * u;
      const d = end ? Math.hypot(dx, dz) : Math.hypot(x - g.ax - g.bx * t, z - g.az - g.bz * t);
      if (d < g.hw + margin && Math.abs(g.ay + g.by * t - y) < tol) return true;
    }
    return false;
  }
  /** the land without cuts: terrain, drawn up or down to meet the ridable road where that lies on the ground */
  land(x, z) {
    const T = this.terrain.height(x, z), q = this.nearMain(x, z); if (!q) return T;
    const e = q.y - this.terrain.height(q.x, q.z), g = 1 - smooth(0.5, 1.3, Math.abs(e)); if (g <= 0) return T;
    return T + (q.y + 0.10 - T) * g * (1 - smooth(6, 24, q.e));
  }
  /** the ground mesh: as land(), but tucked under road and pavement and cut away in an underpass */
  floor(x, z) {
    let y = this.land(x, z); const q = this.near(x, z, RIDDEN);
    if (q) {
      const e = q.y - this.terrain.height(q.x, q.z);
      if (e < -0.7) { if (q.e < 0.9) y = Math.min(y, q.y - 0.5); } // build.js leaves these cells open
      else if (e < 1.4) { if (q.e < 3.4) y = Math.min(y, q.y - 0.20 + 0.18 * smooth(2.2, 3.4, q.e)); }
    }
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
    return y;
  }
  /** is this point over an underpass cut? */
  cut(x, z) { const q = this.nearMain(x, z); return !!q && q.e < 0.35 && q.y - this.terrain.height(q.x, q.z) < -0.7; }
  /** stretches where the streets above close the underpass: [from, to] in metres along one carriageway */
  covers(P) {
    if (P.covers) return P.covers; const o = []; let a = null, last = null, rib = this.route.find(r => r.id === P.tag);
    for (let s = 0; s <= P.length; s += 2) { const p = P.at(s), T = this.terrain.height(p.x, p.z); if (p.y - T > -5.8) { if (a != null) { o.push([a - 1.5, last + 1.5]); a = null; } continue; } let hit = false; for (const l of [-p.w / 2, 0, p.w / 2]) if (this.onOther(p.x + p.rx * l, p.z + p.rz * l, T, rib, 0, 1.6)) hit = true; if (hit) { if (a != null && s - last > 34) { o.push([a - 1.5, last + 1.5]); a = null; } a ??= s; last = s; } }
    if (a != null) o.push([a - 1.5, last + 1.5]);
    const box = covered(P); return (P.covers = box ? o.map(c => (c[0] < box[1] && c[1] > box[0] ? box : c)) : o); // Committee Chowk: the whole concrete box, not only the two lanes on it
  }
  metroNear(x, z) {
    let b = 1e9, y = 0; const i = Math.floor(x / CELL), j = Math.floor(z / CELL);
    for (let a = i - 1; a <= i + 1; a++) for (let c = j - 1; c <= j + 1; c++) for (const t of this.mgrid.get(key(a, c)) ?? []) { const d = Math.hypot(t[0] - x, t[2] - z); if (d < b) { b = d; y = t[1]; } }
    return { d: b, y };
  }
}

export function densify(p, step) {
  const o = [p[0]]; for (let i = 1; i < p.length; i++) { const a = p[i - 1], b = p[i], d = Math.hypot(b[0] - a[0], b[2] - a[2]), n = Math.max(1, Math.round(d / step)); if (d < 0.05) continue; for (let k = 1; k <= n; k++) { const t = k / n; o.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]); } }
  return o;
}

/** Heights of buildings on a 2 m raster round one chunk: used for how much sky a spot sees and for shop fronts. */
export class Blocks {
  constructor(x0, z0, size, pad, buildings) {
    this.r = 2; this.x0 = x0 - pad; this.z0 = z0 - pad; this.n = Math.ceil((size + pad * 2) / this.r); this.h = new Float32Array(this.n * this.n).fill(-1e3);
    for (const b of buildings) this.fill(b.poly, b.base + b.h);
  }
  fill(poly, top) {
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
    let v = 0; for (let a = 0; a < 10; a++) { const c = COS[a], s = SIN[a]; let t = 0; for (const d of STEPS) { const h = (this.at(x + c * d, z + s * d) - y) / d; if (h > t) t = h; } v += 1 / (1 + t * t); }
    return v / 10;
  }
  /** free width from a point outwards, up to max */
  room(x, z, nx, nz, max) { for (let d = 0.5; d < max; d += 1) if (this.at(x + nx * d, z + nz * d) > -900) return Math.max(0, d - 0.6); return max; }
}
const STEPS = [2.5, 5, 8, 12, 18, 27, 40], COS = [], SIN = []; for (let a = 0; a < 10; a++) { COS.push(Math.cos(a * Math.PI / 5 + 0.2)); SIN.push(Math.sin(a * Math.PI / 5 + 0.2)); }
