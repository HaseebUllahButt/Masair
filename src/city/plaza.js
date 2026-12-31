// The fronts of the real buildings of src/town/real-shops.js: skin, windows, strips and boards as the photos show them. Every board is drawn by us
// (src/city/dev/signs.html); its place on the sheet is signs.shops['<id of the house>/<s or b><number>'].
import { L, atNight, chance, dice } from './mesh.js';
import { boardsOf } from '../town/real-shops.js';
import * as P from './props.js';
import { gallery } from './gallery.js';
const m = (l, c, g = 0) => ({ l, c, g }), dark = (c, k) => ((c >> 16 & 255) * k | 0) << 16 | ((c >> 8 & 255) * k | 0) << 8 | (c & 255) * k | 0;
const SKIN = { panel: L.PANEL, ribbed: L.PANEL, plaster: L.PLASTER, stain: L.STAIN, timber: L.WOOD, stone: L.TILE, concrete: L.CONCRETE, brick: L.BRICK, sheet: L.SHEET }, FORM = { wide: 4, big: 4, bike: 4, flash: 4, two: 4, urdu: 4, block: 2, wing: 2, disc: 1, tall: 1 / 3, stack: 1 / 3 };
export const formOf = b => b.form ?? (b.en && b.ur ? 'two' : b.en ? 'wide' : 'urdu');

/** the walls of a real building take the colours of its entry */
export function dress(S) { const f = S.b.real.face; S.style = 'house'; S.wall = f.wall; S.skin = m(SKIN[f.skin] ?? L.PLASTER, f.wall); S.trim = f.frame ?? dark(f.wall, .8); S.K = { ...S.K, roof: 0, blade: 0, lean: [0, 0], feet: 0, painted: 0 }; }

