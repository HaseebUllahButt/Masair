// The road gate of Eidgah Sharif on Asghar Mall Road (photos of 30 June 2024): two cream guard houses with a cut corner, two flat ledges and a high white dome,
// and between them, a little behind, a brown sheet gate with a gold border and scrolls on top. The green sign hangs on the pole beside it: a pale disc, without its words.
import { L } from './mesh.js';
import { dome } from './props.js';
const m = (l, c) => ({ l, c, g: 0 }), dark = (c, k) => ((c >> 16 & 255) * k | 0) << 16 | ((c >> 8 & 255) * k | 0) << 8 | (c & 255) * k | 0;

/** f.lodge = { cut: width of the cut corner, side: 'l' or 'r', dome: radius, door: colour, sign: [the pole: along, before the wall; width, foot, top, turn] } */
export function lodge(F0, W, H, D, f, lod) {
  const { cut: k, side, dome: r, door, sign } = f.lodge, F = F0.sub(0, 0, 0), right = side === 'r', c = m(L.PLASTER, f.wall), pale = m(L.PLASTER, 0xcfc9b8), black = m(L.PANEL, 0x26282b);
  const P = right ? [[0, -D], [0, 0], [W - k, 0], [W, -k], [W, -D]] : [[0, -D], [0, -k], [k, 0], [W, 0], [W, -D]];
  const S = P.slice(1).map((b, i) => { const a = P[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]), t = [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; return { l, n: [-t[1], t[0]], at: (s, v, o) => F.at(a[0] + t[0] * s - t[1] * o, v, a[1] + t[1] * s + t[0] * o) }; });
  const quad = (q, s0, s1, v0, v1, o, k, a0 = 1, a1 = a0) => F.m.face([q.at(s0, v0, o), q.at(s1, v0, o), q.at(s1, v1, o), q.at(s0, v1, o)], [[s0, v0], [s1, v0], [s1, v1], [s0, v1]].map(p => F.uv(k, ...p)), k.c, [a0, a0, a1, a1], k.l);
  for (const q of S) { quad(q, 0, q.l, -1, .5, 0, c, .55, .82); quad(q, 0, q.l, .5, H, 0, c, .86, 1); }
  // the outline a little larger, for the ledges
  const wide = o => P.map((p, i) => { const a = S[i - 1]?.n ?? S[i].n, b = S[i]?.n ?? a, x = a[0] + b[0], y = a[1] + b[1], l = o * 2 / (x * x + y * y); return [p[0] + x * l, p[1] + y * l]; });
  const ledge = (v0, v1, o) => { const Q = wide(o); S.forEach((_, i) => { const [a, b] = [Q[i], Q[i + 1]], l = Math.hypot(b[0] - a[0], b[1] - a[1]), T = (s, v) => F.uv(pale, s, v); F.m.face([F.at(a[0], v0, a[1]), F.at(b[0], v0, b[1]), F.at(b[0], v1, b[1]), F.at(a[0], v1, a[1])], [T(0, v0), T(l, v0), T(l, v1), T(0, v1)], pale.c, 1, pale.l); F.m.face([F.at(P[i][0], v0, P[i][1]), F.at(P[i + 1][0], v0, P[i + 1][1]), F.at(b[0], v0, b[1]), F.at(a[0], v0, a[1])], [T(0, 0), T(l, 0), T(l, o), T(0, o)], pale.c, .6, pale.l); }); return Q; };
  ledge(H - .34, H - .2, .06); const top = ledge(H - .2, H, .14); F.m.face(top.map(p => F.at(p[0], H, p[1])), top.map(p => F.uv(pale, ...p)), pale.c, .95, pale.l);
  const corner = S[right ? 2 : 1], front = S[right ? 1 : 2], hole = (q, a, z, v0, v1) => { quad(q, a - .06, z + .06, v0 - .06, v1 + .06, .012, m(L.WOOD, 0x4d4036)); quad(q, a, z, v0, v1, .02, black); if (lod < 2) F.m.fine(() => { for (let s = a + .12; s < z - .03; s += .14) quad(q, s, s + .022, v0, v1, .03, m(L.METAL, 0x8b877c)); }); };
  if (door != null) { const a = .42, z = 1.6, d = m(L.SHEET, door); quad(corner, a - .07, z + .07, 0, 2.28, .012, m(L.PLASTER, dark(f.wall, .7))); quad(corner, a, z, .08, 2.2, .025, d, .85, 1); for (const v of [.1, 1.14, 2.14]) quad(corner, a, z, v, v + .05, .035, m(L.METAL, dark(door, .7))); hole(front, front.l - 1.15, front.l - .5, .95, 2.05); quad(front, front.l - 1.95, front.l - 1.38, .8, 1.9, .015, m(L.PANEL, 0xc9ccd0)); }
  else hole(corner, .35, corner.l - .35, 1.15, 2.1);
  { const u = W / 2, d = -D / 2, w = m(L.PLASTER, 0xdcd8cb), n = lod ? lod > 1 ? 8 : 12 : 20; F.tube(u, d, H - .02, H + .34 * r, r * .97, r, n, w, false, .8, 1); dome(F, u, H + .34 * r, d, r, w, n, [[0, 1], [.2, .985], [.42, .91], [.63, .76], [.8, .55], [.92, .3]]); }
  if (sign) { const [pu, pd, w, v0, v1, turn] = sign, F = F0.sub(0, 0, 0).sub(pu, 0, pd, turn), a = .34, z = a + w, d = .05, g = m(L.PANEL, 0x1f5a37), /* it hangs from its pole to the wall and looks at those who come from Murree Road */ u = (a + z) / 2, v = (v0 + v1) / 2 - .08, R = (z - a) / 2 - .16, n = lod ? 12 : 28;
    F.box(a, z, v0, v1, d - .09, d, g, ''); F.box(a + .05, z - .05, v0 + .05, v0 + .24, d, d + .008, m(L.PANEL, 0xd9ddd2), 'b'); for (const y of [v0 + .3, v1 - .3]) F.box(a - .1, a, y, y + .06, d - .07, d - .02, m(L.METAL, 0x55585a), '');
    const disc = (r, o, c) => { const q = Array.from({ length: n }, (_, i) => [u + Math.cos(i / n * 6.2832) * r, v + Math.sin(i / n * 6.2832) * r]), k = m(L.PLASTER, c); F.m.face(q.map(([x, y]) => F.at(x, y, d + o)), q.map(([x, y]) => F.uv(k, x, y)), c, 1, k.l); };
    disc(R, .012, 0xe2e8e0); disc(R * .3, .02, 0x2c6a41); if (lod < 2) F.m.fine(() => { for (let i = 0; i < 24; i++) { const t = i / 24 * 6.2832, x = Math.cos(t), y = Math.sin(t), q = .008; F.m.face([[R * .42, -q], [R * .95, -q], [R * .95, q], [R * .42, q]].map(([s, e]) => F.at(u + x * s - y * e, v + y * s + x * e, d + .016)), [[0, 0], [.2, 0], [.2, .01], [0, .01]], 0x7d9a8a, 1, L.PLASTER); } }); }
}

