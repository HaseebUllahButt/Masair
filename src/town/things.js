// The small things of the town traffic: made in traffic.js and cart.js.
import { warm } from '../ride/drivers.js';
// Like Car in src/ride/drivers.js: these have every field from birth, and the first one of each kind stays (warm).
/** one crossing on the way of a vehicle: from a to b on its line. held: it is his now. road: a street of the big road that he crosses or joins */
export class Zone {
  constructor(N, a, b, bend, way, nodes, road, held, since, from = undefined) { this.N = N; this.a = a; this.b = b; this.bend = bend; this.way = way; this.nodes = nodes; this.road = road; this.held = held; this.since = since; this.from = from; this.s = NaN; this.turn = undefined; this.ready = undefined; this.seen = undefined; this.mark = NaN; this.markD = NaN; this.turnAt = NaN; }
}
/** the way round something: how far to the side, and until where on his line */
export class Pass {
  constructor(side, tight, to, slow = undefined, over = undefined, last = undefined, wrong = undefined, cart = undefined, apart = undefined) { this.side = side; this.tight = tight; this.to = to; this.slow = slow; this.over = over; this.last = last; this.wrong = wrong; this.cart = cart; this.apart = apart; }
}
/** he stands at the edge for t seconds. last: the one he lets by (cart.js) */
export class Rest { constructor(side, t, last = undefined) { this.side = side; this.t = t; this.last = last; } }
/** the street he is on: direction d, the place s up to which his line is drawn, the next crossing there */
export class Leg { constructor(S, d, s, at = null, near = undefined) { this.S = S; this.d = d; this.s = s; this.at = at; this.near = near; this.soon = false; } }
warm(Zone.first = new Zone(null, 1, 1, 0, 1, null, 1, false, 0), /^(a|b|way|road)$/); warm(Pass.first = new Pass(0, false, 0), /^$/); warm(Leg.first = new Leg(null, 1, 0), /^d$/); warm(Rest.first = new Rest(0, 0), /^$/);
