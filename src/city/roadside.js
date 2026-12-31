// Draws what layout.js has placed in one cell: loose things, wires, and the floor in front of the shops.
import { archBoard } from '../town/arch-boards.js';
import { tower } from './isb.js';
import { Frame, L, dice, atNight, handheld } from './mesh.js';
import * as P from './props.js';
import * as B from './bazaar.js';
import * as V from './pavement.js';
import { BIKE_PAINT, bakeBike, bikeLooks } from './bikeshapes.js';
const m = (l, c, g = 0) => ({ l, c, g });

const DRAW = {
  chai: P.chaiStall, cart: P.cart, juice: P.juice, fruit: P.fruitStall, tikka: P.tikka, shelter: (F, R, lo, g) => P.shelter(F, R, g.rects[R.of(g.ads ?? g.boards)]), crates: (F, R) => { P.crate(F, -.65, 0, 0, R, true); P.crate(F, .0, 0, .05, R, true); P.crate(F, -.35, .32, 0, R, true); }, sacks: (F, R) => P.sacks(F, 0, 0, 0, R), bench: (F, R) => P.bench(F, 0, 0, 0, R), drum: P.drum, bricks: P.bricks, tyres: P.tyrePile,
  cooler: P.cooler, bush: P.bush, shrub: P.shrub, polelamp: P.lampTwo, rack: P.rack, plants: P.plants, barber: P.barber, cobbler: P.cobbler, cat: P.cat, dustbin: P.dustbin, bollard: P.bollard, genset: (F, R, lo, g, it) => P.genset(F, R, lo, /~blue$/.test(it?.seed ?? '')), board: (F, R, lo, g, it) => P.shopBoard(F, R, g.rects[R.of(g.group[it?.seed.split('~')[1]] ?? g.ads ?? g.boards)]), clock: (F, R, lo) => P.clockTower(F, lo),
  chowk: (F, R, lo, signs) => P.chowkTower(F, lo, signs?.rects[signs.group.chowk?.[0]]), umbrella: B.umbrella, rehri: (F, R, lo) => B.rehri(F, R, lo) /* no more values: the next one would be fruit on every cart */, fruitcart: (F, R, lo) => B.rehri(F, R, lo, true), degh: B.degh, arcade: (F, R, lo, signs, it) => { const g = signs?.group.neon ?? signs?.group.dark, any = g && g[R() * g.length | 0], i = signs?.arch?.[archBoard(it.seed)] ?? any; B.arcade(F, R, lo, g && Object.assign(signs.rects[i], { id: i })); }, lamppost: B.lampPost, shoewall: B.shoeWall, swatch: B.swatch, dummies: B.dummies, charpai: B.charpai, glasscase: (F, R, lo, signs, it) => B.glassCase(F, R, /~phone$/.test(it?.seed)), water: B.water, chairs: B.chairs, bundle: B.bundle, cartons: B.cartons, pots: B.pots, cone: B.cone, trunks: B.trunks, rugs: B.rugs, rail: B.rail, heap: (F, R, lo) => B.stand(F, R, lo, 0), shoerow: (F, R, lo) => B.stand(F, R, lo, 1), bookpile: (F, R, lo) => B.stand(F, R, lo, 2),
  steelbench: B.steelBench, flood: (F, R, lo) => B.flood(F, R, lo) /* no more values: the next one makes the ring */, floodpole: (F, R, lo) => B.flood(F, R, lo, true), wheelbin: B.wheelBin, planter: B.planter, slatbox: B.slatBox, load: B.load, spread: B.spread, bags: B.bags, stools: B.stools, shadeS: (F, R, lo) => B.shade(F, R, lo, 1.1, .7), shadeL: (F, R, lo) => B.shade(F, R, lo, 1.6, .93), tarp4: (F, R, lo) => B.tarp(F, R, lo, 1.55, 1.98), tarp5: (F, R, lo) => B.tarp(F, R, lo, 1.85, 2.48), tarp6: (F, R, lo) => B.tarp(F, R, lo, 2.05, 2.98), tarp7: (F, R, lo) => B.tarp(F, R, lo, 2.05, 3.48),
  ucbin: V.ucBin, gasCage: V.gasCage, extinguishers: V.extinguishers, palmpot: (F, R, lo) => V.potPlant(F, R, lo, true), whitepot: (F, R, lo) => V.potPlant(F, R, lo), covered: V.covered, fans: V.fans, fridge: V.fridge, cycle: V.cycle, sapling: V.sapling, rims: V.rims, toys: V.toys, bananas: V.bananas,
  palmBox: B.palmBox, shortPalm: B.shortPalm, kerbBlock: B.kerbBlock, roundBush: P.roundBush, broadBush: P.roundBush,
};
const SIMPLE = /^(ucbin|extinguishers|palmpot|whitepot|covered|fans|fridge|cycle|sapling|rims|toys|bananas|trunks|rugs|rail|umbrella|rehri|fruitcart|degh|charpai|arcade|flood|lamppost|shoewall|swatch|dummies|bundle|cartons|heap|shoerow|bookpile|spread|bags|stools|steelbench|wheelbin|planter|palmBox|shortPalm|kerbBlock|slatbox|shade|tarp)/; // these know a simple form of their own
const SEEN_FAR = /genset|glasscase|water|pots|sacks|chairs|chai|cart|juice|fruit|tikka|shelter|clock|barber/; // drawn (simpler) in the middle distance too

