// Is there still time in this picture? Things that may as well come one picture later (the mirrors, new pieces of the city
// for the card) ask here first. So they no longer make a slow picture still slower: the pictures come more evenly.
export class Room {
  /** beat(): ms from one picture to the next */
  constructor(beat) { this.beat = beat; this.from = 0; this.last = 0; this.draw = 4; this.on = false; }
  begin(now) { this.from = now; this.on = true; }
  /** from here on only the main picture is drawn: how long that takes is known from the pictures before */
  main() { if (this.on) this.last = performance.now(); }
  end(now) { if (!this.on) return; this.on = false; const ms = Math.min(60, now - this.last); this.draw += (ms - this.draw) * (ms > this.draw ? 0.2 : 0.05); }
  /** does a thing of so many ms fit in beside the rest? Outside the ride always */
  fits(ms) { return !this.on || performance.now() - this.from + this.draw + ms < this.beat() * 0.92; }
}
