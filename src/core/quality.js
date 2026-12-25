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

/**
 * Keeps the ride smooth without needless blur. A smaller picture only helps when the graphics card is what is
 * late, so each step down needs a proof: its measured time, and frames that really get faster afterwards. When
 * they do not, the sharp picture comes back and stays. Loading, menus, a hidden page and single long frames never count.
 */
const WINDOW = 50, SMOOTH = 18.6, FULL = 13; // frames in one look; ms: a 60 Hz frame; ms: a card that is nearly full
export class Pace {
  constructor(quality, set, gauge = null) { this.q = quality; this.set = set; this.gauge = gauge; this.scale = 1; this.ms = []; this.js = []; this.good = 0; this.calm = 3000; this.rest = 0; this.patience = 4; this.hold = 25; this.trial = null; this.why = ''; }
  get gpu() { return this.gauge?.ms ?? 0; }
  /** ms = time since the last frame, js = the part of it that our script took, riding = false in menus and on a hidden page */
  add(ms, js = 0, riding = true) {
    if (!riding) { this.calm = 3000; this.ms.length = this.js.length = 0; return; } if (this.calm > 0) { this.calm -= Math.min(ms, 100); return; } // 3 seconds to settle after a start or a return
    if (ms > 90) return; this.ms.push(ms); this.js.push(js); if (this.ms.length < WINDOW) return;
    const up = (a, b) => a - b, a = this.ms.sort(up), b = this.js.sort(up); let sum = 0; for (let i = 0; i < WINDOW - 5; i++) sum += a[i]; // the five slowest are hitches, not the picture's fault
    const mean = sum / (WINDOW - 5), slow = mean > SMOOTH, script = b[WINDOW >> 1], gpu = this.gpu; this.ms.length = this.js.length = 0; if (this.rest > 0) { this.rest--; return; }
    const t = this.trial; this.trial = null;
    if (t?.down) { if (mean > t.mean * 0.95) { this.why = 'script'; this.rest = this.hold; this.hold = Math.min(200, this.hold * 2); this.patience = 4; return this.go(t.from); } this.why = 'graphics'; }
    else if (t && slow) { this.patience = Math.min(60, this.patience * 2); this.rest = 1; return this.go(t.from); } // the finer picture was too much: ask again later
    if (slow) { this.good = 0; if (this.scale > this.q.minScale + 0.01 && (gpu ? gpu > FULL : script < mean * 0.8)) { this.trial = { down: true, from: this.scale, mean }; this.rest = 1; this.go(mean > 30 ? this.q.minScale : this.scale - (mean > 24 ? 0.12 : 0.06)); /* a screen shows whole steps only (17, 33, 50 ms): a small change could hide between two of them */ } }
    else if (this.scale < 0.995 && !(gpu && gpu * ((this.scale + 0.04) / this.scale) ** 2 > FULL + 1) && ++this.good >= this.patience) { this.good = 0; this.trial = { from: this.scale }; this.rest = 1; this.go(this.scale + 0.04); }
  }
  go(s) { s = Math.round(Math.min(1, Math.max(this.q.minScale, s)) * 100) / 100; if (Math.abs(s - this.scale) > 0.005) { this.scale = s; this.gauge?.clear(); this.set(s); } }
}
