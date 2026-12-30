// The parked motorbikes of the streets: four models, three forms by distance, and what makes one bike differ from the next.
// Seen in films and photos (docs/TOWN-LIFE.md): some stand on the side stand and lean to the left, some on the main stand. The handlebar is turned, the front
// mudguard is often chrome, the tank has coloured stripes, the seat is black. A few tanks are bright green or yellow. Riders of restaurants have a large yellow or black box behind the seat (photo of July 2024). Real sizes: maker's sheets of the CD 70, CG 125 and YBR 125.
import { L, Mesh, Frame, dice } from './mesh.js';

const m = (l, c) => ({ l, c }), M = c => m(L.METAL, c), O = [[0, 0], [0, 0], [0, 0], [0, 0]];
const TYRE = 0x262527, BLACK = 0x232225, CHROME = 0xc4c7c9, STEEL = 0x8f9294, DARK = 0x3b3d40;
// colours that no part has: each bike puts its own colour there
const PAINT = 0xff00ff, TRIM = 0x00ffff, GUARD = 0xffff00, SEAT = 0x00ff01, BOX = 0x0100ff, SLOTS = [PAINT, TRIM, GUARD, SEAT, BOX];
/** parts that a bike shows, hides or turns: the number stands with every corner */
const PART = { turns: 1, side: 2, centre: 3, bag: 4, helmet: 5, box: 6 };
export const MODELS = ['cd70', 'cg125', 'sport', 'scooter'];

function part(F, id, fn) { const a = F.m.n; fn(); for (let i = a; i < F.m.n; i++) F.m.aux[i * 4 + 3] = id; }
const both = (F, q, c, ao = 1) => { F.m.face(q, O, c, ao, L.METAL); F.m.face(q.slice().reverse(), O, c, ao * .8, L.METAL); };
/** a wheel that one can see through: tyre, bright rim, wire spokes or cast arms, drum */
function wheel(F, u, r, w, n, arms, cast) {
  const at = (t, q, d) => F.at(u + Math.cos(t) * q, r + Math.sin(t) * q, d), rim = cast ? DARK : CHROME;
  for (let i = 0; i < n; i++) { const a = i / n * 6.2832, b = (i + 1) / n * 6.2832; F.m.face([at(a, r, -w), at(b, r, -w), at(b, r, w), at(a, r, w)], O, TYRE, .9, L.METAL);
    for (const s of [1, -1]) { const ring = (p, q, c, d) => { const f = [at(a, p, d * s), at(b, p, d * s), at(b, q, d * s), at(a, q, d * s)]; F.m.face(s < 0 ? f.reverse() : f, O, c, .95, L.METAL); }; if (n > 10) { ring(r, r * .83, TYRE, w); ring(r * .83, r * .74, rim, w * .8); } else ring(r, r * .76, TYRE, w); } }
  for (let i = 0; i < arms; i++) { const a = i / arms * 3.1416 + .3, k = cast ? .13 : n > 10 ? .035 : .06, q = r * .76; both(F, [at(a - k, q, 0), at(a + k, q, 0), at(a + 3.1416 - k, q, 0), at(a + 3.1416 + k, q, 0)], cast ? DARK : 0xaeb1b3); }
  if (n > 10) for (const s of [1, -1]) { const hub = Array.from({ length: 6 }, (_, i) => at(i / 6 * 6.2832 * s, r * .28, w * s)); F.m.face(hub, hub.map(() => [0, 0]), STEEL, 1, L.METAL); }
}
/** a rounded body along u through oval sections [u, height, half height, half width] */
function pod(F, S, c, n = 8, layer = L.METAL) {
  const g = F.m, o = F.at(0, 0, 0), dir = (a, b, e) => { const q = F.at(a, b, e), x = q[0] - o[0], y = q[1] - o[1], z = q[2] - o[2], l = Math.hypot(x, y, z) || 1; return [x / l, y / l, z / l]; }, id = [];
  S.forEach((r, k) => { const a = S[Math.max(0, k - 1)], b = S[Math.min(S.length - 1, k + 1)], tilt = (a[2] + a[3] - b[2] - b[3]) / 2 / Math.max(.01, b[0] - a[0]); for (let i = 0; i < n; i++) { const t = (i + .5) / n * 6.2832, e = Math.cos(t), f = Math.sin(t), q = F.at(r[0], r[1] + f * r[2], e * r[3]), l = Math.hypot(f / r[2], e / r[3]), w = dir(tilt, f / r[2] / l, e / r[3] / l); id.push(g.v(q[0], q[1], q[2], w[0], w[1], w[2], i / n, r[0], c, f < -.3 ? .6 : 1, layer)); } });
  for (let k = 0; k + 1 < S.length; k++) for (let i = 0; i < n; i++) { const a = id[k * n + i], b = id[k * n + (i + 1) % n], c1 = id[(k + 1) * n + i], d = id[(k + 1) * n + (i + 1) % n]; g.tri(a, c1, b); g.tri(b, c1, d); }
}
/** a curved strip over a wheel, from angle a0 to a1 */
function guard(F, u, v, r, a0, a1, w, c, n) { for (let i = 0; i < n; i++) { const p = (k, d) => { const a = a0 + (a1 - a0) * k / n; return F.at(u + Math.cos(a) * r, v + Math.sin(a) * r, d); }, q = [p(i, w), p(i, -w), p(i + 1, -w), p(i + 1, w)]; F.m.face(q, O, c, 1, L.METAL); if (n > 5) F.m.face(q.slice().reverse(), O, c, .45, L.METAL); } }

