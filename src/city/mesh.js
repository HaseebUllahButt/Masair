// Plain number crunching: collects flat-shaded quads for the one shared city material. Runs in the worker.
// One vertex = position, normal, uv, colour (sRGB) + shade, and [layer, sign?, glow, sway].
// glow 0..255 shines by day too (and more at night). atNight(level 0..1, kind 0..7) shines only with the lamps:
// kind 0 to 3 warm bulbs, 4 and 5 white tubes, 6 a string of small lights, 7 a television; on plain layers the own colour shines.
import { PRINTS, PRINTED } from './fronts.js';
export const L = { PLASTER: 0, CONCRETE: 1, BRICK: 2, TILE: 3, SHUTTER: 4, WINDOW: 5, SHEET: 6, STONE: 7, WOOD: 8, CLOTH: 9, PAVE: 10, GROCERY: 11, CLOTHES: 12, MEDS: 13, KITCHEN: 14, METAL: 15, PHONES: 16, GOLD: 17, POSTERS: 18, PANEL: 19, BARK: 20, LEAF: 21, OFFICE: 22, STAIN: 23, FARWALL: 24, FARSHOP: 25, GRILLE: 26, ARCH: 27, SWEETS: 28, ROLLS: 29, SHOES: 30, TOOLS: 31, BOOKS: 32, BARBER: 33, JALI: 34, ROAD: 35 };
// metres covered by one repeat of each layer
export const SIZE = [3, 3, 1.5, 1.1, 1.1, 1, 1.2, 1.6, 1.2, 1.5, 1.6, 2.4, 2.4, 2.4, 2.4, 2, 2, 2, 3, 2.4, 1.2, 1.6, 1, 3, 1, 1, 1, 1, 2.4, 2.4, 2.4, 2.4, 2.4, 2.4, .8, 3];

/** on: the builder draws for a phone. Round things get fewer sides, far small things go to the part of a block that is left out from FAR_SMALL metres on.
 *  All dice fall as on a PC, so the street is the same one */
export const handheld = { on: false }, FAR_SMALL = 90, FAR_FINE = 170; // FAR_FINE: the same on a PC. A shopkeeper or an air conditioner is 5 points high there
/** a block far away is drawn without its thin parts: [from so many metres on, parts thinner than so many metres are left out]. There such a part is
 *  smaller than one dot of the screen. Poles, corners of houses and other upright things taller than TALL stay */
export const SLIM = [[170, .147], [280, .247], [440, .397]], TALL = 4.97; // a little beside round numbers: many parts are exactly 15 cm thick, and rounding in the saved plan must not decide
export const atNight = (level, kind = 0) => 256 + (Math.max(1, Math.min(15, Math.round(level * 15))) << 3 | kind & 7);
/** the same answer at every distance: windows are lit or dark by where they are. 0..1 */
export const chance = (x, y, z) => { const s = Math.sin(Math.round(x * 2) * 12.99 + Math.round(y * 2) * 78.23 + Math.round(z * 2) * 37.72) * 43758.55; return s - Math.floor(s); };

