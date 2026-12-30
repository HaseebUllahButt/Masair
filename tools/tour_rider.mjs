// These functions are also passed to Playwright. Each must work without imports in the page.
export async function prepareTour({ legs, level, game }) {
    const G = game ?? globalThis.__game, r = G.ride, T = G.ctx.town.net, R = G.route, p = {}; if (level) G.traffic.level = level; const ids = new Set(legs.filter(l => typeof l[0] === 'number').map(l => l[0])); await T.need([...new Set([...ids].flatMap(i => [...T.streets[i].cells]))]);
    const L = G.tour = { pts: [], marks: [], names: [], ms: [], late: [], i: 0, fell: 0, falls: [], far: 0, stop: 0, stops: [], run: true, top: 0, dist: 0, t0: 0, touch: 0 }, way = id => typeof id === 'number' ? T.streets[id].path : R.ways?.find(w => w.id === id)?.path ?? R[id];
    if (!game) window.__tour = L;
    // Town paths are open even on the small roundabouts. Only those
    // streets may continue past the last metre and start again at zero.
    const distance = (id, s) => {
      const S = typeof id === 'number' && T.streets[id], P = way(id);
      const ring = S && S.oneway && P.length < 90 && (S.a === S.b ||
        S.a.kind === 'roundabout' && S.b.kind === 'roundabout' && Math.hypot(S.a.x - S.b.x, S.a.z - S.b.z) < 15);
      return ring || P.closed ? ((s % P.length) + P.length) % P.length : Math.max(0, Math.min(s, P.length));
    };
    legs.forEach(([id, a, b], k) => {
      const P = way(id), d = b > a ? 1 : -1, one = typeof id !== 'number' || T.streets[id].oneway;
      for (let s = a; (b - s) * d >= 0; s += d * 1.5) {
        const q = P.at(distance(id,s), p), lat = typeof id === 'number' ? -q.w / 4 * (one ? .9 : d) : -q.w / 2 + 1.9;
        // On short one-lane links take the turn from the centre. A line
        // close to the left kerb cuts the inside of the next bend.
        const offset = typeof id === 'number' && one && P.length < 30 && q.w <= 4.2 ? 0 : lat;
        L.pts.push([q.x + q.rx * offset, q.z + q.rz * offset, k, q.w, q.y]);
      }
    });
    const pts = []; for (const q of L.pts) { const o = pts.at(-1); if (o) { const l = Math.hypot(q[0] - o[0], q[1] - o[1]), n = Math.floor(l / 1.5); for (let i = 1; i < n; i++) pts.push([o[0] + (q[0] - o[0]) * i / n, o[1] + (q[1] - o[1]) * i / n, q[2], q[3], o[4] + (q[4] - o[4]) * i / n]); } pts.push(q); } // a soft line that never comes nearer than 1.1 m to the edge of the asphalt
    // A kerb on the street above an underpass cannot bend the line below it.
    const sameHeight = (q, y) => Math.abs(q[4] - y) <= 3;
    const inside = q => { const O = T.island(q[0], q[1], 12); if (O && sameHeight(q, O.N.y)) { const dx = q[0] - O.x, dz = q[1] - O.z, d = Math.hypot(dx, dz) || 1, m = d < O.r + 1.3 ? O.r + 1.3 : d < O.rim && d > O.rim - 1.1 ? O.rim - 1.1 : d; q[0] = O.x + dx / d * m; q[1] = O.z + dz / d * m; if (d < O.rim) return; } let e = 9, b = null, x = 0, z = 0; for (const o of T.near(q[0], q[1])) if (o.e < e && sameHeight(q, o.y)) { e = o.e; b = o; } if (b) { const a = T.dir(b), l = Math.sign(b.lat); x = Math.sin(a) * l; z = -Math.cos(a) * l; } for (const N of T.joins) if ((N.x - q[0]) ** 2 + (N.z - q[1]) ** 2 < 900) { const m = T.main(N, q[0], q[1]); if (m.e <= 0 && e > -1.1 && sameHeight(q, m.y)) return; /* on Murree Road */ } const edge = b && b.S.path.at(b.s, {}).w < 3.4 ? .7 /* in a tight lane close to his own wall, as everybody */ : 1.1; if (b && e > -edge) { const l = Math.min(e + edge, b.d); q[0] += x * l; q[1] += z * l; } };
    const half = q => { const l = legs[q[2]], S = typeof l[0] === 'number' && T.streets[l[0]]; if (!S || S.oneway) return; const o = T.near(q[0], q[1]).find(o => o.S === S); if (!o) return; const w = S.path.at(o.s, {}).w; if (w >= 3.55) return; const d = l[2] > l[1] ? 1 : -1, m = o.lat * d + Math.min(.6, w / 2 - .7); if (m > 0) { const a = T.dir(o); q[0] += Math.sin(a) * m * d; q[1] -= Math.cos(a) * m * d; } }; // in a tight lane the line does not cut a bend over the middle
    for (let n = 0; n < 30; n++) { for (let i = 1; i < pts.length - 1; i++) for (const c of [0, 1]) pts[i][c] = (pts[i - 1][c] + 2 * pts[i][c] + pts[i + 1][c]) / 4; if (n > 9) for (const q of pts) { half(q); inside(q); } } L.pts = pts;
    const [id, from, b] = legs[0], a = distance(id, from); await G.ctx.town.near({ x: pts[0][0], z: pts[0][1] }); L.back = () => { if (typeof id === 'number') r.streets.put(T.streets[id], a, -way(id).at(a).w / 4 * Math.sign(b - from), Math.sign(b - from)); }; if (typeof id === 'number') r.streets.put(T.streets[id], a, -way(id).at(a).w / 4 * Math.sign(b - from), Math.sign(b - from)); else { const W = R.ways?.find(w => w.id === id); r.go(W ? R.toLoop(W.dir, W.from + a) : R.toLoop(id, a), -1); if (W) { r.frame = r.ways.list.find(g => g.way.id === id); r.at = a; r.lat = -W.path.at(a).w / 2 + 1.9; r.place(); r.road = r.p; } } r.v = 0; G.rig.sync(true); await G.settle(40000); return { n: pts.length, at: [r.pos.x - pts[0][0], r.pos.z - pts[0][1]].map(x => +x.toFixed(1)) };
}

