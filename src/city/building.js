// The facade kit. Turns one plot into a Pindi building. lod 0 = near the rider, 1 = same building without the
// small parts, 2 = far block. Every choice comes from the plot id, so all three agree. How far a wall may
// reach out (e.dg at shop height, e.du above, e.ds on side walls) comes from layout.js.
import { GREEN_Z, villaFront } from './isb.js';
import { L, Frame, dice, clip, atNight, chance, handheld } from './mesh.js';
import { groupOf } from './kinds.js';
import { split, CIVIC } from './plots.js';
import { area, inside } from './claims.js';
import { keeper } from './people.js';
import * as P from './props.js';
import { dummies, swatch, shoeWall, glassCase } from './bazaar.js';
import { waresOf, stock } from './wares.js';
import { shopsOf, factsOf, pitchOf, verandaOf, floorOf, pierOf } from './open.js';
import { MIX, UPSTAIRS, PRINTS } from './fronts.js';
import { dress, flank, hung, plaza, yardWall } from './plaza.js';

export const m = (l, c, g = 0) => ({ l, c, g });
const WALL = { // wall colours per part of the road
  saddar: [0xcdb48c, 0xd8cbb0, 0xb5a88f, 0xbd9a76, 0xcfc9bb, 0xaeb0a8, 0xddd2b8], old: [0xc9a980, 0xbf8f74, 0xd3c09c, 0xb4b09c, 0xc4a084, 0xc2ab88, 0xa9aaa0, 0xd8ceb6], mid: [0xd4c4a2, 0xc2b9a8, 0xc7a884, 0xabb0a2, 0xb58f78, 0xd2cbbc, 0xa9a49b, 0xddd6c6],
  north: [0xcfcabf, 0xbdb6ab, 0xd4c5a4, 0xb08a72, 0xadb0aa, 0xc3ab86, 0xb5aea2, 0xdad4c8],
};
const ACCENT = [0x94443c, 0x3f5f4e, 0x47617c, 0xb98c52, 0x744446, 0x5a7a74], SHUT = [0x9a9f9e, 0xa8463c, 0xbf7c42, 0x4a6c92, 0x8d9294, 0x8e3f3a, 0x5f7d6c, 0xb0875a, 0x5b7688, 0xa5a59c], GLASSY = [0x7fb4c0, 0x5f8f9c, 0x4f6670, 0x445660, 0x6f8f8a, 0x8a8474];
const NEON = [0xff3fa0, 0x37c8ff, 0x49ff9a, 0xff4a3a, 0xffc23a, 0xb06aff, 0xffffff]; // tubes and strips: dull by day, bright with the lamps
const DARK = 0x2c2a2c, FRAME = 0xd9d4c8, CONC = 0xb4aca0, WOOD = 0x7a4f30;
const shade = (c, k) => { const f = i => Math.min(255, Math.max(0, (c >> i & 255) * k)) | 0; return f(16) << 16 | f(8) << 8 | f(0); };

/** walls of a plot: which face the road, how high the land is there, which real shop hangs where */
export function prep(b, c) {
  let poly = b.poly, f0 = b.front ?? -1; const n0 = poly.length; if (area(poly) > 0) { poly = poly.slice().reverse(); f0 = f0 < 0 ? f0 : (n0 - 2 - f0 + n0) % n0; } // counter-clockwise seen from above
  const n = poly.length, civic = CIVIC.test(b.use), shopish = !civic && b.dist < 75 && (b.use !== 'residential' && b.use !== 'house' && b.use !== 'apartments' || b.dist < 42 || b.source !== 'osm' && poly.some(p => c.toRoad(p[0], p[1]).d < 33)), E = []; let low = 1e9;
  for (let i = 0; i < n; i++) {
    const a = poly[i], q = poly[(i + 1) % n], dx = q[0] - a[0], dz = q[1] - a[1], len = Math.hypot(dx, dz); if (len < .05) continue;
    const rx = dx / len, rz = dz / len, nx = -rz, nz = rx, mx = (a[0] + q[0]) / 2, mz = (a[1] + q[1]) / 2, to = c.toRoad(mx, mz), k = nx * to.x + nz * to.z, g = c.land ? c.land(mx + nx * 1.5, mz + nz * 1.5) : b.base; low = Math.min(low, g);
    E.push({ a, len, rx, rz, nx, nz, g, k, shops: [], street: b.dist < 80 && (i === f0 || k > .5 && to.d < 80) && len > 2.2, d: to.d });
  }
  b.poly = poly; b.E = E; b.civic = civic; b.shopish = shopish; b.zone = c.zone; b.lv = Math.max(1, b.levels || Math.round(b.h / 3.4)); if (!Number.isFinite(b.base)) b.base = low; b.top = Math.max(b.base, low) + b.h;
  for (const e of E) if (e.street) { e.inner = 3; for (const t of [.01, .12, .3, .5, .7, .88, .99]) for (let d = .15; d < e.inner; d += .15) if (!inside(poly, e.a[0] + e.rx * e.len * t - e.nx * (d + .15), e.a[1] + e.rz * e.len * t - e.nz * (d + .15))) { e.inner = Math.max(.16, Math.round(d * 100 - 30) / 100); break; } } // how deep a shop may go
  b.main = E.filter(e => e.street).sort((x, y) => y.len - x.len)[0]; b.shops = []; // layout.js hangs the real names
  return b;
}
/** rows behind the first one: straight from the map outline */
export function farBuilding(mesh, b, c) { for (const p of split(b, c)) { if (p.poly.length < 3 || Math.abs(area(p.poly)) < 8) continue; const q = prep({ ...p }, c); if (!q.E.length) continue; drawPlot(mesh, q, c, 2);
  if (p.poly[0][1] < GREEN_Z && !c.front) { const e = q.E.filter(e => e.len > 6.5 && e.k > .2).sort((a, b) => b.k - a.k)[0]; if (e) villaFront(new Frame(mesh, e.a[0], e.g, e.a[1], e.rx, e.rz), e.len, q.top - e.g, q.lv, dice('villa' + q.id)); } } }

/** house forms of the town streets, read from street films (src/town/street-kinds.js): walls, brick, forms */
const LOOKS = {
  bikes: { walls: [0xb7b1a5, 0xc4bcab, 0xa9a79f, 0xcfc8b8, 0xb3a690, 0xd6d0c2, 0xa39a8c, 0xbfae92], brick: [0xa8907c, 0x9c8672, 0xb09a86], bricks: .16, forms: ['gallery', 'gallery', 'gallery', 'house', 'boxed', 'frame', 'jali', 'old'], feet: [0x2f6aa8, 0x2f6aa8, 0x2a62a0, 0x3a78b2, 0x2f6aa8] },
  lane: { walls: [0xb39a7c, 0xc2ab88, 0xa8a297, 0xbf9a80, 0xcdbd9c, 0x9d9488], brick: [0xa27a64, 0x94705c, 0xae8670, 0x8a6e5e], bricks: .5, forms: ['old', 'old', 'gallery', 'jali', 'house'], feet: [0x7d3a30, 0x2f5a4a, 0x6b7a80] },
  cream: { walls: [0xd9c9a6, 0xcdb88e, 0xc9bda6, 0xb79f7e, 0xd6cfbf, 0xb8a894, 0xd2b27c, 0x9fb4bb], brick: [0xa98a70, 0x9c7a62, 0xb5967a], bricks: .24, forms: ['gallery', 'gallery', 'house', 'boxed', 'jali', 'old', 'frame'], feet: [0x7d3a30, 0x2f6aa8, 0xb03a34, 0x6f7a80] },
  brown: { walls: [0xa08a72, 0x8f7c68, 0xb39c80, 0x9a8f82, 0xbfae92, 0x86786a, 0xc4b69c], brick: [0x9a735a, 0x8c6852, 0xa67e64, 0x846450], bricks: .42, forms: ['old', 'old', 'gallery', 'gallery', 'jali', 'house'], feet: [0x5f3a2c, 0x2f5a4a, 0x7d3a30, 0x55606a] },
  market: { walls: [0xcfc8bb, 0xdad3c4, 0xb9b4aa, 0xc7b79c, 0xe0dbd0], brick: [0xa88a78], bricks: .06, forms: ['glass', 'plaza', 'ribbon', 'fins', 'boxed', 'gallery', 'house'], feet: [0x4a4f55, 0x7d3a30] },
  saddar: { walls: [0xc4beb2, 0xb3aea4, 0xcdc3ae, 0xa6a39c, 0xbfb29a, 0xd2ccc0, 0x9c9990], brick: [0x9d8574, 0xa8907e], accent: [0x5b6064, 0x7a746a, 0x7f5a4e, 0x55636c], bricks: .07, forms: ['plaza', 'ribbon', 'fins', 'boxed', 'glass', 'house', 'house', 'frame'], feet: [0x4a4f55, 0x6f665a] }, // Haider Road and Kashmir Road: grey and cream plazas with dark glass (25 photos, June and July 2024)
  raja: { walls: [0xb9b6ab, 0xa7a49b, 0xc9c2ae, 0xd2cec1, 0xb5a88f, 0x98968e, 0xc4b0a0, 0xaab0ae], brick: [0x9d8574], accent: [0x5b6064, 0x3f6f86, 0x7a746a, 0x4f6f62], bricks: .05, forms: ['gallery', 'gallery', 'house', 'ribbon', 'glass', 'boxed', 'jali', 'frame', 'old'], feet: [0x4a4f55] }, // behind the arches of Raja Bazaar: grey and cream plaster, balconies, bands of glass (4 pictures, August 2026)
  mall: { walls: [0xe4e0d6, 0xd2cfc8, 0xc4c1ba, 0xe9e2d2, 0xb7b9ba], brick: [0xc2b09a, 0xb8a48e, 0xcbbca6], accent: [0x4a4f55, 0x8d9298, 0xcfc8ba, 0x6f7f88], bricks: .03, forms: ['glass', 'glass', 'glass', 'plaza', 'plaza', 'ribbon', 'fins', 'boxed'], feet: [0x4a4f55, 0xe0dcd2] },
};
const MODERN = ['glass', 'glass', 'plaza', 'plaza', 'ribbon', 'fins'];
const STYLES = { old: ['old', 'old', 'gallery', 'house', 'boxed', 'frame', 'jali'], saddar: ['old', 'gallery', 'glass', 'fins', 'ribbon', 'house', 'plaza'], tall: ['gallery', 'glass', 'frame', 'house', 'fins', 'ribbon', 'boxed', 'plaza', 'jali'], low: ['gallery', 'frame', 'house', 'house', 'boxed', 'jali', 'ribbon', 'glass'] };
const DULL = [0x8a8a80, 0x7c7f78, 0x98948a]; // old brick, brown and grey with soot: the picture of the bricks is orange
const DIM = { raja: .7, lane: .54, bikes: .5, cream: .64, brown: .58, mall: .8, market: .8, saddar: .74 };
export function drawPlot(mesh, b, c, lod) { mesh.dim = DIM[b.look] ?? 0; // its lamps: mesh.light
  const R = dice(b.id), { zone, civic, shopish, lv, top, E, main, poly } = b, S = { b, R, zone, lod, lv, H: b.h, shopish, civic, c, wall: R.of(WALL[zone]), accent: R.of(ACCENT) };
  S.style = civic ? 'house' : !shopish ? (R.is(.8) ? 'house' : 'frame') : R.of(zone === 'old' ? STYLES.old : zone === 'saddar' ? STYLES.saddar : lv >= 4 ? STYLES.tall : STYLES.low);
  if (zone === 'mid' && shopish && lv > 1 && dice(b.id + 'glass').is(.34)) S.style = R.of(['glass', 'plaza', 'ribbon']); // Chandni Chowk: dark glass over the shops
  if (b.board) S.style = R.of(MODERN); else if (b.row && !civic && shopish) S.style = R.of(['old', 'old', 'house', 'boxed', 'gallery']);
  const lk = S.look = LOOKS[b.look]; if (lk) { const q = dice(b.id + 'look'); S.wall = q.of(lk.walls); if (lk.accent) S.accent = q.of(lk.accent); if (!civic && shopish) S.style = lv < 2 ? 'house' : q.of(lk.forms); }
  if (b.street === 'archlane') { const q = dice(b.id + 'quiet'); S.pan = m(L.PANEL, q.of([0x8f8c86, 0x6c6b69, 0xa9a59c, 0x7d7468])); S.rb = q.of([0xb3aea4, 0x8d8a86, 0xc4bdb0, 0x9a8f80]); S.gl = q.of([0x5f8f7c, 0x4f6670, 0x445660, 0x5a6a66]); } // behind the arches: grey plaza floors, some green glass (film yHsts0tdhkU, 01:55 to 02:35)
  if (b.look === 'saddar') { const q = dice(b.id + 'quiet'); S.pan = m(L.PANEL, q.of([0x8f8c86, 0xa9a59c, 0xb8b2a6, 0x6c6b69])); S.rb = q.of([0xb3aea4, 0x9a958b, 0xc4bdb0, 0xcfc4ae]); S.gl = q.of([0x4f6670, 0x445660, 0x3f4a50, 0x5f6f74]); }
  if (S.style === 'frame') S.wall = R.of([0xb4aca0, 0xa9a298, 0xbdb3a2]); S.skin = m(S.style === 'old' && R.is(.55) ? L.BRICK : R.is(.12) && S.style !== 'frame' ? L.TILE : S.style === 'frame' ? L.CONCRETE : R.is(.5) ? L.STAIN : L.PLASTER, S.wall);
  if (lk) { const q = dice(b.id + 'skin'); S.skin = q.is(b.street === 'gold' ? .14 : lk.bricks) ? /* Sarafa Bazar: weathered plaster, little brick (film idvK3c8V_9Q) */ m(L.BRICK, 0) : m(S.style === 'frame' ? L.CONCRETE : q.is(.6) ? L.STAIN : L.PLASTER, S.wall); }
  if (S.skin.l === L.BRICK) { S.wall = lk ? dice(b.id + 'brick').of(b.street === 'gold' ? DULL : lk.brick) : R.of([0xb07c5e, 0xa66f54, 0xb88f6c, 0x9d6f5a]); S.skin.c = S.wall; } S.trim = R.is(.5) ? R.of([0xd8ccb2, 0xcbbfa8, 0xe0d6c0]) : shade(S.wall, .72);
  S.top = top; S.name = b.board && c.signs.shops[b.board.id]; S.K = factsOf(b); if (b.real?.face) dress(S);
  if (S.mosque = b.use === 'mosque') { S.style = 'house'; S.wall = 0xeee8da; S.trim = 0x2f7a55; S.skin = m(L.PLASTER, S.wall); }
  for (const e of E) {
    const F = new Frame(mesh, e.a[0], e.g, e.a[1], e.rx, e.rz), h = top - e.g; S.h = h; F.w = e.len;
    if (b.real && !b.real.levels) { if (e === main) yardWall(F, e, S); continue; }
    if (lod === 2) { if (!c.front || e.k > -.35) far(F, e, h, S); continue; } if ((e.hide ?? 0) > h - .25) continue; // a neighbour covers it
    if (lod && b.look === 'lane' && e.street) { far(F, e, h, S); if (S.shopish && !e.yard && (e.hide ?? 0) < 2) { const n = Math.max(1, Math.round(e.len / 3.4)), bw = e.len / n; for (let i = 0; i < n; i++) { const q = dice('lane light' + b.id + e.a[0] + i), c = warmth(b.trade, false); F.m.light(...F.at((i + .5) * bw, 0, 1.8), c, q.in(.5, .95), 7); F.m.light(...F.at((i + .5) * bw + q.in(-.8, .8), -100, q.in(1.8, 2.8)), c, q.in(.8, 1.3), q.in(5, 7)); } } continue; } // far away, a front in a lane is seen only from its side. The light on the street always comes from this simple form, so it gives the light of its shops too
    if (b.real?.face && !e.street) { flank(F, e, h, S); continue; }
    S.painted = b.paint && !e.street && e.len > .4 && e.nx * b.paint[0] + e.nz * b.paint[1] > .65 && !(e.hide > 1); // its lower part stays free for the paint
    if (lod && lk && !e.street) { const lo = Math.max(0, (e.hide ?? 0) - .3); F.wall(0, e.len, lo, h, 0, m(e.len < 2.5 ? L.PLASTER : L.FARWALL, S.wall), .66, 1, e.len < 2.5 ? undefined : [Math.max(1, Math.round(e.len / 3.6)), Math.max(1, Math.round((h - lo) / h * lv))]); if (!lo) F.wall(0, e.len, -2, 0, 0, m(L.CONCRETE, CONC), .6); if (S.painted) painted(F, e, S); continue; } // in the town the back and side walls are seen only between two houses
    if (S.mosque && e.street && !(e.hide > 2)) mosqueFront(F, e, h, S); else if (e.street && !(e.hide > 2) && (!b.real || e === main)) { S.shopish = shopish && !e.yard && b.real?.open !== false; front(F, e, h, S, e === main); S.shopish = shopish; } else side(F, e, h, S);
    if (S.painted) painted(F, e, S);
  }
  if (S.mosque && main && !b.part) mosqueRoof(mesh, poly, main, top, S);
  if (b.real && !b.real.levels) { const T = clip(poly), base = mesh.n; for (const p of poly) mesh.v(p[0], b.base + .05, p[1], 0, 1, 0, p[0] / 3, p[1] / 3, 0x9a8a68, .8, L.CONCRETE); for (let i = 0; i < T.length; i += 3) mesh.tri(base + T[i], base + T[i + 1], base + T[i + 2]); } // bare ground behind a yard wall
  else if (!b.part) roof(mesh, poly, E, main, S); // a part is one far front of a long house
}