export function drawItem(mesh, it, lod, signs, look) {
  mesh.dim = /^st\d/.test(it.seed) ? .7 : 0; // beside a street of the town
  const F = new Frame(mesh, it.x, it.y, it.z, it.rx, it.rz), R = dice(it.t + it.seed); if (it.t === 'pole') { if (!lod && /^st/.test(it.seed)) mesh.fine(() => P.tangle(F, dice('tangle' + it.seed))); if (!it.dark) streetLamp(mesh, F, 'street' + it.seed, lod); return it.bare ? P.mast(F, lod > 0) : (it.steel ? P.mastSteel : P.pole)(F, dice('p' + it.seed), 9.5, lod > 0); } if (it.t === 'transformer') return P.transformer(F, R, lod > 0);
  if (it.t === 'chowk' && lod) for (const p of P.chowkLamps(F)) mesh.light(...p, 0xffe0b4, .7, 13); // its two street lamps light the crossing
  const q = LAMPED[it.t]; if (q) { if (lod) mesh.light(...F.at(0, /^tarp/.test(it.t) ? -1.4 : 0, .8), q[0], q[1], q[2]); if (!/^(glasscase|spread)$/.test(it.t) && (lod ? !/^(shade|tarp)/.test(it.t) : /fruit|barber|shelter/.test(it.t))) mesh.hush(() => { const w = /shelter|juice|fruit/.test(it.t) ? .7 : .07; F.box(-w, w, q[3] - .05, q[3] + .04, -.05, .03, m(L.METAL, q[0], atNight(1)), lod ? 'b' : ''); }); }
  if (it.t === 'bike') { const o = look ?? bikeLooks([it])[0]; if (lod) mesh.hush(() => farBike(F, o)); else bakeBike(F, o); return null; }
  if (!lod) DRAW[it.t]?.(F, R, false, signs, it); else if (/^(clock|bush|shrub|roundBush|broadBush|polelamp|chowk)$/.test(it.t) || SIMPLE.test(it.t)) DRAW[it.t](F, R, true, signs, it); else if (SEEN_FAR.test(it.t)) mesh.hush(() => rough(F, it.t, R, /~phone$/.test(it.seed))); return null;
}
/** light round a stall after dark: colour, power, radius, height of its bulb */
/** four of five poles carry a street lamp on an arm towards the road: old warm ones and new white ones; the fifth has none */
function streetLamp(mesh, F, seed, lod) {
  const R = dice(seed), kind = R(), c = kind < .4 ? 0xffb765 : 0xfff2e0; if (kind > .8) return; const y = 6.35 + R() * .3, u = 1.35 + R() * .5;
  mesh.hush(() => { F.bar([.1, y - .5, 0], [u, y, 0], .035, m(L.METAL, 0x6d7072)); F.box(u - .12, u + .42, y - .03, y + .07, -.11, .11, m(L.METAL, 0x5c5f62), ''); F.box(u - .08, u + .38, y - .07, y - .03, -.08, .08, m(L.METAL, c, atNight(1)), 't'); });
  if (lod) mesh.light(...F.at(u + .6, y - 2.9, 0), c, R.in(.9, 1.6), R.in(16, 22)); // the halo stands 2.9 m above the point of light
}
const LAMPED = { spread: [0xeef2ff, .55, 4, .3], chai: [0xffb060, .8, 6, 1.95], cart: [0xffc080, .55, 4.5, 1.85], juice: [0xe6f0ff, .7, 5.5, 2.2], fruit: [0xffd8a0, .7, 5.5, 2.1], tikka: [0xff8a40, .65, 5, 1.0], shelter: [0xdfeaff, .55, 6, 2.75], barber: [0xffd8a8, .4, 4, 1.9], clock: [0xffc890, 1.6, 10, 1], cooler: [0xcfe4ff, .22, 3, 1.2], glasscase: [0xffd890, .5, 3.6, 1.0], shadeS: [0xffe2b0, .6, 5, 2.2], shadeL: [0xffe2b0, .75, 6, 2.2], umbrella: [0xfff0d0, .7, 5.5, 2.0], degh: [0xff9a50, .5, 4, .2], tarp4: [0xffe2b0, .9, 9, 0], tarp5: [0xffe2b0, .9, 9, 0], tarp6: [0xfff2e0, .9, 10, 0], tarp7: [0xfff2e0, .9, 10, 0] };
/** a parked bike 60 m and more away. A market has hundreds of them */
function farBike(F, o) { const c = m(L.METAL, BIKE_PAINT[o.paint]), k = m(L.METAL, 0x26262a); if (handheld.on) { F.box(-.05, .05, .06, .58, -.86, .88, k, 'btu'); F.box(-.1, .1, .5, .9, -.42, .42, c, 'u'); return; } for (const z of [-.6, .62]) F.box(-.05, .05, .04, .6, z - .28, z + .28, k, 'btu'); F.box(-.09, .09, .38, .7, -.3, .4, k, 'btu'); F.box(-.1, .1, .7, .92, -.42, .3, c, 'bu'); }
/** a few boxes in the right colours for things 60 m and more away */
function rough(F, t, R, phone) {
  const M = c => m(L.METAL, c), k = M(0x26262a);
  if (t === 'glasscase') { F.box(-.72, .72, 0, .52, -.27, .27, m(L.WOOD, R.of([0x8a5a30, 0x6a4024, 0xe6ded0])), 'u'); F.m.face([F.at(-.7, .54, .2), F.at(.7, .54, .2), F.at(.7, 1, -.2), F.at(-.7, 1, -.2)], [[0, .34], [1.4, .34], [1.4, 0], [0, 0]], phone ? 0x59636e : 0xffffff, 1, phone ? L.PLASTER : L.GOLD, 0, 60); return; }
  if (t === 'water') { F.box(-.2, .2, .58, .63, -.2, .2, M(0x8b8f92), 'u'); F.box(-.14, .14, .63, 1.08, -.14, .14, M(R.of([0xe0642a, 0xe0642a, 0x2f6fae, 0xc23a30]))); return; }
  if (t === 'pots') { F.box(-.24, .24, 0, R.in(.6, 1.25), -.24, .24, M(0x8f9397)); return; }
  if (t === 'chairs') { const c = M(R.of([0xb8322a, 0xb8322a, 0x2f5f96, 0xe9e2d2, 0x3f7a5a])); F.box(-.6, -.16, .2, .44, -.21, .21, c, 'u'); F.box(-.6, -.16, .44, .88, -.23, -.19, c, 'u'); return; }
  if (t === 'sacks') { F.box(-.25, 1.2, 0, .55, -.25, .3, m(L.CLOTH, 0xd9cdb4)); return; }
  if (t === 'shelter') { F.box(-3.2, 3.2, 2.8, 3.1, -1.2, 1.3, M(0xb3202a), ''); F.box(-3, 3, .3, 2.3, -.98, -.94, m(L.OFFICE, 0x9fc0c0), ''); return; }
  const c = R.of([0x0e6a48, 0xb3202a, 0x2a5f96, 0xe0a030]); F.box(-1.1, 1.1, 0, .92, -.45, .4, m(L.PLASTER, 0xb9a48c), 'u', 1, .6); const top = [[-1.4, 2.05, .9], [1.4, 2.05, .9], [1.4, 2.5, -.8], [-1.4, 2.5, -.8]]; F.m.face(top.map(p => F.at(...p)), [[0, 0], [2, 0], [2, 1], [0, 1]], c, 1, L.CLOTH); F.m.face(top.map(p => F.at(...p)).reverse(), [[0, 0], [2, 0], [2, 1], [0, 1]], c, .5, L.CLOTH);
}
/** where the wires leave a pole: worked out without drawing it */
const hooks = (mesh, it) => { const n = mesh.n, t = mesh.t, s = mesh.soft.length, y = mesh.tiny.length, p = drawItem(mesh, it, 1); mesh.n = n; mesh.t = t; mesh.soft.length = s; mesh.tiny.length = y; return p; };

