// Two thumbs on the glass, with nothing drawn there. Pure maths: no page, no three.js. tools/ui/thumbs.mjs tests it.
//
// The left half steers. The thumb lands anywhere; sliding from that point leans the bike. Past full steer the
// point follows the thumb, so sliding back works at once.
// The right half is the speed. Landing keeps the present speed, sliding up asks for more, sliding down brakes,
// holding still keeps what was asked for. A change of direction counts from the speed the bike has now, so a
// small pull down always slows the bike, also when it is still gathering speed. Letting go rolls off softly.
// A quick pull down and up of the right thumb asks for a wheelie. While the wheel is up the thumb is the throttle
// itself: held still where the pull ended the front floats, a little up lifts, a little down lowers. Far down or
// letting go ends it. If the bike is too slow or too fast for it, the thumb is the speed again after a moment.
import { cruise, clamp } from '../ride/handling.js';

export const T = {
  reach: 58, // CSS pixels from the middle to full steer, about 9 mm. Tight turns need full steer, so it must be easy
  dead: 3, curve: 1, // src/ride/hand.js shapes the hand for all inputs
  up: 0.2, down: 0.22, // m/s asked for per pixel
  turnBack: 5, // pixels the other way before it counts as a change of direction
  top: 21.5, // m/s, a little over the top speed of the CD 70
  press: 0.35, walk: 5, // a still press on a standing bike sets off gently: after s, to m/s
  rollOff: 0.6, // seconds from full throttle to none after letting go
  flick: { ms: 380, down: 22, up: 32, settle: 130 }, // settle: ms in which the end of the pull is still found
  lift: 60, // pixels to half the throttle more or less while the wheel is up
  wait: 0.6, // s for the wheel to come up
};

export class Thumbs {
  constructor() { this.v = 0; this.reset(); }
  reset() { this.left = this.right = null; this.steer = 0; this.throttle = this.brake = 0; this.wheelie = 0; }

  /** width: of the screen. t: milliseconds */
  down(id, x, y, t, width) {
    // the newest finger on a half takes over, so a lost finger can never hold the bike
    if (x < width / 2) { this.left = { id, x0: x, l: clamp(x - 14, 34, T.reach), r: T.reach }; this.steer = 0; }
    else { this.right = { id, y, want: this.v, dir: 0, back: 0, run: 0, t0: t, dip: null, held: 0, still: this.v < 0.8 }; this.wheelie = 0; }
  }

  move(id, x, y, t) {
    const a = this.left, b = this.right;
    if (a?.id === id) {
      let d = x - a.x0;
      if (d > a.r) { a.x0 = x - a.r; d = a.r; } else if (d < -a.l) { a.x0 = x + a.l; d = -a.l; }
      const n = Math.abs(d) < T.dead ? 0 : d / (d < 0 ? a.l : a.r);
      this.steer = Math.sign(n) * Math.abs(n) ** T.curve;
    }
    if (b?.id === id) {
      const d = b.y - y; b.y = y; if (!d) return; // up is +
      if (this.wheelie) {
        if (t - b.up0 < T.flick.settle) b.top = Math.min(b.top, y);
        if (y - b.top > T.lift * 1.25) this.land(b, -1);
        return;
      }
      if (b.dir && Math.sign(d) === b.dir) { b.back = 0; this.slide(b, d); }
      else {
        b.back += d;
        if (Math.sign(b.back) !== b.dir && Math.abs(b.back) >= T.turnBack) this.turn(b, t);
      }
      if (b.dir > 0 && b.dip != null && !this.wheelie && b.run >= T.flick.up) { if (t - b.dip <= T.flick.ms) { this.wheelie = 1; b.top = y; b.up0 = t; b.wait = 0; b.flew = false; } b.dip = null; }
    }
  }
  /** the wheel comes down: the thumb sets the speed again, from the speed there is */
  land(b, dir = 0) { this.wheelie = 0; b.dir = dir; b.back = b.run = 0; b.dip = null; b.want = this.v; }
  /** the thumb goes the other way: count from the speed the bike has */
  turn(b, t) {
    const dir = Math.sign(b.back), quick = b.dir < 0 && b.run >= T.flick.down && t - b.t0 <= T.flick.ms;
    b.dip = dir > 0 && quick ? b.t0 : null; b.dir = dir; b.t0 = t; b.run = 0;
    b.want = dir > 0 ? Math.max(b.want, this.v) : Math.min(b.want, this.v);
    const d = b.back; b.back = 0; this.slide(b, d);
  }
  slide(b, d) { b.run += Math.abs(d); b.still = false; b.want = clamp(b.want + d * (d > 0 ? T.up : T.down), 0, T.top); }

  up(id) {
    if (this.left?.id === id) { this.left = null; this.steer = 0; }
    if (this.right?.id === id) { this.right = null; this.wheelie = 0; }
  }

  /** v m/s and pitch (rad, + uphill) of the bike now; up: its front wheel is in the air; float: the throttle that
   *  brings the front to where it floats. Sets steer, throttle, brake. */
  read(dt, v, pitch = 0, up = false, float = 0.5) {
    this.v = v; const b = this.right;
    if (!b) { this.brake = 0; this.throttle = Math.max(0, this.throttle - dt / T.rollOff); return this; }
    if (this.wheelie) { if (up) b.flew = true; else if (b.flew) this.land(b); else if ((b.wait += dt) > T.wait) { this.wheelie = 0; b.dir = 0; b.back = b.run = 0; } }
    if (this.wheelie) { this.throttle = clamp((up ? float : 0.6) + (b.top - b.y) / T.lift / 2, 0, 1); this.brake = 0; return this; }
    if (b.still && (b.held += dt) > T.press) { b.want = T.walk; b.still = false; }
    const dv = b.want - v;
    if (b.want < 0.3 || dv < -0.4) { this.throttle = 0; this.brake = b.want < 0.3 && v < 0.5 ? (b.dir < 0 ? 1 : 0.4) : clamp(-dv * 0.17, 0, 1); return this; } // a pull down on a standing bike is the full brake: held, it walks the bike back from a kerb
    this.throttle = clamp(cruise(v, pitch) + dv * 0.5, 0.01, 1); this.brake = 0; return this;
  }
}
