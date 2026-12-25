// The fronts of Bank Road between Murree Road and the food row, on both sides. From the walks of January, May and December 2026.
import { L, mat, night } from '../../city/placekit.js';
import { onBank, shop } from './parts.js';
const P = (l, c, g) => mat(l, c, g), sg = (en, bg, fg = '#ffffff', c2 = fg, ur = '', shape = 4) => ({ en, ur, bg, fg, c2, shape });
const PALE = P(L.PANEL, 0xe6e3dc), GREY = P(L.PANEL, 0x9b9c9e), COAL = P(L.PANEL, 0x34363b), CREAM = P(L.PLASTER, 0xead9b0), WOOD = P(L.WOOD, 0x9a5a34), BRONZE = P(L.OFFICE, 0xb59a78), BLUE = P(L.OFFICE, 0x3f6fe0), STEEL = P(L.METAL, 0x8f9396);
/** two lines of solar panels on a roof frame: seen on most roofs of the street */
const solar = (F, u0, u1, v, d) => { F.face([[u0, v + 1, d], [u1, v + 1, d], [u1, v + 2.3, d - 3], [u0, v + 2.3, d - 3]], P(L.PANEL, 0x232c44)); F.face([[u1, v + .97, d], [u0, v + .97, d], [u0, v + 2.27, d - 3], [u1, v + 2.27, d - 3]], STEEL); for (const u of [u0 + .3, u1 - .3]) { F.bar([u, v, d - .2], [u, v + 1.05, d - .2], .04, STEEL); F.bar([u, v, d - 2.8], [u, v + 2.2, d - 2.8], .04, STEEL); } };
/** the three forms. The bodies stand .65 m back, so that boards and edges stay inside the size */
const three = fn => Object.fromEntries(['near', 'middle', 'far'].map((k, i) => [k, F => fn(F.sub(0, 0, -.65), i)]));
const row = (F, list, lod) => { for (const [u0, u1, h, o] of list) shop(F, u0, u1, h, { ...o, lod }); };
const glow = (list, colour = 0xffe0b0, power = 1) => list.map(u => ({ u, d: 1.6, colour, power, radius: 7 }));

// ---- right side, seen from Murree Road. Fronts look south-west: u grows towards Murree Road
/** the charcoal block with blue glass bands and a cut corner */
function blueGlass(F, lod) {
  const H = 20, W = 12.4; F.box(-W, W, 4.6, H, -24, 0, COAL, 'u', 1, .85); if (lod < 2) row(F, [[-W, -5.6, 4.6, { goods: L.CLOTHES, key: 'cam', band: 0x2a2c31 }], [-5.6, 2, 4.6, { goods: L.GOLD, key: 'ary', band: 0x2a2c31 }], [2, W, 4.6, { goods: L.CLOTHES, key: 'lime', band: 0x1d1e21, kind: 4 }]], lod);
  else F.box(-W, W, 0, 4.6, -24, 0, P(L.PANEL, 0x5a4c40), 'ut'); F.box(-W, W, 0, 4.6, -24, -1.65, COAL, 'utf');
  for (let f = 0; f < 4; f++) { const v = 5.6 + f * 3.55; F.wall(-W + .5, W - .5, v, v + 2, .03, f % 2 ? BLUE : P(L.OFFICE, 0x59606c)); if (!lod) { F.box(-W, W, v + 2.05, v + 2.25, 0, .22, GREY, 'b'); F.fine(() => { for (let i = 1; i < 10; i++) F.box(-W + i * 2.48 - .04, -W + i * 2.48 + .04, v, v + 2, .03, .09, STEEL, 'btu'); }); } }
  const E = F.sub(W, 0, 0, -Math.PI / 2); for (let f = 0; f < 4; f++) { const v = 5.6 + f * 3.55; E.wall(.4, 11.5, v, v + 2, .03, f % 2 ? BLUE : P(L.OFFICE, 0x59606c)); if (!lod) E.box(0, 11.8, v + 2.05, v + 2.25, 0, .05, GREY, 'b'); } E.wall(12.4, 24, 5, H, .02, P(L.PLASTER, 0x8c8d8f)); // the bands run round the corner
  F.box(-3, 3, 5, H + 1.6, -.4, .5, GREY, 'bu'); F.wall(-2.3, 2.3, 5.6, H - 1.6, .52, BLUE); if (!lod) { F.board('mark', -1.6, H - .9, 3.2, .52, 110); solar(F, -11, -1, H, -5); solar(F, 1, 11, H, -5); }
}
const ambridge = { id: 'bankBlueGlass', at: onBank(70.7, 13.75, -90), size: [25, 25.7, 24], signs: { cam: sg('Cambridge', '#23252a'), ary: sg('ARY Jewellers', '#23252a', '#f2e2b8'), lime: sg('Limelight', '#16171a', '#d8f03a'), mark: sg('AJK', '#8e9092', '#c3262e') },
  ...three(blueGlass), lights: glow([-10, -3, 4, 10]) };