// u = towards the front, half a wheelbase before and behind the middle. tank, seat: sections of pod()
const KIND = {
  cd70: { r: .295, w: .034, front: .61, rear: -.59, head: [.40, .98], lamp: [.55, .87, .078], bar: [1.0, .33], guards: [.33, .055],
    tank: [[-.1, .765, .03, .05], [-.03, .785, .075, .1], [.12, .8, .1, .122], [.27, .815, .092, .112], [.37, .82, .035, .05]], seat: [[-.74, .815, .025, .08], [-.68, .815, .05, .125], [-.38, .8, .05, .125], [-.24, .775, .04, .11], [-.05, .775, .03, .08]],
    side: [-.36, -.1, .5, .69, .105], engine: [-.1, .13, .22, .35, .1], fins: 'flat', pipe: [.036, .245], shock: BLACK, tail: .67 },
  cg125: { r: .305, w: .038, front: .62, rear: -.59, head: [.385, 1.02], lamp: [.55, .9, .092], bar: [1.05, .35], guards: [.345, .062],
    tank: [[-.12, .785, .04, .06], [-.04, .81, .09, .115], [.1, .83, .118, .138], [.27, .85, .11, .13], [.385, .86, .045, .06]], seat: [[-.76, .83, .025, .08], [-.7, .83, .055, .13], [-.4, .82, .055, .13], [-.22, .79, .045, .115], [-.06, .795, .035, .085]],
    side: [-.37, -.08, .5, .71, .12], engine: [-.13, .17, .2, .4, .12], fins: 'tall', pipe: [.047, .255], shock: CHROME, tail: .72 },
  sport: { r: .3, w: .05, front: .63, rear: -.6, head: [.42, 1.0], lamp: [.6, .93, .085], bar: [1.02, .36], guards: [.35, .07], cast: true,
    tank: [[-.12, .78, .04, .07], [-.03, .82, .1, .125], [.12, .86, .13, .155], [.3, .85, .12, .16], [.43, .83, .05, .1]], seat: [[-.8, .92, .03, .07], [-.72, .91, .05, .11], [-.42, .85, .05, .13], [-.2, .79, .045, .12], [-.05, .79, .03, .08]],
    side: [-.42, -.08, .52, .74, .13], engine: [-.14, .18, .2, .42, .13], fins: 'tall', pipe: [.055, .27], shock: BLACK, tail: .8 },
};
function motor(F, K, near) {
  const { r, front, rear, w } = K, [hu, hv] = K.head, n = near ? 24 : 10, c = near ? 8 : 6; // the wheels of the nearest bikes are round, the others have fewer corners
 
  wheel(F, rear, r, w, n, near ? K.cast ? 3 : 8 : 3, K.cast);
  guard(F, rear, r, K.guards[0], near ? .5 : .75, near ? 2.95 : 2.85, K.guards[1], PAINT, near ? 7 : 3);
  const [e0, e1, v0, v1, ew] = K.engine; F.box(e0, e1, v0, v1, -ew, ew, M(STEEL), 'u', 1, .75);
  if (near) { pod(F, [[-.02, .3, .02, .02], [0, .3, .085, .085], [.001, .3, .085, .085]].map(([a, b, h, k]) => [a - .02, b, h, k]), STEEL, 6); if (K.fins === 'flat') F.box(-.14, -.01, .35, .7, -.05, .05, M(BLACK), 'tu', .8); if (K.fins === 'flat') for (let i = 0; i < 4; i++) F.box(e1 - .02 + i * .04, e1 + .003 + i * .04, .3 + i * .012, .45 + i * .012, -.075, .075, M(STEEL), 'l', .85); else for (let i = 0; i < 4; i++) F.box(-.02 + i * .006, .15 + i * .006, v1 + .012 + i * .045, v1 + .035 + i * .045, -.085, .085, M(i < 3 ? 0x6f7274 : STEEL), 'b', .85); }
  else F.box(e0 + .05, e1 + .02, v1, v1 + .16, -.07, .07, M(0x5f6264), 'bu', .85);
  // exhaust on the right, chain cover on the left
  const [pr, pv] = K.pipe; if (near) { F.bar([e1 - .02, v1 + .02, .05], [e1, .19, .11], .018, M(CHROME)); F.bar([e1, .19, .11], [-.26, pv, .14], .019, M(CHROME)); } F.bar([-.26, pv, .14], [rear - .22, pv + .06, .15], pr, M(CHROME)); F.box(rear - .06, -.06, .27, .36, -.105, -.075, M(K.cast ? BLACK : CHROME), 'r', .9);
  // the frame, springs and side covers
  if (near) { F.bar([hu, hv - .16, 0], [hu - .2, .42, 0], .024, M(BLACK)); F.bar([rear, r, 0], [-.05, .34, 0], .03, M(BLACK)); } for (const s of near ? [-.1, .1] : [.1]) F.bar([rear, r, s], [rear + .15, .7, s * 1.15], near ? .024 : .03, M(K.shock));
  const [s0, s1, sv0, sv1, sw] = K.side; F.box(s0, s1, sv0, sv1, -sw, sw, M(PAINT), near ? 'tl' : 'tlu', .92); if (near) for (const s of [-1, 1]) { const q = [[s0 + .02, sv1 - .05, 1], [s1 - .05, sv1 - .02, 1], [s1 - .09, sv1 - .075, 1], [s0 + .04, sv1 - .1, 1]].map(([a, b]) => F.at(a, b, s * (sw + .004))); F.m.face(s > 0 ? q.reverse() : q, O, TRIM, 1, L.METAL); }
  pod(F, K.tank, PAINT, c); if (near) { // the stripes on the tank and its cap
    const [, a, b, d] = K.tank; for (const s of [-1, 1]) for (const [k, h, col] of [[0, .062, TRIM], [.07, .026, 0xece9e0]]) { const at = (S, y, out) => F.at(S[0], S[1] + S[2] * y, s * (S[3] * Math.sqrt(1 - y * y) + out)); const y0 = -.35 + k * 6, y1 = y0 + h * 9, q = [at(a, y0 - .25, .012), at(b, y0, .014), at(d, y0 + .35, .014), at(d, Math.min(.85, y1 + .3), .014), at(b, y1, .016), at(a, y1 - .25, .012)], f = s > 0 ? q : q.reverse(); F.m.face(f, f.map(() => [0, 0]), col, 1, L.METAL); }
    const t = K.tank[2]; F.box(t[0] - .03, t[0] + .035, t[1] + t[2] - .004, t[1] + t[2] + .018, -.032, .032, M(CHROME), 'b'); }
  pod(F, K.seat, SEAT, near ? 7 : 5, L.PLASTER);
  // rail, tail lamp and plate
  const t = K.tail, back = K.seat[0][0]; if (near) { for (const s of [-.11, .11]) F.bar([back + .2, t + .06, s], [back - .1, t + .16, s], .011, M(CHROME)); F.bar([back - .1, t + .16, -.11], [back - .1, t + .16, .11], .011, M(CHROME)); if (K.cast) F.box(back - .02, back + .22, t, t + .07, -.09, .09, M(PAINT), 'r', .95); }
  F.box(back - .135, back - .065, t - .03, t + .05, -.05, .05, M(0xc8342c), 'r'); F.box(back - .14, back - .13, t - .2, t - .07, -.085, .085, M(0xf2efe4), 'btr'); F.box(back - .07, back + .2, t - .01, t + .05, -.045, .045, M(BLACK), 'lr', .8);
  // all that turns with the handlebar
  part(F, PART.turns, () => {
    wheel(F, front, r, w * .92, n, near ? K.cast ? 3 : 8 : 3, K.cast); guard(F, front, r, K.guards[0], near ? .1 : .45, near ? 2.4 : 2.3, K.guards[1] * .95, K.cast ? PAINT : GUARD, near ? 10 : 3);
    for (const s of near ? [-.082, .082] : [0]) F.bar([front, r, s], [hu + .03, hv - .1, s * .85], near ? .021 : .036, M(K.cast ? DARK : CHROME));
    const [bv, bw] = K.bar; if (near) { for (const s of [-1, 1]) { F.bar([hu + .01, bv - .06, 0], [hu - .02, bv, s * .15], .012, M(CHROME)); F.bar([hu - .02, bv, s * .15], [hu - .1, bv - .01, s * bw], .016, M(BLACK)); F.bar([hu - .05, bv, s * .22], [hu - .06, bv + .15, s * .29], .007, M(BLACK)); F.box(hu - .075, hu - .055, bv + .11, bv + .2, s * .3 - .05, s * .3 + .05, M(BLACK), 'tb'); } }
    else F.box(hu - .08, hu - .04, bv - .02, bv + .015, -bw, bw, M(BLACK), 'tb');
    const [lu, lv, lr] = K.lamp; if (near) { pod(F, [[lu - .13, lv, lr * .5, lr * .5], [lu - .06, lv, lr, lr], [lu, lv, lr * 1.04, lr * 1.04]], PAINT, 7); pod(F, [[lu, lv, lr, lr], [lu + .025, lv, lr * .6, lr * .6], [lu + .03, lv, .004, .004]], 0xf0ecdc, 7); F.box(lu - .12, lu - .05, lv + lr, lv + lr + .07, -.07, .07, M(BLACK), 'b'); if (K.cast) both(F, [F.at(lu - .02, lv + .08, -.1), F.at(lu - .02, lv + .08, .1), F.at(lu - .13, lv + .24, .07), F.at(lu - .13, lv + .24, -.07)], 0x2c3136); }
    else F.box(lu - .1, lu + .01, lv - lr * .9, lv + lr * .9, -lr * .9, lr * .9, M(0xe6e3d6), 'l');
  });
  part(F, PART.box, () => { const b = K.seat[0][0] - .16, t = K.tail + .17; F.box(b, b + .44, t, t + .44, -.23, .23, m(L.PLASTER, BOX), 'b', .95); if (near) F.box(b - .012, b + .452, t + .37, t + .41, -.242, .242, m(L.PLASTER, BLACK), 'b', .9); });
  if (near) {
    part(F, PART.side, () => F.bar([-.02, .28, -.1], [-.09, .035, -.25], .014, M(BLACK)));
    part(F, PART.centre, () => { for (const s of [-1, 1]) F.bar([-.12, .27, s * .09], [-.2, .015, s * .17], .015, M(BLACK)); });
    part(F, PART.bag, () => bag(F.sub(K.head[0] - .1, 0, -.26), K.bar[0] - .03));
    part(F, PART.helmet, () => { const [a, b, h] = K.seat[2]; pod(F, [[-.13, 0, .03, .04], [-.1, 0, .1, .1], [0, .01, .135, .125], [.1, -.01, .1, .1], [.13, -.02, .03, .05]].map(([x, y, p, q]) => [a + .1 + x, b + h + .11 + y, p, q]), TRIM, 8); });
  }
}
/** a shopping bag that hangs from v down */
function bag(F, v) { const S = [[0, .02], [.1, .05], [.22, .12], [.36, .13], [.4, .05]], n = 6; for (let k = 0; k + 1 < S.length; k++) for (let i = 0; i < n; i++) { const p = (j, t) => { const a = t / n * 6.2832; return F.at(Math.cos(a) * S[j][1] * .7, v - S[j][0], Math.sin(a) * S[j][1]); }; F.m.face([p(k + 1, i), p(k, i), p(k, i + 1), p(k + 1, i + 1)], O, 0xe3c53a, [.7, 1, 1, .7], L.PLASTER); } }
/** a Vespa and its likes: a step for the feet, a round tail over the engine, small wheels */
function scooter(F, near) {
  const n = near ? 14 : 9, c = near ? 8 : 6; wheel(F, -.52, .215, .05, n, 3, true); pod(F, [[-.8, .56, .05, .06], [-.7, .55, .17, .15], [-.45, .52, .21, .19], [-.2, .5, .18, .13], [-.12, .48, .06, .06]], PAINT, c); pod(F, [[-.7, .79, .02, .06], [-.6, .79, .045, .13], [-.25, .78, .045, .13], [-.1, .77, .02, .06]], SEAT, near ? 7 : 5, L.PLASTER);
  F.box(-.2, .34, .24, .3, -.17, .17, M(PAINT), 'l', .85); both(F, [F.at(.3, .28, -.2), F.at(.3, .28, .2), F.at(.44, .84, .16), F.at(.44, .84, -.16)], PAINT); F.box(-.86, -.79, .58, .65, -.05, .05, M(0xc8342c), 'l'); F.box(-.875, -.865, .36, .49, -.085, .085, M(0xf2efe4), 'btr'); if (near) { F.bar([-.15, .2, .15], [-.62, .24, .17], .035, M(BLACK)); for (const s of [-1, 1]) { const q = [F.at(-.66, .5, s * .185), F.at(-.3, .5, s * .185), F.at(-.3, .56, s * .188), F.at(-.66, .56, s * .188)]; F.m.face(s > 0 ? q : q.reverse(), O, TRIM, 1, L.METAL); } }
  part(F, PART.turns, () => { wheel(F, .6, .215, .048, n, 3, true); guard(F, .6, .215, .25, .1, 2.9, .07, PAINT, near ? 7 : 3); F.bar([.6, .23, .06], [.45, .84, 0], .026, M(STEEL)); pod(F, [[.33, .95, .03, .05], [.38, .95, .075, .12], [.48, .94, .07, .085], [.5, .94, .03, .04]], PAINT, c); F.box(.37, .4, .94, .97, -.33, .33, M(BLACK), near ? '' : 'tb'); if (near) { pod(F, [[.485, .94, .055, .055], [.51, .94, .004, .004]], 0xf0ecdc, 7); for (const s of [-1, 1]) { F.bar([.39, .96, s * .2], [.36, 1.13, s * .27], .007, M(BLACK)); F.box(.35, .37, 1.1, 1.18, s * .28 - .05, s * .28 + .05, M(BLACK), 'tb'); } } });
  if (near) { part(F, PART.side, () => F.bar([-.1, .24, -.12], [-.16, .035, -.24], .014, M(BLACK))); part(F, PART.centre, () => { for (const s of [-1, 1]) F.bar([-.15, .24, s * .09], [-.24, .015, s * .15], .015, M(BLACK)); }); part(F, PART.bag, () => bag(F.sub(.3, 0, 0), .78)); part(F, PART.helmet, () => pod(F, [[-.13, 0, .03, .04], [-.1, 0, .1, .1], [0, .01, .135, .125], [.1, -.01, .1, .1], [.13, -.02, .03, .05]].map(([x, y, p, q]) => [-.35 + x, .93 + y, p, q]), TRIM, 8)); }
}
/** 30 m and more away, and in the mirrors: one shape for all models */
function light(F) {
  const at = (u, t, r, d) => F.at(u + Math.cos(t) * r, .3 + Math.sin(t) * r, d), ring = (u, n) => { for (let i = 0; i < n; i++) { const a = i / n * 6.2832, b = (i + 1) / n * 6.2832; both(F, [at(u, a, .3, 0), at(u, b, .3, 0), at(u, b, .22, 0), at(u, a, .22, 0)], TYRE, .95); } both(F, [at(u, .25, .22, 0), at(u, .37, .22, 0), at(u, 3.39, .22, 0), at(u, 3.51, .22, 0)], 0xaeb1b3); };
  ring(-.6, 8); pod(F, [[-.08, .78, .05, .06], [.14, .81, .11, .125], [.36, .83, .03, .05]], PAINT, 5); F.box(-.72, -.06, .74, .85, -.11, .11, m(L.PLASTER, BLACK), 'r'); F.box(-.14, .14, .2, .54, -.08, .08, M(0x6c6f71), 'u'); F.box(-.38, -.12, .52, .7, -.11, .11, M(PAINT), 'tulr'); F.box(-.84, -.2, .24, .31, .1, .16, M(CHROME), 'l'); F.box(-.96, -.9, .46, .7, -.07, .07, M(0xc8362c), 'tr');
  part(F, PART.turns, () => { ring(.62, 8); F.m.face([F.at(.35, .5, .05), F.at(.82, .58, .05), F.at(.82, .58, -.05), F.at(.35, .5, -.05)], O, GUARD, 1, L.METAL); F.bar([.62, .3, 0], [.4, 1.0, 0], .034, M(CHROME)); F.box(.33, .37, 1.0, 1.035, -.33, .33, M(BLACK), 'b'); F.box(.46, .56, .82, .98, -.08, .08, M(0xe9e6da), 'l'); });
}
/** the shape of a model as the graphics card gets it. form: 0 near, 1 middle, 2 light, 3 a few boxes for the far side of a phone. The colours that a bike chooses are marked */
export function bikeShape(model, form) {
  const g = new Mesh(4096), F = new Frame(g, 0, 0, 0, 0, -1); // forward = -z, right = +x
  if (form === 3) { F.box(-.88, .86, .06, .58, -.05, .05, M(0x26262a), 'tu'); F.box(-.42, .42, .5, .9, -.1, .1, M(PAINT), 'u'); F.box(.36, .42, .95, 1.03, -.32, .32, M(0x26262a), 'u'); }
  else if (form === 2) light(F); else if (MODELS[model] === 'scooter') scooter(F, !form); else motor(F, KIND[MODELS[model]], !form);
  const d = g.done(0, 0, 0); for (let i = 0; i < d.col.length; i += 4) { const k = SLOTS.indexOf(d.col[i] << 16 | d.col[i + 1] << 8 | d.col[i + 2]); d.aux[i + 1] = k + 1; } return d;
}

