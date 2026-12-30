// The sharbat cart on Murree Road at north 2181 m, left: a painted front, a big clear jar with a pink drink, a yellow bucket, a boy who pours.
// Look: street view of July 2026 at 2180 m. The picture and the words on the front are our own drawing. Use it only where a picture shows such a cart.
import { L, mat, night } from '../../city/placekit.js';
const P = (l, c, g) => mat(l, c, g), WOOD = P(L.WOOD, 0x6d4d33), RED = P(L.CLOTH, 0xb32a30), GREEN = P(L.PANEL, 0x2f8a46), PINK = P(L.PANEL, 0xd6569c, night(.12, 1)), CLEAR = P(L.PANEL, 0xe6d3dc), YELLOW = P(L.PANEL, 0xeac04a), RIM = P(L.PANEL, 0xc3303a), DARK = P(L.METAL, 0x2b2b2c), STEEL = P(L.METAL, 0xb4b8ba);
/** a glass of sharbat, painted flat on the front: wider at the top */
const glass = (F, u, v, w, h, c) => { F.face([[u - w * .34, v, .012], [u + w * .34, v, .012], [u + w * .5, v + h, .012], [u - w * .5, v + h, .012]], P(L.PANEL, c)); F.face([[u - w * .5, v + h * .94, .016], [u + w * .5, v + h * .94, .016], [u + w * .5, v + h, .016], [u - w * .5, v + h, .016]], P(L.PANEL, 0xf2e6ea)); };
function cart(F0, lod) {
  const F = F0.sub(0, 0, -.12, 0);
  F.box(-1.1, 1.1, .28, .98, -1, 0, GREEN, ''); F.box(-1.16, 1.16, .98, 1.03, -1.05, .05, RED, ''); F.box(-1.16, 1.16, .86, .98, 0, .03, RED, 'b'); if (lod > 1) { F.box(-.2, .22, 1.03, 1.62, -.62, -.2, PINK, 'b'); return; }
  F.board('sharbat', -.62, .34, 1.36, .02, 60); glass(F, -.88, .34, .3, .48, 0xd98fc0); glass(F, .9, .46, .24, .38, 0x7a1f2c);
  for (const u of [-.74, .74]) for (const d of [-.94, -.06]) F.tube(u, d, .02, .3, .035, .035, 5, DARK, true); for (const u of [-.72, .72]) { const n = lod ? 8 : 14; for (let i = 0; i < n; i++) { const a = i / n * 6.283, b = (i + 1) / n * 6.283; F.bar([u, .26 + Math.sin(a) * .24, -.5 + Math.cos(a) * .24], [u, .26 + Math.sin(b) * .24, -.5 + Math.cos(b) * .24], .035, DARK); } }
  const n = lod ? 8 : 16; F.tube(.02, -.42, 1.03, 1.44, .2, .215, n, PINK, true); F.tube(.02, -.42, 1.44, 1.66, .215, .222, n, CLEAR, false); F.tube(.02, -.42, 1.66, 1.69, .23, .23, n, RIM, true); F.tube(.56, -.4, 1.03, 1.3, .13, .18, n, YELLOW, true); F.tube(.56, -.4, 1.29, 1.32, .19, .19, n, P(L.PANEL, 0xf2d679), true);
  F.box(-.98, -.42, 1.03, 1.13, -.72, -.28, RIM, 'b'); if (lod) return; for (let i = 0; i < 6; i++) F.tube(-.88 + (i % 3) * .18, -.6 + (i / 3 | 0) * .18, 1.13, 1.26, .032, .045, 7, STEEL, true); F.box(.82, 1.06, 1.03, 1.1, -.8, -.5, P(L.CLOTH, 0x51607a), 'b'); F.bar([1.1, .9, -.9], [1.5, .95, -.9], .025, WOOD); F.bar([1.1, .9, -.1], [1.5, .95, -.1], .025, WOOD);
}
const forms = { near: F => cart(F, 0), middle: F => cart(F, 1), far: F => cart(F, 2) };
export default [{ id: 'sharbatCart', at: { x: 52.2, z: -756.4, heading: 85.1 }, size: [3, 1.2, 1.8], signs: { sharbat: { en: '', ur: 'شربت بادام', bg: '#2f8a46', fg: '#ffffff', c2: '#f0c83a', shape: 2.7 } }, ...forms, solid: [{ box: [-1.2, 1.52, -1.06, .06], y0: 0, y1: 1.72 }], people: [{ kind: 'youth', pose: 'serve', u: -.1, d: -1.4, look: 0 }, { kind: 'man', pose: 'stand', u: -1.75, d: -.4, look: 100 }] }];