export function startTour({ vmax, game, rough }) {
    const G = game ?? globalThis.__game, r = G.ride, L = G.tour, P = L.pts, down = {}, press = (k, on) => { if (!!down[k] === !!on && !(on && n % 20 === 0)) return; /* a held key repeats, also after the page had no focus */ down[k] = on; if (!game) dispatchEvent(new KeyboardEvent(on ? 'keydown' : 'keyup', { code: k, key: k, bubbles: true })); }, wrap = a => a - 2 * Math.PI * Math.round(a / (2 * Math.PI)); let last = game ? 0 : performance.now(), n = 0, v0 = 0; L.t0 = last; L.hits = []; L.rough = rough;
    if (!game) { L.touch = G.traffic.crash.count.touch; const cost = L.cost = new Map(), timed = (o, k, m) => { const f = o?.[k]; if (typeof f === 'function') o[k] = function (...a) { const t = performance.now(), v = f.apply(this, a); cost.set(m, (cost.get(m) ?? 0) + performance.now() - t); return v; }; }; for (const [o, k, m] of [[G.ground, 'update', 'ground'], [G.ctx.town, 'update', 'town'], [G.city, 'update', 'city'], [G.traffic, 'update', 'traffic draw'], [G.traffic, 'step', 'traffic step'], [G.post, 'render', 'render'], [G.rig.bike, 'update', 'mirrors']]) timed(o, k, m); }
    { // every number of a street vehicle must be a number: between two steps, when it is drawn, and when it taps its horn. Keeps what it did at the first bad one
      { const C = G.traffic.crash, begin = C.begin; C.begin = function (h) { /* every fall tells its cause */ const c = h.car, rel = c && [((c.x - r.pos.x) * Math.cos(r.heading) + (c.z - r.pos.z) * Math.sin(r.heading)).toFixed(1), ((c.z - r.pos.z) * Math.cos(r.heading) - (c.x - r.pos.x) * Math.sin(r.heading)).toFixed(1)]; L.cause ??= `${h.kind}${c ? ` ${c.kind?.id ?? c.name ?? ''} going ${(Math.hypot(c.vx ?? 0, c.vz ?? 0) * 3.6).toFixed(0)} km/h, ahead ${rel[0]}, right ${rel[1]}` : ''}, into it ${(h.vn ?? 0).toFixed(1)} m/s, along it ${(h.vt ?? 0).toFixed(1)}, part ${h.part ?? '?'}, side ${h.side ?? '?'}, bike ${(r.v * 3.6).toFixed(0)} km/h, lat ${(r.latNow ?? r.lat).toFixed(1)}, keys ${Object.keys(down).filter(k => down[k]).join('+')}`; return begin.call(this, h); }; }
      if (!game) {
      const Q = G.traffic.locals, D = G.traffic.drivers ?? Q?.D, KEYS = ['x', 'z', 'y', 'h', 'ch', 'sh', 'v', 'u', 'pu', 'side', 'pside', 'tilt', 'latV', 'd2', 'cp', 'sp']; L.odd = []; const keep = (c, when, more = {}) => { if (L.odd.length > 5) return; const T = c.line ?? { x: [], z: [] }, at = T.x.findIndex((x, i) => !Number.isFinite(x + T.z[i])); L.odd.push(JSON.stringify({ when, t: +((performance.now() - L.t0) / 1000).toFixed(1), id: c.id, kind: c.kind?.id, bad: KEYS.filter(k => c[k] !== undefined && !Number.isFinite(c[k])), age: c.age, home: c.home, u: c.u, side: c.side, v: c.v, half: c.half, late: c.late, points: T.x.length, badPoint: at, pass: c.pass, back: c.back, how: String(c.how).slice(0, 40), hit: c.hit, rider: [r.pos.x, r.pos.z, r.heading], eye: G.ctx.camera?.position.toArray(), alpha: G.rig?.alpha, ...more }, (k, v) => k === 'over' ? undefined : typeof v === 'number' && !Number.isFinite(v) ? 'NaN' : v)); }, eye = when => { const e = G.ctx.camera?.position, f = G.traffic.crash, S = f.sim, o = f.cam; if (L.blind || Number.isFinite(e.x + e.y + e.z + r.pos.x + r.pos.z + r.heading + r.st.v)) return; L.blind = true; L.odd.unshift(JSON.stringify({ when, what: 'eye or rider', t: +((performance.now() - L.t0) / 1000).toFixed(1), falling: f.falling, phase: f.phase, type: f.type, T: f.T, last: { kind: f.last?.kind, n: f.last?.n, vn: f.last?.vn, vt: f.last?.vt, at: f.last?.at }, eye: e.toArray(), rider: [r.pos.x, r.pos.y, r.pos.z, r.heading, r.st.v], cam: { p: o.p, eye: o.eye, look: o.look, a: o.a, ev: o.ev, pull: o.pull, ang: o.ang, goal: o.goal, d: o.d, h: o.h }, head: S?.rider?.head && [S.rider.head.x, S.rider.head.y, S.rider.head.z], bike: S?.bike && [S.bike.x, S.bike.y, S.bike.z] }, (k, v) => typeof v === 'number' && !Number.isFinite(v) ? 'NaN' : v)); }, all = when => { eye(when); for (const c of Q.cars) if (KEYS.some(k => c[k] !== undefined && !Number.isFinite(c[k])) || c.slot != null && c.m && !Number.isFinite(c.m.elements[0] + c.m.elements[5] + c.m.elements[12])) keep(c, when); };
      if (Q) { const st = Q.step, ps = Q.pose, tap = D.onTap; Q.step = function (...a) { all('before a step'); const v = st.apply(this, a); all('after a step'); return v; }; Q.pose = function (c, f, m) { const was = [c.x, c.z]; ps.call(this, c, f, m); if (!Number.isFinite(c.x + c.z)) keep(c, 'drawn', { f, was }); }; D.onTap = (c, w) => { if (!Number.isFinite(c.x + c.z + (c.d2 ?? 0) + r.heading + r.pos.x + r.pos.z)) keep(c, 'at the horn'); tap?.(c, w); }; } else L.odd.push('no street vehicles to watch');
    }
    }
    // The Iqbal Road queue crosses the camera's route six metres above the bike.
    // Keep the same 3 m tolerance as town traffic, including in the stop report.
    const sameLevel = b => b.y == null || Math.abs(b.y - r.pos.y) <= 3;
    // A pause in the page is not a stopped bike. Count only observed riding
    // time, and restart the clock if the bike has moved half a metre.
    let still;
    function locked(x, z, ms, name) {
      if (Math.abs(r.v) >= .4) { still = null; return false; }
      if (!still || Math.hypot(x - still.x, z - still.z) > .5) {
        still = { x, z, ms: 0 };
        return false;
      }
      if (ms > 0 && ms <= 500) still.ms += ms;
      if (!L.wait1 || still.ms < 15000) return false;
      const local = G.traffic.locals;
      // Only a closed chain directly blocking this bike counts. Drivers
      // reversing, passing or yielding on a timer can break a temporary row.
      let cycle;
      if (local?.waits) {
        const C = Math.cos(r.heading), S = Math.sin(r.heading);
        for (const b of local.cars) {
          if (!sameLevel(b) || b.v >= .05 || b.still < 15) continue;
          const dx = b.x-x, dz = b.z-z, ahead = dx*C + dz*S;
          if (ahead <= 0 || ahead > b.hl+4 || Math.abs(dz*C-dx*S) > b.hw+.5 || !local.waits(b,b)) continue;
          const row = [];
          let c = b;
          while (c && sameLevel(c) && c.v < .05 && c.still >= 15 && !c.pass && !c.after &&
                 !c.rest && !(c.rev > 0) && !c.hit && row.length < 12 && local.cars.includes(c)) {
            row.push(c.id);
            c = c.front;
            if (c === b) { cycle = row.join(' > '); break; }
          }
          if (cycle) break;
        }
      }
      if (cycle !== still.cycle) { still.cycle = cycle; still.since = still.ms; }
      const blocked = cycle && still.ms - still.since >= 15000;
      if (!blocked && (still.ms < 60000 || L.wait1.big || L.gate)) return false;
      const why = blocked ? 'drivers wait for each other ' + cycle : 'bike stationary for 60 s';
      L.lock = 'LOCK ' + name + ' ' + r.at.toFixed(0) + ' at ' + x.toFixed(0) + ', ' + z.toFixed(0) + ': ' + why;
      const drivers = G.traffic.bodies.filter(b => sameLevel(b) && Math.hypot(b.x-x,b.z-z) < 20)
        .map(b => [b.kind?.id, b.id, b.x, b.z, b.v]);
      L.why = JSON.stringify({ lock: L.lock, drivers, tell: local?.tell?.(x,z,25) });
      L.run = false;
      return true;
    }
    // The line does not change as the rider moves. Find each bend speed once.
    const limits = P.map((_, bi) => {
      let want = vmax;
      for (let i = bi; i < Math.min(P.length - 9, bi + 24); i++) { const a = Math.atan2(P[i + 4][1] - P[i][1], P[i + 4][0] - P[i][0]), b = Math.atan2(P[i + 8][1] - P[i + 4][1], P[i + 8][0] - P[i + 4][0]), k = Math.abs(wrap(b - a)) / 6; want = Math.min(want, Math.sqrt((k > .004 ? 1.9 / k : 999) + 5 * Math.max(0, i - bi) * 1.5)); } return Math.max(2.4, want);
    });
    const tick = now => {
      if (!game) L.end = performance.now();
      const ms = now - last; last = now; const did = L.did ?? ''; const x = r.pos.x, z = r.pos.z, v = r.v; if (n++ > 10 && !game) { L.ms.push(ms); if (ms > 25) L.late.push([+ms.toFixed(1), P[L.i][2], Math.round(r.at), did, +((now - L.t0) / 1000).toFixed(1)]); }
      { const c = G.traffic.crash, m = c.count.touch; if (m !== L.seen) { const h = c.last, q = r.here({}); if (L.seen !== undefined) L.hits.push(`${h.type} ${h.kind}${h.car ? ' ' + (h.car.kind?.name ?? h.car.name ?? '') + ` ${h.car.kind?.id ?? ''} going ${(Math.hypot(h.car.vx, h.car.vz) * 3.6).toFixed(0)}, ahead ${((h.car.x - x) * Math.cos(r.heading) + (h.car.z - z) * Math.sin(r.heading)).toFixed(1)} right ${((h.car.z - z) * Math.cos(r.heading) - (h.car.x - x) * Math.sin(r.heading)).toFixed(1)} turned ${wrap(h.car.h - r.heading).toFixed(1)}${h.car.pass?.side != null ? ' passing ' + h.car.pass.side.toFixed(1) + ' from ' + h.car.side.toFixed(1) : ''}${h.car.rev > 0 ? ' rolls back' : ''}` : ''}, ${r.frame.street?.name || 'lane ' + (r.frame.street?.id ?? 'Murree Road')} ${r.at.toFixed(0)} lat ${(r.latNow ?? r.lat).toFixed(1)} of ${(q.w / 2).toFixed(1)}, ${(v0 * 3.6).toFixed(0)} km/h, into it ${h.vn.toFixed(1)} m/s, front ${h.front.toFixed(1)} side ${h.side}, ${Math.sqrt(L.best ?? 0).toFixed(1)} m off its line${L.over ? ', passing' : ''}`); L.seen = m; } v0 = r.v; } if (!L.run) { for (const k in down) press(k, false); return; } if (!game) requestAnimationFrame(tick); if (G.traffic.crash.falling) { if (!L.down) { L.fell++; L.falls.push(`${r.frame.street?.name ?? 'Murree Road'} ${r.at.toFixed(0)} at ${x.toFixed(0)}, ${z.toFixed(0)} by ${L.cause ?? 'unknown'}`); L.cause = null; } L.down = true; press('ArrowUp', false); return; } L.down = false;
      let best = 1e9, bi = L.i; for (let i = Math.max(0, L.i - 4); i < Math.min(P.length, L.i + 40); i++) { const d = (P[i][0] - x) ** 2 + (P[i][1] - z) ** 2; if (d < best) { best = d; bi = i; } } L.i = bi; L.best = best; const off = Math.max(0, Math.sqrt(best) - (L.over ?? 0)); if (off > L.far) { L.far = off; L.farAt = `${r.frame.street?.name ?? 'Murree Road'} at ${x.toFixed(0)}, ${z.toFixed(0)}`; } L.top = Math.max(L.top, v); if (P[bi][2] !== L.leg) { L.leg = P[bi][2]; L.marks.push([L.leg, +((now - L.t0) / 1000).toFixed(0)]); } const name = r.frame.street?.name ?? 'Murree Road'; if (L.names.at(-1) !== name) L.names.push(name);
      if ((bi >= P.length - 3 || L.stop < -9 && L.laps > 1) && off <= 25 && --L.laps > 0) { /* the same piece again: --laps */ L.lap = (L.lap ?? 0) + 1; L.i = 0; L.stop = 0; L.over = 0; L.h0 = undefined; const S = r.frame.street; L.back(); r.v = 6; void S; return; } if (bi >= P.length - 3 || off > 25) { L.run = false; L.lost = off > 25; return; } { const was = Math.floor(L.stop); L.stop = v < .4 ? L.stop + ms / 1000 : 0; if (!L.stop) L.diary = []; else if (Math.floor(L.stop) !== was) (L.diary ??= []).push(`want ${L.want} v ${v.toFixed(2)} keys ${Object.keys(down).filter(k => down[k]).map(k => k.slice(5)).join('+')} at ${x.toFixed(1)}, ${z.toFixed(1)} back ${(r.back ?? 0).toFixed(1)} walk ${(r.walk ?? 0).toFixed(1)} hop ${(r.hop ?? 0).toFixed(1)} nose ${(r.nose ?? 0).toFixed(1)} last ${G.traffic.crash.last?.kind} ${G.traffic.bodies.filter(b => sameLevel(b) && Math.hypot(b.x - x, b.z - z) < 7).map(b => `${b.kind?.id ?? '?'} ${((b.x - x) * Math.cos(r.heading) + (b.z - z) * Math.sin(r.heading)).toFixed(1)}/${((b.z - z) * Math.cos(r.heading) - (b.x - x) * Math.sin(r.heading)).toFixed(1)}`).join(' ')}`); } const mouth = L.stop > 10 && L.stop < 25 && G.traffic.bodies.some(b => sameLevel(b) && b.zones?.some(o => o.road >= 0 && o.b > b.u) && Math.hypot(b.x - x, b.z - z) < 9 && (b.x - x) * Math.cos(r.heading) + (b.z - z) * Math.sin(r.heading) > 0); if (mouth && !L.gate) { L.gate = true; L.gates = (L.gates ?? 0) + 1; } if (v > 2) L.gate = false; /* he waits behind somebody who waits for a gap on the big road: that is normal, up to 25 s */ if (L.wait1 && v >= .4) { /* the lead: 10 to 15 s in a queue that moves is clean, only at a big crossing, and only when a bike could squeeze past */ const o = L.wait1, len = (now - o.t0) / 1000; L.wait1 = null; o.text += `: ${len.toFixed(0)} s, ${o.big ? 'big crossing' : 'no big crossing'}, widest gap beside the row ${o.gap.toFixed(1)} m`; const i = L.stops.indexOf(o.key); if (len <= 15 && o.big && o.gap >= 1) { L.stops.splice(i, 1); (L.queues ??= []).push(o.text); } else L.stops[i] = o.text; }
      if (L.stop > 10 && !mouth) { L.stop = -30; L.stops.push(`${name} ${r.at.toFixed(0)} at ${x.toFixed(0)}, ${z.toFixed(0)}`);
        if (!L.wait1) { const c = Math.cos(r.heading), q = Math.sin(r.heading), me = (r.latNow ?? r.lat) * (r.dir ?? 1), half = r.road.w / 2, row = G.traffic.bodies.filter(sameLevel).map(b => { const dx = b.x - x, dz = b.z - z, C = Math.abs(Math.cos((b.h ?? r.heading) - r.heading)), S = Math.sqrt(1 - C * C); return { a: dx * c + dz * q, l: me + dz * c - dx * q, h: (b.hw ?? .4) * C + (b.hl ?? 1) * S, e: (b.hl ?? 1) * C + (b.hw ?? .4) * S }; }).filter(b => b.a + b.e > 0 && b.a - b.e < 8 && Math.abs(b.l) < half + b.h).sort((a, b) => a.l - b.l); let at = -half, gap = 0; for (const b of row) { gap = Math.max(gap, b.l - b.h - at); at = Math.max(at, b.l + b.h); } gap = Math.max(gap, half - at);
          const big = !!G.ctx.town?.net.nodes.some(N => sameLevel(N) && Math.hypot(N.x - x, N.z - z) < 45 && new Set(N.ends.filter(e => e.S.path?.length > 100 && e.S.path.at(Math.min(e.s, e.S.path.length - 1), {}).w >= 6).map(e => e.S.name || e.S.id)).size > 1) /* two different roads, each 6 m wide or more */; L.wait1 = { t0: now - 1e4, key: L.stops.at(-1), text: L.stops.at(-1), big, gap }; } /* what holds him? */ const c = G.traffic.crash; const local = G.traffic.crash.ride.streets?.traffic ?? G.traffic.locals;
        L.tell = local?.tell?.(x, z).filter(line => {
          const vehicle = local.cars?.find(b => b.id === parseInt(line, 10));
          return !vehicle || sameLevel(vehicle);
        }) ?? []; L.why = JSON.stringify({ tell: L.tell, playing: G.ui.playing, falling: c.falling, phase: c.phase, want: L.want, keys: Object.keys(down).filter(k => down[k]), diary: L.diary, lat: +(r.latNow ?? r.lat).toFixed(2), half: r.road.w / 2, turned: +r.heading.toFixed(2), loose: r.loose, room: r.room, most: r.streets?.most, line: Math.sqrt(L.best).toFixed(1), stand: c.stand?.length, near: G.traffic.bodies.filter(b => sameLevel(b) && Math.hypot(b.x - x, b.z - z) < (b.hl ?? 1) + 14).map(b => `${b.kind?.id ?? ''} ahead ${((b.x - x) * Math.cos(r.heading) + (b.z - z) * Math.sin(r.heading)).toFixed(1)} right ${((b.z - z) * Math.cos(r.heading) - (b.x - x) * Math.sin(r.heading)).toFixed(1)} v ${(b.v ?? 0).toFixed(1)}${b.still > 1 ? ` stands ${b.still.toFixed(0)} s, by ${b.by || '-'}${b.ask ? ', asks ' + b.ask.N?.id : ''}${b.rest ? ', stops for somebody' : ''}${b.pass ? ', passes' : ''}${b.leg?.S ? `, ${b.leg.S.name || 'lane'} ${b.leg.S.id} at ${b.leg.s.toFixed(0)} way ${b.leg.d}` : ''}, id ${b.id}` : ''}`) }); }
      if (locked(x, z, ms, name)) return;
      const look = Math.min(P.length - 1, bi + Math.round((3.2 + v * .55) / 1.5)), E0 = wrap(Math.atan2(P[look][1] - z, P[look][0] - x) - r.heading); let e = E0, want = limits[bi]; const free = want; if (want < vmax * .7) L.bent = (L.bent ?? 0) + ms / 1000;
      // On a short link the second bend can start before the first ends.
      if (r.frame.street?.oneway && r.road.w <= 4.1 && P[Math.min(P.length - 1, bi + 8)][2] !== P[bi][2])
        want = Math.min(want, 2.9);
      // Across a very short connector he can already see a second turn.
      // Keep steering into it until the bike points down the exit street.
      const link = P[Math.max(0, bi - 5)][2] + 1 < P[Math.min(P.length - 1, bi + 5)][2];
      if (link) want = Math.min(want, 2.5);
      // who is in front? He goes past a slow one on the right when there is room, and comes back
      const j0 = Math.min(P.length - 3, bi + 1), A0 = (q => Math.abs(wrap(q - r.heading)) < .6 ? q : r.heading)(Math.atan2(P[j0 + 2][1] - P[j0][1], P[j0 + 2][0] - P[j0][0])) /* along the road, not where his front wheel points just now: else each small swing makes the way free or blocked */, ch = Math.cos(A0), sh = Math.sin(A0), own = (z - P[bi][1]) * ch - (x - P[bi][0]) * sh, way = r.frame.street, w = r.road.w, free_ = o => { let d = 60; for (const c of G.traffic.bodies) { if (!sameLevel(c)) continue; const dx = c.x - x, dz = c.z - z, a = dx * ch + dz * sh; if (a < -3.5 || a > 34 || a < 0 && (o === (L.over ?? 0) || o === own)) continue; /* who stands behind him does not hold him up */ const b = dz * ch - dx * sh + own - o, C = Math.abs(Math.cos((c.h ?? A0) - A0)), S = Math.sqrt(1 - C * C); if (a > 0 && a < 16 && Math.abs(o) < .1 && !(L.over > 0) && Math.sqrt(L.best ?? 0) < .8) { /* in a bend he looks along his line */ let q = 1e9; for (let i = bi; i < Math.min(P.length, bi + 14); i++) q = Math.min(q, (P[i][0] - c.x) ** 2 + (P[i][1] - c.z) ** 2); if (Math.sqrt(q) > c.hw * C + c.hl * S + (w < 3.4 ? .6 : .85)) continue; }
        // At walking speed he can pass a stopped van on his left with 12 cm to spare.
        // Check the full gap on his chosen line before he rolls forward.
        const atKerb = !way && now < L.resume && c.dwell > 0 && b < 0 && S < .05 && v < 2 && o === own && L.over > own;
        const pad = w < 3.4 ? .5 : atKerb ? .55 : .65;
        if (Math.abs(b) < c.hw * C + c.hl * S + pad) d = Math.min(d, a < 0 && o ? 0 : Math.max(0, a - c.hl * C - c.hw * S));
      } return d; }, most = way ? (way.oneway ? w * .75 - .9 : w * .5 - .3) : 3.2;
      // A clear destination can still put a bike or car across the move.
      // Check from the rider's actual line, including the return past a row.
      const clearTo = target => {
        const move = target - own, side = Math.sign(move);
        for (const b of G.traffic.bodies) {
          if (!sameLevel(b)) continue;
          const dx = b.x - x, dz = b.z - z, across = side * (dz * ch - dx * sh);
          if (across <= 0) continue; // moving away from this vehicle
          const cos = Math.cos(b.h - A0), C = Math.abs(cos), S = Math.abs(Math.sin(b.h - A0));
          const width = b.hw * C + b.hl * S, length = b.hl * C + b.hw * S;
          if (across > Math.abs(move) + width + .65) continue;
          const ahead = dx * ch + dz * sh, closing = v - b.v * cos;
          if (ahead < -length - 1.3 - Math.max(0, -closing) * .7) continue;
          // He can pull out from behind a car, but cannot cut across
          // a stopped car in the next lane. At .2 radians he needs
          // about five metres of road for each metre across.
          if (ahead > 0 && b.v < .5 && across > width + .35 && across < Math.abs(move) &&
              ahead - length < 1.3 + 5 * (across + width + .55)) return false;
          if (ahead > length + 1.6 + Math.max(v * .65, closing * .9)) continue;
          // He can pull away from a vehicle directly ahead, without crossing its centre.
          if (across < .3 && ahead > length + 1.3 && Math.abs(move) > width + .65) continue;
          return false;
        }
        return true;
      };
      const now_ = free_(L.over ?? 0);
      if ((now_ < 16 && v < vmax * .8 || L.over) && (L.wait = (L.wait ?? 0) + ms) > 700) {
        L.wait = 0;
        let target = 0, d = free_(0) + 6;
        // Check the next 60 m on a two-way street. He needs room to
        // pass the row and return before the road narrows.
        let width = w;
        if (way && !way.oneway) {
          for (let j = bi; j < P.length && j <= bi + 40 && P[j][2] === P[bi][2]; j++)
            width = Math.min(width, P[j][3]);
        }
        const choices = way?.oneway && w < 4.4 ? [1.1, 1.7, 2] : [1.1, 1.7, 2.3, 2.9, 3.5];
        if (P[Math.min(P.length - 1, bi + 20)][2] === P[bi][2]) for (const k of choices) {
          if (k > most) continue;
          const space = free_(k);
          // On a two-way street the tour line is a quarter width left of
          // centre. Keep room for a bike coming round the next bend.
          if (way && !way.oneway && k + .45 > width / 4) {
            // On a wide straight a moving rider can use the middle to
            // pass a slow pair if there is space to come back.
            if (width < 7.8 || v < 3.5 || space < 30 || k > 2.9) continue;
          }
          if (space > d + 6) { d = space; target = k; }
        }
        if (target !== (L.over ?? 0) && clearTo(target)) L.over = target;
      }
      if (!way && L.stop > 2.5 && L.over > 0 && free_(L.over) > 8 && clearTo(L.over))
        L.resume = now + 2200;
      const near = free_(own), targetGap = free_(L.over ?? 0);
      if (near < 2 + v * .7) want = Math.min(want, Math.max(0, (near - 1.6) * .8));
      if (targetGap < 26) want = Math.min(want, Math.max(0, (targetGap - 2.4) * .7));
      // A bike between two route samples can be right on its line.
      // On a two-way street only roll to get back from the right.
      // On a one-way street keep the slow start into a clear passing lane.
      if (L.stop > 2.5 && (way && !way.oneway ? own > .45 && !L.over : best > .16))
        L.steer = now + 2500;
      // His intended line can clear a van while the bars still point at it.
      if (now < (L.steer ?? 0) && Math.min(near, targetGap) > 1.3) want = Math.max(want, 1.1);
      // With the bars turned the bike still needs to roll to start the pass.
      // Only creep past a stopped load that already pulled to our left.
      if ((L.stop > 2.5 || now < L.roll) && !want && L.over > 0 && free_(L.over) > 8 && clearTo(L.over)) {
        let cart = false, blocked = false;
        for (const b of G.traffic.bodies) {
          if (!sameLevel(b)) continue;
          const dx = b.x - x, dz = b.z - z;
          const ahead = dx * ch + dz * sh, side = dz * ch - dx * sh;
          if (ahead < 0 || ahead > b.hl + 2) continue;
          if (b.rest && b.v < .4 && side < -b.hw - .15 && Math.cos(b.h - A0) > .95) {
            if (ahead > b.hl + 1 && L.over > own + .7) L.roll = now + 3000;
            cart = true;
          } else if (Math.abs(side) < b.hw + .8) blocked = true;
        }
        if (cart && !blocked && now < L.roll) want = 1.1;
      }
      // At a crossing a bike can reach our line in less time than it
      // takes to stop. Look at both paths while there is room to brake.
      if (way && v > 5 && want > 2) for (const b of G.traffic.bodies) {
        if (!sameLevel(b) || b.v < 1) continue;
        const dx = b.x - x, dz = b.z - z, ahead = dx * ch + dz * sh;
        if (ahead < 1 || ahead > v * 1.5 + 3) continue;
        const side = dz * ch - dx * sh, across = Math.sin(b.h - A0);
        if (Math.abs(across) < .75 || across * side >= 0) continue;
        const closing = v - b.v * Math.cos(b.h - A0);
        if (closing < 1) continue;
        const t = ahead / closing;
        if (t < 1.4 && Math.abs(side + t * b.v * across) < b.hl + .75)
          want = Math.min(want, Math.max(0, (ahead - b.hw - 2) * .55));
      }
      // In a bend the road can point at a stopped neighbour behind the bike.
      // Start straight at walking speed only while the actual path stays clear.
      if (want === 0 && (L.stop > 2.5 || now < L.ease)) {
        const co = Math.cos(r.heading), si = Math.sin(r.heading);
        let beside = false, blocked = false;
        for (const b of G.traffic.bodies) {
          if (!sameLevel(b)) continue;
          const dx = b.x - x, dz = b.z - z, ahead = dx * co + dz * si;
          const side = Math.abs(dz * co - dx * si);
          const C = Math.abs(Math.cos((b.h ?? r.heading) - r.heading)), S = Math.sqrt(1 - C*C);
          const length = b.hl*C + b.hw*S, width = b.hw*C + b.hl*S;
          if (ahead < -length - 1 || ahead > length + 3.5) continue;
          if (ahead < 0 && b.v < .4 && side > width + .36 && side < width + 1.6) beside = true;
          else if (side < width + .65) { blocked = true; break; }
        }
        if (beside && !blocked) {
          if (L.stop > 2.5) L.ease = now + 1200;
          want = 1.1;
        }
      }
      // Do not accelerate to full speed while squeezing past the flank of a slower vehicle.
      if (L.over && want > 7) for (const b of G.traffic.bodies) {
        if (!sameLevel(b) || b.v + 2.5 >= want || Math.cos(b.h - A0) < .7) continue;
        const dx = b.x - x, dz = b.z - z, ahead = dx * ch + dz * sh, left = dx * sh - dz * ch;
        if (ahead < -b.hl - 1.3 || ahead > b.hl + 5 || left < 0 || left > b.hw + 1.6 || left + L.over - own > b.hw + 1.6) continue;
        want = Math.max(7, b.v + 2.5);
      }
      if (L.rough) want = free; /* --rough: he does not brake for vehicles */ if (want < free * .8) L.held = (L.held ?? 0) + ms / 1000;
      { const j = Math.min(P.length - 3, bi + 1), k = Math.min(P.length - 3, look + 2), a = Math.atan2(P[j + 2][1] - P[j][1], P[j + 2][0] - P[j][0]), b = Math.atan2(P[k + 2][1] - P[k][1], P[k + 2][0] - P[k][0]); if (!link && Math.abs(wrap(b - a)) < .12) { const side = (z - P[bi][1]) * Math.cos(a) - (x - P[bi][0]) * Math.sin(a), aim = Math.max(-.2, Math.min(.2, ((L.over ?? 0) - side) * (v < 7 ? .2 : .1))); e = aim - wrap(r.heading - a); } } // straight on: a calm hand
      L.want = +want.toFixed(1); const turn = L.h0 === undefined ? 0 : wrap(r.heading - L.h0) / Math.max(.005, ms / 1000); L.h0 = r.heading; L.turn = (L.turn ?? 0) + (turn - (L.turn ?? 0)) * .3; if (Math.abs(E0) < .5) e -= L.turn * (v < 7 ? .55 : .3) /* at low speed the bike answers late and turns far: without this he swings from side to side, and the game keeps him slow as in a tight turn */; // he lets go before the bike has come round
      let hold = Math.abs(e) > (v < 7 ? .12 : Math.sqrt(best) > .5 ? .07 : .1) ? Math.sign(e) : 0; if (hold && way && Math.abs(E0) < .5) { const c0 = Math.cos(r.heading), s0 = Math.sin(r.heading); if (G.traffic.bodies.some(b => { if (!sameLevel(b)) return false; const dx = b.x - x, dz = b.z - z, f = dx * c0 + dz * s0, l = (dz * c0 - dx * s0) * hold; return Math.abs(f) < (b.hl ?? 1) + 1.3 && l > 0 && l < (b.hw ?? .4) + .8; })) hold = 0; } /* he looks to the side first: nobody steers into who is beside him */ press('ArrowLeft', hold < 0); press('ArrowRight', hold > 0); press('ArrowUp', v < want); press('ArrowDown', v > want + (want < 5 ? .8 : 2) && v > .6);
    };
    if (game) return { down, tick };
    requestAnimationFrame(tick);
}

