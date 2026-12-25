// The front wheel in the air. The bike is a slow pendulum over its rear wheel: the throttle lifts, the brake lowers, and
// the higher it stands the less throttle it needs. Round the sweet spot everything goes slower, so it floats and stays calm.
// Come down straight and it is only a chirp of the tyre; come down crooked and the bars shake; lean too far back and you fall.
import { WHEEL } from '../models/hero.js';
import { B, clamp, follow } from './handling.js';

// The rider drops to the gear that pulls, kicks the clutch and pulls at the bars. A true 72 cc bike does this only in first or
// second gear; here it works up to 50 km/h, because riders press the key at that speed. Slower or faster it is one short pull.
export const LIFT = { on: true, from: 3.3, to: 13.9, sweet: 0.44, over: 1.12, high: 0.6 }; // speeds in m/s, angles in radians
const KEY = 'pindi-wheelie', AX = WHEEL.rear[2]; // the rear wheel stands this far behind the middle of the bike
export class Wheelie {
  constructor(ride) { Object.assign(this, { ride, a: 0, w: 0, power: 0, up: false, was: 0, length: 0, time: 0, top: 0, roll: 0, phase: 0, best: +(typeof localStorage === 'undefined' ? 0 : localStorage.getItem(KEY)) || 0, show: 0, last: null, fork: 0 }); }
  reset() { this.spent = true; this.nod = 0; this.a = this.w = this.power = this.roll = this.fork = 0; this.up = false; this.ride.wheelUp = false; }
  /** one step; gives back the hand that is left for the road */
  step(dt, input) {
    if (!LIFT.on) return input; this.kick = Math.max(0, (this.kick ?? 0) - dt * 2.4); this.ride.st.hold = this.up; // the gear stays in while the wheel is up
    const r = this.ride, ask = !!input.wheelie, fresh = ask && !this.was; this.was = ask; if (!ask) this.spent = false; const keys = ask && !!input.keys, S = keys && input.throttle > 0.5 ? LIFT.high : LIFT.sweet; if (ask) this.soft = keys; // on the keyboard the bike keeps the balance itself: the up arrow floats higher, the down arrow lowers this.fork = follow(this.fork, this.up ? 1 : 0, 9, dt); this.show -= dt;
    if (!this.up) {
      // too slow or too fast for a real one: a single pull. The front gets light, comes up a few degrees and drops with a nod
      if (fresh && (r.v < LIFT.from || r.v > LIFT.to) && !(input.brake > 0) && !(r.touching > 0) && !this.nod) { const fast = r.v > LIFT.to; this.nod = 1e-6; this.peak = fast ? 0.078 : Math.min(0.055, 0.024 + r.v * 0.02); this.kick = fast ? 0.75 : 0.35; if (fast) this.spent = true; }
      if (this.nod) { this.nod += dt / 0.55; this.a = this.nod < 1 ? this.peak * 0.5 * (1 - Math.cos(2 * Math.PI * this.nod)) : 0; if (this.nod >= 1) { this.nod = 0; r.bumpV -= 0.55; if (this.peak > 0.04) r.audio?.land?.(0.12); } }
      if (!(fresh || (ask && this.wish > 0) || (keys && !this.spent)) || r.v > LIFT.to) { this.wish = 0; return input; } // a pull just before the speed is there still counts for a moment
      this.wish = fresh ? 1.2 : this.wish - dt; if (r.v < LIFT.from || (keys ? input.brake > 0 : input.throttle < 0.3) || Math.abs(r.leanTotal) > 0.3 || r.touching > 0) return input; this.up = r.wheelUp = true; this.saved = false; this.kick = 1; r.st.clutch = 0; this.a = Math.max(this.a, 0.004); this.nod = 0; this.w = 0.2; while (r.st.gear > 1 && r.v * B.rpm[r.st.gear - 1] < 8300) r.st.gear--; /* down to the gear that pulls */ this.power = 0.8; this.length = this.time = this.top = this.roll = 0; this.wish = 0; this.phase = r.at; }
    const hand = keys ? (input.brake > 0 ? 0 : clamp(0.79 * (1 - this.a / 0.98) + (S - this.a) * 2.4 - this.w * 0.7, 0, 1)) : input.throttle; this.power = follow(this.power, hand, 5, dt); const calm = Math.exp(-(((this.a - S) / 0.15) ** 2)), fast = 1 - 0.25 * clamp((r.v - 14) / 13, 0, 1);
    // lift by the engine, weight of the bike (less the further it stands over its wheel), the sweet spot, the brake, the air
    let f = ask && !this.saved ? 5.2 * fast * this.power - 4.1 * (1 - this.a / 0.98) - (S - this.a) * -2.6 * calm + this.kick * 5 : this.soft ? -3 - this.a * 1.2 : -4.6 - this.a * 2; f -= input.brake * (keys ? 3 : 9); this.w += (f - this.w * (2.0 + (this.w > 0 ? 17 : 6) * calm)) * dt; this.w = clamp(this.w, -2.6, 1.6); this.a += this.w * dt;
    this.time += dt; this.length += r.v * dt; this.top = Math.max(this.top, this.a);
    // a little work for the hands: the bike wants to tip to one side, slowly, and a light touch holds it
    this.phase += dt; const sway = 0.07 * Math.sin(this.phase * 1.3) + 0.05 * Math.sin(this.phase * 0.71 + 2); this.roll += (this.roll * 1.1 + sway + input.steer * 0.95 - this.rollV() * 0.2) * dt; if (Math.abs(input.steer) < 0.05) this.roll *= Math.exp(-dt * 1.5); this.roll = clamp(this.roll, -0.45, 0.45);
    if (this.a > LIFT.over && this.w > -0.2) { const { a, w } = this; this.up = r.wheelUp = false; if (r.crash?.looped(a, w)) return input; this.a = Math.min(a, LIFT.over); this.up = r.wheelUp = true; this.w = -1.2; this.saved = true; } // gentle mode: the rider saves it, the wheel comes down hard, also with the key still held
    if (this.a <= 0) { this.land(); return input; }
    return { ...input, steer: clamp(input.steer * 0.3 + this.roll * 0.35, -0.6, 0.6), throttle: Math.min(hand, 1) * 0.95, brake: input.brake * 0.45, coast: 0.15 };
  }
  rollV() { return this.roll; }
  land() {
    const r = this.ride, hit = clamp(-this.w / 2.4, 0.1, 1), skew = Math.abs(this.roll) + Math.abs(r.st.lean) * 0.6; this.end(this.length); this.spent = true; r.bumpV -= 0.5 + 1.5 * hit; r.st.shake = Math.max(r.st.shake, 0.08 + 0.26 * hit); r.audio?.land?.(hit); if (skew > 0.2 && this.ride.v > 4) r.kick(Math.sign(this.roll || r.st.lean || 1), clamp((skew - 0.12) * 2.2, 0.25, 0.95)); this.roll = 0;
  }
  end(length) { const best = length > this.best; this.up = this.ride.wheelUp = false; this.a = this.w = 0; this.last = { length, time: this.time, top: this.top }; if (length < 12) return; this.record = best; if (best) { this.best = length; try { localStorage.setItem(KEY, length.toFixed(1)); } catch { /* no memory: only for this ride */ } } this.show = 3.2; this.ride.flow?.say(`${Math.round(length)} m on one wheel` + (best ? ', your longest' : `, longest ${Math.round(this.best)} m`)); }
  /** the bike turns round the ground under its rear wheel: how far its middle moves back and up */
  shift(a) { return [AX * (1 - Math.cos(a)), AX * Math.sin(a)]; }
}