const WHITE = { 16: 1, 8: .86, 0: .7 };
export class Mesh {
  constructor(n = 4096) { this.n = 0; this.t = 0; this.room(n); this.idx = new Uint32Array(n * 2); this.quiet = 0; this.soft = []; this.lights = []; this.small = 0; this.tiny = []; this.off = 0; this.day = false; this.ids = new Set(); this.plants = []; } // ids: the written signs on it
  /** a soft pool of light on the ground: colour as 0xrrggbb, power about 0.5 for a shop, radius in metres */
  /** dim: a street of the town, where the lamps of many shops fall on the same narrow ground. How much of the light stays there, and it is nearer to white, or the road looks like sand and white clothes have no folds */
  light(x, y, z, c, power, radius) { if (this.off) return; if (this.dim) power *= this.dim; const f = i => { const v = ((c >> i & 255) / 255) ** 2.2; return (this.dim ? v + (WHITE[i] - v) * .45 : v) * power; }; this.lights.push(x, y, z, f(16), f(8), f(0), radius); }
  /** a small plant that the page draws with the trees (trees.js): number in PLANTS (foliage.js), foot, half widths and height, turn, tone 0 to 1 */
  plant(kind, x, y, z, w, h, d, turn, tone) { if (!this.off) this.plants.push(kind, x, y, z, w, h, d, turn, tone); }
  /** what fn draws throws no shadow: flat pictures, room insides, thin rails */
  hush(fn) { this.quiet++; fn(); this.quiet--; }
  /** small parts that only matter within some 35 m: they are left out of the draw further away */
  fine(fn) { this.small++; fn(); this.small--; }
  /** fn makes all its choices but draws nothing: so the simpler form of a building stays the same building */
  ghost(fn) { this.off++; fn(); this.off--; }
  room(n) {
    const g = (T, k, o) => { const a = new T(n * k); if (o) a.set(o); return a; };
    this.pos = g(Float32Array, 3, this.pos); this.nor = g(Int8Array, 4, this.nor); this.uv = g(Float32Array, 2, this.uv); this.col = g(Uint8Array, 4, this.col); this.aux = g(Uint8Array, 4, this.aux); this.cap = n;
  }
  v(x, y, z, nx, ny, nz, u, v, c, ao, layer, sign = 0, glow = 0, sway = 0) {
    if (this.off) return 0; if (this.n === this.cap) this.room(this.cap * 2);
    // day: a shop room that its tubes light by day too. Every wall, shelf and person in it gets the same light (material.js says how much), and by night it stays as it was
    if (this.day && !sign && glow !== 255) glow = 263 | Math.round(15 * Math.sqrt(Math.min(1, glow > 255 ? (glow >> 3 & 15) / 15 : (glow / 255) ** 2 * 1.55))) << 3; // kind 7: the light of the night, on a finer scale
    const i = this.n++, p = i * 3, q = i * 4;
    this.pos[p] = x; this.pos[p + 1] = y; this.pos[p + 2] = z; this.nor[q] = nx * 127; this.nor[q + 1] = ny * 127; this.nor[q + 2] = nz * 127; this.uv[i * 2] = u; this.uv[i * 2 + 1] = v;
    this.col[q] = c >> 16; this.col[q + 1] = c >> 8 & 255; this.col[q + 2] = c & 255; this.col[q + 3] = ao < 0 ? 0 : ao > 1 ? 255 : ao * 255;
    this.aux[q] = layer; this.aux[q + 1] = sign; this.aux[q + 2] = this.raw ? glow : glow < 256 ? glow >> 1 : glow - 128; this.aux[q + 3] = sway; return i;
  }
  tri(a, b, c) { if (this.off) return; if (this.small) { this.tiny.push(a, b, c); return; } if (this.quiet) { this.soft.push(a, b, c); return; } if (this.t + 3 > this.idx.length) { const o = this.idx; this.idx = new Uint32Array(o.length * 2); this.idx.set(o); } this.idx[this.t++] = a; this.idx[this.t++] = b; this.idx[this.t++] = c; }
  quad(a, b, c, d) { this.tri(a, b, c); this.tri(a, c, d); }
  /** four corners, counter-clockwise from outside, uvs [u,v] each, shade per corner */
  face(P, UV, c, ao, layer, sign = 0, glow = 0, sway = 0) {
    const [a, b, d] = [P[0], P[1], P[P.length - 1]], ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = d[0] - a[0], vy = d[1] - a[1], vz = d[2] - a[2];
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; let l = Math.hypot(nx, ny, nz); if (l < 1e-9 && P.length > 3) { const e = P[2]; nx = uy * (e[2] - a[2]) - uz * (e[1] - a[1]); ny = uz * (e[0] - a[0]) - ux * (e[2] - a[2]); nz = ux * (e[1] - a[1]) - uy * (e[0] - a[0]); l = Math.hypot(nx, ny, nz); } if (l < 1e-9) { ny = l = 1; nx = nz = 0; } nx /= l; ny /= l; nz /= l; // a face without a direction would turn the picture black
    const i = this.n; for (let k = 0; k < P.length; k++) this.v(P[k][0], P[k][1], P[k][2], nx, ny, nz, UV[k][0], UV[k][1], c, ao.length ? ao[k] : ao, layer, sign, glow, sway);
    for (let k = 1; k + 1 < P.length; k++) this.tri(i, i + k, i + k + 1);
  }
  /** the triangles sorted by how far they are drawn: one list for each step of SLIM. The points of one flat piece follow each other and share its first corner */
  slim(list, n) {
    const out = SLIM.map(() => []), p = this.pos, d = (a, b) => Math.hypot(p[a] - p[b], p[a + 1] - p[b + 1], p[a + 2] - p[b + 2]);
    for (let i = 0, e; i < n; i = e) {
      const a = list[i] * 3; let area = 0, long = 0, rise = 0; e = i;
      do { const b = list[e + 1] * 3, c = list[e + 2] * 3, x = p[b] - p[a], y = p[b + 1] - p[a + 1], z = p[b + 2] - p[a + 2], X = p[c] - p[a], Y = p[c + 1] - p[a + 1], Z = p[c + 2] - p[a + 2]; area += Math.hypot(y * Z - z * Y, z * X - x * Z, x * Y - y * X) / 2; long = Math.max(long, d(a, b), d(b, c), d(a, c)); rise = Math.max(rise, Math.abs(y), Math.abs(Y)); e += 3; } while (e < n && list[e] === list[i] && list[e + 1] === list[e - 1]);
      const k = rise > TALL && rise > long * .9 ? SLIM.length - 1 : SLIM.findLastIndex(q => area >= q[1] * long); if (k >= 0) for (let l = out[k]; i < e; i++) l.push(list[i]);
    }
    return out;
  }
  /** far: also makes the short lists for a block far away (SLIM): one more list behind the full one, solid parts from thin to thick, then the others from
   *  thick to thin. So each short list is one stretch of it: [from, solid, all]. all: where the full list ends */
  done(ox, oy, oz, far = false) {
    if (!this.t && this.plants.length) { const i = this.v(ox, oy, oz, 0, 1, 0, 0, 0, 0, 0, 0); this.tri(i, i, i); } /* a piece of nothing but plants still needs a shape */ const n = this.n, big = n > 65535, hard = this.t, whole = hard + this.soft.length + this.tiny.length, less = far ? [...this.slim(this.idx, hard), ...this.slim(this.soft, this.soft.length).reverse()] : [], slim = [], size = less.map(l => l.length), all = new (big ? Uint32Array : Uint16Array)(size.reduce((a, b) => a + b, whole)); all.set(this.idx.subarray(0, hard)); all.set(this.soft, hard); all.set(this.tiny, hard + this.soft.length); let at = whole; for (const l of less) { all.set(l, at); at += l.length; }
    if (far) for (let i = 0, from = whole, S = SLIM.length, sum = (a, b) => size.slice(a, b).reduce((x, y) => x + y, 0); i < S; from += size[i++]) slim.push([from, sum(i, S), sum(i, 2 * S - i)]);
    const pos = this.pos.slice(0, n * 3); let y0 = 1e9, y1 = -1e9, x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9;
    for (let i = 0; i < n * 3; i += 3) { const x = pos[i] -= ox, y = pos[i + 1] -= oy, z = pos[i + 2] -= oz; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; if (z < z0) z0 = z; if (z > z1) z1 = z; }
    return n ? { pos, nor: this.nor.slice(0, n * 4), uv: this.uv.slice(0, n * 2), col: this.col.slice(0, n * 4), aux: this.aux.slice(0, n * 4), idx: all, cast: hard, mid: hard + this.soft.length, all: whole, slim, plants: this.plants.length ? new Float32Array(this.plants) : null, box: [x0, y0, z0, x1, y1, z1] } : null;
  }
}

