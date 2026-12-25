import { losses } from './lost.js';
// Picture quality. The level sets what is built; the resolution then follows the measured frame time.
const LEVELS = [
  { name: 'low', msaa: 0, shadow: 1024, shadowNear: 22, shadowFar: 110, shadowFarSize: 1024, glow: false, maxPixels: 0.95e6, traffic: 8, mirrors: false, view: 480, detail: 0, shafts: 0, minScale: 0.8 },
  { name: 'medium', msaa: 0, shadow: 1536, shadowNear: 28, shadowFar: 150, shadowFarSize: 1536, glow: true, maxPixels: 2.1e6, traffic: 11, mirrors: true, view: 700, detail: 1, shafts: 10, minScale: 0.8 },
  { name: 'high', msaa: 0, shadow: 2048, shadowNear: 34, shadowFar: 190, shadowFarSize: 2048, glow: true, maxPixels: 2.1e6, traffic: 14, mirrors: true, view: 900, detail: 2, shafts: 14, minScale: 0.8 },
  { name: 'ultra', msaa: 4, shadow: 3072, shadowNear: 40, shadowFar: 240, shadowFarSize: 3072, glow: true, maxPixels: 4.2e6, traffic: 18, scale: 1, mirrors: true, view: 1200, detail: 3, shafts: 20, minScale: 0.8 },
];
/** a hand-held screen: it gets fewer dots and no mirrors. ?phone=0 or 1 for tests */
export function isPhone() { const p = new URLSearchParams(location.search).get('phone'); return p != null ? p === '1' : typeof matchMedia !== 'undefined' && matchMedia('(pointer: coarse)').matches; }
const asked = () => new URLSearchParams(location.search).get('q') ?? localStorage.getItem('pindi-quality');
/** The canvas must know at its birth if it smooths edges, before the graphics card is known. Only the fine levels do it in another way. ?way=long or short for tests */
export function smoothEdges() { const w = new URLSearchParams(location.search).get('way'); return w ? w === 'short' : isPhone() || !/high|ultra/.test(asked()); }
export function pickQuality(gl) {
  const q = asked();
  let level = LEVELS.findIndex(l => l.name === q);
  if (level < 0) {
    const e = gl.getExtension('WEBGL_debug_renderer_info'), name = e ? gl.getParameter(e.UNMASKED_RENDERER_WEBGL) : '';
    const phone = /Android|iPhone|iPad|Mobile/i.test(navigator.userAgent) || (navigator.maxTouchPoints > 1 && Math.min(screen.width, screen.height) < 820);
    level = phone ? (/Adreno\D*(6[4-9]\d|7[2-9]\d|8\d\d)|Apple/i.test(name) && !losses() ? 1 : 0) : /RTX|Radeon (RX|Pro)|Apple M|GTX 1[06]/i.test(name) ? 3 : /Arc|GTX|Radeon/i.test(name) ? 2 : /SwiftShader|llvmpipe|HD Graphics [2-5]/i.test(name) ? 0 : 1;
  }
  const L = { ...LEVELS[level], level, auto: !q }; L.scale ??= 0.9;
  if (isPhone()) Object.assign(L, { maxPixels: level ? 1.4e6 : 1.05e6, scale: 0.9, minScale: 0.72, msaa: 0, mirrors: false, glow: false, shafts: 0 });
  const w = new URLSearchParams(location.search).get('way'); L.short = w ? w === 'short' : isPhone() || level < 2; if (L.short) Object.assign(L, { glow: false, shafts: 0 }); // one pass, straight to the screen: Direct in look/post.js
  return L;
}
export const levelNames = LEVELS.map(l => l.name);

/** How long the graphics card works on a frame, where the browser tells it. One frame in eight is measured. */
export class Gauge {
  constructor(gl) { this.gl = gl; this.x = gl.getExtension('EXT_disjoint_timer_query_webgl2'); this.open = []; this.n = 0; this.on = null; this.last = []; }
  begin() { const { gl, x } = this; if (!x || this.n++ % 8 || this.open.length > 3 || gl.getQuery(x.TIME_ELAPSED_EXT, gl.CURRENT_QUERY)) return; this.on = gl.createQuery(); gl.beginQuery(x.TIME_ELAPSED_EXT, this.on); }
  end() {
    const { gl, x } = this; if (this.on) { gl.endQuery(x.TIME_ELAPSED_EXT); this.open.push(this.on); this.on = null; return; }
    const q = this.open[0]; if (!q || !gl.getQueryParameter(q, gl.QUERY_RESULT_AVAILABLE)) return; this.open.shift(); const ms = gl.getQueryParameter(q, gl.QUERY_RESULT) / 1e6; gl.deleteQuery(q);
    if (!gl.getParameter(x.GPU_DISJOINT_EXT) && ms > 0 && ms < 200) { this.last.push(ms); if (this.last.length > 9) this.last.shift(); }
  }
  /** the middle one of the last measures, or 0 when nothing is known */
  get ms() { return this.last.length < 5 ? 0 : [...this.last].sort((a, b) => a - b)[this.last.length >> 1]; }
  clear() { this.last.length = 0; }
}