/** the back of a house at the bike market of Circular Road (film GrGy3WJ6Aic, 00:11): white paint to the first floor, a blue foot, the words of the bike makers in blue by hand */
function painted(F, e, S) {
  const W = e.len, q = dice(S.b.id + 'painted' + e.a[0]), H = Math.min(3.15, (S.h ?? 4) - .3), words = ['real:circular-road:haji-sons-autos/s1', 'real:circular-road:haji-sons-autos/s2'].map(k => S.c.signs.rects[S.c.signs.shops[k]]).filter(Boolean);
  F.box(0, W, -.3, H, 0, .025, m(L.STAIN, q.of([0xe6e3da, 0xdedbd1])), '', .95); F.box(-.05, W + .05, -.3, 1.05, 0, .045, m(L.PLASTER, q.of([0x4f7ba6, 0x5a86ad, 0x47719c])), 'u', .9); F.box(0, W, -.3, .08, .04, Math.max(.06, Math.min(.34, e.dg ?? .34)), m(L.CONCRETE, 0x857d72), 'b', .8); /* a low foot closes the strip of bare ground before the pavement */ F.wall(.1, W - .1, -.5, 1.6, -.5, m(L.CONCRETE, 0x857d72)); /* inside the house: without it the low sun shines through under the thin wall and draws a bright line on the pavement */ if (!words.length) return;
  for (let u = q.in(.5, 1.1), i = q() * 2 | 0; u + 2.2 < W; u += q.in(3.1, 4.2), i++) F.sign(u, u + 2.2, 1.45, 2.05, .05, words[i % words.length], 0);
}
function far(F, e, h, S) {
  const nb = Math.max(1, Math.round(e.len / 3.6)), nf = Math.max(1, S.lv), w = m(L.FARWALL, S.wall), gh = S.shopish && e.street && !e.yard ? Math.min(4, h / nf * 1.15) : 0;
  if (e.len < 2.5) { F.wall(0, e.len, -1, h + .9, 0, m(L.PLASTER, S.wall), .7, 1); return; }
  if (gh) F.wall(0, e.len, 0, gh, 0, m(L.FARSHOP, 0xffffff), .7, .9, [nb, 1]);
  F.wall(0, e.len, gh, h, 0, w, gh ? .9 : .62, 1, [nb, Math.max(1, nf - (gh ? 1 : 0))]); F.wall(0, e.len, h, h + .9, 0, m(L.PLASTER, shade(S.wall, .94))); F.wall(0, e.len, -2, 0, 0, m(L.CONCRETE, CONC), .6);
}

/** the street side of a mosque: white plaster on a green tiled foot, a row of tall pointed arches, a gate in the middle, a green band under the roof */
function mosqueFront(F, e, h, S) {
  const { lod } = S, W = e.len, d = Math.max(.04, Math.min(.28, e.du ?? 0, e.dg ?? 0)), white = m(L.PLASTER, 0xf4efe2), green = m(L.PLASTER, 0x2f7a55), n = Math.max(1, Math.round(W / 3.7)), bw = W / n, gate = W > 6 ? n >> 1 : -1, top = Math.min(h - 1.5, 5.6), tall = h - top > 3.6;
  F.wall(0, W, -1.5, .02, 0, m(L.CONCRETE, 0x9a9186), .5); F.wall(0, W, .02, h, 0, S.skin, .72, 1); F.m.hush(() => F.wall(0, W, .02, 1, .008, m(L.TILE, 0x3a8a66), .7, .9));
  for (let i = 0; i < n; i++) { const a = i * bw + .42, z = (i + 1) * bw - .42, low = i === gate ? .04 : 1.15; if (z - a < .7) continue;
    F.m.hush(() => { F.wall(a - .16, z + .16, low, top + .2, .014, i === gate ? green : white, .9, 1); F.wall(a, z, low, top, .026, m(L.ARCH, i === gate ? 0x9fd0b4 : 0xf2ead2), .8, .95, [1, 1]); if (tall) F.wall((a + z) / 2 - .5, (a + z) / 2 + .5, top + .9, Math.min(h - 1.1, top + 2.7), .02, m(L.ARCH, 0xf2ead2), .85, .95, [1, 1]); });
    F.m.light(...F.at((a + z) / 2, 0, 2), 0xe6fff0, i === gate ? .9 : .4, 7); }
  for (let i = 0; i <= n; i++) { const u = Math.min(W - .24, Math.max(0, i * bw - .12)); F.box(u, u + .24, 0, h - .5, 0, d, white, lod ? 'btu' : 'b', .95, .7); }
  F.box(0, W, h - .62, h - .3, 0, d + .02, green, 'b', 1); if (top < h - 1.4) F.box(0, W, top + .38, top + .5, 0, d, green, 'b', 1);
}
/** a dome behind the front, a minaret at each end of it. They stay under the 5.5 m that a house claims above its roof */
function mosqueRoof(mesh, poly, e, y, S) {
  const F = new Frame(mesh, e.a[0], y, e.a[1], e.rx, e.rz), n = S.lod ? 7 : 12, white = m(L.PLASTER, 0xf4efe2), green = m(L.PLASTER, 0x2f7a55), gold = m(L.METAL, 0xd9b45a, 60), free = (u, d, r) => [[-r, -r], [r, -r], [r, r], [-r, r]].every(([a, b]) => { const p = F.at(u + a, 0, d + b); return inside(poly, p[0], p[2]); });
  for (const u of [.95, e.len - .95]) { if (e.len < 6 || !free(u, -.95, .8)) continue; F.tube(u, -.95, 0, 2.5, .62, .54, n, white, false); F.tube(u, -.95, 2.5, 2.75, .86, .86, n, green); F.tube(u, -.95, 2.75, 3.7, .46, .46, n, white, false); F.tube(u, -.95, 3.7, 3.85, .7, .7, n, green); P.dome(F, u, 3.98, -.95, .52, green, n); if (!S.lod) F.tube(u, -.95, 4.45, 5.1, .04, .02, 4, gold, false); }
  for (const [r, d] of [[2.6, 4], [2.2, 3.2], [1.6, 2.5]]) if (free(e.len / 2, -d, r)) { F.tube(e.len / 2, -d, 0, 1.3, r * .96, r * .96, n + 4, white, false); F.tube(e.len / 2, -d, 1.3, 1.5, r * 1.05, r * 1.05, n + 4, green); P.dome(F, e.len / 2, 1.5 + r * .24, -d, r, green, n + 4); if (!S.lod) F.tube(e.len / 2, -d, 1.4 + r * 1.2, 2.1 + r * 1.2, .05, .02, 4, gold, false); break; }
}

/** walls that do not face the road. Close to the street they are never left blank: painted adverts, bare
 *  brick between a concrete frame, corner shops, stair towers, patched plaster, pipes, posters. */
function side(F, e, h, S) {
  const { R, lod, lv } = S, W = e.len, fh = h / lv, D = S.D = e.ds ?? 0, G = S.c.signs, brick = S.skin.l === L.BRICK, lo = Math.max(0, (e.hide ?? 0) - .3), near = S.b.dist < 62, base = lo < .1; S.flat = D < .2;
  const col = brick ? S.wall : R.of([S.wall, S.wall, 0xb9b0a2, shade(S.wall, 1.08), 0xc9bda6]), raw = m(brick ? L.BRICK : L.PLASTER, col), st = m(brick ? L.BRICK : L.STAIN, col);
  if (base) F.wall(0, W, -1.5, .5, 0, m(L.CONCRETE, 0x9a9186), .45, .62); const v0 = base ? .5 : lo, vt = Math.max(v0, h - fh); F.wall(0, W, v0, vt, 0, raw, base ? .68 : .9, .98); F.wall(0, W, vt, h, 0, st, .98, 1, st.l === L.STAIN ? [W / 4, 1] : undefined); if (W < 1.6) return;
  const n = Math.max(1, Math.round(W / R.of([3.4, 4.2, 5]))), bw = W / n, first = Math.max(S.painted ? 1 : 0, Math.ceil((lo - .4) / fh)); // floors above the neighbour's roof
  const kind = !near || W < 3.2 ? 'plain' : S.painted ? 'flats' : R.of(W > 6 && lv > 1 ? ['paint', 'brick', 'flats', 'stair', 'brick', 'paint', S.zone === 'north' ? 'flats' : 'hoard', 'flats'] : ['brick', 'flats', 'paint']);
  // plaster mended in another shade, and the lines of the floors
  if (!brick && near && kind !== 'brick') for (let i = 0, k = Math.min(9, Math.round(W * h / 34)); i < k; i++) { const w = R.in(.5, 1.9), q = R.in(.4, 1.5), u = R.in(0, Math.max(.05, W - w)), v = R.in(v0, Math.max(v0 + .1, h - q - .3)), bare = R.is(.18), t = m(bare ? L.BRICK : L.PLASTER, bare ? 0xa06a54 : shade(col, R.of([.9, .95, 1.06]))); if (v + q < h) F.m.hush(() => F.wall(u, Math.min(W, u + w), v, v + q, .008, t, .86, .92)); }
  let from = first, m0 = 1e9, m1 = -1e9, a0 = 0, a1 = 0; // first floor with ordinary windows, and the field of a mural
  if (kind === 'brick') { F.wall(0, W, Math.max(v0, fh * (R.is(.5) ? 1 : 0) + .5), h - .1, .012, m(L.BRICK, S.look ? (R(), dice(S.b.id + 'side').of(S.b.street === 'gold' ? DULL : S.look.brick)) : R.of([0xa56048, 0x9c5c46, 0xac6c50, 0xb87a58])), .8, .95); const k = m(L.CONCRETE, 0xaaa195), q = Math.max(1, Math.round(W / R.of([3.2, 4, 5]))); for (let f = Math.max(1, first); f <= lv; f++) F.box(0, W, f * fh - .28, f * fh, 0, .045, k, lod ? 'bltu' : 'b', 1); for (let i = 0; i <= q; i++) { const u = Math.min(W - .3, i * W / q); F.box(u, u + .3, lo, h, 0, .045, k, 'btu', .95, .6); } }
  const paintAd = kind === 'paint' && h - lo > 4.5 ? advert(S, 'wall') : null;
  if (kind === 'hoard' && base && D >= .2) { const v = 3.3; for (const ad of [advert(S, 'wall')]) { if (v > h - 1.5 || ad == null && (S.own == null || !dice(S.b.id + 'hoard' + e.a[0]).is(.4))) break; const k = ad == null ? 4 : 2, id = ad ?? S.own, w = Math.min(W - .5, (h - v - .2) * k, k > 2 ? R.of([3.2, 4, 4.8]) : R.of([5, 6.4, 8])), u = Math.min(W - w - .06, (W - w) * R.of([0, .5, 1]) * .9 + .2); board(F, u, u + w, v, v + w / k, .02, .18, id, S, R.of([0, 45, 60])); } from = 99; }
  if (kind === 'paint' && h - lo > 4.5 && paintAd == null) { // the name of a shop of this house painted on the plaster, most walls without one
    const q = dice(S.b.id + 'name' + e.a[0]), form = q(), room = h - lo - 1; let w, k, id = null, v0_ = Math.max(lo + .5, base ? q.of([1.2, 2.6]) : lo + .5);
    if (W > 3 && form < .5) { k = 4; w = Math.min(W * .8, q.in(2.8, 4.4)); id = S.own ?? null; } else if (form < .86) { k = 2; w = Math.min(W * .7, 3.4); }
    if (k) { const u = (W - w) * q.of([.12, .5, .88]), t = v0_ + w / k; if (t < h - .3) { if (id != null) F.sign(u, u + w, v0_, t, .022, G.rects[id], 0); else F.wall(u, u + w, v0_, t, .02, m(L.POSTERS, q.of([0xb9b0a0, 0xcfc4ae, 0xa8a79c])), .85, .95, [q.of([.9, 1.4]), .7]); m0 = v0_ - .3; m1 = t + .3; a0 = u - .3; a1 = u + w + .3; } } }
  if (paintAd != null) { // whole field painted by hand, straight on the plaster
    const r = G.rects[paintAd], w = Math.min(W * .92, 11, (h - lo - 1.4) * 2), v = Math.max(lo + .4, base ? R.of([.6, 2.4, Math.max(2.4, h - w / 2 - 1.2)]) : lo + .4), u = (W - w) * R.of([.1, .5, .9]); F.wall(u - .12, u + w + .12, v - .12, v + w / 2 + .12, .012, m(L.PLASTER, 0xe9e2d2), .95); F.sign(u, u + w, v, v + w / 2, .022, r, 0); m0 = v - .3; m1 = v + w / 2 + .3; a0 = u - .3; a1 = u + w + .3; }
  if (kind === 'stair' && W > 6) { // stair tower with a lattice from top to bottom and slits beside it
    const w = 2.2, u = R.in(.5, W - w - .5), d = Math.max(.05, Math.min(.5, D - .06)), tw = m(L.PLASTER, S.trim); F.box(u, u + w, lo + .15, h + .9, 0, d, tw, 'bu', .95, .7); F.m.hush(() => { for (let f = first; f < lv; f++) F.wall(u + .5, u + w - .5, f * fh + .7, (f + 1) * fh - .25, d + .012, m(L.JALI, 0xffffff), .9, .8, [1, Math.max(1, Math.round((fh - .9) / 1.2))]); }); for (let f = from; f < lv; f++) for (let i = 0; i < n; i++) { const a = (i + .5) * bw - .55; if (a + 1.3 < u || a > u + w + .2) opening(F, a, a + 1.1, f * fh + 1.1, f * fh + 2.2, S, R.is(.5) ? 1 : 0); } from = 99; }
  // ordinary windows, never the same grid twice; walls close to the rider have no empty rows
  const close = S.b.dist < 34, plan = Array.from({ length: n }, () => R.of(close ? [1, 1, 2, 3, 3] : [0, 1, 1, 2, 3])); if (n > 1 && !plan.some(Boolean)) plan[0] = 1; const skip = close ? .06 : kind === 'plain' ? .45 : .16, drying = kind === 'flats' && D > .5;
  for (let f = Math.max(from, first); f < lv; f++) for (let i = 0; i < n; i++) { if (!plan[i] || R.is(skip)) continue; const k = plan[i], w = Math.min(bw - .5, k === 1 ? 1.25 : k === 2 ? .6 : 1.9), hh = k === 2 ? .55 : k === 3 ? 1.3 : 1.2, u = (i + .5) * bw - w / 2, v = f * fh + (k === 2 ? 1.75 : 1.05); if (w < .4 || v + hh > h - .3 || v < m1 && v + hh > m0 && u < a1 && u + w > a0) continue; opening(F, u, u + w, v, v + hh, S, k === 3 || R.is(.3) ? 0 : 1); if (near && D > .5 && R.is(.3) && u + w + 1.2 < W) ac(F, u + w + .28, v, S); else if (drying && R.is(.2)) nearOnly(F, S, () => P.laundry(F, u, Math.min(W - .1, u + 2.2), v - .15, .4, R)); }
  if (!near || !base || S.painted) return;
  // the lower part: a painted band, posters, a corner shop with its shutter
  if (R.is(close ? .85 : .55)) F.wall(0, W, .5, R.of([1.2, 1.5, 2.1]), .006, m(R.is(.3) ? L.TILE : L.PLASTER, R.of([S.accent, shade(S.wall, .7), 0x7d3a30, 0x2f5a4a, 0xd9cdb4])), .7, .9);
  F.m.hush(() => { for (let i = 0, k = Math.min(4, W / 3 | 0); i < k; i++) if (R.is(close ? .8 : .55)) { const w = R.in(.8, 2.4), u = R.in(.1, Math.max(.2, W - w - .1)); F.wall(u, u + w, 1.1, 1.1 + R.in(.6, 1.1), .016, m(L.POSTERS, 0xe9e2d2), .85, .9, [w / 1.3, .75]); } });
  if (W > 4.4 && D > .2 && kind !== 'paint' && lv > 1 && S.b.look !== 'lane' && !S.b.real) for (let i = 0, k = Math.min(3, W / 3.6 | 0); i < k; i++) if (R.is(.5)) { const u = .4 + i * 3.6, g = pickKind(S, R), id = R.of(G.group[g]); F.wall(u, u + 2.5, .1, 2.6, .03, m(L.SHUTTER, R.of(SHUT)), .7, .7); F.box(u - .14, u, 0, 2.75, 0, .1, m(L.PLASTER, S.trim), 'b', .9, .6); F.box(u + 2.5, u + 2.64, 0, 2.75, 0, .1, m(L.PLASTER, S.trim), 'b', .9, .6); board(F, u - .1, u + 2.6, 2.8, 3.475, .02, .16, id, S, R.is(.4) ? 80 : 0); }
  if (S.b.look === 'lane' && !(m0 < 3.2)) oldWall(F, S, W, D, G);
  nearOnly(F, S, () => F.m.fine(() => { const pc = m(L.METAL, R.of([0x8b8f92, 0xb9b0a0, 0x7a4a36])); if (D > .2) for (let i = 0, k = R.of([1, 2, 3]); i < k; i++) { const u = R.in(.3, W - .3); F.bar([u, 0, .06], [u, h, .06], .04, pc); if (R.is(.5) && D > .2) F.bar([u, h * .6, .08], [Math.min(W - .1, u + R.in(.6, 2)), h * .6 - .1, .08], .035, pc); } if (D > .2) { const u = R.in(.4, Math.max(.5, W - 1.6)); if (!(m1 > 1.6 && m0 < 2.2 && u < a1 && u + 1.2 > a0)) for (let i = 0; i < 4; i++) F.box(u + i * .3, u + i * .3 + .24, 1.7, 2.1, .02, .14, m(L.METAL, 0xb9b6ac), 'b'); P.cableSwag(F, u + .5, Math.min(W, u + 5), 3.1, .06, R, 2); } }));
}

