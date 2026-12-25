// Flow: a close clean pass at speed. The wind rushes by on that side, the view opens a little, a soft note
// rises with each pass in a row, and one small line of text fades in and out again. No points, nothing to lose.
import { clamp } from './handling.js';

const HOLD = 9; // seconds between two passes of one chain
export class Flow {
  constructor(ride) {
    Object.assign(this, { ride, chain: 0, last: -99, t: 0, show: 0, pull: 0, roll: 0 }); ride.flow = this; if (typeof document === 'undefined') return;
    const e = this.el = document.createElement('div'); e.id = 'flow'; e.innerHTML = '<span>0123456789 clean passes</span><i></i>'; this.word = e.firstChild; this.bar = e.lastChild;
    const css = document.createElement('style'); css.textContent = `#flow { position: fixed; left: 50%; bottom: 31%; transform: translateX(-50%); color: #fff3df; font-size: 14px; letter-spacing: .06em; text-align: center; opacity: 0; transition: opacity .5s; pointer-events: none; text-shadow: 0 1px 6px rgba(20,10,0,.55); } #flow i { display: block; height: 1px; width: 90px; margin: 5px auto 0; background: currentColor; transform-origin: center; }`; document.head.append(css); document.body.append(e);
  }
  /** k: how close, 0..1; side: -1 left, 1 right */
  pass(k, side) { const q = this.ride.v / 30; this.chain = this.t - this.last < HOLD ? this.chain + 1 : 1; this.last = this.t; this.pull = Math.min(1, this.pull + 0.35 + 0.65 * k * clamp(q, 0.3, 1)); this.roll = side * k; this.ride.audio?.pass(k, this.chain - 1, side); if (this.chain > 1 && this.word) { this.word.textContent = this.chain + ' clean passes'; this.show = 2.6; this.plain = false; } }
  /** one quiet line, for a moment */
  say(text) { if (this.word) { this.word.textContent = text; this.show = 3; this.plain = true; } }
  bump() { this.chain = 0; this.last = -99; this.show = 0; }
  tick(dt) { this.t += dt; this.pull *= Math.exp(-dt * 2.4); this.roll *= Math.exp(-dt * 3.2); this.show -= dt; }
  draw() { if (!this.el) return; const on = this.show > 0; if (on !== this.on) { this.on = on; this.el.style.opacity = on ? 0.85 : 0; } if (on) this.bar.style.transform = `scaleX(${this.plain ? 0 : clamp(1 - (this.t - this.last) / HOLD, 0, 1).toFixed(3)})`; }
}
