// The ground of one town cell: asphalt, crossings, pavements and kerbs from the shapes in public/map/town, in the same materials
// as the rest (look/ground.js). Runs in the worker. All shapes are cut on one grid of 4 m, so two shapes that share an edge
// share its points too, also over the border of a cell. The height comes from Town.height: one smooth sheet for everything.
import { ASGHAR, ASGHAR_WEST, SAIDPUR_CROSSING, asgharPaint, asgharYard, brickYard, BED } from './asghar.js';
import { ShapeUtils, Vector2 } from 'three';
import { CELL, CM, concreteStreet } from './net.js';
import { structure, wall, columns, cutFace } from './islamabad.js';
import { barriers } from './isb-part.js';
import { HAMILTON, hamiltonEdge, JAMIA, kohatiWalk, NORTH, SOUTH, aprons, marketStreet, wallKerb } from './market.js';
import { TYRE, tyreLane, tyreRoad, tyreWalk } from './tyre.js';
import { approach, edgeOf } from './surfaces.js';
import { stripHeight, stripRoad, yellowEdge, stripAt, kashmir94, fillStrips } from './strips.js';
export const KERB = .15; // height of the pavement
const STEP = 4, PAINT = 255, LAY = { concrete: 0, paver: 1, dirt: 2, grass: 3 }, WHITE = [1, 1, 1], PAVER = [.86, .80, .76], DUST = [.80, .70, .60], WORN = [.40, .385, .365];
// Wide Saidpur Road, KartaView 1999472217 and 1999475561, 30 June 2024.
// The half metre blocks and yellow edge line face the planted strip only.
const ASGHAR_PAINT = 232, STRONG_PAINT = 224, HAIDER_PAINT = 216, TYRE_PAINT = 208;
const saidpur = street => {
  const id = street.edges[0][15];
  return id === 233822657 || id === 233822658;
};
const byte = x => (x = Math.round(x), x < 0 ? 0 : x > 255 ? 255 : x), clamp = (x, a, b) => (x < a ? a : x > b ? b : x);

/** points in the form of core/ground/build.js: road = 4 numbers of place and 4 of kind, else 2 and 4 and the layers */
class Mesh {
  constructor(road) { this.road = road; this.p = []; this.n = []; this.u = []; this.c = []; this.l = []; this.i = []; }
  get count() { return this.p.length / 3; }
  r(x, y, z, n, lat, s, hw, lanes, a, b, sky, type) { const k = this.count; this.p.push(x, y, z); this.n.push(n[0] * 127, n[1] * 127, n[2] * 127, 0); this.u.push(lat, s, hw, lanes); this.c.push(byte(a * 255), byte(b * 255), byte(clamp(sky, 0, 1) * 255), byte(type * 32)); return k; }
  v(x, y, z, n, u, v, c, sky, a = 0, b = a, m = 0, f = 0) { const k = this.count; this.p.push(x, y, z); this.n.push(n[0] * 127, n[1] * 127, n[2] * 127, 0); this.u.push(u, v); this.c.push(byte(c[0] * 255), byte(c[1] * 255), byte(c[2] * 255), byte(clamp(sky, 0, 1) * 255)); this.l.push(a, b, byte(m * 255), f); return k; }
  /** a triangle that faces the way its first normal points */
  t(a, b, c) {
    const p = this.p, n = this.n, ux = p[b * 3] - p[a * 3], uy = p[b * 3 + 1] - p[a * 3 + 1], uz = p[b * 3 + 2] - p[a * 3 + 2], vx = p[c * 3] - p[a * 3], vy = p[c * 3 + 1] - p[a * 3 + 1], vz = p[c * 3 + 2] - p[a * 3 + 2];
    const X = uy * vz - uz * vy, Y = uz * vx - ux * vz, Z = ux * vy - uy * vx; if (X * X + Y * Y + Z * Z < 1e-10) return; if (X * n[a * 4] + Y * n[a * 4 + 1] + Z * n[a * 4 + 2] >= 0) this.i.push(a, b, c); else this.i.push(a, c, b);
  }
  q(a, b, c, d) { this.t(a, b, c); this.t(a, c, d); }
  out(walls) {
    if (!this.i.length) return null; const p = new Float32Array(this.p), lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (let i = 0; i < p.length; i++) { const k = i % 3; if (this.p[i] < lo[k]) lo[k] = this.p[i]; if (this.p[i] > hi[k]) hi[k] = this.p[i]; }
    const snap = v => Math.round(v * 16384) / 16384, at = lo.map((v, k) => snap((v + hi[k]) / 2)); for (let i = 0; i < p.length; i++) p[i] = snap(this.p[i]) - at[i % 3];
    return { pos: p, nor: new Int8Array(this.n), uv: new Float32Array(this.u), col: new Uint8Array(this.c), lay: this.road ? null : new Uint8Array(this.l), idx: this.count < 65536 ? new Uint16Array(this.i) : new Uint32Array(this.i), at, radius: Math.hypot(hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]) / 2 + .001, box: { min: lo.map(v => v - .01), max: hi.map(v => v + .01) }, walls };
  }
}