/** gives every sign its number: the shader finds the colours by it */
export const openSheet = s => { sheets(s); s.rects.forEach((r, i) => { r.id = i; }); golden(s); return s; };
/** The gold streets have some 400 jewellers. Each name of GOLDEN (dev/sign-names.js) with each trade is a board of its own, so no name comes back. The sheet holds every
 *  line once; such a board only points to its two lines and needs no row in the colour table. The number of a board: trade x names + name, as src/town/shop-names.js deals them */
function golden(s) {
  if (!s.gold || s.group.gold) return; const { names, trades } = s.gold, all = s.group.gold = [], at = i => s.rects[i];
  for (let t = 0; t < trades.length; t++) names.forEach(([ur, ...own], n) => { const [look, id] = own[t % own.length], a = at(id), b = at(trades[(t + n) % trades.length][ur][look]); all.push(s.rects.length); s.rects.push(Object.assign([...a], { id: a.id, lines: [[b, 0, .375], [a, .375, 1]] })); });
}
/** the names of the trades below hang as printed sheets too: the same letters in the colours of PRINTS (fronts.js), as new rows at the end of the colour
 *  table (4096 rows in material.js). s.prints: place of a name on the sheet -> its new rows. The page and the workers both call this, so the numbers agree */
export function sheets(s) {
  if (s.prints) return s; s.prints = new Map(); let n = 0;
  for (const g of PRINTED) for (const i of s.group[g] ?? []) { const [x, y, w, h] = s.rects[i], at = x + '_' + y; if (s.prints.has(at)) continue; const own = []; n++; for (let k = 0; k < 6; k++) { own.push(s.rects.length); s.rects.push(Object.assign([x, y, w, h, ...PRINTS[(n * 3 + k) % PRINTS.length]], { from: i })); } own.push(s.rects.length); s.rects.push(Object.assign([x, y, w, h, '#b3202a', '#ffffff', '#ffffff'], { from: i })); s.prints.set(at, own); }
  if (s.rects.length > 4096) throw new Error('more signs than the colour table holds'); return s;
}
const GLASS = new Set([L.WINDOW, L.GRILLE, L.OFFICE, L.FARWALL]), KINDS = [0, 0, 1, 1, 2, 2, 3, 4, 4, 5, 7];
/** white and cream signs shine less after dark, or their text drowns in the light. Yellow is a colour, not pale */
const pale = c => !!c && [1, 3, 5].every(i => parseInt(c.slice(i, i + 2), 16) > 153);
/** A local frame standing on the ground: u to the right, v up, d outwards (towards the viewer). */
export class Frame {
  constructor(mesh, x, y, z, rx, rz) { this.m = mesh; this.o = [x, y, z]; this.rx = rx; this.rz = rz; this.nx = -rz; this.nz = rx; }
  /** w = the length of a wall: nothing drawn on it may pass its two ends */
  at(u, v, d) { if (this.w !== undefined) u = u < 0 ? 0 : u > this.w ? this.w : u; return [this.o[0] + this.rx * u + this.nx * d, this.o[1] + v, this.o[2] + this.rz * u + this.nz * d]; }
  sub(u, v, d, turn = 0) { const p = this.at(u, v, d), c = Math.cos(turn), s = Math.sin(turn); return new Frame(this.m, p[0], p[1], p[2], this.rx * c + this.nx * s, this.rz * c + this.nz * s); }
  uv(mat, u, v) { if (mat.s) return [u / mat.s[0], -v / mat.s[1]]; const s = SIZE[mat.l]; return [u / s, -v / s]; } // mat.s: this wall has bricks of its own size
  /** upright wall piece facing out. ao = shade at the bottom and at the top */
  wall(u0, u1, v0, v1, d, mat, a0 = 1, a1 = a0, fit) {
    if (u1 - u0 < .01 || v1 - v0 < .01) return;
    let g = mat.g ?? 0; if (!g && GLASS.has(mat.l)) { const q = this.at((u0 + u1) / 2, (v0 + v1) / 2, 0), k = chance(...q), wide = mat.l === L.OFFICE || mat.l === L.FARWALL; if (wide || k < .42) g = atNight(wide ? .8 : .45 + k * 1.3, wide ? k * 8 | 0 : KINDS[k * 97 % 1 * KINDS.length | 0]); } // who is at home
    const t = fit ? [[0, fit[1]], [fit[0], fit[1]], [fit[0], 0], [0, 0]] : [this.uv(mat, u0, v0), this.uv(mat, u1, v0), this.uv(mat, u1, v1), this.uv(mat, u0, v1)];
    this.m.face([this.at(u0, v0, d), this.at(u1, v0, d), this.at(u1, v1, d), this.at(u0, v1, d)], t, mat.c, [a0, a0, a1, a1], mat.l, 0, g);
  }
  /** a sign picture: r = [x, y, w, h, colours] from sheet.json, opened with openSheet() */
  sign(...a) { this.m.hush(() => this.picture(...a)); }
  picture(u0, u1, v0, v1, d, r, glow, back = false) { const P = [this.at(u0, v0, d), this.at(u1, v0, d), this.at(u1, v1, d), this.at(u0, v1, d)]; this.stamp(back ? P.reverse() : P, r, glow, back); }
  /** a sign on any four corners: low left, low right, high right, high left. r[7] = a painted advert from the other sheet */
  stamp(P, r, glow, back = false) {
    if (r.lines) { for (const [one, a, b] of r.lines) this.stamp((back ? [[3, 0, b], [2, 1, b], [2, 1, a], [3, 0, a]] : [[0, 3, a], [1, 2, a], [1, 2, b], [0, 3, b]]).map(([i, j, t]) => P[i].map((v, k) => v + (P[j][k] - v) * t)), one, glow, back); return; } // the name over the trade, each a drawing of its own
    if (!r[7]) this.m.ids.add(r.from ?? r.id); const e = r[7] ? 1.5 : 0, W = r[7] ? 2048 : 4096, H = r[7] ? 1536 : 6144, a = (r[0] + e) / W, b = (r[0] + r[2] - e) / W, c = (r[1] + e) / H, f = (r[1] + r[3] - e) / H;
    this.m.face(P, back ? [[b, c], [a, c], [a, f], [b, f]] : [[a, f], [b, f], [b, c], [a, c]], 0x010101 * (r[7] ? 170 + chance(P[0][0], 0, P[0][2]) * 70 | 0 : 200 + chance(P[0][0], 0, P[0][2]) * 55 | 0), 1, r.id & 255, 1 | (pale(r[4]) ? 2 : 0) | (r[7] ? 4 : 0) | r.id >> 8 << 3, glow);
  }
  /** box between two corners. skip = letters of faces to leave out: f(ront) b(ack) l r t(op) u(nderside) */
  box(u0, u1, v0, v1, d0, d1, mat, skip = 'b', ao = 1, aoLow = ao) {
    const P = (u, v, d) => this.at(u, v, d), T = (a, b) => this.uv(mat, a, b), m = this.m, c = mat.c, l = mat.l, g = mat.g ?? 0, s = [aoLow, aoLow, ao, ao];
    if (!skip.includes('f')) m.face([P(u0, v0, d1), P(u1, v0, d1), P(u1, v1, d1), P(u0, v1, d1)], [T(u0, v0), T(u1, v0), T(u1, v1), T(u0, v1)], c, s, l, 0, g);
    if (!skip.includes('b')) m.face([P(u1, v0, d0), P(u0, v0, d0), P(u0, v1, d0), P(u1, v1, d0)], [T(u1, v0), T(u0, v0), T(u0, v1), T(u1, v1)], c, s, l, 0, g);
    if (!skip.includes('l')) m.face([P(u0, v0, d0), P(u0, v0, d1), P(u0, v1, d1), P(u0, v1, d0)], [T(d0, v0), T(d1, v0), T(d1, v1), T(d0, v1)], c, s, l, 0, g);
    if (!skip.includes('r')) m.face([P(u1, v0, d1), P(u1, v0, d0), P(u1, v1, d0), P(u1, v1, d1)], [T(-d1, v0), T(-d0, v0), T(-d0, v1), T(-d1, v1)], c, s, l, 0, g);
    if (!skip.includes('t')) m.face([P(u0, v1, d1), P(u1, v1, d1), P(u1, v1, d0), P(u0, v1, d0)], [T(u0, d1), T(u1, d1), T(u1, d0), T(u0, d0)], c, ao, l, 0, g);
    if (!skip.includes('u')) m.face([P(u0, v0, d0), P(u1, v0, d0), P(u1, v0, d1), P(u0, v0, d1)], [T(u0, d0), T(u1, d0), T(u1, d1), T(u0, d1)], c, aoLow * .62, l, 0, g);
  }
  /** upright round thing with n sides; r1 = top radius */
  tube(u, d, v0, v1, r0, r1, n, mat, cap = true, ao0 = 1, ao1 = 1) {
    if (handheld.on) n = Math.max(4, Math.ceil(n * .6));
    const P = (a, r, v) => this.at(u + Math.cos(a) * r, v, d + Math.sin(a) * r), w = 6.283 / n;
    for (let i = 0; i < n; i++) { const a = -i * w, b = -(i + 1) * w; this.m.face([P(b, r1, v1), P(a, r1, v1), P(a, r0, v0), P(b, r0, v0)], [this.uv(mat, i * w * r1, v1), this.uv(mat, (i + 1) * w * r1, v1), this.uv(mat, (i + 1) * w * r0, v0), this.uv(mat, i * w * r0, v0)], mat.c, [ao1, ao1, ao0, ao0], mat.l, 0, mat.g ?? 0); }
    if (cap) { const p = [], t = []; for (let i = 0; i < n; i++) { p.push(P(-i * w, r1, v1)); t.push([Math.cos(i * w) * r1 / SIZE[mat.l], Math.sin(i * w) * r1 / SIZE[mat.l]]); } this.m.face(p, t, mat.c, ao1, mat.l, 0, mat.g ?? 0); }
  }
  /** thin bar from a to b ([u, v, d]) with 4 sides */
  bar(a, b, r, mat, ao = 1, sway = 0) { bar(this.m, this.at(...a), this.at(...b), r, mat, ao, sway); }
}
export function bar(m, a, b, r, mat, ao = 1, sway = 0, n = handheld.on ? 3 : 4) {
  let dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2]; const l = Math.hypot(dx, dy, dz); if (l < 1e-4) return; dx /= l; dy /= l; dz /= l;
  let ux, uy, uz; if (Math.abs(dy) > .95) { ux = 1; uy = 0; uz = 0; } else { ux = dz; uy = 0; uz = -dx; } let k = ux * dx + uy * dy + uz * dz; ux -= dx * k; uy -= dy * k; uz -= dz * k; k = Math.hypot(ux, uy, uz); ux /= k; uy /= k; uz /= k;
  const vx = dy * uz - dz * uy, vy = dz * ux - dx * uz, vz = dx * uy - dy * ux, s = SIZE[mat.l], r1 = mat.r1 ?? r;
  for (let i = 0; i < n; i++) {
    const p = (i + .5) * 6.2832 / n, q = (i + 1.5) * 6.2832 / n, c0 = Math.cos(p), s0 = Math.sin(p), c1 = Math.cos(q), s1 = Math.sin(q);
    const A = [ux * c0 + vx * s0, uy * c0 + vy * s0, uz * c0 + vz * s0], B = [ux * c1 + vx * s1, uy * c1 + vy * s1, uz * c1 + vz * s1], w = r * 6.28 / n / s;
    m.face([[a[0] + A[0] * r, a[1] + A[1] * r, a[2] + A[2] * r], [a[0] + B[0] * r, a[1] + B[1] * r, a[2] + B[2] * r], [b[0] + B[0] * r1, b[1] + B[1] * r1, b[2] + B[2] * r1], [b[0] + A[0] * r1, b[1] + A[1] * r1, b[2] + A[2] * r1]], [[i * w, 0], [i * w + w, 0], [i * w + w, -l / s], [i * w, -l / s]], mat.c, ao, mat.l, 0, mat.g ?? 0, sway);
  }
}

