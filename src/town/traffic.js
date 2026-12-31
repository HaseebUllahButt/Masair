// Vehicles on the town streets, as numbers only (ride/traffic.js draws them, tools/town_traffic.mjs tests them). Each one has a line
// of points in front of it, one per metre: along the left side of its street, round the corner, along the next street. It drives on
// that line and stops for whatever stands on it: other vehicles, the rider, somebody who fell. One crossing is for one of two lines that
// cut each other. At the mouths of Murree Road a vehicle keeps its body and only changes its list: here it is ours, there of drivers.js.
import { STOPS, allowed, streetList, streetSpeed, liking, lively } from './traffic-kinds.js';
import { Car, Drivers, Ghost } from '../ride/drivers.js';
import { Leg, Pass, Rest, Zone } from './things.js';
import { cart, cartPace, cartSpace, passCart, pullIn } from './cart.js';
import { WalkZone } from './walk-zone.js';
import { bare, bazaar, busy, crowds, WALK, calm, byApron, paceOf, rushOf, nightOf } from './busy.js';
import { counted } from './counts.js';
import { BED, mallBed } from './asghar.js';
import { Walkers, newBody } from './walkers.js';
/** Srinagar Highway towards Zero Point, and the other way towards 7th Avenue: its three lanes end at the barrier and all must take one narrow slip road, so only part of the usual vehicles drive there */
const FEW = { 723381366: .45, 129195493: .45, 129195488: .45, 129195494: .45, 1164110045: .45,
  21059195: .7, 564700121: .7, 697522946: .5, 804323422: .5,
  /* the roads into the large roundabout of Faisal and Jinnah Avenue, and the roundabout: the underpass and the bridge are closed, so all must go round */
  279034762: .45, 279034764: .45, 158494589: .45, 158494587: .45 }; // Fazlul Haq Road before its U-turn, and the narrow slip road from there to Jinnah Avenue
const LIVE = 215, GONE = 270, FAR = 165, LOOK = 72, CORNER = 2.1; // metres round the rider with vehicles, where they go, where a new one may come in sight; metres of line ahead; sideways push in a bend
/** The first U-turn on Fazlul Haq Road is only for the rider. Vehicles turn at the second one, 600 m further west, where nobody comes straight on:
 *  here each one stopped the whole stream */
const SMALL = new Set([708187008]);
/** The list of roads has no angles. These roads look open in it, but the only turn on from them is too tight:
 *  the 7th Avenue loop towards Zero Point for the widest vehicles, and the last 100 m of Faisal Avenue at the small ring of the mosque for everything on four or three wheels.
 *  Before that ring cars leave Faisal Avenue by a slip road on the left.
 *  tools/isb_ways.mjs compares the list with the loaded map */
const TIGHT = new Set([1116065435, 1116368167, 1116368168, 1116368170, 1164110045, 1164110046, 1527616485, 1527616486, 1536189515, 159344348, 159355778, 159358043, 159360530,
  159360533, 159360534, 159360544, 19888208, 23014000, 23865952, 25497666, 25497694, 386637895, 477974103, 6356260, 723381366]), RING = new Set([270122789]);
const BIG = new Set(['isbFeeder', 'shehzore', 'tanker']);
const LEVEL = { quiet: [.36, 18, 18], normal: [1.1, 68, 100], rush: [1.45, 84, 120] }; // part of the vehicles in busy.js, and how many at most in the town and in Islamabad
const clamp = (x, a, b) => (x < a ? a : x > b ? b : x), wrap = a => a - 2 * Math.PI * Math.round(a / (2 * Math.PI));

/** is c further along the big road than q? */
const D_ahead = (D, c, q, o) => D.where(q.road, c.x, c.z, o.N.join.s).s > q.s;

// On a bend the rear wheel follows the inside of the turn. Check the
// bike beside the walker just before the rear wheel goes past.
function tailClose(c, b, front) {
  const T = c.line, u = c.u + front + 1.8 * c.hl;
  const e = clamp(c.hl, 1.35, 1.6); // Same heading as set().
  if (u < e || u + e >= T.x.length - 1) return false;
  const dx = sample(T.x, u + e) - sample(T.x, u - e);
  const dz = sample(T.z, u + e) - sample(T.z, u - e);
  const x = b.x - sample(T.x, u), z = b.z - sample(T.z, u);
  return Math.abs((z * dx - x * dz) / (Math.hypot(dx, dz) || 1) - c.side) < c.hw + .26;
}

// How fast (1/s) the nose comes straight again after a move to the side: a car needs about 1.2 m for it, a bus twice that.
const straight = (c, v) => Math.min(5, v / (c.hl * .6));

// The free space between a vehicle at x, z and somebody at bx, bz; below 0 they touch.
function apart(x, z, ch, sh, c, b, bx, bz) {
  const dx = bx - x, dz = bz - z, cc = Math.abs(b.ch * ch + b.sh * sh), ss = Math.abs(b.sh * ch - b.ch * sh);
  return Math.max(
    Math.abs(dx * ch + dz * sh) - c.hl - b.hl * cc - b.hw * ss,
    Math.abs(dz * ch - dx * sh) - c.hw - b.hw * cc - b.hl * ss,
    Math.abs(dx * b.ch + dz * b.sh) - b.hl - c.hl * cc - c.hw * ss,
    Math.abs(dz * b.ch - dx * b.sh) - b.hw - c.hw * cc - c.hl * ss,
  );
}

function sample(values, q) { const i = Math.floor(q); return values[i] + (values[i + 1] - values[i]) * (q - i); }
const inRing = o => o.held && o.nodes[0].open != null;
const SIDE = 25; // metres of one cell in the search for neighbours
const NEAR = [0, 2.5], AHEAD = [0, 2.5, 5, 8]; // metres ahead where a vehicle looks for the edge of the asphalt
const ANY = { id: 'cd70', v: 9 }; // where this motorbike may not go, nobody drives
export class Locals {
  /** D: drivers.js. town: net.js. sizes: [width, height, length] of each kind */
  // Every field by its own name, not in one bulk copy: after a bulk copy the browser keeps this object as a table and searches it at every read.
  constructor(D, town, sizes, seed = 7) {
    this.bed = null; this.bedV = -1; // the planted kerb of Asghar Mall Road, looked up when the map is there
    this.thin = new Map(); this.D = D; this.town = town; this.sizes = sizes; this.seed = seed; this.cars = []; this.t = 0; this.claims = []; this.goes = new Map(); this.uturns = new Map(); this.bareMouths = new Map(); this.version = -1; this.spots = []; this.nearby = []; this.places = []; this.dist = []; this.pool = []; this.nb = [];
    this.plan = { gap: .5, lead: .5, crawl: .5, seen: .5, far: .5, aim: .5, n: 0, off: false, rests: false, load: false, behindLoad: false, who: null, fore: null, zone: undefined, leg: null, T: null, B: null };
    this.nbFolk = []; this.nbFolks = 0; this.nbOthers = 0; this.nbSight = 0; this.nbOf = null; this.firstFolk = 0; this.count = 0; this.strip = new Float64Array(4); this.bx = new Float64Array(256); this.bz = new Float64Array(256); this.spotX = NaN; this.spotZ = NaN; this.grid = new Int32Array(256); this.stops = new Map();
    this.want = 0; this.fresh = true; this.tick = 0; this.p = {}; this.blocks = []; this.shown = false; this.on = true; this.n = 0; this.turns = 0; this.onFoot = false; this.brushed = null; this.lead = NaN; this.lead2 = NaN; this.meets = NaN;
    // filled later in the ride. They have their place from the start, or the first use throws away the fast code of all this
    this.rounds = this.known = this.ways = this.from = this.rings = this.inner = this.walkZone = this.o = this.any = this.list = this.jam = this.jamT = this.own = this.when = this.low = this.bodies = this.gates = this.rh = this.push = this.urged = this.who = this.who2 = this.after = this.rs = this.others = undefined;
    this.walkers = new Walkers(this, seed + 3);
  }
  rnd(a = 0, b = 1) { this.seed = (Math.imul(this.seed, 1664525) + 1013904223) >>> 0; return a + this.seed / 4294967296 * (b - a); }

  // ---- the streets as the drivers see them ----
  /** once for each new street: its crossings in order, and a point every 10 m for the places where somebody may appear */
  read() {
    const T = this.town; if (this.version === T.version) return; this.version = T.version; this.stops.clear(); this.goes.clear(); this.uturns = new Map(); this.spots.length = 0; this.spotX = NaN; this.rings = new Map(); this.rounds = new Map();
    // a small roundabout is one crossing with ways through it: its own street is no street for the traffic
    for (const S of T.streets) if (S.path && S.oneway && S.a === S.b && S.path.length >= 90 && S.path.length < 300) {
      const L = S.path.length, p = S.path.at(0, {}), x0 = p.x, z0 = p.z, q = S.path.at(L / 2, {}), x = (x0 + q.x) / 2, z = (z0 + q.z) / 2;
      this.rounds.set(S, { id: S.id, x, z, r: L / 2 / Math.PI, w: S.path.at(1, this.p).w / 2 + .5, most: Math.round(L / 8), n: 0, at: -1 });
    }
    for (const S of T.streets) if (S.path && S.oneway && S.path.length < 90 && (S.a === S.b || S.a.kind === 'roundabout' && S.b.kind === 'roundabout' && Math.hypot(S.a.x - S.b.x, S.a.z - S.b.z) < 15 /* the one at Commercial Market has a gap: nobody drives over it */)) { const J = { id: 'ring ' + S.id, S, open: S.a !== S.b, L: S.path.length, x: 0, z: 0, r: S.path.length / 2 / Math.PI, out: [], ends: [] }, l = T.nodes.filter(N => N.ends.some(e => e.S === S)); let n = 0; for (let s = 0; s < J.L; s += 2, n++) { const p = S.path.at(s, this.p); J.x += p.x; J.z += p.z; } J.x /= n; J.z /= n; J.way = Math.sign(wrap(S.path.at(1, this.p).a - Math.atan2(this.p.z - J.z, this.p.x - J.x))); for (const N of l) { const at = N.ends.find(e => e.S === S).s; for (const e of N.ends) if (e.S !== S) J.out.push({ e, at }); this.rings.set(N, J); } this.rings.set(S, J); }
    const passed = new Set(), aside = (S, N, s) => { const l = this.bareMouths.get(S); if (l) l.push({ N, s }); else this.bareMouths.set(S, [{ N, s }]); }; this.bareMouths = new Map(); for (const N of T.nodes) for (const e of N.ends) { let l = this.stops.get(e.S); if (!l) this.stops.set(e.S, l = []); if (!l.some(o => o.N === N && Math.abs(o.s - e.s) < 1)) l.push({ N, s: e.s }); } // a ring that begins and ends at one crossing meets it twice: at its start and at its end
    if (T.index.walkZone) {
      this.walkZone ??= new WalkZone(T.index.walkZone.outline);
      for (const S of T.streets) if (S.path && !this.rings.has(S)) this.walkZone.read(S);
    }
    // The same on one half of a wide road, except at the gaps where drivers turn over to the other half.
    for (const [S, l] of this.stops) if (S.oneway && !S.pack && S.path && !bare(S) && !this.rings.has(S)) this.stops.set(S, l.filter(o => {
      if (o.N.join || o.N.island || o.s < 5 || o.s > S.path.length - 5 || !o.N.ends.every(e => e.S === S || bare(e.S)) || this.gapTo(S, o.N)) return true;
      passed.add(S.id * 1e4 + Math.round(o.s)); aside(S, o.N, o.s); return false;
    }));
    for (const l of this.stops.values()) l.sort((a, b) => a.s - b.s);
    for (const S of T.streets) if (S.path && !S.shut && !this.rings.has(S)) for (let s = 6; s < S.path.length - 6; s += 10) { let mouth = false; for (let k = -10; k < 11; k++) if (passed.has(S.id * 1e4 + s + k)) mouth = true; if (mouth || this.stops.get(S)?.some(o => (o.N.ends.length > 1 || o.N.join) && Math.abs(o.s - s) < 11)) continue; /* nobody appears in a crossing */ const p = S.path.at(s, this.p); this.spots.push({ S, s, x: p.x, z: p.z, w: p.w, cars: S.lanes === 0 || bare(S) || this.walkZone?.closed(S, p) ? 0 : busy(S).cars * (S.pack && FEW[Math.abs(S.edges[0][15])] || 1), folk: !crowds(S).some(([a, b]) => a <= s && s <= b) ? 0 : S.lanes === 0 ? WALK[S.name] ?? 300 : counted(S, s)[1] * 50 /* for each km, counted at this metre */ * calm(S, p), rush: rushOf(S), night: nightOf(S) }); }
  }
  /** is the street wide enough for this vehicle, and for one that comes towards it? */
  fits(k, S, s) { const z = this.sizes[k.id]; if (!z || !allowed(k, S, this.town)) return false; const w = S.path.at(clamp(s, 0, S.path.length - 1), this.p).w; if (this.walkZone?.closed(S, this.p)) return false; return S.oneway ? w > z[0] + 1.2 : w > z[0] * 2 + .95 || this.any === true; }
  /** metres left (-) or right of the middle, seen in the direction of travel */
  lane(c, S, w) {
    if (this.rings?.has(S)) return w < 6 ? -Math.min(1.7, w / 2 - c.hw - .25) : this.inner ? Math.min(1, w / 2 - c.hw - .5) : -Math.min(2.1, w / 2 - c.hw - .35); // in a ring who leaves soon keeps outside, who drives further round takes the inner lane
    if (cart(c.kind)) return -w / 2 + c.hw + .4;
    // Widths are smoothed. Split at the midpoint so a mapped 3.6 m lane
    // does not count as 3.5 m because of rounding at a bend.
    if (c.bike && !S.oneway && w < 3.55) return -Math.max(.1, w / 2 - c.hw - .16);
    // On the divided road of the counts the slower ones keep left and the faster ones right, so a rickshaw holds up no car
    const apron = byApron(S), most = w / 2 - c.hw - (apron ? .6 /* room for the people beside the asphalt */ : .35); if (apron && !c.bike) return c.v0 < 8.6 ? -most : most * .75;
    if (c.bike && !S.oneway && w > 5) { const a = c.hw + .4, out = busy(S).folk ? most - .5 : most; return -(a + (out - a) * clamp(c.like, .04, .88)); } /* bikes use the whole width of their half */ return S.oneway ? -most + 2 * most * clamp(c.like * .8, 0, .85) * (w > 5.4 ? 1 : .08 /* a narrow one-way street: all keep left, and a bike gets past the row on the right */) : -clamp(w / 4 + (busy(S).folk ? w < 4.7 ? -.25 : 0 : .1), Math.min(c.hw + .25, most), most); }
  // Only allow a vehicle into a blind approach if it can turn across it.
  canReturn(c, S, N) {
    return !S.oneway && S.path.at(N.ends[0].s, this.p).w >= c.size[2] + .39;
  }
  /** Where the way ends for c, it turns round some metres before the end: the place for that, or null when the street is too narrow for its length.
   *  at = the crossing or the end of the street that he comes to */
  turnAt(c, S, d, at) {
    if (S.pack || S.oneway || c.hl > 2.8 || this.rings.has(S)) return null; // nothing longer than 5.6 m turns round in a street
    let s = at.s - d * (at.N ? at.N.island ? 18 : at.N.join ? 12 : 7 : c.hl + 4); if (mallBed(S, s, 6)) s = s < (BED.start + BED.end) / 2 ? BED.start - 6 : BED.end + 6; /* not beside the planted kerb of Asghar Mall Road: before it or behind it */ const key = `${S.id} ${Math.round(s)} ${d}`; if (s < 4.5 || s > S.path.length - 4.5) return null;
    let o = this.uturns.get(key); if (!o) { const { x, z } = S.path.at(s, this.p); this.uturns.set(key, o = { s, N: { id: 'turn ' + key, x, z, back: d, ends: [{ S, s }] } }); }
    return this.canReturn(c, S, o.N) ? o : null;
  }
  /** is this place of the street within 14 m of one where drivers turn round? */
  turnsBy(S, s) { for (const o of this.uturns?.values() ?? []) if (o?.N?.back && o.N.ends[0].S === S && Math.abs(o.s - s) < 14) return true; return false; }
  /** From one half of a wide road through a real gap to the other half: at the crossing N itself, or over the short piece of a side street between the two.
   *  Used only when the way ahead leads nowhere */
  crossOver(c, S, N) { const o = this.gapTo(S, N); return o && this.fits(c.kind, o.S, o.s + 6) ? o : null; }
  gapTo(S, N) {
    if (S.pack || !S.oneway || this.rings.has(S)) return null; const key = `over ${S.id} ${N.id}`; let o = this.uturns.get(key);
    if (o === undefined) {
      o = null; const at = N.ends.find(e => e.S === S)?.s ?? 0, h = S.path.at(clamp(at - 12, 1, S.path.length - 1), this.p).a, list = [[N, 0]];
      for (const e of N.ends) if (e.S !== S) for (const q of this.stops.get(e.S) ?? []) { const l = q.s - e.s; if (q.N !== N && Math.abs(l) < 20 && !(e.S.oneway && l < 0)) list.push([q.N, Math.abs(l)]); }
      for (const [M, l] of list) for (const e of M.ends) {
        const O = e.S; if (O === S || !O.path || !O.oneway || O.pack || bare(O) || this.rings.has(O) || O.path.length - e.s < 40 || o && o.l <= l) continue;
        const q = O.path.at(clamp(e.s + 14, 0, O.path.length - 1), this.p), bend = wrap(q.a - h); if (Math.abs(bend) < 2.5) continue;
        o = { S: O, s: e.s, d: 1, bend, M, l };
      }
      this.uturns.set(key, o);
    }
    return o;
  }
  /** can he turn round there, and does the way back lead somewhere? */
  returns(c, S, d, at, deep, from = null /* where he is: a turning place behind him is none */) { const q = at.N && this.crossOver(c, S, at.N); if (q && (deep < 1 || this.leads(c, q.S, q.s, 1, deep - 1))) return 2; const o = this.turnAt(c, S, d, at); return o && !(from != null && (o.s - from) * d < 1) && (deep < 1 || this.leads(c, S, o.s, -d, deep - 1)) ? 1 : 0; }
  /** the ways out of a crossing for c, which comes along street S in direction d */
  arms(c, N, S, d, last = false, most = 2.3, lanes = true /* false: from every lane, not only from his */) {
    const out = [], h = S ? S.path.at(clamp(N.ends.find(e => e.S === S)?.s ?? 0, 1, S.path.length - 1), this.p).a + (d < 0 ? Math.PI : 0) : null;
    const J = S && this.rings.get(N), at = J && N.ends.find(e => e.S === J.S).s;
    for (const { e, way } of J ? J.out.map(o => ({ e: o.e, way: J.open ? o.at - at : (o.at - at + J.L) % J.L })) : N.ends.map(e => ({ e }))) for (const g of [1, -1]) { const len = g > 0 ? e.S.path.length - e.s : e.s; const link = len < 14 && len > 5 && !J && !!this.stops.get(e.S)?.some(o => (o.s - e.s) * g > 5 && o.N.ends.length > 1); /* a short piece that leads to the next street */ if (len < 14 && !link || SMALL.has(e.S.edges[0][15]) || g < 0 && e.S.oneway || !J && e.S === S && g === -d || J && way < 1 || !this.fits(c.kind, e.S, e.s + g * 8)) continue;
      const a = e.S.path.at(clamp(e.s + g * 6, 0, e.S.path.length - 1), this.p).a + (g < 0 ? Math.PI : 0), w = this.p.w, bend = h === null ? 0 : wrap(a - h); if (!c.bike && c.hw > .6 && w < 4.7 && Math.abs(bend) > 1.1 && !this.any) continue; /* a lane corner that is too narrow for four wheels */
      if (J && !allowed(c.kind, J.S, this.town) || N.island && c.hl > 3) continue; // a tanker clips the small island of Banni Chowk
      if (cart(c.kind) && S !== e.S && !cartSpace(this, e.S, e.s, g, c)) continue;
      if (this.walkZone) {
        const stop = this.next(e.S, e.s, g);
        if (stop?.N.back && (!this.canReturn(c, e.S, stop.N) || Math.abs(stop.s - e.s) < 10)) continue;
        if (this.walkZone.closed(e.S, e.S.path.at(e.s, this.p))) continue;
      }
      const on = last ? 2 : this.leads(c, e.S, e.s, g); if (!J && Math.abs(bend) > most || !on) continue; out.push({ S: e.S, s: e.s, d: g, bend, ring: J ? { J, from: at, to: at + way } : null, like: (e.S === S && S.path.length > 90 ? this.rounds.has(S) ? .3 /* nobody drives round and round */ : 3 : Math.abs(bend) < .5 ? 2 : 1) * (w > 5.5 ? 1.6 : e.S.oneway && w > 3.8 ? 1.4 : c.bike ? .7 : .25) * (link ? .25 : 1) * (on === 1 ? .06 : 1) /* there he must turn round: rare */ * (J && Math.abs(bend) > 2.5 ? .08 : 1) /* all the way round and back: rare */ }); }
    const M = N.join; if (M && S && c.kind.share > 0) { const R = this.D.roads.findIndex((r, i) => (r.way?.id ?? (i ? 'south' : 'north')) === M.road); if (R >= 0) { const bend = wrap(this.D.roads[R].at(M.s, this.p).a - h); if (Math.abs(bend) < Math.max(2.3, most)) out.push({ road: R, s: M.s, bend, like: 2 }); } }
    return lanes && out.length > 1 && !J && this.wide2(S) ? this.beside3(c, S, h, out) : out;
  }
  /** Out of a wide road of Islamabad: only the lanes next to a ramp take it. Nobody cuts across the fast lanes */
  beside3(c, S, h, out) {
    const on = out.find(o => this.wide2(o.S)); if (!on) return out; const far = o => { const q = o.S.path.at(clamp(o.s + o.d * 35, 0, o.S.path.length - 1), {}); return [q.x, q.z]; }, [x, z] = far(on), w = S.path.at(S.path.length / 2, this.p).w, lane = this.lane(c, S, w) + c.side;
    return out.filter(o => { if (!o.S || o === on || this.wide2(o.S)) return true; const [u, v] = far(o), side = Math.sign((v - z) * Math.cos(h) - (u - x) * Math.sin(h)); return side * lane > w / 2 - 3.8; });
  }
  /** does the street go on at its next crossing? A vehicle does not turn into a dead end */
  // In Islamabad he looks further ahead: a feeder bus or a tanker must not come to the closed end of a wide road,
  // where the only way on is a slip road that is too narrow for it.
  // 2: the way goes on. 1: only when he turns round at the end. 0: he would stand there for good.
  leads(c, S, s, d, deep = S.pack ? 24 : 10) {
    const N = this.next(S, s, d); if (!N) return S.pack ? +(this.wide(c, S, s, d) && this.onward(c, d > 0 ? S.b : S.a, S)) * 2 : this.wide(c, S, s, d) ? this.returns(c, S, d, { N: null, s: d > 0 ? S.path.length : 0 }, deep) : 0;
    if (N.N.back) return this.canReturn(c, S, N.N) && this.wide(c, S, s, d) ? 2 : 0;
    const near = (N.s - s) * d < 14, k = `${S.id} ${N.N.id} ${d} ${c.kind.id} ${deep}${near ? ' near' : ''}`; let o = this.goes.get(k);
    if (o === undefined) {
      o = 0; if (this.wide(c, S, s, d)) {
        for (const a of this.arms(c, N.N, S, d, true, S.pack ? 2.3 : 2.9, BIG.has(c.kind.id) /* the answer is kept for all of his kind, so the lane of this one must not count. The widest vehicles need the strict answer */)) { o = Math.max(o, a.road != null ? 2 : deep ? this.leads(c, a.S, a.s, a.d, deep - (S.pack || a.S !== S || S.a === S.b ? 1 : 0) /* small lanes along the same street do not count */) : this.wide(c, a.S, a.s, a.d) ? 2 : 0); if (o === 2) break; }
        if (!o) o = S.pack ? +this.onward(c, N.N, S) * 2 : this.returns(c, S, d, N, deep, near ? s : null);
      }
      this.goes.set(k, o);
    }
    return o;
  }
  /** Islamabad: does a street that is not loaded yet lead on from N? The browser loads only what is near, but the list of all roads is always there.
   *  Without it nobody drives where the way on is still far away, and the wide roads stay empty */
  onward(c, N, S) { const T = this.town, good = this.through(c); return this.from.get(N.id).some(([e, d]) => T.by[e[0]] !== S && !T.by[e[0]].path && good.has(d * (e[0] + 1))); }
  /** all pieces of road, with their direction, on which this kind of vehicle never comes to a closed end */
  through(c) {
    const T = this.town, E = T.edges, k = c.kind, w = c.size[0], big = BIG.has(k.id); if (this.known !== E.length) { this.known = E.length; this.ways = new Map(); this.from = new Map(T.nodes.map(N => [N.id, []])); for (const e of E) { this.from.get(e[1]).push([e, 1]); if (!e[8]) this.from.get(e[2]).push([e, -1]); } }
    let good = this.ways.get(k.id); if (good) return good; this.ways.set(k.id, good = new Set());
    for (const e of E) { const S = T.by[e[0]]; if (!S.shut && !SMALL.has(S.edges[0][15]) && !(big && TIGHT.has(Math.abs(e[15]))) && !(!k.bike && RING.has(e[15])) && allowed(k, S, T) && e[6] > (e[8] ? w + 1.2 : w * 2 + .95)) { good.add(e[0] + 1); if (!e[8]) good.add(-e[0] - 1); } }
    for (let more = true; more;) { more = false; for (const q of good) { const e = E[Math.abs(q) - 1], N = T.nodes[q > 0 ? e[2] : e[1]]; if (T.by[e[0]].pack && !(N.join && k.share > 0) && !this.from.get(N.id).some(([o, d]) => o !== e && good.has(d * (o[0] + 1)))) { good.delete(q); more = true; } } }
    return good;
  }
  /** does c fit all the way to the next crossing? */
  wide(c, S, s, d) { const N = this.next(S, s, d), end = N ? N.s : d > 0 ? S.path.length : 0; for (let u = s + d * 4; (end - u) * d > 0; u += d * 6) if (!this.fits(c.kind, S, u)) return false; return true; }
  /** the next crossing on S from s on, in direction d */
  next(S, s, d) { let b = null; for (const o of this.stops.get(S) ?? []) if ((o.s - s) * d > 5 && (o.N.ends.length > 1 || o.N.join) && (!b || (o.s - b.s) * d < 0)) b = o; return this.walkZone ? this.walkZone.next(S, s, d, b) : b; }