/** the brown sheet gate: two leaves, a gold border of beads, scrolls of thin iron on top. f.scroll = the gold */
export function scrollGate(F, W, H, f, lod) {
  const c = m(L.SHEET, f.gate), g = m(L.METAL, f.scroll), d = m(L.METAL, dark(f.gate, .62)); F.box(.03, W - .03, .07, H, -.13, -.07, c, '', 1, .78);
  for (const [a, z] of [[.04, W / 2 - .02], [W / 2 + .02, W - .04]]) { const E = [[a, z, .08, .24], [a, z, H - .16, H], [a, a + .16, .24, H - .16], [z - .16, z, .24, H - .16]]; for (const [u0, u1, v0, v1] of E) F.box(u0, u1, v0, v1, -.07, -.045, d, 'b');
    if (lod < 2) F.m.fine(() => { for (const v of [.16, H - .08]) for (let u = a + .08; u < z; u += .15) F.wall(u - .045, u + .045, v - .045, v + .045, -.04, g); for (const u of [a + .08, z - .08]) for (let v = .31; v < H - .2; v += .15) F.wall(u - .045, u + .045, v - .045, v + .045, -.04, g); for (let u = a + .42; u < z - .2; u += .3) F.wall(u, u + .02, .24, H - .16, -.066, d); }); }
  F.box(.03, W - .03, H, H + .035, -.12, -.08, d, 'b');
  const ring = (u, v, r, from, n, turn) => { let p = null; for (let i = 0; i <= n; i++) { const t = from + turn * i / n * 5.2, q = r * (1 - i / n * .45), x = [u + Math.cos(t) * q, v + Math.sin(t) * q, -.1]; if (p) F.bar(p, x, .013, g); p = x; } };
  F.m.fine(() => { for (let u = .3, i = 0; u < W - .2; u += .42, i++) { ring(u, H + .22, .19, -1.57, 9, i % 2 ? 1 : -1); if (i % 2) F.bar([u + .21, H, -.1], [u + .21, H + .56, -.1], .012, g); } });
}
