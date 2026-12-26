import { L, mat } from '../../city/placekit.js';
import { cooler2, cableSwag } from '../../city/props.js';
import { steel } from './stone.js';

// Only the generic shop pools. A plot never borrows a real shop's identity.
const shops = [
  ['phone', L.PHONES], ['health', L.MEDS], ['books', L.BOOKS], ['cloth', L.CLOTHES],
  ['grocery', L.GROCERY], ['food', L.KITCHEN], ['tea', L.SWEETS],
];
const upstairs = ['office', 'modern', 'print', 'health', 'books', 'office'];
const cloth = [0xc49d75, 0x96715c, 0x798e8d, 0xbec0b6].map(c => mat(L.CLOTH, c));
const drip = mat(L.STAIN, 0x897461), white = mat(L.METAL, 0xe2ded1);

// Use existing rects from openSheet, supplied by the block builder.
export function board(F, sheet, group, pick, a, b, y, h, d, glow, lod) {
  const pool = sheet?.group?.[group];
  const rect = pool?.length && sheet.rects[pool[pick % pool.length]];
  if (!rect) return;
  if (!lod) F.box(a - .03, b + .03, y - .03, y + h + .03, d - .095, d, steel, 'fb');
  F.sign(a, b, y, y + h, d + .012, rect, glow);
}

export function shop(F, sheet, i, pick, a, b, setback, lod) {
  const [group, layer] = shops[(i + pick) % shops.length];
  board(F, sheet, group, pick + i, a + .09, b - .09, 3.2, .75, -.09, 74, lod);
  F.wall(a + .12, b - .12, .2, 3.12, .04 - setback, mat(layer, 0xf6eee2, 76), .7, 1, [1, 1]);
}

export function offices(F, sheet, w, n, step, random, lod) {
  const count = Math.min(8, Math.max(2, Math.floor(w / 4.2)));
  const bay = (w - .96) / count, pick = Math.floor(random() * 601);
  const rows = Math.min(n - 1, 2 + (pick % 2));
  for (let k = 0; k < rows; k++) {
    const y = 4.04 + k * step;
    for (let j = 0; j < count; j++) {
      if (k && (j + k + pick) % 4 === 0) continue;
      const a = (j - count / 2) * bay;
      const q = pick + j + k * count;
      board(F, sheet, upstairs[q % upstairs.length], q, a + .06, a + bay - .06, y, .92, -.055, k ? 24 : 48, lod);
    }
  }
  if (lod) return;
  F.fine(() => {
    // Keep the AC brackets clear of every sign and hang cables under the eaves.
    const B = F.sub(0, 0, -.5);
    for (let k = 0; k < n - 1; k++) {
      const y = 4 + k * step;
      for (let j = 0; j < count; j++) {
        const a = (j - count / 2) * bay + .18, b = a + bay - .36;
        const end = y + step - .36;
        if (random.is(.48)) B.wall(a, b, end - random.in(.32, 1.48), end, .15, mat(L.SHUTTER, 0xbab8aa));
        else if (random.is(.58)) {
          const fabric = random.of(cloth);
          for (const u of [a, b - .42]) B.wall(u, u + .42, y + 1, end, .16, fabric);
        }
        B.wall((a + b) / 2 - .036, (a + b) / 2 + .036, y + .74, end, .19, steel);
        if (random.is(.62)) B.wall(a, b, y + step - .29, y + step - .01, .022, drip, 1, .75, [.9, .56]);
      }
    }
    for (let i = 0; i < Math.min(6, count); i++) {
      const k = (i + pick) % Math.min(4, n - 1);
      const x = ((i % count) - count / 2) * bay + .24;
      cooler2(B, x, 5.47 + k * step, .39, random);
      B.wall(x + .09, x + .33, 5.1 + k * step, 5.46 + k * step, .2, drip);
    }
    const span = Math.min(w - 1.3, 18);
    for (const x of [-span / 2, span / 2]) B.bar([x, 3.4, .43], [x, 4.12, .43], .035, white);
    cableSwag(B, -span / 2, span / 2, 3.94, .43, random, 2);
  });
}