  // ---- the line ----
  /** metres outside of all asphalt, the big road at a mouth counts too */
  off(x, z) { let e = this.town.outside(x, z); if (e < -.5) return e; { const o = this.town.island(x, z, 8); if (o) e = Math.min(e, Math.hypot(x - o.x, z - o.z) - o.rim); } for (const n of this.town.joins) if ((n.x - x) ** 2 + (n.z - z) ** 2 < 900 && this.town.main(n, x, z).e < .3) return -9; return e; }
  /** the inside of a sharp bend: moves a point so far to the middle of its street that the whole vehicle stays on the asphalt */
  keep(c, x, z) { const e = this.off(x, z) + c.hw + .2, o = this.o ??= [0, 0]; o[0] = x; o[1] = z; if (e > 0 && e < 3) { let q = null; for (const k of this.town.near(x, z)) if (!q || k.e < q.e) q = k; if (q) { const a = this.town.dir(q), l = Math.sign(q.lat) * Math.min(e, q.d); o[0] += Math.sin(a) * l; o[1] -= Math.cos(a) * l; } } return o; }
  put(c, x, z) {
    [x, z] = this.keep(c, x, z);
    const T = c.line, n = T.x.length, add = (x, z) => { T.x.push(x); T.z.push(z); T.y.push(this.town.follow(x, z, T.y.at(-1) ?? c.y) ?? T.y.at(-1) ?? 0); }; /* it stays on its bridge, or below it */ if (!n) return add(x, z);
    const x0 = T.x[n - 1], z0 = T.z[n - 1], l = Math.hypot(x - x0, z - z0); if (l < .55) return; const k = Math.max(1, Math.ceil(l - .15)); for (let i = 1; i <= k; i++) add(x0 + (x - x0) * i / k, z0 + (z - z0) * i / k); // one point for each metre: the speed is even
  }
  /** points from the end of the line to a place with a direction, as a soft curve, one per metre */
  curve(c, x1, z1, h1, h0 = null, gap = false, sharp = false) {
    const T = c.line, n = T.x.length - 1, x0 = T.x[n], z0 = T.z[n]; h0 ??= n > 0 ? Math.atan2(z0 - T.z[n - 1], x0 - T.x[n - 1]) : c.h; const D = Math.hypot(x1 - x0, z1 - z0), bend = Math.abs(wrap(h1 - h0)), base = .36 + .1 * Math.min(1, bend); let best = null, least = 1e9;
    for (const f of bend < .35 ? [base] : sharp ? [base, .56] /* a wide bend here brings the nose of a van to the island */ : gap ? [base, .56, .68, .82, .96, 1.1] : [base, .56, .68, .82]) { // a longer pull goes further into the corner and leaves the kerb on the inside alone. A U-turn through a gap round the end of a middle strip needs the longest
      const k = D * f, ax = x0 + Math.cos(h0) * k, az = z0 + Math.sin(h0) * k, bx = x1 - Math.cos(h1) * k, bz = z1 - Math.sin(h1) * k, P = []; let px = x0, pz = z0, run = 0;
      for (let i = 1; i <= 60; i++) { const t = i / 60, q = 1 - t, a = q * q * q, b = 3 * q * q * t, g = 3 * q * t * t, e = t * t * t, x = a * x0 + b * ax + g * bx + e * x1, z = a * z0 + b * az + g * bz + e * z1, l = Math.hypot(x - px, z - pz); run += l; while (run >= 1) { run -= 1; const f = l ? 1 - run / l : 1; P.push(px + (x - px) * f, pz + (z - pz) * f); } px = x; pz = z; }
      let over = -9; if (bend >= .35) for (let i = 0; i < P.length; i += 2) over = Math.max(over, this.off(P[i], P[i + 1])); if (over < least - .02) { least = over; best = P; } if (over < -c.hw - .05 || f === .82 && over < -c.hw + .45) break; /* the longest pulls reach far into the crossing: only when his side would leave the asphalt */
    }
    for (let i = 0; i < best.length; i += 2) this.put(c, best[i], best[i + 1]);
  }
  /** round an island on the left of it: on a circle from the way in to the way out */
  round(c, o, h0, h1) {
    const R = Math.min(o.r + c.hw + 1.05, o.rim - c.hw - .35), a = h0 - Math.PI / 2 - .6, turn = wrap(h1 - h0 + 1e-3), left = turn < -2.4 ? turn + 2 * Math.PI : turn /* back again is all the way round */, b = h0 + left - Math.PI / 2 + .6; if (b < a + .15) return false; const n = Math.max(1, Math.round((b - a) * R)), p = k => { const t = a + (b - a) * k / n; return [o.x + Math.cos(t) * R, o.z + Math.sin(t) * R, t + Math.PI / 2]; };
    const [x, z, h] = p(0); this.curve(c, x, z, h); for (let k = 1; k <= n; k++) { const [x, z] = p(k); this.put(c, x, z); } return true;
  }
  /** a point of the street in the lane of c */
  spot(c, S, s, d) { const p = S.path.at(clamp(s, 0, S.path.length - .01), this.p), l = this.lane(c, S, p.w) * d; return [p.x + p.rx * l, p.z + p.rz * l, p.a + (d < 0 ? Math.PI : 0)]; }
  /** Does the road go on in a street that is not loaded yet? Then this is no dead end: he asks again,
   *  else he stands there for good in the middle of the road */
  unread(c, L) { const T = this.town, N = L.at.N ?? (L.d > 0 ? L.S.b : L.S.a); if (L.S.pack) return this.onward(c, N, L.S); return T.edges.some(e => (e[1] === N.id || e[2] === N.id) && T.by[e[0]] !== L.S && !T.by[e[0]].path && !T.by[e[0]].shut); }
  /** makes the line longer until it reaches LOOK metres ahead. A leg is a street, a direction and the place up to which the line runs */
  extend(c, look = LOOK) {
    if (c.leg) c.end = false;
    for (let guard = 0; guard < 160 && c.line.x.length - 1 - c.u < look && c.leg; guard++) {
      const L = c.leg, { S, d } = L; if (!L.at) { L.at = L.near ?? this.next(S, L.s, d) ?? { N: null, s: d > 0 ? S.path.length : 0 }; L.arm = L.at.N ? this.choose(c, L.at.N, S, d, L) : null; L.soon = !L.arm && this.unread(c, L); if (!L.arm && !L.soon) L.arm = this.turnRound(c, L); /* the street is closed ahead */
        L.cut = this.cut(c, L); if (L.soon) L.cut = Math.max(L.cut, 14); if (L.arm?.S && L.arm.S !== S && this.rounds.has(L.arm.S)) L.cut = Math.max(L.cut, 17); /* the way into a large roundabout meets it at a flat angle: he waits further back, or his nose stands in the way of those who drive round */ }
      const left = (L.at.s - L.s) * d; if (left > L.cut) { L.s += d * Math.min(1, left - L.cut); const [x, z] = this.spot(c, S, L.s, d); this.put(c, x, z); if (left - L.cut < 1.01) L.cut = Math.max(L.cut, left - 1 + 1e-6); continue; }
      const A = L.arm; if (!A) { if (L.soon) L.at = null; else c.leg = null; c.end = true; return; }
      if (A.S === S && Math.abs(A.bend) < .5 && L.at.N.ends.length < 2) { L.at = null; L.s += d * .5; continue; } // no real crossing
      const O = L.at.N.island, a = c.line.x.length - 1, len = L.at.N.back ? L.cut : O ? 10.5 : A.S === S && !A.ring ? 7 : Math.abs(A.bend) < .7 ? (A.S && A.S.path.at(clamp(A.s, 0, A.S.path.length - .01), this.p).w < 4 ? 10 /* a small crossing in the lanes */ : 13) : 7.5, zone = new Zone(A.ring?.J ?? L.at.N, a, 0, A.bend, S.id * 2 + (d > 0 ? 1 : 0), A.M && A.M !== L.at.N ? [L.at.N, A.M] : [A.ring?.J ?? L.at.N], A.road ?? -1, false, 0);
      if (A.road != null) { const R = this.D.roads[A.road], s = Math.min(A.s + len + 1, R.length - 12), p = R.at(s, this.p), lat = Drivers.lane(p, 0), h = p.a; zone.s = s; this.curve(c, p.x + p.rx * lat, p.z + p.rz * lat, h); for (let i = 1; i < 8; i++) { const q = R.at(s + i, this.p), l = Drivers.lane(q, 0); this.put(c, q.x + q.rx * l, q.z + q.rz * l); } c.leg = null; }
      else { this.inner = !!A.ring && A.ring.to - A.ring.from > 30; if (A.ring) for (let s = A.ring.from + 7; s < A.ring.to - 5; s += 5) { const [x, z, h] = this.spot(c, A.ring.J.S, s % A.ring.J.L, 1); this.curve(c, x, z, h); } const M = this.next(A.S, A.s, A.d), room = M ? Math.max(2.5, Math.abs(M.s - A.s) - 5.2) : 99; /* the next crossing may be close */ const s = A.s + A.d * Math.min(len, room, (A.d > 0 ? A.S.path.length - A.s : A.s) - 1), [x, z, h] = this.spot(c, A.S, s, A.d);
        let sharp = false;
        if (O) {
          const h0 = this.spot(c, S, L.s, d)[2];
          // The hard way left does not go round the island. Roll past
          // those who wait beside before the tail begins to swing.
          if (!this.round(c, O, h0, h) && wrap(h - h0) < -2) {
            sharp = true;
            if (left > 10.5) {
              const [u, w] = this.spot(c, S, L.s + d * (left - 10), d);
              this.put(c, u, w);
            }
          }
        }
        else if (c.bike && !A.ring && S !== A.S && Math.abs(A.bend) > Math.PI / 2 &&
                 Math.min(S.path.at(L.at.s, this.p).w, A.S.path.at(A.s, this.p).w) < 3.6) {
          // The ends of a tight turn can be close together on opposite
          // sides of a shop. Take the bike through the actual junction.
          const N = L.at.N;
          this.curve(c, N.x, N.z, h - A.bend / 2);
          this.put(c, N.x, N.z);
        }
        // On the same street a bike can move closer to the kerb just
        // before a crossing. Use the road heading so that this small
        // sideways move cannot send it down a side street.
        const straight = c.bike && !A.ring && !O && A.S === S && Math.abs(A.bend) < .35 &&
          S.path.at(L.at.s, this.p).w < 3.6;
        this.curve(c, x, z, h, straight ? this.spot(c, S, L.s, d)[2] : null, A.M != null && A.l != null /* from gapTo */, sharp);
        if (L.at.N.back) this.put(c, x, z); c.leg = new Leg(A.S, A.d, s, null, M && Math.abs(M.s - s) <= 5 ? M : null /* the next crossing is only some metres away */); }
      if (!L.at.N.back) { const T = c.line; const from = Math.max(1, a - 2, T.v.length + 2, Math.ceil(c.u + c.hl) + 1); for (let k = 0; k < 3; k++) { for (const v of [T.x, T.z]) for (let i = from; i < T.x.length - 1; i++) v[i] = (v[i - 1] + 2 * v[i] + v[i + 1]) / 4; if (k < 2) for (let i = from; i < T.x.length - 1; i++) [T.x[i], T.z[i]] = this.keep(c, T.x[i], T.z[i]); } } // no kink where the pieces meet
      zone.b = c.line.x.length - 1; const last = c.zones.at(-1); if (last && !last.held && last.b >= zone.a - c.hl * 2 - 2) { last.b = zone.b; last.nodes.push(...zone.nodes); if (Math.abs(zone.bend) > Math.abs(last.bend)) last.bend = zone.bend; if (zone.road >= 0) { last.road = zone.road; last.s = zone.s; last.N = zone.N; } } /* no place to stop between two crossings: one passage */ else c.zones.push(zone);
    }
    // the speed that the bends allow
    const T = c.line; for (let i = T.v.length; i < T.x.length - 2; i++) { const k = i < 2 ? 0 : Math.abs(wrap(Math.atan2(T.z[i + 2] - T.z[i], T.x[i + 2] - T.x[i]) - Math.atan2(T.z[i] - T.z[i - 2], T.x[i] - T.x[i - 2]))) / 2; T.v.push(Math.max(1.6, Math.sqrt(CORNER / Math.max(k, .004)))); }
    if (c.u > 60) { const n = 40; for (const k of ['x', 'z', 'y', 'v']) T[k].splice(0, n); c.u -= n; c.pu -= n; if (c.pass) c.pass.to -= n; for (const o of c.zones) { o.a -= n; o.b -= n; } }
  }
  /** metres before the crossing where the turn begins */
  cut(c, L) {
    const A = L.arm, far = Math.abs(L.at.s - L.s); if (!A) return .5; if (L.at.N.back) return Math.min(2, far); let m = L.at.N.island ? 11.5 /* the tail of a car that turns off swings free of those who wait */ : A.ring ? 8 : Math.abs(A.bend) < .7 ? 9 : 7; if (A.road != null) for (; m < 20; m++) { const [x, z] = this.spot(c, L.S, L.at.s - L.d * m, L.d); if (this.town.main(L.at.N, x, z).e > c.hw + .5) break; } else if (Math.abs(A.bend) < .7 && this.wide2(A.S) && !this.wide2(L.S)) for (; m < Math.min(60, far); m += 2) { const [x, z] = this.spot(c, L.S, L.at.s - L.d * m, L.d), y = this.p.y; if (!this.town.near(x, z).some(q => q.e < c.hw + .3 && Math.abs(q.y - y) < 3 && (q.S === A.S || q.S !== L.S && this.wide2(q.S) && L.at.N.ends.some(e => e.S === q.S)))) break; } // the line to wait at lies beside the big road, not on it. Also beside the wide road that ends at the same place: Faisal Avenue at Zero Point
    return Math.min(m, far);
  }
  turnRound(c, L) { const { S, d } = L, q = L.at.N && this.crossOver(c, S, L.at.N); if (q) return q; const o = this.turnAt(c, S, d, L.at); if (!o || (o.s - L.s) * d < 1) return null; L.at = o; return this.choose(c, o.N, S, d); }
  choose(c, N, S, d, L) {
    if (N.back) return { S, s: N.ends[0].s, d: -d, bend: Math.PI };
    let l = this.arms(c, N, S, d); const z = c.zones.at(-1), M = z && !z.held && Math.abs(z.bend) > .7 && z.nodes.at(-1); if (M && Math.hypot(M.x - N.x, M.z - N.z) < 24) { const w = l.filter(a => Math.abs(a.bend) < .5); if (w.length) l = w; } /* one turn in one passage: nobody goes round and round */
    if (!l.length) l = this.arms(c, N, S, d, false, 2.9); /* a sharp corner that leads on, as from Circular Road into Murree Road */
    if (!l.length && L) { const o = this.turnRound(c, L); if (o) return o; }
    if (!l.length) { l = this.arms(c, N, S, d, true, 2.9); const w = l.filter(a => a.road != null || this.wide(c, a.S, a.s, a.d)); if (w.length) l = w; } if (!l.length) { this.any = true; l = this.arms(c, N, S, d, true, 2.9); this.any = false; if (!c.bike && l.length > 1) { const w = l.map(a => a.S ? a.S.path.at(clamp(a.s + a.d * 8, 0, a.S.path.length - 1), this.p).w : 9), most = Math.max(...w); l = l.filter((a, i) => w[i] > most - .3); } /* all are too narrow for two cars: he takes the widest, never the lane beside it where he meets the bikes nose to nose */ } /* never without a way out */ let r = this.rnd() * l.reduce((a, o) => a + o.like, 0); const o = l.find(o => (r -= o.like) <= 0) ?? l[0] ?? null; if (o?.S && S?.pack && this.wide2(o.S) && !this.wide2(S)) this.nearLane(c, N, S, d, o); return o; }
  /** from a ramp he first drives in the lane beside it, not in the one he likes: he does not cut across the wide road */
  nearLane(c, N, S, d, o) {
    const e = N.ends.find(e => e.S === S), p = S.path.at(clamp(e.s - d * 30, 0, S.path.length), {}), q = o.S.path.nearest(p.x, p.z), m = o.S.path.at(q.s, {}), lat = (p.x - m.x) * m.rx + (p.z - m.z) * m.rz; if (q.s < 1) return; c.like = lat < 0 ? .04 + (c.like % .1) : 1;
  }