export function roadside(mesh, cell, lod, signs, net) { // wires: see cables()
  const small = lod === 1 && handheld.on, looks = new Map(lod ? bikeLooks(cell.items).map(o => [o.it, o]) : []), tall = /^(pole|transformer|chowk|flood|umbrella|shade|tarp|shelter|bill)/;
  for (const it of cell.items) if (lod || it.t !== 'bike') { if (small && !tall.test(it.t)) mesh.fine(() => drawItem(mesh, it, lod, signs, looks.get(it))); else drawItem(mesh, it, lod, signs, looks.get(it)); } // near bikes: bikes.js
  floors(mesh, cell, lod, net);
}
/** what lies on the ground: the paving before the shops, the service lane, yards and patches. tools/feet.mjs measures it too */
export function floors(mesh, cell, lod, net) {
  mesh.hush(() => { for (const f of cell.floor) if (f.lane) laneFloor(mesh, f, net); else if (f.yard) mesh.face(f.yard.map(p => [p[0], net.land(...p) + .045, p[1]]), f.yard.map(p => [p[0] / 3, p[1] / 3]), f.tone, .95, L.ROAD); else if (f.patch) patch(mesh, f, net); else forecourt(mesh, f, lod, net); });
}

/** the bundle over a narrow lane, from a hook in one wall to a hook in the other: thin and thicker strands that sag differently, some tied together. None is thicker than 4 cm (the number in P.wire is half of it) */
function web(mesh, { a, to, walls }, R) { const n = R.of([2, 3, 4, 5, 6, 8]); for (let i = 0; i < n; i++) { const k = R.in(-.16, .16); P.wire(mesh, [a.x + a.rx * k, a.y + R.in(-.12, .12), a.z + a.rz * k], [to[0] + a.rx * k, to[1] + R.in(-.12, .12), to[2] + a.rz * k], R.in(.08, .5), i > 1 ? R.in(.005, .012) : R.in(.012, .02), 0x1d1c1f, 6); }
  if (walls) for (const [[x, y, z], [wx, wz]] of [[[a.x, a.y, a.z], walls[0]], [to, walls[1]]]) { // the iron bracket from the wall to the end of the bundle, its strut, and the wires that turn along it into the house
    const iron = 0x55504a, at = (t, h) => [x + (wx - x) * t, y + h, z + (wz - z) * t]; P.wire(mesh, at(-.06, .02), at(1.04, .02), 0, .026, iron, 1); P.wire(mesh, at(.3, 0), at(1.04, -.5), 0, .018, iron, 1); P.wire(mesh, at(0, -.03), at(1.04, -.12), .05, .016, 0x1d1c1f, 3); P.wire(mesh, at(0, .06), at(1.04, .1), .03, .01, 0x1d1c1f, 2); }
  if (n > 3) { const t = R.in(.12, .3), r = R.in(.16, .26), dx = to[0] - a.x, dy = to[1] - a.y, dz = to[2] - a.z, l = Math.hypot(dx, dz), c = [a.x + dx * t, a.y + dy * t - 1.2 * t * (1 - t) - r, a.z + dz * t]; let p = null; for (let j = 0; j <= 10; j++) { const g = j / 10 * 6.283, q = [c[0] + dx / l * Math.cos(g) * r, c[1] + Math.sin(g) * r * 1.2, c[2] + dz / l * Math.cos(g) * r]; if (p) P.wire(mesh, p, q, 0, .01, 0x1d1c1f, 1); p = q; } } } // a roll of spare wire tied to the bundle