/** the lower part of a side wall in an old lane is never empty: a small shop with its shutter and its board, posters over posters, meters, an air conditioner */
function oldWall(F, S, W, D, G) {
  const q = dice('old' + S.b.id + W.toFixed(1)), n = Math.max(1, Math.floor(W / 2.75)), bw = W / n; if (W < 1.7) return;
  for (let i = 0; i < n; i++) { const u = i * bw + .2, w = bw - .4, k = q(), id = pickSign({ ...S, R: q }, G.group[S.b.trade && q.is(.7) ? S.b.trade : q.of(MIX[S.zone])], F, u, i);
    if (k < .46 && w > 1.5) { const h = Math.min(.62, w / 4); F.wall(u, u + w, .12, 2.35, .05, m(L.SHUTTER, q.of(SHUT)), .72, .7); F.m.hush(() => { for (const x of [u - .1, u + w]) F.wall(x, x + .1, .05, 2.5, .052, m(L.PLASTER, S.trim), .9, .6); }); F.sign(u, u + h * 4, 2.5, 2.5 + h, .056, G.rects[id], D > .2 ? 45 : 0); }
    else F.m.hush(() => { for (let j = 0; j < 3; j++) { const x = u + q.in(0, Math.max(.05, w - .9)), y = .75 + j * .62; F.wall(x, Math.min(u + w, x + q.in(.7, 1.5)), y, y + q.in(.5, .75), .05 + j * .003, m(L.POSTERS, q.of([0xe9e2d2, 0xcfc4ae, 0xf0e6d0])), .85, .92, [q.in(.5, 1.1), .5]); } });
    if (D >= .14) nearOnly(F, S, () => F.m.fine(() => { if (q.is(.4)) P.meters(F, u + w * .5, 3.35, Math.min(D - .02, .2), q); })); if (D > .45 && q.is(.6)) F.m.hush(() => acUnit(F, u + .1, q.in(3.3, 3.8), S)); }
}
/** a window or door set into the wall. kind 0 plain glass, 1 steel grille, 2 arched wood. S.D = how far it may reach out */
function opening(F, ...a) { F.m.hush(() => pane(F, ...a)); }
function pane(F, u0, u1, v0, v1, S, kind = 0, hood = true) {
  const d = S.lod ? .05 : .03, tr = m(L.PLASTER, S.trim), D = S.D ?? 1; hood &&= D > .58;
  if (kind === 2) { F.wall(u0, u1, v0, v1, d, m(L.ARCH, S.skin.l === L.BRICK ? 0xe6cfa4 : shade(S.wall, 1.12)), .9, .8, [1, 1]); if (!S.lod && D > .18) F.box(u0 - .08, u1 + .08, v0 - .1, v0, 0, .16, tr); return; }
  const nn = Math.max(1, Math.round((u1 - u0) / 1.5)), pic = m(kind ? L.GRILLE : L.WINDOW, 0xffffff);
  if (S.lod || D < .2 || handheld.on && v0 > 3.4) { F.wall(u0 - .07, u1 + .07, v0 - .07, v1 + .07, d - .012, m(L.PLASTER, S.trim), .9); F.wall(u0, u1, v0, v1, d, pic, .85, .6, [nn, 1]); if (hood) F.box(u0 - .15, u1 + .15, v1 + .02, v1 + .12, 0, .45, tr, 'blr'); return; }
  // frame stands proud, glass sits back inside it
  F.wall(u0, u1, v0, v1, .02, pic, .85, .5, [nn, 1]); const fr = m(L.METAL, kind ? S.trim : FRAME), t = .07;
  F.box(u0 - t, u0, v0, v1, 0, .12, fr, 'btu', .95); F.box(u1, u1 + t, v0, v1, 0, .12, fr, 'btu', .95); F.box(u0 - t, u1 + t, v1, v1 + t, 0, .12, fr, 'b', .8); F.box(u0 - .14, u1 + .14, v0 - .1, v0, 0, .19, tr, 'b', 1);
  if (!kind) F.m.fine(() => { for (let i = 1; i < nn * 2; i++) { const u = u0 + (u1 - u0) * i / (nn * 2); F.box(u - .025, u + .025, v0, v1, .02, .08, fr, 'btu', .9); } });
  if (S.skin && S.skin.l !== L.TILE && kind !== 2 && u1 - u0 < 2.6) { const k = chance(...F.at(u0, v1, 0)); if (k < .5) F.m.fine(() => F.wall(u0 + .06, u1 - .04, v0 - .1 - .5 - k * 1.1, v0 - .1, .007, m(L.STAIN, shade(S.wall, .72)), .95, .8, [.35 + k * .4, .55])); } // rain has run down from the sill
  if (hood) F.box(u0 - .22, u1 + .22, v1 + .1, v1 + .2, 0, .55, tr, 'b', 1);
}
function ac(F, u, v, S) { if ((S.D ?? 1) > .45) F.m.hush(() => acUnit(F, u, v, S)); }
function acUnit(F, u, v, S) {
  const w = .82, h = .56; if (S.lod) { F.m.fine(() => F.box(u, u + w, v, v + h, .05, .4, m(L.METAL, 0xe4e0d4), 'blu')); return; }
  F.box(u, u + w, v, v + h, .1, .42, m(L.METAL, 0xe9e5da), '', .95);
  const c = F.sub(u + .32, v + h / 2, .43), k = 8, pts = [], t = []; for (let i = 0; i < k; i++) { const a = i / k * 6.283; pts.push(c.at(Math.cos(a) * .22, Math.sin(a) * .22, 0)); t.push([0, 0]); } F.m.face(pts, t, 0x34383a, .8, L.METAL); F.m.fine(() => { F.box(u + .6, u + .78, v + .08, v + h - .08, .42, .43, m(L.SHUTTER, 0xb8b4aa), 'b');
  for (const x of [u + .1, u + w - .1]) F.bar([x, v - .02, 0], [x, v - .02, .42], .02, m(L.METAL, 0x5a4a40)); F.bar([u + .7, v, .06], [u + .7, v - 1.1, .04], .018, m(L.METAL, 0xd8d2c4)); });
  F.m.face([F.at(u + .62, v - 1.7, .012), F.at(u + .74, v - 1.7, .012), F.at(u + .86, v - .05, .012), F.at(u + .5, v - .05, .012)], [[0, 0], [0, 0], [0, 0], [0, 0]], shade(S.wall, .74), 1, L.PLASTER); // drip stain
}
function railing(F, u0, u1, v, d, S, kind, h) { if (kind === 'solid') rail(F, u0, u1, v, d, S, kind, h); else F.m.hush(() => rail(F, u0, u1, v, d, S, kind, h)); }
function rail(F, u0, u1, v, d, S, kind, h = .95) {
  const col = m(L.METAL, S.rail ??= S.R.of([0x2f3a38, 0xe9e2cf, 0x6d1a2a, 0x1e4f86, 0x3d3a3c])), lo = S.lod;
  if (kind === 'jali') { F.wall(u0, u1, v, v + h - .06, d - .06, m(L.JALI, 0xffffff), 1, 1, [Math.max(1, Math.round((u1 - u0) / .8)), 1]); F.box(u0, u1, v + h - .06, v + h + .02, d - .12, d, m(L.PLASTER, S.trim), '', 1); return; }
  if (kind === 'solid') { F.box(u0, u1, v, v + h, d - .12, d, S.par ??= m(S.R.is(.5) ? L.TILE : L.PLASTER, S.R.of([S.trim, S.accent, S.wall, 0xd9cdb4])), lo ? 'bu' : 'u', 1); return; }
  if (lo) { F.box(u0, u1, v + h - .1, v + h, d - .04, d, col, 'bu'); F.box(u0, u1, v + h * .4, v + h * .5, d - .04, d, col, 'bu'); return; }
  F.box(u0, u1, v + h - .05, v + h, d - .05, d, col, 'b'); F.box(u0, u1, v + .08, v + .12, d - .04, d, col, 'b'); const n = Math.max(2, Math.round((u1 - u0) / .2));
  F.m.fine(() => { for (let i = 0; i <= n; i++) { const u = u0 + (u1 - u0) * i / n; F.box(u - .011, u + .011, v + .1, v + h - .04, d - .034, d - .012, col, 'btu'); } });
  if (kind === 'curl') for (let i = 0; i < n; i += 4) { const u = Math.min(u1 - .22, u0 + (u1 - u0) * (i + 2) / n); F.box(u - .2, u + .2, v + .42, v + .56, d - .03, d + .004, m(L.METAL, S.accent), 'b'); }
}

/** small parts that only the near form shows. The far form makes the same choices unseen, or all that follows would come out as another building */
/** in the middle form on a phone: far away it is left out */
const lesser = (M, fn) => { if (handheld.on) M.fine(fn); else fn(); };
const nearOnly = (F, S, fn) => { if (S.lod) F.m.ghost(fn); else fn(); };

