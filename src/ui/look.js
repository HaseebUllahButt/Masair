// Looking around while riding: x -1 left to 1 right, y -1 down to 1 up, 0 0 is the road ahead. Pure maths, like
// thumbs.js; tools/ui/thumbs.mjs tests it. Q and E, a dragged mouse, the right stick, or the right thumb sideways.
//
// The right thumb also sets the speed with up and down, so the two are kept apart. Only a slide that goes clearly
// sideways counts, and a slope or the bow of a thumb going up does not. When a look begins, the speed asked for
// goes back to what it was before the slide, and small ups and downs are held off until the thumb means them.
import { clamp } from '../ride/handling.js';

export const L = {
  dead: 28, reach: 62, // CSS pixels sideways before a look begins, and from there to a full look
  piece: 8, // the slide is judged in pieces of this length
  hold: 26, // pixels up or down during a look before the speed listens again
  mouse: [260, 170], // pixels of drag to a full look
  stick: 0.15,
};

export class Look {
  constructor() { this.reset(); }
  reset() { this.finger = this.mouse = null; this.key = 0; }
  /** the right thumb lands. thumbs: its speed is kept through a look */
  down(id, x, y, width) { this.finger = { id, ax: x, px: x, py: y, far: width - x, on: false, x: 0, cut: 0, at: 0, free: true, keep: null }; }
  /** returns the height that the speed control may see */
  move(id, x, y, thumbs) {
    const f = this.finger; if (f?.id !== id) return y;
    if (thumbs.wheelie) { f.ax = f.px = x; f.py = y; f.on = false; f.x = 0; return y - f.cut; } // the thumb balances the bike: no look
    if (!f.on) {
      const dx = x - f.px, dy = y - f.py;
      if (Math.hypot(dx, dy) >= L.piece) {
        if (Math.abs(dx) > Math.abs(dy) * 1.5) f.keep ??= { ...f.was }; else { f.ax += dx; f.keep = null; }
        f.px = x; f.py = y;
      }
      const b = thumbs.right; if (!f.keep && b) f.was = { want: b.want, still: b.still };
      if (!f.keep || Math.abs(x - f.ax) <= L.dead) return y - f.cut;
      f.on = true; f.free = false; f.at = y; // a look begins
      if (b) { b.want = f.keep.want ?? b.want; b.still = false; b.dir = b.back = b.run = 0; b.dip = null; }
    }
    const d = x - f.ax, a = Math.abs(d); f.x = a < L.dead ? 0 : Math.sign(d) * Math.min(1, (a - L.dead) / (d > 0 ? clamp(f.far - L.dead - 6, 34, L.reach) : L.reach));
    if (a < L.dead / 2) { f.on = false; f.keep = null; f.px = x; f.py = y; if (!f.free) { f.cut += y - f.at; f.free = true; } return y - f.cut; } // back in the middle: speed again
    if (!f.free) { const up = y - f.at; if (Math.abs(up) <= L.hold) return f.at - f.cut; f.cut += Math.sign(up) * L.hold; f.free = true; }
    return y - f.cut;
  }
  up(id) { if (this.finger?.id === id) this.finger = null; if (this.mouse?.id === id) this.mouse = null; }

  drag(id, x, y) { this.mouse = { id, x0: x, y0: y, x: 0, y: 0 }; }
  dragged(id, x, y) { const m = this.mouse; if (m?.id !== id) return; m.x = clamp((x - m.x0) / L.mouse[0], -1, 1); m.y = clamp((m.y0 - y) / L.mouse[1], -1, 1); }

  /** the strongest of all wishes. pad: a gamepad or null */
  read(pad) {
    const s = v => (Math.abs(v ?? 0) <= L.stick ? 0 : Math.sign(v) * (Math.abs(v) - L.stick) / (1 - L.stick)), all = [this.key, this.finger?.x ?? 0, this.mouse?.x ?? 0, s(pad?.axes[2])];
    return [all.reduce((a, b) => (Math.abs(b) > Math.abs(a) ? b : a), 0), this.mouse?.y || -s(pad?.axes[3]) || 0];
  }
}