/** the front above the shops, from the height gh up. Without shops from the ground up. board: the drawer of one sign on a box (building.js) */
export function plaza(F, e, h, S, Du, gh, fh, board) {
  const { b, lod, lv } = S, r = b.real, f = r.face, W = e.len, first = r.open === false ? 0 : 1, y0 = first ? gh : 0, step = first ? fh : h / lv, skin = S.skin, n = f.bays ?? Math.max(1, Math.round(W / 3.4)), bw = W / n, fr = m(L.METAL, f.frame ?? 0xd9d4c8), near = lod === 0, D = Math.min(.24, Du), at = (i, k) => chance(e.a[0] + i * 1.7, k * 3 + 1, e.a[1] + i);
  F.wall(0, W, y0, h, 0, skin, 1, .92); if (!first) F.wall(0, W, -1.5, 0, 0, m(L.CONCRETE, 0x8d857b), .5);
  if (near && f.skin === 'panel') F.m.fine(() => F.m.hush(() => { const k = m(L.METAL, dark(f.wall, .72)); for (let v = y0 + 1.2; v < h - .3; v += 1.2) F.wall(0, W, v, v + .025, .006, k); for (let i = 1; i < n * 2; i++) F.wall(i * bw / 2 - .012, i * bw / 2 + .012, y0, h, .006, k); }));
  if (f.skin === 'facet' && lod < 2) { const k = Math.max(2, Math.round(W / 2.6)), q = Math.max(1, Math.round((h - y0) / 2.6)), a = W / k, b = (h - y0) / q; for (let i = 0; i < k; i++) for (let j = 0; j < q; j++) { const u = i * a, v = y0 + j * b, up = (i + j) % 2, T = up ? [[0, 0], [1, 0], [1, 1]] : [[1, 0], [1, 1], [0, 1]], c = [.8, 1.3, 1.1, .65][(i * 3 + j * 5) % 4]; const k3 = m(L.PANEL, dark(f.wall, c)), Q = T.map(([x, y]) => [u + x * a, v + y * b]); F.m.face(Q.map(([x, y]) => F.at(x, y, .012)), Q.map(([x, y]) => F.uv(k3, x, y)), k3.c, [1, 1, 1], k3.l); } } // folded dark plates, light and dark by turns
  if (f.skin === 'ribbed') { const k = m(L.PANEL, dark(f.wall, .86)), p = lod ? 1.6 : .55; F.m.fine(() => { for (let u = p; u < W - .1; u += p) F.box(u - .05, u + .05, y0 + .1, h - .1, 0, .05, k, 'btu'); }); }
  for (let i = first; i < lv; i++) { const v = y0 + (i - first) * step, t = v + step, win = i > 1 && f.above || f.win, shut = win === 'none' || i < (f.blank ?? 0);
    if (f.belt) F.box(0, W, v - .05, v + .75, 0, Math.min(.12, Du), m(L.PANEL, f.belt), 'b', 1);
    if (shut) continue;
    if (win === 'band' || win === 'full') { const a = win === 'full' ? .3 : .95, z = win === 'full' ? .04 : .3; F.wall(.12, W - .12, v + a, t - z, .02, m(L.OFFICE, f.glass), .95, 1, [n * 2, 1]);
      for (let k = 0; k < n * 2; k++) if (at(k, i) < .3) F.m.hush(() => F.wall(.12 + k * (W - .24) / n / 2, .12 + (k + 1) * (W - .24) / n / 2, v + a, t - z, .03, m(L.OFFICE, f.glass, atNight(.34 + at(k, i) * .8, 4)), .95));
      F.box(0, W, v + a - .1, v + a, 0, Math.min(.14, Du), fr, 'b'); if (lod < 2) for (let k = 0; k <= n * (near ? 2 : 1); k++) { const u = Math.min(W - .16, Math.max(.1, k * W / n / (near ? 2 : 1) - .03)); F.box(u, u + .06, v + a, t - z, .02, .09, fr, 'btu'); } continue; }
    for (let k = 0; k < n; k++) { const mid = (k + .5) * bw; let w = Math.min(bw * .62, 2.1), a = .85, z = .5; if (win === 'few' && at(k, i) > .55) continue; if (win === 'hole') { w = bw * .74; a = i ? .5 : .15; z = .35; }
      const u0 = mid - w / 2, u1 = mid + w / 2, lit = at(k, i + 7) < .34 ? atNight(.4, 4) : 0;
      if (win === 'pointed') { for (const c of [mid - bw * .25, mid + bw * .25]) pointed(F, c, Math.min(.92, bw * .36), v + .4, t - .3, f, lod); continue; }
      if (win === 'veranda' || win === 'octa') { // an open veranda with cut upper corners and a white parapet, or (octa) one large window with eight sides
        const g = win === 'octa'; w = Math.min(bw * .74, 3.3); const a0 = mid - w / 2, a1 = mid + w / 2, lo = v + (g ? .75 : .2), hi = t - .4, c = w * .22, K = m(skin.l, f.wall);
        F.wall(a0, a1, lo, hi, .02, g ? m(L.OFFICE, f.glass, lit) : m(L.PLASTER, dark(f.wall, .55)), .9, g ? .9 : .7, g ? [3, 2] : undefined);
        if (lod < 2) for (const Q of [[[a0, hi], [a0, hi - c], [a0 + c, hi]], [[a1, hi], [a1 - c, hi], [a1, hi - c]], ...(g ? [[[a0, lo], [a0 + c, lo], [a0, lo + c]], [[a1, lo], [a1, lo + c], [a1 - c, lo]]] : [])]) F.m.face(Q.map(([x, y]) => F.at(x, y, .035)), Q.map(([x, y]) => F.uv(K, x, y)), K.c, [1, 1, 1], K.l);
        if (!g) { F.wall(mid - w * .1, mid + w * .28, lo + .8, hi - .6, .03, m(L.OFFICE, f.glass, lit), .85, .8); F.box(a0 - .05, a1 + .05, lo, lo + .85, 0, Math.min(.1, Du || .02), m(L.PLASTER, f.frame), 'bt'); }
        continue; }
      if (win === 'arch' && k % 2) { for (const c of [mid - bw * .24, mid + bw * .24]) { const q = Math.min(.42, bw * .17); F.wall(c - q, c + q, v + .7, t - .35, .03, m(L.ARCH, f.frame), 1, .95, [1, 1]); } continue; }
      if (win === 'arch') { F.wall(u0, u1, v + .7, t - .25, .03, m(L.ARCH, f.frame), 1, .95, [1, 1]); F.box(u0 - .12, u1 + .12, v + .56, v + .68, 0, Math.min(.2, Du), m(L.PLASTER, dark(f.wall, .8)), 'b'); continue; }
      const open = win === 'hole'; F.wall(u0, u1, v + a, t - z, .02, open ? at(k, i) < .45 && f.fill ? m(L.BRICK, f.fill) : m(L.CONCRETE, 0x2b2a28) : m(L.OFFICE, f.glass, lit), .9, .8, open ? undefined : [Math.max(1, Math.round(w)), 1]);
      if (lod > 1) continue; const q = open ? m(skin.l, dark(f.wall, .9)) : fr, o = Math.min(open ? .16 : .08, Du || .02); F.box(u0 - .08, u1 + .08, v + a - .1, v + a, 0, o + .03, q, 'b'); F.box(u0 - .08, u1 + .08, t - z, t - z + .08, 0, o, q, 'b'); for (const u of [u0 - .08, u1]) F.box(u, u + .08, v + a, t - z, 0, o, q, 'btu');
      if (near && !open) F.m.fine(() => { F.box(mid - .025, mid + .025, v + a, t - z, .02, .06, q, 'btu'); F.box(u0, u1, v + a + (step - a - z) * .62, v + a + (step - a - z) * .62 + .05, .02, .06, q, 'b'); });
      if (near && f.skin === 'timber') { const c = m(L.WOOD, f.frame); F.m.fine(() => { F.box(u0 - .2, u1 + .2, v + a - .5, v + a - .42, 0, D + .1, c, 'b'); F.box(u0 - .2, u1 + .2, v + a + .02, v + a + .1, 0, D + .1, c, 'b'); for (let x = 0; x < 3; x++) { const x0 = u0 - .15 + x * (w + .3) / 3, x1 = x0 + (w + .3) / 3; F.bar([x0, v + a - .42, D + .06], [x1, v + a + .02, D + .06], .03, c); F.bar([x0, v + a + .02, D + .06], [x1, v + a - .42, D + .06], .03, c); } }); } } }
  if (f.pier != null && D > .04) for (let i = 0; i <= n; i++) { const u = Math.min(W - .3, Math.max(0, i * bw - .15)); F.box(u, u + .3, y0, h, 0, D, m(L.PANEL, f.pier), 'bu', 1, .95); }
  if (f.fin != null && D > .04) for (let i = 0; i <= n; i += 2) { const u = Math.min(W - .4, Math.max(0, i * bw - .2)); F.box(u, u + .4, y0, h + .5, 0, Math.min(.4, Du), m(L.PANEL, f.fin), 'bu', 1, .95); }
  if (f.edge != null) F.box(0, .55, y0, h + .2, 0, Math.min(.3, Du), m(L.PANEL, f.edge), 'bu', 1, .95);
  if (f.top != null) F.box(0, W, h - 1, h - .68, 0, .05, m(L.PLASTER, f.top), 'b'); if (f.crest != null) F.box(0, W, h - .4, h + .05, 0, Math.min(.12, Math.max(.05, Du)), m(L.PANEL, f.crest), 'b'); // a coloured band right at the roof edge
  if (f.balk != null) { const g = m(L.PLASTER, f.balk), d = Math.min(.6, Du); for (let k = 0; k < n; k++) { const a = (k + .22) * bw, z = (k + .78) * bw; F.wall(a, z, y0, h - .12, .012, g, 1, .95); for (let i = 1; i < lv; i++) { const v = y0 + (i - first) * step;
    F.wall(a + .2, z - .2, v + .14, v + step - .6, .03, m(L.OFFICE, f.glass, at(k, i) < .28 ? atNight(.4, 4) : 0), .9, 1, [2, 1]); F.box(a + .06, z - .06, v, v + .14, 0, d, g, 'b', 1); if (d < .2) continue; if (lod) { F.m.hush(() => F.wall(a + .06, z - .06, v + .3, v + 1.05, d - .02, fr, .8)); continue; }
    F.m.fine(() => { for (const y of [.55, 1]) F.box(a + .06, z - .06, v + y, v + y + .05, d - .05, d, fr, ''); for (let u = a + .06; u < z - .08; u += .3) F.box(u, u + .03, v + .14, v + 1, d - .04, d - .01, fr, 'btu'); for (const u of [a + .2, (a + z) / 2, z - .26]) F.box(u, u + .06, v + .14, v + step - .6, .03, .08, fr, 'btu'); }); } } } // small balconies one over the other on grey strips
  { const q = W / b.real.w; if (f.jali) { const [a, z, c] = f.jali, v0 = y0 + .75, v1 = h - .7; F.wall(a * q, z * q, v0, v1, .015, m(L.CONCRETE, 0x3a3733), .9); F.wall(a * q, z * q, v0, v1, .07, m(L.JALI, c), 1, 1, [Math.round((z - a) * q / .8), Math.round((v1 - v0) / .8)]); for (const v of [v0 - .14, v1]) F.box(a * q, z * q, v, v + .14, 0, Math.min(.22, Du), skin, 'b', 1); } // a wall of pierced blocks
    for (const [a, z, up] of f.towers ?? []) F.box(a * q, z * q, y0, h + up, -3.6, Math.min(.16, Du), skin, 'u', 1, .95);
    if (f.bands) { const [a, z, ...c] = f.bands, t = (gh - .5) / 9; for (let i = 0; i < 9; i++) F.wall(a * q, z * q, .1 + i * t, .1 + (i + 1) * t, .02, m(L.PLASTER, c[i % c.length]), 1, .9); } } // a pillar in two colours
  if (f.louvre) { const [a, z] = f.louvre.map(k => k * W), c = m(L.PANEL, dark(f.wall, .45)); F.wall(a, z, y0 + .5, h - .5, .025, c, .8); F.m.fine(() => { for (let v = y0 + .6; v < h - .6; v += lod ? .9 : .42) F.box(a, z, v, v + .13, .02, Math.min(.2, Du || .03), m(L.PANEL, dark(f.wall, 1)), 'b'); }); }
  if (f.wave) for (let k = 0, q = 12, d = (h - y0 - .6) / q; k < q; k++) { const u = W * .44 + Math.sin(k * .75) * .55, w = .7 + .35 * Math.sin(k * 1.5 + 1); F.wall(u, u + w, y0 + .3 + k * d, y0 + .3 + (k + 1) * d, .1, m(L.OFFICE, 0x39444d), .9); if (near) for (const x of [u - .12, u + w]) F.box(x, x + .12, y0 + .3 + k * d, y0 + .3 + (k + 1) * d, .02, .14, m(L.PANEL, 0xdfe3e4), 'btu'); }
  if (f.box && Du > .15) { const d = Math.min(.5, Du), a = W * .06, z = W * .74, c = (a + z) / 2; F.box(a, z, y0 + .05, y0 + step * 1.15, 0, d, m(L.PANEL, f.box[0]), 'b', 1, .9); for (const [w, v0, v1, k, s] of [[1.1, .7, 3, d + .02, m(L.PANEL, f.box[1])], [.62, 1.15, 2.6, d + .035, m(L.OFFICE, 0x4d3a3c, atNight(.4, 4))]]) F.wall(c - w, c + w, y0 + v0, y0 + v1, k, s); }
  if (f.slats != null) F.m.fine(() => { for (let u = .15; u < W * .6; u += lod ? .6 : .26) F.box(u, u + .1, y0 + .1, y0 + step - .1, 0, Math.min(.14, Du || .03), m(L.WOOD, f.slats), 'bu'); });
  if (f.eave != null && Du > .3) { const d = Math.min(1.2, Du), q = m(L.SHEET, f.eave), P_ = [[0, h - .75, d], [W, h - .75, d], [W, h + .05, 0], [0, h + .05, 0]].map(p => F.at(...p)); F.m.face(P_, [[0, 0], [W / 1.2, 0], [W / 1.2, 1], [0, 1]], q.c, 1, q.l); F.m.face(P_.slice().reverse(), [[0, 1], [W / 1.2, 1], [W / 1.2, 0], [0, 0]], dark(q.c, .6), .7, q.l); }
  if (f.poster != null) { const w = Math.min(W * .72, (h - y0 - 1) * .8), a = (W - w) / 2, v = y0 + .5, t = h - .4, H = t - v, X = (c, u0, u1, v0, v1, d) => F.wall(a + u0 * w, a + u1 * w, v + v0 * H, v + v1 * H, d, m(L.PANEL, c, atNight(.3, 4))); F.m.hush(() => { X(0xe9e3ea, 0, 1, 0, 1, .03); X(f.poster, .08, .92, .5, .94, .04); X(0xd9667a, .16, .44, 0, .46, .04); X(0xc4b6cf, .5, .8, 0, .4, .04); }); } // a dress shop's poster, two people as plain shapes of cloth
  hamilton(F, W, S, Du, y0, step, h, first, n, at); tyre(F, W, S, Du, y0, h); if (f.markaz != null) markaz(F, W, S, Du, h, at); F.box(0, W, h - .12, h + .08, 0, Math.min(Du, .16), m(L.PANEL, dark(f.wall, .92)), 'b', 1);
  open(F, W, S, Du, y0, step, h, first);
  if (f.rail != null && lod < 2) F.m.fine(() => { const c = m(L.METAL, f.rail); for (const v of [.55, 1.05]) F.bar([0, h + .9 + v, -.05], [W, h + .9 + v, -.05], .025, c); for (let u = 0; u <= W + .01; u += W / Math.round(W / 1.5)) F.bar([Math.min(u, W), h + .85, -.05], [Math.min(u, W), h + 1.95, -.05], .025, c); });
  if (f.gate) { const [u, w, c, tall] = f.gate, d = Math.min(.3, Du), k = m(skin.l, dark(f.wall, .82)), t = tall ?? 3.1; F.wall(u, u + w, .05, t, .03, m(L.SHEET, c), .9, .75); if (d > .05) { for (const x of [u - .5, u + w]) F.box(x, x + .5, 0, t + .9, 0, d, k, 'bu', 1, .7); F.box(u - .7, u + w + .7, t + .1, t + .75, 0, d + .04, k, '', 1); F.box(u - .8, u + w + .8, t + .75, t + .87, 0, d + .1, m(L.STONE, 0xcfc4ae), '', 1); }
    if (lod < 2) F.m.fine(() => { const b = m(L.METAL, dark(c, .55)); F.box(u + w / 2 - .02, u + w / 2 + .02, .05, t, .03, .07, b, 'btu'); for (const v of [.12, 1.1, t - .1]) F.box(u, u + w, v, v + .06, .03, .06, b, 'b'); for (let x = u + .4; x < u + w - .2; x += .42) F.box(x, x + .025, .1, t, .03, .05, b, 'btu'); }); } // the steel gate of a school between two brick pillars
  hung(F, W, S, Du, board, (lo, hi) => reach(f, W, S, Du, y0, step, first, lo, hi));
}

