import { losses } from './lost.js';
// Picture quality. The level sets what is built; the resolution then follows the measured frame time.
const LEVELS = [
  { name: 'low', msaa: 0, shadow: 1024, shadowNear: 22, shadowFar: 110, shadowFarSize: 1024, glow: false, maxPixels: 0.95e6, traffic: 8, mirrors: false, view: 480, detail: 0, shafts: 0, minScale: 0.5 },
  { name: 'medium', msaa: 0, shadow: 1536, shadowNear: 28, shadowFar: 150, shadowFarSize: 1536, glow: true, maxPixels: 2.1e6, traffic: 11, mirrors: true, view: 700, detail: 1, shafts: 10, minScale: 0.55 },
  { name: 'high', msaa: 0, shadow: 2048, shadowNear: 34, shadowFar: 190, shadowFarSize: 2048, glow: true, maxPixels: 2.1e6, traffic: 14, mirrors: true, view: 900, detail: 2, shafts: 14, minScale: 0.6 },
  { name: 'ultra', msaa: 4, shadow: 3072, shadowNear: 40, shadowFar: 240, shadowFarSize: 3072, glow: true, maxPixels: 4.2e6, traffic: 18, scale: 1, mirrors: true, view: 1200, detail: 3, shafts: 20, minScale: 0.7 },
];
export function pickQuality(gl) {
  const q = new URLSearchParams(location.search).get('q') ?? localStorage.getItem('pindi-quality');
  let level = LEVELS.findIndex(l => l.name === q);
  if (level < 0) {
    const e = gl.getExtension('WEBGL_debug_renderer_info'), name = e ? gl.getParameter(e.UNMASKED_RENDERER_WEBGL) : '';
    const phone = /Android|iPhone|iPad|Mobile/i.test(navigator.userAgent) || (navigator.maxTouchPoints > 1 && Math.min(screen.width, screen.height) < 820);
    level = phone ? (/Adreno\D*(6[4-9]\d|7[2-9]\d|8\d\d)|Apple/i.test(name) && !losses() ? 1 : 0) : /RTX|Radeon (RX|Pro)|Apple M|GTX 1[06]/i.test(name) ? 3 : /Arc|GTX|Radeon/i.test(name) ? 2 : /SwiftShader|llvmpipe|HD Graphics [2-5]/i.test(name) ? 0 : 1;
  }
  const phoneNow = typeof matchMedia !== 'undefined' && matchMedia('(pointer: coarse)').matches; // a phone starts with a lighter drawing and earns a finer one
  return { ...LEVELS[level], level, auto: !q, scale: LEVELS[level].scale ?? (phoneNow ? 0.7 : 0.85), ...(phoneNow ? { maxPixels: Math.min(LEVELS[level].maxPixels, 0.95e6), msaa: 0, mirrors: false } : {}) };
}
export const levelNames = LEVELS.map(l => l.name);

/** Keeps the ride smooth: lowers the drawing resolution when frames are late, raises it when there is room. */
export class Pace {
  constructor(quality, set) { this.q = quality; this.set = set; this.scale = 1; this.list = []; this.wait = 0; this.good = 0; }
  add(ms) {
    if (ms > 250) return; this.list.push(ms); if (ms > 25) this.late = (this.late ?? 0) + 1;
    if (this.late >= 5) { this.go(this.scale - 0.1); this.list = []; this.late = 0; this.good = -5; return; } // clearly too much: act at once
    if (this.list.length < 60) return; const a = this.list.sort((x, y) => x - y), mid = a[30], late = this.late ?? 0; this.list = []; this.late = 0;
    if (mid > 18.6 || late > 2) { this.go(this.scale - 0.05); this.good = -4; } else if (late === 0) { if (++this.good > 4) { this.go(this.scale + 0.05); this.good = 0; } }
  }
  go(s) { s = Math.round(Math.min(1, Math.max(this.q.minScale, s)) * 20) / 20; if (Math.abs(s - this.scale) > 0.01) { this.scale = s; this.set(s); } }
}