/** The road face. */
function front(F, e, h, S, main) {
  const { R, lod, lv, c, zone } = S, W = e.len, Du = S.D = e.du ?? 0; S.dg = e.dg ?? 0; S.low = e.low ?? 9; let style = S.style; if (style === 'gallery' && Du < (S.b.look === 'raja' ? .75 : 1.5) || W < 4 && /plaza|ribbon/.test(style)) style = 'house'; if (Du < .5 && /fins|boxed/.test(style)) style = 'house'; S.deck = Math.min(1.35, Du - .15); /* how deep a balcony is */
  const n = Math.max(1, Math.round(W / (/glass|ribbon/.test(style) ? 4 : S.pitch ??= (R(), pitchOf(S.b))))), bw = W / n, gh = S.b.real?.ground ?? (S.b.real?.face && S.shopish && lv > 1 ? Math.min(4.7, h / lv * 1.38) : S.shopish ? Math.min(4.3, lv > 1 ? Math.max(/bikes|print/.test(S.b.street) ? 4.1 : 3.4, h / lv * 1.12) : h - .3) : h / lv), fh = lv > 1 ? (h - gh) / (lv - 1) : 0;
  F.wall(0, W, -1.5, .02, 0, m(L.CONCRETE, 0x8d857b), .5);
  const units = S.shopish ? shopsOf(S.b, e) : []; if (S.b.real?.face) { if (S.shopish) shops(F, e, W, gh, S, units); plaza(F, e, h, S, Du, gh, fh, board); return; } // a building of the list of real ones
  if (S.shopish) shops(F, e, W, gh, S, units); else { S.D = S.dg; houseBase(F, W, n, bw, gh, S); S.D = Du; }
  const wash = [], nails = S.nails = []; // washing lines wait until the boards of this front are known
  const G = c.signs, spare = units.spare?.slice() ?? [], pilaster = style === 'old' || style === 'frame', fin = Math.min(.48, Du), tower = style === 'ribbon' && lv > 2 && W > 7 ? (R.is(.5) ? 0 : W - 2.6) : -9, odd = lv > 2 && R.is(.3) ? R.of([1, 2]) : -1; // one floor that its owner built differently
  for (let f = 1; f < lv; f++) {
    const v = gh + (f - 1) * fh, vt = v + fh, last = f === lv - 1, bare = style === 'frame' && last && R.is(.55); // unfinished top floor
    if (style === 'gallery') {
      const D = S.deck, slab = m(L.PLASTER, S.trim), shut = f === odd; F.wall(0, W, v, vt, 0, m(L.PLASTER, S.wall), .62, .42);
      F.box(0, W, v - .16, v + .06, 0, D, slab, 'b', 1); const kind = (S.gk ??= R.of(['solid', 'solid', 'bars', 'curl', 'jali'])); railing(F, 0, W, v + .06, D, S, kind, 1.0);
      for (let i = 0; i <= n; i++) { const u = Math.min(W - .3, Math.max(0, i * bw - .15)); if (!lod || i % 2 === 0) F.box(u, u + .3, v + .06, vt - .16, D - .34, D - .04, m(L.PLASTER, S.trim), 'tu', 1); }
      if (shut) { F.box(.02, W - .02, v + 1.05, vt - .16, D - .3, D - .22, m(L.OFFICE, 0x8fa8a8), 'btulr', 1, .9); if (!lod) for (let i = 1; i < n * 3; i++) F.box(i * W / n / 3 - .03, i * W / n / 3 + .03, v + 1.05, vt - .16, D - .22, D - .16, m(L.METAL, 0xb9b6ac), 'btu'); continue; } // veranda closed with glass
      const arch = (S.ga ??= R.is(.3)); if (arch) for (let i = 0; i < n; i++) F.m.hush(() => { const a = i * bw + .15, z = (i + 1) * bw - .15, k = m(L.PLASTER, S.trim); for (const [p, q] of [[a, a + .45], [z - .45, z]]) F.m.face(p === a ? [F.at(p, vt - .75, D - .05), F.at(q, vt - .16, D - .05), F.at(p, vt - .16, D - .05)] : [F.at(q, vt - .75, D - .05), F.at(q, vt - .16, D - .05), F.at(p, vt - .16, D - .05)], [[0, 0], [.2, 0], [.2, .2]], k.c, 1, k.l); });
      for (let i = 0; i < n; i++) { const u = i * bw + bw * .18; if (R.is(.5)) { F.wall(u, u + .95, v + .06, v + 2.2, .03, m(L.WOOD, R.of([0x6a4630, 0x8a5a38, 0x3f6a5c])), .6, .5); if (bw > 2.8) opening(F, u + 1.25, Math.min(i * bw + bw - .25, u + 2.4), v + 1, v + 2.2, S, 0, false); } else { const on = R.is(.35); F.wall(u, i * bw + bw * .85, v + .1, v + 2.45, .03, m(on ? L.OFFICE : L.WINDOW, 0xffffff, on ? 26 : 0), .8, .6, [1, 1]); } nearOnly(F, S, () => { if (R.is(.25)) F.box(i * bw + .5, i * bw + 1.6, v + .06, v + .7, .3, .75, m(L.WOOD, WOOD), 'b', .6); if (R.is(.14)) wash.push([i * bw + .3, i * bw + bw - .3, v + 2.1, D - .5]); }); }
    } else if (style === 'glass') {
      const gl = S.gl ??= R.of(GLASSY), sp = S.gs ??= R.of([.55, .8, 1.1]); F.wall(0, W, v, v + sp, .06, S.pan ??= m(L.PANEL, R.of([0x9c4038, 0xdcd5c6, 0x9aa1a4, 0x4a4d4f, 0x44608a, 0xcfc8b8])), 1); F.wall(0, W, v + sp, vt, 0, m(L.OFFICE, gl), .9, 1);
      if (Du > .3 && W > 4) for (const u of [0, W - .5]) F.box(u, u + .5, v, last ? h + .5 : vt, 0, .28, S.pan, last ? 'bu' : 'btu', 1); // coloured pillars hold the glass
      nearOnly(F, S, () => { for (let i = 0; i <= n * 2; i++) { const u = Math.min(W - .05, i * bw / 2); F.box(u, u + .06, v + sp, vt, 0, .1, m(L.METAL, 0xc9ccca), 'btu'); } F.box(0, W, v + sp + (fh - sp) * .62, v + sp + (fh - sp) * .62 + .05, 0, .09, m(L.METAL, 0xc9ccca), 'b'); for (let i = 0; i < n * 2; i++) if (R.is(.12)) F.wall(i * bw / 2 + .06, (i + 1) * bw / 2, v + sp, vt, .012, m(L.OFFICE, 0xffe2b0, 60), 1); }); F.box(0, W, v - .02, v + .1, 0, Math.min(.16, Du), m(L.PANEL, S.trim), 'bu');
    } else if (style === 'fins') { // windows deep between upright concrete blades
      F.wall(0, W, v, v + .95, 0, m(L.PLASTER, S.wall), .8); F.wall(0, W, v + .95, vt, 0, m(L.OFFICE, 0x8fa4aa), .7, .5); nearOnly(F, S, () => { if (R.is(.4)) { const i = R() * n | 0; F.wall(i * bw, i * bw + bw, v + .95, vt - .3, .012, m(L.OFFICE, 0xffe2b0, 50), .9); } }); F.box(0, W, vt - .3, vt, 0, fin * .55, m(L.PLASTER, S.trim), 'b', 1);
    } else if (style === 'ribbon') { // long bands of window between long bands of wall
      const c1 = S.rb ??= R.of([S.trim, 0xe9e2d2, S.accent, 0xd9a35a, 0x8fb0a4]), d = Math.min(.3, Du); F.box(0, W, v - .1, v + 1.05, 0, d, m(L.PLASTER, c1), 'b', 1, .9); F.wall(0, W, v + 1.05, vt - .1, 0, m(L.OFFICE, 0x9fb8c0), .75, .55); if (!lod) for (let i = 0; i <= n * 3; i++) { const u = Math.min(W - .05, i * bw / 3); F.box(u, u + .05, v + 1.05, vt - .1, 0, .06, m(L.METAL, 0x3a3e40), 'btu'); }
    } else if (style === 'boxed') { // each window in its own thick frame, steps from floor to floor
      F.wall(0, W, v, vt, 0, last ? m(L.STAIN, S.wall) : S.skin, .96, .78, last ? [W / 4, 1] : undefined); const c1 = S.rb ??= R.of([0xf0e6d0, S.accent, 0xc98f5e, 0x6f8f8a]), d = Math.min(.46, Du - .02); for (let i = 0; i < n; i++) { const w = bw * (S.bx ??= R.of([.5, .62, .74])), a = i * bw + (bw - w) * (f % 2 ? .25 : .75), y0 = v + .7, y1 = vt - .35, k = m(L.PLASTER, c1); F.box(a - .14, a, y0 - .14, y1 + .14, 0, d, k, 'b', 1); F.box(a + w, a + w + .14, y0 - .14, y1 + .14, 0, d, k, 'b', 1); F.box(a, a + w, y1, y1 + .14, 0, d, k, 'blr', 1); F.box(a, a + w, y0 - .14, y0, 0, d, k, 'blr', 1); F.wall(a, a + w, y0, y1, .02, m(R.is(.25) ? L.OFFICE : L.WINDOW, 0xffffff, R.is(.2) ? 30 : 0), .75, .5, [Math.max(1, Math.round(w / 1.4)), 1]); }
    } else if (style === 'plaza') { // clad front with one tall glass bay in the middle
      const c1 = S.rb ??= R.of([0xd9cdb8, 0xb9a48c, 0x8d8a86, 0xc98f5e]), g0 = W * .32, g1 = W * .68; F.wall(0, g0, v, vt, 0, m(L.STONE, c1), .95); F.wall(g1, W, v, vt, 0, m(L.STONE, c1), .95); F.wall(g0, g1, v, vt, 0, m(L.OFFICE, S.gl ??= R.of(GLASSY)), 1, .9); for (const [a, z] of [[.4, g0 - .4], [g1 + .4, W - .4]]) if (z - a > .8) opening(F, a, z, v + .9, vt - .7, S, 0, false); F.box(0, W, v - .08, v + .08, 0, .14, m(L.STONE, S.trim), 'b', 1); if (!lod) for (let i = 1; i < 4; i++) { const u = g0 + (g1 - g0) * i / 4; F.box(u - .03, u + .03, v, vt, 0, .1, m(L.METAL, 0xc9ccca), 'btu'); }
      if (f === 1) for (const u of [g0 - .3, g1]) F.box(u, u + .3, v, h + .8, 0, Math.min(.42, Du), m(L.PLASTER, S.trim), 'bu', 1);
    } else if (style === 'jali') { // lattice screens beside plain windows
      F.wall(0, W, v, vt, 0, last ? m(L.STAIN, S.wall) : S.skin, .96, .8, last ? [W / 4, 1] : undefined); F.box(0, W, v - .12, v + .1, 0, Math.min(.3, Du), m(L.PLASTER, S.trim), 'b', 1); const at = S.jl ??= R() * n | 0; for (let i = 0; i < n; i++) { const a = i * bw + .28, z = (i + 1) * bw - .28; if ((i + at) % 3 === 0) F.m.hush(() => { F.wall(a, z, v + .3, vt - .3, .03, m(L.JALI, 0xffffff), .9, .75, [Math.max(1, Math.round((z - a) / 1.2)), 2]); }); else opening(F, a + .2, z - .2, v + .95, vt - .7, S, R.is(.5) ? 1 : 0); }
    } else {
      F.wall(0, W, v, vt, 0, bare ? m(L.BRICK, 0xa86048) : last && S.skin.l === L.PLASTER ? m(L.STAIN, S.wall) : S.skin, .96, .78, last && !bare && S.skin.l === L.PLASTER ? [W / 4, 1] : undefined); const bandL = S.skin.l === L.BRICK ? L.PLASTER : S.skin.l;
      F.box(0, W, v - .14, v + .1, 0, Math.min(Du, style === 'house' ? .14 : .32), m(bandL === L.TILE ? L.PLASTER : bandL, style === 'frame' ? 0xa79f94 : S.trim), 'b', 1);
      if (style === 'old' && !lod && (f > 1 || !S.shopish)) { F.box(0, W, v - .26, v - .14, 0, .18, m(L.PLASTER, shade(S.trim, .92)), 'b', .9); F.m.fine(() => { const k = Math.round(W / .4); for (let i = 0; i < k; i++) F.box((i + .3) * W / k, (i + .6) * W / k, v - .38, v - .26, 0, .15, m(L.PLASTER, S.trim), 'bt', .9); }); }
      const D = Math.min(style === 'old' ? .95 : 1.15, Du - .02), bal = D > .7 && style !== 'frame' && R.is(style === 'old' ? .6 : .55), from = R.of([0, 0, 1]), to = Math.min(n, from + R.of([1, 2, n]));
      for (let i = 0; i < n; i++) {
        const u0 = i * bw, w = Math.min(bw * (S.ww ??= R.of([.45, .56, .66])), 2.5), a = u0 + (bw - w) / 2, z = a + w; if (bare) { nearOnly(F, S, () => { if (R.is(.6)) F.wall(a, z, v + .9, v + 2.3, .02, m(L.METAL, 0x3a3230), .6); }); continue; }
        const onB = bal && i >= from && i < to;
        if (style === 'old') { const aw = Math.min(1.5, bw * .44); for (const q of bw > 3 ? [.28, .72] : [.5]) opening(F, u0 + bw * q - aw / 2, u0 + bw * q + aw / 2, v + (onB ? .1 : .75), v + fh * .84, S, 2); }
        else if (style === 'frame') opening(F, u0 + .4, u0 + bw - .4, v + .95, vt - .55, S, R.is(.3) ? 1 : 0, false);
        else if (S.pair ??= R.is(.35)) for (const q of [.27, .73]) opening(F, u0 + bw * q - bw * .17, u0 + bw * q + bw * .17, v + .8, vt - .55, S, 1, false); else opening(F, a, z, v + (onB ? .12 : .95), v + Math.min(fh - .55, 2.35), S, S.b.use === 'residential' || R.is(.45) ? 1 : 0, !onB);
        if (!onB && R.is(.26)) ac(F, a + w * .25, v + .22, S);
      }
      if (bal && to > from) { // one balcony across some bays
        const a = from * bw + .12, z = to * bw - .12; F.box(a, z, v - .1, v + .08, 0, D, m(L.PLASTER, S.trim), 'b', 1); railing(F, a, z, v + .08, D, S, style === 'old' ? 'bars' : R.of(['bars', 'curl', 'solid', 'jali']));
        nearOnly(F, S, () => { const r = m(L.METAL, S.rail ?? DARK); F.m.fine(() => { for (const x of [a, z - .04]) { F.box(x, x + .04, v + .98, v + 1.03, 0, D, r, 'b'); F.box(x, x + .04, v + .1, v + .16, 0, D, r, 'b'); for (let q = 1; q < 6; q++) F.box(x + .01, x + .03, v + .1, v + 1, D * q / 6 - .01, D * q / 6 + .01, r, 'btu'); } }); if (R.is(.4)) wash.push([a + .2, z - .2, v + 1.9, D - .1]); if (R.is(.5)) F.m.fine(() => { for (let q = 0; q < 3; q++) P.pot(F, a + .3 + q * .45, v + .08, D - .28, R); }); });
        if (last && style === 'old') F.box(a, z, vt - .3, vt - .2, 0, D, m(L.SHEET, 0x9a6a48), 'b', 1);
      }
      if (style === 'old' && f === 1 && Du > .9 && !bal && bw > 2.6) { const i = S.jh ??= R() * n | 0, a = i * bw + .35, z = (i + 1) * bw - .35, d = .78, k = m(L.WOOD, S.jw ??= R.of([0x7a4f30, 0x4f6a5a, 0x8a5a38, 0x5a3a2a])), y0 = v + .35, y1 = vt - .35, q = Math.max(2, Math.round((z - a) / .8)); // a wooden bay window over the street
        F.box(a, z, y0, y1, 0, d, k, 'bf', 1, .8); F.box(a - .06, z + .06, y0 - .12, y0, 0, d + .06, k, 'b', .9); F.wall(a, z, y0, y0 + .75, d, k, .8, .95, [q * .7, .6]); F.wall(a, z, y0 + .75, y1, d, m(L.ARCH, shade(k.c, 1.5)), .95, 1, [q, 1]); F.box(a - .16, z + .16, y1, y1 + .1, 0, d + .1, m(L.SHEET, 0x9a6a48), 'b', 1); if (!lod) for (const x of [a + .1, z - .2]) F.m.face([F.at(x, y0 - .75, .02), F.at(x, y0 - .12, d - .1), F.at(x, y0 - .12, .02)], [[0, 0], [.3, 0], [.3, .3]], k.c, .7, k.l); }
      if (pilaster) for (let i = 0; i <= n; i++) { const u = Math.min(W - .36, Math.max(0, i * bw - .18)); F.box(u, u + .36, v - .1, vt, 0, Math.min(.24, Du), style === 'frame' ? m(L.CONCRETE, 0xa79f94) : m(L.PLASTER, S.trim), 'btu', .95); }
    }
  }
  if (style === 'fins' && lv > 1) for (let i = 0, k = Math.max(2, Math.round(W / 1.15)); i <= k; i++) { const u = Math.min(W - .14, i * W / k); if (lod && i % 2) continue; F.box(u, u + .14, gh, h + .35, 0, fin, m(L.PLASTER, S.trim), 'bu', 1, .9); }
  if (tower >= 0) { const a = tower, z = tower + 2.6, d = Math.min(.46, Du); F.box(a, z, gh - .1, h + 1.7, 0, d, m(L.PLASTER, S.rb), 'b', 1, .9); F.m.hush(() => F.wall(a + .9, z - .9, gh + .5, h + 1.1, d + .012, m(L.JALI, 0xffffff), .9, .9, [1, Math.round((h - gh) / 1.1)])); }
  if (S.shopish) hang(F, units, spare, W, h, gh, fh, S, Du, style, tower);
  // real shops that found no room below get a board on the parapet: no real name is dropped
  for (let i = 0; spare.length; i++) { const id = G.shops[spare.shift().id], w = Math.min(3.4, W - .3), a = Math.max(1, Math.floor(W / 3.7)), u = .15 + (i % a) * 3.7, v = h + .12 + Math.floor(i / a) * .95; board(F, u, u + w, v, v + w / 4, -.1, .05, id, S, 60); }
  // a big shop repeats its name on a large board over the first floor; other fronts now and then carry a printed banner
  { const big = e.shops.find(s => s.big), fit_ = S.shopish && lv > 2 && W > 6 && Du > .45 && !/fins|plaza/.test(style), ad = !big && fit_ && main ? advert(S, 'front', false) : null, id = big ? G.shops[big.id] : ad, some = ad != null, wide = R.of([4.4, 5.6, 7]), up = R.of([1, 2]), a = R(), glow = big ? 80 : 40;
    if (S.shopish && lv > (big ? 1 : 2) && W > (big ? 4 : 6) && Du > .45 && (big || some && !/fins|plaza/.test(style))) { const k = big ? 4 : 2, sh = Math.min(fh * (big ? .8 : 1.25), Math.min(W - .6, big ? 9 : wide) / k), w = sh * k, v = gh + (big || lv < 4 ? 0 : up - 1) * fh + (big ? fh * .55 - sh / 2 : fh + .25), u = big ? Math.min(W - w - .2, Math.max(.2, big.t * W - w / 2)) : .5 + (W - w - 1) * a, d = style === 'gallery' ? S.deck + .07 : Math.min(.46, Du) - .06; if (v + sh < h + .6 && (big || !nails.some(b => b[0] < u + w && b[1] > u && b[2] < v + sh && b[3] > v))) { if (ad != null) S.adDone = true; board(F, u, u + w, v, v + sh, Math.min(d, Du - .02) - .06, Math.min(d, Du - .02), id, S, glow); } } }
  for (const [a, z, v, d] of wash) if (!nails.some(b => b[0] < z + .1 && b[1] > a - .1 && b[2] < v + .1 && b[3] > v - 1.1)) nearOnly(F, S, () => P.laundry(F, a, z, v, d, dice('wash' + S.b.id + a + v)));
  festive(F, e, W, h, gh, S, Du, style);
  F.box(0, W, h - .14, h + .06, 0, Math.min(Du, style === 'old' ? .5 : style === 'gallery' ? S.deck + .15 : .3), m(style === 'glass' ? L.PANEL : L.PLASTER, S.trim), 'b', 1); // the cornice
  if (e.blade && S.shopish && dice('blade there' + S.b.id + e.a[0]).is(S.K.blade)) { const q = e.blade, t = G.rects[S.b.street === 'gold' && G.gold ? G.tall[G.gold.tall[q.u * 10 & 1]] : pickSign(S, G.tall, F, q.u, 0)], B = F.sub(q.u + .14, q.v, q.d, Math.PI / 2); // blade sign seen by riders along the road
    B.box(0, q.w, 0, q.hh, 0, .16, m(L.METAL, 0x4a3b34), 'fb', .9); B.sign(0, q.w, 0, q.hh, .162, t, 95); B.sign(0, q.w, 0, q.hh, -.002, t, 95, true); F.m.light(...F.at(q.u, 0, q.d + 1.2), shade(parseInt((t[4] ?? '#ffc890').slice(1), 16), 1.3), .6, 7.5);
    const z = dice('blade' + S.b.id); if (z.is(.5)) { const k = m(L.METAL, z.of(NEON), atNight(1)); B.m.hush(() => { for (const x of [0, q.w - .05]) B.box(x, x + .05, 0, q.hh, -.03, .19, k, 'ut'); for (const y of [0, q.hh - .05]) B.box(0, q.w, y, y + .05, -.03, .19, k, 'lr'); }); } }
  if (e.lean && S.shopish && dice('lean there' + S.b.id + e.a[0]).is(S.K.lean[0])) leaning(F, e, S);
  if ((S.b.look === 'lane' || /bikes|print/.test(S.b.street)) && lv > 1 && Du > .1) worn(F, W, h, gh, fh, S, Du);
  if (Number.isInteger(S.name) && main) { const w = Math.min(W * .86, 11, Math.max(4.4, h * .9)), sh = w / 4, out = Du > .2; board(F, (W - w) / 2, (W + w) / 2, h + (out ? -sh * .3 : .12), h + (out ? sh * .7 : sh + .12), out ? Math.min(.34, Du - .17) : -.1, out ? Math.min(.5, Du - .01) : .05, S.name, S, 70); } // the name of a plaza on top of the whole front
  if (/bikes|print/.test(S.b.street) && lv > 1 && Du > .12) P.bundle(F, .02, W - .02, gh + .38, Math.min(Du - .08, .34), dice('bundle' + S.b.id + e.a[0]), lod);
  if (S.b.real?.boards) hung(F, W, S, Du, board);
  nearOnly(F, S, () => F.m.fine(() => { for (const u of [.18, W - .18]) if (R.is(.7) && Du > .3) F.bar([u, gh, .25], [u, h, .12], .045, m(L.METAL, R.of([0x9a938a, 0x7a4a36]))); if (R.is(.7) && lv > 1 && Du > .45 && S.dg > .5) P.cableSwag(F, .2, W - .2, gh + .45, style === 'gallery' ? S.deck + .05 : .4, R, 2); if ((S.b.look === 'lane' || /bikes|print/.test(S.b.street)) && Du > .15) { const q = dice('lines' + S.b.id + e.a[0]), x = q.in(.3, W - .3), top = q.in(.3, 1.4), d = Math.min(Du - .04, .3); P.cableSwag(F, .05, W - .05, gh + top, d, q, q.of([3, 4, 5])); if (W > 2.6 && S.dg > .3) { P.meters(F, x, gh + top - .55, Math.min(d, .2), q); } } })); // an old lane: thick bundles along the wall, electricity meters under them
}
/** big dark boards of an old bazaar, one over the other. The top of each leans out over the street, so that people below can read it */
function leaning(F, e, S) {
  const [a, z, k, top] = e.lean, q = dice('lean' + S.b.id + e.a[0].toFixed(1)), G = S.c.signs, d = e.du, gold = S.b.trade === 'jewel', own_ = G.group[S.b.trade] ?? G.group.food, dark = G.group.dark ?? G.group.jewel, faded = G.group.faded ?? G.group.jewel;
  for (let v = 3.45 + q.in(0, .25), t = 0; t < S.K.lean[1] && v < top - .75; t++) { const hh = Math.min(top - v - .06, q.of([.85, 1.05, 1.3])), split = z - a > 3.4 && q.is(.45), cut = split ? a + (z - a) * q.in(.38, .62) : z;
    for (const [x0, x1] of split ? [[a, cut - .05], [cut + .05, z]] : [[a + (t ? q.in(0, .3) : 0), z - (t ? q.in(0, .3) : 0)]]) { const w = x1 - x0; if (w < 1.1) continue; const h = Math.min(hh, w / 2.1) * (split ? q.in(.86, 1) : 1), old = q.is(.3), id = pickSign({ ...S, R: q }, S.b.street === 'gold' ? jewels(S) : gold ? old ? faded : dark : own_, F, (x0 + x1) / 2, t + 3), r = G.rects[id], bg = parseInt((r[4] ?? '#141214').slice(1), 16), d0 = d + .03 + q.in(0, .05), d1 = Math.min(d + k - .02, d0 + h * q.in(.3, .46)), y = v + (hh - h) * q(), lift = S.lod ? .035 : .014;
      const P_ = (u, s, o = 0) => F.at(u, y + h * s, d0 + (d1 - d0) * s + o), T = [[0, 0], [1, 0], [1, 1], [0, 1]], edge = shade(bg, old ? .7 : 1.7);
      F.m.face([P_(x0, 0), P_(x1, 0), P_(x1, 1), P_(x0, 1)], T, bg, old ? .8 : 1, L.PANEL); F.m.face([P_(x1, 0, -.04), P_(x0, 0, -.04), P_(x0, 1, -.04), P_(x1, 1, -.04)], T, 0x4a4038, .7, L.METAL);
      const sh = Math.min(h * .84, (w - .12) / 3.1), sw = Math.min(w - .1, sh * 4.6), m0 = (x0 + x1 - sw) / 2, s0 = (1 - sh / h) / 2; F.m.hush(() => F.stamp([P_(m0, s0, lift), P_(m0 + sw, s0, lift), P_(m0 + sw, 1 - s0, lift), P_(m0, 1 - s0, lift)], r, old ? 10 : 80));
      if (!old) F.m.light(...F.at((x0 + x1) / 2, y - 1, d1 + .6), 0xffd890, .7, 7);
      nearOnly(F, S, () => F.m.fine(() => { for (const s of [0, 1]) F.bar(P_l(x0, s), P_l(x1, s), .022, C_(edge)); for (const u of [x0, x1]) F.bar(P_l(u, 0), P_l(u, 1), .022, C_(edge)); for (const u of [x0 + .15, x1 - .15]) F.bar([u, y + h * .95, .02], [u, y + h * .95, d1 - .04], .018, m(L.METAL, 0x4a4038)); if (!old && q.is(.7)) { const n = Math.max(2, Math.round(w / 1.1)); for (let i = 0; i < n; i++) { const u = x0 + w * (i + .5) / n; F.box(u - .1, u + .1, y + h + .02, y + h + .07, d1 - .06, d1 + .02, m(L.METAL, 0xffe9bf, atNight(1)), 'b'); } } }));
      function P_l(u, s) { return [u, y + h * s, d0 + (d1 - d0) * s]; } }
    v += hh + q.in(.03, .22); }
}
const C_ = c => m(L.METAL, c);
/** the upper floors of an old lane: patches of new plaster, black stains from the roof, open brick, pipes, coolers and air conditioners */
function worn(F, W, h, gh, fh, S, Du) {
  const q = dice('worn' + S.b.id + W.toFixed(1)), bazaar = /bikes|print/.test(S.b.street); if ((bazaar ? /fins|glass|ribbon/ : /gallery|fins|boxed|glass|ribbon/).test(S.style)) return;
  F.m.fine(() => { for (let u = q.in(0, .5); u < W - .3; u += q.in(.5, 1.5)) { const w = Math.min(W - u, q.in(.18, .6)), l = Math.min(h - gh - .2, q.in(.7, 2.6)); F.wall(u, u + w, h - l, h - .02, .005, m(L.PLASTER, shade(S.wall, q.in(.45, .7))), .95, .8); }
    for (let i = 0, n = Math.ceil(W / 2.2); i < n; i++) { const w = q.in(.5, 1.3), u = q.in(0, Math.max(.01, W - w)), v = q.in(gh + .1, Math.max(gh + .2, h - 1)), k = q(); F.wall(u, Math.min(W, u + w), v, Math.min(h - .05, v + q.in(.35, .9)), .007, k < .4 ? m(L.BRICK ?? L.PLASTER, 0xa8644a) : m(L.PLASTER, k < .75 ? 0xa39b8e : shade(S.wall, 1.18)), .9); }
    for (let i = 0; i < 2; i++) { const u = q.in(.1, W - .1); F.bar([u, gh, .05], [u, h, .05], q.of([.03, .045]), m(L.METAL, q.of([0x8b8f92, 0xb9b0a0, 0x7a4a36]))); if (q.is(.6)) { const v = q.in(gh + .3, h - .3), t = Math.max(.05, Math.min(W - .05, u + q.in(-1.6, 1.6))); F.bar([u, v, .06], [t, v - .1, .06], .026, m(L.METAL, 0xb9b0a0)); } } });
  if (Du > .42 && !S.lod) for (let f = 1; f < S.lv; f++) if (q.is(bazaar ? .85 : .55)) { const u = q.in(.1, Math.max(.11, W - .95)), v = gh + (f - 1) * fh + fh * q.in(.3, .42); if (q.is(.55)) F.m.hush(() => P.cooler2(F, u, v, Math.min(Du - .03, .55), q)); else F.m.hush(() => acUnit(F, u, v, S)); }
}
/** what an owner hangs on a front for the night: a line of light along the roof edge, or strings of small lamps for a wedding */
function festive(F, e, W, h, gh, S, Du, style) {
  const z = dice('night' + S.b.id + e.a[0]); if (!S.shopish || W < 5 || S.lv < 2) return; const out = Math.min(Du, style === 'gallery' ? S.deck + .15 : .32) + .02;
  if (z.is(.16)) F.m.hush(() => { const k = m(L.METAL, z.of(NEON), atNight(1)); F.box(0, W, h - .05, h, out, out + .04, k, 'blr'); if (z.is(.5)) for (const u of [0, W - .05]) F.box(u, u + .05, gh + .1, h, out, out + .04, k, 'btu'); });
  else if (S.lv > 2 && z.is(.09)) F.m.hush(() => { const n = Math.round(W / (S.lod ? .9 : .45)), w = S.lod ? .05 : .028, c = z.of([0xffd98a, 0xffd98a, 0xfff2d8, 0xa8d8ff]); for (let i = 0; i <= n; i++) { const u = Math.min(W - w, i * W / n), len = (h - gh) * (.72 + .28 * Math.abs(Math.sin(i * .55))); F.wall(u, u + w, h - len, h, out + .03, m(L.PANEL, c, atNight(1, 6)), 1); } F.m.light(...F.at(W / 2, 0, 2.4), c, .8, 9); });
}
/** A name comes back only after all others of its list had their turn along the road: the place decides, so neighbours, who are
 *  drawn alone, never pick the same one. New signs on the sheet do not move the names (W.tag). u = where on the front, f = the floor. Pictures and tall boards change more slowly */
