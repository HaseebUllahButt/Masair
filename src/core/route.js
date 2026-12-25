// The road as something you can ride: a carriageway sampled every metre, and one closed loop made of
// the northbound side, a U-turn, the southbound side and another U-turn.
const clamp = (x, a, b) => (x < a ? a : x > b ? b : x);
const wrapPi = a => a - 2 * Math.PI * Math.round(a / (2 * Math.PI));

function smooth(a, sigma, wrap = false) {
  const r = Math.ceil(sigma * 2.6), m = 2 * r + 1, w = new Float64Array(m), n = a.length, o = new Float64Array(n); let sum = 0;
  for (let i = -r; i <= r; i++) { const v = Math.exp(-i * i / (2 * sigma * sigma)); w[i + r] = v; sum += v; }
  for (let i = r; i < n - r; i++) { let s = 0; for (let k = 0, j = i - r; k < m; k++, j++) s += w[k] * a[j]; o[i] = s / sum; }
  for (let i = 0; i < n; i++) { if (i === r && n - r > r) i = n - r; let s = 0; for (let k = -r; k <= r; k++) s += w[k + r] * a[wrap ? (i + k + n) % n : clamp(i + k, 0, n - 1)]; o[i] = s / sum; } // the two ends
  return o;
}
const KINDS = ['road', 'bridge', 'underpass', 'uturn'];

/** A path sampled at 1 m. a = heading as an angle in x,z: forward = (cos a, sin a), right = (-sin a, cos a). */
export class Path {
  constructor(pts, closed = false) {
    // resample to exactly 1 m
    let carry = 0, step = 1, room = 4; for (let i = 0; i < pts.length - 1; i++) room += Math.hypot(pts[i + 1][0] - pts[i][0], pts[i + 1][2] - pts[i][2]); room = Math.ceil(room * 1.001) + 4;
    let X = new Float64Array(room), Y = new Float64Array(room), Z = new Float64Array(room), W = new Float64Array(room), L = new Uint8Array(room), K = new Int8Array(room), m = 0;
    if (closed) { let P = 0; for (let i = 0; i < pts.length - 1; i++) P += Math.hypot(pts[i + 1][0] - pts[i][0], pts[i + 1][2] - pts[i][2]); step = P / Math.round(P) * 1.0000001; }
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i], b = pts[i + 1], d = Math.hypot(b[0] - a[0], b[2] - a[2]); if (d < 1e-6) continue;
      let t = carry; const kind = KINDS.indexOf(a[5]);
      for (; t < d; t += step) { const f = t / d; X[m] = a[0] + (b[0] - a[0]) * f; Y[m] = a[1] + (b[1] - a[1]) * f; Z[m] = a[2] + (b[2] - a[2]) * f; W[m] = a[3] + (b[3] - a[3]) * f; L[m] = a[4]; K[m++] = kind; }
      carry = t - d;
    }
    [X, Y, Z, W, L, K] = [X, Y, Z, W, L, K].map(q => q.slice(0, m)); this.n = m; this.length = closed ? this.n : this.n - 1; this.closed = closed;
    const nx = i => closed ? (i + 1) % this.n : Math.min(this.n - 1, i + 1), pv = i => closed ? (i - 1 + this.n) % this.n : Math.max(0, i - 1), wr = closed;
    // a light smoothing keeps the 4 m corners out of the ride without cutting real bends
    this.x = smooth(X, 2.2, wr); this.y = smooth(Y, 4, wr); this.z = smooth(Z, 2.2, wr); this.w = smooth(W, 5, wr);
    this.lanes = L; this.kind = K;
    const a = new Float64Array(this.n);
    for (let i = 0; i < this.n; i++) { const p = pv(i), q = nx(i); a[i] = Math.atan2(this.z[q] - this.z[p], this.x[q] - this.x[p]); if (i) a[i] = a[i - 1] + wrapPi(a[i] - a[i - 1]); }
    this.a = a; const k = new Float64Array(this.n), g = new Float64Array(this.n);
    for (let i = 0; i < this.n; i++) { const p = pv(i), q = nx(i), d = closed ? 2 : Math.max(1, q - p); k[i] = wrapPi(a[q] - a[p]) / d; g[i] = (this.y[q] - this.y[p]) / d; }
    this.k = smooth(k, 4, wr); this.g = smooth(g, 3, wr);
  }
  at(s, o = {}) {
    if (this.closed) { s %= this.length; if (s < 0) s += this.length; }
    s = clamp(s, 0, this.length - 1e-6); const i = s | 0, f = s - i, j = i + 1 < this.n ? i + 1 : this.closed ? 0 : i, { x, y, z, w, a, k, g } = this;
    o.s = s; o.x = x[i] + (x[j] - x[i]) * f; o.y = y[i] + (y[j] - y[i]) * f; o.z = z[i] + (z[j] - z[i]) * f; o.w = w[i] + (w[j] - w[i]) * f; o.a = a[i] + wrapPi(a[j] - a[i]) * f; o.k = k[i] + (k[j] - k[i]) * f; o.grade = g[i] + (g[j] - g[i]) * f;
    o.lanes = this.lanes[i]; o.kind = KINDS[this.kind[i]];
    o.dx = Math.cos(o.a); o.dz = Math.sin(o.a); o.rx = -o.dz; o.rz = o.dx; return o;
  }
  /** one row of numbers at s, for a path with two ends: point(P.x, s) is at(s).x */
  point(row, s) { s = clamp(s, 0, this.length - 1e-6); const i = s | 0, j = i + 1 < this.n ? i + 1 : i; return row[i] + (row[j] - row[i]) * (s - i); }
  /** Exact nearest metre. Skip blocks whose bounding box is already too far. */
  nearest(x,z,from=0,to=this.length) {
    const start=Math.max(0,from|0), end=Math.min(this.n-1,to);
    let b=Infinity,r=0;
    const scan=(lo,hi)=>{
      for(let i=lo;i<=hi;i++) {
        const d=(this.x[i]-x)**2+(this.z[i]-z)**2;
        if(d<b || (d===b && i<r)){ b=d; r=i; }
      }
    };
    if(end-start<512)scan(start,end);
    else {
      const boxes=this.boxes??=pathBoxes(this), first=start>>7,last=end>>7;
      const dist=i=>{
        const a=boxes[i],dx=Math.max(a.x0-x,0,x-a.x1),dz=Math.max(a.z0-z,0,z-a.z1);
        return dx*dx+dz*dz;
      };
      // Seed with the closest box, including when traffic searches from
      // the far end of the opposite carriageway.
      let seed=first,best=Infinity;
      for(let i=first;i<=last;i++){const d=dist(i);if(d<best){best=d;seed=i;}}
      const block=i=>scan(Math.max(start,i*128),Math.min(end,i*128+127));
      block(seed);
      for(let i=first;i<=last;i++)if(i!==seed&&dist(i)<=b)block(i);
    }
    return {s:r,d:Math.sqrt(b)};
  }
}