/** Singapore Plaza: seven floors, a pale grid with bronze glass, dark entrance hall */
function plaza(F, lod) {
  const H = 24.5, W = 6.9, n = 5; F.box(-W, W, 5.4, H, -26, 0, PALE, 'u', 1, .85); F.box(-W, W, 0, 5.4, -26, -2.4, COAL, 'ut');
  for (let f = 0; f < 5; f++) { const v = 7.4 + f * 3.4; F.wall(-W + .5, W - .5, v, v + 2.1, .02, BRONZE); if (lod < 2) for (let i = 1; i < n; i++) F.box(-W + i * 2.76 - .16, -W + i * 2.76 + .16, v - .2, v + 2.3, 0, .16, PALE, 'b'); }
  if (lod > 1) { F.wall(-W, W, 0, 5.4, 0, P(L.PANEL, 0x6d5c48)); return; }
  F.wall(-W + 3.8, W - 3, 0, 5.2, -2.35, P(L.GROCERY, 0xffffff, night(1, 1))); shop(F, -W, -W + 3.7, 5.2, { goods: L.PHONES, key: 'mi', band: 0xe86a28, lod, kind: 4 }); shop(F, W - 3.6, W, 5.2, { goods: L.PHONES, key: 'faisal', band: 0x8b8d90, lod, kind: 4 });
  F.box(-W, W, 5.2, 7, -.3, .25, P(L.PANEL, 0xa09a90), 'b'); if (!lod) { F.board('name', -2.9, 5.42, 5.8, .25, 90); for (const u of [-W + 3.7, 0, W - 3.9]) F.box(u - .2, u + .2, 0, 5.2, -.5, -.1, PALE, 'tu'); }
}
const singapore = { id: 'singaporePlaza', at: onBank(101, 14.95, -90), size: [14, 26.7, 24.6], signs: { name: sg('Singapore Plaza', '#a09a90', '#f6f2ea'), mi: sg('Mobile Point', '#e86a28'), faisal: sg('Faisal Mobile', '#6f7174') },
  ...three(plaza), lights: glow([-4, 3], 0xfff0d8, 1.1) };