function pickSign(S, list, F, u, f, given) {
  if (list && list === S.c.signs.group.gold) { const n = list.length, [x, , z] = F.at(u, 0, 0); return list[given >= 0 ? given % n : ((Math.floor(x / 2.3) * 2 + (F.nz > 0 ? 1 : 0)) * 97 + Math.floor(z / 40) * 31 + f * 41 + 9600 * n) % n]; }
  const G = S.c.signs, used = S.used ??= new Set(), word = i => G.rects[i][0] + '_' + G.rects[i][1], r = S.R(); let W = WORDS.get(list); if (!W) { const by = new Map(); for (const i of list) (by.get(word(i)) ?? by.set(word(i), []).get(word(i))).push(i); WORDS.set(list, W = [...by.values()]); W.tag = Object.keys(G.group).find(k => G.group[k] === list) ?? (list === G.tall ? 'tall' : 'boards'); }
  if (given >= 0) { const w = W[given % W.length]; used.add(word(w[0])); return w[r * w.length | 0]; } // the plan of the town has dealt this name out
  const n = W.length, p = F.at(u, 0, 0), step = list === G.boards || list === G.tall ? 8 : 2.6, key = Math.floor((p[2] - p[0] * .3) / step) + f * Math.max(3, n >> 1) + (F.nx > 0 ? n >> 2 : 0) + 9000, turn = b => { const q = dice('turn' + b + W.tag), o = W.map((_, i) => i); for (let i = n - 1; i > 0; i--) { const j = q() * (i + 1) | 0; [o[i], o[j]] = [o[j], o[i]]; } return o; };
  const b = Math.floor(key / n), o = turn(b); if (n > 2 && o[0] === turn(b - 1)[n - 1]) [o[0], o[1]] = [o[1], o[0]]; let i = key % n; for (let k = 0; k < n && used.has(word(W[o[i]][0])); k++) i = (i + 1) % n; const w = W[o[i]]; used.add(word(w[0])); return w[r * w.length | 0];
}
/** the jewellers of the gold streets have a list of their own */
const jewels = S => S.b.street === 'gold' && S.c.signs.group.gold || S.c.signs.group.jewel;
const WORDS = new Map(), PALE = new Set([L.MEDS, L.PHONES, L.SHOES]); // shelves on a white wall: with the full light they would burn out at night
/** the one large advert of this house, or null. layout.js gives each its number (p.ad) by its place on the road; here it is only
 *  decided where on the house it goes: on a side wall, over the shops or on the roof, and the roof takes what found no other place */