const part = (list, f) => [...list].sort((a, b) => a - b)[Math.floor(list.length * f)];
/** The browser's own rhythm, in ms: empty pictures, counted while the game still loads. A power saver gives a page only
 *  30 a second, a fine phone screen 90 or 120. Work on the page makes some gaps longer, never shorter. */
export function pulse(count = 40) { return new Promise(done => { const gaps = [], t0 = performance.now(); let last = 0; const f = now => { if (last) gaps.push(now - last); last = now; if (gaps.length < count && performance.now() - t0 < 1800) requestAnimationFrame(f); else done(gaps.length > 7 ? part(gaps, 0.06) : 0); }; requestAnimationFrame(f); }); }

/**
 * How much work the page leaves out to stay in time: 0 = all of it, 3 = the least (ctx.load). A computer that is busy with
 * other programs gives the game only a part of one core. Then things far away rest first; the sharpness stays.
 * One second of late pages: a step up. Six calm seconds: a step down, and longer the next time if that was too early.
 */
export class Load {
  constructor(set = () => {}) { this.set = set; this.level = 0; this.js = []; this.sum = 0; this.calm = 0; this.patience = 6; this.tried = 0; }
  /** ms = time since the last picture, js = the page's own part of it, goal = the pace to hold */
  add(ms, js, goal, riding = true) {
    if (!riding) { this.js.length = this.sum = 0; return; } if (ms > 250) return; // a stop is not a pace
    this.js.push(js); this.sum += ms; if (this.sum < 1000 || this.js.length < 12) return;
    const mid = part(this.js, 0.5), most = part(this.js, 0.8); this.js.length = this.sum = 0; if (this.tried) this.tried--;
    if (mid > goal * 0.72 || most > goal * 1.1) { this.calm = 0; if (this.level < 3) { if (this.tried) { this.patience = Math.min(60, this.patience * 2); this.tried = 0; } this.go(this.level + 1); } }
    else if (this.level && mid < goal * 0.5) { if (++this.calm >= this.patience) { this.calm = 0; this.tried = 5; this.go(this.level - 1); } } else this.calm = 0;
  }
  go(n) { this.level = n; this.set(n); }
}

/**
 * Keeps the ride smooth without needless blur.
 * goal: the pace to hold, the browser's own rhythm but never more than 60 a second is paid for with sharpness.
 * A smaller picture only helps when the graphics card is what is late. So a step down needs a proof: the measured time
 * of the card says that a smaller size reaches a faster pace, and the frames really get faster afterwards. When they
 * do not, the sharp picture comes back. When no size can reach the goal, every second picture is shown, evenly.
 * Loading, menus, a hidden page and single long frames never count.
 */
