// Time of day. ctx.time = { id: 'golden' | 'night', lamps: 0..1 } is for everyone to read; everything that
// glows follows lamps. Shaders can use ctx.uniforms.lamps and ctx.uniforms.night (the same fade, 0 to 1).
//
// ctx.pools takes soft pools of light on the ground (and on whatever stands in them), at no cost per light:
//   ctx.pools.set('any name', [x, y, z, r, g, b, radius,  x, y, z, ...])   replaces what that name had before
//   ctx.pools.set('any name', null)                                        removes it
// Colours are linear light, about 1 for a street lamp. They fade with lamps by themselves.
const q = typeof location !== 'undefined' ? new URLSearchParams(location.search) : new URLSearchParams();
export const SECONDS = 3.2, STANDING = 1; // from one time of day to the other: while riding, and in a menu or while the bike stands

export function firstTime() { const id = q.get('time') ?? (typeof localStorage !== 'undefined' ? localStorage.getItem('pindi-time') : null); return id === 'night' ? 'night' : 'golden'; }

import { shared } from './shared.js';
export class TimeOfDay {
  constructor(uniforms, id = firstTime()) {
    this.id = id; this.fade = this.lamps = id === 'night' ? 1 : 0; this.uniforms = uniforms; uniforms.lamps = shared.lamps; uniforms.night = shared.night; uniforms.lamps.value = this.lamps; uniforms.night.value = this.fade; this.onChange = [];
  }
  /** Starts the slow change. now = true jumps. */
  set(id, now = false) { if (id === this.id && !now) return; this.id = id; if (now) this.fade = id === 'night' ? 1 : 0; for (const f of this.onChange) f(id); }
  toggle() { this.set(this.id === 'night' ? 'golden' : 'night'); }
  /** on the way from one to the other: other work that could stop the picture waits (new shaders) */
  get changing() { return this.fade !== (this.id === 'night' ? 1 : 0); }
  /** the other sky is not painted yet: wait where we are */
  hold(f) { if (f >= 0) this.uniforms.night.value = this.fade = f; }
  update(dt, stands = false) {
    const to = this.id === 'night' ? 1 : 0; const step = dt / (stands ? STANDING : SECONDS); if (this.fade !== to) this.fade = to > this.fade ? Math.min(to, this.fade + step) : Math.max(to, this.fade - step);
    // lamps come on while there is still light in the sky
    const f = Math.min(1, Math.max(0, (this.fade - 0.25) / 0.45)); this.lamps = f * f * (3 - 2 * f); this.uniforms.night.value = this.fade; this.uniforms.lamps.value = this.lamps;
  }
}

export class Pools {
  /** fixed: something other than the traffic has changed. area: x, z and half the side of the square that night.js has painted from */
  constructor() { this.lists = new Map(); this.changed = this.fixed = true; this.area = null; }
  set(name, list) {
    const was = this.lists.get(name); if (list?.length) this.lists.set(name, list); else this.lists.delete(name); this.changed = true;
    if (name !== 'traffic' && !this.fixed && (was === list || !this.area || differ(was ?? NONE, list ?? NONE, this.area))) this.fixed = true;
  }
}
const NONE = [];
/** Do two lists have other lamps inside the square? Every few metres a street lamp far away comes or goes, and nobody has to paint for that */
function differ(a, b, [x, z, half]) {
  const next = (l, i) => { while (i < l.length && (Math.abs(l[i] - x) > half + l[i + 6] || Math.abs(l[i + 2] - z) > half + l[i + 6])) i += 7; return i; };
  for (let i = 0, j = 0; ; i += 7, j += 7) { i = next(a, i); j = next(b, j); if (i >= a.length || j >= b.length) return i < a.length || j < b.length; for (let k = 0; k < 7; k++) if (a[i + k] !== b[j + k]) return true; }
}
