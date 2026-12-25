// The peach education office with the round front, north 2410, left. Outline from OpenStreetMap, shape from street pictures of August 2026.
import { L, mat, night, lit, ribbon, shelf, arc, windows, WHITE } from './parts.js';
const PEACH = mat(L.STAIN, 0xe8a176), SMOOTH = mat(L.PLASTER, 0xe8a176), SLATE = mat(L.PLASTER, 0x4f6069), BAND = mat(L.PLASTER, 0x5d6c72), RAIL = mat(L.METAL, 0xe8e2d2), RED = mat(L.PLASTER, 0xb5442f), DARK = mat(L.METAL, 0x241c1a), GREEN = mat(L.METAL, 0x24523c);
const FR = -1.6, H1 = 5.0, C = 9.5, R = 7; // wall line, first roof, middle and radius of the round part
/** the small arched hoods over blind windows */
function hoods(G, u0, u1, lod) { const n = Math.round((u1 - u0) / 1.9), w = (u1 - u0) / n; for (let i = 0; i < n; i++) { const c = u0 + (i + .5) * w; if (!lod) { G.face([[c - .62, 1.75, .06], [c + .62, 1.75, .06], [c + .42, 2.12, .1], [c, 2.24, .1], [c - .42, 2.12, .1]], SLATE); G.fine(() => { G.box(c - .5, c + .5, 2.75, 2.86, 0, .1, RED, 'b'); G.wall(c - .5, c + .5, 2.86, 3.25, .02, DARK); }); G.face([[c - .85, 3.72, .05], [c + .85, 3.72, .05], [c + .6, 4.05, .2], [c, 4.18, .22], [c - .6, 4.05, .2]], SLATE); } } G.box(u0, u1, 4.2, 4.5, 0, .16, lod ? SMOOTH : RED, 'blr'); }
function build(F, lod) {
  const u0 = -21.3, u1 = 21.3, back = -51; F.box(u0, u1, 0, H1, back, FR, PEACH, 'u', 1, .78); if (lod < 2) { F.box(u0, u1, 0, .95, FR - .05, FR + .06, BAND, 'bu', 1, .7); F.box(u0, u1, H1, H1 + .28, FR - .4, FR + .3, SMOOTH, 'b'); }
  const G = F.sub(0, 0, FR); if (lod < 2) { hoods(G, -14.6, C - R - .6, lod); hoods(G, C + R + .6, u1 - .4, lod); }
  // set back upper floor, then the round part in front of it
  F.box(-9, u1 - 2, H1, 8.6, back + 8, FR - 4.6, SMOOTH, 'u'); if (lod < 2) { F.box(-9.3, u1 - 1.7, 8.6, 8.9, back + 7.7, FR - 4.2, SLATE, 'u'); windows(F, -8, C - R - 1, 5.9, 7.7, FR - 4.57, 4, mat(L.WINDOW, 0xffffff), { sill: SMOOTH }); }
  const n = lod > 1 ? 5 : lod ? 8 : 16, base = arc(C, FR - 4.6, R - .4, 160, 20, n), balc = arc(C, FR - 4.6, R + 1.15, 156, 24, n), drum = arc(C, FR - 5.6, R - 1.2, 172, 8, n), eave = arc(C, FR - 5.6, R - .1, 170, 10, n);
  ribbon(F, base, 0, H1 + .2, lod ? SMOOTH : PEACH); ribbon(F, drum, H1, 9.2, SMOOTH, .9); shelf(F, drum, FR - 10, 9.2, SLATE); if (lod > 1) { ribbon(F, balc, H1, H1 + 1, RAIL); return; }
  ribbon(F, base.map(([u, d]) => [u, d + .06]), 0, .95, BAND); ribbon(F, balc, H1 - .05, H1 + .22, SMOOTH); shelf(F, balc, FR - 5, H1 + .22, mat(L.TILE, 0xb9a48e)); shelf(F, balc, FR - 5, H1 - .05, SMOOTH, true);
  ribbon(F, eave, 8.1, 8.35, SLATE); shelf(F, eave, FR - 8, 8.35, SLATE); shelf(F, eave, FR - 8, 8.1, SMOOTH, true); ribbon(F, drum.map(([u, d]) => [u, d + .04]), 6.0, 7.4, i => i % 3 === 1 ? mat(L.WINDOW, 0xffffff, lit(i, 3, .5)) : null); ribbon(F, drum.map(([u, d]) => [u, d + .05]), 8.6, 8.95, i => i % 2 ? DARK : SLATE);
  // railing of the balcony and its pale posts
  if (!lod) { ribbon(F, balc, H1 + 1.12, H1 + 1.2, RAIL); F.fine(() => F.plain(() => balc.forEach(([u, d], i) => { F.box(u - .03, u + .03, H1 + .22, H1 + 1.2, d - .03, d + .03, RAIL, 'u'); if (balc[i + 1]) for (let k = 1; k < 4; k++) { const [a, b] = balc[i + 1], t = k / 4; F.box(u + (a - u) * t - .012, u + (a - u) * t + .012, H1 + .22, H1 + 1.15, d + (b - d) * t - .012, d + (b - d) * t + .012, RAIL, 'tu'); } }))); } else ribbon(F, balc, H1 + .3, H1 + 1.15, mat(L.METAL, 0xc9b9a0));
  for (const i of [2, Math.floor(n / 2) - 2, Math.ceil(n / 2) + 2, n - 2]) { const [u, d] = balc[i]; if (!lod) F.tube(u, d - .15, H1 + .22, 8.12, .07, .07, 6, RAIL, false); }
  // the way in: two dark pillars, red capitals, a green arched door
  const fd = FR + R - 5; for (const s of [-1, 1]) { F.tube(C + s * 2.5, fd + .55, .5, 4.35, .36, .33, lod ? 6 : 12, SLATE, false); F.box(C + s * 2.5 - .5, C + s * 2.5 + .5, 0, .5, fd + .05, fd + 1.05, BAND, 'u'); F.box(C + s * 2.5 - .5, C + s * 2.5 + .5, 4.35, 4.95, fd + .05, fd + 1.05, RED, 'u'); }
  const door = Array.from({ length: 9 }, (_, i) => { const k = i / 8 * 2 - 1; return [C - k * 1.7, 2.7 + 1.35 * Math.sqrt(1 - k * k), fd + .03]; }); F.face([[C - 1.7, 0, fd + .03], [C + 1.7, 0, fd + .03], ...door], DARK); F.board('name', C - 1.95, 4.0, 3.9, fd + .1, 40); if (!lod) F.fine(() => { for (let i = -3; i <= 3; i++) F.box(C + i * .5 - .03, C + i * .5 + .03, 0, 2.7, fd + .04, fd + .09, GREEN, 'btu'); });
  // low round turret on the south corner, with a brick crown
  F.tube(-18.6, FR - 2.3, 0, 6.2, 2.3, 2.2, lod ? 8 : 16, PEACH, false, .8, 1); F.tube(-18.6, FR - 2.3, 6.2, 8.3, 2.42, 2.42, lod ? 8 : 16, mat(L.BRICK, 0xd89a74)); if (!lod) { F.tube(-18.6, FR - 2.3, 6.9, 7.5, 2.45, 2.45, 16, mat(L.JALI, 0x6b4a3a), false); F.tube(-18.6, FR - 2.3, 6.05, 6.25, 2.6, 2.6, 16, SLATE); F.tube(-18.6, FR - 2.3, 5.2, 5.75, 2.3, 2.3, 16, SLATE, false); }
  F.box(-15.8, -11.6, 0, 3.5, FR - .5, FR + .35, mat(L.PLASTER, 0xb9c4c2), 'bu'); F.wall(-15.4, -12, .1, 2.3, FR + .37, mat(L.SHUTTER, 0xaeb6b2)); F.board('water', -15.6, 2.45, 3.9, FR + .35, 30);
  if (!lod) { F.bar([-2, H1, FR - 6], [-2, H1 + 5.4, FR - 6], .05, RAIL); F.face([[-2, H1 + 4.3, FR - 6], [-.4, H1 + 4.2, FR - 6], [-.4, H1 + 5.2, FR - 6], [-2, H1 + 5.3, FR - 6]], mat(L.CLOTH, 0x1f6b3f)); F.face([[-.4, H1 + 4.2, FR - 6], [-2, H1 + 4.3, FR - 6], [-2, H1 + 5.3, FR - 6], [-.4, H1 + 5.2, FR - 6]], mat(L.CLOTH, 0x1f6b3f)); }
}
export default {
  id: 'educationOffice', at: { x: 24.4, z: -1009.5, heading: 83.3 }, size: [44, 53.3, 10.6],
  signs: { name: { en: 'District Education Office', ur: 'محکمہ تعلیم راولپنڈی', bg: '#7d2a22', fg: '#fff3da', c2: '#fff3da', shape: 4 }, water: { en: 'Water Filtration Plant', ur: 'صاف پانی', bg: '#dfe8e6', fg: '#1f6b4a', c2: '#1f6b4a', shape: 4 } },
  near(F) { build(F.sub(0, 0, -2.1), 0); }, middle(F) { build(F.sub(0, 0, -2.1), 1); }, far(F) { build(F.sub(0, 0, -2.1), 2); },
  lights: [{ u: C, v: 0, d: 1.6, colour: 0xffd09a, power: 1, radius: 9 }, { u: -6, v: 0, d: 1, colour: 0xffd09a, power: .6, radius: 8 }, { u: -14, v: 0, d: 1, colour: 0xeaf4ff, power: .6, radius: 6 }],
};
