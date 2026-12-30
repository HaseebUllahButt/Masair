// The town streets as numbers: which streets there are, where each one runs, how high the ground is on them. The page, the
// workers and the tests all use this file. Data: public/map/town (docs/TOWN.md).
//
// A street here is one mapped way with all its pieces between two crossings, as one Path like the main road has
// (core/route.js): place s, side lat, heading, width, height. It exists as soon as all its cells are loaded, so the numbers never
// depend on the order in which cells come in.
import { level, narrow } from './isb-ramps.js';
import { marketWay, flatEdge, pairedEdge } from './market.js';
import { Path } from '../core/route.js';
export const CELL = 200, CM = .01;
// names as people say them, and Urdu where the map has none
const NAMES = { 'Road 6': ['Sixth Road', 'سکستھ روڈ'], 'Road 5': ['Fifth Road', 'ففتھ روڈ'], 'Road 4B': ['Fourth B Road', 'فورتھ بی روڈ'], 'Saidpur Road': [, 'سید پور روڈ'], 'Asghar Mall Road': [, 'اصغر مال روڈ'], 'Kartarpura Road': [, 'کرتارپورہ روڈ'], 'Iqbal Road': [, 'اقبال روڈ'], 'Kohati Bazaar': [, 'کوہاٹی بازار'], 'Jamia Masjid Road': [, 'جامع مسجد روڈ'], 'Imam Barra Road': [, 'امام باڑہ روڈ'], 'Sarafa Bazar': [, 'صرافہ بازار'], 'New Sarafa Bazar': [, 'نیا صرافہ بازار'], 'Purana Qilla Road': [, 'پرانا قلعہ روڈ'], 'Landa Bazaar': [, 'لنڈا بازار'], 'Urdu Bazar': [, 'اردو بازار'], 'Fowara Chowk': [, 'فوارہ چوک'] };
/** round islands in the middle of a crossing: place, radius, and how far the asphalt goes round it. Traffic keeps left round them */
const ISLANDS = [[-275.2, -2392.78, 2.6, 7.4]]; // Banni Chowk
const LANES = new Set(['living_street', 'service', 'residential', 'pedestrian', 'footway']);
export const tightLane = (S, w) => LANES.has(S.cls) || S.cls === 'tertiary' && w < 3.6;
const BOX = 16, REACH = 30, RUN = 16; // metres: squares of the search, how far a street counts for the ground, pieces in one search block
const outlines = L => { const A = L.box = new Float64Array(L.length * 4); L.forEach((b, i) => A.set([b.x0, b.x1, b.z0, b.z1], i * 4)); return A; };
const clamp = (x, a, b) => (x < a ? a : x > b ? b : x), smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const key = (i, j) => (i + 4096) * 8192 + j + 4096;
export const cellOf = (x, z) => `${Math.floor(x / CELL)}_${Math.floor(z / CELL)}`;

// The last way before each steep join. Signed IDs distinguish deck extensions.
const gradeEnds = new Set([
  1527616485,159358043,6356260,19887284,1116368170,159360530, // 7th Avenue
  9894449, // Zero Point
  477974097,13787347,804323418,-804323422,697522946, // Jinnah Avenue
]);

// Smoothing each path separately shortens both ends. Continue the
// grade through the last few metres to the common map height, even
// where the nearest point on the shortened line is its endpoint.
function approachHeight(q,x,z) {
  const {S,s}=q, P=S.path;
  const start=S.gradeStart && s<6;
  if (!start && !(S.gradeEnd && P.length-s<6)) return q.y;
  const node=start ? S.a : S.b;
  const dx=x-node.x, dz=z-node.z, d2=dx*dx+dz*dz;
  if (d2>=36) return q.y;
  const i=start ? 6 : P.length-6;
  const u=P.x[i]-node.x, v=P.z[i]-node.z;
  if (u*u+v*v<1) return q.y;
  const y=node.y+(P.y[i]-node.y)*(dx*u+dz*v)/(u*u+v*v);
  return y+(q.y-y)*smooth(2,6,Math.sqrt(d2));
}