/** what hangs open before a front, as the pictures of Banni Chowk show it (metres of the entry): porch [from, to, colour of the rail, 'jali' | 'bars' | 'ledge', first floor, last floor] open verandas with a rail on the upper floors (a ledge: only the slab and the rail, the wall and its windows stay behind them); gallery [from, to, wood, tin]
 *  an old timber balcony on the first floor under a tin roof; sheets [from, to, foot, top, colour] cloth or tin sheets; bill [from, width, height] an empty steel frame for adverts on the roof */
function open(F, W, S, Du, y0, step, h, first) {
  const { b, lod, lv } = S, f = b.real.face, q = W / b.real.w, far = lod > 1;
  if (f.porch) { const [a_, z_, c, kind, lo = first, hi = lv - 1] = f.porch, a = a_ * q, z = z_ * q, d = Math.min(.85, Math.max(.06, Du - .04)), ledge = kind === 'ledge', back = m(L.PLASTER, dark(f.wall, .5)), slab = m(L.CONCRETE, dark(f.wall, .84)), rail = m(L.METAL, c), k = Math.max(1, Math.round((z - a) / 3.1));
    for (let i = lo; i <= hi; i++) { const v = y0 + (i - first) * step, t = v + step; if (!ledge) F.wall(a, z, v + .1, t - .3, .012, back, .62, .85); if (!ledge) for (let j = 0; j < k; j++) { const u = a + (j + .5) * (z - a) / k; F.wall(u - .5, u + .5, v + .12, v + 2.15, .02, chance(b.real.x + i, j, 3) < .3 ? m(L.OFFICE, f.glass ?? 0x4a5054, atNight(.4, 4)) : m(L.WOOD, 0x4a4038), .8, .7); }
      F.box(a, z, v - .1, v + .1, 0, d, slab, 'b', 1); if (kind === 'jali') { F.wall(a, z, v + .1, v + .98, d - .03, m(L.JALI, c), 1, .95, [Math.max(1, Math.round((z - a) / .8)), 1]); F.box(a, z, v + .98, v + 1.08, Math.max(0, d - .14), d, slab, 'b', 1); }
      else if (far) F.m.hush(() => F.wall(a, z, v + .16, v + 1, d - .02, rail, .8)); else F.m.fine(() => { F.box(a, z, v + 1, v + 1.05, d - .05, d, rail, ''); F.box(a, z, v + .16, v + .2, d - .04, d - .01, rail, ''); for (let u = a + .02; u < z; u += lod ? .5 : .19) F.box(u, u + .025, v + .2, v + 1, d - .035, d - .01, rail, 'btu'); });
      if (!far && !ledge) for (let j = 0; j <= k; j++) { const u = Math.min(z - .16, a + j * (z - a) / k); F.box(u, u + .16, v + .1, t - .1, Math.max(0, d - .2), d - .04, m(L.PLASTER, f.wall), 'bt'); } } }
  if (f.gallery) gallery(F, f.gallery[0] * q, f.gallery[1] * q, y0, y0 + step, Math.min(1.15, Du - .04), f.gallery[2], f.gallery[3], lod);
  for (const [a, z, v0, v1, c] of f.sheets ?? []) { const d = Math.min(.95, Math.max(.05, Du - .02)); F.m.hush(() => { const n = far ? 1 : Math.max(1, Math.round((z - a) / .8)), w = (z - a) * q / n; for (let i = 0; i < n; i++) F.wall(a * q + i * w, a * q + (i + 1) * w, v0 + (i % 2 ? .06 : 0), v1, d, m(L.PLASTER, dark(c, i % 2 ? .93 : 1)), .9, .85); }); }
  if (f.bill && lod < 2) { const [u, w, up] = f.bill, c = m(L.METAL, 0x6c6862); F.m.fine(() => { for (const x of [u, u + w / 2, u + w]) for (const d of [-.2, -1.3]) F.bar([x * q, h - .1, d], [x * q, h + up, d], .04, c); for (let v = 1; v <= up; v += (up - 1) / 3) for (const d of [-.2, -1.3]) F.bar([u * q, h + v, d], [(u + w) * q, h + v, d], .03, c); for (const x of [u, u + w]) F.bar([x * q, h + up, -.2], [x * q, h + up, -1.3], .03, c); F.bar([u * q, h + .2, -.2], [(u + w) * q, h + up, -.2], .025, c); }); }
}
/** a window with a pointed head: dark shutters below, blue glass in the head, a pale frame round it */
function pointed(F, c, w, v0, v1, f, lod) {
  const s = v1 - w * .95, n = lod ? 2 : 5, half = k => Array.from({ length: n + 1 }, (_, i) => { const t = i / n; return [(1 - t ** 1.7) * w / 2 * k, s + (v1 + (k - 1) * w * .6 - s) * Math.sin(t * Math.PI / 2) ** .9]; }), head = k => { const r = half(k); return [...r.map(([x, y]) => [c + x, y]), ...r.slice(0, -1).reverse().map(([x, y]) => [c - x, y])]; };
  const poly = (p, d, k, ao = 1) => F.m.face(p.map(([x, y]) => F.at(x, y, d)), p.map(([x, y]) => F.uv(k, x, y)), k.c, ao, k.l, 0, k.g ?? 0), edge = m(L.PLASTER, dark(f.wall, 1.12)), wood = m(L.WOOD, f.frame);
  poly(head(1.24), .02, edge); F.wall(c - w * .62, c + w * .62, v0 - .1, s, .02, edge); poly(head(1), .035, m(L.OFFICE, f.glass)); F.wall(c - w / 2, c + w / 2, v0, s, .035, wood, .8, .7);
  if (!lod) F.m.fine(() => { F.box(c - .02, c + .02, v0, s, .035, .05, m(L.WOOD, dark(f.frame, .6)), 'btu'); F.box(c - w / 2, c + w / 2, s - .03, s + .03, .035, .06, wood, 'b'); for (const y of [.34, .67]) F.box(c - w / 2, c + w / 2, v0 + (s - v0) * y - .02, v0 + (s - v0) * y + .02, .035, .05, m(L.WOOD, dark(f.frame, .7)), 'b'); });
}
/** the side of the old corner house: shutters under a green board, a ledge, the pointed windows, plain windows above them */
function oldSide(F, W, h, S, D) {
  const { b, lod, lv } = S, f = b.real.face, gh = b.real.ground ?? h / lv, fh = (h - gh) / Math.max(1, lv - 1), out = Math.max(.03, D), n = Math.max(1, Math.round((W - .6) / 1.75)), bw = (W - .6) / n, k = Math.max(1, Math.round(W / 3.4)), sw = W / k, trim = m(L.PLASTER, dark(f.wall, 1.08));
  for (let i = 0; i < k; i++) { const u0 = i * sw + .28, u1 = (i + 1) * sw - .28; F.wall(u0, u1, .1, 2.45, .03, m(L.SHUTTER, [0x77706a, 0x5f6a68, 0x6d5a4c][i % 3]), .7, .55); F.box(u0 - .1, u1 + .1, 2.6, 3.35, 0, Math.min(.12, out), m(L.PANEL, i % 3 === 1 ? 0x6d6a62 : 0x3f7a64), 'b', .95); }
  F.box(0, W, gh - .22, gh, 0, Math.min(.45, out), trim, 'b', 1); for (let i = 0; i < n; i++) pointed(F, .3 + (i + .5) * bw, .92, gh + .4, gh + fh - .3, f, lod);
  for (let l = 2; l < lv; l++) { const v = gh + (l - 1) * fh; F.box(0, W, v - .16, v, 0, Math.min(.25, out), trim, 'b', 1); for (let i = 0; i < n; i += 1) { const c = .3 + (i + .5) * bw; F.wall(c - .5, c + .5, v + .75, v + 2.05, .02, m(L.OFFICE, 0x3a4244, chance(i, l, W) < .3 ? atNight(.4, 4) : 0), .8, .7); if (!lod) F.m.fine(() => { for (const x of [-.5, -.02, .44]) F.box(c + x, c + x + .06, v + .75, v + 2.05, .02, .06, m(L.METAL, 0x55534c), 'b'); }); } }
}
/** the side wall of a real building over the roof of its neighbour: bare cement with patches, pipes and dark streaks, or (face.flank) windows in the glass of the front, or (face.blank) the paint of the front without a window; face.clean: plain paint without patches and pipes */
export function flank(F, e, h, S) {
  const { b, lod, lv } = S, f = b.real.face, W = e.len, lo = Math.max(0, (e.hide ?? 0) - .3), q = dice(b.id + 'flank' + e.a[0].toFixed(0)), step = h / lv, D = e.ds ?? 0, k = f.flank || f.blank ? S.skin : f.side ? m(SKIN[f.side[0]], f.side[1]) : m(f.skin === 'brick' ? L.BRICK : L.STAIN, f.skin === 'brick' ? f.wall : q.of([0xb7b0a3, 0xaaa396, 0xc0b8a8]));
  if (lo < .1) F.wall(0, W, -1.5, .4, 0, m(L.CONCRETE, 0x8d857b), .5, .7); F.wall(0, W, Math.max(.4, lo), h, 0, k, .8, 1, k.l === L.STAIN ? [Math.max(1, W / 5), Math.max(1, (h - lo) / 6)] : undefined); if (W < 2.4) return;
  { const G = S.c.signs, i = b.E.indexOf(e), side = b.E[(i + 1) % b.E.length].street ? 'left' : 'right'; // the side that a buyer before the front has on this hand
    for (const [key, o] of boardsOf(b.real)) { const id = o.side === side ? G.shops[b.id + '/' + key] : null; if (id == null || o.v < lo) continue; const w = Math.min(o.w, W - .2), u = side === 'left' ? W - .1 - w - Math.min(o.u, W - .2 - w) : .1 + Math.min(o.u, W - .2 - w); F.sign(u, u + w, o.v, o.v + w / FORM[formOf(o)], .05, G.rects[id], 70); } }
  if (f.bricked != null) topBrick(F, 0, W, h, S);
  if (f.turn && lo < .1) around(F, W, h, S, step, k);
  if (f.tiles && lo < .1) striped(F, 0, W, 3.4, f.tiles, lod, b.id + 'side');
  if (f.show && lo < .1) { const n = Math.max(1, Math.round(W / 3.4)), bw = (W - .8) / n; for (let j = 0; j < n; j++) F.wall(.4 + j * bw + .12, .4 + (j + 1) * bw - .12, .55, 2.95, .03, m(L.OFFICE, f.glass, atNight(.6, 4)), .9, 1, [2, 1]); if (lod < 2) F.m.fine(() => { for (let j = 0; j <= n; j++) F.box(.4 + j * bw - .1, .4 + j * bw + .1, .3, 3.1, 0, .1, m(L.PANEL, f.frame), 'bu'); F.box(.3, W - .3, 3, 3.2, 0, .12, m(L.PANEL, f.frame), 'b'); }); return; } // the glass side of a corner shop
  if (f.flank && f.win === 'pointed' && lo < .1) { oldSide(F, W, h, S, D); return; }
  if (f.flank) { const n = Math.max(1, Math.round(W / 4.4)), bw = W / n, w = m(L.METAL, f.frame ?? 0x8d8a82); for (let i = 0; i < lv; i++) { const v = i * step; if (v < lo) continue; for (let j = 0; j < n; j++) { const u0 = (j + .5) * bw - 1.5, u1 = u0 + 3, c = (u0 + u1) / 2; if (u0 < .1) continue; const z0 = c - .75, z1 = c + .75; F.wall(z0, z1, v + .95, v + 2.25, .02, m(L.OFFICE, f.glass, chance(j, i, W) < .3 ? atNight(.4, 4) : 0), .85, 1, [1.5, 1]); if (lod) continue; F.box(z0 - .08, z1 + .08, v + .85, v + .95, 0, Math.min(.12, Math.max(.03, D)), m(L.PLASTER, dark(f.wall, .9)), 'b'); F.m.fine(() => { for (const x of [z0, c - .03, z1 - .06]) F.box(x, x + .06, v + .95, v + 2.25, .02, .06, w, 'b'); for (const y of [.95, 2.19]) F.box(z0, z1, v + y, v + y + .06, .02, .06, w, 'b'); }); } } return; }
  if (lod || f.clean) return; F.m.fine(() => { for (let i = 0, n = Math.ceil(W / 2.6); i < n; i++) { const w = q.in(.6, 2.2), a = q.in(0, Math.max(.01, W - w)), v = q.in(Math.max(.5, lo), Math.max(.6, h - 1.4)); F.wall(a, a + w, v, Math.min(h - .05, v + q.in(.5, 1.5)), .006, m(L.PLASTER, dark(k.c, q.of([.84, .92, 1]))), .92); }
    for (let i = 0, n = Math.ceil(W / 1.8); i < n; i++) { const w = q.in(.15, .5), a = q.in(0, W - w), l = Math.min(h - lo - .2, q.in(1, 4)); F.wall(a, a + w, h - l, h - .02, .009, m(L.PLASTER, dark(k.c, .62)), .95, .85); }
    if (!f.turn) for (let i = 0; i < 2; i++) { const u = q.in(.2, W - .2); F.bar([u, Math.max(.2, lo), .06], [u, h, .06], .045, m(L.METAL, q.of([0x8b8f92, 0x7a4a36]))); } });
}

