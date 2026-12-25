// The one picture of the CD 70: tank and side cover stickers, speedometer, lamp glass and number plate.
// All of it is drawn here, letters too: no logo art and no font of the device.
import * as T from 'three';

/** x, y, width, height in a picture of 1024 x 1024 */
export const RECT = {
  tankR: [0, 0, 660, 304], tankL: [0, 304, 660, 304], panelR: [668, 0, 356, 150], panelL: [668, 154, 356, 150],
  dial: [0, 612, 640, 402], lens: [668, 312, 240, 178], plate: [668, 498, 320, 196], white: [960, 960, 64, 64],
  neutral: [174, 948, 52, 40], green: [668, 720, 104, 80], // the N on the meter, and the same N alight
};
const SCHEME = {
  red: { edge: '#1b2140', a: '#f58a12', a2: '#ffc02e', b: '#59c3dd', b2: '#d6f1f5' },
  blue: { edge: '#0c1238', a: '#27b8cf', a2: '#7fe3e2', b: '#d9df4a', b2: '#f4f6c0' },
  black: { edge: '#23365e', a: '#7f8fa6', a2: '#dfe5ec', b: '#3c8fd6', b2: '#bfe2fa' },
};
// strokes on a grid 4 wide and 6 high, y down
const GLYPH = {
  A: ['0,6 2,0 4,6', '0.8,4 3.2,4'], C: ['4,1 3,0 1,0 0,1 0,5 1,6 3,6 4,5'], D: ['0,0 2.6,0 4,1.6 4,4.4 2.6,6 0,6 0,0'], E: ['4,0 0,0 0,6 4,6', '0,3 3,3'], H: ['0,0 0,6', '4,0 4,6', '0,3 4,3'], I: ['2,0 2,6'],
  N: ['0,6 0,0 4,6 4,0'], O: ['1,0 3,0 4,1 4,5 3,6 1,6 0,5 0,1 1,0'], P: ['0,6 0,0 3,0 4,1 4,2.4 3,3.4 0,3.4'], S: ['4,0.9 3,0 1,0 0,1 0,2 1,3 3,3 4,4 4,5 3,6 1,6 0,5.1'], T: ['0,0 4,0', '2,0 2,6'], G: ['4,1 3,0 1,0 0,1 0,5 1,6 3,6 4,5 4,3.2 2.4,3.2'], F: ['4,0 0,0 0,6', '0,3 3,3'],
  0: ['1,0 3,0 4,1 4,5 3,6 1,6 0,5 0,1 1,0'], 1: ['1,1 2.2,0 2.2,6'], 2: ['0,1 1,0 3,0 4,1 4,2.2 0,6 4,6'], 3: ['0,0.8 1,0 3,0 4,1 4,2 3,3 1.6,3', '3,3 4,4 4,5 3,6 1,6 0,5.2'], 4: ['3,6 3,0 0,4 4,4'], 6: ['3.6,0.5 2.6,0 1,0 0,1 0,5 1,6 3,6 4,5 4,3.8 3,2.8 0,2.8'], 7: ['0,0 4,0 1.4,6'], 8: ['1,0 3,0 4,1 4,2 3,3 1,3 0,2 0,1 1,0', '1,3 3,3 4,4 4,5 3,6 1,6 0,5 0,4 1,3'], 9: ['4,3.2 1,3.2 0,2.2 0,1 1,0 3,0 4,1 4,5 3,6 0.8,6'],
  k: ['0,0 0,6', '3.4,2.2 0,4.4', '1.4,3.6 3.6,6'], m: ['0,6 0,2.2', '0,3 0.8,2.2 1.6,2.6 2,3.2 2,6', '2,3.2 2.8,2.2 3.6,2.4 4,3.2 4,6'], h: ['0,0 0,6', '0,3.4 1.2,2.2 3,2.2 4,3.2 4,6'], '/': ['0,6 3,0'], '-': ['0.6,3 3.4,3'],
};
export function letters(c, text, x, y, h, { fill = '#fff', weight = 0.2, lean = 0, gap = 1.5, wide = 1, centre = true } = {}) {
  const u = h / 6, step = (4 + gap) * u * wide, w = text.length * step - gap * u * wide; let at = centre ? x - w / 2 : x; c.save(); c.strokeStyle = fill; c.lineWidth = h * weight; c.lineJoin = 'miter'; c.miterLimit = 3; c.lineCap = 'butt';
  for (const ch of text) { for (const line of GLYPH[ch] ?? []) { c.beginPath(); line.split(' ').forEach((p, i) => { const [a, b] = p.split(',').map(Number), px = at + a * u * wide + (6 - b) * u * lean, py = y - h / 2 + b * u; if (i) c.lineTo(px, py); else c.moveTo(px, py); }); c.stroke(); } at += step; } c.restore();
}
const css = (n) => '#' + n.toString(16).padStart(6, '0');
function blade(c, pts, fill, edge, w = 9) { c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); c.lineJoin = 'round'; if (edge) { c.lineWidth = w; c.strokeStyle = edge; c.stroke(); } c.fillStyle = fill; c.fill(); }
const fade = (c, x0, x1, a, b) => { const g = c.createLinearGradient(x0, 0, x1, 0); g.addColorStop(0, a); g.addColorStop(1, b); return g; };

