// What stands between the carriageway and the shops: poles and wires, trees, stalls, parked bikes, people.
// Places come from distance along the road, so neighbouring cells agree without talking to each other.
export const CELL = 64;
export const SPECIES = ['shisham', 'mulberry', 'eucalyptus', 'ashok', 'bougainvillea', 'neem'];
// how green and how busy each part is (see docs/CITY.md for which of this comes from photos)
const FEEL = {
  saddar: { tree: .42, mix: [0, 0, 5, 3, 1], life: .7, park: .5 }, old: { tree: .16, mix: [0, 1, 5, 5], life: 1, park: .35 },
  mid: { tree: .2, mix: [1, 0, 5, 4], life: .95, park: .45 }, north: { tree: .62, mix: [0, 0, 1, 2, 5, 3, 0], life: .85, park: .6 },
};
const POLE = 34;

export function roadside(c) {
  const { mesh, lod, x0, z0, net, route, zone, free, dice, Frame, P, extra, signs } = c, trees = [], mine = (x, z) => x >= x0 && x < x0 + CELL && z >= z0 && z < z0 + CELL, feel = FEEL[zone];
  const clear = (x, z, r, own = .4) => { const q = net.near(x, z, () => true); return (!q || q.e > own) && free(x, z, r) && !onStation(x, z); };
  const onStation = (x, z) => c.stations.some(s => { const dx = x - s.x, dz = z - s.z, a = s.heading, f = dx * Math.sin(a) - dz * Math.cos(a), o = dx * Math.cos(a) + dz * Math.sin(a); return Math.abs(f) < 46 && Math.abs(o) < 13; });
  const tree = (k, x, y, z, s, R) => trees.push(k, x, y, z, s, R() * 6.28, R());

  for (const Q of [route.north, route.south]) {
    const near = []; for (let s = 0; s < Q.length; s += 24) { const p = Q.at(s); if (p.x > x0 - 60 && p.x < x0 + CELL + 60 && p.z > z0 - 60 && p.z < z0 + CELL + 60) near.push(s); } if (!near.length) continue;
    const a = Math.max(0, near[0] - 48), b = Math.min(Q.length, near[near.length - 1] + 48);
    // a point o metres outside the left edge of the carriageway
    const spot = (s, o) => { const p = Q.at(s), k = p.w / 2 + o, x = p.x - p.rx * k, z = p.z - p.rz * k, T = net.terrain.height(p.x, p.z), flat = Math.abs(p.y - T) < 1.1; return { x, z, flat, y: flat && o < 1.6 ? p.y + .165 : net.land(x, z) + .02, rx: -p.dx, rz: -p.dz, p }; }; // frame faces the road
    const wallAt = s => { const p = spot(s, 0).p; for (let o = 2.5; o < 34; o += .75) { const k = p.w / 2 + o, x = p.x - p.rx * k, z = p.z - p.rz * k; if (!free(x, z, .1)) return o; } return 0; };
    const frame = q => new Frame(mesh, q.x, q.y, q.z, q.rx, q.rz);

    const pole = k => { const s = k * POLE + 9; if (s < 4 || s > Q.length - 4) return null; const R = dice(Q.tag + 'pole' + k); for (const o of [1.9, 2.8, 4.4, 6.5, 9]) { const q = spot(s, o); if ((q.flat || o > 5) && clear(q.x, q.z, .5, .5) && net.metroNear(q.x, q.z).d > 6.2) return { q, R, s }; } return null; };
    const top = (e, m) => P.pole(new Frame(m, e.q.x, e.q.y, e.q.z, e.q.p.rx, e.q.p.rz), dice(Q.tag + 'p' + e.s), 9.5, lod > 0);
    for (let k = Math.floor(a / POLE) - 1; k <= Math.ceil(b / POLE); k++) {
      const e = pole(k); if (!e || !mine(e.q.x, e.q.z)) continue; const pts = top(e, mesh), nx = pole(k + 1);
      if (nx) { const n0 = mesh.n, t0 = mesh.t, qts = top(nx, mesh); mesh.n = n0; mesh.t = t0; const nn = lod ? 3 : 7; for (let i = 0; i < pts.length; i++) { const thick = i >= 6; if (lod && !thick && i > 2) continue; P.wire(mesh, pts[i], qts[i], thick ? e.R.in(.5, 1.3) : .45, (thick ? e.R.in(.022, .045) : .014) * (lod ? 1.5 : 1), 0x1d1c1f, nn); } }
      const w = wallAt(e.s); if (w && w < 24 && !lod) for (let i = 0; i < e.R.of([2, 3, 5]); i++) { const f = spot(e.s + e.R.in(-7, 7), w); P.wire(mesh, pts[6 + i % 4], [f.x, f.y + e.R.in(3.6, 6.5), f.z], e.R.in(.3, .8), .012, 0x1d1c1f, 5); }
    }

    // trees in the strip beside the road
    for (let k = Math.floor(a / 8.5); k <= b / 8.5; k++) { const R = dice(Q.tag + 'tree' + k); if (!R.is(feel.tree)) continue; const s = k * 8.5 + R.in(-2, 2); if (s < 2 || s > Q.length - 2) continue; const q = spot(s, R.in(2.6, 5.4)); if (!mine(q.x, q.z)) continue; const sp = R.of(feel.mix), r = sp === 3 ? .6 : 1; if (!q.flat && q.p.kind !== 'bridge') continue; if (clear(q.x, q.z, r + .6, .7) && net.metroNear(q.x, q.z).d > (sp === 3 ? 6 : 8.5)) tree(sp, q.x, q.y - .05, q.z, R.in(.72, 1.12), R); }
    if (lod) continue;

    // cars, vans and rickshaws nosed in towards the shops, as the 6th Road photo shows
    for (let k = Math.floor(a / 3.1); k <= b / 3.1; k++) { const R = dice(Q.tag + 'park' + k), run = dice(Q.tag + 'run' + Math.floor(k / 6)); if (!run.is(feel.park) || !R.is(.72)) continue; const s = k * 3.1; if (s < 6 || s > Q.length - 6) continue; const w = wallAt(s); if (w < 10) continue; const o = w - 4.4, q = spot(s, o), slant = run.of([Math.PI / 2, Math.PI / 2 + .35, Math.PI / 2 - .3]); if (!mine(q.x, q.z) || !clear(q.x, q.z, 1.7, 1.35)) continue; const F = frame(q); if (R.is(.14)) P.rickshaw(F, 0, 0, slant, R); else P.car(F, 0, 0, slant + (R.is(.25) ? Math.PI : 0) + R.in(-.06, .06), R); }

    // life in front of the shops
    for (let k = Math.floor(a / 6); k <= b / 6; k++) {
      const R = dice(Q.tag + 'life' + k); if (!R.is(feel.life)) continue; const s = k * 6 + R.in(-1, 1); if (s < 6 || s > Q.length - 6) continue; const w = wallAt(s), q0 = spot(s, 1.4), r = R();
      const put = (o, rad, fn, turn = 0) => { const q = spot(s, o); if (mine(q.x, q.z) && (q.flat || o > 5) && clear(q.x, q.z, rad, .35)) { const F = frame(q); fn(turn ? F.sub(0, 0, 0, turn) : F); return true; } return false; };
      if (w > 5) { // things close to the shop fronts
        if (r < .30) { const n = R.of([2, 3, 5, 6]); put(w - 2.7, 1.2, F => { for (let i = 0; i < n; i++) P.bike(F, i * .72 - n * .36, R.in(-.1, .1), Math.PI / 2 + R.in(-.12, .12), R); }); }
        else if (r < .42) put(w - 3.1, 1.9, F => P.chaiStall(F, R)); else if (r < .56) put(w - 3.2, 1.2, F => P.cart(F, R));
        else if (r < .74) put(w - R.in(1.8, 3), .6, F => { P.person(F, 0, 0, 0, R, 'stand', R() * 6.28); if (R.is(.6)) P.person(F, .75, 0, .25, R, R.is(.5) ? 'stand' : 'lean', 3.6 + R()); });
        else if (r < .8) put(w - 2.2, .6, F => { P.crate(F, 0, 0, 0, R, true); P.crate(F, .6, 0, .05, R, true); P.crate(F, .25, .32, 0, R, true); }); else if (r < .86) put(w - 2, .5, F => { P.stool(F, 0, 0, 0, R); P.stool(F, .6, 0, .2, R); P.person(F, 0, 0, -.02, R, 'sit', 0, .42); });
      }
      if (R.is(.2) && q0.flat && mine(q0.x, q0.z) && clear(q0.x, q0.z, .4, .2)) { const F = frame(q0), n = R.of([3, 5, 7]), crow = R.is(.5); for (let i = 0; i < n; i++) P.bird(F.sub(R.in(-1.4, 1.4), 0, R.in(-.7, .5), R() * 6.28), R, crow); }
      if (R.is(.06)) put(3, .4, F => P.cat(F, R), R() * 6);
      if (R.is(.13)) put(1.0, .5, F => P.person(F, 0, 0, 0, R, 'stand', R.in(-.7, .7)));
    }
  }
  // greenery wherever the map leaves an open patch, and in the parks
  const areas = c.areas ?? [], G = 13; for (let i = 0; i < CELL / G; i++) for (let j = 0; j < CELL / G; j++) { const R = dice(`g${x0}_${z0}_${i}_${j}`), x = x0 + (i + R()) * G, z = z0 + (j + R()) * G; if (!mine(x, z)) continue; const park = areas.some(a => c.inside(a.poly, x, z)), q = net.near(x, z, () => true); if (!R.is(park ? .62 : .3) || q && q.e < 3.2 || !free(x, z, 2.2) || onStation(x, z) || net.metroNear(x, z).d < 9) continue; tree(R.of(park ? [0, 0, 2, 5, 3, 1] : [0, 5, 2, 1, 5]), x, net.land(x, z) - .05, z, R.in(.8, 1.25), R); }
  extra.trees = new Float32Array(trees); void signs;
}