/** how far a veranda or a timber balcony stands before the front between two heights: a board there hangs before its rail, not behind it */
function reach(f, W, S, Du, y0, step, first, lo, hi) {
  const meets = (a, z) => lo < z && hi > a; let d = 0;
  if (f.porch) { const [, , , , p = first, q = S.lv - 1] = f.porch; for (let i = p; i <= q; i++) { const v = y0 + (i - first) * step; if (meets(v - .1, v + 1.08)) d = Math.min(.85, Math.max(.06, Du - .04)); } }
  if (f.gallery && meets(y0 - .1, y0 + 1)) d = Math.max(d, Math.min(1.15, Du - .04));
  return d;
}
/** shapes that the picture of Hamilton Road shows. boxes [first floor, last floor]: windows as boxes of blue glass before the wall; cage: thin iron bars before the first floor and a rail before the others; sills: a slab at each floor;
 *  hoods: a stiff cloth over each window; strip [from, to, glass]: one tall window over all floors; room: a small room on the roof; tiles [light, dark]: narrow tiles in two colours on the ground floor */
function hamilton(F, W, S, Du, y0, step, h, first, n, at) {
  const { b, lod, lv } = S, f = b.real.face, q = W / b.real.w, bw = W / n, fr = m(L.METAL, f.frame ?? 0xd9d4c8), floors = (a, z) => Array.from({ length: Math.max(0, z - a + 1) }, (_, i) => [a + i, y0 + (a + i - first) * step]);
  if (f.boxes && Du > .12) for (const [i, v] of floors(...f.boxes)) for (let k = 0; k < n; k++) { const mid = (k + .5) * bw, w = Math.min(bw * .52, 1.2), d = Math.min(.5, Du - .02), y = v + .6, t = v + step - .4; F.box(mid - w / 2, mid + w / 2, y, t, 0, d, fr, 'b', 1); F.wall(mid - w / 2 + .08, mid + w / 2 - .08, y + .1, t - .1, d + .012, m(L.OFFICE, f.glass, at(k, i + 7) < .3 ? atNight(.4, 4) : 0), .95, 1, [1, 2]); }
  if (f.sills) { const d = Math.min(.42, Du); for (const [, v] of floors(first, lv - 1)) F.box(0, W, v + step - .42, v + step - .3, 0, d, m(L.PLASTER, dark(f.wall, .9)), 'b', 1); }
  if (f.hoods != null && Du > .12) for (const [, v] of floors(first + 1, lv - 1)) for (let k = 0; k < n; k++) { const mid = (k + .5) * bw, w = Math.min(bw * .62, 2.1) / 2 + .12; F.box(mid - w, mid + w, v + step - .58, v + step - .22, 0, Math.min(.55, Du - .02), m(L.CLOTH, f.hoods), 'b', 1); }
  if (f.strip) { const [a, z, c] = f.strip, u0 = a * q, u1 = z * q, v0 = y0 + .5, v1 = h - 1.1; F.wall(u0, u1, v0, v1, .03, m(L.OFFICE, c, atNight(.3, 4)), .95, 1, [2, Math.round((v1 - v0) / 1.6)]); if (lod < 2) for (const u of [u0 - .08, (u0 + u1) / 2 - .03, u1]) F.box(u, u + .08, v0, v1, .02, Math.min(.1, Math.max(.05, Du)), fr, 'btu'); F.box(u0 - .08, u1 + .08, v0 - .1, v0, 0, Math.min(.16, Math.max(.05, Du)), fr, 'b'); }
  if (f.room != null) { F.box(W * .5, W * .5 + 2.3, h, h + 2.3, -2.9, -.35, m(L.PLASTER, f.room), 'u', 1, .9); F.wall(W * .5 + .7, W * .5 + 1.6, h + .9, h + 1.8, -.34, m(L.OFFICE, 0x3c4648), .9); }
  if (f.cage != null && Du > .2) { const d = Math.min(.9, Du - .04), c = m(L.METAL, f.cage), slab = m(L.CONCRETE, dark(f.wall, .78));
    for (const [i, v] of floors(first, lv - 1)) { const t = i === first ? v + step - .1 : v + 1.05; F.box(0, W, v - .1, v + .1, 0, d, slab, 'b', 1); if (lod > 1) { F.m.hush(() => F.wall(0, W, v + .1, v + 1, d - .02, c, .7)); continue; }
      F.m.fine(() => { for (const y of i === first ? [v + .95, v + 1.9, t - .04] : [v + .55, t - .04]) F.box(0, W, y, y + .04, d - .05, d - .01, c, ''); for (let u = .02; u < W; u += i === first ? .46 : lod ? .5 : .2) F.box(u, u + .03, v + .1, t, d - .045, d - .015, c, 'btu'); }); } }
  if (f.hang && Du > .5) garlands(F, W, 3.2, Math.min(.75, Du - .1), b.id, lod);
  if (f.tiles) for (const [a, z] of [[0, b.real.shops[0].u[0] * q], [b.real.shops[0].u[1] * q, W]]) striped(F, a, z, 3.4, f.tiles, lod, b.id);
}
/** the short side of a corner house: the bars of its front (face.cage) go on close to the wall, dark doors behind them, a shutter below. Only 9 cm deep: no room is kept there */
function around(F, W, h, S, step, k) {
  const { b, lod } = S, f = b.real.face, y0 = b.real.ground ?? 3.7, up = (h - y0) / (S.lv - 1), c = m(L.METAL, f.cage), door = m(L.WOOD, 0x4f3a2c); F.wall(.35, W - .35, .15, 2.75, .02, m(L.SHUTTER ?? L.SHEET, 0x8a8276), .9, .8); F.box(.1, W - .1, 2.95, 3.55, 0, .07, m(L.PANEL, 0x6f6656), 'b', 1);
  for (let i = 0; i < S.lv - 1; i++) { const v = y0 + i * up; F.box(0, W, v - .1, v + .1, 0, .09, m(L.CONCRETE, dark(f.wall, .78)), 'b', 1); for (const u of [W * .27, W * .73]) F.wall(u - .5, u + .5, v + .12, v + 2.2, .02, door, .85, .7); if (lod) { F.m.hush(() => F.wall(0, W, v + .1, v + 1, .06, c, .6)); continue; }
    F.m.fine(() => { const t = i ? v + 1.05 : v + up - .1; for (const y of i ? [v + .55, t - .04] : [v + .95, v + 1.9, t - .04]) F.box(0, W, y, y + .04, .05, .09, c, 'b'); for (let u = .02; u < W; u += i ? .2 : .46) F.box(u, u + .03, v + .1, t, .055, .085, c, 'btu'); }); }
}
/** paper garlands, ribbons and hearts in strong colours that hang close together under the first floor of the wedding shop (picture of August 2026) */
function garlands(F, W, top, d, id, lod) { const R = dice(id + 'hang'), C = [0xd0287c, 0xe8c11f, 0xf0ece0, 0xc21f34, 0x2f9fc0, 0xe06a9a, 0xd9782a], step = lod ? .6 : .2; F.m.hush(() => { for (let u = .12; u < W - .25; u += step) { if (R.is(.06)) continue; const w = step * R.in(.7, 1.05), l = R.in(.8, 1.75), c = m(L.CLOTH, R.of(C)); F.wall(u, u + w, top - l, top, d + R.in(-.1, .06), c, 1, .85); if (!lod && R.is(.1)) { const r = R.in(.2, .32), y = top - R.in(.5, 1.2); F.box(u - .08, u + 2 * r - .08, y - r, y + r, d + .05, d + .1, m(L.CLOTH, R.of(C)), 'b'); F.box(u + .02, u + 2 * r - .18, y - r + .1, y + r - .1, d + .1, d + .13, m(L.CLOTH, 0xf0ece0), 'b'); } } }); }
/** the last floor of an old house in bare brick, with dark windows (front and side alike) */
function topBrick(F, a, z, h, S) {
  const { b, lod, lv } = S, f = b.real.face, v = h - .75 - (h - 3.7) / (lv - 1), n = Math.max(1, Math.round((z - a) / 2.8)), w = (z - a) / n, fr = m(L.WOOD, f.frame); F.wall(a, z, v + .1, h - .75, .014, m(L.BRICK, f.bricked), 1, .85);
  for (let i = 0; i < n; i++) { const c = a + (i + .5) * w, r = Math.min(.95, w * .36); F.wall(c - r, c + r, v + .75, h - 1, .03, m(L.OFFICE, f.glass, chance(c, 3, h) < .3 ? atNight(.4, 4) : 0), .9, 1, [2, 1]); if (lod < 2) F.m.fine(() => { for (const u of [c - r, c - .03, c + r - .06]) F.box(u, u + .06, v + .75, h - 1, .02, .07, fr, 'btu'); F.box(c - r - .1, c + r + .1, v + .65, v + .75, 0, .09, fr, 'b'); }); }
}
/** shapes that the photos of Tyre Bazaar show. rings [from, to]: tyres and rims that hang in a row before a shop; chequer [dark, light]: tiles like a chess board up the whole front; blank: so many floors without windows; low: old bare brick up to the first floor; minarets [places]: small ones on the canopy of a mosque */
function tyre(F, W, S, Du, y0, h) {
  const { b, lod } = S, f = b.real.face, q = W / b.real.w;
  if (f.gold != null) { const g = m(L.METAL, f.gold, atNight(.5)); for (const [w, v, t] of [[1.5, .25, .55], [1.1, .8, .4], [.45, 1.2, .75]]) F.box(W / 2 - w, W / 2 + w, h + v, h + v + t, -.45, -.36, g, ''); if (lod < 2) for (const u of [-1.2, 1.2]) F.bar([W / 2 + u, h, -.4], [W / 2 + u, h + .3, -.4], .04, g); } // the gold ornament on the roof
  if (f.minarets && Du > .3 && lod < 2) for (const u0 of f.minarets) { const u = u0 * q, d = Math.min(.8, Du - .1), c = m(L.PLASTER, 0xd9d8cf), g = m(L.PLASTER, 0x4f8a72), P = (r, v0, v1, k) => F.box(u - r, u + r, v0, v1, d - r * 2, d, k, ''); P(.34, y0 + .1, y0 + .3, c); P(.2, y0 + .3, y0 + 1.5, c); P(.3, y0 + 1.5, y0 + 1.62, g); P(.16, y0 + 1.62, y0 + 2.2, c); P(.22, y0 + 2.2, y0 + 2.3, g); P(.15, y0 + 2.3, y0 + 2.52, g); P(.07, y0 + 2.52, y0 + 2.75, g); } // two small minarets on the canopy of a mosque
  if (f.low != null) F.wall(0, W, 0, 3.2, .012, m(L.STAIN, f.low), .8, .62); // the bare old wall below
  if (f.bricked != null) topBrick(F, 0, W, h, S);
  if (f.chequer) { const [c, p] = f.chequer.map(k => m(L.TILE, k)), n = Math.round(W / .32), a = W / n, k = Math.round((h - y0 - .3) / .32), t = (h - y0 - .3) / k; if (lod) F.wall(0, W, y0, h - .3, .012, m(L.TILE, dark(f.chequer[1], .84)), 1, .95); else F.m.fine(() => { F.wall(0, W, y0, h - .3, .012, p, 1, .95); for (let i = 0; i < k; i++) for (let j = i % 2; j < n; j += 2) F.wall(j * a, (j + 1) * a, y0 + i * t, y0 + (i + 1) * t, .018, c); }); }
  if (f.rings && Du > .3 && lod < 2) { const R = dice(b.id + 'rings'), C = [0x1d1d1f, 0x1d1d1f, 0x262628, 0x8a7340, 0x6e3c34, 0x3a4a5a, 0x8f8778], d = Math.min(1.05, Du - .12); F.m.fine(() => { for (const [a, z] of f.rings) for (let u = a * q + .35; u < z * q - .3; u += R.in(.5, .85)) { if (R.is(.12)) continue;
    const r = R.in(.26, .34), y = 2.95 - r - R.in(0, .3), n = lod ? 6 : 12, w = R.in(.045, .08), k = R.in(1, 2.4) | 0, turn = R.in(-.35, .35); F.bar([u, y + r, d], [u, 3.1, d], .012, m(L.METAL, 0x2a2a2c));
    for (let j = 0; j <= k; j++) { const c = m(L.CLOTH, R.of(C)), P = i => { const g = i / n * Math.PI * 2; return [u + Math.cos(g) * r * Math.cos(turn), y + Math.sin(g) * r, d - j * .1 + Math.cos(g) * r * Math.sin(turn)]; }; for (let i = 0; i < n; i++) F.bar(P(i), P(i + 1), w, c); } } }); }
}
/** a wall of narrow tiles in two colours */
function striped(F, a, z, top, [light, deep, pale = light], lod, id) {
  if (z - a < .1) return; F.wall(a, z, .06, top, .014, m(L.PLASTER, light), .95, .9); const R = dice(id + 'tiles' + a.toFixed(1)), k = [m(L.PLASTER, deep), m(L.PLASTER, dark(deep, 1.3)), m(L.PLASTER, pale)]; if (lod) return;
  F.m.fine(() => { for (let v = .1; v < top - .07; v += .07) for (let u = a + R.in(0, .2); u < z - .05;) { const w = R.in(.13, .3); F.wall(u, Math.min(z, u + w), v, v + .066, .018, R.of(k), .95); u += w + R.in(.01, .28); } });
}
/** the front of Abdullah Tower at the end of Tyre Bazaar: dark bands with a strip of panes on the left, framed windows, a dark ribbon of four lines that climbs over the front, glass shelves over a red edge */
function markaz(F, W, S, Du, h, at) {
  const { b, lod } = S, f = b.real.face, q = W / b.real.w, K = m(L.PANEL, f.markaz), white = m(L.PANEL, f.frame), glass = (i, k = 0) => m(L.OFFICE, f.glass, at(i, k) < .3 ? atNight(.4, 4) : 0);
  F.wall(0, 2.15 * q, 3.7, h, .02, K); for (const [a, z] of [[.42, .56], [1.62, 1.74]]) F.wall(a * q, z * q, 3.7, h, .03, m(L.PANEL, f.wall)); F.wall(.72 * q, 1.46 * q, 4.1, h - .5, .035, glass(1), 1, 1, [1, 10]);
  if (lod < 2) F.m.fine(() => { for (const u of [.68, 1.46]) F.box(u * q, u * q + .05, 4.1, h - .5, .02, .07, white, 'btu'); for (let v = 4.1; v < h - .4; v += 1.18) F.box(.68 * q, 1.5 * q, v, v + .05, .02, .07, white, 'b'); });
  const win = ([u, v, w, t, frame = .14], i) => { u *= q; w *= q; F.wall(u - frame, u + w + frame, v - frame, v + t + frame, .025, K); F.wall(u, u + w, v, v + t, .035, glass(i, 2), 1, 1, [Math.max(1, Math.round(w / .6)), 1]); if (lod || w < .8) return; F.m.fine(() => { for (let x = u; x < u + w + .02; x += w / Math.max(2, Math.round(w / .6))) F.box(x - .02, x + .02, v, v + t, .03, .06, white, 'btu'); F.box(u, u + w, v + t * .66, v + t * .66 + .04, .03, .06, white, 'b'); }); };
  [[2.75, 6.25, 1.85, 1.5], [2.75, 8.75, 1.85, 1.5], [2.75, 11.25, 1.85, 1.5], [2.75, 13.75, 1.85, 1.5], [6.25, 10.5, 1.15, 1.5], [6.25, 13.3, 1.15, 1.5], [8.15, 6.45, 2.2, 1.45], [8.6, 8.85, 1.8, 1.45], [9.05, 11.3, .85, 1.2], [10.15, 11.75, .36, .4, .05], [9.05, 13.75, .95, 1.3], [10.2, 14.2, .34, .4, .05], [6.1, 8.75, .42, .42, .04], [6.75, 8.75, .42, .42, .04], [6.1, 7.95, .42, .42, .04], [6.75, 7.95, .42, .42, .04]].forEach(win);
  for (const [a, z] of [[6.02, 6.11], [7.54, 7.63]]) F.wall(a * q, z * q, 10.4, 15, .024, K);
  for (let k = 0; k < 4; k++) { const o = k * .24, t = .14, a = (7.45 - o * .3) * q, z = (8.62 - o * .8) * q; F.wall(4.35 * q, a + t, 6.02 + o, 6.02 + o + t, .045, K); F.wall(z, W, 12.7 + o, 12.7 + o + t, .045, K); F.m.face([[a, 6.02 + o], [a + t, 6.02 + o], [z + t, 12.7 + o + t], [z, 12.7 + o + t]].map(([u, v]) => F.at(u, v, .046)), [[0, 0], [1, 0], [1, 1], [0, 1]], K.c, 1, K.l); }
  F.wall(2.4 * q, W - .15, 3.85, 4.85, .03, m(L.OFFICE, 0x2f3f3a, atNight(.5, 4)), .95, 1, [6, 1]); if (lod < 2) F.m.fine(() => { for (const v of [4.15, 4.5]) F.box(2.4 * q, W - .15, v, v + .04, .03, .07, white, 'b'); for (let u = 2.4 * q; u < W; u += (W - 2.4 * q) / 3 - .06) F.box(u, u + .22, 3.75, 4.95, .02, .1, m(L.PANEL, f.wall), 'bu'); });
  F.box(2.2 * q, W, 3.5, 3.72, 0, Math.min(.6, Math.max(.05, Du - .02)), m(L.PANEL, 0x9a3236), '', 1);
}
/** the boards of the entry on its front */
export function hung(F, W, S, Du, board, before = () => 0) {
  const { b, lod } = S, G = S.c.signs, k_ = W / b.real.w; for (const [key, o] of boardsOf(b.real)) { if (key[0] !== 'b' || o.side) continue; const id = G.shops[b.id + '/' + key]; if (id == null) continue; const rect = G.rects[id], form = formOf(o), w = Math.min(o.w, W - .1), hh = w / FORM[form], u = Math.min(W - w - .04, Math.max(.04, o.u * k_)), v = o.v, c = parseInt(o.ground.slice(1), 16);
    if (o.out && Du > .5) { const w_ = Math.min(w, Du - .12), t = w_ / FORM[form], y = v + hh - t, B = F.sub(Math.max(.1, u), y, .1, Math.PI / 2);
      if (form === 'disc') { disc(F.sub(Math.max(w_ / 2 + .05, u + w_ / 2), y + t / 2, Math.min(.3, Du - .1)), w_ / 2, rect, c, lod); continue; }
      B.box(0, w_, 0, t, 0, .16, m(L.METAL, dark(c, .8)), 'fb', 1); B.sign(0, w_, 0, t, .165, rect, 95); B.sign(0, w_, 0, t, -.004, rect, 95, true); continue; }
    if (form === 'disc') { disc(F.sub(u + w / 2, v + hh / 2, .12), w / 2, rect, c, lod); continue; }
    if (o.free || Du < .1) F.sign(u, u + w, v, v + hh, lod ? .07 : .05, rect, 70); else { const d = Math.max(Math.min(.1, Du - .05), before(v, v + hh)); board(F, u, u + w, v, v + hh, d, Math.min(d + .14, Du), id, S, 80); } }
}
function disc(F, r, rect, c, lod) { const n = lod ? 10 : 20, p = i => { const a = i / n * 2 * Math.PI; return F.at(Math.cos(a) * r, Math.sin(a) * r, 0); }, o = F.at(0, 0, 0); for (let i = 0; i < n; i++) F.m.face([o, p(i), p(i + 1)], [[0, 0], [.2, 0], [.2, .2]], c, 1, L.PANEL, atNight(.4, 4)); const q = r * .7; F.sign(-q, q, -q, q, lod ? .05 : .02, rect, 90); }

