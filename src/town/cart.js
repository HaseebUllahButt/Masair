// The loaded motorcycle has a wide load and uses the same kerb space as a cart.
import { Pass, Rest } from './things.js';
export function cart(k) {
  return k && (k.id === 'handcart' || k.id === 'donkey' || k.id === 'bikeLoad');
}

const spacing = 150;

// A driver has already picked the next 72 m of road. Reserve that approach
// while turning, too. Opposing carts would meet, so let only one enter.
// The one-way roads of Islamabad with two or three lanes: carts never meet
// there and everybody gets past. A loaded bike without a next street would stop
// for good in the lane.
const free = (T, S) => S.oneway && (T.wide2(S) || !!S.pack && S.edges[0][6] > 6);
export function cartSpace(T, S, s, d, self = null) {
  if (free(T, S)) return true;
  for (const other of T.cars) {
    if (other === self || !cart(other.kind)) continue;
    const here = T.here(other);
    if (here?.S === S) {
      // Give a newly placed loaded bike room to brake from its initial speed.
      if (here.d !== d || Math.abs(here.s - s) < spacing + 10) return false;
    } else if (other.leg?.S === S || other.zones.some(o => (o.way >> 1) === S.id)) return false;
  }
  return true;
}

// Check the gap again as the two loads move. Ease off before catching a
// slower cart or one that has stopped. Never move a visible cart by hand.
export function cartPace(T, c) {
  let pace = c.v0;
  for (const b of T.cars) {
    if (c === b || !cart(b.kind) || (b.x - c.x) ** 2 + (b.z - c.z) ** 2 > (spacing + 30) ** 2) continue;
    const h = T.here(c), q = T.here(b);
    if (!h || q?.S !== h.S || h.d !== q.d || free(T, h.S)) continue;
    const ahead = (q.s - h.s) * h.d;
    if (ahead > 0) pace = Math.min(pace, Math.max(0, (ahead - spacing - 1) * .5));
  }
  return pace;
}

// Three slow followers in the same row. Do not count pedestrians, crossing
// traffic or people already getting past. Use the regular kerb stop so the
// driver checks the space beside the cart before moving into it.
export function pullIn(T, c, bodies, count) {
  if (c.run < 1e8) return; // it has just let a row by: first it drives on for some metres
  if (c.rest) {
    // The first follower may be too wide to pass, even after a load
    // reaches the kerb. Move on if the queue has stopped behind it.
    if (c.still < 4 || c.hit > 0 || Math.abs(c.side - c.rest.side) > .12) return;
    let stuck = false;
    for (let i = 0; i < count; i++) {
      const b = bodies[i];
      if (b.c === c || !b.c && b.soft !== 1) continue;
      const dx = c.x - b.x, dz = c.z - b.z;
      const gap = dx * c.ch + dz * c.sh - c.hl - b.hl;
      const right = dx * c.sh - dz * c.ch;
      if (gap < -2 * (c.hl + b.hl) || gap > 4 || Math.abs(right) > c.hw + b.hw + 1.1) continue;
      if (gap < 0 || b.v > .5 || b.c?.pass) return; // somebody is going past
      if (c.ch * b.ch + c.sh * b.sh > .85 && Math.abs(right) < c.hw + b.hw + .2 &&
          (b.c ? b.c.still > 2 && b.c.front === c : T.rs > 2)) stuck = true;
    }
    // Resume along the kerb. The usual side check keeps the load there
    // until the rider is clear of its rear corner.
    if (stuck) c.rest.t = 0;
    return;
  }
  if (c.pass || c.hit > 0 || c.zones.some(o => o.b > c.u - c.hl - 4 && o.a < c.u + c.hl + 15)) return;
  let waiting = 0, nearest = Infinity, width = 0, last = null, far = 0;
  for (let i = 0; i < count; i++) {
    const b = bodies[i];
    const me = b.soft === 1; // the player waits behind it too, and counts as two
    if (!b.c && !me || b.c?.pass || b.v > Math.max(3, c.v + 1.5) || c.ch * b.ch + c.sh * b.sh < .85) continue;
    const dx = c.x - b.x, dz = c.z - b.z, behind = dx * c.ch + dz * c.sh;
    if (behind < c.hl || behind > 32 || Math.abs(dx * c.sh - dz * c.ch) > c.hw + b.hw + 1.1 /* who looks past it on the right still waits */) continue;
    if (behind < nearest) { nearest = behind; width = 2 * b.hw; }
    if (behind > far) { far = behind; last = b.c; }
    waiting += me ? 2 : 1;
  }
  if (waiting < 3) return;
  const h = T.here(c);
  if (!h || free(T, h.S) /* they pass him in the next lane */ || (h.S.oneway ? h.w : h.w / 2) < 2 * c.hw + width + .65) return;
  // The first follower must be clear of the crossing before he may pass.
  // A stop close to its exit locks the crossing behind the cart.
  for (const o of T.stops.get(h.S) ?? []) { const past = (h.s - o.s) * h.d; if (o.N.ends.length > 1 && past > 0 && past < c.hl + 22) return; }
  const side = c.side - h.abs - h.w / 2 + c.hw + .16;
  if (Math.abs(T.kept(c, side) - side) < .08 && !T.full(c, bodies, count, -1)) c.rest = new Rest(side, 18, last);
}

// A moving cart can hold up a whole row without ever reaching the normal
// stopped-vehicle rule. Pass to the right, within this carriageway only.
export function passCart(T, c, b, bodies, count) {
  const gap = (b.x - c.x) * c.ch + (b.z - c.z) * c.sh - b.hl - c.hl;
  if (c.pass || c.rest || cart(c.kind) || gap < 0 || gap > 16 || b.v > c.v0 - .8 ||
      b.ch * c.ch + b.sh * c.sh < .94 || b.pass || b.ask || T.queue(b)) return;
  const h = T.here(c);
  if (!h || T.here(b)?.S !== h.S) return;
  const reach = Math.max(12, gap + 2 * (b.hl + c.hl) + 5);
  if (c.zones.some(o => o.b > c.u - c.hl && o.a < c.u + reach + 5)) return;
  const right = h.abs + (b.z - c.z) * c.ch - (b.x - c.x) * c.sh + b.hw + c.hw + .4;
  if (right + c.hw > (h.S.oneway ? h.w / 2 - .2 : -.09)) return;
  const side = right - h.abs + c.side;
  if (side <= c.side || side - c.side > 3 || T.full(c, bodies, count, 1) ||
      Math.abs(T.kept(c, side) - side) > .05) return;
  // The driver ahead may already be passing. Follow at a safe distance
  // instead of waiting for that driver to clear the entire straight.
  const clear = T.room(c, bodies, count, side, reach);
  if (clear < reach - .1 && (clear < 4 || T.lead < 1.4 || !T.who?.c || T.who.c === b || T.meets < 0)) return;
  c.pass = new Pass(side, true, c.u + reach, undefined, b, c.u + reach + 15, undefined, true);
}