export class Town {
  /** index: public/map/town/index.json. route: core/route.js. load(name) gives one cell */
  constructor(index, route, load) {
    this.index = index; this.route = route; this.names = new Set(); this.cells = new Map(); this.waits = new Map(); this.grid = new Map(); this.version = 0;
    this.nodes = []; this.edges = []; this.islands = []; this.joins = []; this.streets = []; this.of = new Map(); this.by = []; // by: edge -> its street
    this.packs = []; this.first = {}; // first: the number of the first edge of a pack
    this.found = this.fx = this.fz = this.fv = this.mo = undefined; // filled at the first question (near). A field that comes later throws away the fast code of the traffic
    this.add(index, '', load);
  }
  /** one more map in the same network (Islamabad: 'isb', src/town/packs.js). Its nodes, edges and streets go to the end of the lists, so no number that is
   *  there changes; inside its cells the numbers stay as in the file: streetOf(). Its cells are called 'isb:3_-12' here */
  add(index, pack, load, shut) {
    if (this.packs.some(p => p.name === pack)) return; const mark = pack && pack + ':', n0 = this.nodes.length, e0 = this.edges.length; this.packs.push({ name: pack, mark, load }); if (pack) this.first[pack] = e0; for (const c of index.cells) this.names.add(mark + c);
    const nodes = index.nodes.map(([id, x, z, y, kind, join]) => ({ id: n0 + id, x: x * CM, z: z * CM, y: y * CM, kind, join: join && { road: join[0], s: join[1], old: join[2], w: join[3] }, ends: [] })); for (const n of nodes) this.nodes.push(n);
    this.islands.push(...ISLANDS.flatMap(([x, z, r, rim]) => { const N = nodes.find(n => Math.hypot(n.x - x, n.z - z) < 2); return N ? [N.island = { N, x: N.x, z: N.z, r, rim }] : []; }));
    this.joins.push(...nodes.filter(n => n.join && this.route[n.join.road]));
    const E = pack ? index.edges.map(e => { e = e.slice(); e[0] += e0; e[1] += n0; e[2] += n0; e[13] = e[13].map(c => mark + c); return e; }) : index.edges, high = new Map((index.structures ?? []).map(([i, l]) => [e0 + i, l])), ways = new Map(E.map(e => [e, e[15] + ' ' + (high.get(e[0]) ?? 0) + ' '])), way = e => ways.get(e) /* a street has one level: where a way climbs onto a bridge, the bridge is a street of its own */, first = new Map(); for (const e of E) { const k = way(e) + e[1]; this.edges.push(e); first.set(k, [...(first.get(k) ?? []), e]); }
    const used = new Set(), into = new Map(); for (const e of E) { const k = way(e) + e[2]; into.set(k, (into.get(k) ?? 0) + 1); } const start = e => (into.get(way(e) + e[1]) ?? 0) === (e[1] === e[2] ? 1 : 0); // no other piece of the way ends where this one begins
    const run = e => {
      const list = [e]; used.add(e[0]); let n; while ((n = (first.get(way(e) + e[2]) ?? []).find(o => !used.has(o[0]) && !index.cuts?.includes(o[0] - e0 /* here a new street begins */)))) { used.add(n[0]); list.push(n); e = n; }
      const S = { id: this.streets.length, edges: list, flatApron: flatEdge(list[0][15]), marketMedian: marketWay(list[0][15]), flatPair: pairedEdge(list[0][15]), name: NAMES[list[0][3]]?.[0] ?? list[0][3], urdu: NAMES[list[0][3]]?.[1] ?? list[0][4], cls: list[0][5], lanes: list[0][7], oneway: !!list[0][8], a: this.nodes[list[0][1]], b: this.nodes[list.at(-1)[2]], cells: [...new Set(list.flatMap(o => o[13]))], path: null, walk: list.some(o => o[11] > 0 || o[12] > 0) }; if (pack) S.pack = pack; if (shut?.(S, list[0][0] - e0)) S.shut = this.part = true; /* drawn, but closed (isb-part.js): it is at no crossing, so nobody finds the way into it */
      this.streets.push(S); for (const o of list) this.by[o[0]] = S; for (const c of S.cells) this.of.set(c, [...(this.of.get(c) ?? []), S]);
    };
    // Number existing streets and their rings first. A ring has no start.
    // Opening a cut also creates a new street, even on an old way.
    // All that follows the cut on its way belongs to that new street.
    const rest = new Set(); for (const c of index.cuts ?? []) for (let e = E.find(o => o[0] === c + e0); e && !rest.has(e[0]); e = first.get(way(e) + e[2])?.[0]) rest.add(e[0]);
    const extra = e => index.loopWays?.includes(e[15]) || rest.has(e[0]);
    for (const e of E) if (!used.has(e[0]) && !extra(e) && start(e)) run(e);
    for (const e of E) if (!used.has(e[0]) && !extra(e)) run(e);
    for (const e of E) if (!used.has(e[0])) run(e);
    if (index.structures) this.levels(index.structures, e0); this.version++;
  }
  /** the street of an edge number as a cell has it */
  streetOf(cell, e) { return this.by[(this.first[cell.pack] ?? 0) + e]; }
  /** the cells that touch a box */
  within(x0, z0, x1, z1) { if (x1 - x0 > 5000) return [...this.names]; const o = []; for (const { mark } of this.packs) for (let i = Math.floor(x0 / CELL); i <= Math.floor(x1 / CELL); i++) for (let j = Math.floor(z0 / CELL); j <= Math.floor(z1 / CELL); j++) { const n = `${mark}${i}_${j}`; if (this.names.has(n)) o.push(n); } return o; }
  /** loads cells with every street that touches them */
  async need(names) {
    const all = new Set(); for (const n of names) if (this.names.has(n)) { all.add(n); for (const S of this.of.get(n) ?? []) if (!S.path) for (const c of S.cells) all.add(c); }
    await Promise.all([...all].map(n => this.cell(n))); const more = new Set(); // some plots belong to a street that runs in the next cell only
    for (const n of names) for (const p of this.cells.get(n)?.plots ?? []) { const S = this.streetOf(this.cells.get(n), p[1]); if (S && !S.path) for (const c of S.cells) if (!this.cells.has(c)) more.add(c); }
    if (more.size) await Promise.all([...more].map(n => this.cell(n))); this.build(); return this;
  }
  cell(n) {
    if (this.cells.has(n)) return this.cells.get(n); let w = this.waits.get(n);
    const { name, mark, load } = this.packs.findLast(p => n.startsWith(p.mark)); if (!w) this.waits.set(n, w = load(n.slice(mark.length)).then(c => { if (name) c.pack = name; this.cells.set(n, c); this.waits.delete(n); return c; }, e => { this.waits.delete(n); throw e; })); return w;
  }
  /** makes the paths of all streets whose cells are there */
  build() { for (const S of this.streets) if (!S.path && S.cells.every(c => this.cells.has(c))) this.make(S); }
  make(S) {
    const pts = [], own = this.first[S.pack] ?? 0; S.at = []; // at: metres along the street where each edge starts
    const widths = !S.pack && this.index.rightWidths;
    for (const e of S.edges) {
      const row = []; for (const c of e[13]) for (const [id, from, list] of this.cells.get(c).edges) if (own + id === e[0]) list.forEach((p, i) => { row[from + i] = p; });
      const profile = widths && widths[e[0]];
      row.forEach((p, i) => {
        const w = profile ? profile[i] * CM : e[6];
        if (pts.length && !i) { pts.at(-1)[3] = Math.min(pts.at(-1)[3], w); return; }
        pts.push([p[0] * CM, p[2] * CM, p[1] * CM, w, e[7], 'road']);
      });
    }
    if (S.pack === 'isb' && (S.a.join || S.b.join)) level(this, S, pts); else if (S.pack === 'isb') narrow(S, pts);
    const P = S.path = new Path(pts); P.flat = true; P.tag = 'town ' + S.id;
    // Haider Road. Keep each original cross section and its left edge.
    // Move the centre by half the increase towards the planted strip.
    if (widths && widths[S.edges[0][0]]) {
      const base = S.edges[0][6];
      for (let i = 0; i < P.n; i++) {
        const w = P.w[i] = Math.round(P.w[i] * 1000) / 1000;
        const d = (w - base) / 2;
        P.x[i] -= Math.sin(P.a[i]) * d;
        P.z[i] += Math.cos(P.a[i]) * d;
        P.lanes[i] = w >= 5.4 ? 2 : 1;
      }
    }
    S.box = [Math.min(...P.x), Math.max(...P.x), Math.min(...P.z), Math.max(...P.z)];
    for (const e of S.edges) { const n = this.nodes[e[1]], q = P.nearest(n.x, n.z); S.at.push(q.s); if (!S.shut) n.ends.push({ S, s: q.s }); } S.at.push(P.length); if (!S.shut) S.b.ends.push({ S, s: P.length });
    for (let i = 0; i < P.n - 1; i += RUN) this.file(S, P, i);
    this.version++;
  }
  /** the search: each square knows the pieces that can matter there. Kept small and apart from make(): the browser prepares a busy loop together with all that is around it */
  file(S, P, i) {
    let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; const to = Math.min(P.n - 1, i + RUN); for (let k = i; k <= to; k++) { x0 = Math.min(x0, P.x[k]); x1 = Math.max(x1, P.x[k]); z0 = Math.min(z0, P.z[k]); z1 = Math.max(z1, P.z[k]); }
    const b = { S, P, i, to, x0, x1, z0, z1 }; for (let u = Math.floor((x0 - REACH) / BOX); u <= Math.floor((x1 + REACH) / BOX); u++) for (let v = Math.floor((z0 - REACH) / BOX); v <= Math.floor((z1 + REACH) / BOX); v++) { const k = key(u, v); let L = this.grid.get(k); if (!L) this.grid.set(k, L = []); L.push(b); }
  }
  // The map assigns one level to each way. A cap across two levels
  // belongs to both only at a node where their edges actually meet.
  levels(structures, firstEdge = 0) {
    this.layered = true;
    const levelOf = new Map(structures.map(([i,l]) => [firstEdge+i,l]));
    const links = new Map();
    for (let i = firstEdge; i < this.by.length; i++) {
      const S = this.by[i], level = levelOf.get(i) ?? 0;
      if (S.edges.some(e => (levelOf.get(e[0]) ?? 0) !== level)) throw Error('two levels on way ' + S.edges[0][15]);
      S.level = level;
      if (S.edges[0][0] !== i) continue;
      for (const e of S.edges) for (const id of [e[1],e[2]]) {
        let cap = links.get(id);
        if (!cap) links.set(id,cap = { node: this.nodes[id], radius: 0, reach: 0, streets: new Set() });
        cap.streets.add(S);
        const lip = Math.max(e[11],e[12]) + .35;
        cap.radius = Math.max(cap.radius,e[6]*.5 + lip);
        cap.reach = Math.max(cap.reach,e[6]*.8 + lip);
      }
    }
    for (const cap of links.values()) {
      const levels = new Set([...cap.streets].map(s => s.level));
      if ([...cap.streets].some(S=>S.b===cap.node && gradeEnds.has(S.edges[0][15]))) {
        cap.sloped=true;
        for (const S of cap.streets) {
          if (S.a===cap.node) S.gradeStart=true;
          if (S.b===cap.node) S.gradeEnd=true;
        }
      }
      if (levels.size < 2) continue;
      for (const S of cap.streets) {
        (S.caps ??= []).push(cap);
        if (S.level === 0 && levels.has(-1)) S.toTunnel = true;
        if (S.level === 0 && levels.has(1)) S.toBridge = true;
      }
    }
    this.version++;
  }
  // Filter the reused list only for a level query. On a shared end the
  // same street samples in the same order give both sheets the same slope.
  // Outside its full width, fade to the requested level over four metres.
  onLevel(out, x, z, level) {
    // An approach and the road below its far end can both carry level
    // zero. Choose the actual paved strip before blending its neighbours.
    let nearest;
    for (const q of out) if ((q.S.level ?? 0) === level && (!nearest || q.e < nearest.e)) nearest = q;
    if (!nearest) { out.length = 0; return; }
    let cap, gap = 4;
    for (const q of out) if (q.S.level === level && q.S.caps) for (const c of q.S.caps) {
      const distance = Math.hypot(x-c.node.x,z-c.node.z);
      // A slip alongside a bridge can already have dropped several
      // metres inside the radius of the bridge end.
      if (!c.streets.has(nearest.S) && Math.abs(nearest.y-c.node.y) > 1.2) continue;
      const d = distance-c.reach;
      if (d < gap) { cap = c; gap = d; }
    }
    // At the inside of this hairpin both arms can be equally near.
    // Use their common grade across the bend. The nearest point alone
    // jumps several metres along the descending ramp at the bisector.
    if (!level && x>610 && x<626 && z<-12928 && z>-12944) {
      const blend = 1-smooth(4,8,Math.hypot(x-618,z+12936));
      for (const q of out) if (blend && q.S.edges[0][15]===697522945 && q.d>1) {
        const P=q.S.path;
        let sum=0, total=0;
        for (let i=0; i<P.n; i++) {
          const f=1-((P.x[i]-x)**2+(P.z[i]-z)**2)/100;
          if (f>0) { sum+=P.y[i]*f**3; total+=f**3; }
        }
        if (total) q.y+=(sum/total-q.y)*smooth(1,3.5,q.d)*blend;
      }
    }
    this.cap = cap;
    const fade = smooth(0,4,gap);
    let n = 0;
    for (const q of out) {
      const own = (q.S.level ?? 0) === level;
      // A parallel slip can already be climbing or falling. Fade its
      // influence outside its kerb even when it shares this level.
      // Do not extend the blend into a wide lane when a narrow slip
      // runs close beside it. Its centre may be closer than our own.
      const span = 2.5 - clamp((nearest.w-2*q.w)*.16,0,1.3)*smooth(.5,1.2,q.e);
      const mix = 1-smooth(.05,span,q.e-nearest.e);
      const grade = 1-smooth(1.2,3.5,Math.abs(q.y-nearest.y));
      q.weight = cap?.streets.has(q.S) ? (own ? 1 : 1-fade) : own ? fade*mix*grade : 0;
      // At the nose of a narrow slip the middle of the wider road can be
      // four times farther away. Let its edge set the grade on that side.
      if (!cap && own && q.w*2 < nearest.w && q.e > 0)
        q.weight *= 1 - .92*smooth(0,1.15,q.e);
      if (q.weight > 0) {
        if ((q.S.gradeStart || q.S.gradeEnd) && q.S.path.length>=12) q.y=approachHeight(q,x,z);
        out[n++] = q;
      }
    }
    out.length = n;
  }
  /** the streets within 30 m of a place: [{ S, s, d, e, lat, y, w }], e = metres outside the asphalt. The list is used again by the next question */
  near(x, z, level) {
    const out = (this.found ??= []); if (this.fx === x && this.fz === z && this.fv === this.version && this.fl === level) return out; this.fl = level; this.cap = null; this.fx = x; this.fz = z; this.fv = this.version; out.length = 0;
    const L = this.grid.get(key(Math.floor(x / BOX), Math.floor(z / BOX))); if (!L) return out;
    // make() files every block of a street together. Only the last hit can share this street.
    // The outlines stand side by side in one row of numbers: most blocks of a square are too far away, and that is all one has to read of them.
    const A = L.box?.length === L.length * 4 ? L.box : outlines(L); let last = null;
    for (let j = 0, m = 0; m < L.length; m++, j += 4) {
      const dx = Math.max(A[j] - x, 0, x - A[j + 1]), dz = Math.max(A[j + 2] - z, 0, z - A[j + 3]), far = dx * dx + dz * dz; if (far >= REACH * REACH) continue;
      const b = L[m]; let o = last !== null && last.S === b.S ? last : null; const cap = o ? o.d2 : REACH * REACH; if (far >= cap) continue;
      const { P } = b; let d2 = cap, i = -1, t = 0; for (let k = b.i; k < b.to; k++) { const ax = P.x[k], az = P.z[k], bx = P.x[k + 1] - ax, bz = P.z[k + 1] - az; let u = ((x - ax) * bx + (z - az) * bz) / (bx * bx + bz * bz || 1e-9); u = u < 0 ? 0 : u > 1 ? 1 : u; const p = x - ax - bx * u, q = z - az - bz * u, d = p * p + q * q; if (d < d2) { d2 = d; i = k; t = u; } }
      if (i < 0) continue; if (!o) out.push(last = o = { S: b.S, d2: 0, d: 0, s: 0, y: 0, w: 0, e: 0, lat: 0, weight: 1 }); const ax = P.x[i], az = P.z[i], bx = P.x[i + 1] - ax, bz = P.z[i + 1] - az;
      o.d2 = d2; o.d = Math.sqrt(d2); o.s = i + t; o.y = P.y[i] + (P.y[i + 1] - P.y[i]) * t; o.w = P.w[i] + (P.w[i + 1] - P.w[i]) * t; o.e = o.d - o.w / 2; o.lat = (bx * (z - az) - bz * (x - ax) >= 0 ? 1 : -1) * o.d;
    }
    if (level !== undefined) this.onLevel(out,x,z,level);
    return out;
  }
  /** height of the street surface at a place, or null more than 30 m from every street. One smooth sheet: on the middle of a street
   *  its own height, between streets a mix, and at Murree Road the height of its edge */
  height(x, z, level) {
    let W = 0, Y = 0; for (const q of this.near(x, z, level)) { const f = 1 - q.d / REACH, w = f * f / (q.d2 * q.d2 + .3) * (level === undefined ? 1 : q.weight); W += w; Y += w * q.y; } if (!W) return null; let y = Y / W;
    // The centre lines stop at the join. Their last few metres are
    // smoothed separately. Anchor both to the mapped node so triangles
    // across the join do not connect those two slightly different grades.
    // A shared slope already passes through the node. A flat centre
    // would move the step to the rim of a narrow bridge end.
    if (this.cap && !this.cap.sloped) {
      const {node,radius,reach} = this.cap;
      const d = Math.hypot(x-node.x,z-node.z);
      y = node.y + (y-node.y)*smooth(Math.min(3,.7*radius),reach,d);
    }
    for (const n of this.joins) { const dx = x - n.x, dz = z - n.z; if (dx * dx + dz * dz > 900) continue;
      if (level !== undefined && !n.ends.some(o => (o.S.level ?? 0) === level)) continue;
      const m = this.main(n, x, z); y = m.y + (y - m.y) * smooth(0, 6, m.e) * 1; } return y;
  }
  /** the ride road at a join: { y, e } = height of its edge, metres outside of it */
  main(n, x, z) {
    const P = this.route[n.join.road], o = (this.mo ??= {}); let s = n.join.s; for (let i = 0; i < 3; i++) { P.at(s, o); s = clamp(s + (x - o.x) * o.dx + (z - o.z) * o.dz, 0, P.length - 1); } P.at(s, o); const lat = (x - o.x) * o.rx + (z - o.z) * o.rz, t = clamp(Math.abs(lat) / (o.w / 2), 0, 1);
    return { y: o.y + .05 * (1 - t * t), e: Math.max(0, Math.abs(lat) - o.w / 2) };
  }
  /** the angle of a street at an answer of near() */
  dir(q) { const { a } = q.S.path, i = q.s | 0; return a[Math.min(a.length - 1, i)]; }
  // Ground follows the lower carriageway, never the top of a flyover.
  // Give a cut one extra grid interval on each side so a terrain triangle
  // cannot rise through the asphalt. Outside the cut keep the old grade.
  lower(x,z,y,floor,upper=false) {
    const ground = this.streetBed(x,z,y,floor,upper);
    return this.red ? this.red.bed(x,z,ground) : ground;
  }
  streetBed(x,z,y,floor,upper=false) {
    let join = false, apron = 0, approach = false, edge = Infinity, bore = Infinity, decks, low = Infinity;
    // The carriageways and slips at the Faisal Avenue crossing are
    // nearly flat. The same clearance as at a ramp keeps the narrow
    // islands against the kerbs even on the diagonal of a 4 m cell.
    const iqbal = x > -2025 && x < -1880 && z > -13555 && z < -13450;
    for (const q of this.near(x,z)) {
      if (q.S.pack !== 'isb' && !this.index.structures) continue;
      if (q.S.level > 0 && q.e < 10) {
        // Opposite carriageways often share a level. Use the nearer
        // edge even when the farther carriageway lies lower.
        decks ??= new Map();
        decks.set(q.S.level,Math.min(q.e,decks.get(q.S.level) ?? Infinity));
      }
      if (q.S.level < 0) bore = Math.min(bore,q.e);
      if (q.S.level === 0) {
        edge = Math.min(edge,q.e);
        if (q.S.a.join || q.S.b.join) join = true;
        // At the north Faizabad fork the old slip road ends beside
        // the new one. Continue the shared 14 cm bed past that end.
        if (floor && q.S.edges[0][15] === 5191348)
          apron = smooth(30,42,q.s)*(1-smooth(55,70,q.s));
        if (q.e < 8 && q.S.toTunnel) approach = true;
        // A shared cap takes the deck grade. Keep the verge at the
        // lower approach until it leaves that road's paved width.
        if (!floor && q.e < 2 && q.S.toBridge)
          low = Math.min(low,q.y+.03+smooth(0,2,q.e));
        // A ramp can start on level zero only metres from another
        // road seven metres below. Cut all four grid corners under
        // the lower road before the ramp lifts the land beside it.
        // At Murree Road the main crown already sets the shared grade.
        if (floor && q.e < 12 && !q.S.a.join && !q.S.b.join) {
          // At Khayaban-e-Iqbal the lower slip and through lane sit
          // just 25 cm below the other pair. Follow their edge, then
          // ease up across the small islands instead of cutting a ditch.
          const way = q.S.edges[0][15];
          const fill = way === 51724300 || way === 158507048 || way === 158507050
            ? .25*smooth(.25,2.15,q.e) : 0;
          low = Math.min(low,q.y - (q.S.toTunnel || iqbal ? .10 : .14) + fill + 9*smooth(6,12,q.e));
        }
      }
    }
    const bed = (l,d,base) => {
      const h = this.height(x,z,l);
      if (h == null) return base;
      const cut = h < base-1 || l < 0;
      // Keep the verge within one kerb height of an ordinary street.
      // Retain the deeper cut under elevated spans and tunnel floors.
      const inset = l ? .22 : join ? .22-.08*apron : approach || iqbal ? .10 : .14;
      const ground = h + (floor ? -inset : .03);
      return ground + (base-ground)*smooth(cut ? 6 : 3,cut ? 13 : 24,d);
    };
    const top = edge < 24 ? bed(0,edge,y) : y;
    // The ground grid needs room for its diagonal below the tunnel.
    // Objects on the surface use the actual wall line, not that clearance.
    const tunnel = !upper && bore < 13 ? bed(-1,bore,top) : top;
    let ground = floor || edge > 8 ? tunnel :
      tunnel + (top-tunnel)*smooth(0,.05,bore)*(1-smooth(3,8,edge));
    // Low ends of a bridge can sit below the interpolated terrain.
    // Cut only the excess. Keep the road below the bridge at its own
    // height and allow for the diagonal of a four metre terrain cell.
    if (decks) for (const [level,d] of decks) {
      const h = this.height(x,z,level);
      if (h == null) continue;
      // The 7th Avenue bridge lands beside a level footpath. Its
      // narrow island needs the same inset as the surface road.
      const landing = x>640 && x<705 && z>-12965 && z<-12900 && edge<6 && Math.abs(h-top)<.3;
      const inset = landing ? .14 : .22;
      const excess = Math.max(0,ground - (h + (floor ? -inset : .03)));
      ground -= excess * (1 - smooth(6,10,d));
    }
    return Math.min(ground,low);
  }
  /** the land beside the streets is level with them: y is its height without a street */
  land(x, z, y) {
    if (this.layered && this.inPack(x,z)) return this.lower(x,z,y,false);
    const e = this.outside(x, z); if (e > 24) return y; const h = this.height(x, z) + .03; return Math.abs(h - y) > 3 ? y : h + (y - h) * smooth(6, 24, e); }
  inPack(x,z) {
    return !!this.index.structures || this.near(x,z).some(q => q.S.pack === 'isb');
  }
  /** the island within d metres of a place, or null */
  island(x, z, d) { for (const o of this.islands) if ((o.x - x) ** 2 + (o.z - z) ** 2 < d * d) return o; return null; }
  /** metres outside the asphalt of the nearest street (below 0: on it), 99 when none is near */
  outside(x, z, y) { let e = 99; for (const q of this.near(x, z)) if (q.e < e && !(Math.abs(q.y - y) > 3)) e = q.e; return e; } // y: only roads at this height, for who is on a bridge or below it
  /** the surface for somebody who was at height y a moment ago: on a bridge it stays the bridge, below it the road below */
  follow(x, z, y) { if (!this.layered || y === undefined) return this.height(x, z); let b = null, m = 1e9; for (const q of this.near(x, z)) { const k = Math.abs(q.y - y) + Math.max(0, q.e) * .5; if (k < m) { m = k; b = q; } } return this.height(x, z, b?.S.level); }
  /** where an edge of the map starts on its street, and how long it is */
  along(e) { const S = this.by[e], i = S.edges.findIndex(o => o[0] === e); return S.at[i]; }
  length(e) { const S = this.by[e], i = S.edges.findIndex(o => o[0] === e); return S.at[i + 1] - S.at[i]; }
  /** is there a street in this box? */
  touches(x0, z0, x1, z1) { return this.streets.some(S => S.box && S.box[0] < x1 + 8 && S.box[1] > x0 - 8 && S.box[2] < z1 + 8 && S.box[3] > z0 - 8); }
  /** metres to the middle line of the nearest street */
  /** metres to the edge of the nearest tight lane (bazaar lanes, small side streets): there the ground is paved from wall to wall */
  lane(x, z) { let e = 99; for (const q of this.near(x, z)) if (q.e < e && tightLane(q.S, q.w)) e = q.e; return e; }
  line(x, z) { let d = 99; for (const q of this.near(x, z)) if (q.d < d) d = q.d; return d; }
}