/** Emporium Mobile Plaza (cream, two floors of arches), then the red and dark brand fronts */
function emporium(F, lod) {
  const U = -4.4; // the cream part stands at the Murree Road end
  F.box(4.5, 13, 0, 13.4, -20, lod ? 0 : -1.5, CREAM, 'u', 1, .85);
  if (!lod) { for (const [v, h] of [[5.2, 3.9], [9.1, 3.9]]) { F.arch(4.5, 13, v, v + h, -1.45, 0, { a0: 7, a1: 10.5, spring: 1.6 + v, top: 3.3 + v, seg: 8 }, CREAM); F.wall(5.1, 6.6, v + .9, v + 2.8, .02, P(L.WINDOW, 0xffffff), 1, 1, [1, 1]); F.wall(10.9, 12.4, v + .9, v + 2.8, .02, P(L.WINDOW, 0xffffff), 1, 1, [1, 1]); F.fine(() => { F.box(4.7, 12.8, v + .95, v + 1, .05, .1, P(L.METAL, 0xd9d4c6), ''); }); } F.box(4.5, 13, 13, 13.7, -1.5, .15, CREAM, 'b'); }
  F.box(12.1, 13, 3.6, 13.9, 0, .5, P(L.PANEL, 0xd03a24), 'b'); if (!lod) F.board('tall', 12.15, 5, .8, .5, 110);
  if (lod < 2) row(F, [[4.5, 12.1, 5.2, { goods: L.PHONES, key: 'emp', band: 0xcfc3a4, kind: 4 }], [U - 1.2, 4.5, 5, { goods: L.CLOTHES, key: 'j', band: 0x7e8084 }], [-13, U - 1.2, 5, { goods: L.ROLLS, key: 'malik', band: 0x26282c }]], lod);
  F.box(U - 1.2, 4.5, 5, 9.6, -20, 0, P(L.PANEL, 0xc22a30), 'u'); F.box(-13, U - 1.2, 5, 10.4, -20, 0, COAL, 'u'); F.box(-13, 4.5, 0, 5, -20, -1.65, COAL, 'ut'); if (lod > 1) F.wall(-13, 4.5, 0, 5, 0, COAL); if (!lod) { F.board('jj', -2.2, 6.2, 2.6, .02, 90); solar(F, -12, -6, 10.4, -3); solar(F, 5, 11, 13.6, -5); }
}
const empo = { id: 'emporiumPlaza', at: onBank(122.5, 13.75, -90), size: [26.4, 21.2, 16.6], signs: { emp: sg('Emporium Mobile Plaza', '#b9ab86', '#fffdf4'), tall: sg('EMPORIUM', '#d03a24', '#ffd23f', '#ffd23f', '', .33), j: sg('Almirah', '#7e8084'), malik: sg('Malik Fabric', '#26282c'), jj: sg('J.', '#c22a30', '#ffffff', '#ffffff', '', 2) },
  ...three(emporium), lights: glow([-9, 0, 8]) };

/** the long white row: English schools above, banks below */
function whiteRow(F, lod) {
  const parts = [[-25, -14, 12.6, 'ndure', 0xc3202c, L.SHOES], [-14, -4, 11.4, 'bogan', 0x1f4fa0, L.SHOES], [-4, 7, 14.6, 'islami', 0xe8e6e0, L.MEDS], [7, 25, 17.6, 'js', 0xe8e6e0, L.MEDS]];
  for (const [a, z, h, key, band, goods] of parts) { F.box(a, z, 4.8, h, -18, 0, PALE, 'u', 1, .88); F.box(a, z, 0, 4.8, -18, -1.65, COAL, 'ut'); if (lod > 1) { F.wall(a, z, 0, 4.8, 0, P(L.PANEL, 0x8a8078)); continue; } shop(F, a, z, 4.8, { goods, key, band, lod, kind: 4 });
    for (let v = 6; v + 2 < h; v += 3.2) { F.wall(a + 1, z - 1, v, v + 1.7, .02, P(L.OFFICE, 0x8b98a4)); if (!lod) for (let u = a + 2.6; u < z - 1; u += 2.4) F.box(u - .3, u + .3, v - .1, v + 1.8, 0, .08, PALE, 'b'); } }
  if (lod < 2) { F.box(7.6, 15.4, 9, 13.2, 0, .12, P(L.PANEL, 0xf5f2ec), 'b'); } if (!lod) { F.board('study', 7.9, 11, 7.2, .12, 60); solar(F, 9, 15, 17.6, -4); solar(F, 17, 23, 17.6, -4); }
}
const white = { id: 'bankWhiteRow', at: onBank(174, 13.75, -90), size: [50, 19.2, 20], signs: { ndure: sg('NDURE', '#c3202c'), bogan: sg('Bogan', '#1f4fa0', '#ffd23f'), islami: sg('BankIslami', '#e8e6e0', '#1c3f8a'), js: sg('JS Bank', '#e8e6e0', '#1d4c9c', '#f07a1c'), study: sg('Study in the UK', '#f5f2ec', '#1f3f8f', '#c3202c') },
  ...three(whiteRow), lights: glow([-20, -9, 2, 14], 0xe8f0ff, .9) };