/** right side: the front of the bike is on the right. The left side is the same drawing turned round, with its words the right way */
function tank(c, [x, y, w, h], paint, k, left) {
  c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); c.translate(x, y); c.fillStyle = paint; c.fillRect(0, 0, w, h); c.save(); if (left) { c.translate(w, 0); c.scale(-1, 1); }
  c.strokeStyle = '#ffffff2e'; c.lineWidth = 1.6; for (const [a, b, d, e] of [[214, 96, 268, 84], [226, 104, 262, 97], [404, 74, 436, 92], [96, 142, 148, 132], [560, 88, 588, 96]]) { c.beginPath(); c.moveTo(a, b); c.lineTo(d, e); c.stroke(); } // a few scratches of a used bike
  blade(c, [[30, 262], [128, 176], [262, 158], [196, 262]], fade(c, 30, 262, k.b, k.b2), k.edge); blade(c, [[132, 264], [262, 146], [372, 126], [318, 196], [486, 204], [452, 266]], fade(c, 132, 480, k.a, k.a2), k.edge); blade(c, [[150, 262], [270, 176], [330, 168], [214, 262]], k.edge, null);
  blade(c, [[530, 106], [580, 104], [640, 178], [570, 270], [506, 270], [570, 182]], fade(c, 510, 640, k.b2, k.b), k.edge); blade(c, [[336, 190], [374, 140], [390, 139], [362, 189]], k.b2, null); c.restore();
  const f = (v) => (left ? w - v : v); letters(c, 'HONDA', f(474), 158, 28, { fill: '#e9d9a8', weight: 0.23, wide: 1.08 }); c.restore();
}
function panel(c, [x, y, w, h], paint, k, left) {
  c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); c.translate(x, y); c.fillStyle = paint; c.fillRect(0, 0, w, h); c.save(); if (left) { c.translate(w, 0); c.scale(-1, 1); }
  blade(c, [[10, 12], [232, 14], [206, 62], [40, 60]], k.edge, null); blade(c, [[168, 16], [318, 22], [282, 58], [330, 70], [180, 64]], fade(c, 168, 330, k.b, k.b2), k.edge, 6); blade(c, [[62, 74], [196, 72], [322, 92], [250, 100], [286, 124], [150, 104], [84, 100]], fade(c, 62, 322, k.a, k.a2), k.edge, 6); c.restore();
  letters(c, 'CD', left ? w - 122 : 72, 37, 30, { weight: 0.25, lean: 0.28, wide: 1.15 }); letters(c, '70', left ? w - 58 : 136, 40, 24, { weight: 0.22, lean: 0.28, wide: 1.1 }); c.restore();
}
function dial(c, [x, y, w, h]) { // 640 x 402 for a face of 140 x 88 mm: 4.57 dots to the millimetre
  c.save(); c.translate(x, y); c.fillStyle = '#1b1c1f'; c.fillRect(0, 0, w, h); c.beginPath(); c.roundRect(34, 26, 572, 240, 14); c.fillStyle = '#26292e'; c.fill(); c.clip();
  const cx = w / 2, cy = h / 2 + 18, P = (r, a) => [cx + r * Math.cos(a), cy - r * Math.sin(a)], arc = (r, col, lw, a = 0, b = Math.PI) => { c.beginPath(); c.arc(cx, cy, r, -b, -a); c.strokeStyle = col; c.lineWidth = lw; c.stroke(); };
  c.beginPath(); c.arc(cx, cy, 124, Math.PI, 0); c.closePath(); c.fillStyle = '#6d747b'; c.fill(); arc(124, '#d3412b', 6); arc(208, '#e4e6e8', 7); arc(218, '#d3412b', 3);
  for (let v = 0; v <= 120; v += 5) { const a = Math.PI * (1 - v / 120), big = v % 20 === 0, [x0, y0] = P(203, a), [x1, y1] = P(big ? 172 : v % 10 ? 192 : 184, a); c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.strokeStyle = v % 10 ? '#d3412b' : '#eef0f2'; c.lineWidth = big ? 7 : 4; c.stroke(); if (big) { const [tx, ty] = P(v % 120 ? 148 : 147, a + (v === 0 ? -0.09 : v === 120 ? 0.09 : 0)); letters(c, String(v), tx, ty, 24, { weight: 0.17, wide: v > 99 ? 0.72 : 0.85, gap: 1.8 }); } }
  letters(c, 'km/h', cx, cy - 92, 20, { weight: 0.18, wide: 0.9 }); c.fillStyle = '#0c0d0f'; c.fillRect(cx - 52, cy - 74, 104, 27); letters(c, '010186', cx, cy - 60.5, 17, { weight: 0.15, wide: 0.8, gap: 1.9 }); c.restore();
  c.save(); c.translate(x, y); c.strokeStyle = '#0c0d0e'; c.lineWidth = 5; c.strokeRect(34, 26, 572, 240); for (const v of [214, 426]) { c.beginPath(); c.moveTo(v, 278); c.lineTo(v, 394); c.stroke(); }
  letters(c, 'N', 200, 356, 24, { fill: '#5d6660', weight: 0.2 }); c.fillStyle = '#d9dadb'; for (const d of [-1, 1]) { c.beginPath(); c.moveTo(92 + d * 34, 362); c.lineTo(92 + d * 14, 350); c.lineTo(92 + d * 14, 374); c.fill(); } c.strokeStyle = '#c9cbcd'; c.lineWidth = 3; c.strokeRect(282, 292, 76, 84); letters(c, '70', 320, 326, 32, { weight: 0.2, wide: 0.9 }); letters(c, 'HONDA', 320, 360, 11, { weight: 0.2, wide: 0.95 });
  letters(c, 'OFF', 474, 300, 12, { weight: 0.18 }); letters(c, 'ON', 560, 300, 12, { weight: 0.18 }); letters(c, 'IGNITION', 520, 388, 12, { weight: 0.18 }); c.restore();
}
function lens(c, [x, y, w, h]) { const g = c.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, '#dfe3e2'); g.addColorStop(0.5, '#fff6df'); g.addColorStop(1, '#cfd2d0'); c.fillStyle = g; c.fillRect(x, y, w, h); for (let i = 0; i < 22; i++) { c.fillStyle = i % 2 ? '#ffffff55' : '#7c828455'; c.fillRect(x + (i * w) / 22, y, w / 44, h); } c.fillStyle = '#80868a66'; c.fillRect(x, y + h * 0.42, w, 4); c.fillRect(x, y + h * 0.64, w, 4); }
function numberPlate(c, [x, y, w, h]) { c.fillStyle = '#e8e6dc'; c.fillRect(x, y, w, h); c.strokeStyle = '#1b1b1b'; c.lineWidth = 6; c.strokeRect(x + 8, y + 8, w - 16, h - 16); letters(c, 'PINDI', x + w / 2, y + 60, 52, { fill: '#171717', weight: 0.17 }); letters(c, '70', x + w / 2, y + 136, 62, { fill: '#171717', weight: 0.18 }); }