const inRing = (r, x, z) => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const a = r[i], b = r[j]; if ((a[1] > z) !== (b[1] > z) && x < (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; };
/** a set of shapes that can be asked "which of you is here?" */
export class Shapes {
  constructor() { this.grid = new Map(); }
  add(rings, kind) { let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const [x, z] of rings[0]) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); } const o = { rings, kind, x0, x1, z0, z1 }; for (let i = Math.floor(x0 / 10); i <= Math.floor(x1 / 10); i++) for (let j = Math.floor(z0 / 10); j <= Math.floor(z1 / 10); j++) { const k = i * 1e5 + j; (this.grid.get(k) ?? this.grid.set(k, []).get(k)).push(o); } return o; }
  at(x, z, test) { for (const o of this.grid.get(Math.floor(x / 10) * 1e5 + Math.floor(z / 10)) ?? []) { if (x < o.x0 || x > o.x1 || z < o.z0 || z > o.z1 || test && !test(o)) continue; if (inRing(o.rings[0], x, z) && !o.rings.slice(1).some(r => inRing(r, x, z))) return o; } return null; }
}
const metres = rings => rings.map(r => r.map(([x, z]) => [x * CM, z * CM]));
/** all ground shapes of some cells */
export function shapesOf(cells) {
  const S = new Shapes(), lists = cells.map(c => {
    // The narrow divider at China Chowk used to start in the
    // turn. Pave its tip up to the barrier on the underpass road.
    // Split before indexing so the exposed end keeps its kerb.
    const turns = [], extra = [];
    const divider = c.divider && new Map(c.divider);
    const walk = (p,index) => {
      const rings = metres(p);
      tyreWalk(p[0], rings[0], (ring, lane) => {
        extra.push(Object.assign(S.add([ring], 'walk'), { tyreMouth: lane }));
      });
      if (c.divider && !divider.has(index)) {
        // Keep the short walks round the end crossings.
        const ring = rings[0];
        const end = ring.some(p => p[1] < NORTH) ? half(ring,1,NORTH,-1) : half(ring,1,SOUTH,1);
        if (end.length < 3) return null;
        rings[0] = end;
      }
      // The two footpaths leave a small detached tip in the Zero Point
      // turn. Keep the outline and pave it at the road height.
      if (p.length===1 && p[0].length===7 && p[0].some(([x,z]) => x===2736 && z===-1061768)) {
        turns.push(S.add(rings,'cross'));
        return null;
      }
      if (p.length===1 && p[0].some(([x,z]) => x===164452 && z===-1354128)) {
        turns.push(S.add([half(rings[0],0,1633,1)],'cross'));
        rings[0] = half(rings[0],0,1633,-1);
      }
      return S.add(rings,'walk');
    };
    const asphalt = p => {
      const rings = metres(p);
      tyreRoad(p[0], rings[0]);
      // At the Jinnah fork the rounded slip edge leaves a notch before
      // the roads separate. Follow the deck up to the first wall panel.
      if (p[0][0][0]===-68882 && p[0][0][1]===-1222784) {
        const start=p[0].findIndex(([x,z])=>x===-71528 && z===-1221022);
        const end=p[0].findIndex(([x,z])=>x===-71878 && z===-1220771);
        if (start>=0 && end>start) {
          const deck=[[-715.32,-12210.19],[-716.04,-12209.73],[-717.89,-12208.56]];
          const tip=lerpAt(deck[2],[-731.41,-12200],0,-720);
          // Fill only the gap. Keep the existing lane triangles intact.
          const corner=rings[0].slice(start-1,end+1);
          turns.push(S.add([[...corner,tip,...deck.reverse()]],'cross'));
        }
      }
      return S.add(rings,'road');
    };
    const parts = {
      asphalt: c.asphalt.map(asphalt),
      junctions: c.junctions.map(([node,r]) => r.length ? Object.assign(S.add(metres(r),'cross'),{node}) : null),
      walks: c.walks.map(walk)
    };
    for (const [i, layer] of c.divider ?? []) parts.walks[i].divider = layer;
    for (const [kind,i,n,l] of c.levels ?? []) for (let j=i; j<i+n; j++) {
      if (parts[kind][j]) parts[kind][j].level = l;
    }
    if (turns.length || c.divider) parts.walks = parts.walks.filter(Boolean);
    parts.walks.push(...extra);
    const lane = parts.asphalt[c.arcade];
    if (lane) lane.finish = 6;
    if (c.divider) for (const ring of aprons(parts.asphalt, lane))
      parts.walks.push(Object.assign(S.add([ring],'walk'),{apron:true}));
    parts.junctions = parts.junctions.filter(Boolean).concat(turns);
    return parts;
  });
  return { S, lists };
}
/** cuts a convex shape along the lines x = 4k or z = 4k (axis 0 or 1) */
function* slabs(poly, axis) {
  let lo = 1e9, hi = -1e9; for (const p of poly) { lo = Math.min(lo, p[axis]); hi = Math.max(hi, p[axis]); }
  for (let k = Math.floor(lo / STEP + 1e-9); k * STEP < hi - 1e-9; k++) { let q = poly; if (lo < k * STEP - 1e-9) q = half(q, axis, k * STEP, 1); if (hi > (k + 1) * STEP + 1e-9) q = half(q, axis, (k + 1) * STEP, -1); if (q.length > 2) yield q; }
}
function half(poly, axis, at, sg) {
  const o = []; for (let i = 0; i < poly.length; i++) { const a = poly[i], b = poly[(i + 1) % poly.length], u = (a[axis] - at) * sg, v = (b[axis] - at) * sg; if (u >= 0) o.push(a); if (u > 0 && v < 0 || u < 0 && v > 0) { const f = lerpAt(a, b, axis, at); o.push(f); } } return o;
}
/** the crossing of a line, worked out the same way from both sides */
const lerpAt = (a, b, axis, at) => { if (a[0] > b[0] || a[0] === b[0] && a[1] > b[1]) [a, b] = [b, a]; const t = (at - a[axis]) / (b[axis] - a[axis]), p = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; p[axis] = at; return p; };
/** the corners of an edge and all grid crossings on it, in order */
function along(a, b) {
  const cuts = [[0, a], [1, b]]; for (const k of [0, 1]) { const lo = Math.min(a[k], b[k]), hi = Math.max(a[k], b[k]); for (let g = Math.ceil(lo / STEP) * STEP; g < hi; g += STEP) if (g > lo) cuts.push([(g - a[k]) / (b[k] - a[k]), lerpAt(a, b, k, g)]); } return cuts.sort((p, q) => p[0] - q[0]).map(c => c[1]);
}

// A four metre chord can bridge over a change of slope at the end
// of a ramp. Both faces and the kerb use the same midpoint test.
function bend(a,b,h) {
  if (Math.max(Math.abs(b[0]-a[0]),Math.abs(b[1]-a[1])) < .22) return null;
  const x = (a[0]+b[0])/2, z = (a[1]+b[1])/2;
  return Math.abs(h(x,z)-(h(...a)+h(...b))/2) > .010 ? [x,z] : null;
}
function refineLine(points,h) {
  const out = [points[0]];
  function edge(a,b) {
    const m = bend(a,b,h);
    if (m) { edge(a,m); edge(m,b); } else out.push(b);
  }
  for (let i=1;i<points.length;i++) edge(points[i-1],points[i]);
  return out;
}
function* refine(poly,h) {
  function* triangle(v,depth) {
    if (depth < 10) {
      let size = 0, mid, index;
      for (let i=0;i<3;i++) {
        const a = v[i], b = v[(i+1)%3], m = bend(a,b,h);
        if (!m) continue;
        const d = (b[0]-a[0])**2+(b[1]-a[1])**2;
        if (d > size) { size = d; mid = m; index = i; }
      }
      if (mid) {
        const c = v[(index+2)%3];
        yield* triangle([v[index],mid,c],depth+1);
        yield* triangle([mid,v[(index+1)%3],c],depth+1);
        return;
      }
    }
    yield v;
  }
  for (let i=1;i+1<poly.length;i++) yield* triangle([poly[0],poly[i],poly[i+1]],0);
}

// Between carriageways the planting follows a continuous bank from
// one road edge to the other. Ease it into the foot of the lower road.
function verge(town,x,z,y) {
  let a,b;
  for (const q of town.near(x,z)) {
    if (q.S.level !== 0 || q.e >= 14) continue;
    if (!a || q.e < a.e) { b = a; a = q; }
    else if (!b || q.e < b.e) b = q;
  }
  if (!b || a.e <= 0) return y;
  const t = (a.y < b.y ? a.e : b.e)/(a.e+b.e);
  const rise = Math.abs(a.y-b.y);
  // Round both ends on a steep bank. On a shallow bank let the
  // grass meet the lower shoulder nearly flat.
  const grade = clamp((rise/(a.e+b.e)-.15)/.12,0,1);
  const bank = Math.min(a.y,b.y) + rise*t*t*(t+3*(1-t)*grade);
  return y + (bank-y)*clamp((14-b.e)/4,0,1)*clamp((3-rise)/.5,0,1);
}

// Banni Chowk, open ground to the shop fronts in the August 2026 street view.
// Offsets from the old tower mark in metres east and south. The island has its own kerb.
const banni = [[2.6,-9.5],[12.05,-9.17],[37.97,-14.2],[40,-8],[27,3.8],[20,11.4],
  [27,15.5],[17,29],[2.7,20],[-14,14],[-20.5,10.7],[-31,12.7],[-35,.7],[-6.8,-3.4]];
const inBanni = (x,z) => x > -311 && x < -235 && z > -2408 && z < -2363 && inRing(banni,x+275.2,z+2392.78);

const APRON = 5.25;
// Only soften a concrete edge where the next surface is asphalt. A shop
// front or a pavement must keep the full concrete colour up to its foot.
function apronDistance(shape, S, concrete) {
  const edges = [];
  for (const ring of shape.rings) for (let i = 0; i < ring.length; i++) {
    const [x,z] = ring[i], [u,v] = ring[(i+1)%ring.length];
    const dx = u-x, dz = v-z, len = Math.hypot(dx,dz);
    if (!len) continue;
    const meetsRoad = d => {
      const a = (x+u)/2-d*dz/len, b = (z+v)/2+d*dx/len;
      return !concrete(a,b) && S.at(a,b,o => o !== shape && o.kind !== 'walk');
    };
    if (meetsRoad(.02) || meetsRoad(-.02)) edges.push({x,z,dx,dz,len});
  }
  return (u,v) => {
    let distance = 6;
    for (const {x,z,dx,dz,len} of edges) {
      const t = clamp(((u-x)*dx + (v-z)*dz)/(len*len), 0, 1);
      distance = Math.min(distance, Math.hypot(u-x-t*dx,v-z-t*dz));
    }
    return distance;
  };
}