/** all wires of one cell, into a mesh of their own (thin things need see-through edges) */
export function cables(mesh, cell) {
  for (const w of cell.wires) { if (w.k === 'tower') { tower(mesh, w); continue; } const R = dice('wire' + w.seed); if (w.a.t === 'eye') { web(mesh, w, R); continue; } const A = hooks(mesh, w.a); if (w.to) { P.wire(mesh, A[6 + (R() * 4 | 0)], w.to, .35, .012, 0x1d1c1f, 5); continue; }
    const B = hooks(mesh, w.b); for (let i = 0; i < (w.high ? 6 : A.length); i++) P.wire(mesh, A[i], B[i], i >= 6 ? (w.tight ? R.in(.25, .48) : R.in(.5, 1.3)) : w.high || w.tight ? .3 : .45, i >= 6 ? R.in(.022, .042) : .014, 0x1d1c1f, 7); }
}

/** one piece of the service lane behind the pavement: old asphalt between two rows of kerb stones */
function laneFloor(mesh, f, net) { const up = (p, k) => [p[0], net.land(p[0], p[1]) + k, p[1]], [a, b, c, d] = f.lane, q = [a, b, c, d].map(p => up(p, .055)), s = p => [p[0] / 3, p[1] / 3]; mesh.face(q, [a, b, c, d].map(s), 0x7a7470, .95, L.ROAD); for (const [p, r] of [[a, b], [d, c]]) { const dx = r[0] - p[0], dz = r[1] - p[1], l = Math.hypot(dx, dz), F = new Frame(mesh, p[0], net.land(...p), p[1], dx / l, dz / l), h1 = net.land(...r) - net.land(...p), k = m(L.CONCRETE, f.k % 2 ? 0xc9b46a : 0xb9b0a2); if (Math.abs(h1) < .5) F.box(0, l, Math.min(0, h1) - .1, Math.max(0, h1) + .13, -.09, .09, k, 'ulr', 1, .7); } }
/** a worn or mended place in the bare ground */
function patch(mesh, f, net) { const R = dice('patch' + f.seed), n = 7, P = []; for (let i = 0; i < n; i++) { const a = -i / n * 6.283, r = f.patch * R.in(.62, 1), x = f.x + Math.cos(a) * r * 1.5 * f.dx - Math.sin(a) * r * f.dz, z = f.z + Math.cos(a) * r * 1.5 * f.dz + Math.sin(a) * r * f.dx; P.push([x, net.land(x, z) + .035 + f.lift, z]); } const t = R.of([m(L.CONCRETE, 0x9c9184), m(L.ROAD, 0x7d756e), m(L.PAVE, 0x968c7f), m(L.CONCRETE, 0x857a6d), m(L.CONCRETE, 0x94795e)]), s = t.l === L.PAVE ? 1.6 : 3; const A = P.reduce((q, p, i) => { const r = P[(i + 1) % n]; return q + p[0] * r[2] - r[0] * p[2]; }, 0); if (A > 0) P.reverse(); mesh.face(P, P.map(p => [p[0] / s, p[2] / s]), t.c, .92, t.l); }
/** Every owner pays for the ground before the own shop, so the floor changes from plot to plot: tiles, slabs,
 *  brick, bare concrete, broken patches and a drain with loose covers. Lies on the land as a thin skin. */