const WINDOW = 50; // frames in one look
export class Pace {
  constructor(quality, set, gauge = null, load = null) { this.q = quality; this.set = set; this.gauge = gauge; this.load = load; this.scale = 1; this.ms = []; this.js = []; this.good = 0; this.calm = 3000; this.rest = 0; this.patience = 4; this.hold = 25; this.trial = null; this.why = ''; this.limit = 1000 / 60; this.beat = 1; this.gaps = []; this.empty = []; this.peek = 0; this.peekAt = 0; this.blind = 0; this.still = false; this.called = this.drawn = -1e9; }
  get gpu() { return this.gauge?.ms ?? 0; }
  get goal() { return this.limit * Math.max(1, Math.floor(17.5 / this.limit)); }
  /** the slower even pace: every second picture, but never less than 30 a second */
  get half() { return this.goal * 2 < 36 ? 2 : 1; }
  /** the browser's rhythm is known, or it changed. Slower than 30 a second is a busy page, not a rhythm */
  rhythm(ms) { if (!(ms > 3 && ms < 42) || Math.abs(ms / this.limit - 1) < 0.12) return; this.limit = ms; this.beat = 1; this.trial = null; this.good = 0; this.rest = 1; this.patience = 4; this.hold = 25; this.gaps.length = this.ms.length = this.js.length = 0; }
  /** Asked at every call of the browser: is it time to draw? still = the pause menu: a few empty frames there show the
   *  browser's rhythm, at the moment it opens or while the screen is dark. thrifty = a phone: no more pictures than the goal, to stay cool */
  due(now, riding = true, still = false, thrifty = false, dark = false) {
    const gap = now - this.called, first = still && !this.still; this.called = now; this.still = still;
    if (!still) this.peek = 0; else if (this.peek > 0) { if (--this.peek < 5) this.empty.push(gap); if (!this.peek) this.rhythm(part(this.empty, 0.5)); return false; } else if (first || (dark && now - this.peekAt > 1e4)) { this.peek = 7; this.empty.length = 0; this.peekAt = now; return false; }
    if (riding && gap < 90) { this.gaps.push(gap); if (this.gaps.length > 40) this.gaps.shift(); if (this.gaps.length === 40) { const fast = part(this.gaps, 0.2); if (fast < this.limit * 0.8) this.rhythm(fast); } } // gaps are never shorter than the rhythm
    if ((thrifty || (riding && this.beat > 1)) && now - this.drawn < (riding ? this.beat : 1) * this.goal - this.limit * 0.5) return false;
    this.drawn = now; return true;
  }
  /** what the card would need at another size: a part of its work does not depend on the size */
  at(size) { return this.gpu * (0.15 + 0.85 * (size / this.scale) ** 2); }
  fit(ms) { return this.scale * Math.sqrt(Math.max(0, (ms * 0.85 / this.gpu - 0.15) / 0.85)); }
  /** ms = time since the last frame, js = the part of it that our script took, riding = false in menus and on a hidden page */
  add(ms, js = 0, riding = true) {
    this.load?.add(ms, js, this.goal, riding && !(this.calm > 0));
    if (!riding) { this.calm = 3000; this.ms.length = this.js.length = this.gaps.length = 0; return; } if (this.calm > 0) { this.calm -= Math.min(ms, 100); this.gaps.length = 0; return; } // 3 seconds to settle after a start or a return
    if (ms > 90) return; this.ms.push(ms); this.js.push(js); if (this.ms.length < WINDOW) return;
    const a = this.ms.sort((x, y) => x - y); let sum = 0; for (let i = 0; i < WINDOW - 5; i++) sum += a[i]; // the five slowest are hitches, not the picture's fault
    const gpu = this.gpu, script = part(this.js, 0.5), mean = Math.max(sum / (WINDOW - 5), gpu); // a card that needs longer than a frame falls behind, even if most frames still look good
    this.ms.length = this.js.length = 0; if (this.rest > 0) { this.rest--; return; }
    if (this.gauge && this.gauge.x !== null && !gpu && this.blind++ < 4) return; if (gpu) this.blind = 0; // the card's time comes a little later
    const G = this.goal, min = this.q.minScale, t = this.trial, now = G * this.beat, slow = mean > now * 1.06, even = this.gaps.length > 30 ? part(this.gaps, 0.2) : 0, free = script < G * 0.8 && !(gpu > G * 0.8); this.trial = null;
    if (t?.down) {
      if (mean > t.mean * 0.95) { this.go(t.from); if (free && even > this.limit * 1.6) { this.rhythm(even); this.why = 'browser'; return; } this.why = script > G * 0.8 ? 'script' : 'graphics'; this.rest = this.hold; this.hold = Math.min(200, this.hold * 2); this.patience = 4; if (mean > G * 1.4) this.beat = this.half; return; }
      this.why = 'graphics';
    } else if (t && slow) { this.patience = Math.min(60, this.patience * 2); this.rest = 1; this.beat = t.beat; return this.go(t.from); } // finer or faster was too much: ask again later
    if (slow) {
      this.good = 0; if (gpu && free && this.beat === 1 && even > this.limit * 1.6) { this.rhythm(even); this.why = 'browser'; return; } // nobody here is late: the browser itself gives fewer pictures
      if (this.scale > min + 0.01) for (const T of [G, G * 2, 0]) if (T ? T < mean * 0.96 && (gpu ? gpu > T * 0.8 && script < T * 0.85 && this.at(min) < T * 0.9 : script < mean * 0.8) : mean > G * 2.5 && gpu > mean * 0.8) { // 0: a very slow card, every bit helps
        this.trial = { down: true, from: this.scale, mean }; this.rest = 1; if (gpu) this.beat = T === G ? 1 : this.half; return this.go(!T ? min : gpu ? this.fit(T) : mean > G * 1.8 ? min : this.scale - (mean > G * 1.4 ? 0.12 : 0.06)); // a screen shows whole steps only (17, 33, 50 ms): a small change could hide between two of them
      }
      this.why = script > G * 0.8 ? 'script' : gpu > G * 0.8 ? 'graphics' : this.why; if (mean > G * 1.4 && !(this.why === 'script' && this.load?.level < 3)) this.beat = this.half; return; // less work first, then every second picture
    }
    if (this.beat > 1 && script < G * 0.8 && (!gpu || this.at(min) < G * 0.85)) { if (++this.good >= this.patience) { this.good = 0; this.trial = { from: this.scale, beat: this.beat }; this.beat = 1; this.rest = 1; if (gpu) this.go(Math.min(this.scale, this.fit(G))); } return; }
    if (this.scale < 0.995 && !(gpu && this.at(this.scale + 0.04) > now * (now > 25 ? 0.75 : 0.85)) && ++this.good >= this.patience) { this.good = 0; this.trial = { from: this.scale, beat: this.beat }; this.rest = 1; this.go(this.scale + 0.04); }
  }
  go(s) { s = Math.round(Math.min(1, Math.max(this.q.minScale, s)) * 100) / 100; if (Math.abs(s - this.scale) > 0.005) { this.scale = s; this.gauge?.clear(); this.set(s); } }
}
