import { losses } from './lost.js';
// Picture quality. The level sets what is built; the resolution then follows the measured frame time.
const LEVELS = [
  { name: 'low', msaa: 0, shadow: 1024, shadowNear: 22, shadowFar: 110, shadowFarSize: 1024, glow: false, maxPixels: 0.95e6, traffic: 8, mirrors: false, view: 480, detail: 0, shafts: 0, minScale: 0.77 },
  { name: 'medium', msaa: 0, shadow: 1536, shadowNear: 28, shadowFar: 150, shadowFarSize: 1536, glow: true, maxPixels: 2.1e6, traffic: 11, mirrors: true, view: 700, detail: 1, shafts: 10, minScale: 0.77 },
  { name: 'high', msaa: 0, shadow: 2048, shadowNear: 34, shadowFar: 190, shadowFarSize: 2048, glow: true, maxPixels: 2.1e6, traffic: 14, mirrors: true, view: 900, detail: 2, shafts: 14, minScale: 0.77 },
  { name: 'ultra', msaa: 4, shadow: 3072, shadowNear: 40, shadowFar: 240, shadowFarSize: 3072, glow: true, maxPixels: 4.2e6, traffic: 18, scale: 1, mirrors: true, view: 1200, detail: 3, shafts: 20, minScale: 0.77 },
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
 * One second of late pages: a step up, half a second at the start of a ride. Six calm seconds: a step down, and longer the next time if that was too early.
 */
export class Load {
  constructor(set = () => {}) { this.set = set; this.level = 0; this.js = []; this.sum = 0; this.calm = 0; this.patience = 6; this.tried = 0; }
  /** ms = time since the last picture, js = the page's own part of it, goal = the pace to hold */
  add(ms, js, goal, riding = true, quick = false) {
    if (!riding) { this.js.length = this.sum = 0; return; } if (ms > 250) return; // a stop is not a pace
    this.js.push(js); this.sum += ms; if (this.sum < (quick ? 500 : 1000) || this.js.length < 12) return;
    const mid = part(this.js, 0.5), most = part(this.js, 0.8); this.js.length = this.sum = 0; if (this.tried) this.tried--;
    if (mid > goal * 0.72 || most > goal * 1.1) { this.calm = 0; if (this.level < 3) { if (this.tried) { this.patience = Math.min(60, this.patience * 2); this.tried = 0; } this.go(this.level + 1); } }
    else if (this.level && mid < goal * 0.5) { if (++this.calm >= this.patience) { this.calm = 0; this.tried = 60; this.go(this.level - 1); } } else this.calm = 0;
  }
  go(n) { this.level = n; this.set(n); }
}

/**
 * Keeps an even beat, 60 pictures a second or 30, and changes it as seldom as it can: a beat that comes and goes is worse
 * than a slow one. goal: the browser's own rhythm, but never more than 60 a second is paid for with sharpness.
 * When pictures are late, in this order: the page leaves out far work (Load), then a card that is the cause gets a smaller
 * size, if there is one that holds the beat, and else every second picture is shown, evenly. That is settled in the first
 * seconds of a ride and stays. 60 is tried again once in a ride: after a minute with room for it, after 20 s when neither page nor card was the cause, and sooner after a menu.
 * The size changes at most twice between two menus, and glides (look/post.js). A sharper size is taken in a menu when it can be.
 * Loading, menus, a hidden page and single long frames never count.
 */
const WINDOW = 50; // frames in one look
const STAYS = 0.4, work = size => STAYS + (1 - STAYS) * size * size; // so much of the card's work does not follow the size: measured 0.33 to 0.44, docs/SPEED.md
export class Pace {
  constructor(quality, set, gauge = null, load = null) {
    Object.assign(this, { q: quality, set, gauge, load, scale: 1, beat: 1, why: '', limit: 1000 / 60, told: () => {} }); // told: hears of a new beat
    this.ms = []; this.js = []; this.gaps = []; this.empty = []; this.called = this.drawn = this.peek = this.peekAt = this.blind = this.sure = 0; this.still = this.tried = false; this.wish = 6e4; this.begin();
  }
  /** the beat of the last ride: this one starts with it, evenly, and may try 60 as after a menu */
  recall(beat) { this.beat = Math.min(this.half, beat || 1); if (this.beat > 1) this.wish = 8000; }
  /** a ride begins, or goes on after a menu */
  begin() { this.settle = 1500; this.tired = this.time = this.sizes = this.bad = this.good = this.rest = this.waited = 0; this.trial = null; this.top = 1; this.useless = false; this.ms.length = this.js.length = this.gaps.length = 0; }
  get gpu() { return this.gauge?.ms ?? 0; }
  get goal() { return this.limit * Math.max(1, Math.floor(17.5 / this.limit)); }
  /** the slower even pace: every second picture, but never less than 30 a second */
  get half() { return this.goal * 2 < 36 ? 2 : 1; }
  /** the browser's rhythm is known, or it changed. Slower than 30 a second is a busy page, not a rhythm */
  rhythm(ms) { if (!(ms > 3 && ms < 42) || Math.abs(ms / this.limit - 1) < 0.12) return; this.limit = ms; this.begin(); this.rest = 1; this.beat = Math.min(this.beat, this.half); }
  /** Asked at every call of the browser: is it time to draw? still = the pause menu: a few empty frames there show the
   *  browser's rhythm, at the moment it opens or while the screen is dark. thrifty = a phone: no more pictures than the goal, to stay cool */
  due(now, riding = true, still = false, thrifty = false, dark = false) {
    const gap = now - this.called, first = still && !this.still; this.called = now; this.still = still;
    if (!still) this.peek = 0; else if (this.peek > 0) { if (--this.peek < 5) this.empty.push(gap); if (!this.peek) this.rhythm(part(this.empty, 0.5)); return false; } else if (first || (dark && now - this.peekAt > 1e4)) { this.peek = 7; this.empty.length = 0; this.peekAt = now; return false; }
    if (riding && gap < 90) { this.gaps.push(gap); if (this.gaps.length > 40) this.gaps.shift(); if (this.gaps.length === 40) { const fast = part(this.gaps, 0.2); if (fast < this.limit * 0.8) this.rhythm(fast); } } // gaps are never shorter than the rhythm
    if ((thrifty || (riding && this.beat > 1)) && now - this.drawn < (riding ? this.beat : 1) * this.goal - this.limit * 0.5) return false;
    this.drawn = now; return true;
  }
  /** what the card would need at another size, and the size that leaves it some room in ms */
  at(size) { return this.gpu * work(size) / work(this.scale); }
  fit(ms) { return Math.sqrt(Math.max(0, (work(this.scale) * ms * 0.82 / this.gpu - STAYS) / (1 - STAYS))); }
  /** ms = time since the last frame, js = the part of it that our script took, riding = false in menus and on a hidden page */
  add(ms, js = 0, riding = true) {
    const G = this.goal, now = G * this.beat, min = this.q.minScale; this.load?.add(ms, js, now, riding && !(this.settle > 0), this.time < 6000);
    if (!riding) { if (this.time) { this.wish = 8000; this.sure = 0; } this.begin(); if (this.gpu && this.scale < 0.995 && this.fit(now) > this.scale + 0.04) this.go(this.fit(now), true); return; } // a sharper picture is best taken where nobody rides
    if (this.settle > 0) { this.settle -= Math.min(ms, 100); this.gaps.length = 0; return; } if (ms > 250) return;
    this.time += ms; this.ms.push(ms); this.js.push(js); const n = this.ms.length; if (n < (this.time < 6000 ? WINDOW * 0.6 : WINDOW)) return;
    const a = this.ms.sort((x, y) => x - y), most = n - (n / 10 | 0); let sum = 0, late = 0; for (let i = 0; i < most; i++) sum += a[i]; for (const v of a) if (v > now * 1.4) late++; // the slowest tenth are hitches, not the picture's fault
    const gpu = this.gpu, script = part(this.js, 0.5), busy = part(this.js, 0.8), mean = Math.max(sum / most, gpu), span = a.reduce((x, y) => x + y, 0); // a card that needs longer than a frame falls behind, even if most frames still look good
    this.ms.length = this.js.length = 0; if (this.rest > 0) { this.rest--; this.gauge?.clear(); return; }
    if (this.gauge && this.gauge.x !== null && !gpu && this.blind++ < 4) return; if (gpu) this.blind = 0; // the card's time comes a little later
    const slow = mean > now * 1.1 || late > n * 0.16, even = this.gaps.length > 30 ? part(this.gaps, 0.2) : 0, free = script < G * 0.8 && !(gpu > G * 0.92), trial = this.trial; this.trial = null;
    if (trial && (trial.up ? slow : mean > trial.mean * 0.95)) { // no time from the card: only a try shows if the size matters. It does not, or finer was too much
      this.go(trial.from, true); if (trial.up) this.top = trial.from; else { this.useless = true; if (free && even > this.limit * 1.6) { this.why = 'browser'; this.rhythm(even); } else if (late > n * 0.16) this.slower(script > G * 0.8 ? 'script' : 'graphics'); } return; }
    this.tired = Math.max(0, this.tired + Math.min(0.3, late / n - 0.1)); const worn = this.tired > (this.tried && this.time < 8000 ? 0.3 : 0.8); // the sum of all that is late beyond one picture in ten: some four seconds at 47 a second fill it
    if (!slow) { this.bad = this.waited = 0; this.good += span; return worn && this.beat < this.half ? this.slower('other') : this.better(busy, gpu, span); }
    this.good = this.sure = 0; if (gpu && free && this.beat === 1 && even > this.limit * 1.6) { this.why = 'browser'; this.rhythm(even); return; } // nobody here is late: the browser itself gives fewer pictures
    const card = gpu > now * 0.85, page = busy > now * 0.85; if (page && !card && this.load && this.load.level < 3 && this.waited++ < 6) { this.why = 'script'; return; } // less work first
    if (gpu && !card && !page ? !worn : ++this.bad < (late < n * 0.5 ? 2 : 1)) return; this.bad = 0; // page and card fit, and still pictures are late: something else is busy, as in the first seconds of a ride. It may pass
    if (this.scale > min + 0.02 && this.sizes < 2 && !this.useless && (gpu ? card && this.at(min) < now * 0.95 : !page)) {
      this.why = 'graphics'; if (gpu) return this.go(Math.min(this.scale - 0.04, this.fit(now))); this.trial = { from: this.scale, mean }; return this.go(mean > G * 1.8 ? min : this.scale - (mean > G * 1.4 ? 0.12 : 0.06)); } // a screen shows whole steps only (17, 33, 50 ms): a small change could hide between two of them
    if (this.beat < this.half) return this.slower(page ? 'script' : gpu && !card ? 'other' : 'graphics'); if (gpu > now * 0.85) this.go(min); // a very slow card: every bit helps
  }
  /** every second picture. The card then has time for a sharper one */
  slower(why) { if (this.beat >= this.half) return; this.why = why; this.wish = why === 'other' ? 2e4 : 6e4; this.turn(this.half); const s = this.gpu ? this.fit(this.goal * this.beat) : 0; if (s > this.scale + 0.04) this.go(s); }
  turn(beat) { this.beat = beat; this.tired = this.sure = this.good = this.bad = 0; this.rest = 1; this.told(beat); }
  /** all is in time: is there room for more? */
  better(busy, gpu, span) {
    const G = this.goal, now = G * this.beat; if (this.beat > 1 && !this.tried) {
      this.sure = busy < G * 0.75 && !(gpu && this.at(this.q.minScale) > G * 0.75) ? this.sure + span : 0;
      if (this.sure > this.wish) { this.tried = true; this.time = 0; if (gpu && this.fit(G) < this.scale - 0.02) this.go(this.fit(G)); return this.turn(1); } }
    if (this.scale > 0.99 || this.sizes > 1 || this.good < 8000) return; const s = Math.min(this.top, gpu ? this.fit(now) : this.scale + 0.1); if (s < this.scale + 0.05 && s < 0.99) return; if (s <= this.scale) return;
    if (!gpu) this.trial = { up: true, from: this.scale }; this.go(s);
  }
  go(s, quiet = false) { s = Math.round(Math.min(1, Math.max(this.q.minScale, s)) * 100) / 100; if (Math.abs(s - this.scale) < 0.005) return; this.scale = s; if (!quiet) this.sizes++; this.good = this.tired = 0; this.rest = Math.max(this.rest, 1); this.gauge?.clear(); this.set(s); }
}