// The expanded plan cuts the streets and crossings at these two outlines.
// Keep the same triangles at the same level throughout each square.
function squares(index) {
  const { outline, gates } = index.walkZone;
  const [blocks, ...aprons] = metres([outline, ...index.concrete]);
  const concrete = (u,v) => aprons.some(r => inRing(r,u,v));
  const [x,z] = gates.southGate.map(v => v * CM), [X,Z] = gates.northGate.map(v => v * CM);
  const length = Math.hypot(X-x,Z-z), dx = (X-x)/length, dz = (Z-z)/length;
  const islands = index.islands.map(([u,v]) => [u*CM,v*CM]);
  return {
    concrete,
    // The 20 m paved radius at Fowara has no lane lines.
    round(u,v) { return islands.some(([a,b]) => (a-u)**2 + (b-v)**2 < 400); },
    // Use a point well inside the polygon, even for a concave crossing.
    finish(triangles, points) {
      let largest = 0, u, v;
      for (const [i,j,k] of triangles) {
        const a = points[i], b = points[j], c = points[k];
        const area = Math.abs((b[0]-a[0])*(c[1]-a[1]) - (b[1]-a[1])*(c[0]-a[0]));
        if (area <= largest) continue;
        largest = area;
        u = (a[0]+b[0]+c[0])/3; v = (a[1]+b[1]+c[1])/3;
      }
      return inRing(blocks,u,v) ? 7 : concrete(u,v) ? APRON : 0;
    },
    // Metres across and along the walk, from the south gate. Both mapped
    // directions share this grid, even where a side street crosses them.
    local(u,v) { return [dx*(v-z)-dz*(u-x), dx*(u-x)+dz*(v-z)]; }
  };
}

/** town: Town with every street of this cell and its neighbours. cell: the data. near: all cells round it with this one first. sky(x, y, z): 0..1 */
export function buildCell(town, near, sky, withBlocks = true) {
  const { S, lists } = shapesOf(near), road = new Mesh(true), hard = new Mesh(false);
  const isb = near[0].pack === 'isb' || !!town.index.structures;
  const levels = isb ? new Set([0,...(near[0].levels ?? []).map(r => r[3])]) : [undefined];
  if (!isb) {
    const kinds = near[0].edges.map(([e]) => town.by[e] && stripRoad(town.by[e])).filter(Boolean);
    if (kinds.some(k => k !== 'haider') || near[0].edges.some(([e]) => town.by[e] && kashmir94(town.by[e]))) fillStrips(town,S,lists,CELL,half,kinds.includes('bakery'));
    if (kinds.includes('haider')) fillStrips(town,S,lists,CELL,half,false,true);
  }
  // Keep temporary road ends in the solid part of the Pindi mesh.
  if (!isb && withBlocks && town.index.stops) barriers(hard, town, near[0]);
  let walls = 0;
  for (const level of levels) {
    const own = isb ? Object.fromEntries(Object.entries(lists[0]).map(([kind,shapes]) =>
      [kind,shapes.filter(o => (o.level ?? 0) === level)])) : lists[0];
    walls = draw({ town, cell: near[0], sky, S, road, hard, isb, level, own });
  }
  if (isb) { columns(hard,town,near[0]); if (withBlocks) barriers(hard,town,near[0]); }
  return { road: road.out(), hard: hard.out(isb ? hard.i.length : walls) };
}

