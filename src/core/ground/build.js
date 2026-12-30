import { apron, COMMITTEE_END, dustAt, roadPaint, shopMetres, walkRise, SHOP_TAR, SHOP_EDGE, WARIS_WALK } from './murree.js';
import { JAMIA } from '../../town/market.js';
import { redBank, redWalls } from '../../town/red.js';
import { trenchBank } from './trench.js';
import { saidpurGround, saidpurFronts } from './saidpur.js';
import { spans, approach, rampField, mouths, pierIslands } from './faizabad.js';
import * as rawal from './rawal.js';
import { deckWall, underside } from '../../landmarks/flyover/deck.js';
// Builds the ground of one 256 m map chunk: asphalt, lane marks data, kerbs, pavements, median, ramps
// with walls and parapets, flyover undersides and piers, underpass walls, and the land in between.
import { smooth, Blocks } from './net.js';
import { turns, openingAt } from './turns.js';
import { laneArrow, turnSign } from './turn-marks.js';
import { groundOf, plantStrip, stripAt } from '../../models/strip.js';
import { medianAt, GREEN } from '../../models/median-placement.js';
import { covered, shell, hanging } from '../../landmarks/underpass/shell.js';
import { bankDistance, drain, marirWall, tipu, tipuPanel, waterLevel } from './marir.js';
const clamp = (x, a, b) => (x < a ? a : x > b ? b : x), byte = x => (x = Math.round(x), x < 0 ? 0 : x > 255 ? 255 : x);

// surface layers in the shared texture stack (see look/ground.js)
export const LAY = { concrete: 0, paver: 1, dirt: 2, grass: 3 };
const KERB = 255; // painted kerb
const NOSE = .45; // metres between a second way and the main road where the island starts
const COL = { white: [1, 1, 1], kerb: [1, 1, 1], paver: [0.86, 0.80, 0.76], conc: [0.86, 0.82, 0.77], wall: [0.80, 0.76, 0.71], tile: [1.0, 0.93, 0.80], band: [0.16, 0.42, 0.36], under: [0.62, 0.61, 0.60], soil: [0.72, 0.56, 0.42], dust: [0.80, 0.70, 0.60], land: [0.78, 0.68, 0.56], oil: [0.50, 0.47, 0.44], worn: [0.40, 0.385, 0.365], turf: [0.62, 0.78, 0.45] };

// room for the shapes of one piece, one set for the roads and one for the rest. It is used again for each piece, and grows when a piece needs more
const ROOM = [2, 4].map(uv => ({ uv, corners: 0, marks: 0, p: new Float64Array(0), n: new Float64Array(0), u: new Float32Array(0), c: new Uint8Array(0), l: new Uint8Array(0), i: new Uint32Array(0) }));
const larger = (a, n) => { const o = new a.constructor(n); o.set(a); return o; };
class Mesh {
  constructor(road) { this.road = road; this.count = 0; /* corners */ this.marks = 0; /* three for each triangle */ this.take(); }
  take() { const R = ROOM[+this.road]; this.p = R.p; this.n = R.n; this.u = R.u; this.c = R.c; this.l = R.l; this.i = R.i; this.corners = R.corners; this.most = R.marks; }
  grow() {
    const R = ROOM[+this.road], n = this.count, m = this.marks;
    if (n >= R.corners) { const N = R.corners = Math.max(8192, n * 2); R.p = larger(R.p, N * 3); R.n = larger(R.n, N * 3); R.u = larger(R.u, N * R.uv); R.c = larger(R.c, N * 4); if (!this.road) R.l = larger(R.l, N * 4); }
    if (m + 3 > R.marks) R.i = larger(R.i, R.marks = Math.max(24576, m * 2));
    this.take();
  }
  v(x, y, z, nx, ny, nz, u, v, c, sky, a = 0, b = 0, m = 0, f = 0) {
    if (this.count === this.corners) this.grow(); const k = this.count++, i = k * 3, j = k * 4, { p, n, c: C, l } = this;
    p[i] = x; p[i + 1] = y; p[i + 2] = z; n[i] = nx; n[i + 1] = ny; n[i + 2] = nz; this.u[k * 2] = u; this.u[k * 2 + 1] = v;
    C[j] = byte(c[0] * 255); C[j + 1] = byte(c[1] * 255); C[j + 2] = byte(c[2] * 255); C[j + 3] = byte(clamp(sky, 0, 1) * 255); l[j] = a; l[j + 1] = b; l[j + 2] = m * 255; l[j + 3] = f; return k;
  }
  r(x, y, z, nx, ny, nz, lat, s, hw, lanes, openL, openR, sky, type) {
    if (this.count === this.corners) this.grow(); const k = this.count++, i = k * 3, j = k * 4, { p, n, u, c: C } = this;
    p[i] = x; p[i + 1] = y; p[i + 2] = z; n[i] = nx; n[i + 1] = ny; n[i + 2] = nz; u[j] = lat; u[j + 1] = s; u[j + 2] = hw; u[j + 3] = lanes;
    C[j] = byte(openL * 255); C[j + 1] = byte(openR * 255); C[j + 2] = byte(clamp(sky, 0, 1) * 255); C[j + 3] = byte(type * 32); return k;
  }
  /** two triangles, turned to face the way their normals point */
  q(a, b, c, d) { this.t(a, b, c); this.t(a, c, d); }
  t(a, b, c) {
    if (this.marks + 3 > this.most) this.grow();
    const p = this.p, n = this.n, ax = p[a * 3], ay = p[a * 3 + 1], az = p[a * 3 + 2], ux = p[b * 3] - ax, uy = p[b * 3 + 1] - ay, uz = p[b * 3 + 2] - az, vx = p[c * 3] - ax, vy = p[c * 3 + 1] - ay, vz = p[c * 3 + 2] - az;
    const d = (uy * vz - uz * vy) * n[a * 3] + (uz * vx - ux * vz) * n[a * 3 + 1] + (ux * vy - uy * vx) * n[a * 3 + 2], i = this.i, m = this.marks;
    i[m] = a; if (d >= 0) { i[m + 1] = b; i[m + 2] = c; } else { i[m + 1] = c; i[m + 2] = b; } this.marks = m + 3;
  }
  out() {
    if (!this.marks) return null; const N = this.count, p = new Float32Array(this.p.subarray(0, N * 3)); let x0 = 1e9, y0 = 1e9, z0 = 1e9, x1 = -1e9, y1 = -1e9, z1 = -1e9;
    for (let i = 0; i < p.length; i += 3) { const x = p[i], y = p[i + 1], z = p[i + 2]; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; if (z < z0) z0 = z; if (z > z1) z1 = z; }
    // Keep identical world vertices identical after the two neighbouring
    // chunks subtract their different origins. The grid step is < 0.07 mm.
    // Keep the distinct centres of the road and land for the collision grid.
    let ox = (x0 + x1) / 2, oy = (y0 + y1) / 2, oz = (z0 + z1) / 2; const w = this.p, snap = v => Math.round(v * 16384) / 16384;
    if (this.road) { ox = snap(ox); oy = snap(oy); oz = snap(oz); for (let i = 0; i < p.length; i += 3) { p[i] = snap(w[i]) - ox; p[i + 1] = snap(w[i + 1]) - oy; p[i + 2] = snap(w[i + 2]) - oz; } }
    else for (let i = 0; i < p.length; i += 3) { p[i] -= ox; p[i + 1] -= oy; p[i + 2] -= oz; }
    const n = new Int8Array(N * 4), from = this.n; for (let i = 0, a = 0, b = 0; i < N; i++, a += 4, b += 3) { n[a] = Math.round(from[b] * 127); n[a + 1] = Math.round(from[b + 1] * 127); n[a + 2] = Math.round(from[b + 2] * 127); }
    const i = this.i.subarray(0, this.marks); return { pos: p, nor: n, uv: this.u.slice(0, N * (this.road ? 4 : 2)), col: this.c.slice(0, N * 4), lay: this.road ? null : this.l.slice(0, N * 4), idx: N < 65536 ? new Uint16Array(i) : new Uint32Array(i), at: [ox, oy, oz], radius: Math.hypot(x1 - x0, y1 - y0, z1 - z0) / 2 + .001 };
  }
}

/** the lanes of a road as painted: their number changes only in the gap between two dashes (3 m paint, 6 m gap), so no dash is bent */
export const paintedLanes = (P, s) => P.at(Math.min(P.length - 1, Math.max(0, Math.floor((s + 3) / 9) * 9 - 3)), {}).lanes;

