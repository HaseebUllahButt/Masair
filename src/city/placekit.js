// What a landmark module draws with. Runs in the city worker, uses the one city material, needs no three.js.
import { L, SIZE, Frame, atNight, dice } from './mesh.js';
export { L, dice };
/** a surface: layer of the wall pictures, colour 0xrrggbb, light. mat(L.PLASTER, 0xe8dcc4) or mat(L.METAL, 0xffd090, night(.8)) */
export const mat = (l, c = 0xffffff, g = 0) => ({ l, c, g });
/** light that shines only after dark: level 0..1, kind 0 to 3 warm, 4 and 5 white, 6 a string of small lamps, 7 a television */
export const night = atNight;
const hex = c => parseInt(c.slice(1), 16), dark = c => ((c >> 16 & 255) * .7 << 16) | ((c >> 8 & 255) * .7 << 8) | (c & 255) * .7;

/** u to the right as you stand before the front, v up, d towards you. 0, 0, 0 = middle of the front line, on the ground */
export class PlaceFrame extends Frame {
  constructor(mesh, x, y, z, rx, rz, signs = {}, size = 4096) { super(mesh, x, y, z, rx, rz); this.signs = signs; this.sheet = size; }
  sub(u, v, d, turn = 0) { const f = super.sub(u, v, d, turn); return new PlaceFrame(this.m, ...f.o, f.rx, f.rz, this.signs, this.sheet); }
  /** height of the ground at u, d in this frame. Only the frame that near, middle and far are given knows it, not its sub frames */
  ground(u, d) { const p = this.at(u, 0, d); return this.land ? this.land(p[0], p[2]) - this.o[1] : 0; }
  /** paving that follows the ground, lift metres above it, in pieces of about step metres */
  paving(u0, u1, d0, d1, mt, lift = .05, step = 3) { const nu = Math.max(1, Math.ceil((u1 - u0) / step)), nd = Math.max(1, Math.ceil((d1 - d0) / step)), s = SIZE[mt.l]; this.plain(() => { for (let i = 0; i < nu; i++) for (let j = 0; j < nd; j++) { const a = u0 + (u1 - u0) * i / nu, b = u0 + (u1 - u0) * (i + 1) / nu, c = d0 + (d1 - d0) * j / nd, e = d0 + (d1 - d0) * (j + 1) / nd, P = [[a, e], [b, e], [b, c], [a, c]]; this.m.face(P.map(([u, d]) => this.at(u, this.ground(u, d) + lift, d)), P.map(([u, d]) => [u / s, -d / s]), mt.c, 1, mt.l, 0, mt.g); } }); }
  /** small parts, drawn only within about 35 m */
  fine(fn) { this.m.fine(() => fn(this)); }
  /** parts that throw no shadow */
  plain(fn) { this.m.hush(() => fn(this)); }
  /** any flat shape with straight edges and no dents: points [u, v, d], counter-clockwise as you look at it */
  face(points, mt, ao = 1) { const a = points[0], n = normal(points), flat = Math.abs(n[1]) > .7, along = Math.abs(n[0]) > Math.abs(n[2]), s = SIZE[mt.l]; void a; this.m.face(points.map(p => this.at(...p)), points.map(p => flat ? [p[0] / s, -p[2] / s] : [(along ? p[2] * -Math.sign(n[0]) : p[0] * (n[2] < 0 ? -1 : 1)) / s, -p[1] / s]), mt.c, ao, mt.l, 0, mt.g); }
  /** an outline [[u, d], ...] pulled up from v0 to v1. The outline may have dents; walls and top are closed */
  prism(outline, v0, v1, mt, { top = mt, ao = .8 } = {}) {
    let A = 0; outline.forEach((p, i) => { const q = outline[(i + 1) % outline.length]; A += p[0] * q[1] - q[0] * p[1]; }); const o = A > 0 ? outline.slice().reverse() : outline, s = SIZE[mt.l]; let run = 0;
    o.forEach((p, i) => { const q = o[(i + 1) % o.length], l = Math.hypot(q[0] - p[0], q[1] - p[1]); this.m.face([this.at(p[0], v0, p[1]), this.at(p[0], v1, p[1]), this.at(q[0], v1, q[1]), this.at(q[0], v0, q[1])].reverse(), [[-run / s, -v0 / s], [-run / s, -v1 / s], [-(run + l) / s, -v1 / s], [-(run + l) / s, -v0 / s]].reverse(), mt.c, [ao, 1, 1, ao], mt.l, 0, mt.g); run += l; });
    if (top) for (const t of ears(o)) this.face(t.map(p => [p[0], v1, p[1]]), top);
  }
  /** a round body: profile [[radius, v], ...] from the bottom up, n sides */
  lathe(u, d, profile, n, mt, ao = 1) { for (let i = 0; i + 1 < profile.length; i++) { const [r0, v0] = profile[i], [r1, v1] = profile[i + 1]; if (Math.abs(v1 - v0) < 1e-3 && r1 < r0 && r1 < 1e-3) { this.tube(u, d, v0 - .001, v1, r0, r0, n, mt, true, ao, ao); continue; } this.tube(u, d, v0, v1, r0, Math.max(r1, .001), n, mt, false, ao, ao); } }
  /** a dome of radius r and height h. bulge 0 = half ball, about .18 = onion of a mosque */
  dome(u, d, v, r, h, mt, { n = 14, rings = 6, bulge = 0 } = {}) { const p = []; for (let i = 0; i <= rings; i++) { const t = i / rings, a = t * Math.PI / 2; p.push([r * (Math.cos(a) + bulge * Math.sin(t * Math.PI) * (1 - t)), v + h * (bulge ? t * .35 + Math.sin(a) * .65 : Math.sin(a))]); } this.lathe(u, d, p, n, mt); }
  /** a wall from u0 to u1 and v0 to v1, between depth d0 and d1, with an arched opening from a0 to a1: straight up to spring, then a curve to top */
  arch(u0, u1, v0, v1, d0, d1, { a0, a1, spring, top, pointed = false, seg = 8 }, mt, inner = mt) {
    const w = (a1 - a0) / 2, m = (a0 + a1) / 2, c = []; for (let i = 0; i <= seg; i++) { const k = i / seg * 2 - 1, x = m + k * w, y = pointed ? spring + (top - spring) * (1 - Math.abs(k)) ** .62 : spring + (top - spring) * Math.sqrt(Math.max(0, 1 - k * k)); c.push([x, y]); }
    for (const [d, s] of [[d1, 1], [d0, -1]]) { const f = p => this.face((s > 0 ? p : p.slice().reverse()).map(([u, v]) => [u, v, d]), mt); f([[u0, v0], [a0, v0], [a0, v1], [u0, v1]]); f([[a1, v0], [u1, v0], [u1, v1], [a1, v1]]); for (let i = 0; i < seg; i++) f([c[i], c[i + 1], [c[i + 1][0], v1], [c[i][0], v1]]); }
    const way = [[a0, v0], ...c, [a1, v0]]; for (let i = 0; i + 1 < way.length; i++) { const p = way[i], q = way[i + 1]; if (Math.hypot(p[0] - q[0], p[1] - q[1]) > 1e-3) this.face([[p[0], p[1], d0], [p[0], p[1], d1], [q[0], q[1], d1], [q[0], q[1], d0]], inner, .7); }
    this.box(u0, u1, v0, v1, d0, d1, mt, 'fbu'); }
  /** a sign of this place by its key: left edge u, foot v, width w. It stands d in front of the wall. glow 0 = painted, 60 to 120 = lit box */
  board(key, u, v, w, d, glow = 0) {
    const s = this.signs[key]; if (!s) throw new Error('no sign ' + key); const h = w / (s.shape ?? 4), bg = hex(s.bg);
    this.box(u - .05, u + w + .05, v - .05, v + h + .05, d, d + .1, mat(L.METAL, dark(bg)), ''); if (s.rect) this.sign(u, u + w, v, v + h, d + .115, s.rect, this.sheet, glow); else this.plain(() => this.box(u, u + w, v, v + h, d + .1, d + .115, mat(L.METAL, bg, glow), 'b'));
  }
}
function normal(P) { let x = 0, y = 0, z = 0; for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length]; x += (a[1] - b[1]) * (a[2] + b[2]); y += (a[2] - b[2]) * (a[0] + b[0]); z += (a[0] - b[0]) * (a[1] + b[1]); } const l = Math.hypot(x, y, z) || 1; return [x / l, y / l, z / l]; }
/** triangles of an outline with dents, as [u, d] points that face up */
function ears(poly) {
  let A = 0; poly.forEach((p, i) => { const q = poly[(i + 1) % poly.length]; A += p[0] * q[1] - q[0] * p[1]; }); const P = A > 0 ? poly.slice().reverse() : poly.slice(), out = [], cr = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
  for (let guard = 0; P.length > 3 && guard < 500; guard++) for (let i = 0; i < P.length; i++) { const a = P[(i + P.length - 1) % P.length], b = P[i], c = P[(i + 1) % P.length]; if (cr(a, b, c) >= 0 || P.some(p => p !== a && p !== b && p !== c && cr(a, b, p) < 0 && cr(b, c, p) < 0 && cr(c, a, p) < 0)) continue; out.push([a, b, c]); P.splice(i, 1); break; }
  out.push(P); return out;
}