/** Repeatable random numbers from any id. */
export function dice(id) {
  let h = 2166136261; for (const ch of String(id)) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); }
  const f = () => { h = Math.imul(h ^ h >>> 15, 2246822519); h = Math.imul(h ^ h >>> 13, 3266489917); return ((h ^= h >>> 16) >>> 0) / 4294967296; };
  f.of = a => a[f() * a.length | 0]; f.in = (a, b) => a + (b - a) * f(); f.is = p => f() < p; f(); return f;
}
/** Ear clipping for roofs. poly = [[x, z]...]; returns triangles as index triples, facing up. */
export function clip(poly) {
  let A = 0; for (let i = 0; i < poly.length; i++) { const p = poly[i], q = poly[(i + 1) % poly.length]; A += p[0] * q[1] - q[0] * p[1]; }
  const id = poly.map((_, i) => i); if (A > 0) id.reverse(); const out = []; // now clockwise in x,z = counter-clockwise from above
  const cr = (a, b, c) => (poly[b][0] - poly[a][0]) * (poly[c][1] - poly[a][1]) - (poly[b][1] - poly[a][1]) * (poly[c][0] - poly[a][0]);
  let guard = 0; while (id.length > 3 && guard++ < 4000) {
    let hit = false; for (let i = 0; i < id.length; i++) {
      const a = id[(i + id.length - 1) % id.length], b = id[i], c = id[(i + 1) % id.length]; if (cr(a, b, c) >= 0) continue;
      let ok = true; for (const p of id) if (p !== a && p !== b && p !== c && cr(a, b, p) < 0 && cr(b, c, p) < 0 && cr(c, a, p) < 0) { ok = false; break; }
      if (ok) { out.push(a, b, c); id.splice(i, 1); hit = true; break; }
    } if (!hit) break;
  }
  if (id.length === 3) out.push(...id); return out;
}