/** the corner by the footbridge: grey panels, the exchange, and the Zarkon Plaza board on the side to Murree Road */
function exchange(F, lod) {
  const W = 12.4; F.box(-W, W, 4.5, 11.6, -12.6, 0, GREY, 'u', 1, .88); F.box(-W, W, 0, 4.6, -12.6, -1.65, COAL, 'ut'); if (lod < 2) row(F, [[-W, -4, 4.5, { goods: L.CLOTHES, key: 'ore', band: 0x3a3c40 }], [-4, 4, 4.5, { goods: L.CLOTHES, key: 'night', band: 0x232428 }], [4, W, 4.5, { goods: L.OFFICE, key: 'riaz', band: 0x2a2c30, kind: 4 }]], lod); else F.wall(-W, W, 0, 4.5, 0, P(L.PANEL, 0x4a4844));
  F.box(6.4, W, 4.6, 11.8, 0, .14, P(L.PANEL, 0x7fc62e), 'b'); F.wall(-11, 5, 7, 9.2, .02, P(L.OFFICE, 0x6f7f8c)); if (!lod) { for (let u = -9; u < 5; u += 2) F.box(u - .06, u + .06, 6.9, 9.3, 0, .08, STEEL, 'b'); F.board('zong', 7, 8.6, 4.8, .14, 90); }
  const E = F.sub(W, 0, 0, -Math.PI / 2); if (lod < 2) { E.box(.4, 12.2, 5.4, 11.2, .02, .4, P(L.PANEL, 0xe9e6de), 'b'); E.box(.2, 12.4, 3.5, 4.5, .02, .3, P(L.PANEL, 0x2a2c30), 'b'); E.box(.2, 12.4, 0, .5, .02, .3, P(L.PANEL, 0x35373b), 'b'); E.plain(() => { for (let i = 0; i < 4; i++) { const u = .5 + i * 2.98; E.wall(u, u + 2.7, .5, 3.5, .03, i === 2 ? P(L.SHUTTER, 0x8a8f90) : P(i & 1 ? L.SHOES : L.CLOTHES, 0xd8d0c4, night(.3, 1))); } }); for (let i = 0; i <= 4; i++) { const u = .2 + i * 2.98; E.box(u, u + .3, .5, 3.5, .02, .26, P(L.PANEL, 0x35373b), 'but'); } } if (!lod) { E.board('zar', .9, 8.5, 10.8, .4, 70); E.board('kon', 3.2, 5.9, 8.6, .4, 70); }
}
const corner2 = { id: 'bankExchange', at: onBank(31.4, 13.75, -90), size: [26, 13.4, 12.2], owns: ['wd1jkiv'], signs: { ore: sg('ORE', '#3a3c40', '#e8483a'), night: sg('Nighties', '#232428'), riaz: sg('Riaz Exchange Company', '#2a2c30'), zong: sg('Zong 4G', '#7fc62e', '#ffffff', '#c2187a'), zar: sg('ZARKON', '#e9e6de', '#c3202c'), kon: sg('PLAZA', '#e9e6de', '#24368a') }, ...three(exchange), lights: glow([-8, 0, 8]) };