function advert(S, where, take = true) {
  if (S.b.ad == null || S.adDone) return null; const v = dice(S.b.id + 'where')(); if (where !== 'roof' && where !== (v < .3 ? 'wall' : v < .55 ? 'front' : 'roof')) return null;
  const G = S.c.signs, all = G.pool ??= shuffled([...G.boards, ...G.murals, ...(G.ads ?? [])]); if (take) S.adDone = true; return all[S.b.ad % all.length];
}
const shuffled = a => { const q = dice('adverts' + a.length); for (let i = a.length - 1; i > 0; i--) { const j = q() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
/** one sign on a box, with edges in the sign's own colour */
function board(F, u0, u1, v0, v1, d0, d1, id, S, glow, tilt = 0) { const r = typeof id === 'number' ? S.c.signs.rects[id] : id;
  S.nails?.push([u0, u1, v0, v1]);
  if (tilt) { const mu = (u0 + u1) / 2, mv = (v0 + v1) / 2, c = Math.cos(tilt), s = Math.sin(tilt), at = (k, d) => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => { const u = a * ((u1 - u0) / 2 + k), v = b * ((v1 - v0) / 2 + k); return F.at(mu + u * c - v * s, mv + u * s + v * c, d); }); F.m.face(at(.04, d1), [[0, 0], [1, 0], [1, 1], [0, 1]], shade(parseInt((r[4] ?? '#888888').slice(1), 16), .6), 1, L.METAL); F.m.hush(() => F.stamp(at(0, d1 + (S.lod ? .03 : .012)), r, glow)); return; } // hangs crooked
  const c = parseInt((r[4] ?? '#888888').slice(1), 16); F.box(u0 - .04, u1 + .04, v0 - .04, v1 + .04, d0, d1, m(L.METAL, shade(c, .7)), S.lod ? 'fblu' : 'fb', 1); F.wall(u0 - .04, u1 + .04, v0 - .04, v1 + .04, d1, m(L.METAL, shade(c, .7))); F.sign(u0, u1, v0, v1, d1 + (S.lod ? .03 : .012), r, glow);
}

const v0f = (v, vt, sh, q) => v + .12 + Math.max(0, vt - v - sh - .3) * q.of([0, .1, .5, .9]);
/** ground floor: a row of shops under one long band of signs. The band stands out over the pavement on a slab, so the
 *  shops lie in its shade. A row of the old auto market has one deep green band from end to end */
function shops(F, e, W, gh, S, units) {
  const { R, lod, c, accent, K } = S, n = Math.max(1, Math.round(W / pitchOf(S.b))), bw = W / n, G = c.signs, V = verandaOf(S.b, e), face = S.b.real?.face, head = V ? gh - .5 : face && gh > 4.2 ? Math.min(3.3, gh - 1.05) : Math.min(2.85, gh - .85), smooth = face && /panel|ribbed|stone/.test(face.skin), some = m(R.is(.4) ? L.STONE : L.PLASTER, R.of([S.trim, 0x6f6a66, S.wall])), col = face ? m(smooth ? L.PANEL : L.PLASTER, face.foot ?? shade(S.wall, smooth ? .34 : .82)) : some, bazaar = /bikes|print/.test(S.b.street); // a plaza stands on dark polished stone
  // wall over the openings
  F.wall(0, W, head, gh, 0, face ? col : m(L.PLASTER, V ? 0xf2efe8 : shade(S.wall, .9)), V ? 1 : .75, V ? .95 : .6); const Dg = S.dg, most = Math.max(.04, Math.min(S.D - .06, Dg - .06, 1.3, e.low < .9 ? e.low - .04 : 9)), stand = Math.min(most, S.b.row ? 1.05 : R.of([.24, .34, .55, .8, 1.05])), ledge = Math.min(S.D, gh < 3.5 ? Dg : 9, Math.max(stand + .12, R.is(.5) ? 1.3 : .75)), step = V ? floorOf(e) : Dg < .3 ? .04 : .24, sd = Math.min(.95, Dg, e.low < .9 ? e.low : 9);
  if (V) veranda(F, W, n, bw, V, step, head, S, e);
  if (Dg > .3 && !V) F.box(0, W, 0, step, 0, sd, m(L.STONE, 0xa59c8e), 'bu', .85, .5); if (!lod && !V && Dg > 1.28 && !(e.low < 1.28)) F.box(0, W, 0, step * .5, .95, 1.25, m(L.CONCRETE, 0x9b9286), 'bu', .85, .5);
  if (ledge > .1) F.box(0, W, gh - .12, gh + .06, 0, V ? Math.min(ledge, .35) : ledge, m(L.PLASTER, V ? 0xe9e6de : S.trim), 'b', 1); if (stand > .5) F.box(0, W, head - .06, head + .02, 0, stand + .05, m(L.CONCRETE, 0x8f877c), 'b', .8); // the slab that carries the signs
  const pw = pierOf(S.b) * 2, cuts = S.b.real ? [...units.flatMap(u => Array.from({ length: u.real.bays ?? 1 }, (_, j) => u.u0 + (u.u1 - u.u0) * j / (u.real.bays ?? 1))), W] : Array.from({ length: n + 1 }, (_, i) => i * bw); if (!V) for (const [i, x] of cuts.entries()) { const u = Math.min(W - pw, Math.max(0, x - pw / 2)); F.box(u, u + pw, step, head, -Math.min(.3, (e.inner ?? 9) * .5), Math.min(.1, S.dg), col, 'btu', .8, .55); if (!lod) { const k = chance(e.a[0] + i, gh, e.a[1]), y = Math.min(.1, S.dg) + .006; F.m.fine(() => { F.wall(u, u + pw, step, step + .3 + k * .35, y, m(L.CONCRETE, 0x5d5248), .6, .85); if (k < .42) F.wall(u + .03, u + .31, step + .95, step + 1.4 + k, y + .004, m(L.POSTERS, 0xe9e2d2), .9, .9, [.12, .3 + k * .3]); if (k > .72) F.wall(u + .04, u + .3, step + 1.3, step + 1.62, y + .004, m(L.PANEL, [0xe0b030, 0xd8d0c0, 0x3f7a9a][k * 90 % 3 | 0]), .95); }); } } // dirt at the foot, a poster, a painted number
  if (S.look && !V && dice(S.b.id + 'feet').is(K.feet)) { const k = dice(S.b.id + 'foot').of(S.look.feet), y = Math.min(.1, S.dg) + .004; for (const x of cuts) { const u = Math.min(W - pw, Math.max(0, x - pw / 2)); F.m.hush(() => { F.wall(u, u + pw, step, step + 1.05, y, m(L.PLASTER, k), .8, .95); F.wall(u, u + pw, step + 1.05, head, y, m(L.PLASTER, 0xe6e2d6), .95, .9); }); } } // blue feet and white above, as before many shops of the bike market
  for (const unit of units) { const { i, k: bays, shop: real, trade: grp, state } = unit;
    if (unit.real?.wall) { const id = G.shops[real?.id], w = unit.u1 - unit.u0 - .1, t = Math.min(w, 2.4); F.wall(unit.u0, unit.u1, step, head, 0, m(L.STAIN, 0xe4e0d4), .95, .85); F.m.hush(() => { F.wall(unit.u0, unit.u1, step, step + 1.05, .008, m(L.PLASTER, 0x2f6aa8), .8, .95); if (id != null) F.sign((unit.u0 + unit.u1 - t) / 2, (unit.u0 + unit.u1 + t) / 2, step + 1.3, step + 1.3 + t / 4, .02, G.rects[id], 0); }); continue; } // a white wall between two shops with the name of a bike painted on it
    const q = dice(S.b.id + ':' + e.a[0] + i), id = (real && G.shops[real.id]) ?? pickSign(S, S.b.row && grp === 'auto' ? G.group.row : grp === 'jewel' ? jewels(S) : G.group[grp], F, (unit.u0 + unit.u1) / 2, 0, unit.name), rect = real ? G.rects[id] : unit.boards ? printed(S, id, 'band' + e.a[0] + i, grp) : sheetOf(G, id, dice('ink' + S.b.id + i)() * 6 | 0) ?? G.rects[id], o_ = pierOf(S.b), a = unit.u0 + o_, z = unit.u1 - o_, bank = grp === 'bank' || grp === 'hotel', type = real?.front ?? (V || S.b.look === 'lane' && grp === 'jewel' ? 'glass' : undefined), within = V && !real, first_ = S.own ??= id, ware = waresOf(grp, G.group[grp], id, real, unit.real?.sells);
    unit.sign = id; unit.rect = rect; const open = state === 'open', w = z - a, room = gh - head - .18, full = w + o_ * 2 - .08, sh = Math.min(room, full / 3.4), sw = Math.min(full, sh * 4.4), D = Math.max(.04, stand > .5 ? stand : Math.min(most, q.of([.16, .24, .34])));
    // sign band: the board's own colour fills the whole bay
    const bare = !unit.boards || within, mute = unit.real?.plain /* a worn board without a name */, bg = parseInt((mute ?? rect[4]).slice(1), 16), lit = !bare && (real ? q.is(.8) : q.is(.62)), y0 = head + .04 + (room - sh) / 2; if (within) { const y = dice('within' + S.b.id + i), form = y(); if (form < .3) { const G2 = F.sub((a + z) / 2, 0, -V), k = Math.min(1.3, w / 2 - .1), v0 = head - .12 - k / 2; G2.box(-k - .04, k + .04, v0 - .04, v0 + k / 2 + .04, .02, .14, m(L.PANEL, shade(bg, .9)), 'b'); G2.sign(-k, k, v0, v0 + k / 2, lod ? .17 : .152, rect, 110); } /* a lit name over the door */
      else if (form < .68) { const H = F.sub(a + w * y.in(.2, .8), head - .86, -.34, Math.PI / 2), c = y.is(.7) ? 0xb3202a : parseInt(G.rects[id][4].slice(1), 16), t = c === 0xb3202a && sheetOf(G, id, 6) || G.rects[id]; H.box(-.42, .42, 0, .72, -.05, .05, m(L.PANEL, c, atNight(.35, 4)), '', 1); for (const u of [-.3, .3]) H.bar([u, .72, 0], [u, .86, 0], .012, m(L.METAL, DARK)); H.sign(-.4, .4, .26, .46, .056, t, 110); F.sub(a, 0, 0).m.hush(() => { const K_ = H.sub(0, 0, 0, Math.PI); K_.sign(-.4, .4, .26, .46, .056, t, 110); }); } } /* a small box across the walk */ else if (bare) { if (dice('painted' + S.b.id + i).is(K.painted)) F.sign((a + z) / 2 - sw * .42, (a + z) / 2 + sw * .42, y0, y0 + sh * .84, lod ? .03 : .014, rect, 0); } else F.box(a - o_ + .02, z + o_ - .02, head + .02, gh - .13, .02, D, m(L.PANEL, shade(bg, .92)), lod ? 'blu' : 'b', 1); if (!bare && !mute) { const wide = Math.min(full, sh * 5.2), mid = (a + z) / 2, r = rect, g = lit ? 90 : 14, dd = D + (lod ? .03 : .012), end = k => Object.assign(r.slice(), { 0: r[0] + k, 2: 1, id: r.id, from: r.from }); F.sign(mid - wide / 2, mid + wide / 2, y0, y0 + sh, dd, r, g); if (full - wide > .1) { F.sign(mid - full / 2, mid - wide / 2, y0, y0 + sh, dd, end(1), g); F.sign(mid + wide / 2, mid + full / 2, y0, y0 + sh, dd, end(r[2] - 2), g); } }
    const old = S.b.look === 'lane', strip = dice('strip' + S.b.id + i + e.a[0]), sc_ = shade(bg, 1.25); if (!bare && strip.is(S.look && !old ? .12 : .34) && S.D > .3) { const k = m(L.METAL, strip.of(NEON), atNight(.85)); F.m.hush(() => { F.box(a - .1, z + .1, gh - .16, gh - .12, D, D + .03, k, lod ? 'bulrt' : 'bu'); if (strip.is(.5)) F.box(a - .1, z + .1, head + .01, head + .045, D, D + .03, k, lod ? 'bulrt' : 'bt'); }); }
    if (!open) F.m.light(...F.at((a + z) / 2, 0, 1.6), strip.is(.5) ? sc_ : 0xffc890, lit ? .4 : .12, 6); // the board alone
    const crowded = old || /^(bikes|cream|brown|mall)$/.test(S.b.look); if (!open && crowded && (lod || dice('bulb' + S.b.id + i).is(.85))) { const b = dice('bulb' + S.b.id + i), u = (a + z) / 2; F.box(u - .3, u + .3, head - .09, head - .04, D + .02, D + .08, m(L.METAL, 0xfff0d2, atNight(1)), lod ? 'b' : ''); F.m.light(...F.at(u, -100, old ? b.in(1.8, 2.8) : b.in(3, 5)), S.b.look === 'mall' ? 0xe2eaff : 0xffd8a0, b.in(.7, 1), old ? b.in(5, 6.5) : b.in(7, 9)); } // a closed shop of a bazaar leaves a tube light on over its shutter
    if (S.D > D + .45 && q.is(.5)) nearOnly(F, S, () => F.m.fine(() => { for (let k = 0; k < 3; k++) { const x = a + w * (k + .5) / 3; F.bar([x, gh - .1, D], [x, gh + .02, D + .4], .014, m(L.METAL, DARK)); F.box(x - .07, x + .07, gh - .02, gh + .05, D + .34, D + .46, m(L.METAL, 0xffe0a8, 200), 'b'); } }));
    ((F, e) => { // the shop itself: at the wall, or behind the pillars
    F.m.quiet++; if (!open) { const old_ = q.of(SHUT), sc = unit.real?.paint ?? old_, sh_ = -Math.min(.2, (e.inner ?? 9) * .6), half = state === 'half' ? q.of([.7, 1, 1.35]) : 0; F.wall(a, z, step + half, head, sh_, m(L.SHUTTER, sc), .72, .6); if (half) F.wall(a, z, step, step + half, -Math.min(.6, e.inner ?? 9), (q(), m(ware[0], ware[1] ?? 0xffffff, 40)), .5, .4, [w / 2.4, .4]); if (!lod) { F.box(a, z, step + half, step + half + .09, sh_, sh_ + .08, m(L.METAL, shade(sc, .6)), 'b'); F.box(a, z, head - .28, head, sh_, .02, m(L.METAL, shade(sc, .8)), 'bt', .8); for (const x of [a + .3, z - .4]) F.box(x, x + .1, step + .12, step + .2, -.16, -.1, m(L.METAL, 0xd8b24a), 'b'); if (q.is(.3)) F.wall(a + w * .1, a + w * .1 + 1, step + .7, step + 1.7, -.17, m(L.POSTERS, 0xffffff), .8, .8, [.4, .4]); } F.m.quiet--; return; }
    const white = S.b.look === 'mall' && !bank && !/jewel|tea/.test(grp) && dice('white' + S.b.id + i).is(K.veranda ? .95 : .75), tone = white ? 0xe2eaff : warmth(grp, bank); // the new market is lit by white panels (film of November 2026)
    F.m.light(...F.at((a + z) / 2, 0, 1.9), tone, 1.05, 8); F.m.light(...F.at((a + z) / 2, 0, 3.4), sc_, .5, 7);
    { const far = dice('spill' + S.b.id + i + e.a[0]); if (old || far.is(.8)) F.m.light(...F.at((a + z) / 2 + far.in(-1, 1), -100, old ? far.in(1.6, 2.6) : far.in(5.5, 9)), tone, old ? far.in(1, 1.5) : far.in(.4, 1), old ? far.in(5, 7) : far.in(9, 13)); } // it falls on the pavement and the lane too, from each shop as strong as its lamps. 100 m down: light on the ground only, no halo
    const dusk = old || bazaar || !!S.b.real, walk = S.b.look === 'raja', /* the shops behind the arches of Raja Bazaar are lit by day too */ lit_ = x => dusk ? atNight(Math.min(1, x / 78)) : x, il = (q(), ware[0]), glow = q.of([70, 90, 110]), dim = grp === 'jewel' || grp === 'phone' || grp === 'health' ? .9 : q.in(.52, .72), deep = shopDepth(F, a, z, Math.min(e.inner ?? 9, dusk ? q.in(2.7, 4) : q.in(1.8, 2.6)), S.rooms ??= []), dep = lod ? Math.min(deep, .5) : deep, warm = bank ? 0xb8b1a2 : white || grp === 'health' || grp === 'phone' ? 0xf4f8ff : 0xffe6bd;
    F.wall(a, z, step, head, -dep, m(il, dusk && !old ? shade(ware[1] ?? shade(warm, dim), walk ? .92 : .7) : ware[1] ?? shade(warm, dim), lit_(ware[1] ? glow * .3 | 0 : PALE.has(il) ? glow * .5 | 0 : glow)), old || walk ? .5 : dusk ? .26 : .8, old || walk ? .64 : dusk ? .32 : 1, [Math.max(1, Math.round(w / 2.4)), 1]);
    nearOnly(F, S, () => { const dep = deep; // room: floor, ceiling, sides, a lamp, a counter
      const I = F, bare = ware[1] || ware[2], rm = m(L.PLASTER, dusk ? shade(warm, bare ? .5 : .6) : bare ? shade(warm, .74) : warm, lit_(glow * (bare ? .2 : .35) | 0)), /* plain walls shine more than shelves full of goods, so they get less light */ Q = (p, l) => F.m.face(p.map(k => I.at(...k)), [[0, 0], [1, 0], [1, 1], [0, 1]], l.c, old || walk ? .56 : dusk ? .4 : .8, l.l, 0, l.g);
      Q([[a, step, 0], [z, step, 0], [z, step, -dep], [a, step, -dep]], m(L.STONE, 0xcbbfa8, lit_(16))); Q([[a, head, -dep], [z, head, -dep], [z, head, 0], [a, head, 0]], rm); Q([[a, step, 0], [a, step, -dep], [a, head, -dep], [a, head, 0]], ware[1] || ware[2] ? rm : m(il, shade(warm, dim * .85), lit_(glow * (PALE.has(il) ? .3 : .6) | 0))); Q([[z, step, -dep], [z, step, 0], [z, head, 0], [z, head, -dep]], ware[1] || ware[2] ? rm : m(il, shade(warm, dim * .85), lit_(glow * (PALE.has(il) ? .3 : .6) | 0)));
      if (old && bare && dep > .9) for (const x of [a + .012, z - .012]) { const s = x < (a + z) / 2, y0 = step + .55, y1 = Math.min(head - .15, step + 2.25), p = [[x, y0, -.15], [x, y0, -dep + .1], [x, y1, -dep + .1], [x, y1, -.15]]; Q(s ? p : [p[1], p[0], p[3], p[2]], m(q.is(.6) ? L.GROCERY : L.POSTERS, 0xb9ad94, lit_(34))); } // pictures and shelves on the side walls of a bare room
      if (ware[2]) stock(F, ware[2], a, z, step, head - .12, -dep, dice('ware' + S.b.id + i + e.a[0]), glow);
      F.m.fine(() => { F.box(a + w * .2, z - w * .2, head - .1, head - .05, -dep * .55, -dep * .45, m(L.METAL, warm, 255), 'bt');
      if (unit.glass && bazaar && open) { const b = m(L.PLASTER, dice(S.b.id + 'foot').of(S.look.feet)), d = Math.max(a, Math.min(z - .95, unit.door[0])); for (const [u0, u1] of [[a, d], [d + .95, z]]) if (u1 - u0 > .2) F.box(u0, u1, step, step + .62, -.2, -.04, b, 'b', .85, .7); }
      if (unit.glass) { const g = m(L.METAL, bank ? 0xd9dcdc : q.of([0x2f3438, 0xd9dcdc, 0xb08a4a])), dr = Math.min(z - 1.1, Math.max(a + .06, unit.door[0])); for (const x of [a, z - .06, dr, dr + .95]) F.box(x, x + .06, step, head, -.16, -.08, g, 'tu', .9); for (const y of [step, step + 2.15, head - .06]) F.box(a, z, y, y + .06, -.15, -.09, g, 'b', .9); F.bar([dr + .82, step + .8, -.04], [dr + .82, step + 1.4, -.04], .02, m(L.METAL, 0xe8d9a8)); }
      else if (dep > 1.15 && !ware[2]) { F.box(a + .15, z - 1, step, step + .95, -.95, -.35, m(q.is(.5) ? L.TILE : L.WOOD, q.of([0xd9cdb4, WOOD, accent])), 'b', .9, .6); F.box(a + .1, z - .95, step + .95, step + 1, -1, -.3, m(L.STONE, 0x8d8a86), 'b', 1); }
      if (q.is(.4)) { const one = () => keeper(F, a + w * q.in(.25, .6), step, -dep * (ware[2] && ware[2] !== 'desk' ? .3 : .72), q, S.lod > 0); if (S.lod) F.m.fine(one); else one(); } });
    }); if (lod) F.wall(a, z, head - .5, head, -.2, m(L.PLASTER, 0x3a342e), .6);
    F.m.quiet--; if (!V && Dg - D > (/bikes|print/.test(S.b.street) ? .58 : .85) && (q.is(K.awning) ? !unit.real || unit.real.awning : unit.real?.awning)) P.awning(F, a, z, head + .02, D, q, lod, Dg - D - .02, !(e.low < Dg), bazaar || !!unit.real);
    if (!lod && !V && !(face && unit.glass) && Dg > .35 && !(ware[2] && ware[2] !== 'plates' && /home|office|health|phone/.test(grp))) F.m.fine(() => P.hanging(F, a, z, head - .02, Math.min(.12, Dg - .2), grp, strip));
    if (!lod && !V && !(face && unit.glass) && Dg > .9 && (e.low ?? 9) > .9) F.m.fine(() => P.goods(F, a, z, .95, grp, q, Math.min(Dg, e.low ?? 9), ware[2]));
    })(V ? F.sub(0, 0, -V) : F, V ? { ...e, inner: (e.inner ?? 3) - V } : e);
    if (V && open) nearOnly(F, S, () => F.m.fine(() => outside(F.sub(0, step, -V), unit, a, z, grp, V, S)));
  }
}

/** the veranda before the shops of Commercial Market (film yHsts0tdhkU, November 2026): round white pillars on square feet with a brown line, a floor of white
 *  tiles some steps above the paving, a white ceiling full of lamps, here and there a white iron rail. V: its depth behind the front of the house */
function veranda(F, W, n, bw, V, step, head, S, e) {
  const { lod } = S, q = dice('veranda' + S.b.id + e.a[0].toFixed(1)), white = m(L.PLASTER, q.of([0xf2efe8, 0xf2efe8, 0xe9e4d8, 0xdfe3e2])), tile = m(L.TILE, q.of([0xf1efe9, 0xe6e2d8, 0xdcdad6])), k = q.of([0x8a5a30, 0x8a5a30, 0x5a5650]), low = e.low ?? 9, n_ = low > 1.2 ? 4 : low > .74 ? 3 : low > .36 ? 2 : 1;
  const Q = (P, l, ao = 1) => F.m.face(P.map(p => F.at(...p)), [[0, 0], [W / 1.1, 0], [W / 1.1, V / 1.1], [0, V / 1.1]], l.c, ao, l.l, 0, l.g);
  Q([[0, step, .02], [W, step, .02], [W, step, -V], [0, step, -V]], m(tile.l, tile.c, atNight(.22, 4)), .95); Q([[0, head, -V], [W, head, -V], [W, head, 0], [0, head, 0]], m(L.PLASTER, 0xf6f5f0, atNight(.5, 4)), .82); // floor and ceiling
  Q([[.01, step, 0], [.01, step, -V], [.01, head, -V], [.01, head, 0]], m(white.l, white.c, atNight(.16, 4)), .8); Q([[W - .01, step, -V], [W - .01, step, 0], [W - .01, head, 0], [W - .01, head, -V]], m(white.l, white.c, atNight(.16, 4)), .8);
  const st = m(L.STONE, q.of([0xb9b4aa, 0x55585c, 0xa59c8e])); for (let i = 1; i < n_; i++) F.box(0, W, 0, step * (1 - i / n_), (i - 1) * .3, i * .3, st, 'bu', .95, .6); F.wall(0, W, 0, step, .02, st, .6, .95); // the steps run along the whole front
  const r = q.of([.17, .2, .23]), round = q.is(.75), rail = q.is(.35) ? q() * n | 0 : -1;
  for (let i = 0; i <= n; i++) { const u = Math.min(W - r - .1, Math.max(r + .1, i * bw)), d = -r - .1; if (lod) { F.box(u - r, u + r, step, head, d - r, d + r, white, 'btu', 1, .8); continue; } F.box(u - r - .09, u + r + .09, step, step + .55, d - r - .09, d + r + .09, white, '', 1, .8); if (round) { F.tube(u, d, step + .55, head, r, r * .96, 10, white, false, .9, 1); for (const v of [step + .57, step + 1.35]) F.tube(u, d, v, v + .06, r + .008, r + .008, 10, m(L.PLASTER, k), false); } else { F.box(u - r, u + r, step + .55, head, d - r, d + r, white, 'tu', 1, .85); F.box(u - r - .02, u + r + .02, step + 1.35, step + 1.42, d - r - .02, d + r + .02, m(L.PLASTER, k), ''); }
    if (i === rail && i < n) F.m.fine(() => { const w = m(L.METAL, 0xf0f0ec), a = u + r + .1, z = Math.min(W - .2, (i + 1) * bw - r - .1); for (const v of [step + .12, step + .88]) F.box(a, z, v, v + .04, -.12, -.08, w, ''); for (let x = a; x < z; x += .16) F.box(x, x + .02, step + .12, step + .88, -.11, -.09, w, 'tu'); }); }
  if (!lod) F.m.fine(() => { for (let u = .8; u < W - .4; u += 1.6) F.box(u - .3, u + .3, head - .03, head - .005, -V * .5 - .15, -V * .5 + .15, m(L.PANEL, 0xffffff, atNight(1, 4)), 't'); });
  F.m.light(...F.at(W / 2, 0, .5), 0xe6edff, 1.1, 8); for (let u = 2; u < W; u += 5) F.m.light(...F.at(u, -100, 2.2), 0xe6edff, .8, 8);
}
/** what stands under the roof beside a shop door: clothes on a rail, dummies, printed cloth, walls of shoes, a glass case with gold. The door stays free */
function outside(F, unit, a, z, grp, V, S) {
  const q = dice('outside' + S.b.id + unit.i + unit.u0.toFixed(1)), [d0, d1] = unit.door, left = d0 - a, right = z - d1, side = left > right ? (a + d0) / 2 : (d1 + z) / 2, free = Math.max(left, right); if (free < 1.75 || V < 1.2 || q.is(.25)) return;
  const make = grp === 'shoes' ? shoeWall : grp === 'jewel' ? glassCase : /cloth|modern|landa/.test(grp) ? q.of([P.rack, P.rack, dummies, swatch]) : null; if (make) make(F.sub(side, 0, .42), q, false);
}

/** how deep a shop may be: at a corner its room must not run into the room of the front round the corner */
function shopDepth(F, a, z, deep, rooms) {
  const box = d => [[a, 0], [z, 0], [z, -d], [a, -d]].map(([u, k]) => { const p = F.at(u, 0, k); return [p[0], p[2]]; });
  const apart = (A, B) => [A, B].some(P => P.some((p, i) => { const q = P[(i + 1) % 4], l = Math.hypot(q[0] - p[0], q[1] - p[1]), side = X => X.map(c => ((c[0] - p[0]) * (q[1] - p[1]) - (c[1] - p[1]) * (q[0] - p[0])) / l), m1 = side(A), m2 = side(B); return Math.max(...m1) < Math.min(...m2) + .02 || Math.max(...m2) < Math.min(...m1) + .02; }));
  while (deep > .4 && rooms.some(b => !apart(box(deep), b))) deep -= .15; rooms.push(box(deep)); return deep;
}
const pickKind = (S, q) => S.b.trade && q.is(.8) ? S.b.trade : q.of(MIX[S.zone] ?? MIX.mid), hex = c => '#' + c.toString(16).padStart(6, '0');
/** the drawing of a name as a printed sheet, one of six pale ones or (k = 6) white letters on red. null: the name has no such sheet */
const sheetOf = (G, id, k) => { const r = G.rects[id], v = G.prints?.get(r[0] + '_' + r[1]); return v ? G.rects[v[k]] : null; };
/** that sheet for this place, or the board in the colours of its trade */
const printed = (S, id, seed, grp) => { const q = dice('print' + S.b.id + seed); return S.b.look !== 'lane' && grp !== 'jewel' && q.is(S.K.pale) && sheetOf(S.c.signs, id, q() * 6 | 0) || S.c.signs.rects[id]; };
/** the boards above the band of a shop: its own name once more, larger, or the business upstairs. A board is fixed to the front of its shop and is never
 *  wider than that shop. How many: src/city/fronts.js. On a house without an upper floor the second board stands on the edge of the roof */
function hang(F, units, spare, W, h, gh, fh, S, Du, style, tower) {
  const { lv, K } = S, G = S.c.signs, flat = /glass|plaza/.test(style) ? .12 : .34, d = style === 'gallery' ? S.deck + .03 : Math.max(.03, Math.min(flat, Du - .14)), town = !!S.look;
  for (let f = 1; f <= 2; f++) for (const u of units) {
    const q = dice('hang' + S.b.id + F.o[0].toFixed(1) + u.i + '/' + f), up = f < lv, real = up && spare.shift(); if (!real && u.boards <= f || Du < .15 && up || !up && (f > 1 || S.b.low)) continue;
    const room = u.u1 - u.u0 - .16, own = !real && (!up || q.is(/bikes|print|auto/.test(u.trade) ? .6 : .3)), tall = up ? Math.min(fh * q.of(own ? [.5, .6, .68] : [.3, .38, .5]), 1.7) : q.in(.8, 1.3), w = Math.min(room * q.in(.84, 1), tall * 4), sh = w / 4; if (w < 1.2) { if (real) spare.unshift(real); continue; }
    const id = real ? G.shops[real.id] : own ? u.sign : pickSign({ ...S, R: q }, S.b.street === 'gold' ? jewels(S) : G.group[q.of(UPSTAIRS)], F, (u.u0 + u.u1) / 2, f), a = u.u0 + .08 + (room - w) * q.of([0, .5, .5, 1]), v = up ? gh + (f - 1) * fh + .1 + (fh - sh - .35 > .2 ? q.of([0, 0, .15, .35]) : 0) : h + .1, hits = tower >= 0 && a < tower + 2.65 && a + w > tower - .05; if (hits && !real) continue;
    const d1 = up ? hits ? Math.min(.47, Du - .13) : d : -.1; board(F, a, a + w, v, v + sh, d1, d1 + .12, real ? id : own ? u.rect : printed(S, id, 'up' + u.i + f), S, q.is(town ? .34 : .5) ? 65 : 0, up && !real && town && q.is(.12) ? q.in(-.025, .025) : 0);
  }
}
const warmth = (g, bank) => bank ? 0x8f8c80 : g === 'health' || g === 'phone' ? 0xaab8c8 : g === 'food' || g === 'tea' || g === 'jewel' ? 0xffb868 : 0xffd2a0;

function houseBase(F, W, n, bw, gh, S) {
  const { R, lod } = S; F.wall(0, W, 0, gh, 0, S.skin, .55, .9); F.box(0, W, 0, .6, 0, .06, m(L.STONE, 0x8f857a), 'bu', .8, .5); const door = R() * n | 0;
  for (let i = 0; i < n; i++) { const u = i * bw, w = Math.min(1.6, bw * .5); if (i === door) { F.wall(u + bw / 2 - .8, u + bw / 2 + .8, 0, 2.4, .03, m(L.PANEL, R.of([0x2f4a3f, 0x5a2a22, 0x33404a])), .7, .9); F.box(u + bw / 2 - 1.1, u + bw / 2 + 1.1, 2.5, 2.65, 0, Math.min(.9, S.dg), m(L.PLASTER, S.trim), 'b'); } else opening(F, u + (bw - w) / 2, u + (bw + w) / 2, 1, 2.3, S, 1); }
  if (S.dg > 1.95 && W > 7 && !(S.low < 1.8)) { // boundary wall, painted gate and flowers over the top. Not where a yard wall of the plan stands before the house
    const D = 1.6, t = m(L.PLASTER, S.R.of([S.wall, 0xe6d5b0, S.trim])), g0 = Math.min(W - 3.75, W * R.in(.25, .6)), g1 = g0 + 3.2, g = m(L.PANEL, R.of([0x1f4a3c, 0x5a1f22, 0x24405c, 0x3a3a3e])), cap = m(L.STONE, 0xb0a695);
    for (const [a, z] of [[0, g0], [g1, W]]) if (z - a > .3) { F.box(a, z, -1, 1.75, D - .14, D + .06, t, '', 1, .6); F.box(a - .03, z + .03, 1.75, 1.86, D - .2, D + .12, cap, 'u', 1); if (z - a > 1.3) nearOnly(F, S, () => { if (R.is(.6)) for (let i = 0; i < (z - a) * 2.2; i++) P.leafy(F, R.in(a + .55, Math.max(a + .56, z - .55)), R.in(1.45, 1.8), D + R.in(-.05, .02), .3, R, R.is(.6) ? 0xc8326e : 0x3f7a35); }); }
    for (const u of [g0 - .4, g1]) { F.box(u, u + .4, -1, 2.3, D - .22, D + .16, t, '', 1, .6); F.box(u - .06, u + .46, 2.3, 2.42, D - .28, D + .22, cap, '', 1); if (!lod) P.ball(F, u + .2, 2.56, D - .03, .13, m(L.METAL, 0xfff0cc, 110)); }
    F.box(g0, g1, .08, 2.0, D - .06, D, g, '', 1, .7); if (!lod) { F.box(g0 + 1.58, g0 + 1.62, .08, 2, D, D + .03, m(L.METAL, 0x1c1c1e), 'b'); for (let i = 0; i < 12; i++) F.bar([g0 + .14 + i * .265, 2.0, D - .03], [g0 + .14 + i * .265, 2.18, D - .03], .014, g); }
  }
}

function roof(mesh, poly, E, main, S) {
  const { R, lod, top, b } = S, y = top, T = clip(poly), base = mesh.n; for (const p of poly) mesh.v(p[0], y, p[1], 0, 1, 0, p[0] / 3, p[1] / 3, 0xa39a8e, .8, L.CONCRETE); for (let i = 0; i < T.length; i += 3) mesh.tri(base + T[i], base + T[i + 1], base + T[i + 2]);
  const ph = lod === 2 ? .9 : R.of([.75, .95, 1.1]), pm = m(S.style === 'glass' ? L.PANEL : L.PLASTER, S.style === 'glass' ? S.trim : shade(S.wall, .96));
  const kind = lod === 2 || b.civic || b.low ? 'solid' : R.of(['solid', 'solid', 'jali', 'rail', main?.len > 6.5 ? 'solid' : 'steps', 'broken', 'broken']);
  if (lod < 2) for (const e of E) { const h = top - e.g; if ((e.hide ?? 0) > h + ph) continue; const F = new Frame(mesh, e.a[0], y, e.a[1], e.rx, e.rz), cap = m(L.PLASTER, S.trim), solid = kind === 'solid' || kind === 'steps' || !e.street;
    if (kind === 'broken' && e.street) { const q = dice(b.id + 'top' + e.a[0]); for (let u = 0; u < e.len - .02;) { let w = q.in(.8, 2.8); if (e.len - u - w < .5) w = e.len - u; F.box(u, u + w, 0, q.of(b.low ? [.18, .4, .6] : [.18, .4, .65, .85, 1, 1.05]), u < .3 || u + w > e.len - .3 ? -.04 : -.16, 0, q.is(.45) ? pm : m(L.BRICK, shade(S.wall, .82)), 'u', 1); u += w; } continue; } // bricks have fallen out
    F.wall(0, e.len, 0, solid ? ph : .3, 0, pm, .9, 1); if (e.len < 1 || lod && S.look && !e.street) continue; F.box(0, e.len, solid ? ph : .3, (solid ? ph : .3) + .08, -.08, .06, cap, 'u', 1); if (lod === 0 && solid) F.m.hush(() => F.m.face([F.at(e.len, 0, -.08), F.at(0, 0, -.08), F.at(0, ph, -.08), F.at(e.len, ph, -.08)], [[0, 0], [1, 0], [1, -.3], [0, -.3]], pm.c, .8, L.PLASTER)); if (solid && kind !== 'steps' || !e.street) continue;
    if (kind === 'steps') { const q = Math.min(3.4, e.len * .5), u = (e.len - q) / 2; F.box(u, u + q, ph, ph + .55, -.08, .04, pm, 'u', 1); F.box(u + q * .22, u + q * .78, ph + .55, ph + 1.05, -.08, .04, pm, 'u', 1); F.box(u + q * .2, u + q * .8, ph + 1.05, ph + 1.13, -.1, .06, cap, '', 1); }
    else if (kind === 'jali') { F.m.hush(() => { F.wall(0, e.len, .38, ph, -.02, m(L.JALI, 0xffffff), 1, 1, [Math.max(1, Math.round(e.len / .8)), 1]); F.m.face([F.at(e.len, .38, -.1), F.at(0, .38, -.1), F.at(0, ph, -.1), F.at(e.len, ph, -.1)], [[0, 1], [e.len / .8, 1], [e.len / .8, 0], [0, 0]], 0xffffff, .8, L.JALI); }); F.box(0, e.len, ph, ph + .09, -.1, .05, cap, '', 1); }
    else railing(F, 0, e.len, .38, -.02, S, 'bars', ph - .3);
  }
  if (b.look === 'raja' && main && lod < 2 && S.lv > 2 && dice(b.id + 'sun').is(.4)) { P.sunDeck(new Frame(mesh, main.a[0] + main.rx * .3 - main.nx * .3, y, main.a[1] + main.rz * .3 - main.nz * .3, main.rx, main.rz), main.len - .6, dice(b.id + 'deck')); return; } // the frame fills the front of the roof
  if (!main && b.dist > 160 && R.is(.5)) return;
  if (b.low || !b.civic && S.shopish && dice(b.id + 'bare').is(.32)) return; // under the Metro no room for anything on a roof. Some roofs carry nothing
  // a frame along the longest side so that roof things stand square to the building
  const e = main ?? E.slice().sort((x, z) => z.len - x.len)[0], cx = poly.reduce((s, p) => s + p[0], 0) / poly.length, cz = poly.reduce((s, p) => s + p[1], 0) / poly.length, F = new Frame(mesh, cx, y, cz, e.rx, e.rz), small = Math.min(e.len, Math.abs(area(poly)) / e.len);
  if (small < 3) return;
  const at = (hw, hd = hw) => { for (let k = 0; k < 9; k++) { const u = R.in(-.4, .4) * e.len, d = R.in(-.4, .34) * small; if ([[0, 0], [hw, hd], [-hw, hd], [hw, -hd], [-hw, -hd], [hw, 0], [-hw, 0], [0, hd], [0, -hd], [hw * .5, hd], [-hw * .5, hd], [hw * .5, -hd], [-hw * .5, -hd]].every(([a, c]) => { const p = F.at(u + a, 0, d + c); return inside(poly, p[0], p[2]); }) && !poly.some(p => { const x = p[0] - cx, z = p[1] - cz; return Math.abs(x * e.rx + z * e.rz - u) < hw && Math.abs(z * e.rx - x * e.rz - d) < hd; })) return [u, d]; } return null; }; // the whole thing must stand on the roof
  const roofTank = f => { if (lod === 1) lesser(mesh, () => P.tank(f, R, lo, true)); else P.tank(f, R, lo); };
  let q; const lo = lod > 0 || !!S.look || handheld.on; // roofs of the narrow town streets are hardly seen from the saddle
  if (R.is(.62) && small > 6 && (q = at(1.9, 1.8))) { const w = R.in(2.2, 3.2), g = F.sub(q[0], 0, q[1]), h = 2.5; g.box(-w / 2, w / 2, 0, h, -1.5, 1.5, m(L.PLASTER, shade(S.wall, .93)), 'u', 1, .75); g.box(-w / 2 - .2, w / 2 + .2, h, h + .14, -1.7, 1.7, m(L.CONCRETE, 0xa39a8e), '', 1); if (!lo) g.wall(-.4, .5, 0, 2, 1.52, m(L.WOOD, 0x5f7a6c)); if (R.is(.6)) roofTank(g.sub(R.in(-.2, .2), h + .14, 0)); }
  const tanks = R.of([1, 1, 2, 3]); for (let i = 0; i < tanks; i++) if (q = at(1.05)) roofTank(F.sub(q[0], 0, q[1]));
  if (lod === 2) return;
  if (S.style === 'frame' && main) for (let i = 0; i <= Math.round(e.len / 3.5); i++) { const g = new Frame(mesh, e.a[0], y, e.a[1], e.rx, e.rz), u = Math.min(e.len - .5, i * 3.5 + .5); if (![u - .25, u + .25].every(k => { const p = g.at(k, 0, -.45); return inside(poly, p[0], p[2]); })) continue; g.box(u - .16, u + .16, 0, ph + .7, -.36, -.04, m(L.CONCRETE, 0xa79f94), 'u'); nearOnly(F, S, () => { for (const [a, d] of [[-.1, -.3], [.1, -.3], [-.1, -.1], [.1, -.1]]) g.bar([u + a, ph + .7, d], [u + a * 1.5 + R.in(-.06, .06), ph + .7 + R.in(.7, 1.3), d], .014, m(L.METAL, 0x7a3f28)); }); }
  const can = main && S.shopish && S.lv > 1 && main.len > 6.5, ad = can ? advert(S, 'roof') : null, t = dice(b.id + 'top'), form = ad != null ? 'ad' : can && t.is(S.K.roof) ? t.of(['own', 'own', 'tall', 'worn']) : null; if (form) { const w = Math.min(main.len * .85, R.of([5, 6, 8, 10])), g = new Frame(mesh, main.a[0], y, main.a[1], main.rx, main.rz), u0 = (main.len - w) / 2; if ([0, .25, .5, .75, 1].flatMap(k => [-.8, -2.9, -5].map(d => [u0 - .25 + (w + .5) * k, d])).every(([a, c]) => { const p = g.at(a, 0, c); return inside(poly, p[0], p[2]); })) { const G = S.c.signs, at = (u, x) => g.sub(u, ph, -2.2, x), a = R.in(-.1, .1);
    if (form === 'ad') P.billboard(at(u0, a), w, w / 2, G.rects[ad], lo); else if (form === 'worn') P.billboard(at(u0, a), w * .8, w * .4, null, lo, t); // torn: only rests of paper
    else if (form === 'tall') for (let i = 0, n = w > 5 ? 2 : 1; i < n; i++) P.billboard(at(u0 + (w - 1.3) * (n > 1 ? i : .5), a), 1.2, 3.6, G.rects[pickSign({ ...S, R: t }, G.tall, g, main.len / 2 + i * 9, 1)], lo); // one word, upright
    else P.billboard(at(u0, a), Math.min(w, 7.2), Math.min(w, 7.2) / 4, G.rects[S.own ?? pickSign({ ...S, R: t }, G.group[pickKind(S, t)], g, main.len / 2, 1)], lo); } }
  if (!lo) { if (R.is(.6) && (q = at(.95))) F.m.hush(() => P.dish(F.sub(q[0], 0, q[1], R() * 6), R)); if (R.is(.22) && small > 8 && (q = at(2.3, 1.1))) P.solar(F.sub(q[0], 0, q[1]), R); if (R.is(.3) && main) P.flags(new Frame(mesh, main.a[0] + main.rx * .6 - main.nx * .2, y, main.a[1] + main.rz * .6 - main.nz * .2, main.rx, main.rz), main.len - 1.2, ph, R); }
}