function forecourt(mesh, { e, p, to }, lod, net) {
  const R = dice(p.id + 'floor' + e.a[0]), y = (x, z) => net.land(x, z) + .05, X = (u, d) => { const x = e.a[0] + e.rx * u + e.nx * d, z = e.a[1] + e.rz * u + e.nz * d; return [x, y(x, z), z]; }, S = { [L.PAVE]: 1.6, [L.STONE]: 1.6, [L.CONCRETE]: 3, [L.TILE]: 1.1, [L.BRICK]: 1.5, [L.ROAD]: 3 };
  const sheet = (u0, u1, d0, d1, t, lift = 0, a = 1) => { const nu = Math.max(1, Math.ceil((u1 - u0) / 4)), nd = Math.max(1, Math.ceil((d1 - d0) / 3)), s = S[t.l] ?? 2; for (let i = 0; i < nu; i++) for (let j = 0; j < nd; j++) { const a0 = u0 + (u1 - u0) * i / nu, a1 = u0 + (u1 - u0) * (i + 1) / nu, b0 = d0 + (d1 - d0) * j / nd, b1 = d0 + (d1 - d0) * (j + 1) / nd, q = [[a0, b1], [a1, b1], [a1, b0], [a0, b0]].map(([u, d]) => { const v = X(u, d); v[1] += lift; return v; }); mesh.face(q, [[a0 / s, b1 / s], [a1 / s, b1 / s], [a1 / s, b0 / s], [a0 / s, b0 / s]], t.c, [a, a, b0 < .8 ? .55 : a, b0 < .8 ? .55 : a], t.l); } };
  const kinds = [m(L.CONCRETE, 0x9b9286), m(L.CONCRETE, 0x9b9286), m(L.PAVE, 0x958c80), m(L.ROAD, 0x9a8f82), m(L.CONCRETE, 0x8f8578), m(L.STONE, 0xa39a8b), m(L.CONCRETE, 0x9d9389)], own = Math.min(to, R.in(2.6, 4.2)), t = R.of(kinds), W = e.len; sheet(0, W, .3, own, t, 0, .92); if (to > own + .4) sheet(0, W, own, to, R.is(.6) ? m(L.ROAD, 0x8a8178) : R.of(kinds), -.012, .95);
  // Mends use the same paving and UVs as the floor. Fade the colour
  // from the centre to the original tone along all four edges.
  if (lod) return;
  for(let i=0,k=Math.round(W*to/9);i<k;i++){
    const w=R.in(.4,1.5),d=R.in(.4,1.3),u=R.in(0,Math.max(.05,W-w)),v=R.in(.9,Math.max(1,to-d))
    if(v+d>to)continue
    const shade=R.in(.80,.99),scale=S[t.l]
    const point=(x,z,a)=>{
      const [px,py,pz]=X(x,z)
      return mesh.v(px,py+.024,pz,0,1,0,x/scale,z/scale,t.c,a,t.l)
    }
    const centre=point(u+w/2,v+d/2,shade)
    const edge=[point(u,v+d,.92),point(u+w,v+d,.92),point(u+w,v,.92),point(u,v,.92)]
    for(let j=0;j<4;j++)mesh.tri(centre,edge[j],edge[(j+1)%4])
  }
  mesh.fine(() => { for (let i = 0, k = Math.round(W * to / 5); i < k; i++) { const u = R.in(.1, W - .3), v = R.in(1, to), s = R.in(.03, .11), a = R() * 6.28, p = X(u, v), y0 = p[1] + .028, q = [0, 1, 2, 3].map(j => { const t = a - j * 1.571, r = s * (j % 2 ? 1 : .6); return [p[0] + Math.cos(t) * r, y0, p[2] - Math.sin(t) * r]; }); mesh.face(q[0] && ((q[1][0] - q[0][0]) * (q[3][2] - q[0][2]) - (q[1][2] - q[0][2]) * (q[3][0] - q[0][0]) > 0 ? q.reverse() : q), q.map(() => [.5, .5]), R.of([0xe9e2d2, 0xd8d0c0, 0xb9a070, 0xb3402a, 0x5f7a3a, 0x3a6a8a]), .95, L.METAL); } }); // paper and leaves
  if (own < to && to > 3) { const n = Math.floor(W / .62); for (let i = 0; i < n; i++) if (R.is(.93)) sheet(i * .62 + .02, i * .62 + .6, own - .12, own + .34, m(L.CONCRETE, R.of([0xb4aa9a, 0xa79d8e, 0xc0b6a6])), .02 + R.in(0, .012), 1); } // covers of the drain
}