/** an entry without a house: the wall of a yard, with its gate, painted words or a hedge */
export function yardWall(F, e, S) {
  const { b, lod } = S, f = b.real.face, W = e.len, c = m(SKIN[f.skin] ?? L.PLASTER, f.wall), H = 2.1, g0 = f.gate != null ? W * .35 : W, g1 = Math.min(W, g0 + 3.2);
  const iron = f.fence != null; if (iron) { const k = m(L.METAL, f.fence); F.box(0, W, -1, .55, -.22, 0, c, '', 1, .65); if (lod) F.m.hush(() => F.wall(0, W, .55, 1.75, -.1, k, .5)); else F.m.fine(() => { for (let u = .06; u < W; u += .24) F.box(u, u + .035, .55, 1.8, -.12, -.085, k, 'btu'); }); for (const v of [.72, 1.62]) F.box(0, W, v, v + .05, -.13, -.07, k, 'b'); } // an iron fence on a low wall
  else if (f.skin === 'sheet') { const n = Math.max(1, Math.round(W / 1.1)), t = W / n; for (let i = 0; i < n; i++) { const c0 = chance(e.a[0] + i, 3, i * 2), y = H - .12 + c0 * .3; F.box(i * t, (i + 1) * t - .01, -.6, y, -.05, 0, m(L.SHEET, c0 < .3 ? 0x8a5238 : dark(f.wall, .8 + c0 * .25)), '', 1, .7); } if (!lod) for (let i = 0; i <= n; i += 3) F.bar([Math.min(W, i * t), -.4, -.09], [Math.min(W, i * t), H + .35, -.09], .04, m(L.METAL, 0x6a6460)); } // old corrugated sheets, some of them all rust
  else for (const [a, z] of [[0, g0], [g1, W]]) if (z - a > .2) { const thin = f.skin === 'brick'; F.box(a, z, -1, H, -.2, 0, c, thin ? 'f' : '', 1, .65); if (thin) F.wall(a, z, -1, H, 0, c, 1, .65, [Math.max(1, Math.round((z - a) / .84)), 3.7]); /* small old bricks, 7 cm high */ F.box(a, z, H, H + .1, -.26, .05, m(L.STONE, 0xb0a695), '', 1); }
  if (f.gate != null) { F.box(g0, g1, .06, H + .3, -.12, -.05, m(L.SHEET, f.gate), '', 1, .7); for (const u of [g0 - .3, g1]) F.box(Math.max(0, u), Math.min(W, u + .3), -1, H + .45, -.24, .04, c, '', 1, .65); }
  if (f.hedge) P.leafy && F.m.fine(() => { const R = S.R; for (let u = .5; u < W - .4; u += lod ? 1.5 : .62) P.leafy(F, u, H - (iron ? .9 : 0) + R.in(-.1, .35), (iron ? -.9 : -.35) + R.in(-.1, .1), R.in(.4, .62), R, R.is(.08) ? 0xd9803a : 0x40702f); });
  if (f.wood) { // a dark wood in the yard behind the wall, two rows deep: thickets that the page draws with the trees. f.wood = its height
    const R = dice(b.id + 'wood'), deep = Math.max(...b.poly.map(([x, z]) => (e.a[0] - x) * e.nx + (e.a[1] - z) * e.nz));
    for (const [d, r0, step, up] of [[2.4, 1.8, 3.4, 1], [6.4, 2.7, 5.2, 1.3]]) if (deep > d + r0) for (let u = Math.min(step * .55, W / 2); u < W - .8; u += step) { const h = f.wood * up * R.in(.7, 1.12), r = r0 * R.in(.86, 1), [x, y, z] = F.at(u + R.in(-.4, .4), .9, -d); F.m.plant(3, x, y, z, r * 1.5, h - 1.2, r, -Math.atan2(F.rz, F.rx) + (R.is(.5) ? Math.PI : 0), R() * .7); }
  }
  hung(F, W, S, 0, null);
}
