// The boards of the road signs in index.js, painted by core/picture-worker.js.
export const SIGNS = {
  'chandni-n': [[['Commercial Market', 'کمرشل مارکیٹ'], ['Rawal Road', 'راول روڈ']], [['Murree', 'مری'], ['Islamabad', 'اسلام آباد']]],
  'sixth-n': [[['Sixth Road', 'سکستھ روڈ'], ['Satellite Town', 'سیٹلائٹ ٹاؤن']], [['Murree', 'مری'], ['Islamabad', 'اسلام آباد']]],
  'sixth-s': [[['Sixth Road', 'سکستھ روڈ'], ['Satellite Town', 'سیٹلائٹ ٹاؤن']], [['Chandni Chowk', 'چاندنی چوک'], ['Saddar', 'صدر']]],
  'committee-n': [[['Committee Chowk', 'کمیٹی چوک'], ['Iqbal Road', 'اقبال روڈ']], [['Murree', 'مری'], ['Islamabad', 'اسلام آباد']]],
  'committee-s': [[['Committee Chowk', 'کمیٹی چوک'], ['Iqbal Road', 'اقبال روڈ']], [['Liaquat Bagh', 'لیاقت باغ'], ['Saddar', 'صدر']]],
  'chandni-s': [[['Commercial Market', 'کمرشل مارکیٹ'], ['Rawal Road', 'راول روڈ']], [['Liaquat Bagh', 'لیاقت باغ'], ['Saddar', 'صدر']]],
};
export const ROW = 124, high = ids => 2 ** Math.ceil(Math.log2(ids.length * 2 * ROW + 32)); // points

export function paintForks(pen, { ids }) {
  const h = ROW, w = 512, g = pen(1024, high(ids)), cv = g.canvas; g.fillStyle = '#8d9395'; g.fillRect(0, 0, cv.width, cv.height); g.textAlign = 'center'; g.textBaseline = 'middle';
  ids.forEach((id, k) => SIGNS[id].forEach((col, c) => col.forEach(([en, ur], r) => {
    const x = c * w, y = (k * 2 + r) * h; g.fillStyle = '#17417f'; g.fillRect(x, y, w, h); g.strokeStyle = g.fillStyle = '#eef2f4'; g.lineWidth = 4; g.strokeRect(x + 7, y + 7, w - 14, h - 14);
    const ax = x + (c ? w - 58 : 58), ay = y + h / 2; g.save(); g.translate(ax, ay); g.rotate(c ? Math.PI / 4 : -Math.PI * .75); g.beginPath(); g.moveTo(0, -36); g.lineTo(21, -10); g.lineTo(7, -10); g.lineTo(7, 34); g.lineTo(-7, 34); g.lineTo(-7, -10); g.lineTo(-21, -10); g.closePath(); g.fill(); g.restore();
    const mid = x + (c ? 205 : w - 205), fit = (t, ty, size, fam) => { g.font = `600 ${size}px ${fam}`; const m = g.measureText(t).width; if (m > 340) g.font = `600 ${size * 340 / m}px ${fam}`; g.fillText(t, mid, ty); };
    fit(ur, y + 38, 42, '"Noto Nastaliq Urdu", "Noto Naskh Arabic", "Noto Sans Arabic", serif'); fit(en, y + 92, 40, '"Inter", "Segoe UI", "Noto Sans", sans-serif');
  })));
  ['#e8b41c', '#17171a', '#d8d8d2', '#c2261c'].forEach((c, i) => { g.fillStyle = c; g.fillRect(40 + i * 40, cv.height - 30, 36, 28); });
  return g;
}