function pathBoxes(p) {
  const boxes=[];
  for(let i=0;i<p.n;i+=128) {
    let x0=Infinity,x1=-Infinity,z0=Infinity,z1=-Infinity;
    for(let j=i,n=Math.min(p.n,i+128);j<n;j++) { const x=p.x[j],z=p.z[j]; if(x<x0)x0=x; if(x>x1)x1=x; if(z<z0)z0=z; if(z>z1)z1=z; }
    boxes.push({x0,x1,z0,z1});
  }
  return boxes;
}

/** U-turn from the end of one side to the start of the other, turning right across the median. */
function uturn(A, sa, B, sb) {
  const a = A.at(sa), b = B.at(sb), D = Math.hypot(b.x - a.x, b.z - a.z), h = Math.max(D * 0.68, 7), out = [], N = 40;
  const p0 = [a.x, a.z], p1 = [a.x + a.dx * h, a.z + a.dz * h], p2 = [b.x - b.dx * h, b.z - b.dz * h], p3 = [b.x, b.z];
  for (let i = 1; i < N; i++) { const t = i / N, u = 1 - t, m = k => u * u * u * p0[k] + 3 * u * u * t * p1[k] + 3 * u * t * t * p2[k] + t * t * t * p3[k]; const e = t * t * (3 - 2 * t), x = m(0), z = m(1); let y = a.y + (b.y - a.y) * e;
    // while the turn still crosses one of the carriageways it lies on that road, whatever its slope
    for (const P of [A, B]) { const s = P.nearest(x, z).s, p = P.at(s), k = Math.min(1, Math.max(0, (Math.hypot(p.x - x, p.z - z) - p.w / 2) / 5)); y = p.y + (y - p.y) * k * k * (3 - 2 * k); }
    out.push([x, y, z, 7.4, 1, 'uturn']); }
  return out;
}
/** Where to turn: as close to the end as possible, where both sides are level and near each other. */
function pair(A, fromEnd, B) {
  let best = null;
  for (let d = 90; d < 900; d += 3) {
    if (best && d * .5 >= best.cost) break; // all other terms in the cost are nonnegative
    const sa = fromEnd ? A.length - d : d, p = A.at(sa), q = B.nearest(p.x, p.z), y = B.at(q.s).y, cost = Math.abs(y - p.y) * 60 + Math.max(0, q.d - 18) * 12 + d * 0.5;
    if (q.d < 60 && (!best || cost < best.cost)) best = { cost, sa, sb: q.s, gap: q.d, dy: y - p.y };
  }
  return best;
}