  // ---- coming and going ----
  pick(S = null) {
    const list = this.list ??= streetList(this.D);
    let sum = 0;
    for (const [k, weight] of list) if (this.sizes[k.id]) sum += weight * liking(k, S);
    let r = this.rnd() * sum;
    for (const [k, weight] of list) if (this.sizes[k.id] && (r -= weight * liking(k, S)) < 0) return k;
    return null;
  }
  /** a vehicle on street S at place s in direction d; null when it does not fit there */
  /** do three or more already wait at the next crossing on this way? Then nobody new joins them */
  /** is the row before a roundabout long enough already? The ring takes one vehicle after the other, so more of them only stand there */
  brim(S, s, d) { const M = this.next(S, s, d); if (!M || !this.rings.has(M.N) || Math.abs(M.s - s) > 60) return false; const q = S.path.at(clamp(M.s, 0, S.path.length - 1), {}); let m = 0; for (const c of this.cars) if (c.leg?.S === S && c.leg.d === d || c.zones?.some(o => !o.held && o.way === S.id * 2 + (d > 0 ? 1 : 0))) if ((c.x - q.x) ** 2 + (c.z - q.z) ** 2 < 62 ** 2) m++; return m >= (this.fresh ? 2 : 3); }
  full3(S, s, d) { if (this.jamT !== this.n) { this.jamT = this.n; this.jam = new Map(); for (const c of this.cars) if (c.still > 3 && c.leg) { const H = this.here(c); if (!H) continue; const e = H.S.path.at(this.nearS(H.S, c), {}), k = H.S.id * 2 + (e.dx * c.ch + e.dz * c.sh > 0 ? 1 : 0); let l = this.jam.get(k); if (!l) this.jam.set(k, l = []); l.push(c); } } const l = this.jam.get(S.id * 2 + (d > 0 ? 1 : 0)); if (!l || l.length < 3) return false; const q = S.path.at(s, {}); let m = 0; for (const c of l) if (((c.x - q.x) * q.dx + (c.z - q.z) * q.dz) * d > -5 && Math.hypot(c.x - q.x, c.z - q.z) < 95) m++; return m > 2; }
  add(S, s, d, k = this.pick(S), like = this.rnd(), v0 = 0) {
    if (cart(k) && !cartSpace(this, S, s, d)) return null;
    if (!k || !this.fits(k, S, s) || S.oneway && d < 0 || !this.fresh && this.full3(S, s, d) || this.brim(S, s, d)) return null; const c = new Car(this.D.id++, k, -1, 0, streetSpeed(k, S.path.at(s, this.p).w, this.rnd(.82, 1.15)), like, 0, 0, 1, 0), z = this.sizes[k.id]; if (v0) c.v0 = Math.max(11 / 3.6, v0); else if (S.pack && k.v > 5) c.v0 = Math.max(c.v0, Math.min(this.D.pace(k, false), Math.max(8.5, S.edges[0][9] / 5.2), 15) * this.rnd(.88, 1.1)); /* the roads and ramps of Islamabad are open and fast; a slow cart stays slow */ c.run = this.rnd(20, 190); if (cart(k)) c.run = 8; c.size = z; c.hw = z[0] / 2; c.hl = z[2] / 2; c.bike = !!k.bike;
    if (!this.leads(c, S, s, d)) return null; this.ours(c); const [x, y, h] = this.spot(c, S, s - d * (c.hl + 1), d); c.h = h; c.y = S.path.at(s, this.p).y; this.put(c, x, y); c.leg = new Leg(S, d, s - d * (c.hl + 1)); this.extend(c); if (c.end && !c.leg || c.leg?.at && !c.leg.arm && !c.leg.soon) return null; /* he starts past the last place to turn round, and no road ahead takes him: he would stand in the crossing for good */ if (c.line.x.length < c.hl + 8) return null; c.u = c.pu = c.hl + 1; this.set(c, c.u, 0);
    for (const o of this.cars) if (this.beside2(c, o, c.bike && o.bike ? 1.2 : 4)) return null; for (const w of this.walkers?.list ?? []) if ((w.x - c.x) ** 2 + (w.z - c.z) ** 2 < (c.hl + 3) ** 2) return null; if (c.zones.some(q => q.a < c.u + c.hl + 3)) return null; const r = this.D.rider; if (Math.hypot(r.x - c.x, r.z - c.z) < c.hl + 14) return null; c.v = c.v0 * .8; this.cars.push(c); return c;
  }
  /** what a vehicle needs here and not on the big road */
  ours(c) { Object.assign(c, { road: -1, line: { x: [], z: [], y: [], v: [] }, zones: [], leg: null, u: 0, pu: 0, side: 0, ps: 0, pside: 0, wait: 0, still: 0, end: false, pass: null, front: null, ask: null, rest: null, halt: false, tap: 0, lets: 0, skip: null, into: null, out: null }); }
  /** is a vehicle of the streets within d metres of x, z? */
  at(x, z, d) { for (const c of this.cars) if ((c.x - x) ** 2 + (c.z - z) ** 2 < (d + c.hl) ** 2) return true; return false; }
  free(c) { for (const o of c.zones) if (o.held) this.release(c, o); }
  remove(c) { this.free(c); const i = this.cars.indexOf(c); if (i >= 0) this.cars.splice(i, 1); this.D.gone?.(c); }
  reset() { this.walkers.reset(); for (const c of this.cars.slice()) this.remove(c); this.fresh = true; this.claims.length = 0; }
  /** after a fall: room for the rider */
  clear(x, z) { for (const c of this.cars.slice()) { c.halt = false; if (c.hazard > 0) c.hazard = 4; if (Math.hypot(c.x - x, c.z - z) < c.hl + 9) this.remove(c); } }
  /** do c and o stand less than g metres apart along the road and .3 m beside each other? */
  beside2(c, o, g) { const dx = o.x - c.x, dz = o.z - c.z, C = Math.abs(o.ch * c.ch + o.sh * c.sh), S = Math.sqrt(Math.max(0, 1 - C * C)); return Math.abs(dx * c.ch + dz * c.sh) < c.hl + o.hl * C + o.hw * S + g && Math.abs(dz * c.ch - dx * c.sh) < c.hw + o.hw * C + o.hl * S + .32; }
  /** can the rider not see the place x, z, because houses stand between? */
  hidden(x, z, most = 2) { const r = this.D.rider, dx = x - r.x, dz = z - r.z, l = Math.hypot(dx, dz); let deep = 0; for (let u = 12; u < l - 6; u += 7) { if (this.town.outside(r.x + dx / l * u, r.z + dz / l * u) > 7) { if (++deep > most) return true; } else deep = 0; } return false; }
  /** keeps the right number of vehicles near the rider */
  // Keep the map order used for random choices. Both crowds fit inside LIVE.
  nearSpots(r) {
    if (Math.abs(r.x - this.spotX) <= 50 && Math.abs(r.z - this.spotZ) <= 50) return this.nearby;
    this.spotX = r.x; this.spotZ = r.z;
    this.nearby.length = 0;
    for (const o of this.spots) if (Math.abs(o.x - r.x) <= LIVE + 51 && Math.abs(o.z - r.z) <= LIVE + 51) this.nearby.push(o);
    return this.nearby;
  }
  crowd() {
    const D = this.D, r = D.rider, near = this.places, dist = this.dist, mine = this.own && bazaar(this.own) ? this.own : null, part = o => (D.level === 'rush' ? o.rush : 1) * (D.night ? o.night : 1); let m = 0, many = 0; for (const o of this.nearSpots(r)) { const d = Math.hypot(o.x - r.x, o.z - r.z); if (o.cars && d < (mine && o.S.name !== mine ? 125 : LIVE) && o.w > 2.5) { m += o.cars * (o.S.oneway ? .006 : .01) * part(o); dist[many] = d; near[many++] = o; } }
    const [per, town, isb] = LEVEL[D.level] ?? LEVEL.normal, most = many && near[0].S.pack ? isb : town; this.want = Math.min(most, Math.round(m * per)); let far = 0; const own2 = this.own;
    for (const c of this.cars.slice()) { const d = Math.hypot(c.x - r.x, c.z - r.z); if (d > GONE || c.end && c.v < .3 && d > 60 || c.still > 45 && d > 80) this.remove(c); else if (far < 2 && d > 75 && this.cars.length > this.want * .85 && m * per > most && (c.x - r.x) * c.ch + (c.z - r.z) * c.sh > 0 && !c.zones.some(o => o.held) && (d > 125 || !(own2 && this.town.near(c.x, c.z).some(q => q.S.name === own2 && q.e < 0))) && this.hidden(c.x, c.z)) { far++; this.remove(c); } } // more streets than vehicles: who drives away behind the houses comes back near the rider
    if (!many) { this.fresh = true; return; } if (this.fresh) { let least = 1e9; for (let i = 0; i < many; i++) least = Math.min(least, dist[i]); if (least > 100) this.fresh = false; } /* the rider comes from bare streets: they come in as always, not all at once in his sight */ let own = null; for (const q of this.town.near(r.x, r.z)) if (!own || q.e < own.e) own = q; this.own = own = own?.S.name; /* most of them drive on the street where he rides */ const g = Math.hypot(r.gx, r.gz) || 1; for (let i = 0; i < (this.fresh ? 400 : 12) && this.cars.length < this.want; i++) {
      const j = this.rnd() * many | 0, d = dist[j], o = near[j], ahead = ((o.x - r.x) * r.gx + (o.z - r.z) * r.gz) / (g * (d || 1)); if (this.rnd() > o.cars * part(o) / 105 * (m * per < most || own && o.S.name === own ? 1 : .12) * (this.fresh ? clamp(1.3 - d / 130, .12, 1) : 1)) continue; if (this.fresh ? d < 16 : d < FAR ? d < 62 || !this.hidden(o.x, o.z) : ahead < -.2 && r.v > 1) continue;
      const way = o.S.oneway || this.rnd() < .5 ? 1 : -1, c = this.add(o.S, o.s, way); if (!c) continue; if (!this.fresh && d < FAR + 6 && !(this.hidden(c.x, c.z) && this.hidden(c.x + c.ch * 3, c.z + c.sh * 3))) { this.remove(c); continue; } if (this.fresh) { c.age = 9; c.grow = 1; }
      if (c.bike && o.w > 5) for (let k = this.rnd() < .5 ? 1 : this.rnd() < .4 ? 2 : 0; k > 0 && this.cars.length < this.want; k--) { const e = o.s - way * (k * 2.6 + this.rnd(-1.4, 1)), at = o.S.path.at(clamp(e, 0, o.S.path.length - 1), {}); if (!this.fresh && d < FAR + 6 && !this.hidden(at.x, at.z)) continue; const b = this.add(o.S, e, way, this.bike(), (c.like + .5 * k + this.rnd(-.1, .1)) % 1, c.v0 * this.rnd(.97, 1.04)); if (b && this.fresh) { b.age = 9; b.grow = 1; } } } // bikes ride in twos and threes
    this.fresh = false;
  }
  bike() { for (let i = 0; i < 30; i++) { const k = this.pick(); if (k?.bike) return k; } return this.pick(); }

  // ---- from Murree Road into a street and back ----
  mouths() {
    const D = this.D, r = D.rider; for (const N of this.town.joins) { if ((N.x - r.x) ** 2 + (N.z - r.z) ** 2 > 240 ** 2) continue; const road = D.roads.findIndex((R, i) => (R.way?.id ?? (i ? 'south' : 'north')) === N.join.road); if (road < 0) continue;
      for (const c of D.lists[road].slice()) {
        const d = N.join.s - c.s; if (d < -20 || d > 70 || c.loop) continue;
        if (c.asked2 !== N && d > 30 && d < 62) { c.asked2 = N; const p = D.roads[road].at(c.s, this.p); if (c.kind.big || c.lat - c.hw > -p.w / 2 + 1.9 || c.stopAt != null || this.cars.length > this.want * 1.25 || this.rnd() > .4) continue; const h = p.a, l = N.ends.flatMap(e => [1, -1].map(g => ({ S: e.S, s: e.s, d: g }))).filter(o => (o.d > 0 ? o.S.path.length - o.s : o.s) > 20 && !(o.S.oneway && o.d < 0) && this.fits(c.kind, o.S, o.s + o.d * 8) && this.leads(c, o.S, o.s, o.d)).map(o => ({ ...o, bend: wrap(o.S.path.at(clamp(o.s + o.d * 8, 0, o.S.path.length - 1), this.p).a + (o.d < 0 ? Math.PI : 0) - h) })).filter(o => o.bend < .2 && o.bend > -2.2); if (l.length) { c.into = l[this.rnd() * l.length | 0]; c.into.N = N; c.was = c.v0; c.like = 0; } }
        const I = c.into; if (!I || I.N !== N) continue; const start = Math.abs(I.bend) < .7 ? 12 : 6.5; c.ind = -1; c.v0 = Math.min(c.was, Math.sqrt((I.bend < -1.3 ? 6 : 16) + 5 * Math.max(0, d - start))); if (d > start) continue;
        if (d < start - 5 || c.v > 6) { /* past it, or still too fast */ c.into = null; c.v0 = c.was; continue; } if (this.beside(c, N)) { c.v0 = Math.min(c.v0, 1); continue; } this.enter(c, I);
      } }
  }
  /** is somebody on the left of c, or in the mouth? Then it does not turn in now */
  beside(c, N) { const D = this.D, m = D.me[c.road], left = (s, l, hl, hw) => s + hl > c.s - 9 && s - hl < c.s + c.hl + 7 && l - hw < c.lat; if (m.seen && left(m.s, m.lat, m.hl + Math.max(0, m.v) * 1.2, m.hw)) return true; for (const q of D.lists[c.road]) if (q !== c && (left(q.s + q.v * .8, q.lat, q.hl + q.v * .8, q.hw) || Math.abs(q.s - c.s) < q.hl + c.hl + .4 && Math.abs(q.lat - c.lat) < q.hw + c.hw + (c.bike ? .3 : .6) /* its tail swings out */)) return true; return this.claims.some(e => e[1].nodes.includes(N)); }
  enter(c, I) {
    const D = this.D, L = D.lists[c.road], was = c.was, { x, z, h, v, grow } = c, p = D.roads[c.road].at(c.s, this.p); L.splice(L.indexOf(c), 1); D.cars.splice(D.cars.indexOf(c), 1); c.home = c.road; this.ours(c); c.v = v; c.grow = grow; c.v0 = clamp(was * .8, 3, 10.5);
    c.x = x ?? p.x + p.rx * c.lat; c.z = z ?? p.z + p.rz * c.lat; c.h = h ?? p.a; c.line.x.push(c.x - Math.cos(c.h)); c.line.z.push(c.z - Math.sin(c.h)); c.line.y.push(p.y); c.line.x.push(c.x); c.line.z.push(c.z); c.line.y.push(p.y); c.u = c.pu = 1; const s = I.s + I.d * (Math.abs(I.bend) < .7 ? 13 : 7.5), [X, Z, H] = this.spot(c, I.S, s, I.d); this.curve(c, X, Z, H, c.h); const zone = new Zone(I.N, 1, c.line.x.length - 1, I.bend, -1, [I.N], -1, true, this.t, c.home); c.zones.push(zone); this.hold(c, zone); c.leg = new Leg(I.S, I.d, s); this.extend(c); this.cars.push(c);
  }
  /** may c drive on to the big road now? */
  /** a ramp of Islamabad that runs into the big road beside it: metres along the big road where its line meets that road, or null. The two drive side by side from there to o.s */
  zip(c, o) { if (!(Math.abs(o.bend) < .6 && o.N.ends.some(e => e.S.pack))) return null; const i = clamp(Math.round(o.a), 0, c.line.x.length - 1); return (o.s0 ??= Math.min(o.s - 1, this.D.where(o.road, c.line.x[i], c.line.z[i], o.s).s)); }
  gap(c, o) {
    const D = this.D, w = Math.max(c.wait, Math.min(c.queued, 40) * .6) /* the time in the row counts too: he does not start to be patient again at the line */, s0 = this.zip(c, o), merge = s0 !== null /* a ramp that runs into the road beside it: they let each other in like a zip */, need = merge ? (w > 10 ? .5 : w > 4 ? .8 : 1.3) : (w > 14 ? 1.2 : w > 6 ? 1.9 : 3) + Math.max(0, o.b - o.a - 20) / 6 /* a long slanted mouth takes longer */, side = D.roads[o.road].at(o.s, this.p), edge = -side.w / 2 + 2 * c.hw + 1.2, m = D.me[o.road], all = D.lists[o.road]; if (m.seen && m.lat - m.hw < edge + .4 && !(merge && m.lat < -side.w / 2) /* a rider who still stands on the ramp behind him is nobody to wait for */) { const d = o.s - m.s; if (d > -6 && d < 8 + Math.max(0, m.v) * 3.2) { c.nogap = m; return false; } }
    const waiting = !merge && o.b - o.a > 30 && w > 1 && !m.seen;
    for (const q of all) {
      if (q.lat - q.hw > edge) continue;
      const d = o.s - q.s, d0 = merge ? s0 - q.s : d;
      const space = merge ? (w > 6 && q.v < 2 ? .3 : 3) : (w > 9 || waiting && q.v < .4 ? 4 : 12);
      if (merge && (d0 < -(q.hl + c.hl + 2) && q.v > 2 && q.v > c.v - 1 /* he is past the start of the join and drives on: c follows him in */ || w > 2 && q.v < (w > 5 ? 2.2 : 1) && q.s + q.hl < s0 && !(q.noLet > 0) /* he stands before it: c first, then he */)) continue;
      if (d <= -(q.hl + c.hl + 3) || d0 >= q.hl + c.hl + space + q.v * need) continue;
      // The turn reserves the last ten metres of the kerb lane. A second
      // vehicle can follow into that space while the main road slows down.
      if (waiting && d - q.hl - c.hl > 11 + q.v * .5 + q.v * q.v / 6) continue;
      // A vehicle already past that line cannot stop there. Let it clear
      // the mouth while we cover the approach, unless it is slowing down.
      if (waiting && d < 8.5 + q.hl + c.hl && q.v >= 3 && q.acc > -.5 && d + q.hl + c.hl < 3 * q.v) continue;
      if (waiting) this.askGap(c, o, all, edge, o.s - 12);
      else if (merge && w > .5) this.askGap(c, o, all, edge, s0 - 6, 6); // like a zip: one from the road, one from the ramp
      c.nogap = q;
      return false;
    }
    if (merge) for (const q of all) if (q.letT > 0 && q.letIn?.c === c || q.v < 2.2 && s0 - q.s > 0 && s0 - q.s < 9) { q.letT = 0; q.noLet = 8; } // he has let one in: the next one asks the driver behind him
    return true;
  }
  // A continuous stream can leave a side street waiting forever. Ask the
  // next kerb lane driver with braking distance to let one vehicle through.
  // The side street still has to see a real gap before anybody moves.
  askGap(c, o, all, edge, stop, hard = 4) {
    const rear = stop - c.hl;
    for (let i = all.length - 1; i >= 0; i--) {
      const q = all[i], room = rear - q.s - q.hl;
      if (room > 65 || room < 1 || q.lat - q.hw > edge || q.noLet > 0) continue;
      if (q.letT > 0) {
        if (q.letIn?.c === c) q.letT = .5;
        return;
      }
      if (room < 4 + q.v * .7 + q.v * q.v / hard) continue;
      q.letIn = new Ghost(o.road, c, stop, c.hl, q.lat - q.hw, edge, rear, q.lat, 0);
      q.letT = .5;
      return;
    }
  }
  leave(c, o) {
    const D = this.D, w = D.where(o.road, c.x, c.z, o.s), lim = D.lim[o.road]; this.free(c); this.cars.splice(this.cars.indexOf(c), 1); if (!(w.s > lim[0] && w.s < lim[1]) || D.staged) { D.gone?.(c); return; }
    const p = D.roads[o.road].at(w.s, this.p); c.road = o.road; c.s = c.ps = w.s; c.lat = c.plat = c.aim = w.lat; c.yaw = wrap(c.h - p.a); c.want = null; c.ind = 0; c.stopAt = null; c.gap = null; c.out = null; c.think = .3; c.latV = 0; c.like = .2; c.v0 = D.pace(c.kind, false); c.hold = c.v0; c.into = null; c.asked2 = this.town.joins.find(n => n === o.N); D.lists[o.road].push(c); D.cars.push(c);
  }
  /** the rider on the last metres of a ramp of Islamabad: who comes behind him on Murree Road leaves him the kerb lane, as for a car from there */
  zipIn(G) {
    const { D, town } = this, r = D.rider; for (const N of town.joins) { if ((N.x - r.x) ** 2 + (N.z - r.z) ** 2 > 900 || !(r.v > 1)) continue; const e = N.ends.find(e => e.S.pack && e.S.b === N); if (!e) continue; const q = town.near(r.x, r.z).find(q => q.S === e.S); if (!q || q.e > 0 || e.s - q.s > 24) continue;
      const road = D.roads.findIndex((R, i) => (R.way?.id ?? (i ? 'south' : 'north')) === N.join.road); if (road < 0 || D.me[road].on) continue; const w = D.where(road, r.x, r.z, N.join.s); G.push(new Ghost(road, null, w.s, 1.1, -w.w / 2, -w.w / 2 + 2, w.s - 2, -w.w / 2, r.v, true)); }
  }
  // A stopped row must give up the same space as its leader. Otherwise
  // the next bike holds back the main-road vehicle the leader lets pass.
  yieldsAtMouth(c, o) {
    if (c.lets > 0) return true;
    for (let n = 0; n < 10 && c.still > 0 && c.v < .3; n++) {
      c = c.front;
      if (!c || c.road >= 0 || !c.zones.some(z => z.held && z.N === o.N && z.road === o.road)) break;
      if (c.lets > 0) return true;
    }
    return false;
  }
  /** does the way of c lead past the turning place N between u0 and u1, against the direction in which b stands there? */
  passes(c, N, b, u0, u1) {
    const T = c.line; for (let i = Math.max(0, Math.round(u0)); i < Math.min(T.x.length - 1, u1); i++)
      if ((T.x[i] - N.x) ** 2 + (T.z[i] - N.z) ** 2 < 9 && (T.x[i + 1] - T.x[i]) * b.ch + (T.z[i + 1] - T.z[i]) * b.sh < -.7) return true;
    return false;
  }
  /** Close behind the crossing somebody has waited for a while to turn round, into the lane where c goes on. c lets him in, one for each stop:
   *  else a steady stream out of the crossing holds the whole row behind him */
  turner(c, o) {
    if (o.nodes[0].back || o.road >= 0 || c.still > 12) return null;
    for (const b of this.cars) {
      const q = b.ask, N = q?.nodes[0]; if (b === c || !N?.back || b.still < 3 || this.t - b.whyT > 1 || !/^(no room|meets|crosses|somebody)/.test(b.why ?? '')) continue;
      if (this.passes(c, N, b, o.a, o.b + 14)) return b;
    }
    return null;
  }
  /** what the drivers of the big road see of the vehicles in a mouth */
  ghosts(G) {
    this.zipIn(G); if (!this.cars.length) return; const D = this.D; for (const c of this.cars) for (const o of c.zones) { const road = o.road >= 0 ? o.road : o.from ?? -1; if (road < 0 || !o.held) continue; const w = D.where(road, c.x, c.z, o.N.join.s), a = Math.abs(Math.cos(wrap(c.h - D.roads[road].at(w.s, this.p).a))), q = Math.sqrt(1 - a * a), hl = c.hl * a + c.hw * q, hw = c.hw * a + c.hl * q; const s0 = o.road >= 0 ? this.zip(c, o) : null; if (s0 !== null) { const s = Math.max(w.s, s0); G.push(new Ghost(road, c, s, c.hl, -w.w / 2, -w.w / 2 + 2 * c.hw + 1, s - c.hl - 1.5, -w.w / 2, c.v, true)); } /* who comes behind follows him in */ else if (o.road >= 0 && !this.yieldsAtMouth(c, o)) G.push(new Ghost(road, c, o.s - 5, c.hl + 5, -w.w / 2, -w.w / 2 + 2 * c.hw + (c.bike ? .7 : 1.5) /* a car swings wide in the turn */, o.s - c.hl - 10, -w.w / 2, c.v, true)); if (w.lat + hw < -w.w / 2 || w.lat - hw > w.w / 2) continue; G.push(new Ghost(road, c, w.s, hl, w.lat - hw, w.lat + hw, w.s - hl, w.lat - hw, c.v * a, true)); }
  }