// Each level needs its own height and normal cache, even at identical x,z.
function draw({ town, cell, sky, S, road, hard, isb, level, own }) {
  const H = new Map(), key = (x, z) => Math.round(x * 1000) * 1e8 + Math.round(z * 1000);
  const h = (x, z) => { const k = key(x, z); let y = H.get(k); if (y === undefined) H.set(k, y = town.height(x, z, level) ?? 0); return y; };
  const N = new Map(), slope = (x, z) => { const k = key(x, z); let n = N.get(k); if (!n) { const a = (town.height(x - 1, z, level) ?? 0) - (town.height(x + 1, z, level) ?? 0), b = (town.height(x, z - 1, level) ?? 0) - (town.height(x, z + 1, level) ?? 0), l = Math.hypot(a, 2, b); N.set(k, n = [a / l, 2 / l, b / l]); } return n; };
  const light = new Map(), shade = (x, z, y) => { const k = key(x, z); let v = light.get(k); if (v === undefined) light.set(k, v = sky(x, y + .3, z)); return v; };
  const metro = isb && !level && town.red;
  // Beyond Jinnah Avenue the verges collect pale grit. Fade it in
  // across the first block so the crossing has no change of colour.
  const grit = (x,z) => isb ? clamp((-.53*(x+1025)-.848*(z+12028)-45)/80,0,1) : 0;
  const plaza = !isb && town.index.walkZone ? squares(town.index) : null;
  // Use the closest road at the kerb, including the rounded ends at a junction.
  const closest = (x,z) => {
    let q = null;
    for (const o of town.near(x,z,level)) {
      if (isb && o.S.level !== level) continue;
      if (o.S.name === 'Commercial Market lane') continue; // the lane has its own paving
      if (!q || o.e < q.e) q = o;
    }
    return q;
  };
  const pieces = function* (shape, grade = isb && shape.kind !== 'grass' ? h : null) {
    const [outer, ...holes] = shape.rings.map(r => r.map(p => new Vector2(p[0], p[1]))), all = shape.rings.flat();
    const triangles = ShapeUtils.triangulateShape(outer, holes);
    if (plaza && !shape.finish && shape.kind !== 'walk') shape.finish = plaza.finish(triangles, all);
    if (shape.finish === APRON) shape.distance = apronDistance(shape, S, plaza.concrete);
    for (const t of triangles) for (const a of slabs(t.map(i => all[i]), 0)) for (const strip of slabs(a, 1))
    for (const b of grade ? refine(strip,grade) : [strip]) {
      if (level && shape.kind !== 'walk') {
        const q = closest(...b[0]);
        if (q && structure(q.S)) {
          const dy = level > 0 ? -.79 : 5.22;
          fan(hard,b.map(([x,z]) => hard.v(x,h(x,z)+dy,z,[0,-1,0],x,z,PAVER,.48)));
        }
      }
      yield b;
    }
  };
  const fan = (m, list) => { for (let i = 1; i + 1 < list.length; i++) m.t(list[0], list[i], list[i + 1]); };

  // The same worn concrete continues over the lip and the strip up to the shop.
  // Road type 5 and hard surface flag 32 share one world-space pattern.
  // On Jamia Masjid Road use grey asphalt (road byte 162, walk byte 33).
  const jamiaRoad = 162 / 32;
  const jamia = !isb && town.streets.find(st => st.edges[0][15] === JAMIA)?.box;
  const jamiaAt = (x,z,gap) => jamia && x > jamia[0]-10 && x < jamia[1]+10 && z > jamia[2]-10 && z < jamia[3]+10
    && town.near(x,z).some(q => q.S.edges[0][15] === JAMIA && q.e < gap);
  const tyreAt = (x,z) => !isb && x>-1014 && x<-883 && z < -1836 && z > -1939 &&
    town.near(x,z).some(q => q.S.edges[0][15] === TYRE && q.s >= 5 && q.s <= 165);
  const lip = (x, z) => jamiaAt(x,z,1.5) ? 33 : !isb && town.lane(x,z) < 1.5 ? 32 : 0;
  const paving = (x, z) => {
    const near = town.near(x, z);
    if (near.some(q => q.S.edges[0][15] === JAMIA && q.e < 1.5)) return jamiaRoad;
    return near.some(q => concreteStreet(q.S, q.w) && q.e < 1.5) && !near.some(q => !concreteStreet(q.S, q.w) && q.e < 0) ? 5 : 4;
  };
  // Junctions and ordinary road shapes take the same finish in the walk
  // and on the apron at Lal Haveli. Neither needs a second layer of paving.
  // Follow both corners and keep the rings continuous across the cell boundary.
  const arcade = (x,z) => {
    const q = town.near(x,z).find(o => o.S.name === 'Commercial Market lane');
    return [q.lat,q.s];
  };
  const square = (poly, pts, type, distance) => fan(road, poly.map(([x,z]) => {
    const k = key(x,z);
    if (!pts.has(k)) {
      const y = h(x,z), [lat,s] = type === 7 ? plaza.local(x,z) : type === 6 ? arcade(x,z) : [0,distance ? distance(x,z) : x+z];
      pts.set(k, road.r(x,y,z,slope(x,z),lat,s,10,1,1,1,shade(x,z,y),type));
    }
    return pts.get(k);
  }));
  // ---- asphalt: each piece takes its place from the street it lies on ----
  for (const shape of own.asphalt) {
    const pts = new Map(); for (const poly of pieces(shape)) {
      if (shape.finish) { square(poly, pts, shape.finish, shape.distance); continue; }
      let cx = 0, cz = 0; for (const p of poly) { cx += p[0]; cz += p[1]; }
      cx /= poly.length; cz /= poly.length;
      if (!isb && inBanni(cx,cz)) { square(poly, pts, 4); continue; }
      if (plaza?.round(cx,cz)) { square(poly, pts, 4); continue; }
      const q = closest(cx,cz);
      if (!q) continue;
      const st = q.S, P = st.path, s0 = q.s, o = {};
      // A corner can belong to the side street but reach into the unmarked road.
      if (jamia && st.edges[0][15] !== JAMIA && poly.some(([x,z]) => jamiaAt(x,z,0))) { square(poly, pts, jamiaRoad); continue; }
      // The July 2024 ride shows dusty asphalt without centre paint.
      // Use ordinary unmarked tar on both sides of the median. Only the
      // two side streets keep the lighter finish.
      const west = st.edges[0][15] === ASGHAR_WEST;
      const asghar = st.edges[0][15] === ASGHAR || west;
      const market = st.marketMedian ? 4 : marketStreet(st.edges[0][15]) ? 3.75 : 0;
      const style = plaza && approach(st);
      const yellow = !isb && yellowEdge(stripRoad(st),cx,cz);
      const repaired = yellow ? 7.625 : style ? (style.stripe ? 7.75 : concreteStreet(st,q.w) ? 5 : 7.5) : 0;
      const type = isb ? (st.lanes > 1 || st.oneway ? .5 : 2.25) :
        st.edges[0][15] === TYRE ? 3.625 : st.edges[0][15] === JAMIA ? jamiaRoad : market || repaired || (concreteStreet(st, q.w) ? 5 : st.cls === 'secondary' || st.cls === 'tertiary' ? 3 : 4);
      fan(road, poly.map(([x, z]) => { const k = st.id + ' ' + key(x, z); let i = pts.get(k); if (i === undefined) {
        let s = s0; for (let n = 0; n < 2; n++) { P.at(s, o); s += (x - o.x) * o.dx + (z - o.z) * o.dz; } P.at(s, o); const lat = (x - o.x) * o.rx + (z - o.z) * o.rz, y = h(x, z);
        // Separate wear on the white shoulder line and the yellow median line.
        const dust = grit(x,z);
        const left = !isb ? 1 - (style?.dirt ?? 0) : dust && dust*(.24+.19*Math.sin(s*.25+x*.13));
        const right = dust ? dust*(.21+.16*Math.sin(s*.43+z*.18)) : 0;
        pts.set(k, i = road.r(x, y, z, slope(x, z), lat, asghar ? P.length - s + (west ? SAIDPUR_CROSSING : 0) : s, o.w / 2, asghar ? o.lanes : isb ? Math.max(1,o.lanes) : st.oneway && !market ? 1 : st.lanes, left, right, shade(x, z, y), asghar ? 3.375 : saidpur(st) ? 3.25 : type)); } return i; }));
    }
  }
  // ---- crossings: plain asphalt without lines, dusty along the kerb ----
  for (const shape of own.junctions) { const pts = new Map(), rim = new Set(); for (const r of shape.rings) for (const p of r) if (S.at(p[0], p[1], o => o.kind === 'walk')) rim.add(key(...p));
    for (const poly of pieces(shape)) {
      if (shape.finish) { square(poly, pts, shape.finish, shape.distance); continue; }
      fan(road, poly.map(([x, z]) => { const k = key(x, z); let i = pts.get(k); if (i === undefined) { const y = h(x, z); pts.set(k, i = road.r(x, y, z, slope(x, z), rim.has(k) ? 5.6 : 2, x + z, 6, 1, 1, 1, shade(x, z, y), isb ? 2.25 : paving(x, z))); } return i; }));
    }
  }
  // The survey leaves the central busway out of these planted strips.
  if (isb && level === 0) for (const [kind,rings,id] of cell.areas) {
    if (kind !== 'grass' || id !== 0) continue;
    const pts = new Map();
    const outline = metres(rings);
    for (const poly of pieces({ rings:outline, kind:'grass' })) {
      // Estimated planting follows surface roads only. Across a bridge
      // gap the next ground road can be far away or missing altogether.
      if (poly.some(([x,z]) => {
        const roads = town.near(x,z);
        return roads.some(q => q.S.level > 0 && q.e < 6) ||
          !roads.some(q => q.S.level === 0 && q.e < 12);
      })) continue;
      fan(hard,poly.map(([x,z]) => {
        const k = key(x,z);
        if (!pts.has(k)) {
          const y = verge(town,x,z,h(x,z));
          pts.set(k,hard.v(x,y+.04,z,[0,1,0],x,z,[.71,.91,.59],.94,2,3,.87));
        }
        return pts.get(k);
      }));
    }
    // Where a grass strip ends in open soil, turn its exposed edge
    // down into the bank. Only use vertices of the drawn strip.
    for (const ring of outline) {
      const line = [];
      for (let i=0;i<ring.length;i++) line.push(...along(ring[i],ring[(i+1)%ring.length]).slice(0,-1));
      const n = line.length;
      const sign = Math.sign(line.reduce((sum,[x,z],i) => {
        const b = line[(i+1)%n];
        return sum+x*b[1]-z*b[0];
      },0)) * (ring === outline[0] ? 1 : -1);
      const edge = line.map(p => pts.get(key(...p)));
      const ends = line.map(([x,z],i) => {
        const id = edge[i];
        if (id === undefined) return id;
        const a = line[(i+n-1)%n], b = line[(i+1)%n];
        const dx = b[1]-a[1], dz = a[0]-b[0], len = Math.hypot(dx,dz);
        const gap = town.outside(x,z);
        if (len < .01 || gap < .25) return id;
        const d = Math.min(2,gap*.8), u=x+sign*d*dx/len, v=z+sign*d*dz/len;
        if (S.at(u,v,o => !o.level)) return id;
        return hard.v(u,hard.p[3*id+1]-.45*d,v,[0,1,0],u,v,DUST,.82,2,3,.15);
      });
      for (let i=0;i<n;i++) {
        const j = (i+1)%n;
        if (edge[i] === undefined || edge[j] === undefined) continue;
        if (edge[i] === ends[i] && edge[j] === ends[j]) continue;
        hard.q(edge[i],edge[j],ends[j],ends[i]);
      }
    }
  }
  // The footpath follows the upper road where an open ramp drops
  // immediately beside it. Its outside edge meets the retaining wall.
  const walkGrade = (x,z) => {
    const y = h(x,z);
    if (!isb || level) return y;
    let upper, ramp;
    for (const q of town.near(x,z)) {
      if (q.S.level || q.e > 1.5) continue;
      if (q.S.toTunnel && !q.S.edges[0][11]) ramp = q;
      else if (q.e <= q.S.edges[0][11]+.02 && (!upper || q.e<upper.e)) upper = q;
    }
    if (!upper || !ramp) return y;
    const t = clamp((upper.y-ramp.y-.4)/.5,0,1);
    return y + (upper.y-y)*t;
  };
  const flatSide = q => q?.S.flatApron && !(q.S.flatPair && q.lat > 0) && !wallKerb(q);
  // Taper the remaining cross street kerb down to the shop forecourt.
  const lift = (shape,x,z) => {
    if (shape.apron) return 0;
    if (isb || shape.divider) return KERB;
    const median = stripAt(town,x,z);
    if (median === 'haider') return stripHeight(median);
    // A side lane can be nearer than Circular Road at the corner.
    // Keep the whole mouth flat, then rise along the side road.
    // The level gate spans the junction with Raja Bazaar. Rise to the
    // tiled walk at Tyre Bazaar over the last four metres of the apron.
    let rise = KERB * clamp(hamiltonEdge(x,z)/4,0,1);
    if (inBanni(x,z)) return 0;
    // The other streets keep their kerbs outside the square.
    if (Math.hypot(x+275.2,z+2392.78)<20 && !closest(x,z)?.S.flatApron) return KERB;
    for (const q of town.near(x,z,level)) {
      if (q.S.edges[0][15] === TYRE && q.lat > 0) rise *= 1 - tyreLane(q.s);
      const kohati = kohatiWalk(q);
      if (kohati) {
        rise = Math.min(rise, KERB * (1 - kohati * clamp((5-q.e)/3,0,1)));
        continue;
      }
      rise = Math.min(rise, KERB*(1-asgharYard(q)));
      if (!flatSide(q) || q.S.edges[0][15] === HAMILTON) continue;
      const end = q.S.marketMedian ? clamp(Math.max(NORTH-z,z-SOUTH)/4,0,1) : 0;
      rise = Math.min(rise,KERB * Math.max(end,clamp((q.e-2)/3,0,1)));
    }
    return rise;
  };
  // Use the same low points on the apron and on the upright kerb.
  // A four metre triangle can span both ends of a short ramp.
  const mall = !isb && cell.edges.some(([id]) => town.index.edges[id]?.[15] === ASGHAR_WEST);
  const walkSlope = mall ? (x,z) => KERB*(1-asgharYard(closest(x,z))) : undefined;
  // ---- pavements ----
  for (const shape of own.walks) {
    const pts = new Map();
    const point = ([x,z]) => {
      const k = key(x,z);
      if (!pts.has(k)) {
        if (shape.apron || (!isb && inBanni(x,z))) {
          const y = h(x,z);
          const mix = .19 + .12*Math.sin(x*.43+z*.61)*Math.sin(x*.17-z*.23);
          pts.set(k,hard.v(x,y,z,slope(x,z),x,z,[.47,.46,.44],shade(x,z,y),LAY.concrete,LAY.dirt,mix,48));
          return pts.get(k);
        }
        if (shape.divider) {
          const y = walkGrade(x,z), soil = shape.divider === 'soil';
          const layer = soil ? LAY.dirt : LAY.paver;
          const tint = soil ? [.93,.73,.54] : [.98,.95,.90];
          pts.set(k,hard.v(x,y+KERB,z,slope(x,z),x,z,tint,shade(x,z,y),
            layer,layer,0,soil ? 0 : 64));
          return pts.get(k);
        }
        const y = walkGrade(x,z), dust = grit(x,z);
        const sand = dust && dust*(.29+.16*Math.sin(x*.67+z*.52));
        const strip = !isb && stripAt(town,x,z);
        if (strip) {
          if (strip === 'haider') {
            pts.set(k,hard.v(x,y+stripHeight(strip),z,slope(x,z),x,z,[.93,.73,.54],shade(x,z,y),LAY.dirt));
            return pts.get(k);
          }
          const grass = strip === 'fourth', brick = strip === 'paved' || strip === 'bakery' || strip === 'sixth';
          const layer = grass ? LAY.grass : brick ? LAY.paver : LAY.concrete;
          const tint = grass ? [.72,.87,.58] : brick ? [.92,.86,.79] : [.78,.76,.71];
          pts.set(k,hard.v(x,y+KERB,z,slope(x,z),x,z,tint,shade(x,z,y),layer,LAY.dirt,grass ? .17 : .28));
          return pts.get(k);
        }
        const rise = lift(shape,x,z);
        if (shape.tyreMouth) {
          pts.set(k,hard.v(x,y,z,slope(x,z),x,z,WORN,shade(x,z,y),LAY.concrete,LAY.dirt,.31,20));
          return pts.get(k);
        }
        if (!rise && kohatiWalk(closest(x,z))) {
          pts.set(k,hard.v(x,y,z,slope(x,z),x,z,[.47,.46,.44],shade(x,z,y),LAY.concrete,LAY.dirt,.19,48));
          return pts.get(k);
        }
        const yard = rise < KERB && closest(x,z);
        if (yard && asgharYard(yard)) {
          if (yard.S.edges[0][15] === ASGHAR_WEST && !brickYard(yard)) {
            pts.set(k,hard.v(x,y+rise,z,slope(x,z),x,z,WORN,shade(x,z,y),LAY.concrete,LAY.dirt,.32,20));
            return pts.get(k);
          }
          pts.set(k,hard.v(x,y+rise,z,slope(x,z),x,z,DUST,shade(x,z,y),LAY.dirt,LAY.concrete,.35));
          return pts.get(k);
        }
        if (rise < KERB || (!isb && flatSide(closest(x,z)))) {
          pts.set(k,hard.v(x,y+rise,z,slope(x,z),x,z,[.66,.63,.58],shade(x,z,y),LAY.concrete,LAY.dirt,.16+.12*Math.sin(x*.43+z*.61)*Math.sin(x*.17-z*.23),lip(x,z)));
          return pts.get(k);
        }
        const tyre = tyreAt(x,z);
        pts.set(k,hard.v(x,y+rise,z,slope(x,z),x,z,tyre ? [.75,.79,.84] : PAVER,shade(x,z,y),
          LAY.paver,isb ? LAY.dirt : LAY.paver,sand,lip(x,z)));
      }
      return pts.get(k);
    };
    for (const poly of pieces(shape, walkSlope)) {
      const start = hard.i.length;
      fan(hard,poly.map(point));
      if (isb && !level && hard.i.length > start) cutFace(hard,town,start);
    }
  }
  // The planting and both ends lie in the cell of the first edge.
  if (mall) for (const [id] of cell.edges) {
    const st = town.by[id];
    if (st?.path && st.edges[0][15] === ASGHAR_WEST && st.edges[0][0] === id) {
      mallDivider(st.path, hard, h);
      break;
    }
  }
  // ---- a round island in a crossing: a kerb and a paved top ----
  // Banni Chowk (film 6vLalxe4Hiw): black and yellow stones of about 30 cm, 21 cm high, worn concrete inside, a thin pale ring on the asphalt round it
  for (const { node } of own.junctions) {
    const o = !isb && town.islands.find(o => o.N.id === node); if (!o) continue; const n = 44, high = KERB + .06, gray = [.66, .63, .58];
    const at = (i, r = o.r) => { const a = i / n * 2 * Math.PI, c = Math.cos(a), s = Math.sin(a), x = o.x + c * r, z = o.z + s * r; return { c, s, x, z, y: h(x, z), l: i }; }, mid = hard.v(o.x, h(o.x, o.z) + high + .01, o.z, [0, 1, 0], o.x, o.z, gray, .8, LAY.concrete);
    const side = (p, up) => hard.v(p.x, p.y + up, p.z, [p.c, 0, p.s], p.l, up, WHITE, up > 0 ? 1 : .8, 0, 0, 0, PAINT), top = p => hard.v(p.x, p.y + high, p.z, [0, 1, 0], p.x, p.z, gray, .95, LAY.concrete), line = p => hard.v(p.x, p.y + .018, p.z, [0, 1, 0], p.x, p.z, [.86, .85, .82], 1, LAY.concrete);
    for (let i = 0; i < n; i++) { const a = at(i), b = at(i + 1), [p, q, r, t] = [at(i, 2.77), at(i + 1, 2.77), at(i + 1, 2.84), at(i, 2.84)].map(line); hard.q(side(a, -.06), side(b, -.06), side(b, high), side(a, high)); hard.t(top(a), top(b), mid); hard.q(p, q, r, t); }
  }
  // ---- the edges: a kerb between asphalt and pavement, and where a shape ends a slope that goes into the land ----
  const ride = (x, z, m) => town.joins.some(j => Math.abs(j.x - x) < 25 && Math.abs(j.z - z) < 25 && town.main(j, x, z).e < m); // on Murree Road, or nearer to it than m
  // At the two short Zero Point links the soil continues behind the
  // parapet up to the bearing. The lower road runs under the free span.
  const abutment = (street,s) => {
    const way = street.edges[0][15];
    // The short west approach to the 7th Avenue flyover has soil
    // behind its parapet up to the first pier, not an open span.
    if (way === 432454541 || way === 432454513)
      return clamp((5-(way===432454541 ? s : street.path.length-s))/2,0,1);
    if (way === -804323414) return clamp((11-s)/3,0,1);
    if (way !== 386637898 && way !== 386637901) return 0;
    const length = way === 386637898 ? 6 : 8;
    return clamp((length+3-Math.min(s,street.path.length-s))/3,0,1);
  };
  const rim = (shape, walk) => {
    const grade = walk ? walkGrade : h;
    const refineAt = isb ? h : walk && walkSlope;
    for (let r = 0; r < shape.rings.length; r++) {
      const ring = shape.rings[r]; let area = 0; for (let i = 0; i < ring.length; i++) { const a = ring[i], b = ring[(i + 1) % ring.length]; area += a[0] * b[1] - b[0] * a[1]; } const sg = (area > 0 ? 1 : -1) * (r ? -1 : 1); // the way out of the shape
      const line = [], at = []; let L = 0; for (let i = 0; i < ring.length; i++) { const a = ring[i], b = ring[(i + 1) % ring.length], c = refineAt ? refineLine(along(a,b),refineAt) : along(a,b); for (let k = 0; k < c.length - 1; k++) { line.push(c[k]); at.push(L); L += Math.hypot(c[k + 1][0] - c[k][0], c[k + 1][1] - c[k][1]); } } const n = line.length; if (n < 3 || L < .05) continue;
      const point = m => { m = ((m % L) + L) % L; let a = 0, b = n - 1; while (a < b) { const c = (a + b + 1) >> 1; if (at[c] <= m) a = c; else b = c - 1; } const p = line[a], q = line[(a + 1) % n], l = (a + 1 < n ? at[a + 1] : L) - at[a]; const f = l > 1e-9 ? (m - at[a]) / l : 0; return [p[0] + (q[0] - p[0]) * f, p[1] + (q[1] - p[1]) * f]; };
      const outward = m => { const a = point(m - .3), b = point(m + .3), l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[1] - a[1]) / l * sg, -(b[0] - a[0]) / l * sg]; };
      const what = i => { const a = line[i], b = line[(i + 1) % n], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l < 1e-4) return null; const x = (a[0] + b[0]) / 2, z = (a[1] + b[1]) / 2, ox = (b[1] - a[1]) / l * sg, oz = -(b[0] - a[0]) / l * sg;
        for (const d of [.03, .09]) { const o = S.at(x + ox * d, z + oz * d, o => o !== shape &&
          (!isb || (o.level ?? 0) === level || Math.abs(h(x,z)-town.height(x,z,o.level ?? 0)) < .05)); if (o) return walk && o.kind !== 'walk' ? ['kerb', ox, oz] : null; } if (ride(x + ox * .1, z + oz * .1, .12)) return ['ride', ox, oz]; return ['end', ox, oz]; };
      for (let i = 0; i < n; i++) {
        const w = what(i); if (!w) continue; const [kind, ox, oz] = w, a = line[i], b = line[(i + 1) % n], ya = grade(...a), yb = grade(...b), sa = shade(...a, ya), sb = shade(...b, yb), la = at[i], lb = i + 1 < n ? at[i + 1] : L;
        if (shape.fill && kind !== 'kerb') continue;
        if (isb && kind === 'end') {
          const q = closest((a[0]+b[0])/2,(a[1]+b[1])/2);
          if (q && wall(hard,q,a,b,ya,yb,ox,oz,la,lb,walk,town)) {
            if (!abutment(q.S,q.s)) continue;
          }
        }
        if (kind === 'kerb' || (kind === 'ride' && walk)) {
          const x = (a[0]+b[0])/2, z = (a[1]+b[1])/2;
          if (shape.apron || shape.tyreMouth || (!lift(shape,...a) && !lift(shape,...b))) continue;
          if (shape.divider) {
            // Unpainted concrete blocks. The very top meets the pavers.
            const v = (p,y,up,s,l) => hard.v(p[0],y+up,p[1],[ox,0,oz],l,up,
              [.85,.83,.78],s*(up > 0 ? .98 : .64));
            hard.q(v(a,ya,-.06,sa,la),v(b,yb,-.06,sb,lb),v(b,yb,KERB,sb,lb),v(a,ya,KERB,sa,la));
            continue;
          }
          const next = plaza && closest(x,z), street = next?.S;
          const style = street && (approach(street) ?? (street.flatPair && next.lat > 0 ? null : edgeOf(street)));
          // A lane has plain concrete too. Its stone is laid by the map, so on a standing face it ran down in stripes like wood.
          const strip = !isb && stripAt(town,x,z);
          const wall = street && wallKerb(next);
          // KartaView 2014038521. The short blocks follow the tiled shop round the corner.
          const tyre = tyreAt(x,z) || (next?.lat > 0 && street.edges[0][15] === HAMILTON && next.s >= 118);
          const flag = tyre ? TYRE_PAINT : jamiaAt(a[0],a[1],1.5) || jamiaAt(b[0],b[1],1.5) ? 0 : wall ? (wall==='paint' ? PAINT : 0)
            : street && (street.edges[0][15] === ASGHAR || street.edges[0][15] === ASGHAR_WEST) ? (asgharPaint(next) ? ASGHAR_PAINT : 0)
            : strip === 'haider' ? HAIDER_PAINT
            : street && saidpur(street) && next.lat > 0 ? STRONG_PAINT
            : strip ? (strip==='paved' || strip==='sixth' || yellowEdge(strip,x,z) ? PAINT : 0)
            : kind === 'kerb' && lip(x,z) || style && !style.paint ? 0 : PAINT;
          // Keep the full riding lip. Dust hides its foot. Individual exposed
          // stones take different amounts of grit and dark chipped concrete.
          const chip = Math.abs(Math.sin(38.13*x + 52.67*z));
          const grey = .81 - .49*chip**6;
          const v = (p,y,up,s,l) => {
            const light = up > 0 || kind === 'ride' ? s : s*.8;
            if (flag) return hard.v(p[0],y+up,p[1],[ox,0,oz],flag === PAINT ? l : 2*l,up,WHITE,light,0,0,0,flag);
            return hard.v(p[0],y+up,p[1],[ox,0,oz],l,up*2+chip,[grey,grey*.96,grey*.91],light,
              LAY.concrete,LAY.dirt,(style?.dirt ?? .6)*(up > 0 ? .24*chip : .98));
          };
          // The last kerb of the Jinnah approach meets the rounded
          // deck at a shallow angle. Seat the paving under that kerb.
          if (isb && x>644 && x<648 && z>-13058 && z<-13055) {
            const bed = (p,y,k) => hard.v(p[0]+k*ox,y-.01,p[1]+k*oz,[0,1,0],p[0],p[1],DUST,.72);
            hard.q(bed(a,ya,0),bed(b,yb,0),bed(b,yb,.12),bed(a,ya,.12));
          }
          hard.q(v(a,ya,-.06,sa,la), v(b,yb,-.06,sb,lb), v(b,yb,lift(shape,...b),sb,lb), v(a,ya,lift(shape,...a),sa,la));
          continue;
        }
        if (kind === 'ride') { // under the edge of Murree Road
          const v = (p, y, d, s) => road.r(p[0] + ox * d, y - (d ? .03 : 0), p[1] + oz * d, [0, 1, 0], 2, p[0] + p[1], 6, 1, 1, 0, s, 4); road.q(v(a, ya, 0, sa), v(b, yb, 0, sb), v(b, yb, .5, sb), v(a, ya, .5, sa)); continue; }
        // the end of a shape: down into the land, shorter where something else is near
        // On the Islamabad ramps carry the shoulder down to the
        // hillside, stopping before the next footpath or road.
        const down = (p, m) => {
          // The end of the footpath on Fazlul Haq Road shares this
          // corner with the bare road edge. Both banks need one toe.
          if (isb && Math.abs(p[0]-611.31)<.001 && Math.abs(p[1]+12897.28)<.001)
            return [611.226,-12893.281,1.2];
          const [x,z] = outward(m);
          // A bridge above a street does not cut its shoulder short.
          // Do not project a surface bank into an open tunnel mouth.
          const blocks = o => o !== shape && (!isb || (o.level ?? 0) === level ||
            (!level && o.level < 0) ||
            Math.abs(h(...p)-town.height(...p,o.level ?? 0)) < .05);
          // Beside a lower carriageway the bank continues below the
          // shoulder. End it on the low side of the terrain grid.
          const y = grade(...p);
          let drop = 0, high = false;
          let seat = 0, cut = Infinity, rise = Infinity;
          if (isb) for (const q of town.near(...p)) {
            if (!level && q.e<8 && (q.S.level < 0 || q.S.toTunnel) && q.y < y-.35) {
              const foot = q.S.path.at(q.s);
              const ahead = (foot.x-p[0])*x+(foot.z-p[1])*z;
              if (ahead <= 0) continue;
              const distance = (q.e-q.S.edges[0][q.lat < 0 ? 11 : 12])*q.d/ahead;
              if (distance < cut) {
                cut = distance;
                rise = y-q.y;
              }
            }
            if (Math.abs(q.y-y) < .7) seat = Math.max(seat,abutment(q.S,q.s)*clamp((6-q.e)/3,0,1));
          }
          if (isb && !level) for (const q of town.near(...p)) {
            if (q.S.level !== 0 || q.e <= 4 || q.e >= 16 || q.y >= y-.35) continue;
            const foot = q.S.path.at(q.s);
            if ((foot.x-p[0])*x+(foot.z-p[1])*z <= 0) continue;
            if (q.e < 12) drop = Math.max(drop,clamp(y-q.y+.30,1.36,2.2));
            // The footpath on the Garden Avenue ramp also needs a
            // shallow bank where it reaches the bridge over the expressway.
            if ((q.e > 8 || walk) && y-q.y > 4) high = true;
          }
          // Between the two east slips at 7th Avenue the upper road
          // climbs 1.5 m higher in less than four metres of grass.
          // Run one bank from its edge down to the lower shoulder.
          if (isb && !level && !walk && !seat && cut === Infinity) {
            const nearby = town.near(...p);
            if (nearby.some(q => q.S.edges[0][15] === 693578258 && Math.abs(q.e)<.12)) {
              const low = nearby.find(q => q.S.edges[0][15] === 159355771);
              if (low && low.e > .6 && low.e < 11 && y > low.y+.15) {
                const foot = low.S.path.at(low.s);
                const cosine = ((foot.x-p[0])*x+(foot.z-p[1])*z)/low.d;
                if (cosine > .75) {
                  const run = (low.e-.12)/cosine;
                  const u=p[0]+x*run, v=p[1]+z*run;
                  if (!S.at(u,v,blocks)) return [u,v,y-h(u,v)+.08];
                }
              }
            }
          }
          // At the 7th Avenue abutment the end of the high slip
          // joins a bridge. Its bank must end at the lower road,
          // including the rounded corner beyond the centre line.
          if (isb && !level && !walk && town.near(...p).some(o =>
              o.S.edges[0][15] === 697522945 && o.s < 6 && o.e < 1.2)) {
            const lower = town.near(...p).find(o => o.S.edges[0][15] === 697522946);
            if (lower && lower.e < 7 && lower.e > 1) {
              const foot=lower.S.path.at(lower.s);
              const u=p[0]+(foot.x-p[0])*(lower.e-.1)/lower.d;
              const v=p[1]+(foot.z-p[1])*(lower.e-.1)/lower.d;
              return [u,v,y-lower.y+.08];
            }
          }
          // Kashmir Road at Murree north 1338. The brick stacks stand on
          // a level dust strip just outside the walk. Drop behind them.
          const bricks = !isb && walk && Math.abs(p[0]+186.4)<5 && Math.abs(p[1]+5.27)<3;
          let d = drop || high || seat ? 4 : isb || bricks ? 2 : 1;
          // Carry the bank past the edge of the coarse hillside
          // where the 7th Avenue slip runs over the rising land.
          const slip = isb && !level && town.near(...p).some(q => Math.abs(q.e) < 1 &&
            (q.S.edges[0][15] === 1536189515 || q.S.edges[0][15] === 564700121));
          if (slip && d === 2) d = 3;
          if (cut < 6.5) d = Math.min(4,Math.max(0,cut-.18));
          for (; d > .15; d *= .5) {
            if (ride(p[0]+x*d,p[1]+z*d,.04)) continue;
            if (S.at(p[0]+x*d,p[1]+z*d,blocks)) continue;
            if (!S.at(p[0]+x*d*.5,p[1]+z*d*.5,blocks)) break;
          }
          // End a wide shoulder just inside the Metro retaining wall.
          // Allow one shoulder length beyond the end for a slanted face.
          if (metro && metro.bed(p[0]+x*d,p[1]+z*d,y,4) < y) {
            let lo=0, hi=d;
            for (let i=0;i<9;i++) {
              const t=(lo+hi)/2;
              if (metro.bed(p[0]+x*t,p[1]+z*t,y,4) < y) hi=t;
              else lo=t;
            }
            d=lo;
          }
          // Grade a small drop into the low road. Above a deep cut
          // only the retaining wall takes the full change in height.
          let depth = isb ? Math.min(.16,.25*d) : .22;
          if (cut < 6.5) depth = rise < .9 ? Math.min(rise+.14,.45*d) : .12*d;
          else if (seat) depth = d*(.18+.4*(1-seat));
          else if (d > 2) depth = high ? .64 : drop <= 1.5 ? 1.2 : drop;
          else if (d > 1) depth = .56;
          // Where a short bank meets the neighbouring pavement, keep
          // the toe clear of the paving without folding a steep triangle
          // into the gap at a corner of the kerb.
          if (walk && !level && isb && cut === Infinity && !seat) {
            // A broad strip between nearly level roads needs less
            // slope than a narrow corner on the outside of the ring.
            const gentle = grit(...p) || (p[1] < -11700 && d > 2 && drop === 1.36);
            if (gentle || p[1] < -11700)
              depth = Math.min(depth,Math.max(.03,d*(gentle ? .22 : .30)-KERB));
          }
          // In the open square the shoulder meets the next road at ground level.
          if (!isb && inBanni(...p) && inBanni(p[0]+x*d,p[1]+z*d)) depth = Math.min(depth,.035*d);
          if (drop && !walk && town.near(...p).some(o => o.S.edges[0][15] === 693578258))
            depth = Math.min(depth,.42*d);
          // The upper slip curves over the outside edge of the
          // lower one. Sink the toe below the lower asphalt.
          if (isb && !level && p[0]>530 && p[0]<550 && p[1]<-12978 && p[1]>-12988) {
            const lower = town.near(p[0]+x*d,p[1]+z*d).find(q=>q.S.edges[0][15]===697522946);
            if (lower && lower.e<1 && y>lower.y+.2) depth=Math.max(depth,y-lower.y+.2);
          }
          if (bricks && d > 1.5) {
            const u = p[0]+x*1.35, v = p[1]+z*1.35;
            return [p[0]+x*d,p[1]+z*d,.22,[u,v,h(u,v)+.015]];
          }
          return [p[0]+x*d,p[1]+z*d,depth];
        };
        const c = down(a,la), d = down(b,lb), topA = walk ? lift(shape,...a) : 0, topB = walk ? lift(shape,...b) : 0;
        // The flat footpath ends at the bank. Use the land texture on
        // the slope so that the line where the two meshes meet disappears.
        const bank = isb && a[1] < -7535;
        const ramp = isb && !bank && a[0] > 1800 && a[0] < 2210;
        const tight = !isb && town.lane((a[0] + b[0]) / 2, (a[1] + b[1]) / 2) < 1.5;
        // Use one finish on both edges of the slope to the shop.
        const greyBank = tight && jamiaAt((a[0]+b[0])/2,(a[1]+b[1])/2,1.5);
        const v = (p,y,s,outer) => {
          const n = [ox*.2,.98,oz*.2];
          if (greyBank || (walk && jamiaAt(p[0],p[1],1.5)))
            return hard.v(p[0],y,p[1],n,p[0],p[1],WORN,s,LAY.concrete,LAY.dirt,outer ? .45 : .16,33);
          if (!isb && walk && !topA && !topB)
            return hard.v(p[0],y,p[1],n,p[0],p[1],[.71,.68,.63],s,LAY.concrete,LAY.dirt,outer ? .55 : .21);
          if (ramp) return hard.v(p[0],y,p[1],n,p[0],p[1],
            outer ? [.42,.50,.26] : [.51,.49,.34],s,LAY.dirt,LAY.grass,outer ? .84 : .38);
          if (bank) return hard.v(p[0],y,p[1],n,p[0],p[1],
            outer ? [.62,.78,.45] : [.74,.74,.58],s,LAY.dirt,LAY.grass,outer ? .92 : .50);
          return hard.v(p[0],y,p[1],n,p[0],p[1],tight ? WORN : DUST,s,
            shape.apron ? LAY.concrete : walk ? LAY.paver : tight ? LAY.concrete : LAY.dirt,
            tight ? LAY.concrete : LAY.dirt,outer || !walk ? 1 : 0,tight ? 32 : 0);
        };
        const innerA = v(a,ya+topA,sa,false), innerB = v(b,yb+topB,sb,false);
        const outerB = v(d,yb-d[2],sb,true), outerA = v(c,ya-c[2],sa,true);
        if (c[3] || d[3]) {
          const footA = c[3] ? v(a,ya+.015,sa,true) : innerA;
          const footB = d[3] ? v(b,yb+.015,sb,true) : innerB;
          const edgeA = c[3] ? v(c[3],c[3][2],sa,true) : outerA;
          const edgeB = d[3] ? v(d[3],d[3][2],sb,true) : outerB;
          hard.q(innerA,innerB,footB,footA);
          hard.q(footA,footB,edgeB,edgeA);
          hard.q(edgeA,edgeB,outerB,outerA);
        } else hard.q(innerA,innerB,outerB,outerA);
      }
    }
  };
  for (const s of own.walks) if (!s.fill || s.kerb) rim(s, true);
  const walls = hard.i.length;
  for (const s of [...own.asphalt, ...own.junctions]) rim(s, false);
  return walls;
}