// Workers get the same per-metre samples as the page. Only restore methods.
const sampled = new WeakMap();
export function routeSamples(raw) { return sampled.get(raw); }
export function buildRoute(route) {
  if (route.samples) {
    const {north,south,loop,ways} = route.samples; // links: plain numbers, no methods
    for (const path of [north,south,loop,...ways.map(w=>w.path)]) Object.setPrototypeOf(path,Path.prototype);
    return join(route.samples);
  }
  const raw = d => route.lines.find(l => l.dir === d);
  const north = new Path(raw('north').pts), south = new Path(raw('south').pts);
  const top = pair(north, true, south), bottom = pair(south, true, north);
  const cut = (P, s0, s1) => { const o = []; for (let s = Math.ceil(s0); s <= s1; s++) { if (s >= 0 && s < P.n - 1) { o.push([P.x[s], P.y[s], P.z[s], P.w[s], P.lanes[s], KINDS[P.kind[s]]]); continue; } const p = P.at(s); o.push([p.x, p.y, p.z, p.w, p.lanes, p.kind]); } return o; };
  const n0 = bottom.sb + 1, n1 = top.sa, s0 = top.sb, s1 = bottom.sa;
  const u1 = uturn(north, n1, south, s0), u2 = uturn(south, s1, north, n0);
  const pts = [...cut(north, n0, n1), ...u1, ...cut(south, s0, s1), ...u2]; pts.push(pts[0]);
  const loop = new Path(pts, true);
  // the arc of a cubic is not evenly spaced: find where the south side starts again on the loop
  const S = south.at(s0 + 40), at = loop.nearest(S.x, S.z, n1 - n0 + 20, n1 - n0 + 200).s - 40;
  const range = { north: [0, n1 - n0], south: [at, at + s1 - s0] };
  // second ways (tools/map/ways.mjs): from a fork to a merge, left of the main road. from and to are metres along the main road
  const ways = (route.ways ?? []).map(({ pts, ...w }) => ({ ...w, side: w.dir === 'south' ? 1 : 0, path: new Path(pts) }));
  const data = {
    north, south, loop, ways, links: route.links ?? [], uturns: [{ pts: [north.at(n1), ...u1, south.at(s0)], raw: u1 }, { raw: u2 }], range, top, bottom,
  };
  sampled.set(route,data);
  return join(data);
}
function join(data) {
  const {top,bottom,loop,range}=data, n0=bottom.sb+1, n1=top.sa, s0=top.sb, s1=bottom.sa, at=range.south[0];
  for (const w of data.ways) { w.path.tag = w.id; data[w.id] = w.path; } // a way can be asked for by its name, like north and south
  return {
    ...data,
    /** distance along one side of the real route -> distance along the loop */
    toLoop(dir, s) { return dir === 'south' ? at + clamp(s - s0, 0, s1 - s0) : clamp(s - n0, 0, n1 - n0); },
    side(sl) { const L = loop.length; sl = ((sl % L) + L) % L; if (sl <= range.north[1]) return { dir: 'north', s: sl + n0 }; if (sl >= range.south[0] && sl <= range.south[1]) return { dir: 'south', s: sl - at + s0 }; return { dir: 'turn', s: sl }; },
  };
}