  // ---- crossings ----
  hold(c, o) { o.held = true; o.turn = this.turns = (this.turns ?? 0) + 1; c.after = null; this.claims.push([c, o]); }
  release(c, o) { o.held = false; const i = this.claims.findIndex(e => e[1] === o); if (i >= 0) this.claims.splice(i, 1); }
  /** do two passages use the same crossing? */
  same(o, q) { for (const n of o.nodes) if (q.nodes.includes(n)) return true; return false; }
  /** do two lines over a crossing come so close that both vehicles would touch? Not when b, who drives over it now, is away from there well before a arrives */
  cuts(a, oa, b, ob) {
    if (oa.nodes[0].open != null && oa.nodes[0] === ob.nodes[0]) return this.joins(a, oa, b); // a roundabout
    const A = a.line, B = b.line, r = (a.hw + b.hw + .45 + (Math.abs(oa.bend) > .7 && !a.bike ? .4 : 0) + (Math.abs(ob.bend) > .7 && !b.bike ? .4 : 0)) ** 2 /* a car swings its corners out */, slow = b.v0 < 2.2 /* a cart: at walking speed it is known where it will be */, go = ob.held && b.v > (slow ? .5 : 1.3) && !(b.hit > 0) && !b.halt && b.u + b.hl > ob.a, v = a.v, W = this.when ??= [];
    if (go) { let t = (b.hl + 1) / Math.min(Math.max(b.v, slow ? .5 : 2), 3.5); for (let j = Math.max(0, Math.floor(b.u - b.hl)); j <= ob.b; j++) { if (j > b.u) t += 1 / (slow ? Math.max(.6, b.v * .9) : Math.max(1.4, Math.min(b.v + .5, 4.5, B.v[j] ?? 4.5))); W[j] = t; } } // when the tail of b is past each point; b is slow in a bend
    // order: 1 = a goes behind b, 2 = a is through before b comes, and b then follows a. Never both in one crossing
    let order = 0; const way = (T, i) => { const p = Math.max(0, i - 1), q = Math.min(T.x.length - 1, i + 1); return Math.atan2(T.z[q] - T.z[p], T.x[q] - T.x[p]); };
    for (let i = Math.max(0, Math.floor(oa.a)); i <= oa.b; i++) for (let j = Math.max(0, Math.floor(Math.max(ob.a, b.u - b.hl))); j <= ob.b; j++) if ((A.x[i] - B.x[j]) ** 2 + (A.z[i] - B.z[j]) ** 2 < r) {
      if (!go) return true; const d = Math.max(0, i - a.u - a.hl - 1), t = (Math.sqrt(v * v + 3.4 * d) - v) / 1.7; if (order !== 2 && t >= W[j] + .9) { order = 1; continue; } if (order === 1) return true;
      const e = i - a.u + a.hl + 1, own = v > 3 ? e / 3 : (e < 4 ? Math.sqrt(2 * e / 1.1) : 2.7 + (e - 4) / 3), his = (j - b.u - b.hl - 1) / Math.max(b.v, slow ? b.v0 * 1.2 : 4.6); if (own + 1 < his || order === 2 && Math.abs(wrap(way(A, i) - way(B, j))) < .7) { order = 2; continue; } return true; }
    return false;
  }
  /** a roundabout: b is in the way of a only when both come to the same place where a drives in at about the same time. Who is past it by then, or still far round, does not hold him: they follow each other. Gives that place on the line of a, or 0 */
  joins(a, oa, b) {
    const A = a.line, B = b.line, r = (a.hw + b.hw + .45) ** 2, i0 = Math.max(0, Math.floor(oa.a)), i1 = Math.min(oa.b, oa.a + 11, A.x.length - 1), j0 = Math.max(0, Math.floor(b.u - b.hl)), j1 = Math.min(B.x.length - 1, b.u + b.hl + 30), v = a.v;
    for (let i = i0; i <= i1; i++) { const d = Math.max(0, i - a.u - a.hl), ta = (Math.sqrt(v * v + 3.4 * d) - v) / 1.7;
      for (let j = j0; j <= j1; j++) if ((A.x[i] - B.x[j]) ** 2 + (A.z[i] - B.z[j]) ** 2 < r && (j - b.u - b.hl) / Math.max(b.v, 2.5) < ta + 1.3 && (j - b.u + b.hl) / Math.max(b.v, 1) > ta - .5) return i + 1; }
    return 0;
  }
  /** he has started, but his nose is not in the ring yet: metres to the place where somebody who is in it comes past */
  yields(c, o) {
    let g = 99; for (const [b, q] of this.claims) if (b !== c && b.line && q.nodes[0] === o.nodes[0] && b.u + b.hl > q.a + 8 && !(b.still > 1 && (this.waits(b, c) || b.still > 5 && c.still > 5)) /* who stands because of c, or has stood for long, does not come past: else both wait for ever */) { const i = this.joins(c, o, b) - 1; if (i >= 0 && i > c.u + c.hl + .2) g = Math.min(g, i - c.u - c.hl - .3); } return Math.max(.05, g);
  }
  /** the same for a crossing close by: only when they do not simply follow each other */
  meet(a, oa, b, ob) { const A = a.line, B = b.line, r = (a.hw + b.hw + .45) ** 2, way = (T, i) => { const p = Math.max(0, i - 1), q = Math.min(T.x.length - 1, i + 1); return Math.atan2(T.z[q] - T.z[p], T.x[q] - T.x[p]); }; for (let i = Math.max(0, Math.floor(oa.a)); i <= oa.b; i++) for (let j = Math.max(0, Math.floor(Math.max(ob.a, b.u - b.hl))); j <= ob.b; j++) if ((A.x[i] - B.x[j]) ** 2 + (A.z[i] - B.z[j]) ** 2 < r) return Math.abs(wrap(way(A, i) - way(B, j))) > .6; return false; }
  /** does b stand in the row behind c? */
  waits(b, c) { for (let q = b, i = 0; i < 12; i++) { if (q.v > .3 || !(q = q.front ?? (q.leg?.S.pack && q.ask && !q.ask.held && q.why?.startsWith('row behind') ? q.ahead : null) /* he stands beside the first of his row: that one is not in front of him, but he waits for it */)) return false; if (q === c) return true; } return false; }
  /** b stands behind c, or right against him, or behind the rider who has stood in the row behind c for some seconds: he cannot move before c does */
  blocked(b, c) { return this.waits(b, c) || !!c.leg?.S.pack /* not in the bazaars */ && b.v < .5 && (b.by === c.id && b.still > 3 && c.still > 3 || (b.by === 'rider' || b.still > 3) && this.rs > 3 && this.fore(c) && this.back(b)); }
  /** does b stand behind the rider? */
  back(b) { const r = this.D.rider; return (b.x - r.x) * Math.cos(this.rh) + (b.z - r.z) * Math.sin(this.rh) < 0; }
  /** b waits for one who crosses his way and who himself stands behind c: if c lets b go first, nobody ever moves */
  stuck(b, c) { return !!b.crossed && !!b.why?.startsWith('crosses') && this.cars.includes(b.crossed) && this.blocked(b.crossed, c); }
  /** Only the mouth of a very narrow lane, or of two close together, and nobody uses it now: the row may close up in front of it and need not keep it clear. */
  quiet(c, o) {
    const road = o.way >> 1;
    if (Math.abs(o.bend) > .4) return false;
    for (const N of o.nodes) {
      if (N.open != null) return false;
      let thin = this.thin.get(N);
      if (thin === undefined) {
        thin = N.ends.every(e => e.S.id === road || !allowed(ANY, e.S, this.town) || e.S.path.at(clamp(e.s, 0, e.S.path.length - .01), {}).w < 2.5);
        this.thin.set(N, thin);
      }
      if (!thin) return false;
    }
    for (const b of this.cars) {
      if (b === c) continue;
      if (b.leg && b.leg.S.id !== road) for (const N of o.nodes) for (const e of N.ends) if (e.S === b.leg.S) return false; // somebody drives in the lane
      for (const q of b.zones) if ((q.way >> 1 !== road || Math.abs(q.bend) > .4) && q.b > b.u - b.hl && this.same(o, q)) return false; // or turns into it
    }
    return true;
  }
  /** b has no room only because somebody has just turned in before him and still drives away: he goes next, or one after the other slips in from the side */
  clears(b) { return !!b.why?.startsWith('no room') && !!b.full && b.full.v > 1 && this.cars.includes(b.full); }
  /** the rider has stood for some seconds: does c stand in the row in front of him? This row then goes first, so that he never waits long */
  led(c) { return this.urged && this.fore(c); }
  /** does c stand in the row in front of the rider? */
  fore(c) { const r = this.D.rider, C = Math.cos(this.rh), Z = Math.sin(this.rh), dx = c.x - r.x, dz = c.z - r.z, a = dx * C + dz * Z; return a > 0 && a < 70 && Math.abs(dz * C - dx * Z) < 5 && c.ch * C + c.sh * Z > .5; }
  /** Only ramps beside a wide road of Islamabad: all ways run the same way there, and nobody crosses anybody */
  beside4(N) {
    if (N.slant !== undefined) return N.slant; const on = N.ends.find(e => this.wide2(e.S)), way = e => { const b = e.s > e.S.path.length / 2 && e.s > e.S.path.length - 8 ? -1 : 1; return e.S.path.at(clamp(e.s + b * 6, 0, e.S.path.length - 1), {}).a; };
    return (N.slant = !!on && !N.join && N.ends.every(e => e.S.pack && e.S.oneway && Math.cos(way(e) - way(on)) > .75));
  }
  /** c comes from a ramp: is the lane free where his line meets the wide road? After some seconds a smaller gap is enough */
  slips(c, o) {
    const T = c.line, at = i => { i = clamp(Math.round(i), 1, T.x.length - 1); const x = T.x[i], z = T.z[i], h = Math.atan2(z - T.z[i - 1], x - T.x[i - 1]); return [x, z, Math.cos(h), Math.sin(h)]; }, [x, z, C, Z] = at(o.b), w = Math.max(c.wait, c.still, c.queued ?? 0) /* the time in the row counts too, or every one of the row waits again for a big gap */, long = (o.b - o.a) * (w > 5 ? .35 : w > 2 ? .6 : 1), need = w > 5 ? .3 : w > 2 ? .8 : 1.6;
    for (const b of this.cars) { if (b === c || !b.broad || Math.abs(b.x - x) > 90 || Math.abs(b.z - z) > 90 || Math.abs(b.y - c.y) > 3) continue; const dx = b.x - x, dz = b.z - z, on = dx * C + dz * Z, lat = dz * C - dx * Z; if (Math.abs(lat) < c.hw + b.hw + .6 && on > -long - b.hl - 2 - b.v * need && on < b.hl) return false; } return true;
  }
  /** c moves over from a ramp into the lane where the rider comes up beside him: how fast may he still be? He falls back behind the rider */
  beside5(c, o) {
    const r = this.D.rider, g = Math.hypot(r.gx, r.gz); if (!(r.v > .8) || !(g > .1) || c.u + c.hl < o.a || c.u - c.hl > o.b || Math.abs(r.x - c.x) > 30 || Math.abs(r.z - c.z) > 30) return 99;
    const C = r.gx / g, Z = r.gz / g, on = (r.x - c.x) * C + (r.z - c.z) * Z, lat = (x, z) => (z - r.z) * C - (x - r.x) * Z, now = lat(c.x, c.z); if (Math.abs(now) < c.hw + .2 /* right behind him: he follows */ || C * c.ch + Z * c.sh < .5 || on < -c.hl - 2.5 - Math.max(0, r.v - c.v) * 1.5 || on > c.hl + 2) return 99;
    const T = c.line, n = T.x.length - 1; for (let i = Math.max(1, Math.round(c.u)); i < c.u + c.hl + 14 && i <= n; i += 2) { const dx = T.x[i] - T.x[i - 1], dz = T.z[i] - T.z[i - 1], l = Math.hypot(dx, dz) || 1, q = lat(T.x[i] - dz / l * c.side, T.z[i] + dx / l * c.side); if (Math.abs(q) < c.hw + .8 || q * now < 0) return Math.max(0, r.v - 2.5); } return 99;
  }
  slanted(c, o) { return !!c.leg?.S.pack && o.road < 0 && o.nodes.every(N => this.beside4(N)); }
  /** does the rider go first at the crossing o? Gives the reason, or null */
  rider(c, o) {
    const r = this.D.rider, mineS = c.leg?.S.pack && this.here(c)?.S, back = (r.x - c.x) * Math.cos(c.h) + (r.z - c.z) * Math.sin(c.h) < -c.hl && !(mineS && !this.town.near(r.x, r.z).some(q => q.S === mineS && q.e < 0)) /* beside a ramp he comes from behind too, but on the other road */; // the rider goes first, except when he follows c
    if (!back && !this.low) for (const N of o.nodes) { const R = N.open != null, k = Math.min(c.line.x.length - 1, Math.round(o.a) + 3), dx = r.x - (R ? c.line.x[k] : N.x), dz = r.z - (R ? c.line.z[k] : N.z), d = Math.max(0, Math.hypot(dx, dz) - (R ? 2 : N.r ?? 0)) /* a roundabout: only how close he is to this mouth */; if (R && r.v > .8) { /* round the ring to this mouth */ const e = Math.atan2(r.z - N.z, r.x - N.x), up = N.way * (Math.atan2(c.line.z[k] - N.z, c.line.x[k] - N.x) - e), u = up - 2 * Math.PI * Math.floor(up / (2 * Math.PI)); if (Math.hypot(r.x - N.x, r.z - N.z) < N.r + 4 && u * N.r < 4 + r.v * 2.2) return 'the rider comes'; } if (r.v > .8 && dx * r.gx + dz * r.gz < 0 && d < (R ? 3 : 7) + r.v * (R ? 2 : Math.max(Math.abs(o.bend) > .35 ? 3.6 : 1.9, N.ends?.[0]?.S.pack ? Math.min(5, (o.b - c.u + c.hl) / 5) /* a slanted way in from a ramp of Islamabad takes this long */ : 0))) return 'the rider comes'; /* a turn takes longer than going straight on */ if (d < 6 && c.wait < (this.rs > 5 && this.rs < 25 && -dx * r.gx - dz * r.gz > 0 && (c.x - r.x) * r.gx + (c.z - r.z) * r.gz < .5 * Math.hypot(c.x - r.x, c.z - r.z) * Math.hypot(r.gx, r.gz) /* not somebody who stands in front of him */ ? 12 : 5) /* he has waited for a gap for a while: now they let him go */) return 'the rider stands there'; }
    return null;
  }
  /** may c drive over the crossing o now? */
  may(c, o) {
    const R = this.rounds.size ? this.roundOf(o) : null; if (R) return this.intoRound(c, o, R);
    const slant = this.slanted(c, o); if (slant && c.broad) return (o.ready = true); /* the stream of the wide road never waits for a ramp, and who takes a ramp just leaves it */
    o.ready = true; const him = this.rider(c, o); if (him) return this.no(c, him);
    const led = this.led(c); if (!led && !slant && this.urged) for (const b of this.cars) { const k = b.ask; if (b !== c && k && !k.held && k.way !== o.way && this.led(b) && (!/^(row|no room|after|lets)/.test(b.why ?? '') || this.clears(b)) && !this.stuck(b, c) && this.same(o, k) && this.cuts(c, o, b, k)) { o.ready = false; return this.no(c, 'lets the row of the rider go: ' + b.id); } }
    if (!led && !slant) { const b = this.turner(c, o); if (b) { o.ready = false; return this.no(c, 'lets in ' + b.id); } }
    const mine = o.a - c.u - c.hl; if (c.after && (this.t > c.afterT || !this.cars.includes(c.after))) c.after = null; if (c.after) { o.ready = false; return this.no(c, 'after ' + c.after.id); } // his neighbour goes first
    // His number for the turn: the moment he stopped, and eight seconds for each metre to the line. He gets it once
    // when he stops. While he waits he still rolls some millimetres, and two who look at each other in turn would
    // each find the other one nearer and both wait.
    if (o.mark !== c.stood || mine < o.markD - .5 /* the row moved up */) { o.mark = c.stood; o.markD = mine; o.turnAt = c.stood + mine * 8; }
    // the row keeps its order. Looked at first: who stands behind somebody is not ready, and the others do not wait for him
    for (const b of this.cars) if (b !== c && b.after !== c && !this.heeds(b, c) && !(b.why === 'row beside ' + c.id && this.t - b.whyT < 1) && !(Math.abs(o.bend) < .35 && b.ask && Math.abs(b.ask.bend) < .35 && b.ask.way === o.way && (b.x - c.x) * c.ch + (b.z - c.z) * c.sh > b.hl + c.hl + 3 && o.nodes.every(N => this.idle(N))) /* he only drives ahead in the same row, past bare lanes where nobody crosses */ /* before a U-turn the one on the left goes first, and he waits for c */) for (const q of b.zones) if (!q.held && q.way === o.way && q.b > b.u && !(b.ask && b.ask !== q && b.ask.way === o.way && b.ask.nodes[0] === o.nodes[0]) /* both stand at the same line: only that line decides. A car that asks for three crossings at once was also compared with the next crossing of the bike beside it: each found the other first, and both stood for good */ && this.same(o, q)) { const his = q.a - b.u - b.hl, full = q.nodes[0] === o.nodes[0] && mine < 2.5 && his < 2.5 && b.ask === q && this.t - b.whyT < 1 && b.why?.startsWith('no room') /* both stand at the line and he has no room behind the crossing: c does not wait for him. A bike that had pushed in before him waited for c, he for the bike and c for him */, more = q.nodes[0] === o.nodes[0] && mine < 2.5 && his < 2.5 && b.ask === q && !/^(no room|after|the rider|lets)/.test(b.why ?? '') ? o.turnAt - (q.mark === b.stood ? q.turnAt : b.stood + his * 8) || (c.id - b.id) * 1e-6 : 0 /* both stand at the line: one number for each, seconds of waiting less eight for each metre to the line. Neither time nor place may change while they wait. Comparing them pair by pair let three wait for each other in a circle. So who has waited clearly longer goes first, not the bike that comes up beside him later */, first = full ? false : more ? more > 0 : q.nodes[0] === o.nodes[0] ? his < mine - .01 || Math.abs(his - mine) <= .01 && b.id < c.id : (b.x - c.x) * c.ch + (b.z - c.z) * c.sh > 1 && b.ch * c.ch + b.sh * c.sh > .3 && Math.abs(b.x - c.x) < 32 && Math.abs(b.z - c.z) < 32 /* not somebody who comes round to here much later */; if (first && !(c.leg?.S.pack && this.waits(b, c)) /* a wide one stops earlier before the join, so he can stand behind c and still look like the first */ && !((k => Math.abs(k) > c.hw + b.hw + .2 && (o.bend - q.bend) * Math.sign(k) < -.6)((b.z - c.z) * c.ch - (b.x - c.x) * c.sh)) /* one turns left on the left, the other right on the right: their ways do not meet */ && this.cuts(c, o, b, q) /* side by side with ways that never come close: both may go */) { o.ready = false; c.ahead = b; return this.no(c, 'row behind ' + b.id); } }
    // a side lane has waited long for a place in the street where c goes too: now he gets it
    if (!led && !slant && o.nodes[0].open == null) for (const b of this.cars) if (b !== c && b.ask && !b.ask.held && !this.heeds(b, c) && b.still > 10 && b.still < 120 && b.still > c.still + 3 && b.ask.way !== o.way && !/^(row|no room|after|lets)/.test(b.why ?? '') /* only somebody who could go: else they let each other in, in a circle, and nobody starts */ && !this.stuck(b, c) && this.same(o, b.ask) && (this.exit(c, o, b, b.ask) || this.cuts(c, o, b, b.ask))) { o.ready = false; return this.no(c, 'lets in ' + b.id); }
    // somebody still stands in the middle of this passage and waits for his next crossing: he goes first
    for (const b of this.cars) if (b !== c && b.v < 4 && b.ask && !b.ask.held && b.ask.way !== o.way /* who stands beside him at the same mouth is his row */ && this.same(o, b.ask)) for (let i = Math.max(0, Math.floor(o.a)), T = c.line; i <= o.b; i++) if ((T.x[i] - b.x) ** 2 + (T.z[i] - b.z) ** 2 < (c.hw + b.hw + (c.bike ? .3 : .75)) ** 2) { o.ready = false; return this.no(c, 'stands in the way: ' + b.id); }
    if (slant && !this.slips(c, o)) { o.ready = false; return this.no(c, 'no gap'); }
    // he turns round in his street: whoever comes up on the other side drives past first. That one has no crossing here and would see him late
    if ((o.nodes[0].back || this.uTurn(o)) && !c.leg?.S.pack) { const at = o.nodes[0], S = c.leg?.S; for (const b of this.cars) if (b !== c && b.v > 1 && b.leg?.S === S && b.ch * c.ch + b.sh * c.sh < -.5) { const on = (at.x - b.x) * b.ch + (at.z - b.z) * b.sh; if (on > -b.hl - 3 && on < b.v * (c.still > 25 ? 2 : 3.5) + 4) return this.no(c, 'somebody comes: ' + b.id); } }
    if (o.nodes[0].back) for (const b of this.cars) if (b !== c && b.line && b.still < 6 && b.zones.some(q => q.held && !q.nodes[0].back && q.b > b.u - b.hl && q.a < b.u + b.hl + 20 && this.passes(b, o.nodes[0], c, b.u, q.b + 14))) return this.no(c, 'somebody comes: ' + b.id); // he has his turn at the crossing, and from there he comes straight past here
    if (o.nodes[0].back || this.uTurn(o)) for (const b of this.cars) if (b !== c && b.v < 2 && b.after !== c && (b.z - c.z) * c.ch - (b.x - c.x) * c.sh < -.2 && b.still < 12 && !(/^row behind/.test(b.why ?? '') && this.t - b.whyT < 1) /* b itself waits for somebody in the row: three would wait in a circle */ && this.beside2(c, b, .6) && b.zones.some(q => !q.held && q.way === o.way && q.nodes[0] === o.nodes[0])) return this.no(c, 'row beside ' + b.id); /* b stands close on his left. In a U-turn to the right his tail swings out to the left and meets b: b goes first */
    for (const [b, q] of this.claims) if (b !== c && !(slant && b.broad) && !this.blocked(b, c) && Math.abs(b.x - c.x) < 90 && Math.abs(b.z - c.z) < 90) {
      o.seen = this.t; if (q.way === o.way && this.uTurn(o) && this.uTurn(q) && q.nodes[0] === o.nodes[0] && b.u - b.hl - q.a < 6 && b.u < q.b) return this.no(c, 'row in the turn ' + b.id); /* two bikes side by side cut each other off when they turn over to the other half: one after the other */
      if (this.same(o, q)) { if (!(q.way === o.way && (Math.abs(q.bend - o.bend) < .35 && q.a - b.u + b.hl < mine - .2 || b.v > .8 && (b.x - c.x) * c.ch + (b.z - c.z) * c.sh > b.hl + c.hl + .4 && !this.over(c, o, b, q) /* out of his own row and in front of him, driving: he follows, else one bike after the other goes in and the car waits for all of them */)) && this.cuts(c, o, b, q)) { c.crossed = b; return this.no(c, 'crosses ' + b.id); } } // out of the same street and the same way: they follow each other
      else if (this.meet(c, o, b, q)) return this.no(c, 'meets ' + b.id); } // crossings that lie close together
    for (const b of this.cars) if (b !== c && !(slant && b.broad) && !(led && !this.led(b))) { const k = b.ask; if (k && !k.held && (k.ready || this.t - (k.seen ?? -9) < 2.5) /* ready now, or a moment ago */ && k.way !== o.way && k.since < o.since && !this.heeds(b, c) && !this.stuck(b, c) && !(c.leg?.S.pack && this.waits(b, c)) /* his row stands because of c */ && (this.same(o, k) ? this.cuts(c, o, b, k) : b.still > 8 && Math.abs(b.x - c.x) < 90 && Math.abs(b.z - c.z) < 90 && this.meet(c, o, b, k)) /* also at the crossing beside it, or a stream there never lets him go */) { o.seen = this.t; return this.no(c, 'came later than ' + b.id); } } // first come, first served
    if (o.nodes[0].open != null && this.claims.filter(e => e[1].nodes[0] === o.nodes[0]).length > 9) return this.no(c, 'the ring is full');
    if (o.road < 0 || this.gap(c, o)) return true; o.ready = false; return this.no(c, 'no gap');
  }
  /** the large roundabout that this passage touches, or null */
  roundOf(o) { for (const N of o.nodes) for (const e of N.ends) { const R = this.rounds.get(e.S); if (R) return R; } return null; }
  /** A large roundabout, like the one of Faisal and Jinnah Avenue, is a street that ends where it begins. Who drives round goes first.
   *  Who comes from outside waits for a gap, and while it holds one vehicle for each 8 m: when it is full nobody can leave it, and all stand for good */
  intoRound(c, o, R) {
    o.ready = true; if (o.way >> 1 === R.id) return true;
    const him = this.rider(c, o); if (him) return this.no(c, him);
    const on = b => Math.abs(Math.hypot(b.x - R.x, b.z - R.z) - R.r) < R.w;
    if (R.at !== this.n) { R.at = this.n; R.n = 0; for (const b of this.cars) if (on(b)) R.n++; }
    if (R.n >= R.most) return this.no(c, 'the roundabout is full');
    const T = c.line, i = clamp(Math.round(o.b), 1, T.x.length - 1), x = T.x[i], z = T.z[i], h = Math.atan2(z - T.z[i - 1], x - T.x[i - 1]), C = Math.cos(h), Z = Math.sin(h);
    const w = Math.max(c.wait, c.still, c.queued ?? 0), long = (o.b - o.a) * (w > 10 ? .15 : w > 5 ? .3 : w > 2 ? .5 : .8), need = w > 10 ? .3 : w > 5 ? .5 : w > 2 ? .9 : 1.4; // the longer he waits the smaller a gap he takes, and those on it let him in
    for (const b of this.cars) {
      if (b === c || Math.abs(b.x - x) > 60 || Math.abs(b.z - z) > 60 || !on(b)) continue;
      const dx = b.x - x, dz = b.z - z, far = dx * C + dz * Z, lat = dz * C - dx * Z;
      if (far < b.hl + 1 && far > -long - b.hl - 2 - b.v * need && Math.abs(lat) < c.hw + b.hw + .6 + Math.max(0, -far) * .35 /* he comes round a bend */) return this.no(c, 'no gap');
    }
    // who is on his way in or round already: never across his path, only behind him in the same row
    for (const [b, q] of this.claims) {
      if (b === c || Math.abs(b.x - c.x) > 60 || Math.abs(b.z - c.z) > 60 || !this.same(o, q) || q.way >> 1 === R.id && b.hl < 2.8 && w > 4 /* the gap above is enough for a short one who drives round */) continue;
      const ahead = (b.x - c.x) * c.ch + (b.z - c.z) * c.sh > b.hl + c.hl + .4;
      if (q.way === o.way && !ahead && b.u + b.hl > q.a - 4 && (b.hl > 2.4 || c.hl > 2.4)) return this.no(c, 'crosses ' + b.id); // the tail of a long one swings: nobody drives in beside it
      if (!(q.way === o.way && ahead && !this.over(c, o, b, q)) && this.cuts(c, o, b, q)) { c.crossed = b; return this.no(c, 'crosses ' + b.id); }
    }
    return true;
  }
  /** b drives in front of c, but on its left or right, and turns over to the other side: its way goes across the way of c */
  over(c, o, b, q) { const k = (b.z - c.z) * c.ch - (b.x - c.x) * c.sh; return Math.abs(k) > (c.hw + b.hw) * .8 && (q.bend - o.bend) * Math.sign(k) < -.5; }
  /** do both come out into the same street, the same way? */
  exit(c, o, b, q) { const e = (c, o) => { const T = c.line, i = Math.round(o.b) + 3; return i < T.x.length ? [T.x[i], T.z[i]] : null; }, x = e(c, o), y = e(b, q); return !!x && !!y && Math.hypot(x[0] - y[0], x[1] - y[1]) < 2.2; }
  /** the speed of somebody beside c who comes too close to it in the next metres, or null */
  pinched(c) {
    const T = c.line, ahead = (l, u, side) => { const i = Math.min(l.x.length - 2, Math.max(1, Math.round(u))), dx = l.x[i + 1] - l.x[i - 1], dz = l.z[i + 1] - l.z[i - 1], d = Math.hypot(dx, dz) || 1; return [l.x[i] - dz / d * side, l.z[i] + dx / d * side, dx / d, dz / d]; };
    const meet = (b, hl, hw, at) => {
      // Fall back only if the two paths actually close on each other.
      let width = c.hw + hw + .12;
      if (b && (c.bike || b.bike) && b.ch * c.ch + b.sh * c.sh > .999) {
        const dx = b.x - c.x, dz = b.z - c.z;
        if (Math.abs(dx * c.ch + dz * c.sh) < c.hl + hl + .4)
          width = Math.min(width, Math.max(c.hw + hw, Math.abs(dz * c.ch - dx * c.sh) - .01));
      }
      for (const k of [3, 6, 10]) { const p = ahead(T, c.u + k, c.side), q = at(k); if (!q) return false; const dx = q[0] - p[0], dz = q[1] - p[1]; if (Math.abs(dz * p[2] - dx * p[3]) < width && Math.abs(dx * p[2] + dz * p[3]) < c.hl + hl + .4) return true; } return false; };
    // In a roundabout he comes in at a wide angle: then he gives way to who has been in the ring longer.
    const ring = c.zones.find(inRing), joins = b => { const q = ring && b.zones?.find(inRing); return !!q && q.nodes[0] === ring.nodes[0] && b.u - q.a > c.u - ring.a + 1; };
    for (const b of this.cars) { const dx = b.x - c.x, dz = b.z - c.z; if (Math.abs(dx) + Math.abs(dz) > 9 || b === c || b.v < 1) continue; const same = b.ch * c.ch + b.sh * c.sh; if (same < .7 && !(same > .2 && joins(b))) continue; const a = dx * c.ch + dz * c.sh + b.hl - c.hl; if (a < 0 || a === 0 && b.id > c.id || a > c.hl * 2 + b.hl * 2 + 1) continue; if (meet(b, b.hl, b.hw, k => ahead(b.line, b.u + k, b.side))) return b.v; }
    const r = this.D.rider, dx = r.x - c.x, dz = r.z - c.z, g = Math.hypot(r.gx, r.gz); if (r.v < 1 || g < .1 || Math.abs(dx) + Math.abs(dz) > 8 || (r.gx * c.ch + r.gz * c.sh) / g < .7) return null; const a = dx * c.ch + dz * c.sh + 1.05 - c.hl; if (a < -.6 || a > c.hl * 2 + 3) return null;
    const o = this.town.near(r.x, r.z).find(o => o.e < 0 && Math.abs(Math.cos(this.town.dir(o)) * r.gx + Math.sin(this.town.dir(o)) * r.gz) > .8 * g); if (!o) return null; const d = Math.cos(this.town.dir(o)) * r.gx + Math.sin(this.town.dir(o)) * r.gz > 0 ? 1 : -1;
    return meet(null, 1.05, .45, k => { const s = o.s + d * k; if (s < 0 || s > o.S.path.length - .1) return null; const p = o.S.path.at(s, this.p), l = o.lat * p.w / o.w; return [p.x + p.rx * l, p.z + p.rz * l]; }) ? r.v : null;
  }
  /** does b drive on, with its next crossing already its own? */
  leaves(b) { return !!b?.zones && !b.ask && !this.queue(b) && !b.zones.some(o => !o.held && o.b > b.u && o.a - b.u < 26); }
  /** does everybody in the short piece from the crossing o to the next one drive, and is it long enough for them and for c, also when they all stop at its end? */
  holds(c, o) {
    const T = c.line; let end = T.x.length - 1; for (const q of c.zones) if (q !== o && !q.held && q.a > o.b && q.a < end) end = q.a;
    let left = end - o.b - c.hl * 2 - 1.5; if (left < 0) return false;
    for (const b of this.cars) { if (b === c || Math.abs(b.x - c.x) > 45 || Math.abs(b.z - c.z) > 45 || Math.abs(b.y - c.y) > 3) continue; const r = (c.hw + b.hw + .4) ** 2;
      for (let i = Math.max(1, Math.floor(c.u + c.hl)); i < end; i++) if ((T.x[i] - b.x) ** 2 + (T.z[i] - b.z) ** 2 < r) { if (b.v < 1.5 || (T.x[i + 1] - T.x[i - 1]) * b.ch + (T.z[i + 1] - T.z[i - 1]) * b.sh < 0) return false; /* a queue stands there already, or he comes towards c */ left -= b.hl * 2 + 1.2; break; }
      if (left < 0) return false; } return true;
  }
  /** why a vehicle waits at a crossing, for the tests */
  no(c, why) { c.why = why; c.whyT = this.t; return false; }
  /** who stands near x, z and what each one waits for, for the tests */
  tell(x, z, d = 40) { return this.cars.filter(c => Math.hypot(c.x - x, c.z - z) < d).sort((a, b) => b.still - a.still).map(c => { const H = this.here(c); return `${c.id} ${c.kind.id} ${c.x.toFixed(1)}, ${c.z.toFixed(1)} to ${(c.h * 57.3).toFixed(0)} still ${c.still.toFixed(0)} by ${c.by}${c.ask ? ` ask ${c.ask.N.id} way ${c.ask.way} bend ${c.ask.bend.toFixed(1)} in ${(c.ask.a - c.u - c.hl).toFixed(1)} why ${c.why} (${(this.t - (c.whyT ?? 0)).toFixed(0)} s ago)` : ''}${c.pass ? ' pass ' + c.pass.side.toFixed(1) + ' at ' + c.side.toFixed(1) : ''}${c.rev > 0 ? ' rolls back' : ''}${H ? ` lat ${H.abs.toFixed(1)} of ${(H.w / 2).toFixed(1)}` : ''}${c.zones.some(o => o.b > c.u - c.hl) ? ` crossing in ${(c.zones.find(o => o.b > c.u - c.hl).a - c.u - c.hl).toFixed(0)}` : ''}${H && H.abs + c.hw > .3 && !H.S.oneway ? ` WRONG HALF ${H.abs.toFixed(1)} of ${(H.w / 2).toFixed(1)}: ${c.how}` : ''}${c.zones.some(o => o.held && o.b > c.u - c.hl) ? ' in ' + c.zones.filter(o => o.held && o.b > c.u - c.hl).map(o => o.N.id) : ''}`; }).concat(this.walkers.list.filter(w => this.cars.some(c => c.still > 9 && Math.hypot(c.x - w.x, c.z - w.z) < 2.6) && Math.hypot(w.x - x, w.z - z) < d).map(w => `  person ${w.id} ${w.x.toFixed(1)}, ${w.z.toFixed(1)} ${w.mode} lat ${w.lat.toFixed(2)} of ${(w.S.path.at(w.s, {}).w / 2).toFixed(1)} side ${w.side} way ${w.d} waits ${w.wait.toFixed(0)} go ${(w.go || 0).toFixed(1)} v ${w.v.toFixed(1)} mid ${w.mid?.toFixed(1)} over ${w.over?.toFixed(1)} dodge ${w.dodge?.toFixed(1)}`)); }