// ---- what one bike looks like
const REDS = [0, 0, 0, 1, 1, 2, 3], BLACKS = [4, 4, 5, 6];
const MUD = 0x8d9296; // the chrome of a front guard: seen from the front it mirrors the road, so it is grey and not white
const SEATS = [0x232225, 0x232225, 0x2b2a2e, 0x1f1e22, 0x29272b, 0x1b1a1d, 0x4a2a20, 0x4f1d23, 0xaab2b6], BOXES = [0xe8b81c, 0x222126]; // covers: black in all frames where one can see it, the brown and dark red ones are an estimate. The last one: a new bike still has the plastic of the factory on its seat
const covered = k => (k >> 17 & 3) === 3, seatOf = k => covered(k) ? 8 : ((k >> 2 & 15) * 5 + (k >> 6 & 7) * 3 + (k >> 9 & 15)) % 8;
/** paint of the tank: reds, blacks, then the colours that one sees now and then */
export const BIKE_PAINT = [0xb3202a, 0xa31c25, 0xc22b24, 0x7d1a22, 0x1c1c20, 0x17181d, 0x2a2a2f, 0x1e4f86, 0x2a3f6e, 0x9ea3a8, 0x4b4f55, 0x1f9e45, 0xd9bd2c, 0xc4552a, 0xdedbd2, 0x6fa6b8];
const TRIMS = [0xe9e6dc, 0xb9bdc1, 0xd9a840, 0x4a9ad0, 0x3f9a5a, 0xe0702a, 0xb3202a, 0x1c1c20];
const RED = [0, 0, 2, 3, 4, 7], BLACK_ = [3, 3, 4, 6, 1, 2, 0], OTHER = [0, 1, 7, 7];
const shares = { any: [58, 21, 17, 4], sale: [50, 19, 27, 4] }; // percent of each model: an estimate from the films, docs/TOWN-LIFE.md
/** the numbers of all bikes of one block, in the order of the list: { model, paint, trim, steer, dust, lean, bag, helmet, chrome }. Two bikes side by side are never twins. it.sale: new and for sale. it.up: on its main stand. it.box: it brings food to houses */
export function bikeLooks(items) {
  const out = []; for (const it of items) { if (it.t !== 'bike') continue; const R = dice('bike' + it.seed), near = out.filter(o => (o.x - it.x) ** 2 + (o.z - it.z) ** 2 < 6.3); let o = null, worst = 9;
    for (let k = 0; k < 12 && worst; k++) { const S = it.sale ? shares.sale : shares.any; let r = R() * 100, model = 0; while ((r -= S[model]) > 0 && model < 3) model++;
      const hue = model === 3 ? R.of([9, 14, 15, 0, 4, 7]) : (q => it.sale ? q < .5 ? R.of([0, 0, 1, 2]) : q < .65 ? 3 : q < .9 ? R.of(BLACKS) : R.of([7, 7, 8, 9, 11, 11]) : q < (model === 2 ? .3 : .5) ? R.of(REDS) : q < (model === 2 ? .72 : .84) ? R.of(BLACKS) : model === 0 ? R.of([7, 8, 8, 11, 12, 10]) : R.of([7, 8, 9, 10, 13, 14]))(R()), trim = R.of(hue < 4 || hue === 13 ? RED : hue < 7 ? BLACK_ : OTHER);
      const like = near.filter(q => q.model === model && q.group === (hue < 4 ? 0 : hue < 7 ? 1 : hue)), same = like.some(q => q.trim === trim) ? 3 : like.some(q => (q.x - it.x) ** 2 + (q.z - it.z) ** 2 < 1.2) ? 2 : like.length > 1 ? 1 : 0; if (same < worst) { worst = same; o = { model, hue, group: hue < 4 ? 0 : hue < 7 ? 1 : hue, trim }; } }
    const lean = !it.up; out.push({ it, x: it.x, z: it.z, model: o.model, paint: o.hue, group: o.group, trim: o.trim, lean, steer: it.sale ? R.of([1, 3, 8, 9, 10, 10, 11, 12, 13]) : !lean ? 2 + (R() * 3 | 0) : R.is(.45) ? 11 + (R() * 4 | 0) : R.is(.62) ? 5 + (R() * 5 | 0) : R() * 4 | 0, dust: it.sale ? 0 : [0, 1, 1, 2, 2, 3, 4, 5, 6, 7][R() * 10 | 0], bag: !it.sale && !it.box && R.is(.05), box: it.box && o.model < 3 ? 1 + (o.hue >> 1 & 1) : 0, helmet: !it.sale && R.is(.09), cover: it.sale ? it.up && dice('new' + it.seed).is(.34) : !it.box && dice('cover' + it.seed).is(.05) /* some keep the plastic on the seat for years: an estimate */, chrome: R.is(o.model === 1 ? .8 : o.group === 1 ? .35 : .6), tilt: lean ? R.in(.15, .22) : 0 }); } return out;
}
/** one bike as a number that a list of small floats keeps whole */
export const packLook = o => o.model | o.paint << 2 | o.trim << 6 | o.steer << 9 | o.dust << 13 | (o.lean ? 1 : 0) << 16 | (o.cover || o.bag ? 1 : 0) << 17 | (o.cover || o.helmet && !o.bag ? 1 : 0) << 18 | (o.chrome ? 1 : 0) << 19 | (o.it.plain ? 1 : 0) << 20 | (o.box ? 1 : 0) << 21 | (o.it.rear ? 1 : 0) << 22 | (o.it.front ? 1 : 0) << 23;
export const modelOf = k => k & 3, plainOf = k => k >> 20 & 1, leans = k => k >> 16 & 1;
/** one wheel on the raised strip at the kerb: 1 the front one, -1 the rear one. The bike then tips by TIP and its middle lies UP higher */
export const tipOf = k => (k >> 23 & 1) - (k >> 22 & 1), TIP = .0985, UP = .06;
const PAINTED = BIKE_PAINT.map(c => [c >> 16, c >> 8 & 255, c & 255]);
/** the three numbers of the shader (PARK below): paint in the low 8 bits, above it steer, dust and stripes, parts */
export function inks(k, out, i) { const c = PAINTED[k >> 2 & 15]; out[i] = c[0] + 256 * (16 + (k >> 9 & 15)); out[i + 1] = c[1] + 256 * ((k >> 13 & 7) + 8 * (k >> 6 & 7)); out[i + 2] = c[2] + 256 * ((k >> 16 & 15 & (covered(k) ? 9 : 15)) + (k >> 21 & 1) * (1 + (k >> 3 & 1) * 2) * 16 + seatOf(k) * 64); }
const vec = c => `vec3( ${[c >> 16, c >> 8 & 255, c & 255].map(v => (v / 255).toFixed(3)).join(', ')} )`;
export const LEAN = .175, SHIFT = .8; // the lean on the side stand; the wheels then stand a little to the right, so that the bike keeps the middle of its place
const shapes = [], A = [0, .954, .3], Q = [0, .3, -.62];
/** one bike with its own look as part of a larger mesh, forward = -d of the frame: what PARK does on the graphics card */
export function bakeBike(F, o, form = 0) {
  const g = shapes[o.model * 4 + form] ??= bikeShape(o.model, form), M = F.m, c = Math.cos((o.steer - 3) * .055), s = Math.sin((o.steer - 3) * .055), t = o.lean ? LEAN : 0, tip = tipOf(packLook(o)), tc = Math.cos(tip * TIP), ts = Math.sin(tip * TIP), ct = Math.cos(t), st = Math.sin(t), at = M.n, turn = v => { const k = v[0] * A[0] + v[1] * A[1] + v[2] * A[2], x = [A[1] * v[2] - A[2] * v[1], A[2] * v[0] - A[0] * v[2], A[0] * v[1] - A[1] * v[0]]; return v.map((e, j) => e * c + x[j] * s + A[j] * k * (1 - c)); };
  const inks_ = [0, BIKE_PAINT[o.paint], TRIMS[o.trim], o.chrome ? MUD : BIKE_PAINT[o.paint], SEATS[seatOf(packLook(o))], BOXES[o.box === 2 ? 1 : 0]]; for (let i = 0; i < g.pos.length / 3; i++) {
    let p = [g.pos[i * 3], g.pos[i * 3 + 1], g.pos[i * 3 + 2]], n = [g.nor[i * 4] / 127, g.nor[i * 4 + 1] / 127, g.nor[i * 4 + 2] / 127]; const k = g.aux[i * 4 + 3], slot = g.aux[i * 4 + 1]; if (k === 2 && !o.lean || k === 3 && o.lean || k === 4 && !o.bag || k === 5 && !o.helmet || k === 6 && !o.box) p = [0, .4, 0]; else if (k === 1 || k === 4) { p = turn(p.map((v, j) => v - Q[j])).map((v, j) => v + Q[j]); n = turn(n); }
    const x = p[0] * ct - p[1] * st + st * SHIFT, y = p[1] * ct + p[0] * st, nx = n[0] * ct - n[1] * st, ny = n[1] * ct + n[0] * st, q = i * 4; let col = slot ? inks_[slot] : g.col[q] << 16 | g.col[q + 1] << 8 | g.col[q + 2]; const d = o.dust / 7 * (.5 - .34 * Math.min(1, Math.max(0, (y - .1) / .8))), mix = (a, b) => a + (b - a) * d | 0; col = mix(col >> 16, 140) << 16 | mix(col >> 8 & 255, 125) << 8 | mix(col & 255, 102);
    const Y = y * tc - p[2] * ts + (tip ? UP : 0), Z = p[2] * tc + y * ts, nY = ny * tc - n[2] * ts, nZ = n[2] * tc + ny * ts; M.v(...F.at(x, Y, Z), F.rx * nx + F.nx * nZ, nY, F.rz * nx + F.nz * nZ, 0, 0, col, g.col[q + 3] / 255, g.aux[q], 0, 0); }
  for (let i = 0; i < g.idx.length; i += 3) M.tri(at + g.idx[i], at + g.idx[i + 1], at + g.idx[i + 2]);
}
/** the graphics card turns the handlebar, hides what this bike has not, and paints it. ink = the three numbers of inks() */
export const PARK = /* glsl */`
  void parkTurn( inout vec3 p, inout vec3 n, float part, vec3 ink ) {
    float bits = floor( ink.z / 256.0 ), leans = mod( bits, 2.0 );
    if ( part == 2.0 && leans < 0.5 || part == 3.0 && leans > 0.5 || part == 4.0 && mod( floor( bits * 0.5 ), 2.0 ) < 0.5 || part == 5.0 && mod( floor( bits * 0.25 ), 2.0 ) < 0.5 || part == 6.0 && mod( floor( bits / 16.0 ), 2.0 ) < 0.5 ) { p = vec3( 0.0, 0.4, 0.0 ); return; }
    if ( part != 1.0 && part != 4.0 ) return;
    float a = ( floor( ink.x / 256.0 ) - 19.0 ) * 0.055, c = cos( a ), s = sin( a ); vec3 A = vec3( 0.0, 0.954, 0.300 ), Q = vec3( 0.0, 0.30, -0.62 ), v = p - Q;
    p = Q + v * c + cross( A, v ) * s + A * dot( A, v ) * ( 1.0 - c ); n = n * c + cross( A, n ) * s + A * dot( A, n ) * ( 1.0 - c ); }
  const vec3 PARK_TRIM[ 8 ] = vec3[ 8 ]( ${TRIMS.map(vec).join(', ')} ), PARK_SEAT[ 9 ] = vec3[ 9 ]( ${SEATS.map(vec).join(', ')} );
  vec3 parkPaint( float slot, vec3 own, vec3 ink, float y ) {
    vec3 c = mod( ink, 256.0 ) / 255.0; float more = floor( ink.y / 256.0 ), dust = mod( more, 8.0 ) / 7.0;
    if ( slot > 0.5 ) own = slot < 1.5 ? c : slot < 2.5 ? PARK_TRIM[ int( more / 8.0 ) ] : slot > 4.5 ? mod( floor( ink.z / 8192.0 ), 2.0 ) > 0.5 ? ${vec(BOXES[1])} : ${vec(BOXES[0])} : slot > 3.5 ? PARK_SEAT[ int( ink.z / 16384.0 ) ] : mod( floor( ink.z / 2048.0 ), 2.0 ) > 0.5 ? ${vec(MUD)} : c;
    return mix( own, vec3( 0.55, 0.49, 0.40 ), dust * mix( 0.50, 0.16, smoothstep( 0.1, 0.9, y ) ) ); }`;