// ---- left side. Fronts look north-east: u grows away from Murree Road
/** the corner: white panels, a red band, and the high red flank with the poster of the old station */
function corner(F, lod) {
  F.box(-18, 18, 4.6, 8.8, -13.6, 0, PALE, 'u', 1, .9); F.box(-18, 18, 0, 4.6, -13.6, -1.65, COAL, 'ut'); F.box(-18, 18, 4.5, 5.5, 0, .12, P(L.PANEL, 0xb8202c), 'b');
  if (lod < 2) row(F, [[-18, -5, 4.5, { goods: L.SHOES, key: 'bata', band: 0xb8202c }], [-5, 6.5, 4.5, { goods: L.CLOTHES, key: 'zone', band: 0x2c2e33 }], [6.5, 18, 4.5, { goods: L.CLOTHES, key: 'break', band: 0x17181a }]], lod); else F.wall(-18, 18, 0, 4.5, 0, P(L.PANEL, 0x4a3838));
  // flank to Murree Road: red wall, poster of the railway station of 1881 drawn by us
  F.box(-18, -13, 8.8, 14.6, -13.6, 0, P(L.BRICK, 0xc2513e), 'u'); const E = F.sub(-18, 0, 0, Math.PI / 2); E.plain(() => E.wall(-13.6, 0, 0, 14.6, .02, P(L.PLASTER, 0xc4503f), 1, .95)); if (lod > 1) return; E.board('shoes', -12.9, .9 + 2.2, 5, .03, 60);
  E.box(-13, -.6, 7, 14, .02, .3, P(L.METAL, 0x55524e), 'b'); station(E, -12.9, -.7, 7.1, 13.9, .32);
}
/** Rawalpindi railway station as a flat picture: long arcade, stepped gable in the middle, two small towers, sky and lawn */
function station(F, a, z, v0, v1, d) { F.plain(() => { const w = z - a, h = v1 - v0, X = t => a + w * t, Y = t => v0 + h * t, q = (x0, x1, y0, y1, c, k = 0) => F.wall(X(x0), X(x1), Y(y0), Y(y1), d + k * .008, P(L.PLASTER, c));
  q(0, 1, .55, 1, 0xa9cbe0); q(0, 1, .3, .56, 0xf0d9b4); q(0, 1, .16, .32, 0x7f9a4a, 1); q(0, 1, 0, .16, 0x8fc63a, 2); q(.04, .96, .3, .62, 0xc58d58, 1); q(.36, .64, .3, .74, 0xcf9a62, 2); q(.42, .58, .74, .82, 0xcf9a62, 2); q(.47, .53, .82, .9, 0xcf9a62, 2); for (const x of [.04, .88]) { q(x, x + .08, .3, .78, 0xb87c4c, 2); q(x + .02, x + .06, .78, .85, 0xb87c4c, 2); }
  for (let i = 0; i < 9; i++) { const x = .14 + i * .08; if (x > .85) break; const c = [], r = .026; for (let k = 0; k <= 6; k++) { const t = Math.PI * k / 6; c.push([X(x + Math.cos(t) * r), Y(.47) + Math.sin(t) * w * r, d + .03]); } F.face([[X(x - r), Y(.31), d + .03], [X(x + r), Y(.31), d + .03], ...c], P(L.PLASTER, 0x5a3322)); } }); }
const cornerShop = { id: 'bankCorner', at: onBank(31.5, -12.75, 90), size: [36.8, 14.8, 14.8], signs: { bata: sg('Bata', '#b8202c'), zone: sg('Kids Zone', '#2c2e33', '#ffd23f'), break: sg('Breakout', '#17181a'), shoes: sg('Metro Shoes', '#f3efe6', '#b8202c') },
  ...three(corner), lights: glow([-12, 0, 12]) };

/** Diners, Stylo, Uniworth and the wood-clad front. They leave the lane of the map free behind them */
function leftRow(F, lod) {
  const parts = [[-28, -15, 9.4, 'diners', COAL, 0x55585c, L.CLOTHES], [-15, -2, 8.6, 'stylo', PALE, 0xdedbd4, L.SHOES], [-2, 10, 7.4, 'uni', GREY, 0x1a2030, L.CLOTHES], [10, 28, 9.8, 'beech', WOOD, 0xe9e5da, L.CLOTHES]];
  for (const [a, z, h, key, skin, band, goods] of parts) { F.box(a, z, 4.6, h, -10, 0, skin, 'u', 1, .9); F.box(a, z, 0, 4.6, -10, -1.65, COAL, 'ut'); if (lod > 1) { F.wall(a, z, 0, 4.6, 0, P(L.PANEL, 0x7a6350)); continue; } shop(F, a, z, 4.6, { goods, key, band, lod, kind: key === 'beech' ? 0 : 4 }); }
  if (!lod) { F.board('styl', -11.6, 5.4, 5.6, .02, 100); F.box(-26.5, -17, 5.8, 8.4, 0, .1, P(L.OFFICE, 0x9aa7b2), 'b'); F.fine(() => { for (let v = 5; v < 9.7; v += .42) F.box(10, 28, v, v + .05, 0, .05, P(L.WOOD, 0x6e3a1e), 'b'); }); solar(F, -26, -18, 9.4, -3); }
}
const left = { id: 'bankLeftRow', at: onBank(82.5, -12.35, 90), size: [56.2, 11, 12.2], signs: { diners: sg("Diner's", '#55585c'), stylo: sg('Stylo', '#dedbd4', '#c2389a'), styl: sg('stylo', '#e6e3dc', '#c2389a', '#c2389a', '', 2), uni: sg('Uniworth', '#1a2030'), beech: sg('Beechtree', '#e9e5da', '#33302c') },
  ...three(leftRow), lights: glow([-21, -8, 4, 18]) };
export default [corner2, ambridge, singapore, empo, white, cornerShop, left];