export function art(colour, paint) {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas'); canvas.width = canvas.height = 1024; const c = canvas.getContext('2d'), k = SCHEME[colour] ?? SCHEME.red, p = css(paint); c.fillStyle = '#fff'; c.fillRect(0, 0, 1024, 1024);
  tank(c, RECT.tankR, p, k, false); tank(c, RECT.tankL, p, k, true); panel(c, RECT.panelR, p, k, false); panel(c, RECT.panelL, p, k, true); dial(c, RECT.dial); lens(c, RECT.lens); numberPlate(c, RECT.plate); c.fillStyle = '#fff'; c.fillRect(...RECT.white);
  const [gx, gy, gw, gh] = RECT.green; c.fillStyle = '#0f2a18'; c.fillRect(gx, gy, gw, gh); letters(c, 'N', gx + gw / 2, gy + gh / 2, 48, { fill: '#57f08c', weight: 0.2 });
  const t = new T.CanvasTexture(canvas); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t;
}

/** what a mirror shows on a phone that draws no live mirrors: soft sky, far houses and the road behind */
export function mirrorArt() {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas'); canvas.width = 128; canvas.height = 96; const c = canvas.getContext('2d'), sky = c.createLinearGradient(0, 0, 0, 54); sky.addColorStop(0, '#7f8fa8'); sky.addColorStop(1, '#d9c3a2'); c.fillStyle = sky; c.fillRect(0, 0, 128, 54); c.fillStyle = '#55504d'; c.fillRect(0, 52, 128, 44);
  c.fillStyle = '#8d7a68'; for (const [x, w, h] of [[0, 22, 26], [22, 14, 17], [36, 10, 10], [82, 12, 11], [94, 15, 19], [109, 19, 29]]) c.fillRect(x, 53 - h, w, h); c.fillStyle = '#6f675f'; c.beginPath(); c.moveTo(0, 96); c.lineTo(58, 53); c.lineTo(0, 53); c.fill(); c.beginPath(); c.moveTo(128, 96); c.lineTo(70, 53); c.lineTo(128, 53); c.fill();
  c.strokeStyle = '#d8d3c8'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(64, 58); c.lineTo(64, 96); c.stroke(); const t = new T.CanvasTexture(canvas); t.colorSpace = T.SRGBColorSpace; return t;
}
