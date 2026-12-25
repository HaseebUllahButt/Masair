// The front wheel in the air, at any time and any speed: hold the key and the front comes up at once, and it stays up as long
// as the key is held. The rider can steer softly. Let go, or brake, and it comes down softly with a chirp of the tyre.
import { WHEEL } from '../models/hero.js';
import { clamp, follow } from './handling.js';

export const LIFT = { on: true, from: 0, to: 99, sweet: 0.44, high: 0.52, up: 13, down: 8.5, steer: 0.5, gas: 0.45 }; // speeds in m/s; angles in radians, with the throttle closed and open; how fast it goes up and down; how much of the steering is left; the least throttle that keeps the engine pulling
const KEY = 'pindi-wheelie', AX = WHEEL.rear[2]; // the rear wheel stands this far behind the middle of the bike
export class Wheelie {
  constructor(ride) { Object.assign(this, { ride, a: 0, w: 0, up: false, was: false, kick: 0, length: 0, time: 0, top: 0, roll: 0, best: +(typeof localStorage === 'undefined' ? 0 : localStorage.getItem(KEY)) || 0, show: 0, last: null, fork: 0 }); }
  reset() { this.a = this.w = this.fork = 0; this.up = false; this.ride.wheelUp = false; }
  /** one step; gives back the hand that is left for the road */
  step(dt, input) {
    if (!LIFT.on) return input; const r = this.ride, st = r.st, ask = input.wheelie > 0.5 && !(input.brake > 0.5) && !(r.back > 0), fresh = ask && !this.was; this.was = ask; this.kick = Math.max(0, this.kick - dt * 3); this.fork = follow(this.fork, this.up ? 1 : 0, 9, dt); this.show -= dt; st.hold = this.up;
    const still = r.v < 1 && !(input.throttle > 0.1), goal = !ask ? 0 : still ? 0.06 : input.throttle > 0.5 ? LIFT.high : LIFT.sweet; // a standing bike without throttle only bobs
    if (fresh) this.kick = still ? 0.4 : 1; if (!goal && !this.a) return input;
    if (goal > 0.1 && !this.up) { this.up = r.wheelUp = true; this.length = this.time = this.top = 0; }
    const f = goal > this.a ? LIFT.up : LIFT.down; this.w += (f * f * (goal - this.a) - 2 * f * this.w) * dt; this.a += this.w * dt; if (this.up) { this.time += dt; this.length += r.v * dt; this.top = Math.max(this.top, this.a); }
    if (!goal && this.a < 0.012) { this.land(); return input; }
    const part = clamp(this.a / LIFT.sweet, 0, 1); return { ...input, steer: input.steer * (1 - (1 - LIFT.steer) * part), throttle: ask && !still ? Math.max(input.throttle, LIFT.gas) : input.throttle };
  }
  land() { const r = this.ride, hit = clamp(this.top * 1.1, 0.1, 0.55); r.bumpV -= 0.4 + 1.3 * hit; r.st.shake = Math.max(r.st.shake, 0.06 + 0.2 * hit); if (this.up) { r.audio?.land?.(hit); this.end(this.length); } this.a = this.w = 0; }
  end(length) { const best = length > this.best; this.up = this.ride.wheelUp = false; this.a = this.w = 0; this.last = { length, time: this.time, top: this.top }; if (length < 12) return; this.record = best; if (best) { this.best = length; try { localStorage.setItem(KEY, length.toFixed(1)); } catch { /* no memory: only for this ride */ } } this.show = 3.2; this.ride.flow?.say(`${Math.round(length)} m on one wheel` + (best ? ', your longest' : `, longest ${Math.round(this.best)} m`)); }
  /** the bike turns round the ground under its rear wheel: how far its middle moves back and up */
  shift(a) { return [AX * (1 - Math.cos(a)), AX * Math.sin(a)]; }
}