export function buildChunk(id, net, near, route) {
  const [cx, cz] = id.split('_').map(Number), S = 256, x0 = cx * S, z0 = cz * S, inside = (x, z) => x >= x0 && x < x0 + S && z >= z0 && z < z0 + S;
  const blocks = new Blocks(x0, z0, S, 56, near.flatMap(c => c.buildings)), T = net.terrain;
  let shops;
  const lakeRamp=route.north.at(16720);
  const nearRamp=Math.abs(lakeRamp.x-x0-S/2)<S/2+64 && Math.abs(lakeRamp.z-z0-S/2)<S/2+64;
  const road = new Mesh(true), hard = new Mesh(false), slots = { lamp: [], fence: [], green: [], planter: [] };
  // below a flyover it is dark: 1 in the open, about .4 in the middle under the deck
  const wayHere = net.ways.some(w => w.P.nearest(x0 + S / 2, z0 + S / 2).d < S), deck = r => r.route === 1 || r.route === 2;
  const below = (x, y, z) => { if (!wayHere) return 1; const q = net.near(x, z, deck); return !q || q.y - y < 3.4 ? 1 : 1 - .62 * smooth(3.5, -2.5, q.e); };
  const sky = (x, y, z) => { const m = net.metroNear(x, z); return below(x, y, z) * blocks.sky(x, y + 0.3, z) * (m.y > y + 3 ? 1 - 0.34 * Math.exp(-((m.d / 8.5) ** 2)) : 1); };
  const lidAt = o => o.e < -4 && net.covers(o.rib.P).some(c => o.s >= c[0] - 2 && o.s <= c[1] + 2);
  let hasRoute = false;
  const localTurns=turns.filter(t=>Math.abs(t.x-x0-S/2)<S/2+48 && Math.abs(t.z-z0-S/2)<S/2+48);
  // The two Faizabad slip lanes share a paved centre. There is room for
  // only one loose kerb block between them on each carriageway.
  const slips=localTurns.filter(t=>t.id==='faizabad-n'||t.id==='faizabad-s');
  const betweenSlips=(dir,s)=>slips.length===2 &&
    s>=Math.min(slips[0][dir].hi,slips[1][dir].hi)-1 &&
    s<=Math.max(slips[0][dir].lo,slips[1][dir].lo)+1;
  // A broad slip lane can span up to 30 m between roads of different heights.
  // Let the two road edges set the crossfall, even where the land is higher.
  function underTurn(x,z,y,pad,depth){
    for(const t of localTurns){
      const u=x-t.x,v=z-t.z;
      if(Math.abs(u)>32||Math.abs(v)>32)continue;
      const dx=t.south.x-t.north.x,dz=t.south.z-t.north.z,L=Math.hypot(dx,dz);
      const across=(u*dx+v*dz)/L;
      if(Math.abs(across)>L/2+pad||Math.abs(u*dz-v*dx)>L*(t.width/2+pad+(slips.includes(t)?3.5:0)))continue;
      const a=net.nearMain(x,z,r=>r===net.route[0]),b=net.nearMain(x,z,r=>r===net.route[1]);
      if(!a||!b||Math.abs(b.y-a.y)>1.4)continue;
      const f=clamp(a.e/Math.max(.1,a.e+b.e),0,1);
      y=Math.min(y,a.y+(b.y-a.y)*f-depth);
    }
    return y;
  }

  // One arrow on the entry lane of each one-way U-turn. Never on the return lane.
  for(const t of localTurns){
    if(t.type!=='slip')continue;
    const dir=t.allowed[0],P=route[dir],s=t[dir].lo-10,p=P.at(s);
    if(inside(p.x,p.z))laneArrow(hard,P,s,sky(p.x,p.y,p.z));
  }

  // Both carriageways use the same median. Look beyond the chunk boundary
  // for a continuous run of six two-metre panels before placing either kerb.
  const passing=new Map(), runs=new Map();
  function clearRow(s){
    if(s<0||s>route.north.length||openingAt('north',s,.1))return false;
    if(passing.has(s))return passing.get(s);
    const p=route.north.at(s),x=p.x+p.rx*p.w/2,z=p.z+p.rz*p.w/2;
    const q=net.nearMain(x,z,r=>r===net.route[1]);
    let ok=q && q.e>=.72 && q.e<14 && Math.abs(q.y-p.y)<.7 && q.side>0 &&
      (q.x-x)*p.rx+(q.z-z)*p.rz>0;
    // A side road that ends in one lane (Circular Road) can graze a kerb.
    // Keep narrow islands unless the road reaches the middle of the island.
    const mid=ok?q.e/(2*q.d):0;
    if(ok && (q.e>=3 || net.onOther(x+(q.x-x)*mid,z+(q.z-z)*mid,p.y,net.route[0],.1))){
      const count=Math.ceil(q.e);
      for(let j=0;j<=count;j++){
        const f=j/count*q.e/q.d;
        if(net.onOther(x+(q.x-x)*f,z+(q.z-z)*f,p.y,net.route[0],1.45)){ok=false;break;}
      }
    }
    passing.set(s,!!ok);
    return !!ok;
  }
  function raisedPanel(s){
    if(runs.has(s))return runs.get(s);
    if(openingAt('north',s+1))return false;
    let length=0;
    if(clearRow(s)&&clearRow(s+2)){
      length=2;
      for(let j=s-2;length<12&&clearRow(j);j-=2)length+=2;
      for(let j=s+4;length<12&&clearRow(j);j+=2)length+=2;
    }
    runs.set(s,length>=12);
    return length>=12;
  }

  const slip=r=>!r.route && !mouths[r.id] && /^(primary|trunk)_link$/.test(r.cls);

  // ---------- the two ridable carriageways ----------
  // Busy loops are functions of their own: inside this long function the browser would prepare all that follows again for each of them, 0.6 s at the start
  const firstHere = (P, n, i) => { while (i <= n && !inside(P.point(P.x, i * 2), P.point(P.z, i * 2))) i++; return i; }; // the road is 17 km long, and most of it is not here
  const alongRib = rib => {
    const P = rib.P, other = rib.way ? null : rib.route === 1 ? net.route[1] : net.route[0], n = Math.floor(P.length / 2);
    let prev = null;
    for (let i = 0; i <= n; i++) {
      if (!prev && (i = firstHere(P, n, i)) > n) break; const s = i * 2;
      const p = P.at(s); if (!inside(p.x, p.z)) { // keep one sample past the border so neighbours meet
        if (prev && prev.in) { const e = section(P, rib, other, s, p); link(prev, e); prev = null; } else prev = null; continue;
      }
      hasRoute = true; const e = section(P, rib, other, s, p); e.in = true;
      if (!prev && s > 0) prev = null; if (prev) link(prev, e); prev = e;
    }
  };
  for (const rib of [...net.route, ...net.ways]) alongRib(rib);

  // Only the outer edge at street level collects shop dust. At a fork
  // follow the surface road, leaving the flyover and the tunnel alone.
  function asphalt(o, north) {
    if (!o.rib.way && lidAt(o)) return 1.3;
    const L = o.L;
    if (north > 9000 || L.mode !== 'kerb' || L.hide || L.shared || L.beside || L.open) return 1;
    // The shop rows in the film include fronts missing from the map.
    if (o.rib.route === 1 && (north >= 232 && north < 704 || north >= 2040 && north < 2404 ||
        north >= 2460 && north < 2590 || north >= COMMITTEE_END && north < 4710)) return SHOP_EDGE;
    // Elsewhere estimate from nearby shop plots on this side of the road.
    shops ??= new Blocks(x0, z0, S, 56, near.flatMap(c => c.buildings.filter(b =>
      b.shops?.length || b.use === 'commercial' || b.use === 'retail' ||
      b.dist < 42 && !/school|college|hospital|government|mosque|stadium|train|station/.test(b.use))));
    return shops.room(L.x,L.z,L.ox,L.oz,14) < 14 ? SHOP_EDGE : 1;
  }

  function section(P, rib, other, s, p) {
    // Include the terminal cross sections even after coordinates are rounded.
    if(!rib.way && (s===0 || s===P.length)){
      const ext=s===0?-.025:.025;
      p={...p,x:p.x+ext*p.dx,z:p.z+ext*p.dz};
    }
    const hw = p.w / 2, ground = T.height(p.x, p.z), e = p.y - ground, up = Math.hypot(1, p.grade), nx = -p.dx * p.grade / up, nz = -p.dz * p.grade / up, ny = 1 / up;
    const o = { s, p, hw, e, ground, nx, ny, nz, rib };
    // edges: which side is open to another road, which side has the other carriageway next to it
    const side = sg => {
      const ex = p.x + p.rx * hw * sg, ez = p.z + p.rz * hw * sg, q = net.near(ex, ez, r => r === other), raised = e > 0.9, sunk = e < -0.9 || (p.kind === "underpass" && e < -.30);
      const E = { sg, x: ex, y: p.y, z: ez, ox: p.rx * sg, oz: p.rz * sg };
      if (rib.route===2 && sg===1 && q) o.north=2*(q.i+q.t);
      E.gap = q ? q.e : 99; E.dy = q ? q.y - p.y : 99;
      E.median = E.gap > 0.05 && E.gap < 14 && Math.abs(E.dy) < 0.7 && q.side !== 0 && (q.x - ex) * E.ox + (q.z - ez) * E.oz > 0;
      E.open = 0; for (const [m, w] of [[0.5, 0.5], [1.6, 0.5]]) if (net.onOther(ex + E.ox * m, ez + E.oz * m, p.y, rib, 0.7)) E.open += w; if (E.open < 1 && E.open > 0) E.open = 0.5; if (E.gap <= 0.4 && Math.abs(E.dy) < 1.2) E.open = 1; // the two carriageways run into each other
      E.mode = E.median ? 'median' : raised ? 'raised' : sunk ? 'sunk' : 'kerb';
      if (E.mode === 'median') { E.q = q; const L = Math.hypot(q.x - ex, q.z - ez) || 1; E.far = [ex + (q.x - ex) / L * E.gap, q.y, ez + (q.z - ez) / L * E.gap]; }
      if (E.mode === 'kerb' || E.mode === 'sunk') E.room = clamp(blocks.room(ex, ez, E.ox, E.oz, 5) - 0.1, 0.9, 3.0);
      // End the entire pavement before a mouth, including the sloping dirt lip.
      // Bank Road is a walking street: the kerb runs on across its mouth (landmarks/saddar/street.js has the posts and the gate).
      const walking = rib.route === 1 && sg === -1 && s >= 312 && s <= 344;
      if(E.mode==='kerb' && !walking){
        for(let d=.25;d<E.room+1.4;d+=.35){
          if(!net.onOther(ex+E.ox*d,ez+E.oz*d,p.y,rib,1.2))continue;
          if(d<1.5)E.open=1;
          E.room=Math.max(.25,d-1.25);
          break;
        }
      }
      if(E.median){
        const station=rib.route===1?s:2*Math.round(q.i+q.t);
        E.open=raisedPanel(station-2)&&raisedPanel(station)?0:1;
      }
      if(sg===1 && localTurns.length && openingAt(P.tag,s,-1))E.open=1;
      if (rib.way) forkEdge(rib, E, sg); else if (sg === -1) beside(rib, E, s);
      E.k = E.mode === 'median' && E.gap < 0.7 ? 0 : 1 - Math.min(1, E.open * 1.01);
      return E;
    };
    o.L = side(-1); o.R = side(1);
    if (rib.way) return wayRow(o);
    // asphalt row
    const lanes = paintedLanes(rib.P, s), lats = [-hw, -hw + 0.7, -hw / 3, hw / 3, hw - 0.7, hw], sk = [sky(o.L.x, p.y, o.L.z), sky(p.x, p.y, p.z), sky(o.R.x, p.y, o.R.z)];
    if (e < -4) for (let i = 0; i < 3; i++) sk[i] = Math.max(sk[i], 0.5);
    // The opposite road runs backwards. Its closest segment uses two-metre stations.
    const north = rib.route===1 ? s : o.north ?? P.length-s;
    o.paint = roadPaint(north);
    const type = asphalt(o, north);
    // The top bit of each opening byte still tells which side is open.
    // Store lane and edge wear in the spare range. Decode before interpolation.
    const left = (o.L.open>.4 ? 255-o.paint.lane : o.paint.lane)/255;
    const right = (o.R.open>.4 ? 255-o.paint.edge : o.paint.edge)/255;
    o.sk = sk; o.row = lats.map(l => { const t = l / hw, k = t < 0 ? sk[1] + (sk[0] - sk[1]) * -t : sk[1] + (sk[2] - sk[1]) * t; let y = p.y + 0.05 * (1 - t * t);
      // The two directions share the same asphalt at a crossover. Avoid
      // adding the whole crown of the second road at the first road's edge.
      if((o.R.gap<0 || o.L.gap<0) && Math.abs(o.R.dy)<.1)y-=.004*(1-t*t);
      if(o.L.shared && t<0)y+=.009*t*t;
      return road.r(p.x + p.rx * l, y, p.z + p.rz * l, nx + p.rx * t * 0.018, ny, nz + p.rz * t * 0.018, l, s, hw, lanes, left, right, k, type); });
    return o;
  }

  // ---------- second ways: the road below, from the fork to the merge ----------
  /** the main road beside a way: open while the way still lies against it, a parapet from the nose of the island on */
  // KartaView 1999498761 and 1452825881. At the south merge the 25 cm
  // tiled wall and a plain ledge fit down to a gap of 35 cm. Stay inside
  // the point where a rider can cross to the other lane (nose + 4 m).
  function splitWidth(way,s) {
    // Open both faces together. The service road fills the last gap
    // with asphalt before the two centre lines meet.
    if (way.id === 'committee-n' && s >= COMMITTEE_END) return Infinity;
    return way.id==='committee-s' && s>=way.nose[1]-8 && s<=way.nose[1]+4 ? .35 : NOSE;
  }
  function beside(rib, E, s) {
    const w = net.ways.find(r => r.main === rib && s >= r.way.from - 2 && s <= r.way.to + 2); if (!w) return;
    const q = net.near(E.x, E.z, r => r === w); if (!q) return; const lat = Math.sign(q.side) * q.d; // the edge of the main road, seen from the middle of the way
    if (lat < -q.hw + .02) return; if (lat < q.hw + splitWidth(w.way,s)) { E.shared = true; E.open = 1; E.mode = 'kerb'; E.k = 0; } else { E.beside = true; E.open = 0; E.mode = w.deep ? 'sunk' : 'raised'; E.k = 1; }
  }
  /** the edges of the way itself: nothing on the left while it lies inside the main road, on the right the island */
  function forkEdge(rib, E, sg) {
    const q = net.near(E.x, E.z, r => r === rib.main); E.gap = q ? q.e : 99; E.q = q; E.mode = 'kerb'; if (sg < 0) { E.hide = E.gap < .02; return; }
    E.hide = E.gap <= 0; E.cross = net.onOther(E.x + E.ox * .5, E.z + E.oz * .5, E.y, rib, .7, 1.3, 'route') || net.onOther(E.x + E.ox * 1.6, E.z + E.oz * 1.6, E.y, rib, .7, 1.3, 'route');
    E.open = E.gap < NOSE || E.cross ? 1 : 0; E.isl = !E.hide && !E.open; E.wide = q && q.y - E.y > 3.6 ? Math.min(2, E.gap - .1) : E.gap - .43;
    // beside an open cut: a plain ledge up to the back of the wall. Above the covered box the street is one surface: shell.js draws it up to here
    E.deep = rib.deep; if (E.deep) { const box = covered(rib.main.P), at = q ? (q.i + q.t) * 2 : -1; E.cross = false; E.open = E.gap < splitWidth(rib.way,at) ? 1 : 0; E.isl = !E.hide && !E.open; E.wide = E.gap - .26; if (box && at > box[0] - .01 && at < box[1] + .01) { E.roof = true; E.isl = false; E.open = E.cross = 1; } }
  }
  function wayRow(o) {
    const lanes = paintedLanes(o.rib.P, o.s);
    const { p, hw, s, rib, L, R } = o, at = l => { const t = l / hw; let x = p.x + p.rx * l, z = p.z + p.rz * l, y = p.y + .05 * (1 - t * t), k = l; const q = net.near(x, z, r => r === rib.main);
      if (q && q.e < 0) { const m = rib.main.P.at((q.i + q.t) * 2), h = m.w / 2; x = m.x - m.rx * h; z = m.z - m.rz * h; y = m.y+.009; k = (x - p.x) * p.rx + (z - p.z) * p.rz; } return [x, y, z, k, q && q.e < 0]; };
    const pts = [-hw, -hw + .7, -hw / 3, hw / 3, hw - .7, hw].map(at); o.gone = pts.every(q => q[4]); o.sk = [sky(L.x, p.y, L.z), sky(p.x, p.y, p.z), sky(R.x, p.y, R.z)];
    const station = rib.way.from + s;
    const type = asphalt(o, rib.way.side === 0 ? station : route.south.length - station);
    o.row = pts.map(([x, y, z, l]) => { const t = l / hw, k = t < 0 ? o.sk[1] + (o.sk[0] - o.sk[1]) * -t : o.sk[1] + (o.sk[2] - o.sk[1]) * t; return road.r(x, y, z, o.nx + p.rx * t * .018, o.ny, o.nz + p.rz * t * .018, l, s, hw, lanes, L.open > .4 || L.hide ? 1 : 0, R.open > .4 || R.hide ? 1 : 0, k, type); });
    return o;
  }
  /** between the way and the ramp: plain asphalt up to the nose, then an island with a painted kerb */
  function island(a, b, A, B, sa, sb) {
    if (A.hide && B.hide) return;
    if (!A.isl || !B.isl) { // asphalt runs on to the main road, or below the deck to the side road
      const reach = E => E.hide || E.roof ? 0 : E.deep && E.gap >= NOSE + .3 ? E.wide : E.gap < NOSE + .3 ? E.gap : E.cross ? 3 : Math.max(0, Math.min(E.gap - .43, E.wide)), v = (o, E, k, sk) => { const d = reach(E) * k, near = E.gap < NOSE + .3; return road.r(E.x + E.ox * d, k && near && !E.hide ? E.q.y : k ? o.p.y - .012 : o.p.y, E.z + E.oz * d, 0, 1, 0, 0, o.s, 1, 1, 1, 1, sk, 4); };
      road.q(v(a, A, 0, sa), v(a, A, 1, sa), v(b, B, 1, sb), v(b, B, 0, sb));
      for (const [o, E, g, sk] of [[a, A, 1, sa], [b, B, -1, sb]]) if (E.isl) { const f = (d, h) => hard.v(E.x + E.ox * d, o.p.y + h, E.z + E.oz * d, o.p.dx * g, 0, o.p.dz * g, d, h, E.deep ? COL.conc : COL.kerb, sk, 0, 0, 0, E.deep ? 0 : KERB); hard.q(f(0, -.05), f(E.wide, -.05), f(E.wide, .2), f(0, .2)); } return;
    }
    const v = (o, E, d, h, nx, ny, lay, c, sk, f = 0, l2 = lay, mx = 0) => hard.v(E.x + E.ox * d, o.p.y + h, E.z + E.oz * d, E.ox * nx, ny, E.oz * nx, o.s, d + h, c, sk, lay, l2, mx, f), quad = (d0, h0, d1, h1, nx, ny, lay, c, f, l2, mx) => hard.q(v(a, A, d0(A), h0, nx, ny, lay, c, sa, f, l2, mx), v(a, A, d1(A), h1, nx, ny, lay, c, sa, f, l2, mx), v(b, B, d1(B), h1, nx, ny, lay, c, sb, f, l2, mx), v(b, B, d0(B), h0, nx, ny, lay, c, sb, f, l2, mx));
    if (A.deep) { quad(() => 0, -.05, () => .05, .17, -1, .3, 0, COL.conc, 0); quad(() => .05, .17, E => E.wide, .19, 0, 1, LAY.concrete, COL.conc, 0); return; }
    const lip = E => Math.min(.25, E.wide * .4), far = E => E.wide, back = E => E.wide - lip(E); quad(() => 0, -.05, () => .06, .2, -1, .3, 0, COL.kerb, KERB); quad(() => .06, .2, lip, .2, 0, 1, 0, COL.kerb, KERB);
    quad(lip, .2, back, .2, 0, 1, LAY.dirt, COL.soil, 0, LAY.grass, .3); quad(back, .2, far, .2, 0, 1, 0, COL.kerb, KERB); quad(far, .2, far, -.4, 1, 0, 0, COL.kerb, KERB);
  }

  function link(a, b) {
    if (a.rib.way) {
      if (!(a.gone && b.gone)) for (let i = 0; i < 5; i++) road.q(a.row[i], a.row[i + 1], b.row[i + 1], b.row[i]);
      if (!a.L.hide || !b.L.hide) edge(a, b, a.L, b.L, a.sk[0], b.sk[0]); island(a, b, a.R, b.R, a.sk[2], b.sk[2]); return;
    }
    for (let i = 0; i < 5; i++) road.q(a.row[i], a.row[i + 1], b.row[i + 1], b.row[i]);
    edge(a, b, a.L, b.L, a.sk[0], b.sk[0]); edge(a, b, a.R, b.R, a.sk[2], b.sk[2]);
    if (a.e > 1.0 || b.e > 1.0) under(a, b); else if (a.e < -4) lid(a, b);
  }

  // a strip between two rows of [offset outwards, height above the road] profile points
  function strip(a, b, A, B, prof, col, lay, sa, sb, opt = {}) {
    for (let i = 0; i + 1 < prof.length; i++) {
      const [d0, h0] = prof[i], [d1, h1] = prof[i + 1], len = Math.hypot(d1 - d0, h1 - h0); if (len < 1e-4) continue;
      const f = opt.flip ? -1 : 1, no = -(h1 - h0) / len * f, ny = (d1 - d0) / len * f, nx = A.ox * no, nz = A.oz * no, base = opt.uv0 ?? 0;
      const mk = (o, E, d, h, sk, u) => hard.v(E.x + E.ox * d, o.p.y + (h > 0 && opt.taper ? h * opt.taper(o.s) : h), E.z + E.oz * d, nx, ny, nz, o.s, lay === 48 ? h : base + u, col, sk * (opt.ao?.[i] ?? 1), lay, opt.lay2 ?? lay, opt.mix ?? 0, opt.kerb && opt.kerb.includes(i) ? KERB : 0);
      const u0 = d0 + h0, u1 = u0 + len; hard.q(mk(a, A, d0, h0, sa, u0), mk(a, A, d1, h1, sa, u1), mk(b, B, d1, h1, sb, u1), mk(b, B, d0, h0, sb, u0));
    }
  }

  // Extend a few centimetres under the south edge to cover bends between samples.
  function crossing(o,E,sk,reach){
    const q=net.nearMain(E.x,E.z,r=>r===net.route[1]);
    const p=route.south.at((q.i+q.t)*2);
    const row=(x,y,z,l)=>road.r(x,y,z,0,1,0,l,o.s,1,1,1,1,sk,4);
    const dx=p.x+p.rx*(p.w/2-.09)-E.x,dz=p.z+p.rz*(p.w/2-.09)-E.z;
    const f=Math.min(1,reach/Math.hypot(dx,dz));
    return [row(E.x,o.p.y,E.z,0),row(E.x+dx*f,o.p.y+(p.y-.002-o.p.y)*f,E.z+dz*f,f)];
  }
  // Free ends on the left of the two decks. The rails at 8892 and
  // 12528 already turn into the link. The two lower roads have islands.
  function exposedEnd(a) {
    return a.rib.route === 1
      ? [1748,1848,1904,8942,9098,9286].includes(a.s)
      : a.rib.route === 2 && (a.s === 12298 || a.s === 12674);
  }

  // Replace the first 1.5 m within the existing footprint. The low toe
  // has a closed front. At full height every corner meets the next panel.
  function parapetEnd(a,b,A,B,sa,sb,profile,layer) {
    const run = 1.5, t = run / Math.hypot(B.x-A.x,B.z-A.z);
    const mix = (x,y) => x+(y-x)*t;
    const M = { x:mix(A.x,B.x), z:mix(A.z,B.z), ox:mix(A.ox,B.ox), oz:mix(A.oz,B.oz) };
    const m = { s:mix(a.s,b.s), p:{y:mix(a.p.y,b.p.y)} }, sm = mix(sa,sb);
    strip(m,b,M,B,profile,COL.conc,layer,sm,sb);
    const last = profile.length-1, height = profile[last-1][1];
    const toe = profile.map(([d,h]) => [d,h>0 ? .14*h/height : h]);
    // The same chipped paint as the kerbs, in short diagonal bands.
    const point = (tip,i,nx,ny,nz) => {
      const [d,h] = (tip?toe:profile)[i], E=tip?A:M;
      return hard.v(E.x+E.ox*d,(tip?a:m).p.y+h,E.z+E.oz*d,nx,ny,nz,
        (tip?0:run*3.2)+.25+1.1*d-.72*h,h+d,COL.white,tip?sa:sm,0,0,0,KERB);
    };
    for(let i=0;i<profile.length-1;i++){
      const [d,h]=profile[i], [D,H]=profile[i+1];
      const u=h-H, v=D-d, w=-v*(H-toe[i+1][1])/run;
      const len=Math.hypot(u,v,w);
      const p=(tip,j)=>point(tip,j,(A.ox*u+a.p.dx*w)/len,v/len,(A.oz*u+a.p.dz*w)/len);
      hard.q(p(true,i),p(true,i+1),p(false,i+1),p(false,i));
    }
    const front=i=>point(true,i,-a.p.dx,0,-a.p.dz);
    const anchor=front(last);
    for(let i=0;i<last-1;i++) hard.t(anchor,front(i),front(i+1));
  }

  // Between the backs of two rails the shoulder follows the deck.
  // Tuck it into the outer rail, without extending onto the slip lane.
  function pavedFork(a,b,A,B,sa,sb,id) {
    const row=(o,E,sk)=>{
      const q=net.near(E.x,E.z,r=>r.id===id);
      if(!q || q.side<=0 || q.e<.45) return;
      const dx=(q.x-E.x)/q.d, dz=(q.z-E.z)/q.d;
      const d=q.e-.18, x=E.x+dx*d, z=E.z+dz*d;
      const y=E.y-.024*d;
      const top=road.r(x,y,z,0,1,0,0,o.s,1,1,1,1,sk,4);
      const side=h=>hard.v(x,h,z,dx,0,dz,o.s,h,COL.wall,sk*.77);
      return [o.row[0],top,side(y),side(q.y-.3)];
    };
    const u=row(a,A,sa),v=row(b,B,sb);
    if(!u || !v)return false;
    road.q(u[0],u[1],v[1],v[0]);
    hard.q(u[2],u[3],v[3],v[2]);
    return true;
  }

  // At a merge the parapets stop before the two paved edges touch. Span
  // that wedge from the carriageway rows, including where the link changes
  // map id. Stop under the ramp asphalt, never on a street below the deck.
  function mergeShoulder(a,b,A,B,sa,sb){
    const row=(o,E,sk)=>{
      const q=net.near(E.x,E.z,slip);
      if(!q || q.e>3.5 || q.side<=0 || Math.abs(q.y-E.y)>.45)return;
      const [x,,z]=q.r.pts[q.i], [X,,Z]=q.r.pts[q.i+1];
      const alignment=((X-x)*o.p.dx+(Z-z)*o.p.dz)/Math.hypot(X-x,Z-z);
      if(alignment<.8)return;
      const d=Math.max(.12,q.e/alignment+.22);
      const y=E.y+(q.y-E.y)*smooth(0,5,q.e);
      const v=(l,h)=>road.r(E.x+E.ox*l,h,E.z+E.oz*l,0,1,0,0,o.s,1,1,1,1,sk,4);
      return [v(-.04,E.y-.004),v(d,y-.014)];
    };
    const u=row(a,A,sa),v=row(b,B,sb);
    if(u && v)road.q(u[0],u[1],v[1],v[0]);
  }
  // The kerb stops one panel before a side street. Carry the apron
  // across that panel too. Keep the first metre level for the wheels,
  // then blend the dusty shoulder into the lowered ground under the verge.
  function streetApron(a,b,A,B,sa,sb){
    const row=(o,E,sk)=>{
      const wide=net.onOther(E.x+E.ox*3,E.z+E.oz*3,T.height(E.x,E.z),null,.5,3);
      const end=(wide?3:1.3)+.31*Math.sin(o.s*3.87+E.x);
      // Tuck the last few centimetres under the kerb. Road and pavement
      // use different local coordinates and cannot share an end vertex.
      const along=E.k || E.mode!=='kerb' ? (o===a?-.03:.03) : 0;
      const x0=E.x+o.p.dx*along,z0=E.z+o.p.dz*along;
      // Use the same wear and dust on both sides of the break in slope.
      const asphalt=(d,y=o.p.y-.008)=>road.r(x0+E.ox*d,y,z0+E.oz*d,0,1,0,
        o.hw-(end-d)*(E.open<1?.2:1),o.s,o.hw,1,Math.max(0,d)/8,.5,sk,4);
      const outer=end+3,ground=net.floor(x0+E.ox*outer,z0+E.oz*outer);
      // At an underpass entrance the side street stays on the surface.
      // Start the rise on the wide apron, clear of the carriageway.
      const rise=E.mode==='sunk' && wide ?
        clamp(net.land(x0+E.ox*end,z0+E.oz*end)-o.p.y,0,.04*end) : 0;
      return [asphalt(-.06),asphalt(end,o.p.y-.008+rise),asphalt(outer,ground-.06)];
    };
    const u=row(a,A,sa),v=row(b,B,sb);
    road.q(u[0],u[1],v[1],v[0]);
    road.q(u[1],u[2],v[2],v[1]);
  }

  // The terrain grid is cut back for an underpass and lowered under
  // crossings. Where a tyre can reach that cut, grade the divider from
  // one carriageway to the other, beneath the asphalt and kerbs.
  function verge(a,b,A,B,sa,sb){
    if(!nearRamp && !localTurns.length)return;
    const distance=s=>{
      let d=Infinity;
      for(const t of localTurns){
        const {lo,hi}=t.north;
        d=Math.min(d,Math.max(lo-s,s-hi));
      }
      // At the lake ramp the retaining wall ends before the trench does.
      const lake=Math.abs(s-lakeRamp.s)-12;
      return Math.min(d,lake);
    };
    if(Math.min(distance(a.s),distance(b.s))>=18)return;
    // Continue the asphalt between the two halves of a paved slip lane.
    // Other dividers keep their existing grass behind the kerbs.
    const paved=localTurns.some(t=>t.type==='slip' && b.s>=t.north.lo-18 && a.s<=t.north.hi+18);
    const surface=paved ? road : hard;
    const row=(o,E,sk)=>{
      const q=net.nearMain(E.x,E.z,r=>r===net.route[1]);
      if(!q || q.side<=0 || q.e<10 || q.e>34 || Math.abs(q.y-o.p.y)>2.1)return;
      const p=route.south.at((q.i+q.t)*2);
      const dx=p.x+p.rx*p.w/2-E.x,dz=p.z+p.rz*p.w/2-E.z;
      const fade=smooth(8,18,distance(o.s));
      // At the underpass the upper street starts six metres out
      // from its lane. Meet it before the end of its paved apron.
      const ramp=nearRamp && Math.abs(o.s-lakeRamp.s)<30;
      return [0,.06,.25,.5,.75,1].map(t=>{
        const x=E.x+dx*t,z=E.z+dz*t;
        const rise=ramp?smooth(.04,.67,t):t;
        let y=o.p.y+(p.y-o.p.y)*rise-.024;
        if(fade)y+=Math.min(0,net.floor(x,z)-.12-y)*fade;
        if(paved)return road.r(x,y,z,0,1,0,t,o.s,1,1,1,1,sk,4);
        const grass=ramp ? .58 : .92;
        return hard.v(x,y,z,0,1,0,x,z,COL.turf,sk,LAY.dirt,LAY.grass,grass,0);
      });
    };
    const u=row(a,A,sa),v=row(b,B,sb);
    if(u && v)for(let i=1;i<u.length;i++)surface.q(u[i-1],u[i],v[i],v[i-1]);
  }

  function edge(a, b, A, B, sa, sb) {
    // The ends of two different edge types do not always meet on the
    // same cross-section. Carry a narrow lip under these joints.
    const shared=A.shared || B.shared;
    const atMedian=A.median || B.median;
    const join=A.mode!==B.mode || shared || (atMedian && (A.open || B.open));
    const closeWay=(A.beside || B.beside) && Math.max(a.e,b.e)<1.15 && Math.min(a.e,b.e)>-1;
    const turnEdge=A.sg>0 && localTurns.length && openingAt(a.rib.id,a.s+1,-3);
    function lip(width){
      const v=(o,E,sk,d)=>{
        const f=o===a?-.025:.025;
        // Stay on this side of the island. The lower lane has its own grade.
        let y=o.p.y-.023;
        if(d>0 && E.beside){
          const q=net.nearMain(E.x,E.z,r=>r.main===o.rib);
          if(q && q.e>0){
            d=Math.min(d,q.e+.02);
            y+=(q.y-o.p.y)*Math.min(1,d/q.e);
          }
        }
        return road.r(E.x+o.p.dx*f+E.ox*d,y,E.z+o.p.dz*f+E.oz*d,0,1,0,0,o.s,1,1,1,1,sk,4);
      };
      road.q(v(a,A,sa,-.04),v(a,A,sa,width),v(b,B,sb,width),v(b,B,sb,-.04));
    }
    const joint=join || closeWay || turnEdge;
    const guard=A.sg<0 && !a.rib.way && marirWall(a.rib.route,a.s);
    // The lower turn at Marir has its own retaining walls. A normal
    // footpath or the extended paving at a fork would roof over the ramp.
    if(!guard && A.sg<0 && A.x>20 && A.x<90 && A.z>-365 && A.z< -240){
      const cut=E=>net.near(E.x,E.z,tipu);
      const u=cut(A),v=cut(B);
      if([u,v].some(q=>q && q.e<6 && q.y< -4.72)){
        lip(Math.max(.2,Math.min(.8,(u?.e??6)-.32,(v?.e??6)-.32)));
        return;
      }
    }
    if(joint)lip(closeWay ? .52 : .85);
    // Carry the shoulder into the first pavement panel beyond the parapet.
    else if(A.sg<0 && !a.rib.way && marirWall(a.rib.route,a.s-2) && !guard)lip(.52);
    if (shared) return; // the way draws the rest of this strip
    if(A.sg===1 && a.rib.route===1)verge(a,b,A,B,sa,sb);
    if(A.sg===1 && localTurns.length){
      const turn=openingAt(a.rib.id,a.s+1,a.rib.route===1?0:-1) ||
        (!a.rib.way && betweenSlips(a.rib.id,a.s+1));
      // At a wide slip road the kerb stops one panel short of the crossing.
      // Continue the same slope across the exposed end of the pavement.
      const apron=!turn && a.rib.route===1 && A.mode==='kerb' && B.mode==='kerb' &&
        (A.k===0)!==(B.k===0) && openingAt(a.rib.id,a.s+1,-1)?.type==='slip';
      if(turn && a.rib.route!==1)return;
      if(turn || apron){
        const reach=apron ? (A.k ? A : B).room+.9 : Infinity;
        const [u,v]=crossing(a,A,sa,reach),[w,x]=crossing(b,B,sb,reach);
        road.q(u,v,x,w);
        return;
      }
    }
    if (A.mode === 'median' && B.mode === 'median') return median(a, b, A, B, sa, sb);
    // A kerb can become the side of a raised median as the two roads
    // draw level. Continue the kerb up to the first raised panel.
    const m = A.mode === 'median' || B.beside ? B.mode : A.mode;
    const joinsIsland=(E,s)=>E.median && A.sg>0 && (a.rib.route===1 ?
      raisedPanel(s) : raisedPanel(2*Math.round(E.q.i+E.q.t)-(E===B?2:0)));
    const ka=A.k || (B.k && m==='kerb' && joinsIsland(A,a.s-2) ? 1 : 0);
    const kb=B.k || (A.k && m==='kerb' && joinsIsland(B,b.s) ? 1 : 0);
    if (guard || m === 'raised') { // ramp or flyover: parapet, then a wall down to the land or the edge of the deck
      // beside a second way it starts flat behind the painted nose and rises in one line, and falls again before the merge
      const way = A.beside || B.beside ? net.ways.find(r => r.main === a.rib && a.s >= r.way.from - 2 && a.s <= r.way.to + 2)?.way : null, rise = way && (s => .02 + .98 * smooth(way.nose[0] + 5, way.nose[0] + 15, s) * (1 - smooth(way.nose[1] - 15, way.nose[1] - 5, s)));
      const forkRoad = A.sg < 0 && (a.rib.route === 2 && a.s >= 12294 && a.s < 12304 ? '5191351-0' : null);
      const paved = forkRoad && pavedFork(a,b,A,B,sa,sb,forkRoad);
      if(!guard && !paved && A.sg<0 && !way && (A.open || B.open))mergeShoulder(a,b,A,B,sa,sb);
      // A parapet stops one panel before a merge. Keep the paved
      // shoulder under its end, even where the ramp is already lower.
      const stop=[A,B].some(E=>net.onOther(E.x,E.z,E.y,a.rib,way ? -.4 : 1.75,1.6,way ? 'way' : null));
      if(!guard && (stop || Math.min(ka,kb)<.4)){
        if(!way && Math.max(a.e,b.e)<.9)streetApron(a,b,A,B,sa,sb);
        else if(!joint && !way && !paved)lip(.65);
        return;
      }
      // Once the lower lane drops away, the nose needs a continuous
      // kerb on the high side, even before the parapet reaches full height.
      const f = guard ? 1 : 0.2 + 0.8 * smooth(0.9, 1.7, Math.min(a.e, b.e));
      // Turn the rail across the open bank. A bike
      // sliding along the pavement would otherwise pass behind the rail.
      const wing = guard && a.rib.route===1;
      const nose=guard ? s=>clamp((wing ? guard[1]-s : Math.min(s-guard[0],guard[1]-s))/2,0,1) : rise && (s=>{
        const E=s===a.s?A:B;
        const lower=net.nearMain(E.x,E.z,r=>r.main===a.rib);
        return Math.max(rise(s),lower ? .16/f*smooth(.09,.13,E.y-lower.y) : 0);
      });
      const faiz = a.rib.route === 1 ? a.s >= 8660 && a.s < 9220 : a.rib.route === 2 && a.s >= 12340 && a.s < 12900;
      // A straight river wall keeps a falling bike from climbing the
      // sloping foot of the flyover barrier. The shop end is open.
      const profile = guard ? [[0,0],[.025,.9],[.33,.9],[.42,-.05]] :
        [[0,0],[.02,.24*f],[.14,.42*f],[.18,.92*f],[.42,.92*f],[.42,-.05]];
      if(wing && a.s===guard[0]){
        const end=d=>({x:A.x+A.ox*d,z:A.z+A.oz*d,ox:-a.p.dx,oz:-a.p.dz});
        // Start inside the parapet. Its return projects back over a bend in the road edge.
        const inset=.16, reach=10;
        for(const d of [inset,reach]){
          const sign=d===reach ? 1 : -1;
          const face=(u,h)=>hard.v(A.x+A.ox*d-u*a.p.dx,a.p.y+h,A.z+A.oz*d-u*a.p.dz,
            sign*A.ox,0,sign*A.oz,u,h,COL.conc,sa,LAY.concrete);
          hard.q(face(0,-.32),face(.32,-.32),face(.32,.9),face(0,.9));
        }
        strip(a,{...a,s:a.s+reach},end(inset),end(reach),[[0,-.32],[0,.9],[.32,.9],[.32,-.32]],COL.conc,LAY.concrete,sa,sa);
      }
      const layer = faiz ? 48 : way ? 45 : LAY.concrete;
      if (A.sg < 0 && exposedEnd(a)) parapetEnd(a,b,A,B,sa,sb,profile,layer);
      else strip(a,b,A,B,profile,rawal.dark(a.rib,a.s) ?? COL.conc,layer,sa,sb,{taper:nose});
      if (deckWall(hard,T,a,b,A,B,sa,sb)) return;
      const ga = T.height(A.x, A.z) - a.p.y - 0.4, gb = T.height(B.x, B.z) - b.p.y - 0.4, solid = rawal.full(a.rib, a.s) || Math.max(a.e, b.e) < 4.6, paint = solid && rawal.dark(a.rib, a.s) || COL.wall, da = solid ? ga : -1.55, db = solid ? gb : -1.55;
      const q = [[a, A, 0.42, -0.05, sa], [b, B, 0.42, -0.05, sb], [b, B, 0.42, db, sb], [a, A, 0.42, da, sa]].map(([o, E, d, h, sk]) => hard.v(E.x + E.ox * d, o.p.y + h, E.z + E.oz * d, E.ox, 0, E.oz, o.s, faiz ? (solid ? -h : h) : h + 8, paint, sk * (h < -1 ? 0.8 : 1),
        faiz ? (solid ? 49 : 48) : 0, 0, faiz && solid ? clamp((h-(o===a?ga:gb))/10,0,1) : 0));
      hard.q(...q); return;
    }
    if (m === 'sunk') {
      const P = a.rib.P, box = covered(P);
      if (box && b.s > box[0] && a.s < box[1]) { // the box at Committee Chowk has its own walls: end this one exactly at its face
        const [c0, c1] = box; if (a.s >= c0 && b.s <= c1) return; const s = a.s < c0 ? c0 : c1, t = (s - a.s) / (b.s - a.s), mid = (u, w) => u + (w - u) * t;
        const o = { ...a, s, e: mid(a.e, b.e), p: { ...P.at(s) } }, E = { ...A, x: mid(A.x, B.x), y: mid(A.y, B.y), z: mid(A.z, B.z), face: 1 }; if (Math.abs(b.s - s) < 0.05 || Math.abs(a.s - s) < 0.05) { if (a.s < c0) { B.face = 1; } else A.face = 1; } else return a.s < c0 ? edge(a, o, A, E, sa, sa + (sb - sa) * t) : edge(o, b, E, B, sa + (sb - sa) * t, sb);
      }
      // beside a second way the wall starts right behind the nose of the island, a metre above the street, and runs to the merge
      const way = A.beside || B.beside ? net.ways.find(r => r.main === a.rib && a.s >= r.way.from - 2 && a.s <= r.way.to + 2)?.way : null;
      if ([A,B].some(E=>net.onOther(E.x,E.z,E.y,a.rib,.38,1.45,way ? 'way' : null))) {
        // Continue the side street under the break in the coping.
        if(Math.min(a.e,b.e)>-1.5)streetApron(a,b,A,B,sa,sb);
        else if(!joint)lip(.85);
        return;
      }
      const ha = Math.max(0.2, T.height(A.x, A.z) + 0.16 - a.p.y), hb = Math.max(0.2, T.height(B.x, B.z) + 0.16 - b.p.y);
      // Start at kerb height and raise the parapet as the road descends.
      const end=way && (way.id==='committee-n' ? COMMITTEE_END : way.id==='committee-s' ? way.nose[1]+4 : way.nose[1]+1);
      const cap=(o,h)=>way ? h*(.12+.88*smooth(way.nose[0]-1,way.nose[0]+7,o.s)*(1-smooth(end-8,end,o.s))) : Math.min(h,.16+(Math.max(.2,-o.e+.16)+.74)*smooth(.30,1.15,-o.e));
      // The front of the Committee Chowk wall uses tile coordinates in metres.
      const tiled = a.p.z < -1140 && a.p.z > -1800;
      const v = (o, E, d, h, nx, ny, nz, c, sk, lay = tiled ? 40 : 0) => hard.v(E.x + E.ox * d, o.p.y + cap(o,h), E.z + E.oz * d, nx, ny, nz, o.s, lay === 40 ? cap(o,h) : h + d, c, sk, lay, lay, 0, 0);
      const wl = (h0, h1, c, k) => hard.q(v(a, A, 0, Math.min(h0, ha + 0.9), -A.ox, 0, -A.oz, c, Math.max(0.42, sa) * k), v(b, B, 0, Math.min(h0, hb + 0.9), -B.ox, 0, -B.oz, c, Math.max(0.42, sb) * k), v(b, B, 0, Math.min(h1, hb + 0.9), -B.ox, 0, -B.oz, c, Math.max(0.42, sb)), v(a, A, 0, Math.min(h1, ha + 0.9), -A.ox, 0, -A.oz, c, Math.max(0.42, sa)));
      if (tiled) wl(-0.1,40,COL.white,.82);
      else { wl(-0.1, 0.55, COL.wall, 0.7); wl(0.55, 1.5, COL.tile, 0.95); wl(1.5, 1.95, COL.band, 1); wl(1.95, 3.6, COL.tile, 1); wl(3.6, 40, COL.conc, 1); }
      const atop = (d0, h0, d1, h1, nx, ny, nz, lay, c) => hard.q(v(a, A, d0, ha + h0, nx, ny, nz, c, sa, lay), v(a, A, d1, ha + h1, nx, ny, nz, c, sa, lay), v(b, B, d1, hb + h1, nx, ny, nz, c, sb, lay), v(b, B, d0, hb + h0, nx, ny, nz, c, sb, lay));
      const w = Math.min(...[A,B].map(E=>(net.near(E.x,E.z,r=>!r.route)?.e??1)-.15),.85, A.gap / 2, B.gap / 2);
      if (tiled) { // a concrete coping on the tiles. Nothing stands over the lane edge
        atop(0, 1, .31, 1, 0, 1, 0, 0, COL.conc); atop(0, .9, 0, 1, -A.ox, 0, -A.oz, 0, COL.conc); atop(.31, .88, .31, 1, A.ox, 0, A.oz, 0, COL.conc);
        if (A.sg < 0) hanging(hard, a, b, A, sa, o => cap(o, ha + 1), a.rib.route === 1 ? 'north' : 'south');
        for (const [o, E, h, g] of [[a, A, ha, -1], [b, B, hb, 1]]) if (E.face) { const f = (d, y) => hard.v(E.x + E.ox * d, o.p.y + cap(o, y), E.z + E.oz * d, o.p.dx * g, 0, o.p.dz * g, d, y, COL.conc, .8, 0, 0, 0, 0); hard.q(f(0, -.1), f(.31, -.1), f(.31, h + 1), f(0, h + 1)); }
      } else atop(0, 0.9, 0.25, 0.9, 0, 1, 0, 0, COL.conc);
      // Close the exposed end and the back beside the lower service lane.
      if (!A.wall && -a.e < 1.15) {
        const end=(d,h)=>v(a,A,d,h,-a.p.dx,0,-a.p.dz,COL.conc,sa);
        hard.q(end(0,-.1),end(.25,-.1),end(.25,ha+.9),end(0,ha+.9));
      }
      if (tiled && -b.e < 1.15) { // the far end too: where a side road opens, the wall stops, and there it was hollow
        const f = (d, h) => hard.v(B.x + B.ox * d, b.p.y + cap(b, h), B.z + B.oz * d, b.p.dx, 0, b.p.dz, d, h, COL.conc, Math.max(.6, sb), 0, 0, 0, 0);
        hard.q(f(0, -.1), f(0, hb + 1), f(.31, hb + 1), f(.31, -.1));
      }
      B.wall=true;
      atop(.25,.9,.25,-1.65,A.ox,0,A.oz,0,COL.conc);
      if(!way && w>.4 && Math.min(-a.e,-b.e)>1.15)atop(.25,0,w,0,0,1,0,LAY.paver,COL.paver);
      return;
    }
    // plain street edge: kerb, pavement
    if (ka <= 0 || kb <= 0) return streetApron(a,b,A,B,sa,sb);
    // A narrowing lane still needs room for the upright face. The
    // clearance check uses the larger width of each two-metre section.
    const toe=(o,E)=>{
      if(E.toe!==undefined)return E.toe;
      const q=net.nearMain(E.x,E.z,r=>r===o.rib);
      E.toe=q && q.e<-.09 ? Math.min(.21,-q.e-.035) : .03;
      return E.toe;
    };
    const side = a.rib.id;
    const ma = A.sg < 0 ? shopMetres(side,a.s) : -1;
    const mb = A.sg < 0 ? shopMetres(side,b.s) : -1;
    const fa = apron(ma), fb = apron(mb);
    const ta=toe(a,A)*(1-fa),tb=toe(b,B)*(1-fb);
    // Waris Khan. Dust hides much of the old yellow and black paint.
    // The wall and the station entrance have plain concrete beyond it.
    // Saddar, t001–008 and t019–051. Keep the paving at the Mall
    // under dust and the paving at Bank Road clear. The shop fronts
    // have worn concrete. The flat parking bay keeps its own surface.
    const mall = ma >= 0 && ma < 216;
    const saddarWalk = ma >= 344 && ma < 900;
    const concreteWalk = saddarWalk || ma >= 3450 && ma < 3876;
    const grit = mall ? .36 : saddarWalk ? .34 : concreteWalk ? .42 : 0;
    const cover = f => grit + (1-grit)*f;
    const outside = ma >= 3456 && ma < 3498 ? .26 : A.sg < 0 ? a.paint?.outside : a.paint?.middle;
    const h = (o,k) => (A.sg < 0 ? walkRise(side,o.s) : .165) * smooth(0,1,k);
    const wa = A.room ?? 1.6, wb = B.room ?? 1.6, HA = h(a,ka), HB = h(b,kb);
    const mk = (o, E, d, y, nx, ny, nz, lay, c, sk, f = 0, l2 = lay, mx = 0) => hard.v(E.x + E.ox * d, o.p.y + y, E.z + E.oz * d, nx, ny, nz, o.s, d + y, c, sk, lay, l2, f===KERB ? outside ?? 0 : mx, f);
    if (fa===1 && fb===1) {
      // Asphalt and dirt round their positions on different grids. Tuck
      // the inside edge 2 cm under the asphalt to close the join for tyres.
      // The sloping ends have a split at 24 cm. Extend under that split too.
      const dirt=(o,E,d,sk)=>{
        const sign=o===a ? -1 : 1;
        const station=o===a ? ma : mb;
        const along=apron(station+sign*2)<1 ? sign*.02 : 0;
        return hard.v(E.x+E.ox*d+o.p.dx*along, o.p.y-(along || d<0 ? .003 : 0),
          E.z+E.oz*d+o.p.dz*along, 0,1,0,o.s,d,COL.dust,sk,LAY.dirt,LAY.dirt,0,station>=2000 ? SHOP_TAR : dustAt(station));
      };
      hard.q(dirt(a,A,-.02,sa),dirt(a,A,wa,sa*.95),dirt(b,B,wb,sb*.95),dirt(b,B,-.02,sb));
    } else {
      hard.q(mk(a, A, 0, -0.04, -A.ox, 0, -A.oz, 0, COL.kerb, sa * 0.8, KERB), mk(a, A, ta, HA, -A.ox, 0.3, -A.oz, 0, COL.kerb, sa, KERB), mk(b, B, tb, HB, -B.ox, 0.3, -B.oz, 0, COL.kerb, sb, KERB), mk(b, B, 0, -0.04, -B.ox, 0, -B.oz, 0, COL.kerb, sb * 0.8, KERB));
      hard.q(mk(a, A, ta, HA, 0, 1, 0, 0, COL.kerb, sa, KERB), mk(a, A, 0.24, HA, 0, 1, 0, 0, COL.kerb, sa, KERB), mk(b, B, 0.24, HB, 0, 1, 0, 0, COL.kerb, sb, KERB), mk(b, B, tb, HB, 0, 1, 0, 0, COL.kerb, sb, KERB));
      // Keep the same outline and blend the concrete into patches of grit.
      const walk=(o,E,d,y,sk,f)=>concreteWalk
        ? mk(o,E,d,y,0,1,0,LAY.concrete,COL.conc,sk,WARIS_WALK,LAY.dirt,cover(f))
        : mk(o,E,d,y,0,1,0,LAY.paver,COL.paver,sk,dustAt(o===a ? ma : mb),LAY.dirt,cover(f));
      hard.q(walk(a,A,.24,HA,sa,fa),walk(a,A,wa,HA,sa*.95,fa),walk(b,B,wb,HB,sb*.95,fb),walk(b,B,.24,HB,sb,fb));
    }
    // Behind a wide divider pavement the lowered grid may still
    // be well below the paving. Bury the end of the bank in that grid.
    // The paving stops in a straight line. Use the existing sloping
    // strip for loose gravel, with the same grain as the ground behind it.
    const gravel=A.sg<0 && (rampField(A.x,A.z) || greenRoad(A.x,A.z));
    const shoulder=(o,E,w,h,sk,outer)=>{
      const wide=E.sg>0 && E.gap>=10 && E.gap<32 && !o.rib.way;
      let d=outer ? w+(wide?2.8:.9) : w;
      const shop = fa===1 && fb===1 && ma>=924;
      // The four-metre terrain grid dips under the road. Behind these
      // raised walks carry the slope out to firm ground on the next row.
      const m=o===a ? ma : mb;
      const fill=side==='north' && (m>=1300 && m<=1370 || m>=1430 && m<=1460 ||
        m>=1840 && m<=1870 || m>=3570 && m<=3700);
      if ((shop || fill) && outer) {
        // Use this same pair of triangles up to the steps. Stop before
        // any side street so its own asphalt stays clear.
        const limit = shop ? Math.min(7,11.5-o.hw) : 6.5;
        for (let k=d+.5; k<=limit; k+=.5) {
          const u=E.x+E.ox*k, v=E.z+E.oz*k;
          if (net.onOther(u,v,o.p.y,o.rib,.65) || net.town?.outside(u,v,o.p.y)<.65) break;
          d=k;
        }
      }
      if (shop) return hard.v(E.x+E.ox*d,o.p.y-(outer ? .005 : 0),E.z+E.oz*d,
        0,1,0,o.s,d,COL.dust,sk*(outer ? .9 : .95),LAY.dirt,LAY.dirt,0,ma>=2000 ? SHOP_TAR : dustAt(ma));
      const x=E.x+E.ox*d,z=E.z+E.oz*d;
      let y=h;
      if(outer){
        const ground=wide ? net.floor(x,z)-.08 : net.land(E.x+E.ox*(w+.3),E.z+E.oz*(w+.3))+.03;
        y=Math.min(h,ground-o.p.y)-.02;
        if (fill && d>w+.9) y=Math.min(y,net.land(x,z)-o.p.y-.01);
      }
      if(gravel)return hard.v(x,o.p.y+y,z,0,1,0,x,z,outer?COL.turf:COL.dust,sk*.95,LAY.dirt,LAY.grass,outer ? .76 : 0);
      if (concreteWalk) return mk(o,E,d,y,0,1,0,LAY.concrete,COL.conc,sk*(outer ? .9 : .95),
        WARIS_WALK,LAY.dirt,outer ? 1 : cover(o===a ? fa : fb));
      return mk(o,E,d,y,0,1,0,LAY.paver,COL.dust,sk*(outer ? .9 : .95),dustAt(o===a ? ma : mb),LAY.dirt,outer?1:cover(o===a?fa:fb));
    };
    hard.q(shoulder(a,A,wa,HA,sa,false),shoulder(a,A,wa,HA,sa,true),shoulder(b,B,wb,HB,sb,true),shoulder(b,B,wb,HB,sb,false));
  }

  function median(a, b, A, B, sa, sb) {
    if(a.rib.route!==1)return;
    // Keep a continuous deck under the two kerb toes over the Leh.
    // There is no earth to close the seam between the kerb and the road.
    if(a.s>=1582 && a.s<1666){
      const deck=(o,E,k)=>road.r(E.x+(E.far[0]-E.x)*k,o.p.y-.018,
        E.z+(E.far[2]-E.z)*k,0,1,0,k,o.s,1,1,1,1,.6,4);
      road.q(deck(a,A,-.03),deck(a,A,1.03),deck(b,B,1.03),deck(b,B,-.03));
    }
    // Where the island stops, cover the entire gap with plain, unmarked asphalt.
    if(!raisedPanel(a.s)){
      // Beside the lane to Park Road the asphalt ends after four metres: beyond it the ramp rises.
      const reach=a.s>=12206&&a.s<12226 ? E=>Math.min(1,4/E.gap) : ()=>1;
      const fill=(o,E,k,sk,t=k*reach(E))=>road.r(E.x+(E.far[0]-E.x)*t,o.p.y+(reach(E)<1 ? -.18*k : E.dy*t)-.012,E.z+(E.far[2]-E.z)*t,0,1,0,t,o.s,1,1,1,1,sk,4);
      road.q(fill(a,A,0,sa),fill(a,A,1,sa),fill(b,B,1,sb),fill(b,B,0,sb));
      return;
    }
    const HA=.20,HB=.20,first=hard.count;
    const saddar=a.s>=250 && a.s<560, city=a.s<GREEN;
    const v = (o, x, y, z, nx, ny, nz, c, sk, u, w, lay, f = 0, l2 = lay, mx = 0) => hard.v(x, y, z, nx, ny, nz, u, w, c, sk, lay, l2, mx, f);
    const mid=(o,E,t,h)=>[E.x+(E.far[0]-E.x)*t,o.p.y+E.dy*t+h,E.z+(E.far[2]-E.z)*t];
    // Build both painted edges together for each metre of the station kerb.
    const parts=saddar?2:1;
    for(let j=0;j<parts;j++){
      const paint=saddar ? (j ? [.095,.087,.079] : [1,.69,.065]) : COL.kerb;
      for(const sign of [1,-1]){
        const block=(t,d,h,top)=>{
          const start=mid(a,A,sign>0?d/A.gap:1-d/A.gap,h);
          const end=mid(b,B,sign>0?d/B.gap:1-d/B.gap,h);
          const x=A.ox+t*(B.ox-A.ox), z=A.oz+t*(B.oz-A.oz);
          return v(a,...start.map((p,i)=>p+t*(end[i]-p)),
            top?0:-sign*x,top?1:0,top?0:-sign*z,paint,sa+t*(sb-sa),a.s+t*(b.s-a.s),d+h,LAY.concrete,KERB,LAY.concrete,a.paint.middle);
        };
        const lo=j/parts,hi=(j+1)/parts;
        for(const [d,h,r,top] of [[.025,-.04,.05,false],[.05,.2,.25,true]])
          hard.q(block(lo,d,h,top),block(lo,r,.2,top),block(hi,r,.2,top),block(hi,d,h,top));
      }
    }
    for(const [o,E,sign,sk] of [[a,A,-1,sa],[b,B,1,sb]]){
      if(raisedPanel(a.s+sign*2))continue;
      // Rounded black-and-yellow noses at the ends of the planted island.
      const radius=Math.min(.55,(E.gap-.10)/2);
      const cap=(i,h,top)=>{
        const angle=Math.PI*i/10,t=.5-(.5-.05/E.gap)*Math.cos(angle);
        const [x,y,z]=mid(o,E,t,h),u=sign*Math.sin(angle),w=-Math.cos(angle);
        return v(o,x+u*radius*o.p.dx,y,z+u*radius*o.p.dz,top?0:u*o.p.dx+w*E.ox,
          top?1:0,top?0:u*o.p.dz+w*E.oz,COL.kerb,sk,E.gap*t,h,0,KERB,0,a.paint.middle);
      };
      const centre=v(o,...mid(o,E,.5,.20),0,1,0,COL.kerb,sk,E.gap/2,.2,0,KERB,0,a.paint.middle);
      for(let i=0;i<10;i++){
        hard.q(cap(i,-.04),cap(i+1,-.04),cap(i+1,.20),cap(i,.20));
        hard.t(centre,cap(i,.20,true),cap(i+1,.20,true));
      }
    }
    const cutting = covered(route.north) && a.p.kind === 'underpass' && a.e < .6; // Committee Chowk: a strip of grey dusty earth with bushes between the two ways, like the land in the city
    const soil = !city && a.e < 1 && a.e > -1 && A.gap > 1.6;
    const bed=city ? stripAt(a.s) : null;
    const surface=saddar ? [.76,.82,.91] : cutting ? COL.land : city ? [.55,.52,.47] : soil ? a.s>11850 && a.s<12260 ? COL.soil : COL.turf : COL.conc; // red chips of bark before Rawal Chowk, grass elsewhere
    const layer=saddar ? LAY.paver : soil || cutting ? LAY.dirt : LAY.concrete;
    const blend=cutting ? LAY.grass : city && !saddar ? LAY.dirt : soil ? LAY.grass : layer;
    // Leave the two concrete strips in order even on the 76 cm Club Road island.
    const topRow=gap=>{
      const edge=(city?.25:.24)/gap, inner=bed ? Math.min(.3,Math.max(edge+.01,groundOf(bed)[1]/gap)) : Math.max(.3,edge+.03);
      return [edge,inner,1-inner,1-edge];
    };
    const ts=topRow(A.gap),tb=topRow(B.gap);
    for (let i = 0; i < 3; i++) {
      const f = (o,E,j,H,tt,sk) => {
        const h=soil && (j===1 || j===2) ? .05 : city ? 0 : -.01;
        const p=mid(o,E,tt[j],H+h);
        const mix=cutting ? .16+.14*Math.sin(o.s*.31+j*1.7) : city && !saddar ? .19+.16*Math.sin(o.s*.64+j*2) : soil ? .72 : 0;
        // Keep a concrete lip on each side of the planted earth.
        if(bed && i===1){
          const tone=.36+.065*Math.sin(o.s*.76+j*2);
          const grass=groundOf(bed)[0]; // thin or thick, never the same for long
          return v(o,...p,0,1,0,[tone*(1.78-grass*.75),tone*(1.40-grass*.2),tone*(1.02-grass*.2)],sk,p[0],p[2],LAY.dirt,0,LAY.grass,clamp(grass+.12*Math.sin(o.s*.47+j*2.1),0,1));
        }
        return v(o,...p,0,1,0,surface,sk,p[0],p[2],layer,0,blend,mix);
      };
      hard.q(f(a, A, i, HA, ts, sa), f(a, A, i + 1, HA, ts, sa), f(b, B, i + 1, HB, tb, sb), f(b, B, i, HB, tb, sb));
    }
    net.inspectMedian?.(a.s,first,hard.count,A.gap);
    // things standing on the median
    const start=mid(a,A,.5,HA),end=mid(b,B,.5,HB);
    const step = Math.round(a.s / 2), [mx,my,mz]=start.map((v,i)=>(v+end[i])/2), rot = Math.atan2(a.p.dx, a.p.dz), clear = A.k > 0.9 && B.k > 0.9 && A.gap > 1.0;
    if(lidAt(a)||lidAt(b))return; // no plants in the dark strip between the two boxes
    if(localTurns.length && openingAt('north',a.s+1,-2.6))return;
    // the plants of the strip: each one is tested on its own against piers, stairs, posts and the lanes
    if(bed && A.gap>1.2 && Math.abs(A.dy)<.5 && !localTurns.some(t=>t.type==='opening' && Math.abs(t.north.lo-a.s-6)<=2)){
      const post=step%medianAt(a.s+1).lamps===medianAt(a.s+1).lamps-8, k=(sa+sb)/2;
      plantStrip({s:a.s,gap:Math.min(A.gap,B.gap),rot,
        at:(u,t)=>[mx+u*a.p.dx+t*A.ox,my,mz+u*a.p.dz+t*A.oz],
        free(x,z,r){
          if(post && Math.hypot(x-mx,z-mz)<r+.45)return false;
          const q=net.near(x,z);
          return !(q && q.e<r+.12) && !net.footings.some(([l,R,t,b])=>x>l-r-.12&&x<R+r+.12&&z>t-r-.12&&z<b+r+.12);
        },
        put:(...p)=>slots.green.push(...p),
        stem(x,y,z,h,r,c){
          const col=[(c>>16&255)/255,(c>>8&255)/255,(c&255)/255],n=r<.03?3:4,ring=[];
          for(let i=0;i<=n;i++){const w=i/n*6.2832,u=Math.cos(w),q=Math.sin(w);ring.push([0,1].map(j=>hard.v(x+u*r*(1-j*.35),y-.03+j*h,z+q*r*(1-j*.35),u,.1,q,i*.1,j*h,col,k*(.7+j*.2))));}
          for(let i=0;i<n;i++)hard.q(ring[i][0],ring[i+1][0],ring[i+1][1],ring[i][1]);
        }});
    }
    // Test the whole four-metre panel, including leaves and both ends.
    if (clear && Math.min(A.gap,B.gap)>1.65 && Math.abs(A.dy)<.32 && Math.abs(B.dy)<.32 && Math.abs(a.p.k)<.035) {
      for(const u of [-2.1,-1,0,1,2.1]){
        const x=mx+u*a.p.dx,z=mz+u*a.p.dz,q=net.near(x,z);
        if(q && q.e<.82)return;
        if(net.footings.some(([l,r,t,b])=>x>l-1&&x<r+1&&z>t-1&&z<b+1))return;
      }
      const met = net.metroNear(mx, mz), tight = met.d < 2.6;
      // Reserve one bay for a turn board, never share it with a planter or fence.
      const turn=localTurns.find(t=>t.type==='opening' && t.north.lo-a.s===6);
      if(turn){
        turnSign(hard,a.p,mx,my,mz,(sa+sb)/2);
        return;
      }
      if(localTurns.some(t=>t.type==='opening' && Math.abs(t.north.lo-a.s-6)<=2))return;
      // A lamp or planter occupies its own bay.
      const style=medianAt(a.s+1);
      const lamp=step%style.lamps===style.lamps-8 && met.d>12;
      if(style.fence && step%2===0 && step%15!==7 && step%5!==2)
        slots.fence.push(mx,my,mz,rot,tight?1:0);
      if(lamp)slots.lamp.push(mx,my,mz,rot,0);
      // Six metres between pots at Saddar. Keep the lake spacing.
      const potBay=saddar ? step%3===2 : step%10===2;
      if (style.planter && potBay && step%style.lamps!==style.lamps-8 && A.gap > 2.4 && !tight)
        slots.planter.push(mx, my, mz, rot, 0);
    }
  }

  /** the street above the underpass at Committee Chowk, drawn as one piece: landmarks/underpass/shell.js */
  function lid(a, b) {
    const P = a.rib.P, c = covered(P); if (!c || a.s > c[0] || b.s <= c[0]) return;
    shell({ hard, road, P, T, gap: s => { const p = P.at(s), q = net.near(p.x + p.rx * p.w / 2, p.z + p.rz * p.w / 2, r => r.route && !r.way && r !== a.rib); return q ? q.e : 4.3; }, middle: s => { const p = P.at(s), q = net.near(p.x + p.rx * p.w / 2, p.z + p.rz * p.w / 2, r => r.route && !r.way && r !== a.rib), y = T.height(p.x, p.z); return q ? (y + T.height(q.x, q.z)) / 2 : y; }, street: s => { const p = P.at(s), x = p.x - p.rx * p.w / 2, z = p.z - p.rz * p.w / 2, q = net.nearMain(x, z, r => r.main === a.rib); return q && q.e < 4 ? { l: -p.w / 2 - q.e - .06, y: q.y - .012 } : null; } });
  }
  /** underside of a raised road, and the piers that hold it */
  function under(a, b) {
    // The underside extends to the outside of each parapet. Cover its
    // exposed upper rim where the parapet ends or the median widens.
    if(Math.max(a.e,b.e)>=4.6 || rawal.full(a.rib,a.s))for(const side of [-1,1]){
      const edge=(o,d)=>hard.v(o.p.x+o.p.rx*(o.hw+d)*side,o.p.y-.042,
        o.p.z+o.p.rz*(o.hw+d)*side,0,1,0,o.s,d,COL.conc,.75,LAY.concrete)
      hard.q(edge(a,-.02),edge(a,.42),edge(b,.42),edge(b,-.02))
    }
    if (underside(hard,net,T,a,b)) return;
    if (rawal.full(a.rib, a.s)) return; rawal.rampEnd({ hard, T, sky }, a, b);
    if (Math.max(a.e, b.e) < 4.6) return; const w = a.hw + 0.42, v = (o, l, h, nx, ny, nz) => hard.v(o.p.x + o.p.rx * l, o.p.y + h, o.p.z + o.p.rz * l, nx, ny, nz, o.s, l, COL.under, 0.5, 0, 0, 0, 0);
    hard.q(v(a, -w, -1.55, 0, -1, 0), v(a, w, -1.55, 0, -1, 0), v(b, w, -1.55, 0, -1, 0), v(b, -w, -1.55, 0, -1, 0));
    if (Math.round(a.s / 2) % 13 !== 0) return;
    for (const d of [0, 2, -2, 4, -4]) { const P = a.rib.P, p = P.at(a.s + d), g = T.height(p.x, p.z); if (net.onOther(p.x, p.z, g, a.rib, 1.2)) continue;
      box(p.x, g - 0.3, p.z, p.y - 2.5, 1.0, 1.7, p, COL.wall); box(p.x, p.y - 2.6, p.z, p.y - 1.5, 0.9, a.hw * 0.86, p, COL.wall); break; }
  }
  function box(x, y0, z, y1, hl, hw, p, c) {
    const C = (l, w, y) => [x + p.dx * l + p.rx * w, y, z + p.dz * l + p.rz * w], sk = sky(x, y0, z) * 0.7 + 0.1;
    const f = (pts, nx, ny, nz) => hard.q(...pts.map(([l, w, y]) => hard.v(...C(l, w, y), nx, ny, nz, l + w, y, c, y === y0 ? sk * 0.7 : sk, 0, 0, 0, 0)));
    for (const s of [-1, 1]) { f([[s * hl, -hw, y0], [s * hl, hw, y0], [s * hl, hw, y1], [s * hl, -hw, y1]], p.dx * s, 0, p.dz * s); f([[-hl, s * hw, y0], [hl, s * hw, y0], [hl, s * hw, y1], [-hl, s * hw, y1]], p.rx * s, 0, p.rz * s); }
    f([[-hl, -hw, y0], [hl, -hw, y0], [hl, hw, y0], [-hl, hw, y0]], 0, -1, 0);
  }

  const r0 = e => e.r;
  // The second crossing is a covered drain. Continue the walks and the
  // parallel service roads over its lid, with no flyover wall above it.
  if (inside(...drain.pts[0])) {
    const [[x,z],[u,v]] = drain.pts, length = Math.hypot(u-x,v-z);
    const p = (s,d,h,n) => hard.v(x+(s*(u-x)-d*(v-z))/length,h,z+(s*(v-z)+d*(u-x))/length,
      n ? 0 : Math.sign(d)*(v-z)/length,n,n ? 0 : Math.sign(d)*(x-u)/length,s,d+h,COL.conc,.7,LAY.concrete);
    const lid = (h,n,w) => hard.q(p(-14,-w,h,n),p(length+14,-w,h,n),p(length+14,w,h,n),p(-14,w,h,n));
    lid(-4.83,1,14);
    lid(-5.25,-1,6);
    for(const d of [-6,6]) hard.q(p(0,d,-5.25,0),p(length,d,-5.25,0),
      p(length,d,waterLevel-2,0),p(0,d,waterLevel-2,0));
  }
  // ---------- side roads ----------
  let order = 0;
  const alongStreet = r => {
    if (r.route) return; const p = r.pts; let prev = null; order = (order + 1) % 5;
    const lift = 0.055 - 0.004 * order - (r.cls === 'uturn' ? 0.03 : 0);
    for (let i = 0; i < p.length; i++) {
      const c = p[i]; if (!inside(c[0], c[2])) { if (prev && prev.in && !(prev.town && onTown(r, c))) { slab(prev, sect(r, i, lift)); } prev = null; continue; }
      const e = sect(r, i, lift); e.in = true; e.town = onTown(r, c); if (prev && !(e.town && prev.town)) slab(prev, e); prev = e;
    }
  };
  for (const r of net.ribs) alongStreet(r);
  /** the town has its own asphalt here (src/town/ground.js) */
  function onTown(r, c) {
    if (!net.town || r.cls === 'uturn') return false;
    // The last panel of this side road crosses the Commercial Market
    // median. The town now paves the whole turn, including the middle
    // where neither carriageway centre line is close.
    if (r.id === '304777481-0' && c[0] <= 521.28 && net.town.cells.get('2_-20')?.divider) return true;
    // The old blind road at T2 Plaza ends inside the shop arcade.
    // Stop its last panels behind the wall. Keep the road outside.
    if (r.id === '510522218-0' && net.town.cells.get('3_-21')?.arcade != null &&
        net.town.outside(c[0],c[2]) < 8) return true;
    return net.town.line(c[0], c[2]) < 1.2;
  }
  function sect(r, i, lift) {
    const p = r.pts, c = p[i];
    let q0 = p[Math.max(0,i-1)], q1 = p[Math.min(p.length-1,i+1)], mate;
    // A ramp may change map id at a bend. Use both neighbours on each
    // side of the cut so the two end rows and the outer rail coincide.
    if((i===0 || i===p.length-1) && slip(r) && (tipu(r) || c[1]-T.height(c[0],c[2])>1.5)){
      const next=net.near(c[0],c[2],v=>{
        if(v===r || v.cls!==r.cls || v.hw!==r.hw || !slip(v))return false;
        const end=i===0?v.pts.at(-1):v.pts[0];
        return end[0]===c[0] && end[1]===c[1] && end[2]===c[2];
      })?.r;
      if(next){
        const a=i===0?next.pts.at(-2):q0, b=i===0?q1:next.pts[1];
        const u=c[0]-a[0],v=c[2]-a[2],w=b[0]-c[0],h=b[2]-c[2];
        if(u*w+v*h>.8*Math.hypot(u,v)*Math.hypot(w,h)){
          q0=a; q1=b; mate=next;
        }
      }
    }
    const L = Math.hypot(q1[0] - q0[0], q1[2] - q0[2]) || 1, dx = (q1[0] - q0[0]) / L, dz = (q1[2] - q0[2]) / L, rx = -dz, rz = dx, hw = r.hw;
    // An old side road can be over a metre above the newer Islamabad
    // survey. Let ordinary streets at the foot of a ramp follow its
    // surface instead of starting a bridge across the mouth.
    const e = c[1] - T.height(c[0], c[2]);
    const meetsRamp = Math.abs(e) > 1 && r.kind === 'road' && net.town?.layered &&
      net.town.near(c[0],c[2]).some(q => q.S.pack === 'isb' && !q.S.level &&
        q.e < 4 && Math.abs(q.y-c[1]) < 1.5);
    const high = Math.abs(e) > 1.0 && r.cls !== 'uturn' && !meetsRamp, lats = [-hw, -hw * 0.45, hw * 0.45, hw], ys = [], out = { r, i, c, dx, dz, rx, rz, hw, high, e, mate, s: r.s[i] };
    const mid = net.nearMain(c[0], c[2]);
    out.row = lats.map(l => {
      let x = c[0] + rx * l, z = c[2] + rz * l, y; { const q = net.nearMain(x, z); if (q && q.e < 0.02 && mid && mid.e > 0 && c[1] - q.y > 0.12) { const m = Math.hypot(c[0] - q.x, c[2] - q.z) || 1, d = q.hw + 0.03; x = q.x + (c[0] - q.x) / m * d; z = q.z + (c[2] - q.z) / m * d; } }
      if (r.cls === 'uturn') y = c[1] + .05 * (1 - (l / hw) ** 2); else if (high || tipu(r) || rawal.isLane(r) && e < -.03) y = c[1];
      else { y = net.land(x, z) + lift - (rawal.isLane(r) ? .06 : 0); const q = net.nearMain(x, z); if (q && Math.abs(q.y - T.height(q.x, q.z)) < 1.3) y = q.y - 0.012 + (y - q.y + 0.012) * smooth(0.0, 5.5, q.e); }
      // Bring the entire join to the crowned surface, including the U-turn.
      const join=net.nearMain(x, z);
      if(join && join.e<5 && Math.abs(join.y-c[1])<1.5 && (!tipu(r) || e>-.08)){
        const cross=Math.min(1,join.d/join.hw);
        // The main crown is flat between its two inner vertices. Keep the
        // crossing sheet below the paint there, with no step at the kerb.
        const crown=join.y+.05*(1-Math.max(1/9,cross*cross))
          -.012*(1-smooth(.65,1,cross));
        const blend=(1-smooth(0,r.cls==='uturn'?1:5,join.e))*(1-smooth(.9,1.5,Math.abs(join.y-c[1])));
        // Let the ramp descend on its own grade once it leaves the bridge.
        const ramp=join.y-T.height(join.x,join.z)>.85 && !r.route && join.side<0;
        const grade=ramp && Math.abs(join.y-c[1])<1.1;
        if(grade && !high)y=c[1];
        const weight=grade ? 1-smooth(.7,5,join.e) : blend;
        // Leave the crossing under the main surface, including the
        // flat centre of the crown, and meet it at the outer edge.
        const inset=.003+.024*(1-smooth(-.45,0,join.e))
        y+=(crown-inset-y)*weight;
      }
      // Between two kerbs a crossing follows the asphalt across the gap.
      // Terrain here can stand above both roads and leave a step at each edge.
      if(join?.side>0 && join.e>0 && join.e<7 && r.cls!=='uturn' && !rawal.isLane(r) && Math.abs(join.y-c[1])<.9){
        const far=net.nearMain(x,z,k=>k!==join.r);
        if(far?.side>0 && join.e+far.e<14 && Math.abs(far.y-join.y)<.7)
          y=join.y+(far.y-join.y)*join.e/(join.e+far.e)-.003;
      }
      // Keep the crossing flush with the flat start of the Tipu descent.
      // A normal side street stands above the ramp on the raised verge.
      if(r.id==='519696644-4'){
        const atRamp=1-smooth(4,10,Math.abs(x-81));
        y+=((c[1]-.004)-y)*atRamp;
      }
      // At Chandni the first side-road panel used to break through the
      // crossing as a separate pale slab. Keep it below the island apron.
      if(r.id==='230839743-0'){
        const way=net.near(x,z,r=>r.way?.id==='chandni-n');
        if(way && way.e<4)y=Math.min(y,way.y-.045*(1-smooth(3,4,way.e)));
      }
      // Keep the outer edge of the long lake slip lane under the main crown.
      if (r.id.startsWith?.("lake-844101753-") && join && join.e < 3.8 && Math.abs(y-join.y)<1.5) y=Math.min(y,join.y-.015);
      if(localTurns.length && join?.side>0 && Math.abs(join.y-y)<1.5)y=underTurn(x,z,y,1.5,.018);
      const distance=join && Math.abs(y-join.y)<1.5 ? clamp(join.e/8,0,1) : 1;
      if (net.town && r.id === '304777481-0' && x < 544) {
        const h = net.town.height(x,z);
        if (h != null) y += (h-.05-y)*(1-smooth(539,544,x));
      }
      if (net.town && !high && r.cls !== 'uturn') { const e = net.town.outside(x, z); if (e < 4) { const h = net.town.height(x, z); if (Math.abs(h - y) < 1.5) y += (h - .015 - y) * (1 - smooth(0, 4, e)); } } // an old side road ends just below a town street
      ys.push(y); const sk = sky(x, y, z); return road.r(x, y, z, 0, 1, 0, l, r.s[i], hw, r.lanes ?? 1, distance, .5, sk, r.cls === 'uturn' ? 2 : /primary|secondary|trunk|tertiary/.test(r.cls) ? 3 : 4);
    });
    // At Faizabad the ramp merges from the
    // left. Start the shoulder between the two walls before they end.
    const mouth=mouths[r.id], faizabadJoin=mouth && i>=mouth.from && i<=mouth.to;
    if (faizabadJoin) {
      const north=mouth?.dir==='north';
      const x=c[0]+rx*hw, z=c[2]+rz*hw, q=net.nearMain(x,z,r=>r===net.route[north?0:1]);
      if (q.e > 0) {
        const p=(north?route.north:route.south).at((q.i+q.t)*2), d=p.w/2-.04;
        const y=p.y-.003;
        out.shoulder=road.r(p.x-p.rx*d,y,p.z-p.rz*d,0,1,0,0,out.s,1,1,1,1,.7,4);
      }
    }
    out.ys = ys; return out;
  }
  function flyover(a,b) {
    const r=a.r, span=spans[r.id];
    if(!span || a.i<span.start || a.i>=span.end)return false;
    for(const o of [a,b]){
      if(o.i!==span.start && o.i!==span.end)continue;
      const [x,y,z]=o.c;
      box(x,net.land(x,z)-.55,z,y-1.45,.68,o.hw+.25,o,COL.wall);
      box(x,y-1.48,z,y-1.06,.83,o.hw+.37,o,COL.conc);
    }
    // A common bisector closes each seam, including the two outside corners.
    function end(o){
      if(o.i!==0 && o.i!==r.pts.length-1)return o;
      for(const next of net.ribs){
        if(next===r || !spans[next.id])continue;
        const i=o.i===0?next.pts.length-1:0, p=next.pts[i];
        if(Math.hypot(p[0]-o.c[0],p[2]-o.c[2])>.01)continue;
        const q=next.pts[i?i-1:1], l=Math.hypot(q[0]-p[0],q[2]-p[2])*(i?-1:1);
        const dx=o.dx+(q[0]-p[0])/l,dz=o.dz+(q[2]-p[2])/l,len=Math.hypot(dx,dz);
        return {...o,rx:-dz/len,rz:dx/len};
      }
      return o;
    }
    const [x,y,z]=a.c, ground=net.land(x,z);
    if(span.piers.includes(a.i) && !net.onOther(x,z,ground,r,2,5.4)){
      box(x,ground-.45,z,y-1.83,.78,.87,a,COL.wall);
      box(x,y-1.92,z,y-1.16,.93,1.98,a,COL.conc);
      box(x,y-1.2,z,y-.98,.66,1.69,a,COL.under);
      // Narrow expansion joint across the exposed fascia.
      for(const side of [-1,1]){
        const d=(a.hw+.309)*side;
        const joint=(l,h)=>hard.v(x+a.rx*d+a.dx*l,y+h,z+a.rz*d+a.dz*l,
          side*a.rx,0,side*a.rz,l,h,COL.under,.47);
        hard.q(joint(-.041,-1.09),joint(.041,-1.09),joint(.041,.85),joint(-.041,.85));
      }
    }
    a=end(a); b=end(b);
    const v=(o,d,h,n,u,c,light)=>hard.v(o.c[0]+o.rx*d,o.c[1]+h,o.c[2]+o.rz*d,
      o.rx*n,u,o.rz*n,o.s,n?h:h+d,c,light,n?48:0);
    const w=a.hw+.3;
    for(const side of [-1,1]){
      const panel=(d,h,D,H,n,u,c,light)=>{
        const P=(o,t,y)=>v(o,side*t,y,n*side,u,c,light);
        hard.q(P(a,d,h),P(b,d,h),P(b,D,H),P(a,D,H));
      };
      panel(a.hw,-.06,a.hw+.05,.85,-1,0,COL.conc,.74);
      panel(a.hw+.05,.85,w,.85,0,1,COL.conc,.96);
      panel(w,.85,w,-.02,1,0,COL.conc,.92);
      panel(w,-.02,w,-1.1,1,0,COL.wall,.68);
    }
    const bottom=(o,d)=>v(o,d,-1.1,0,-1,COL.under,.49);
    hard.q(bottom(a,-w),bottom(a,w),bottom(b,w),bottom(b,-w));
    return true;
  }
  // The outside of the Faizabad link disappears into the main deck at an
  // angle. Join the last free ramp rail to the first clear bridge rail.
  function faizabadEdge(a,b,{dir,station,rail,split}) {
    if (split ? a.i<rail-3 || a.i>=rail : a.i<rail || a.i>=rail+3) return;
    const p=route[dir].at(station), w=p.w/2;
    const corner=road.r(p.x-p.rx*(w-.04),p.y-.003,p.z-p.rz*(w-.04),0,1,0,0,p.s,1,1,1,1,.8,4);
    road.t(a.row[0],b.row[0],corner);
    if (split) a=b;
    if (a.i!==rail) return;
    // Match both concrete profiles, including the underside of the deck.
    const ramp=[[0,-.05],[.015,.22],[.025,.4],[.05,.85],[.3,.85],[.3,-a.e-.4]];
    const depth=p.y-T.height(p.x,p.z);
    const bridge=[[0,0],[.02,.24],[.14,.42],[.18,.92],[.42,.92],[.42,depth<4.6?-depth-.4:-1.55]];
    for (let i=0;i<bridge.length-1;i++) {
      const [d0,h0]=bridge[i], [d1,h1]=bridge[i+1], len=Math.hypot(h1-h0,d1-d0);
      const n=(h0-h1)/len, up=(d1-d0)/len;
      const v=(end,j)=>{
        const [d,h]=(end?bridge:ramp)[j];
        const x=end?p.x-p.rx*(w+d):a.c[0]-a.rx*(a.hw+d);
        const z=end?p.z-p.rz*(w+d):a.c[2]-a.rz*(a.hw+d);
        return hard.v(x,(end?p.y:a.ys[0])+h,z,-p.rx*n,up,-p.rz*n,end?station:station-10,h,COL.conc,.8,up>.9?0:48);
      };
      hard.q(v(0,i),v(1,i),v(1,i+1),v(0,i+1));
    }
  }
  // Carry the edge of the side street down into the bank beside the
  // opening. A flat sheet ending over a low shoulder leaves a step.
  function streetBank(a,b,k,sg){
    const edge=o=>{
      const x=o.c[0]+o.rx*o.hw*sg,z=o.c[2]+o.rz*o.hw*sg;
      const q=net.nearMain(x,z);
      if(!q || q.e>13 || q.e<-.5 || Math.abs(q.y-o.ys[k])>1.3)return;
      const d=Math.min(2,Math.max(0,q.e-.08));
      const X=x+o.rx*d*sg,Z=z+o.rz*d*sg;
      const y=clamp(net.floor(X,Z)-.05,o.ys[k]-.16*d,o.ys[k]);
      return road.r(X,y,Z,0,1,0,(o.hw+d)*sg,o.s,o.hw,1,clamp(q.e/8,0,1),.5,sky(X,y,Z),4);
    };
    const u=edge(a),v=edge(b);
    if(u!==undefined && v!==undefined)road.q(a.row[k],u,v,b.row[k]);
  }
  function slab(a, b) {
    if (net.roof(a.c[0], a.c[2]) && net.roof(b.c[0], b.c[2])) return;
    for (let i = 0; i < 3; i++) road.q(a.row[i], a.row[i + 1], b.row[i + 1], b.row[i]);
    if (b.shoulder !== undefined) {
      if (a.shoulder === undefined) road.t(a.row[3],b.shoulder,b.row[3]);
      else road.q(a.row[3],a.shoulder,b.shoulder,b.row[3]);
    } else if (a.shoulder !== undefined) {
      // Close the tip where the ramp edge runs under the carriageway.
      road.t(a.row[3],a.shoulder,b.row[3]);
    }
    if (mouths[a.r.id]) faizabadEdge(a,b,mouths[a.r.id]);
    if (tipu(a.r)) return tipuPanel(hard, net, a, b, COL.land, LAY.dirt, sky);
    if (!a.high && !b.high) { // over an underpass
      if(a.r.cls!=='uturn'){
        streetBank(a,b,0,-1);
        streetBank(a,b,3,1);
      }
      return;
    } else if (a.e < -1 || b.e < -1) { // walls of a side underpass
      if (rawal.isLane(a.r)) return; // rawal.js draws these
      // Once the slip lane runs down the middle of the underpass,
      // only the main road owns the walls. The wider slip lane would
      // otherwise leave a short wall in the opening beside the ramp.
      if(nearRamp && a.r.id.startsWith('lake-844101753-') && [a,b].every(o=>{
        const q=net.nearMain(o.c[0],o.c[2]);
        return q && q.e< -q.hw/2 && Math.abs(q.y-o.c[1])<.5;
      }))return;
      for (const [k, sg] of [[0, -1], [3, 1]]) { if (net.onOther(a.c[0] + a.rx * (a.hw + 0.3) * sg, a.c[2] + a.rz * (a.hw + 0.3) * sg, a.ys[k], a.r, 0.4, 3.2) || net.onOther(b.c[0] + b.rx * (b.hw + 0.3) * sg, b.c[2] + b.rz * (b.hw + 0.3) * sg, b.ys[k], b.r, 0.4, 3.2)) continue; const v = (o, y, h) => hard.v(o.c[0] + o.rx * o.hw * sg, y, o.c[2] + o.rz * o.hw * sg, -o.rx * sg, 0, -o.rz * sg, o.s, h, COL.wall, 0.6, 0, 0, 0, 0), cap = o => {
        const x=o.c[0]+o.rx*o.hw*sg,z=o.c[2]+o.rz*o.hw*sg,g=T.height(x,z);
        // A tunnel wall under a crossing ends below its surface.
        return net.onOther(x,z,g,o.r,2.5,1.5)?g-.4:g+.7;
      }, ga=Math.min(cap(a),cap(b)),gb=ga; hard.q(v(a, a.ys[k] - 0.1, 0), v(b, b.ys[k] - 0.1, 0), v(b, gb, 5), v(a, ga, 5)); } return;
    }
    if(flyover(a,b))return;
    // a wall stops where the road joins or crosses another one
    const free = (o, k, sg) => { const x = o.c[0] + o.rx * (o.hw + 0.3) * sg, z = o.c[2] + o.rz * (o.hw + 0.3) * sg; return !net.onOther(x, z, o.ys[k], r0(a), 0.45, 3.2) && !net.onOther(o.c[0] + o.rx * o.hw * sg, o.c[2] + o.rz * o.hw * sg, o.ys[k], r0(a), 0.1, 3.2); };
    const ramp = approach(a.r);
    const solid = ramp || a.high && Math.max(a.e, b.e) < 4.6, dep = o => (solid ? T.height(o.c[0], o.c[2]) - 0.4 - o.c[1] : -1.1);
    for (const [k, sg] of [[0, -1], [3, 1]]) {
      // Stop the facing ramp rail at the same clearance as the main
      // parapet. Otherwise its vertical face sticks up through the join.
      if(sg>0 && slip(a.r) && [a,b].some(o=>{
        const q=net.nearMain(o.c[0]+o.rx*o.hw,o.c[2]+o.rz*o.hw);
        if(!q || q.e>=1.75 || q.side>=0 || Math.abs(q.y-o.c[1])>.45)return false;
        const main=q.r.P.at(2*(q.i+q.t));
        return o.dx*main.dx+o.dz*main.dz>.8;
      }))continue;
      // At the seam these two map ways describe one continuous ramp.
      const mate=a.mate || b.mate;
      const outer=sg<0 && mate && [a,b].every(o=>{
        const q=net.near(o.c[0]-o.rx*o.hw,o.c[2]-o.rz*o.hw,r=>r!==a.r && r!==mate);
        return !q || q.e>1.1 || Math.abs(q.y-o.ys[k])>3.2;
      });
      const seam = outer || a.r.id==='5191353-2' && a.i>=66 || a.r.id==='5191353-3' && a.i===0;
      if (!seam && (!free(a, k, sg) || !free(b, k, sg))) continue;
      if(!seam && [a,b].some(o=>net.onOther(o.c[0]+o.rx*o.hw*sg,o.c[2]+o.rz*o.hw*sg,o.ys[k],a.r,1.1,3.2)))continue;
      const top = o => {
        if(sg>0 && a.r.id==='5191343-0')return .85*smooth(17,21,o.i);
        if(sg>0 && a.r.id==='5191339-0')return .85*smooth(24,28,o.i);
        return .85;
      };
      // Allow for the chord across the sharp bend at the south fork.
      // The existing shoulder runs under this face as far as row 21.
      const toe=o=>sg>0 && a.r.id==='5191343-0' && o.i>=18 && o.i<=20 ? .12 : 0;
      const v = (o, d, h, nx, ny, nz, u) => hard.v(o.c[0] + o.rx * (o.hw + d) * sg, o.ys[k] + h, o.c[2] + o.rz * (o.hw + d) * sg, nx, ny, nz, o.s,
        ramp && !ny ? (d === .3 ? -h : h) : u, COL.conc, .8,
        ramp && !ny ? (d === .3 ? 49 : 48) : 0, 0, ramp && !ny && d === .3 ? clamp((h-dep(o))/10,0,1) : 0);
      const X = a.rx * sg, Z = a.rz * sg;
      // The second rail of the south fork starts on the descending ramp.
      if (sg>0 && a.r.id==='5191351-0' && a.i===9) {
        const row=o=>({s:o.s,p:{dx:o.dx,dz:o.dz,y:o.ys[k]}});
        const side=o=>({x:o.c[0]+o.rx*o.hw,z:o.c[2]+o.rz*o.hw,ox:o.rx,oz:o.rz});
        parapetEnd(row(a),row(b),side(a),side(b),.8,.8,[[0,-.05],[.05,.85],[.3,.85],[.3,-.05]],LAY.concrete);
        hard.q(v(a,.3,-.05,X,0,Z,0),v(b,.3,-.05,X,0,Z,0),
          v(b,.3,dep(b),X,0,Z,-1),v(a,.3,dep(a),X,0,Z,-1));
        continue;
      }
      hard.q(v(a, toe(a), -0.05, -X, 0, -Z, 0), v(b, toe(b), -0.05, -X, 0, -Z, 0), v(b, toe(b)+.05, top(b), -X, 0, -Z, 1), v(a, toe(a)+.05, top(a), -X, 0, -Z, 1));
      hard.q(v(a, toe(a)+.05, top(a), 0, 1, 0, 0), v(b, toe(b)+.05, top(b), 0, 1, 0, 0), v(b, 0.3, top(b), 0, 1, 0, 0.3), v(a, 0.3, top(a), 0, 1, 0, 0.3));
      hard.q(v(a, 0.3, top(a), X, 0, Z, 1), v(b, 0.3, top(b), X, 0, Z, 1), v(b, 0.3, dep(b), X, 0, Z, -1), v(a, 0.3, dep(a), X, 0, Z, -1));
    }
    // A side bridge also needs an upper edge where its rail is absent.
    if(!solid)for(const [k,sg] of [[0,-1],[3,1]]){
      // Continue the asphalt under the low edge before the split.
      if (a.r.id==='5191351-0' && sg>0 && a.i<=9) {
        const rim=o=>road.r(o.c[0]+o.rx*(o.hw+.3),o.ys[k]-.045,
          o.c[2]+o.rz*(o.hw+.3),0,1,0,0,o.s,1,1,1,1,.75,4);
        road.q(a.row[k],rim(a),rim(b),b.row[k]);
        continue;
      }
      const top=(o,d)=>hard.v(o.c[0]+o.rx*(o.hw+d)*sg,o.ys[k]-.045,
        o.c[2]+o.rz*(o.hw+d)*sg,0,1,0,o.s,d,COL.conc,.75,LAY.concrete)
      hard.q(top(a,-.015),top(a,.3),top(b,.3),top(b,-.015))
    }
    if (!solid) { const v = (o, l) => hard.v(o.c[0] + o.rx * l, o.c[1] - 1.1, o.c[2] + o.rz * l, 0, -1, 0, o.s, l, COL.under, 0.45, 0, 0, 0, 0), w = a.hw + 0.3; hard.q(v(a, -w), v(a, w), v(b, w), v(b, -w)); }
  }

  if(cx===6 && (cz===-25 || cz===-26))pierIslands(hard,net,inside,sky,KERB);

  redWalls(net.town?.red,hard,x0,z0,S);

  // ---------- the land ----------
  let walls = hard.marks; // everything before this casts a shadow, the flat land after it does not
  const fine = (T.fine ?? []).some(f => x0 < f.x0 + (f.nx - 1) * f.step && x0 + S > f.x0 && z0 < f.z0 + (f.nz - 1) * f.step && z0 + S > f.z0), N = fine ? 128 : hasRoute || net.town?.touches(x0, z0, x0 + S, z0 + S) ? 64 : 16, st = S / N, idx = new Int32Array((N + 1) * (N + 1)), Y = new Float32Array((N + 3) * (N + 3));
  // Keep the earth continuous under a cut. Lower the corners of every
  // four metre cell that can cross the lane, including the neighbouring
  // tile. The wall conceals the slope behind it.
  function landHeight(x,z){
    let y=net.floor(x,z)
    if(net.town) y=saidpurGround(net.town,x,z,y);
    if(x>14 && x<98 && z>-389 && z< -229){
      const r=net.near(x,z,tipu);
      if(r && r.e<5.8)y=Math.min(y,r.y-.45);
    }
    if(x>30 && x<126 && z>-403 && z< -363 && bankDistance(x,z,drain)<5)
      y=Math.min(y,waterLevel-1);
    const q=net.nearMain(x,z)
    if(q && q.e<6){
      for(const rib of net.route){
        const r=net.nearMain(x,z,v=>v===rib)
        if(r && r.e<6 && r.y<T.height(r.x,r.z)-.55)y=Math.min(y,r.y-.42)
      }
    }
    return y
  }
  const lowRow = j => { for (let i = -1; i <= N + 1; i++) {
    const x=x0+i*st,z=z0+j*st,y=landHeight(x,z);
    let floor=localTurns.length?underTurn(x,z,y,st*1.45,.24):y;
    if(nearRamp){
      const a=net.nearMain(x,z,r=>r===net.route[0]);
      if(a?.side>0){
        const b=net.nearMain(x,z,r=>r===net.route[1]);
        if(b?.side>0){
          const s=2*(a.i+a.t),f=1-smooth(12,28,Math.abs(s-lakeRamp.s));
          const h=a.y+(b.y-a.y)*clamp(a.e/Math.max(.1,a.e+b.e),0,1);
          floor+=f*Math.min(0,h-.14-floor);
        }
      }
    }
    Y[(j+1)*(N+3)+i+1]=floor;
  } };
  for (let j = -1; j <= N + 1; j++) lowRow(j);
  const parks = near.flatMap(c => c.areas).filter(a => a.poly && /park|garden|grass|cemet|grave|pitch|playground|recreation|wood|forest|golf|scrub/.test(a.kind));
  const inPoly = (x, z, poly) => { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const a = poly[i], b = poly[j]; if ((a[1] > z) !== (b[1] > z) && x < (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; };
  // Measure from the actual pavement, including both sides of a fork.
  // Interpolate the distance across the grid. The surface shader blends
  // the middle of this range, leaving about a metre of gravel at the edge.
  function greenRoad(x,z) {
    return z<=-7535 && z>=-10380 && x>2200 && x<4300 && net.nearMain(x,z)?.e<24;
  }
  // On the outbound Faizabad ramp the open bank continues past the
  // flyovers. The outer edge runs against the yards west of the road.
  const isb = net.town?.first?.isb != null;
  function rampBank(x,z) {
    if (z > -6990 || z < -7560) return false;
    if (x >= 1890 && x < 2230 && z > -7490 && z < -7345) return true;
    const centre = 1913.5 + .063*(z+7050) + .34*Math.min(0,z+7330);
    return Math.abs(x-centre)<68.5;
  }
  function bank(x,z,d) {
    // The same grass runs through the gardens and campus lawns west of
    // the interchange. Wear a trail parallel to the H-8 footpaths.
    const campus = x>100 && z>-9400 && Math.abs(Math.max(z+8120+.625*x,x-885-.625*(z+8670)))<65;
    if (isb && (rampBank(x,z) || campus || x>-266 && x<1280 && z>=-7535 && z<-6910)) {
      // Green on the inside, dry olive outside. Worn gaps and an unpaved
      // shoulder interrupt the grass, with no extra layer of geometry.
      const wear = Math.sin(.23*x+.09*z) + Math.cos(.18*z-.11*x) + .52*Math.sin(.41*z+.31*x);
      const trail = campus ? 1-smooth(.25,2.6,Math.abs(d-5.6-.83*wear)) : 0;
      const grass = (.96-Math.max(.47*trail,.73*smooth(1.03,1.98,wear)))*smooth(-.6,3.3,d);
      const dry = smooth(-1.4,1.8,wear+.44*Math.sin(.06*z));
      const turf = [.47+.22*dry,.65+.06*dry,.31+.04*dry];
      return { grass, colour: turf.map((v,k) => COL.land[k]*(1-grass) + v*grass) };
    }
    if(!rampField(x,z) && !(d<4 && greenRoad(x,z)))return null;
    const grass=clamp(.5+(d-1.35)/5,0,.92);
    const shade=.76+.24*smooth(-2,2,d);
    const colour=COL.land.map((c,k)=>c*shade+(COL.turf[k]-c*shade)*grass);
    return {colour,grass};
  }
  const landRow = j => { for (let i = 0; i <= N; i++) {
    const x = x0 + i * st, z = z0 + j * st, g = (a, b) => Y[(b + 1) * (N + 3) + a + 1], y = g(i, j);
    let nx = g(i - 1, j) - g(i + 1, j), nz = g(i, j - 1) - g(i, j + 1); const steep = Math.hypot(nx, nz) > st; if (steep) { nx = nz = 0; } const l = Math.hypot(nx, 2 * st, nz);
    const q = net.near(x, z), d = Math.min(q ? q.e : 40, net.town?.outside(x, z) ?? 99) /* no grass beside a street: trodden, dusty ground */, built = blocks.sky(x, y + 0.3, z), park = z < -7535 || parks.some(a => inPoly(x, z, a.poly)), wild = smooth(0.62, 0.92, built) * smooth(10, 26, d);
    const m = park ? 1 : 0.15 + 0.6 * wild, sk = sky(x, y, z);
    const dark = wayHere && below(x, y, z) < .8; // trodden, oily concrete under the deck
    let colour=park ? COL.turf : dark ? COL.oil : COL.land;
    let mix=dark ? .7 : park ? .92 : clamp(m,0,1);
    let layer=dark || !park && wild<=.3 ? LAY.concrete : LAY.grass;
    // Use one texture pair across the whole interchange. The layer IDs
    // are constant per triangle, so switching them at a grass edge tears it.
    const verge=!dark && bank(x,z,d);
    if(verge){
      colour=verge.colour;
      mix=verge.grass;
      layer=LAY.grass;
    } else if(x>1730 && x<2250 && z< -6850 && z> -7350){
      // Retain the dusty banks of the outlying ramps beyond the loops.
      const deck=net.near(x,z,approach);
      if(deck && deck.e<5){
        const t=smooth(.2,5,deck.e), light=.76+.24*smooth(-2,2,deck.e);
        colour=COL.land.map((c,k)=>c*light*(1-t)+colour[k]*t);
        mix*=t;
      }
    }
    let paving = 0; // Blend the lane surface out beyond the shop steps.
    if(net.town && !park && !verge){
      const f=1-smooth(4.5,9,net.town.lane(x,z));
      paving = Math.round(32 * f);
      // Continue the grey finish of Jamia Masjid Road up to the shop steps.
      if (paving === 32 && net.town.near(x,z).some(q => q.S.edges[0][15] === JAMIA && q.e < 4.5)) paving = 33;
      if(f>0){ colour=colour.map((c,k)=>c+(COL.worn[k]-c)*f); mix+=(.95-mix)*f; }
    }
    if(!paving && q && q.side<0 && q.e<11) paving=dustAt(shopMetres(q.r.id,2*(q.i+q.t)));
    idx[j * (N + 1) + i] = hard.v(x, y, z, nx / l, 2 * st / l, nz / l, x, z, colour, sk, LAY.dirt, layer, mix, paving);
  } };
  for (let j = 0; j <= N; j++) landRow(j);
  // The open lanes at Rawal Chowk are cut out of the land exactly, triangle by triangle.
  const trench=rawal.touches(x0,z0,S);
  if(trench)rawal.walls({hard,T,inside,sky,lamps:slots.lamp});
  if(trench)walls=hard.marks;
  if(hasRoute)rawal.foot({T,inside,lamps:slots.lamp,south:route.south});
  const bankAtTunnel=trenchBank(net.town,hard,T,x0,z0,S);
  const metroBank=redBank(net.town?.red,hard,x0,z0,S);
  const fronts=net.town && saidpurFronts(x0,z0,S,hard,landPoint);
  function ground(a,b,c){
    if(metroBank?.(a,b,c))return;
    if(bankAtTunnel)return bankAtTunnel(a,b,c);
    if(fronts)return fronts(a,b,c);
    if(!trench){hard.t(a,b,c);return}
    const P=hard.p,xy=k=>[P[k*3],P[k*3+2]],A=xy(a),B=xy(b),C=xy(c),left=rawal.cut([A,B,C]);
    if(!left){hard.t(a,b,c);return}
    const D=(B[0]-A[0])*(C[1]-A[1])-(C[0]-A[0])*(B[1]-A[1]),ya=P[a*3+1],yb=P[b*3+1],yc=P[c*3+1],col=hard.c,lay=hard.l,k=a*4;
    const paint=[col[k]/255,col[k+1]/255,col[k+2]/255],light=col[k+3]/255,L=[lay[k],lay[k+1],lay[k+2]/255];
    for(const poly of left){
      const I=poly.map(([x,z])=>{
        const u=((x-A[0])*(C[1]-A[1])-(C[0]-A[0])*(z-A[1]))/D,v=((B[0]-A[0])*(z-A[1])-(x-A[0])*(B[1]-A[1]))/D;
        return hard.v(x,ya+(yb-ya)*u+(yc-ya)*v,z,0,1,0,x,z,paint,light,...L);
      });
      for(let i=2;i<I.length;i++)hard.t(I[0],I[i-1],I[i]);
    }
  }
  // Match the two metre grid on shared edges even when the interior
  // uses four or sixteen metres. Do not leave a straight coarse edge
  // hanging over a dip in the neighbouring tile.
  function landPoint(x,z,like){
    const col=hard.c,lay=hard.l,k=like*4
    // Extra vertices on tile seams need their own distance too.
    if(lay[k+1]===LAY.grass){
      const d=Math.min(net.near(x,z)?.e??40,net.town?.outside(x,z)??99);
      const verge=bank(x,z,d);
      if(verge)return hard.v(x,landHeight(x,z),z,0,1,0,x,z,verge.colour,col[k+3]/255,LAY.dirt,LAY.grass,verge.grass);
    }
    return hard.v(x,landHeight(x,z),z,0,1,0,x,z,[col[k]/255,col[k+1]/255,col[k+2]/255],col[k+3]/255,lay[k],lay[k+1],lay[k+2]/255)
  }
  const coverRow=j=>{ for(let i=0;i<N;i++){
    const a=idx[j*(N+1)+i],b=a+1,c=a+N+1,d=c+1
    if(st===2 || i && j && i<N-1 && j<N-1){
      ground(a,c,b); ground(b,c,d); continue
    }
    const x=x0+i*st,z=z0+j*st,mid=landPoint(x+st/2,z+st/2,a)
    const join=(u,v,edge)=>{
      if(edge)for(let h=2;h<st;h+=2){
        const X=hard.p[u*3],Z=hard.p[u*3+2],t=2/(st-h+2)
        const w=landPoint(X+(hard.p[v*3]-X)*t,Z+(hard.p[v*3+2]-Z)*t,u)
        ground(mid,u,w);u=w
      }
      ground(mid,u,v)
    }
    join(a,c,i===0);join(c,d,j===N-1);join(d,b,i===N-1);join(b,a,j===0)
  } }
  for(let j=0;j<N;j++)coverRow(j)
  // last check: nothing solid may stay in the free space above a carriageway
  const dropped = hasRoute ? clear(hard) + clear(road) : 0;
  function clear(m) {
    const P = m.p, I = m.i, last = m.marks, end = walls, at = { y: 0 }, count = m.count, far = new Float64Array(count), over = new Uint8Array(count); let n = 0, keep = 0, a, b, c;
    const bad = (u, v, w) => { const x = P[a] * u + P[b] * v + P[c] * w, y = P[a + 1] * u + P[b + 1] * v + P[c + 1] * w; return net.outside(x, P[a + 2] * u + P[b + 2] * v + P[c + 2] * w, at, 0) < -0.10 && y - at.y > 0.11 && y - at.y < 3.0; };
    // each corner once: is it bad, and how far is it from the carriageway? A cell knows the roads within 26 m of it, so an answer from further away says only "more than 20"
    for (let k = 0; k < count; k++) { const e = net.outside(P[k * 3], P[k * 3 + 2], at, 20), h = P[k * 3 + 1] - at.y; far[k] = Math.min(20, e); if (e < -0.10 && h > 0.11 && h < 3.0) over[k] = 1; }
    for (let i = 0; i < last; i += 3) {
      if (m === hard && i === end) walls = keep; const A = I[i], B = I[i + 1], C = I[i + 2]; a = A * 3; b = B * 3; c = C * 3;
      // a triangle that is further from the carriageway than its own size cannot reach over it
      if (over[A] || over[B] || over[C] || far[A] < Math.sqrt(Math.max((P[b] - P[a]) ** 2 + (P[b + 2] - P[a + 2]) ** 2, (P[c] - P[a]) ** 2 + (P[c + 2] - P[a + 2]) ** 2)) - 0.09 && (bad(0.5, 0.5, 0) || bad(0, 0.5, 0.5) || bad(0.5, 0, 0.5) || bad(0.34, 0.33, 0.33))) { n++; if (globalThis.__cut) { const q = net.nearMain(P[a], P[a + 2]); globalThis.__cut.push([m === road ? 'road' : 'hard', q?.r.id, Math.round((q?.i ?? 0) * 2 / 10) * 10, +(q?.e ?? 0).toFixed(1), +(P[a + 1] - (q?.y ?? 0)).toFixed(1), m === road ? m.c[A * 4 + 3] : m.l[A * 4]]); } continue; }
      I[keep++] = A; I[keep++] = B; I[keep++] = C;
    }
    m.marks = keep; return n;
  }
  const H = hard.out(); if (H) H.walls = Math.min(walls, H.idx.length);
  return { id, dropped, road: road.out(), hard: H, slots, hasRoute };
}