  // ---- driving, once per step ----
  step(dt, ride = null) {
    this.t += dt; this.rs = this.D.rider.v < .6 ? (this.rs ?? 0) + dt : 0; /* how long the rider stands */ this.n = (this.n ?? 0) + 1; const D = this.D, r = D.rider; if (!this.on || D.staged) { if (this.cars.length) this.reset(); return; } this.read(); this.low = r.y != null && this.cars.length > 0 && Math.abs((this.town.follow(r.x, r.z, r.y) ?? r.y) - r.y) > 2.4;
    if ((this.tick -= dt) <= 0 || this.fresh) { this.tick = .14; this.crowd(); } this.mouths();
    const B = this.bodies ??= []; this.count = 0; this.vehicles(ride);
    if (!this.gates || this.n % 40 === 0) this.gates = this.town.joins.filter(N => Math.abs(N.x - r.x) < GONE + 60 && Math.abs(N.z - r.z) < GONE + 60);
    if (this.gates.length && this.cars.some(c => c.zones.some(o => o.road >= 0 || o.from != null))) this.atGates();
    this.rh = r.v > .05 ? Math.atan2(r.gz, r.gx) : ride?.heading ?? this.rh ?? 0; if (this.rs > 4) this.push = this.t; this.urged = this.t - (this.push ?? -99) < 6 && this.rs < 40;
    if (!this.low) this.walkers.step(dt, B, this.count);
    this.firstFolk = this.count; // people come last in the list
    if (!this.low) this.people(dt);
    this.indexBodies(B, this.count);
    // The first bodies hold the original car order even if a car leaves during drive.
    const cars = this.cars.length;
    for (let i = 0; i < cars; i++) this.turnOf(B[i].c, dt, B, this.count);
  }
  /** one more body on the road: a vehicle, the rider or something that lies there */
  body(x, z, ch, sh, hl, hw, v, c, soft, y) {
    const n = this.count++; if (n === this.bx.length) this.moreBodies(); this.bx[n] = x; this.bz[n] = z;
    const o = this.pool[n] ??= newBody(null); this.bodies[n] = o; o.y = y; o.x = x; o.z = z; o.ch = ch; o.sh = sh; o.hl = hl; o.hw = hw; o.v = v; o.c = c; o.soft = soft; o.person = null;
  }
  vehicles(ride) {
    const r = this.D.rider, cars = this.cars, P = this.pool, B = this.bodies; while (this.bx.length < cars.length) this.moreBodies();
    // A call of body() for each of them costs eight times as much as this copy.
    const X = this.bx, Z = this.bz; let n = 0;
    for (const c of cars) { const o = P[n] ??= newBody(null); X[n] = c.x; Z[n] = c.z; B[n++] = o; o.y = c.y; o.x = c.x; o.z = c.z; o.ch = c.ch; o.sh = c.sh; o.hl = c.hl; o.hw = c.hw; o.v = c.v; o.c = c; o.soft = 0; }
    this.count = n;
    if (!this.low && !this.blocks.length) { const h = r.v > .05 ? Math.atan2(r.gz, r.gx) : ride?.heading ?? 0; this.body(r.x, r.z, Math.cos(h), Math.sin(h), 1.05, .45, r.v, null, 1, r.y); }
    for (const b of this.blocks) this.body(b.x, b.z, 1, 0, .8, .8, 0, null, 2);
  }
  /** the vehicles of the big road close to an opening */
  atGates() {
    const D = this.D, r = D.rider;
    for (const L of D.lists) for (const q of L) if (q.x != null && Math.abs(q.x - r.x) < GONE + 40) for (const N of this.gates) if ((q.x - N.x) ** 2 + (q.z - N.z) ** 2 < 900) { this.body(q.x, q.z, q.ch, q.sh, q.hl, q.hw, q.v, q, 0, this.town.layered ? D.roads[q.road].at(q.s, this.p).y : undefined /* they know no height of their own */); break; }
  }
  /** the people, after everybody else in the list */
  people(dt) {
    const L = this.walkers.list, r = this.D.rider, slow = r.v < 2.5, rx = r.x, rz = r.z, rc = Math.cos(this.rh), rs = Math.sin(this.rh);
    let n = this.count; while (this.bx.length < n + L.length) this.moreBodies();
    const X = this.bx, Z = this.bz, B = this.bodies;
    for (const w of L) {
      const b = w.body;
      if (w.moved) { // since the last time his step was his turn, or somebody asked him to step aside
        w.moved = false;
        /* one who crosses takes some room in front of him. Sent back to the edge he takes no room in the road, or the driver waits for him for ever */
        const k = w.mode === 'cross' && !(w.yield > 0) ? .3 : 0, ch = Math.cos(w.h), sh = Math.sin(w.h);
        b.x = w.x + ch * k; b.z = w.z + sh * k; b.ch = ch; b.sh = sh; b.hl = .2 + k; b.v = w.speed ?? 0; b.y = w.y;
      }
      X[n] = b.x; Z[n] = b.z; B[n++] = b;
      if (slow) { const px = w.x - rx, pz = w.z - rz, pa = px * rc + pz * rs; w.asked = pa > 0 && pa < 2.8 && Math.abs(pz * rc - px * rs) < .6 ? w.asked + dt : 0; if (w.asked > 1.2) this.walkers.call(w); /* the rider waits before him */ } else if (w.asked !== 0) w.asked = 0;
    }
    this.count = n;
  }
  /** is it the turn of c? */
  turnOf(c, dt, B, n) {
    const r = this.D.rider, turn = this.n + c.id;
    // Far from the rider they think 20 times a second. Not less often: two bikes then come so close that both wait for ever.
    if (c.half && turn % 2) { c.late = .5; return; }
    const near = Math.abs(c.x - r.x) < 60 && Math.abs(c.z - r.z) < 60 || c.age < 1 || turn % 2 === 1;
    c.half = !near; c.near = near; c.late = 0;
    this.drive(c, near ? dt : dt * 2, B, n);
  }
  // The places of all bodies stand side by side: whoever looks for his neighbours reads only them.
  moreBodies() {
    for (const k of ['bx', 'bz']) { const old = this[k]; this[k] = new Float64Array(old.length * 2); this[k].set(old); }
  }
  // Each bit represents one body in the step snapshot. Mark all cells within
  // two 25 m cells on each axis. Wrapped cells can only add extra candidates.
  indexBodies(B, n) {
    const size = Math.ceil(n / 32) * 32;
    if (this.grid.length < size) this.grid = new Int32Array(size);
    const grid = this.grid, X = this.bx, Z = this.bz;
    grid.fill(0, 0, size);
    for (let i = 0; i < n; i++) {
      const base = i & ~31, bit = 1 << i, x = Math.floor(X[i] / SIDE), z = Math.floor(Z[i] / SIDE);
      for (let d = -2; d <= 2; d++) {
        grid[base + ((x + d) & 15)] |= bit;
        grid[base + 16 + ((z + d) & 15)] |= bit;
      }
    }
  }
  // B: everybody within near2, people last. this.nbFolk: only the people within his usual look ahead, far metres.
  neighbours(c, B, all, count, near2, far) {
    const F = this.nbFolk, first = this.firstFolk, sight = Math.max(far, 12), r2 = (c.hl + sight + 3.5) ** 2; this.nbOf = c; this.nbSight = sight; let f = 0, p = -1;
    const x = Math.floor(c.x / SIDE) & 15, z = 16 + (Math.floor(c.z / SIDE) & 15);
    const grid = this.grid, layered = this.town.layered, X = this.bx, Z = this.bz, cx = c.x, cz = c.z;
    const wide = near2 > 4 * SIDE * SIDE; // who looks further than the marked cells asks everybody
    let n = 0;
    for (let i = 0; i < count; i += 32) {
      // Take low bits first so equal gaps still pick the same vehicle.
      for (let bits = wide ? count - i > 31 ? -1 : (1 << count - i) - 1 : grid[i + x] & grid[i + z]; bits; bits &= bits - 1) {
        const k = i + 31 - Math.clz32(bits & -bits), dx = X[k] - cx, dz = Z[k] - cz;
        if (dx * dx + dz * dz >= near2) continue;
        const b = all[k];
        if (k >= first) {
          if (layered && Math.abs(b.y - c.y) > 3) continue;
          if (p < 0) p = n;
          B[n++] = b;
          if (dx * dx + dz * dz < r2) F[f++] = b;
        } else if (b.c !== c && !(layered && Math.abs(b.y - c.y) > 3)) B[n++] = b;
      }
    }
    this.nbOthers = p < 0 ? n : p; this.nbFolks = f;
    return n;
  }
  /** a wide one-way road of Islamabad: the Expressway, the highways and the avenues */
  wide2(S) { return !!S?.pack && S.oneway && (S.wide ??= S.edges.every(e => e[6] > 9)); }
  /** a car changes lanes: does somebody come up from behind on the new line, near or faster? The rider counts too */
  behind2(c, B, n, side) {
    for (let k = 0; k < n; k++) { const b = B[k]; if (b.c === c || b.soft === 2) continue; const dx = b.x - c.x, dz = b.z - c.z, on = dx * c.ch + dz * c.sh, lat = dz * c.ch - dx * c.sh - (side - c.side); if (on < 0 && on > -c.hl - b.hl - 4 - Math.max(0, b.v - c.v) * 3 && Math.abs(lat) < c.hw + b.hw + .5) return true; } return false;
  }
  /** a bike wants to go over to `side`: does somebody faster already ride there, and reach him before he is past? */
  passer(c, B, n, side) {
    for (let k = 0; k < n; k++) {
      const b = B[k];
      if (b.c === c || b.soft === 2 || b.v < c.v + 1 || b.ch * c.ch + b.sh * c.sh < .9) continue;
      const dx = b.x - c.x, dz = b.z - c.z, on = dx * c.ch + dz * c.sh;
      if (on > 0 || on < -c.hl - b.hl - 1 - (b.v - c.v) * 2.5) continue;
      if (Math.abs(dz * c.ch - dx * c.sh - (side - c.side)) < c.hw + b.hw + .4) return true;
    }
    return false;
  }
  full(c, B, n, way, back = false /* he rolls back: the rider in front of his nose is not beside him */) {
    const own = B === this.nb && c === this.nbOf, p = own ? this.nbOthers : n, F = this.nbFolk; if (own) n = p + this.nbFolks;
    for (let k = 0; k < n; k++) { const b = k < p ? B[k] : F[k - p]; if (b.c === c) continue; const dx = b.x - c.x, dz = b.z - c.z; if (dx * dx + dz * dz > 90) continue;
      const C = Math.abs(b.ch * c.ch + b.sh * c.sh), S = Math.sqrt(Math.max(0, 1 - C * C)), side = (dz * c.ch - dx * c.sh) * way;
      const on = dx * c.ch + dz * c.sh, comes = on < 0 && b.ch * c.ch + b.sh * c.sh > .5 ? clamp((b.v - c.v) * .9, 0, 3.5) : 0; /* somebody faster comes up from behind: first he goes past */
      if (back && b.soft === 1 && on > c.hl + b.hl - .1) continue;
      // When a car pulls out, its rear corner swings the other way.
      // Leave space there for a bike or a walker beside the tail.
      if (!c.bike && c.v < 3.5 && side < 0 && on < 0 && (b.c?.bike || b.soft || c.hl > 2.8 /* a truck or a bus: also a car */)) {
        const reach = b.hl * C + b.hw * S;
        if (-on + reach > c.hl * .5 && -on < c.hl + reach + .1 &&
            -side < c.hw + b.hw * C + b.hl * S + Math.min(.5, c.hl * .22)) return true;
      }
      // A driver steering out points away from the tail. Check the tail
      // in the following car's direction too, until it clears the car.
      if (on < 0 && b.c && (!c.bike || b.c.bike && b.c.pass) && c.ch * b.ch + c.sh * b.sh > .94) {
        const across = (dz * b.ch - dx * b.sh) * way;
        if (across > 0 && across < b.hw + c.hw * C + c.hl * S + .5 &&
            -(dx * b.ch + dz * b.sh) < b.hl + c.hl * C + c.hw * S + .5 + comes) return true;
      }
      if (side < .1 || Math.abs(on) > c.hl + b.hl * C + b.hw * S + .5 + comes) continue;
      if (side < c.hw + b.hw * C + b.hl * S + .32 + (c.bike && b.c?.bike && comes > .7 ? .6 : 0) /* a faster bike comes from behind on that side: he sees it before he leans over */) return true;
    }
    return false;
  }
  /** is b behind c in the same bend? Then b waits, not c */
  behind(c, o, b) { if (c.broad && c.leg?.S.pack && b) return (b.x - c.x) * c.ch + (b.z - c.z) * c.sh < 0; /* four lanes: his row is not one behind the other */ if (b?.line && b.road < 0 && o.held) for (const q of b.zones) if (q.held && this.row(c, o, b, q) && this.first(c, o, b, q)) return true;
    if (o.held && o.nodes[0].open != null && b?.line && b.v < .3 && b.by === c.id && b.zones.some(q => q.held && q.nodes[0] === o.nodes[0])) { const J = o.nodes[0], a = Math.atan2(c.z - J.z, c.x - J.x), e = wrap(Math.atan2(b.z - J.z, b.x - J.x) - a), way = J.way; if (e * way < 0 && Math.hypot(b.x - c.x, b.z - c.z) > c.hw + b.hw + .3) return true; } /* in a ring both wait for each other: who is further round goes first */
    if (!b?.line || b.road >= 0 || (b.x - c.x) * c.ch + (b.z - c.z) * c.sh > -.5 || (c.x - b.x) * b.ch + (c.z - b.z) * b.sh < .5) return false; for (const q of b.zones) if (q.held && q.way === o.way && this.same(q, o) && q.way >= 0) return true; return false; }
  /** two passages out of the same street into the same one: there they drive one behind the other, in the order of their turns */
  // Distances from different entries cannot put two drivers in order.
  // Use their positions instead when only the end of a crossing is shared.
  row(c, o, b, q) { return q.way === o.way && q.way >= 0 && o.nodes[0] === q.nodes[0] && Math.abs(q.bend - o.bend) < .35; }
  /** who of the two drives in front: the nose that is clearly further on, else the earlier turn */
  first(c, o, b, q) { const d = c.u + c.hl - o.a - (b.u + b.hl - q.a); return Math.abs(d) > .8 ? d > 0 : o.turn < q.turn; }
  /** metres to the one who went into this passage before c */
  before(c, o) { let g = 99; this.lead2 = 0; for (const [b, q] of this.claims) if (b !== c && b.line && b.u - b.hl < q.b && this.row(c, o, b, q) && !this.first(c, o, b, q) && !((c.broad || b.broad || c.leg?.S.pack && (b.still > 2 || c.still > 2) /* also on a ramp, when one of them stands */) && ((b.x - c.x) * c.ch + (b.z - c.z) * c.sh < 0 || Math.abs((b.z - c.z) * c.ch - (b.x - c.x) * c.sh) > c.hw + b.hw + .3)) /* a wide road: he drives beside him or behind him, not in front of him. Else both wait for each other */) { const d = b.u - q.a - b.hl - (c.u - o.a) - c.hl; if (d < g) { g = d; this.lead2 = b.v; this.who2 = b; } } return g; }
  // Most people walk clearly beside the line of a vehicle and never stop it.
  // Measure once per look how far the line goes to each side, seen from the
  // vehicle. Outside this strip nobody can touch it, so the line stays unread.
  besideLine(c, b, dx, dz, side, far, seen) {
    const E = this.strip;
    if (!seen) {
      const T = c.line, end = Math.min(T.x.length - 1, Math.ceil(c.u + c.hl + far + 1));
      let a0 = 1e9, a1 = -1e9, l0 = 1e9, l1 = -1e9;
      for (let i = Math.max(0, Math.floor(c.u)); i <= end; i++) {
        const x = T.x[i] - c.x, z = T.z[i] - c.z, a = x * c.ch + z * c.sh, l = z * c.ch - x * c.sh;
        if (a < a0) a0 = a;
        if (a > a1) a1 = a;
        if (l < l0) l0 = l;
        if (l > l1) l1 = l;
      }
      const more = Math.abs(side) + c.hw + (c.swing ? .3 : .1) + .02;
      E[0] = a0 - more; E[1] = a1 + more; E[2] = l0 - more; E[3] = l1 + more;
    }
    const a = dx * c.ch + dz * c.sh, l = dz * c.ch - dx * c.sh, size = b.hl + b.hw;
    return a < E[0] - size || a > E[1] + size || l < E[2] - size || l > E[3] + size;
  }
  /** metres of free line before the front of c, looking with the sideways shift `side`; this.lead is the speed there, this.who the body */
  room(c, B, n, side, far) {
    // His own list and no further than usual: of the people only the near ones can count.
    const own = B === this.nb && c === this.nbOf && far <= this.nbSight, p = own ? this.nbOthers : n, F = this.nbFolk; if (own) n = p + this.nbFolks;
    const T = c.line, u = c.u, reach = c.hl + far; let best = far, seen = 0; this.lead = 0; this.who = null; let mine = null; for (const o of c.zones) if (o.held && o.b > u) { mine = o; break; } for (let k = 0; k < n; k++) {
      const b = k < p ? B[k] : F[k - p]; if (b.c === c) continue; const slim = b.c && b.c === c.skip && c.lets > 0; const dx = b.x - c.x, dz = b.z - c.z, R = reach + b.hl + 2, D2 = dx * dx + dz * dz; if (D2 > R * R || b.soft === 2 && !(D2 < 4 && c.bike && c.narrow) /* the check of the bars below needs him */ && this.besideLine(c, b, dx, dz, side, far, seen++) || mine && this.behind(c, mine, b.c)) continue; if ((b.soft === 1 || c.bike && !b.c?.pass) && dx * c.ch + dz * c.sh + b.hl * Math.abs(b.ch * c.ch + b.sh * c.sh) + b.hw * Math.abs(b.ch * c.sh - b.sh * c.ch) < Math.min(.2, c.hl * .2) && Math.abs(side - c.side) < .15) continue; /* all of it is behind his middle: it does not stop him, also when it touches his tail */ let pad = c.hw + (slim ? .3 : b.soft === 2 ? .1 : b.soft ? (c.bike && c.narrow ? .1 /* in a tight lane two bikes pass each other closely */ : side ? .28 : .4) : b.c?.road >= 0 ? .42 : c.bike && b.c?.bike ? .15 /* bikes pass each other with a hand's width */ : c.bike && c.narrow && b.c && Math.abs(b.v) < 1 ? .12 /* in a tight lane also past a car that stands: else both wait nose to nose for ever */ : .22) + (c.swing ? .2 : 0) + (b.c?.swing ? .2 : 0), last = Math.min(T.x.length - 1, Math.ceil(u + c.hl + best + 1));
      const beside = b.soft === 1 && c.vex > 2 && Math.abs(b.v) < .5 && Math.abs(dz * c.ch - dx * c.sh) > c.hw + .2 && dx * c.ch + dz * c.sh < c.hl + .2; if (beside) c.vex = Math.max(c.vex, 2.6); /* the rider stands at his side and not in front: after two seconds he drives on past him, as far as his way is free */
      // An offset car about to turn into the ring swings its rear corner
      // into the next lane. Leave that space before drawing alongside.
      const turn = b.c?.ask;
      const tail = !c.bike && turn?.nodes[0].open != null && !b.c.bike &&
        Math.abs(turn.bend) > .7 && Math.abs(b.c.side) > .2 &&
        dx * c.ch + dz * c.sh > 0 && b.ch * c.ch + b.sh * c.sh > .9;
      if (tail) pad += .25;
      const by = !b.soft || beside || c.vex > 3 && Math.abs(b.v) < .3; if (by && !tail && dx * dx + dz * dz < (c.hl + b.hl + 2) ** 2) for (const k of [0, .5, 1]) { /* who stands so close beside him already is no reason to wait, as long as he does not come closer */ const x = c.x + c.ch * c.hl * k - b.x, z = c.z + c.sh * c.hl * k - b.z, p = Math.max(0, Math.abs(x * b.ch + z * b.sh) - b.hl), q = Math.max(0, Math.abs(z * b.ch - x * b.sh) - b.hw), d = Math.hypot(p, q) - .03; if (d < pad) pad = Math.max(c.hw + (b.soft && !(c.vex > 12) ? .16 : .06), d); } if (beside) pad = Math.min(pad, Math.max(c.hw - (c.bike ? .15 : .45) /* a nose turned to his flank is narrower than its box */, Math.abs(dz * c.ch - dx * c.sh) - b.hl * Math.abs(b.ch * c.sh - b.sh * c.ch) - b.hw * Math.abs(b.ch * c.ch + b.sh * c.sh) - .06));
      // A bike already alongside can have less than 6 cm to spare. Check the
      // actual sides in this case. Keep the full margin for a lane change.
      if (pad <= c.hw + .061 && b.c?.road === -1 && (c.bike || b.c.bike) && !c.swing && !b.c.swing &&
          side === c.side && b.ch * c.ch + b.sh * c.sh > .999 && Math.abs(dx * c.ch + dz * c.sh) < c.hl + b.hl + .4) {
        const clear = Math.abs(dz * b.ch - dx * b.sh) - b.hw - c.hl * Math.abs(c.ch * b.sh - c.sh * b.ch);
        if (clear > c.hw) pad = Math.min(pad, Math.max(c.hw, clear - .01));
      }
      for (let i = Math.ceil(u + Math.max(Math.min(.6, c.hl * .3), Math.sqrt(D2) - b.hl - b.hw - pad - Math.abs(side) - .5)) /* the line cannot be there earlier */; i < last; i++) { const ex = T.x[i + 1] - T.x[i - 1 < 0 ? 0 : i - 1], ez = T.z[i + 1] - T.z[i - 1 < 0 ? 0 : i - 1], l = side === 0 ? 0 : Math.hypot(ex, ez) || 1, x = (l ? T.x[i] - ez / l * side : T.x[i]) - b.x, z = (l ? T.z[i] + ex / l * side : T.z[i]) - b.z, p = Math.max(0, Math.abs(x * b.ch + z * b.sh) - b.hl), q = Math.max(0, Math.abs(z * b.ch - x * b.sh) - b.hw); if (p * p + q * q > pad * pad) { const free = (Math.sqrt(p * p + q * q) - pad) / 1.5; if (free > 2) i += Math.floor(free) - 1; continue; }
        const g = i - u - c.hl - (p > 0 ? 0 : .5); if (g < best) { best = g; const along = (b.ch * ex + b.sh * ez) / (l || Math.hypot(ex, ez) || 1); this.lead = Math.max(0, b.v * along); this.who = b; this.meets = b.v * along; } break; }
      // On a tight bend a walker can stand in front of the bike
      // between two metre marks. Check the bars if the line missed them.
      if (c.bike && c.narrow && b.soft === 2 && D2 < 4 && this.who !== b && side === c.side) {
        const front = dx * c.ch + dz * c.sh - c.hl;
        const across = Math.abs(dz * c.ch - dx * c.sh);
        if (front >= 0 && front < .75 && front < best &&
            (across < c.hw + .26 || across < c.hw + .5 && tailClose(c, b, front))) {
          best = front;
          this.meets = b.v * (b.ch * c.ch + b.sh * c.sh);
          this.lead = Math.max(0, this.meets);
          this.who = b;
        }
      }
    }
    return best;
  }
  // One step of a driver. Each case has its own small function: a case that comes up for the first
  // time makes the browser throw away the fast version of its function, and one big function for
  // everything never got fast. P: what he knows in this step. The order of the calls matters.
  drive(c, dt, all, count) {
    if (c.leg?.S.pack ? (this.n + c.id) % 8 === 0 || c.open === undefined : c.open) { c.broad = this.wide2(this.here(c)?.S); c.open = c.broad && this.wide2(c.leg?.S); } /* on a wide road of Islamabad, and the line ahead stays on it: before a ramp he slows down as in a street */ const fast = c.open && c.v > 9 /* he looks further ahead */, near2 = fast ? 4900 : 2400, B = this.nb, far = clamp(c.v * c.v / 4 + c.v * 1.4 + 7, 9, fast ? 60 : 38); const n = this.neighbours(c, B, all, count, near2, far);
    c.pu = c.u; c.pside = c.side; c.age += dt; c.queued = c.v < 1.5 ? (c.queued ?? 0) + dt : c.v > 4 ? 0 : c.queued ?? 0; if (c.hit > 0) c.hit = Math.max(0, c.hit - dt); if (c.hazard > 0 && (c.hazard -= dt) <= 0) { c.hazard = 0; c.halt = false; } c.flash = Math.max(0, c.flash - dt); c.swing = !c.bike && c.zones.some(o => o.held && Math.abs(o.bend) > .7 && o.a < c.u + c.hl + 2 && o.b > c.u - c.hl) /* its corners go wide */; c.tap -= dt; c.lets -= dt; this.extend(c);
    const P = this.plan, T = c.line; P.T = T; P.B = B; P.n = n; P.far = far; P.crawl = 99; P.fore = null; P.rests = false; P.off = false;
    this.lookAhead(c, P, dt);
    const who = P.who = this.who, zone = P.zone = c.zones.find(o => !o.held && o.b > c.u), leg = P.leg = c.leg;
    if (c.pass && c.u - c.hl > c.pass.to) c.pass = null;
    if (c.skip || who?.c?.road >= 0) this.atMouth(c, P);
    this.carts(c, P);
    const stood = c.still * (c.pass ? 2 : 1) /* he wants to pull out: he turns the wheel sooner */; if (stood > 8) c.steep = stood > 20 ? 2 : c.steep || 1; else if (!c.pass && c.v > 2) c.steep = 0; /* after a long stand he steers as sharply as it goes */ c.vex = who?.soft && c.v < 1 ? (c.vex ?? 0) + dt : Math.max(0, (c.vex ?? 0) - dt * .3); /* how long the rider keeps it waiting, also when it creeps */ c.front = P.gap < 9 && (P.fore ?? who?.c) || null; /* also the one he follows by the order of their turns */
    if (who && !c.pass && P.gap < 8) this.goRound(c, P);
    if (c.pass) this.passing(c, who);
    if (who || c.lane2) this.squeeze(c, P);
    if (c.bike) this.against(c, P, dt);
    if (c.run != null) this.stopsFor(c, P, dt);
    if (c.rest) this.resting(c, P, dt);
    if (c.pass) this.keepPassing(c, P);
    if (c.bike || c.back != null) this.ownSide(c, P);
    this.steer(c, P, dt);
    if (c.pass || c.rest) this.pullOut(c, P);
    if (c.near) this.slowFor(c, P);
    if (c.pass?.slow) P.crawl = Math.min(P.crawl, 3);
    // two side by side where the road gets narrower: the one whose nose is behind falls back
    if ((this.n + c.id) % 4 === 0) c.pinch = c.v > 1 ? this.pinched(c) : null; if (c.pinch != null) P.crawl = Math.min(P.crawl, Math.max(.6, c.pinch - 1.4));
    if (who) this.noseToNose(c, P);
    this.rollBack(c, P, dt);
    if (who?.person || c.room4 > 0) this.askAside(c, P, dt);
    if (c.ask && c.v < 3 && !leg?.S.pack) this.tailPasses(c, P);
    if (leg?.S.pack || c.frees || who?.c && c.still > 4) this.leanOn(c, P);
    const bend = this.bendAhead(c, P);
    if (c.near && c.leg?.S.pack) for (const o of c.zones) if (o.held && this.wide2(c.leg.S) && !this.wide2(this.town.streets[o.way >> 1]) && this.slanted(c, o)) P.crawl = Math.min(P.crawl, this.beside5(c, o));
    const v0 = Math.min(c.v0 < 3 ? c.v0 /* a cart walks as always */ : c.v0 * paceOf(leg?.S, this.D.night && this.D.level !== 'rush' ? 'night' : this.D.level), P.crawl, Math.sqrt(bend));
    this.giveBack(c, P);
    this.indicate(c, P);
    if (c.near && Math.abs(this.D.rider.x - c.x) + Math.abs(this.D.rider.z - c.z) < 60) this.giveWay(c, P);
    if (zone && (this.uTurn(zone) || Math.abs(zone.bend) > 2.2) && zone.a - c.u < 24) this.behindTail(c, P, zone);
    if (c.bike) this.besideTurn(c, P);
    if (zone) this.askTurn(c, P);
    if (c.end) { const d = T.x.length - 1 - c.u - c.hl - 1; if (d < P.gap) { P.gap = Math.max(.05, d); P.lead = 0; } }
    if (this.rounds.size && c.leg?.S.pack && P.gap > .05 && (this.rounds.has(c.leg.S) || c.zones.some(o => o.held && o.b > c.u && this.roundOf(o)))) this.sideBy(c, P);
    if (c.patient < 0) c.patient = Math.min(0, c.patient + dt); else if (c.v < 4 && P.gap > .05) { const tight = c.zones.some(o => Math.abs(o.bend) > 2.2 && o.a - c.u < 3 && o.b > c.u); if ((tight || c.near) && this.brushes(c, P, tight)) { if ((c.patient += dt) > (c.near && this.who?.soft === 1 || !tight || this.onFoot ? 5 : this.brushed?.ask && this.brushed.why?.endsWith(' ' + c.id) && this.t - this.brushed.whyT < 1 ? 6 /* the one beside him waits for him, whatever the reason */ : 60 /* the row on the big road moves in the end */)) c.patient = -6; /* not without end: the other one may wait for him too. Then he has six seconds to get past */ } else c.patient = Math.max(0, c.patient - dt); }
    if (who?.soft) this.horn(c, P);
    this.advance(c, P, dt, v0);
    this.leaveZones(c);
  }
  /** how far the way is free, and how fast the one in front drives */
  lookAhead(c, P, dt) {
    const { B, n, far } = P;
    if (c.g0 > 0 && !c.pass && (this.n + c.id) % 3 && c.g0 - (c.v + 9) * dt * 2 > 10 + c.v) { c.g0 -= (c.v + 9) * dt; P.gap = Math.min(far, c.g0); P.lead = c.g0lead; this.who = null; } else { P.gap = this.room(c, B, n, c.pass ? c.pass.side : c.side, far); P.lead = this.lead; c.g0 = P.gap; c.g0lead = P.lead; c.clear = !this.who; } P.seen = P.gap; /* nobody close: he looks again at every third step */ if (this.who?.c?.pass && P.lead === 0 && this.who.ch * c.ch + this.who.sh * c.sh < -.5) P.gap = Math.max(.05, P.gap - 9); { const o = c.zones.find(o => o.held && o.b > c.u), g = o ? this.before(c, o) : 99; if (g < P.gap) { P.gap = Math.max(.05, g); P.lead = this.lead2; P.fore = this.who2; } if (o?.nodes[0].open != null) { const g = this.yields(c, o); if (g < P.gap) { P.gap = g; P.lead = 0; } } }
  }
  /** at the big road: he lets its vehicles go first, or goes a little to the side of one that stands there */
  atMouth(c, P) {
    const { who, B, n, far } = P;
    if (who?.c?.road >= 0 && c.still > 3 && !(c.lets > -3)) { c.lets = 5; const o = c.zones.find(o => o.held); c.skip = o && (o.road >= 0 || o.from != null) && D_ahead(this.D, c, who.c, o) ? who.c : null; } // at a mouth: he lets the vehicle of the big road go first
    // it stands beside the line that leads on to the big road: a little to the other side
    if (!c.pass && c.skip && c.skip === who?.c && c.lets > 0 && c.skip.v < .3 && c.zones.some(o => o.held)) for (const k of [.3, -.3, .6, -.6, .9, -.9, 1.2, 1.5]) if (this.room(c, B, n, c.side + k, 7) > 6.5) { c.pass = new Pass(c.side + k, true, c.u + c.hl + who.hl + 3); P.gap = this.room(c, B, n, c.side, far); P.lead = 0; break; }
  }
  /** who drives a load, and who comes up behind one */
  carts(c, P) {
    const { who, B, n } = P;
    const load = P.load = cart(c.kind), behindLoad = P.behindLoad = cart(who?.c?.kind);
    const passing = who?.c?.pass;
    const ahead = behindLoad ? who.c : passing?.cart && passing.over;
    if (behindLoad && !load && !c.bike && !c.pass && !c.rest) P.gap = Math.max(.05, P.gap - 1.7); // room to steer out when the cart stops
    if (load) {
      P.crawl = Math.min(P.crawl, cartPace(this, c));
      const last = c.rest?.last;
      if (last && (!this.cars.includes(last) || (last.x - c.x) * c.ch + (last.z - c.z) * c.sh > last.hl + c.hl + 1)) c.rest.t = 0;
      if ((this.n + c.id) % 8 < (c.half ? 2 : 1)) pullIn(this, c, B, n);
    }
    if (ahead && !c.pass && (this.n + c.id) % 5 === 0) passCart(this, c, ahead, B, n);
  }
  /** round something that stands in the way, when nobody comes */
  goRound(c, P) {
    const { who, zone, leg, B, n, far, behindLoad } = P;
    if (!behindLoad && !c.pass && who && P.gap < 8 && P.lead < .4 && c.still > (who.c?.rest ? .5 : 2.2) && leg && !(leg.S.pack && this.here(c)?.S !== leg.S) /* still on a ramp: the width of the wide road ahead is not his */ && !this.queue(c) && !(c.still < 40 && this.rowBack(c, who)) && (!zone || zone.a - c.u - c.hl > 12 || c.still > 9 && Math.abs(zone.bend) < .35 && zone.road < 0) && (c.still > 5 || !c.zones.some(o => o.held && o.b > c.u && Math.abs(o.bend) > .35))) { const { S, d } = leg, s = S.path.nearest ? this.nearS(S, c) : 0, w = S.path.at(s, this.p).w, own = this.lane(c, S, w), tight = w < 4.4 && this.comes(c, 18) && !(c.still > 25), dx = who.x - c.x, dz = who.z - c.z, right = own + c.side - dx * c.sh + dz * c.ch, wide = Math.abs(who.ch * c.ch + who.sh * c.sh) > .7 ? who.hw : who.hl, to = right + wide + c.hw + (c.bike ? .5 : .62), sideOf = to - own; if (tight) { /* somebody comes: he waits */ } else if (to + c.hw < w / 2 - .2 && sideOf < 6 && this.room(c, B, n, sideOf, 34) > Math.max(12, (S.oneway ? 14 : 28) - c.still)) { c.how = 'round' + (who.soft ?? 0); c.pass = new Pass(sideOf, c.still > 6, c.u + dx * c.ch + dz * c.sh + who.hl + 2); P.gap = far; P.lead = 0; } else if (c.still > 4 && (this.n + c.id) % 10 === 0 && !(who.soft === 1 && this.cars.some(o => o !== c && o.pass?.slow && o.ch * c.ch + o.sh * c.sh < 0 && Math.abs(o.x - c.x) < 14 && Math.abs(o.z - c.z) < 14)) /* somebody passes the rider from the other side: one after the other */) { /* any gap over the whole width, the nearest one, better on its own half */ let best = null, cost = 99; const need = c.still > 10 ? 6 : 9; for (let to = -w / 2 + c.hw + .15; to < w / 2 - c.hw - .2; to += .35) { const off = to - own, e = Math.abs(off - c.side) + (to > c.hw ? .8 : 0); if (who.soft === 1 && to < right && who.ch * c.ch + who.sh * c.sh > .3) continue; /* never between the rider and his kerb */ if (Math.abs(this.kept(c, off) - off) > .12) continue; if (e < cost && Math.abs(off - c.side) > .3 && this.room(c, B, n, off, 12) > need) { cost = e; best = off; } } if (best !== null) { c.how = 'gap' + (who.soft ?? 0); c.pass = new Pass(best, true, c.u + dx * c.ch + dz * c.sh + who.hl + 2, who.soft === 1); P.gap = far; P.lead = 0; } } }
  }
  /** he is on his way past somebody */
  passing(c, who) {
    if (c.pass.cart && who?.c && who.c === c.pass.over && Math.abs(c.pass.side - c.side) < .12) { c.pass = null; return; } // the cart came over in front of him: he looks for a new way
    if (c.pass?.wrong) { const o = c.zones.find(o => o.b > c.u); if (o && o.a - c.u - c.hl < 21 || this.toward(c, 24 + c.v * 3)) c.pass = null; /* somebody comes: back to his own half while there is still room */ } if (c.pass?.over) { const b = c.pass.over; c.pass.to = Math.min(c.pass.last, c.u + (b.x - c.x) * c.ch + (b.z - c.z) * c.sh + b.hl + .8); }
  }
  /** past whoever is slower */
  squeeze(c, P) {
    const { who, zone, leg, B, n, far, load, behindLoad } = P;
    // a bike squeezes past whoever is slower, on the side where there is room
    if (!c.open && c.lane2) { if (c.pass === c.lane2) c.pass = null; const off = Math.abs(c.side); if (off < .3) c.lane2 = null; else P.crawl = Math.min(P.crawl, off > 1 ? 4 : 7); } /* he changed lanes, and now his ramp comes: he falls back until he is in line again */ const wide = c.open && !c.bike && c.v > 4 && who?.c && !who.soft && P.gap > 9 /* on a wide road of Islamabad a car changes lanes too, early and in one long move */; if (!behindLoad && !load && !c.pass && !c.rest && (c.bike || wide) && leg && (who?.c || who?.soft === 2) && who.soft !== 1 && P.gap < (wide ? 34 : 11) && this.meets > -.3 && P.lead < c.v0 - (wide ? 1.2 : .7) && (this.n + c.id) % 5 === 0 && !c.zones.some(o => o.held && o.b > c.u - c.hl) && (!zone || zone.a - c.u - c.hl > (wide ? 40 : 14))) { const H = this.here(c); if (H && !(H.S.pack && H.S.b.join) /* the row on the ramp to Murree Road: who squeezes past takes the turn of those in front */) {
      const { S, w } = H, own = H.abs - c.side, b = who.c ?? who, dx = b.x - c.x, dz = b.z - c.z, mid = H.abs - dx * c.sh + dz * c.ch, C = Math.abs(b.ch * c.ch + b.sh * c.sh), half = b.hw * C + b.hl * Math.sqrt(Math.max(0, 1 - C * C)) + c.hw + (b.bike ? .34 : .4 /* its corner swings out in a turn */), long = clamp((P.gap + b.hl * 2 + c.hl * 2) * c.v0 / Math.max(.8, c.v0 - P.lead), 9, 40); let best = null;
      for (const to of [mid - half, mid + half]) { if (Math.abs(to) + c.hw > w / 2 - .18) continue; const over = to + c.hw > -.25 && !S.oneway, need = over ? Math.min(far, long * 1.9 + 6) : Math.min(far, P.gap + b.hl * 2 + 6); if (over && to + c.hw > .12 && who.c && (this.soon(c, H, 55) || !this.landing(b, c))) continue; /* into the other half only far from a crossing and with a free place in his own row before b. Else he ends at the crossing in front of those who come out of it, and nobody moves any more */ if (over && w < 4.4) continue; /* a tight lane: people step aside, nobody rides into the other row */ if (over && (long > 24 || zone && zone.a - c.u - c.hl < long + 8 || w < 4.4 && who.c /* a lane for one row each way: whoever overtakes there stands in front of the other row */)) continue; const side = to - own; if (Math.abs(side - c.side) > (wide ? 4.6 : 2.6) || (wide ? this.behind2(c, B, n, side) : this.passer(c, B, n, side)) || this.full(c, B, n, Math.sign(side - c.side)) || this.room(c, B, n, side, over ? Math.max(far, need) : far) < need - .5) continue; if (!best || Math.abs(side - c.side) < Math.abs(best - c.side)) best = side; }
      if (best !== null) { c.how = 'bike' + (who.soft ?? 0) + ' to ' + (best + own).toFixed(1); c.pass = new Pass(best, !wide, c.u + (who.c ? 40 : P.gap + c.hl * 2 + 2), undefined, who.c ? b : null, Math.min(c.u + (wide ? 160 : 60), zone ? zone.a - (wide ? 25 : 6) : 1e9)); if (wide) c.lane2 = c.pass; P.gap = this.room(c, B, n, c.side, far); P.lead = this.lead; } } }
  }
  /** a bike on the wrong side */
  against(c, P, dt) {
    const { zone, B, n, load, behindLoad } = P;
    // now and then a bike rides some way against the traffic, close to the edge of the other side
    if (c.bike && !load && !behindLoad && !c.pass && !c.rest && c.near && (c.err ??= this.rnd(5, 90)) < 0) { c.err = this.rnd(40, 160); const H = this.here(c); if (H && H.w > 7.2 && !H.S.oneway && (!zone || zone.a - c.u - c.hl > 40) && !this.cars.some(o => o.pass?.wrong && Math.hypot(o.x - c.x, o.z - c.z) < 60)) { const side = H.w / 2 - c.hw - .18 - (H.abs - c.side); if (this.room(c, B, n, side, 38) > 30 && !this.full(c, B, n, 1) && !this.toward(c, 75)) c.how = 'wrong', c.pass = new Pass(side, true, Math.min(c.u + this.rnd(22, 45), zone ? zone.a - 14 : 1e9), undefined, undefined, undefined, true); } } else if (c.bike) c.err -= dt;
  }
  /** is it time to stop for somebody? */
  stopsFor(c, P, dt) {
    const { zone, leg } = P;
    // a rickshaw or a van stops at the edge for somebody, and goes on
    if (c.run != null && (c.run -= c.v * dt) < 0 && !c.rest) { c.run = this.rnd(8, 20); const many = STOPS[c.kind.id]; if (many && leg && !c.pass && (!zone || zone.a - c.u - c.hl > 26) && !c.zones.some(o => o.b > c.u - c.hl - 14 && o.a < c.u + 26)) { const H = this.here(c), w = H?.w ?? 0; if (w > 6.2 && (!H.S.oneway || c.kind.id === 'isbFeeder') && this.rnd() < many && !this.cars.some(o => o.rest && Math.abs(o.x - c.x) + Math.abs(o.z - c.z) < 30)) { const side = -(w / 2 - c.hw - .16) - (H.abs - c.side), t = this.rnd(3.5, 8); if (this.edgeFree(c, P, side, 14)) c.rest = new Rest(side, t); } } if (!c.rest && !many) c.run = 1e9; }
  }
  /** is nobody on foot on the strip at the edge where he wants to stand? */
  edgeFree(c, P, side, ahead) {
    const to = side - c.side;
    for (let i = 0; i < P.n; i++) {
      const b = P.B[i]; if (b.soft !== 2) continue;
      const dx = b.x - c.x, dz = b.z - c.z, on = dx * c.ch + dz * c.sh, lat = dz * c.ch - dx * c.sh;
      if (on > -c.hl - .5 && on < c.hl + ahead && lat < Math.max(0, to) + c.hw + .4 && lat > Math.min(0, to) - c.hw - .4) return false;
    }
    return true;
  }
  /** he stands at the edge for somebody, or is on his way there */
  resting(c, P, dt) {
    const { zone } = P;
    if (c.rest) { const e = c.rest; if (e.t <= 0 || zone && zone.a - c.u - c.hl < 3 || c.hit > 0 || c.v > .5 && Math.abs(e.side - c.side) > .12 && !this.edgeFree(c, P, e.side, 4) /* somebody walks there now */) { c.rest = null; c.run = cart(c.kind) ? 30 : c.kind.id === 'isbFeeder' ? this.rnd(180, 300) : this.rnd(90, 260); } else if (Math.abs(this.kept(c, e.side) - c.side) < .12 || e.t < 3 && c.v < .2) { P.rests = true; if (c.v < .2) e.t -= dt; } else { P.crawl = Math.min(P.crawl, 2.6); if (c.v < .3) e.t -= dt * .3; } }
  }
  /** is the way straight on free again while he pulls out? */
  keepPassing(c, P) {
    const { B, n, far } = P;
    if (c.pass && c.still > 1.5 && Math.abs(c.pass.side - c.side) > .15 && (this.n + c.id) % 5 === 0 && !(this.t < c.straight) && this.room(c, B, n, c.side, 12) > 8) { c.straight = this.t + 3; c.pass.side = c.side; c.pass.over = null; c.pass.to = c.u + 9; P.gap = Math.min(far, 8); P.lead = 0; } /* the way straight on is free again: he goes */
  }
  /** back to his own side of the middle */
  ownSide(c, P) {
    const { leg } = P;
    // before a crossing a bike comes back to its own side of the middle: between the row and the middle there is always room for it
    if (c.back != null && c.zones.some(o => o.held && o.b > c.u - c.hl)) c.back = null; else if (c.bike && leg && (this.n + c.id) % 5 === 0 && !c.zones.some(o => o.held && o.b > c.u - c.hl)) { const H = this.here(c); c.back = null; c.narrow = H ? H.w < 4.4 : c.narrow; if (H && !H.S.oneway && H.abs + c.hw > .08 && (H.w < 4.4 || H.w > 5 && this.soon(c, H, 45))) { c.back = -c.hw - .02 - (H.abs - c.side); if (c.pass && c.pass.side > c.back) c.pass = null; } } if (c.back != null && !c.pass && !c.rest) P.crawl = Math.min(P.crawl, 3.5);
  }
  /** how far to the side he wants to be, and one step of it */
  steer(c, P, dt) {
    const { who, B, n } = P; if (c.pass && c.bike && c.zones.some(o => (this.uTurn(o) || o.nodes[0].back) && o.a > c.u && o.a - c.u < 24)) c.pass = null; /* before a U-turn he goes back into the row */
    const aim0 = this.kept(c, c.back != null && !c.pass && !c.rest ? c.back : c.rest ? c.rest.side : c.pass ? c.pass.side : Math.abs(c.side) > .1 && ((e, f) => e < 8 && f > e - .5)(this.room(c, B, n, 0, 9), this.room(c, B, n, c.side, 9)) ? c.side /* the next one stands there too */ : 0), aim = aim0, wish = c.pass ?? c.rest, turned = wish && Math.abs(wish.side - aim0) > .02 ? (wish.side = aim0, true) : false, move = Math.abs(aim - c.side) > .02 && this.full(c, B, n, Math.sign(aim - c.side), c.rev > 0 && !!c.pass?.apart) ? 0 : clamp((aim - c.side) * 1.6, -1.2, 1.2) * Math.min(1, c.pass?.tight ? (c.rev > 0 && (c.bike && who?.soft === 1 || c.pass?.apart && aim < c.side && (c.bike || who?.soft === 1)) ? Math.max(c.v, .6) /* it also steers aside while it rolls back */ : c.v) * (c.bike ? 1.25 : c.steep > 1 ? 1.3 : c.steep ? .85 : .5) : c.v / 2); c.side += move * dt; if (Math.abs(aim - c.side) < .01) c.side = aim; c.latV = (c.latV || 0) + clamp((move - (c.latV || 0)) * Math.min(1, dt * (move ? 5 : straight(c, c.v))) /* the nose only turns while the wheels roll, and a long one slowly */, -3 * dt, 3 * dt); /* the nose never swings in a jerk */ P.aim = aim; P.off = turned;
  }
  /** he pulls out: is there room for it? */
  pullOut(c, P) {
    const { who, B, n, far, aim } = P;
    if ((c.pass || c.rest) && Math.abs(aim - c.side) > .15) { const now = this.room(c, B, n, c.side, far) - .3; if (now < 9) { const tight = !c.pass || c.pass.tight, need = tight ? Math.abs(aim - c.side) / (c.bike ? 1.3 : c.steep > 1 ? 1.4 : c.steep ? .95 : .55) : Math.abs(aim - c.side) / .42 + .3; if (now > need) P.crawl = c.pass?.cart ? Math.min(3.5, now / Math.max(1, need)) : tight ? .8 : 2; else { if (c.still > 1 && !tight || now < .15 && !(c.pass?.apart && this.byRider(c)) /* nose to nose with the rider he first rolls back for it. Along his new way he no longer sees the rider as the one in front */) { c.pass = null; if (c.rest) { c.rest = null; c.run = this.rnd(30, 90); } } P.gap = Math.min(P.gap, Math.max(.05, now)); P.lead = 0; P.crawl = 1.2; } } }
    if (P.off) { const now = this.room(c, B, n, aim, far); if (now < P.gap) { P.gap = Math.max(.05, now); P.lead = this.lead; } } /* the asphalt ends before the place he wished for: he looks along the way he can really go */ if (c.pass && c.still > (who?.soft === 1 ? 2.5 : 6) && Math.abs(aim - c.side) < .15 && P.gap < 1.5) c.pass = null; /* no way past here: he looks again */
  }
  /** people close to his way */
  slowFor(c, P) {
    const { B } = P;
    // close to people he drives slowly
    if (c.near) for (let k = this.blocks.length ? 0 : this.nbOthers, p = this.nbOthers; k < p + this.nbFolks; k++) { const b = k < p ? B[k] : this.nbFolk[k - p]; if (b.soft !== 2) continue; const dx = b.x - c.x, dz = b.z - c.z, a = dx * c.ch + dz * c.sh; if (a > -c.hl && a < c.hl + 11 && Math.abs(dz * c.ch - dx * c.sh) < c.hw + (b.person?.off ? .3 : .75)) { P.crawl = Math.min(P.crawl, c.bike ? 5 : 4.2); break; } }
  }
  /** does the rider stand close to c? */
  byRider(c) { const r = this.D.rider; return (r.x - c.x) ** 2 + (r.z - c.z) ** 2 < 20; }
  /** does c reach over the middle of a two-way street? */
  overMiddle(c) { const H = this.here(c); return !!H && !H.S.oneway && H.abs + c.hw > .08; }
  /** somebody comes towards him and both stand, or a person walks in front of him */
  noseToNose(c, P) {
    const { who, zone, leg, B, n } = P;
    // In a narrow lane two bikes can meet at the centre. Look for room
    // on our own left even if the bike facing us is the player.
    // On a wide street everybody who still stands over the middle does the
    // same: he goes back to his own side, or both rows wait behind the two.
    const facingRider = who?.soft === 1 && (c.bike && c.narrow && this.rs > 1 || c.still > 2 && (this.n + c.id) % 5 === 0 && this.overMiddle(c));
    if ((who?.c || facingRider) && c.queued > 2 && c.v < .6 && who.v < .6 && P.gap < 5 && P.lead < .4 && !c.halt && !c.rest && (this.n + c.id) % 5 === 0 && who.ch * c.ch + who.sh * c.sh < -.5) this.apart(c, who, B, n);
    if (who?.person && !c.pass && !c.rest && !c.halt && leg && c.queued > 1.5 && P.gap < 6 && (this.n + c.id) % 8 === 0 && !(zone && zone.a - c.u - c.hl < 12)) this.aside(c, who, B, n);
  }
  /** no way on: back a little */
  rollBack(c, P, dt) {
    const { who, leg, B, n, aim } = P;
    // nose to nose, or it began to pull out and has no room to steer: it rolls back a little, as drivers do, and then goes round
    if (c.rev > 0 && !this.tail(c, B, n)) c.rev = 0; if ((c.rested = (c.rested ?? 0) - dt) < 0 && !(c.rev > 0) && c.still > 3.5 && leg && !c.zones.some(o => o.held && o.nodes[0].back && o.b > c.u) /* in the middle of a turn: somebody else would drive into the gap, and then neither can go on */ && !(who?.soft !== 1 && c.still < 10 && this.riderAt(c)) /* back there the rider would stand in front of his nose */ && (!c.ask || c.still > 12 && c.pass || who?.soft === 1 && who.ch * c.ch + who.sh * c.sh < -.3 /* nose to nose with the rider, also at a crossing */) && !c.halt && !c.rest && (c.pass ? Math.abs(aim - c.side) > .14 : who && P.gap < 4 && (who.soft === 1 || who.soft === 2 && c.bike && c.still > 8 || who.c && (who.ch * c.ch + who.sh * c.sh < -.5 || who.c.front === c && c.still > 6 && !leg.S.pack /* nose to flank, and neither can drive out: one makes room */) && !(who.c.rev > 0) && (who.c.id < c.id || c.still > 14)))) { if (this.tail(c, B, n)) { c.rev = c.bike ? 1.8 : 3; c.rested = 7; } else { let q = this.after; for (let i = 0; q && i < 8; i++) { if (q.still < 1 || q.ch * c.ch + q.sh * c.sh < .3) break; if (this.tail(q, B, n)) { if (!(q.rev > 0)) { q.rev = 2.2; q.rested = 5; q.room4 = 9; /* it stays there until the one in front has used the room */ } break; } q = this.after; } c.rested = 1.5; } } /* the row behind it makes room, the last one first */
  }
  /** does b wait for c: for the room behind it, because c stands in its way, or to let c go first? Then c must not wait for b */
  heeds(b, c) { return this.t - b.whyT < 1 && (b.why === 'no room behind ' + c.id || b.why === 'stands in the way: ' + c.id || b.why === 'lets in ' + c.id); }
  /** does the rider stand at the side of c? */
  riderAt(c) {
    const r = this.D.rider, dx = r.x - c.x, dz = r.z - c.z, a = dx * c.ch + dz * c.sh;
    return this.rs > 1 && Math.abs(a) < c.hl + .3 && Math.abs(dz * c.ch - dx * c.sh) < c.hw + 1.5;
  }
  /** he asks the person in front of him to step aside */
  askAside(c, P, dt) {
    const { who } = P;
    // A row following a walker can creep for the whole street without
    // stopping. Ask once and let the walker check each step to the edge.
    const person = who?.person;
    if (person && P.gap < 6) {
      // Leave a full lane for other traffic while the person moves over.
      if (person.S.oneway && person.S.lanes >= 2 && person.S.path.at(person.s, this.p).w >= 7) {
        const follows = c.queued > 4 && c.v < 2;
        const along = person.mode === 'walk' && who.ch * c.ch + who.sh * c.sh > .5;
        if (!(person.yield > 0) && (c.still > 3 || follows) && (along || person.mode === 'cross' || person.mode === 'mid')) this.walkers.call(person, c);
      } else if (c.still > 3) this.walkers.call(person, c);
    }
    if (c.room4 > 0) { c.room4 -= dt; if (!(c.rev > 0) && P.gap < 6) { P.gap = .05; P.lead = 0; } }
  }
  /** a car beside c drives off and turns away from it: its rear corner swings out, so c stands until the car is past */
  tailPasses(c, P) {
    for (const b of this.cars) {
      if (b === c || b.bike || b.v < .1 || Math.abs(b.x - c.x) + Math.abs(b.z - c.z) > 8 || b.ch * c.ch + b.sh * c.sh < .7) continue;
      const q = b.zones.find(o => o.held && o.b > b.u - b.hl && Math.abs(o.bend) > .7); if (!q) continue;
      const dx = c.x - b.x, dz = c.z - b.z, k = dz * b.ch - dx * b.sh, a = dx * b.ch + dz * b.sh;
      if (k * q.bend < 0 && Math.abs(k) < b.hw + c.hw + .7 && a < b.hl + c.hl && a > -b.hl - c.hl - .3) { P.gap = Math.min(P.gap, .05); P.lead = 0; return; }
    }
  }
  /** two that wait for each other */
  leanOn(c, P) {
    const { who, leg, B, n, far } = P;
    // Islamabad: two that run the same way lean on each other, and each waits for the other. The one in front drives out slowly
    if (leg?.S.pack) {
      const b = who?.c; if (c.still > 2.5 && b && b.v < .3 && P.gap < (c.still > 6 && b.front === c ? 1.5 /* each stands because of the other, also with a gap between them */ : .6) && !c.halt && b.ch * c.ch + b.sh * c.sh > .2) { const dx = b.x - c.x, dz = b.z - c.z, on = dx * (c.ch + b.ch) + dz * (c.sh + b.sh); if (Math.abs(dz * c.ch - dx * c.sh) > .3) { if (Math.abs(on) > .4 ? on < 0 : c.id < b.id) { c.forced = c.still > 16; if (c.forced || !this.swings(c, b)) { c.frees = b; c.freeT = this.t + 3; } } else if (!(c.rev > 0) && !(c.rested > 0) && b.still > 2.5 && this.swings(b, c) && this.tail(c, B, n)) { c.rev = 1.2; c.rested = 3; /* the front one would drive into his corner: he makes room */ } } }
      if (c.frees && this.t < c.freeT && (c.forced || !this.swings(c, c.frees))) { const L = this.others ??= []; let m = 0; for (let k = 0; k < n; k++) if (B[k].c !== c.frees) L[m++] = B[k]; const now = this.room(c, L, m, c.side, far); if (now > P.gap) { P.gap = now; P.lead = this.lead; P.crawl = Math.min(P.crawl, 2); } } else c.frees = null;
      return;
    }
    // Elsewhere two can end nose to flank where their ways join. Whoever can
    // really drive out past the other goes, slowly, and the other one stands.
    const b = who?.c;
    if (!c.frees && b && c.still > 4 && b.still > 4 && b.front === c && P.gap < 1.5 && !c.halt && !c.rest && !(b.frees === c && this.t < b.freeT) && this.comesFree(c, b)) { c.frees = b; c.freeT = this.t + 4; }
    if (!c.frees) return;
    if (this.t >= c.freeT || c.frees.v > .3) { c.frees = null; return; }
    const L = this.others ??= []; let m = 0;
    for (let k = 0; k < n; k++) if (B[k].c !== c.frees) L[m++] = B[k];
    const now = this.room(c, L, m, c.side, far);
    if (now > P.gap) { P.gap = now; P.lead = this.lead; P.crawl = Math.min(P.crawl, 1.5); }
  }
  /** can c drive the next 4 m of its line without touching b, who stands? */
  comesFree(c, b) {
    const T = c.line; let first = null;
    for (let d = 0; d <= 4; d += .25) {
      const u = c.u + d, i = Math.floor(u), f = u - i;
      if (i < 1 || i + 2 >= T.x.length) return false;
      const ex = T.x[i + 1] - T.x[i], ez = T.z[i + 1] - T.z[i], l = Math.hypot(ex, ez) || 1, ch = ex / l, sh = ez / l;
      const dx = b.x - (T.x[i] + ex * f - sh * c.side), dz = b.z - (T.z[i] + ez * f + ch * c.side);
      const C = Math.abs(ch * b.ch + sh * b.sh), S = Math.abs(ch * b.sh - sh * b.ch);
      const apart = Math.max(
        Math.abs(dx * ch + dz * sh) - c.hl - b.hl * C - b.hw * S,
        Math.abs(dz * ch - dx * sh) - c.hw - b.hl * S - b.hw * C,
        Math.abs(dx * b.ch + dz * b.sh) - b.hl - c.hl * C - c.hw * S,
        Math.abs(dz * b.ch - dx * b.sh) - b.hw - c.hl * S - c.hw * C);
      first ??= Math.min(.05, apart - .01);
      if (apart < Math.max(.01, first)) return false;
    }
    return true;
  }
  /** the square of the speed that the bends ahead allow */
  bendAhead(c, P) {
    const { far, T } = P;
    // All bend limits are nonnegative. Take the root only for the tightest bend.
    // A bend so far ahead that he can still brake for it later does not
    // count, however tight it is. The rest of the line can stay unread.
    const soon = Math.min(c.v0, P.crawl) ** 2, last = Math.min(T.v.length, c.u + far);
    let bendLimit = Infinity;
    for (let i = Math.max(0, Math.floor(c.u)); i < last; i++) {
      const brake = 3.4 * Math.max(0, i - c.u - 1);
      if (brake >= soon) break;
      bendLimit = Math.min(bendLimit, T.v[i] ** 2 + brake);
    }
    return bendLimit;
  }
  /** turns at a crossing that he gives back */
  giveBack(c, P) {
    const { who } = P;
    // the crossing: wait at the edge until it is free and there is room behind it
    if (c.near) for (const o of c.zones) if (o.held && !(o.road >= 0) && !(c.broad && this.slanted(c, o))) { const d = o.a - c.u - c.hl; if (d > .6 + c.v * c.v / 7 && this.rider(c, o) === 'the rider comes') this.release(c, o); } // he has his turn but is not there yet, and the rider has become faster: he can still stop
    if (c.still > 2 && !c.zones.some(o => o.held && o.a - c.u - c.hl <= .5 && o.b > c.u - c.hl)) for (const o of c.zones) if (o.held && o.a - c.u - c.hl > .5) { this.release(c, o); const b = who?.c; if (b?.line && b.after !== c && b.zones.some(q => !q.held && q.way === o.way && this.same(q, o))) { c.after = b; c.afterT = this.t + 9; } } // not in the crossing yet and somebody stands in front: his turn goes back
  }
  /** his indicator */
  indicate(c, P) {
    const { aim } = P;
    c.ask = null; c.ind = c.rest ? -1 : c.pass ? (c.side < aim - .2 ? 1 : 0) : c.age > 3 && aim - c.side > .25 && !c.bike ? 1 : 0; for (const o of c.zones) { const d = o.a - c.u - c.hl; if (o.b > c.u && d < 24 && Math.abs(o.bend) > .35) c.ind = Math.sign(o.bend); if (o.road >= 0 && d < 24) c.ind = Math.sign(o.bend) || 1; }
  }
  /** a crossing ahead: is it his turn, and is there room behind it? */
  /** only bare lanes meet the street here: no driver comes out of them */
  idle(N) { return N.open == null && !N.join && !N.island && !!N.ends && N.ends.filter(e => !bare(e.S)).every((e, i, l) => e.S === l[0].S); }
  /** a turn over to the other half of a wide road (crossOver) */
  uTurn(o) { return Math.abs(o.bend) > 2.5 && o.road < 0 && !o.nodes[0].back && o.nodes[0].open == null; }
  /** The rider comes out of a bare side street, or turns into one: c stops before that mouth. For other drivers it is no crossing */
  giveWay(c, P) {
    const r = this.D.rider, H = this.here(c), list = H && this.bareMouths.get(H.S); if (!list) return;
    const g = Math.hypot(r.gx, r.gz) || 1, along = Math.abs((r.gx * c.ch + r.gz * c.sh) / g);
    if (along > .93 && Math.abs((r.z - c.z) * c.ch - (r.x - c.x) * c.sh) < H.w) return; // he rides along the same street
    for (const { N, s } of list) {
      const on = (s - H.s) * H.d - c.hl; if (on < 1.5 || on > 32) continue;
      const dx = r.x - N.x, dz = r.z - N.z, d = Math.hypot(dx, dz); if (r.v > .8 ? d > 7 + r.v * 2.4 || d > 5 && dx * r.gx + dz * r.gz > 0 : d > 6 || c.wait > 5) continue; /* he stands in the mouth: they let him go for some seconds, then they drive on */
      const gap = Math.max(.05, on - 3.4); if (gap < P.gap) { P.gap = gap; P.lead = 0; }
    }
  }
  /** the rider stands or creeps close beside c: c does not drive on while its side or its tail would swing into him. In a sharp turn (tight) this holds for everybody who is there, also on foot */
  brushes(c, P, tight) {
    const { B, n } = P; for (let k = 0; k < n; k++) { const b = B[k]; if (b.c === c || (b.soft === 2 ? !tight || !b.person : b.soft === 1 ? !c.near || b.v > 3 : !tight || b.v > .8 && !(b.c?.road >= 0) /* those of the big road also while they drive */) || (b.x - c.x) ** 2 + (b.z - c.z) ** 2 > (c.hl + b.hl + 2) ** 2) continue; if (this.swings(c, b)) { if (b.person) this.walkers.call(b.person, c); /* the tail comes round to somebody at the edge: he asks for a step to the side */ this.onFoot = !!b.person; this.brushed = b.c; P.gap = .05; P.lead = 0; return true; } }
    return false;
  }
  /** on a roundabout two come together side by side, one from outside and one who drives round: the one whose nose is behind lets the other one go ahead */
  sideBy(c, P) {
    const { B, n } = P; for (let k = 0; k < n; k++) {
      const b = B[k]; if (!b.c || b.c === c || b.ch * c.ch + b.sh * c.sh < .3 || (b.x - c.x) ** 2 + (b.z - c.z) ** 2 > (c.hl + b.hl + 3) ** 2) continue;
      const on = (b.x - c.x) * (c.ch + b.ch) + (b.z - c.z) * (c.sh + b.sh); if (Math.abs(on) > .4 ? on < 0 : c.id < b.c.id) continue;
      if (this.swings(c, b)) { P.gap = .05; P.lead = 0; return; }
    }
  }
  swings(c, b) {
    const T = c.line, e = clamp(c.hl, 1.35, 1.6), v = Math.max(c.v, .8), C = b.ch, S = b.sh, nose = c.latV ? Math.atan2(c.latV, Math.max(1.6, c.vs ?? c.v)) * .8 : 0, now = apart(c.x, c.z, c.ch, c.sh, c, b, b.x, b.z); if (now < 0) return false;
    for (let t = .3; t < 1.3; t += .3) {
      const u = c.u + v * t; if (u < e || u + e >= T.x.length - 1) return false;
      let ch = sample(T.x, u + e) - sample(T.x, u - e), sh = sample(T.z, u + e) - sample(T.z, u - e); const l = Math.hypot(ch, sh) || 1; ch /= l; sh /= l;
      const side = c.side, x = sample(T.x, u) - sh * side, z = sample(T.z, u) + ch * side, a = nose * Math.exp(-straight(c, v) * t), k = Math.cos(a), q = Math.sin(a);
      const gap = apart(x, z, ch * k - sh * q, sh * k + ch * q, c, b, b.x + C * b.v * t, b.z + S * b.v * t);
      if (gap < .06 && gap < now - .02 && gap < apart(c.x, c.z, c.ch, c.sh, c, b, b.x + C * b.v * t, b.z + S * b.v * t) - .02 /* it is his own move that closes it: else he had better drive on */) return true;
    }
    return false;
  }
  /** b ahead turns off to the side where c would pass: c stays behind him */
  besideTurn(c, P) {
    const o = c.zones.find(o => o.b > c.u && o.a - c.u < 24); if (!o || o.road >= 0 || o.nodes[0].open != null) return;
    for (const b of this.cars) {
      if (b === c || b.bike || (b.x - c.x) ** 2 + (b.z - c.z) ** 2 > 200 || b.ch * c.ch + b.sh * c.sh < .5) continue;
      const q = b.zones.find(q => q.way === o.way && q.nodes[0] === o.nodes[0]); if (!q || Math.abs(q.bend) < .7 || Math.abs(q.bend - o.bend) < .35) continue;
      const lat = (c.z - b.z) * b.ch - (c.x - b.x) * b.sh, gap = (b.x - c.x) * c.ch + (b.z - c.z) * c.sh - b.hl - c.hl;
      if (Math.abs(lat) < b.hw + c.hw + (lat * q.bend > 0 ? 2 : .6 /* on the outer side only close by: both may swing the same way first */) && gap > -b.hl && gap < P.gap) { P.gap = Math.max(.05, gap - .3); P.lead = b.v; }
    }
  }
  /** before a U-turn nobody drives up beside the one ahead: the tail of that one swings out */
  behindTail(c, P, zone) {
    for (const b of this.cars) {
      if (b === c || (b.x - c.x) ** 2 + (b.z - c.z) ** 2 > 200 || b.ch * c.ch + b.sh * c.sh < .5) continue;
      const on = (b.x - c.x) * c.ch + (b.z - c.z) * c.sh, side = Math.abs((b.z - c.z) * c.ch - (b.x - c.x) * c.sh), gap = on - b.hl - c.hl;
      if (gap > -.3 && gap < P.gap && side < b.hw + c.hw + .7 && b.zones.some(q => q.way === zone.way && q.nodes[0] === zone.nodes[0] || Math.abs(q.bend) > 2.2 && q.a - b.u < 24 && q.b > b.u)) { P.gap = Math.max(.05, gap - .3); P.lead = b.v; }
    }
  }
  askTurn(c, P) {
    const { who, zone, B, n, far, T } = P;
    if (zone) { const d = zone.a - c.u - c.hl; if (d < 5 + c.v * c.v / 3.5) { if (!zone.since) zone.since = this.t - Math.min(c.queued ?? 0, 25); /* the time in the row counts too, or newcomers from the other streets always go before the row */ c.ask = zone; const now = (this.n + c.id) % 4 === 0; /* asking costs time: every fourth step */ if (now) zone.ready = !!who?.c?.zones?.some(q => q.held && this.same(q, zone)); /* it waits only for somebody who is in the crossing */ const short = now && c.zones.some(o => o !== zone && !o.held && o.a > zone.a && o.a - zone.b < 22) /* a short piece to the next crossing: only with room for the whole vehicle behind this one, or it stands in this one */, full = zone.b - c.u + c.hl + 1, free = short ? this.room(c, B, n, c.side, full + 1) : 0, go = now && this.rounds.size > 0 && this.roundOf(zone)?.id === zone.way >> 1 /* he drives round: those outside wait for him, so he need not keep their way in clear */ || now && P.gap > d + c.hl * 2 + 1.5 && this.quiet(c, zone) || now && c.still > 6 && (short ? this.who : who)?.c?.v > .4 && (short ? free : P.gap) > d + c.hl * 2 + 3 && zone.road < 0 && !c.leg?.S.pack && zone.nodes.every(N => N.ends.length < 3 && N.open == null) /* past small side lanes he follows a row that moves, also at the pace of a handcart: waiting until it had passed three lanes took over a minute */ || (short ? free >= full || this.lead > 2 && !!this.who?.c && (this.leaves(this.who.c) /* the one in front drives on and does not stop in this piece */ || this.holds(c, zone)) || this.who?.soft === 2 && c.still > 4 && free > d + 5 : P.gap > d + Math.min(zone.b - zone.a + c.hl * 2 + 1, far - d - 1) || P.lead > 2.5 || who?.soft === 2 && c.still > 4 && P.gap > d + 5 /* people cross at the far side: he drives up to them, they are gone when he comes */); if (now) for (let i = 0; i < 3 && c.leg && T.x.length - 1 < zone.b + c.hl * 2 + 24; i++) this.extend(c, zone.b - c.u + c.hl * 2 + 25); /* the whole passage must be known */ if (now && !go && c.still > 3) { const w = (short ? this.who : who)?.person; if (w) this.walkers.call(w, c); } /* people leave the crossing for him */ if (now && !go) c.full = (short ? this.who : who)?.c ?? null, this.no(c, 'no room behind ' + ((short ? this.who : who)?.c?.id ?? ((short ? this.who : who)?.soft === 1 ? 'the rider' : (short ? this.who : who) ? 'people' : 'nobody'))); if (now && go && !(c.side > 1.4 && c.still < 3) /* first back on his own side, if there is room */ && this.may(c, zone)) { this.hold(c, zone); c.ask = null; c.still = Math.min(c.still, .5); c.stood = this.t; /* he starts now: not at once back in the row */ } else if (d + .3 < P.gap) { P.gap = Math.max(.05, d - .2); P.lead = 0; } } }
  }
  /** light and horn for the rider and for people */
  horn(c, P) {
    const { who } = P;
    // the rider comes towards c on its own side: light and horn
    if (who?.soft === 1 && this.meets < -.5 && P.gap < 26 && c.tap <= 0) { c.tap = 3.5; c.flash = .8; this.D.onTap?.(c, true); } else if (who?.soft === 2 && c.wait > .8 && c.tap <= 0) { c.tap = this.rnd(3, 8); this.D.onTap?.(c, false); } else if (who?.soft === 1 && c.wait > 4 && c.tap <= 0) { c.tap = this.rnd(5, 9); this.D.onTap?.(c, false); }
  }
  /** his speed, and one step along his line */
  advance(c, P, dt, v0) {
    const { who } = P;
    const s0 = who?.soft === 2 ? (c.bike ? .8 : 1.1) : who?.soft && P.lead < .3 ? (c.bike ? 2 : 3.6) : c.bike ? .9 : 1.3, want = s0 + Math.max(0, c.v * 1.0 + c.v * (c.v - P.lead) / 3.6); const free = (c.open || byApron(c.leg?.S)) && c.clear && P.gap >= P.seen; /* nobody in sight: the end of his view is not a standing vehicle */ let a = c.halt || c.hit > 0 ? -5 : P.rests ? -1.9 : 1.7 * (1 - (c.v / Math.max(v0, .1)) ** 4 - (free ? 0 : (want / Math.max(P.gap, .25)) ** 2)); a = clamp(a, -6.5, 1.7); const v = clamp(c.v + a * dt, 0, Math.max(Math.min(c.open ? 16 : 14, P.crawl), c.v - 6 * dt)), go = Math.max(0, Math.min(v * dt, P.gap - .35)); c.v = Math.min(v, go / dt + .04); if (c.rev > 0) { const s = Math.min(c.rev, (c.bike ? .8 : 1) * dt); c.rev -= s; c.u -= s + go; c.v = 0; } c.vs = Math.max(c.v, (c.vs ?? c.v) - 9 * dt); c.u += go; c.braking = a < -.9 || c.v < .1; c.wait = c.v < .4 ? c.wait + dt : 0; c.still = c.v < .25 ? c.still + dt : 0; if (!c.still) c.stood = this.t; c.by = who && P.gap < 6 ? who.c?.id ?? (who.soft === 2 ? 'people' : 'rider') : c.ask ? 'crossing ' + c.ask.N.id : '';
  }
  /** the crossings that lie behind him */
  leaveZones(c) {
    this.set(c, c.u, c.side); for (let i = 0; i < c.zones.length; i++) { const o = c.zones[i]; if (o.road >= 0 && o.held && c.u >= o.b - 6) { this.leave(c, o); return; } if (c.u - c.hl > o.b) { this.release(c, o); c.zones.splice(i--, 1); } }
  }
  /** a person walks in front of c along the edge: c moves over a little and goes past, first within its own half, and a little over the middle when nobody comes */
  aside(c, b, B, n) {
    const H = this.here(c); if (!H) return; const past = (b.x - c.x) * c.ch + (b.z - c.z) * c.sh + c.hl + 3;
    for (let k = .2; k < 1.9; k += .2) { const edge = H.abs + k + c.hw, side = c.side + k; if (edge > (H.S.oneway ? H.w / 2 - .2 : H.w < 4.4 ? 0 : .7) || Math.abs(this.kept(c, side) - side) > .1) return; const over = edge > -.05 && !H.S.oneway; if (over && this.comes(c, 26) || this.full(c, B, n, 1) || this.room(c, B, n, side, past + 2) < past) continue; c.how = 'aside'; c.pass = new Pass(side, true, c.u + past + 2); return; }
  }
  /** c and b stand nose to nose: c goes over to its own side of the road, only as far as it needs to get past b. The other one does the same */
  apart(c, b, B, n) {
    if (c.pass?.apart) return; const past = (b.x - c.x) * c.ch + (b.z - c.z) * c.sh - c.hl + b.hl;
    for (let k = .2; k < 2.7; k += .25) { const side = c.side - k; if (Math.abs(this.kept(c, side) - side) > .1) break; if (this.room(c, B, n, side, past + 3) < past) continue; c.how = 'apart'; c.pass = new Pass(side, true, c.u + c.hl + past + 1, undefined, undefined, undefined, undefined, undefined, true); break; }
  }
  // off() for the points in front of a vehicle. It looks at the same metre of
  // its line several times on the way there: the last eight answers stay.
  offOf(c, x, z) {
    const A = c.edges ??= new Float64Array(24).fill(NaN);
    if (c.edgeV !== this.town.version) { c.edgeV = this.town.version; A.fill(NaN); }
    for (let j = 0; j < 24; j += 3) if (A[j] === x && A[j + 1] === z) return A[j + 2];
    const e = this.off(x, z), j = c.edgeAt;
    A[j] = x; A[j + 1] = z; A[j + 2] = e; c.edgeAt = (j + 3) % 24;
    return e;
  }
  /** a sideways place for c, moved back so far that it stays on the asphalt now and in the next metres, also in a bend and where the street gets narrow */
  kept(c, side) {
    if (Math.abs(side) < .05 && Math.abs(c.side) < .05) { c.most = 9; return side; } if (c.most == null || (this.n + c.id) % 4 === 0 || side !== c.asks) { c.asks = side; const T = c.line, s = Math.abs(side) > .05 ? side : c.side; let most = Math.abs(s); for (const k of c.v < 1 ? NEAR : AHEAD) { const i = Math.min(T.x.length - 2, Math.max(1, Math.round(c.u + k))), dx = T.x[i + 1] - T.x[i - 1], dz = T.z[i + 1] - T.z[i - 1], l = Math.hypot(dx, dz) || 1, X = T.x[i] - dz / l * s, Z = T.z[i] + dx / l * s, O = this.town.island(X, Z, 6), e = Math.max(this.offOf(c, X, Z) + c.hw + (c.bike && c.narrow && (c.pass?.apart || c.queued > 2) ? .01 /* nose to nose in a tight lane a bike goes right along its kerb */ : .16), O ? O.r + c.hw + .5 - Math.hypot(X - O.x, Z - O.z) : -9, this.onBed(T.x[i], T.z[i], X, Z, c.hw)); if (e > 0) most = Math.min(most, Math.max(0, Math.abs(s) - e)); } c.most = most; }
    return clamp(side, -c.most, c.most);
  }
  /** Asghar Mall Road has a planted kerb in the middle. How far does somebody hw wide reach over its edge at X, Z, whose own line is at x, z? */
  onBed(x, z, X, Z, hw) {
    if (this.bedV !== this.town.version) {
      this.bedV = this.town.version; const S = this.town.streets.find(S => S.path && mallBed(S, BED.start)), p = S?.path.at((BED.start + BED.end) / 2, {}); this.bed = S ? { S, x: p.x, z: p.z } : null;
    }
    const b = this.bed; if (!b || (x - b.x) ** 2 + (z - b.z) ** 2 > 900) return -9;
    const s = this.nearS(b.S, { x, z }); if (!mallBed(b.S, s, 1.5)) return -9;
    const p = b.S.path.at(s, this.p), lat = (x, z) => (x - p.x) * p.rx + (z - p.z) * p.rz, own = lat(x, z);
    return Math.abs(own) > 6.6 ? -9 : BED.half + .15 + hw - lat(X, Z) * (Math.sign(own) || 1);
  }
  /** the street under c: { S, d, w, abs }, abs = metres right of its middle in the direction of c. null on a crossing or where two streets lie side by side */
  here(c) { let b = null; for (const q of this.town.near(c.x, c.z)) if ((!b || q.e < b.e) && Math.abs(Math.cos(this.town.dir(q) - c.h)) > .85) b = q; if (!b || b.e > 0) return null; const d = Math.cos(this.town.dir(b) - c.h) > 0 ? 1 : -1; return { S: b.S, d, s: b.s, w: b.S.path.at(b.s, this.p).w, abs: b.lat * d }; }
  /** does somebody come towards c, within m metres? Then nobody goes round another one in a tight lane */
  comes(c, m) { const r = this.D.rider; const on = (x, z, ch, sh) => { const dx = x - c.x, dz = z - c.z, a = dx * c.ch + dz * c.sh; return a > 0 && a < m && Math.abs(dz * c.ch - dx * c.sh) < 3 && ch * c.ch + sh * c.sh < -.3; }; return on(r.x, r.z, r.gx, r.gz) || this.cars.some(o => o !== c && on(o.x, o.z, o.ch, o.sh)); }
  /** the same, and also a rider who stands and looks towards him */
  toward(c, m) {
    if (this.comes(c, m)) return true;
    const r = this.D.rider, dx = r.x - c.x, dz = r.z - c.z, a = dx * c.ch + dz * c.sh;
    return a > 0 && a < m && Math.abs(dz * c.ch - dx * c.sh) < 7 && Math.cos(this.rh) * c.ch + Math.sin(this.rh) * c.sh < -.3;
  }
  /** does the next crossing lie less than m metres ahead? */
  soon(c, H, m) { const s = this.nearS(H.S, c), N = this.next(H.S, s, H.d); return !!N && Math.abs(N.s - s) < m; }
  /** is there room for the bike c in the row in front of b, and does b not wait for a crossing? */
  landing(b, c) { if (b.ask || b.road >= 0 || this.queue(b)) return false; for (const o of this.cars) if (o !== b && o !== c && o.ch * b.ch + o.sh * b.sh > .5) { const dx = o.x - b.x, dz = o.z - b.z, a = dx * b.ch + dz * b.sh; if (a > 0 && a - b.hl - o.hl < c.hl * 2 + 4 + b.v * 1.5 && Math.abs(dz * b.ch - dx * b.sh) < o.hw + b.hw) return false; } return true; }
  /** does the row in front of c wait for a crossing? Then nobody goes past it */
  /** is the ground behind c free for a slow roll back? */
  tail(c, B, n) {
    this.after = null; if (c.u - c.hl < 1.2) return false; for (let k = 0; k < n; k++) { const b = B[k]; if (b.c === c) continue; const dx = b.x - c.x, dz = b.z - c.z, C = Math.abs(b.ch * c.ch + b.sh * c.sh), S = Math.sqrt(Math.max(0, 1 - C * C)), a = -(dx * c.ch + dz * c.sh); if (a > 0 && a - c.hl - b.hl * C - b.hw * S < .5 + Math.max(0, b.v * (b.ch * c.ch + b.sh * c.sh)) * 1.1 /* somebody drives up behind it */ && Math.abs(dz * c.ch - dx * c.sh) < c.hw + b.hw * C + b.hl * S + .2) { this.after = b.c ?? null; return false; } } return true;
  }
  queue(c) { let q = c.front; for (let i = 0; q && i < 12; i++) { if (q.ask || q.zones?.some(o => o.held && o.b > q.u)) return true; q = q.front; } return false; }
  /** Near a place where all turn round, the other half of the road is the
   *  way back for those who have turned, and before a round island it is
   *  the way out for those who come round it. Does `who` only stand in the row
   *  there, or creep forward with it? Then nobody overtakes him, or both rows stand nose to nose */
  rowBack(c, who) {
    const z = c.zones.find(o => o.nodes.some(q => q.back || q.island) && o.b > c.u && o.a - c.u < 70); if (!z) return false;
    if (z.nodes[0].back && z.a - c.u < 35 && (who.c ? who.c.v < 1 && who.c.ch * c.ch + who.c.sh * c.sh > .7 : who.soft === 2)) return true; // close to it for nobody at all: whoever stands beside the row there closes the way back
    if (who.c) return who.c.front ? who.c.front.v < 3 : who.c.v < 1 && /^(rider|people)$/.test(who.c.by ?? ''); // he can also stand behind the rider or somebody on foot
    if (who.soft !== 1) return false;
    return this.cars.some(b => {
      if (b === c || b.v > 3 || b.ch * c.ch + b.sh * c.sh < .7) return false;
      const dx = b.x - who.x, dz = b.z - who.z, on = dx * c.ch + dz * c.sh;
      return on > 0 && on < b.hl + 8 && Math.abs(dz * c.ch - dx * c.sh) < b.hw + 1;
    });
  }
  /** where c is on street S */
  nearS(S, c) { const q = this.town.near(c.x, c.z).find(q => q.S === S); return q ? q.s : 0; }
  /** the place of c at u metres of its line */
  set(c, u, side) {
    const T = c.line, end = T.x.length - 1 - .001, e = Math.max(1.35, Math.min(1.6, c.hl));
    const back = clamp(u - e, 0, end), front = clamp(u + e, 0, end), mid = clamp(u, 0, end);
    const dx = sample(T.x, front) - sample(T.x, back), dz = sample(T.z, front) - sample(T.z, back);
    const l = Math.hypot(dx, dz) || 1, ch = dx / l, sh = dz / l;
    c.x = sample(T.x, mid) - sh * side; c.z = sample(T.z, mid) + ch * side; c.y = sample(T.y, mid);
    const rise = (sample(T.y, front) - sample(T.y, back)) / l; c.ch = ch; c.sh = sh; c.h = Math.atan2(sh, ch); c.cp = 1 / Math.sqrt(1 + rise * rise); c.sp = -rise * c.cp; c.vx = ch * c.v; c.vz = sh * c.v; if (c.latV) { const a = Math.atan2(c.latV, Math.max(1.6, c.vs ?? c.v)) * .8, x = Math.cos(a), y = Math.sin(a); c.ch = ch * x - sh * y; c.sh = sh * x + ch * y; c.h += a; }
    this.walkZone?.keep(c);
  }
  /** place and lean of c between two steps, f = 0..1, as a matrix */
  pose(c, f, m) {
    if (c.half) f = c.late + f * .5;
    this.set(c, c.pu + (c.u - c.pu) * f, c.pside + (c.side - c.pside) * f); const T = c.line, i = clamp(Math.round(c.u), 2, T.x.length - 3), k = wrap(Math.atan2(T.z[i + 2] - T.z[i], T.x[i + 2] - T.x[i]) - Math.atan2(T.z[i] - T.z[i - 2], T.x[i] - T.x[i - 2])) / 2; c.tilt = (c.tilt ?? 0) + ((c.bike ? clamp(k * c.v * c.v / 9.8, -.4, .4) : 0) - (c.tilt ?? 0)) * .08; const roll = c.tilt + (c.rz ?? 0), nose = c.rx ?? 0, u = Math.cos(roll), v = Math.sin(roll), p = Math.cos(nose), q = Math.sin(nose), a = c.cp * p - c.sp * q, b = c.sp * p + c.cp * q, { ch, sh } = c, e = m.elements;
    e[0] = sh * u + ch * v * b; e[1] = a * v; e[2] = sh * v * b - ch * u; e[3] = 0; e[4] = ch * u * b - sh * v; e[5] = a * u; e[6] = ch * v + sh * u * b; e[7] = 0; e[8] = a * ch; e[9] = -b; e[10] = a * sh; e[11] = 0; e[12] = c.x; e[13] = c.y; e[14] = c.z; e[15] = 1;
  }
}
