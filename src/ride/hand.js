// What the hand means. Keys, thumb, tilt and stick all pass here once: a small dead zone, fine near the middle, stronger
// at the end. The hand moves in quickly and comes back a little quicker; keys ramp, so a tap is a small push of the bar.
import { clamp } from './handling.js';
const DEAD = 0.045;
export const curve = x => { const a = Math.min(1, Math.abs(x)); if (a <= DEAD) return 0; const u = (a - DEAD) / (1 - DEAD); return Math.sign(x) * (0.5 * u + 0.5 * u * u * u); };
export class HandCurve {
  constructor() { this.x = 0; this.raw = false; }
  /** x: steering as it comes in. raw = scripted riders of the tests steer the bike directly */
  step(x, v, dt) {
    if (this.raw) return (this.x = clamp(x, -1, 1)); const want = curve(x), out = Math.abs(want) < Math.abs(this.x) || want * this.x < 0;
    // full way in takes 0.24 s in town and 0.34 s when fast, back to the middle takes 0.15 s
    const rate = out ? 6.6 : 4.2 - 1.3 * clamp((v - 8) / 13, 0, 1); this.x += clamp(want - this.x, -rate * dt, rate * dt); return this.x;
  }
}
/** a short buzz of the phone, where the phone and the rider allow it (setting 'pindi-buzz') */
let last = 0; export function buzz(ms) { if (typeof navigator === 'undefined' || !navigator.vibrate || !navigator.userActivation?.hasBeenActive) return; const t = performance.now(); if (t - last < 90 || localStorage.getItem('pindi-buzz') === 'off') return; last = t; navigator.vibrate(ms); }