// KartaView 1999477577 to 1999477609. Two rows of painted blocks
// flank the narrow earth bed. Measure all heights on the road below.
function mallDivider(path, mesh, height) {
  const up = [0,1,0], soil = [.53,.42,.29];
  const row = s => {
    const p = path.at(s);
    return l => {
      const x = p.x+l*p.rx, z = p.z+l*p.rz;
      return (dy,n=up,paint=true) => mesh.v(x,height(x,z)+dy,z,n,2*s,dy,
        paint ? WHITE : soil,.92,paint ? LAY.concrete : LAY.dirt,0,0,paint ? ASGHAR_PAINT : 0);
    };
  };
  const inner = BED.half-.14;
  for (let s=BED.start; s<BED.end; s++) {
    const a = row(s), b = row(s+1), p = path.at(s+.5);
    for (const side of [-1,1]) {
      const n = [side*p.rx,0,side*p.rz];
      const l = side*BED.half, r = side*inner;
      mesh.q(a(l)(-.04,n), b(l)(-.04,n), b(l)(KERB,n), a(l)(KERB,n));
      mesh.q(a(l)(KERB), b(l)(KERB), b(r)(KERB), a(r)(KERB));
    }
    const top = f => f(KERB,up,false);
    mesh.q(top(a(-inner)),top(a(inner)),top(b(inner)),top(b(-inner)));
  }
  for (const s of [BED.start,BED.end]) {
    const p = path.at(s), side = s===BED.end ? 1 : -1, n = [side*p.dx,0,side*p.dz];
    const a = row(s)(-BED.half), b = row(s)(BED.half);
    mesh.q(a(-.04,n), b(-.04,n), b(KERB,n), a(KERB,n));
  }
  // Short fans of leaves stay within the stones.
  for (const s of [21,28,37]) {
    const p = path.at(s), y = height(p.x,p.z)+KERB;
    for (let i=0; i<22; i++) {
      const a = i*2.4, dx = Math.cos(a), dz = Math.sin(a), r = .32-.009*i;
      const n = [dx*.8,.6,dz*.8], c = [.21+.008*i,.42+.009*i,.12];
      const leaf = (u,v,h) => mesh.v(p.x+u*dx-v*dz,y+h,p.z+u*dz+v*dx,n,u,h,c,.96,LAY.grass);
      const root = leaf(.03,0,0), l = leaf(r*.4,-.035,.34), b = leaf(r*.4,.035,.34);
      const tip = leaf(r,0,.54+.019*i);
      mesh.t(root,l,b); mesh.t(l,tip,b);
    }
  }
}