export function result(game) {
  const G = game ?? globalThis.__game;
  const L = G.tour, m = L.ms.slice().sort((a, b) => a - b), at = f => +(m[Math.min(m.length - 1, m.length * f | 0)] ?? 0).toFixed(1); const done = !L.lost && !L.lock && (!L.run || L.lap > 0); /* laps ride until the time is over */ L.run = false; return { gates: L.gates ?? 0, done, laps: L.lap ?? 0, lost: L.lost, ...(L.lock && { lock: L.lock }), i: L.i, n: L.pts.length, marks: L.marks, names: L.names, fell: L.falls, stops: L.stops, queues: L.queues ?? [], why: L.why, far: L.far.toFixed(1), farAt: L.farAt, top: Math.round(L.top * 3.6), held: Math.round(L.held ?? 0), bent: Math.round(L.bent ?? 0), touches: G.traffic.crash.count.touch - L.touch, hits: L.hits, frames: m.length, median: at(.5), p99: at(.99), worst: at(1), late: L.late, over50: L.late.filter(l => l[0] > 50).length, near: G.traffic.locals?.cars.length };
}

export function describe(o, args) {
  return `tour ${args.tour ?? 'sixth'}: ${o.names.join(' > ')}, legs at ${o.marks.map(m => m.join(': ')).join(', ')} s, ${o.i} of ${o.n} points${o.lost ? ', LOST' : ''}${o.lock ? ', ' + o.lock : ''}, top ${o.top} km/h, ${+args.laps > 1 ? `laps ${o.laps}, ` : ''}slowed by a vehicle ${o.held} s, by a bend ${o.bent} s, waits at the big road ${o.gates}, touches ${o.touches}, falls ${o.fell.join('; ') || 0}, long stops ${o.stops.join('; ') || 0}, waits in a queue ${o.queues.join('; ') || 0}, farthest from the line ${o.far} m (${o.farAt}), street vehicles ${o.near}`;
}
