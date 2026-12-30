export function planner(T) {
const wrap = a => a - 2 * Math.PI * Math.round(a / (2 * Math.PI)), place = t => { const [, w, m] = t.split('/'), S = T.streets.find(S => S.pack && S.edges.some(e => e[15] === +w)); return { S, s: Math.min(+m, S.path.length - 3) }; };
const wayOf = (from, to) => {
      const J = T.joins.filter(j => j.ends.some(e => e.S.pack)), A = from === 'murree' ? J.map(j => ({ j, e: j.ends.find(e => e.S.pack && e.s < 5) })).filter(o => o.e).map(o => ({ S: o.e.S, s: 0 }))[0] : place(from), B = to === 'murree' ? J.map(j => ({ j, e: j.ends.find(e => e.S.pack && e.s > 5) })).filter(o => o.e).map(o => ({ S: o.e.S, s: o.e.s, j: o.j }))[0] : place(to);
      // the shortest way along the streets, a turn costs 25 m for each quarter
      const open = [{ S: A.S, s: A.s, d: 1, cost: 0, legs: [] }], seen = new Set(); let way = null; while (open.length && !way) { open.sort((a, b) => a.cost - b.cost); const c = open.shift(), k = `${c.S.id} ${c.s.toFixed(0)} ${c.d}`; if (seen.has(k)) continue; seen.add(k); if (c.S === B.S && (B.s - c.s) * c.d >= 0) { way = [...c.legs, [c.S, c.s, B.s]]; break; }
        for (const N of T.nodes) for (const me of N.ends) { if (me.S !== c.S || (me.s - c.s) * c.d < 1) continue; const a0 = c.S.path.at(me.s, {}).a + (c.d < 0 ? Math.PI : 0); for (const e of N.ends) for (const d of [1, -1]) { if (d < 0 && e.S.oneway || (d > 0 ? e.S.path.length - e.s : e.s) < 3 || e.S === c.S && !(c.S.a === c.S.b && e.s < 1 && me.s > c.S.path.length - 1) /* a ring goes on at its seam */) continue; const t = Math.abs(wrap(e.S.path.at(e.s, {}).a + (d < 0 ? Math.PI : 0) - a0)); if (t > 2.2) continue; open.push({ S: e.S, s: e.s, d, cost: c.cost + Math.abs(me.s - c.s) + t * 16, legs: [...c.legs, [c.S, c.s, me.s]] }); } } }
      if (!way) return null; const L = [], p = {}; for (const [S, a, b] of way) { const d = b > a ? 1 : -1; for (let s = a; (b - s) * d >= 0; s += d * 2) { S.path.at(s, p); const l = -d * Math.max(0, S.oneway ? Math.min(p.w / 2 - 1.9, p.w / 4) : p.w / 4); L.push([p.x + p.rx * l, p.z + p.rz * l, p.w < 5 && Math.min(Math.abs(s - a), Math.abs(b - s)) > 8]); } } const own = L.map(q => [...q]); for (let n = 0; n < 12; n++) for (let i = 1; i < L.length - 1; i++) for (const c of [0, 1]) L[i][c] = (L[i - 1][c] + 2 * L[i][c] + L[i + 1][c]) / 4; L.forEach((q, i) => { const o = own[i], d = Math.hypot(q[0] - o[0], q[1] - o[1]); if (o[2] && d > .3) for (const c of [0, 1]) q[c] = o[c] + (q[c] - o[c]) * .3 / d; }); /* a narrow ring: the smooth line would lie on its inner kerb */
      return { len: way.reduce((n, l) => n + Math.abs(l[2] - l[1]), 0), over: way.filter(l => l[0].level > 0).map(l => `${l[0].name || 'a ramp'}, ${Math.abs(l[2] - l[1]).toFixed(0)} m`), names: way.map(l => l[0].name || l[0].cls).filter((x, i, l) => x !== l[i - 1]), page: { L, j: !!B.j, start: from === 'murree', to: B.S.id, end: B.s, a: A.S.id, s: A.s, q: { ...A.S.path.at(A.s, {}) } } };
};
return { place, wayOf };
}

// Playwright sends this function alone to the page. Keep it self-contained.
export function drive(G = window.__game, W = window.__way, live = true) {
      const r = G.ride, T = G.ctx.town.net, L = W.L, down = {}, wrap = a => a - 2 * Math.PI * Math.round(a / (2 * Math.PI)), press = (k, on) => { if (!!down[k] === !!on) return; down[k] = on; if (live) dispatchEvent(new KeyboardEvent(on ? 'keydown' : 'keyup', { code: k, key: k, bubbles: true })); }, D = { ms: [], fell: 0, off: 0, run: true, t: 0, v: 0, still: 0, most: 0, high: 0, low: 1e9, touch: G.traffic.crash.count?.touch ?? 0, }; const epoch = live ? performance.now() : 0; let last = epoch, checkAt = 1000, n = 0, i = 0;
      const tick = now => {
        const ms = now - last, dt = Math.min(.1, ms / 1000); last = now; if (live && n++ > 30) { D.ms.push(ms); if (ms > 50) (D.slow ??= []).push([D.t, ms, r.pos.x, r.pos.z]); } D.t += dt; const c = G.traffic.crash; if (c.falling && !D.was) { D.fell++; const h = c.fell ?? c.last; D.hit = `${h?.kind} ${h?.car?.kind?.id ?? h?.type ?? h?.part ?? ''} ${(h?.vn ?? 0).toFixed(1)} m/s, height ${((h?.at?.y ?? r.pos.y) - r.pos.y).toFixed(1)} at ${r.pos.x.toFixed(0)}, ${r.pos.z.toFixed(0)}`; } D.was = c.falling; { const m = c.count?.touch ?? 0, h = c.last; if (m !== (D.seen ?? D.touch)) (D.hits ??= []).push(`${h?.kind} ${h?.car?.kind?.id ?? ''} ${h?.side > 0 ? 'right' : 'left'}, ${(h?.vn ?? 0).toFixed(1)} m/s, at ${r.pos.x.toFixed(0)}, ${r.pos.z.toFixed(0)}, ${(r.v * 3.6).toFixed(0)} km/h, his ${(Math.hypot(h?.car?.vx ?? 0, h?.car?.vz ?? 0) * 3.6).toFixed(0)}, he is ${h?.car ? ((h.car.x - r.pos.x) * Math.cos(r.heading) + (h.car.z - r.pos.z) * Math.sin(r.heading)).toFixed(1) : '?'} m ahead`); D.seen = m; } const S = r.frame.street, { x, z } = r.pos; if (S) { const h = T.height(x, z, S.level); if (!c.falling && h != null && !r.loose) D.off = Math.max(D.off, Math.abs(r.pos.y - h)); if (S.level > 0) D.high += r.v * dt; } D.v += r.v * dt; D.still = r.v < .3 ? D.still + dt : 0; if (D.still > D.most) { D.most = D.still; D.at = `${x.toFixed(0)}, ${z.toFixed(0)}`; }
        let want, w = r.road.w, hold = 0; const goal = W.j ? !S && D.in : S?.id === W.to && Math.abs(r.at - W.end) < 12; if (S) D.in = true; if (goal && (D.home = (D.home ?? 0) + r.v * dt) > (W.j ? 120 : 0)) { D.ok = true; D.run = false; }
        for (let k = i; k < Math.min(L.length, i + 40); k++) if ((L[k][0] - x) ** 2 + (L[k][1] - z) ** 2 < (L[i][0] - x) ** 2 + (L[i][1] - z) ** 2) i = k; const far = Math.hypot(L[i][0] - x, L[i][1] - z), before = W.start && !D.in; if (!before && !goal && far > 25) { D.lost = `lost the way at ${x.toFixed(0)}, ${z.toFixed(0)} on ${S ? S.name || S.cls : 'Murree Road'}, ${(i / L.length * 100).toFixed(0)}% done`; D.run = false; }
        if (before && far > 14 || goal) { const side = -w / 2 + 1.7, a = Math.max(-.2, Math.min(.2, (side - r.lat) * r.dir * .08)) - r.st.heading; want = before ? 10 : 9; hold = Math.abs(a) > .05 ? Math.sign(a) : 0; }
        else { const k = Math.min(L.length - 1, i + 1 + Math.round(r.v * .15)), k0 = Math.max(0, k - 2), a = Math.atan2(L[k][1] - L[k0][1], L[k][0] - L[k0][0]) /* a third of a second ahead: who looks further cuts the bends */, ux = Math.cos(a), uz = Math.sin(a), lat = (x - L[i][0]) * -uz + (z - L[i][1]) * ux, e = wrap(a - Math.max(-.25, Math.min(.25, lat * .1)) - r.heading);
          const spin = wrap(r.heading - (D.h ?? r.heading)) / Math.max(dt, .008); D.spin = (D.spin ?? 0) * .7 + spin * .3; const f = e - D.spin * .25; hold = Math.abs(f) > (r.loose ? .12 : .08) && f * e > 0 ? Math.sign(e) : 0; /* he lets go when the bike turns fast enough already. Left and right without a pause counts as one long key, and the bike stays in its sharp turn */ let turn = 0; for (let q = i; q < Math.min(L.length - 6, i + 30); q += 2) { const b = Math.abs(wrap(Math.atan2(L[q + 6][1] - L[q + 3][1], L[q + 6][0] - L[q + 3][0]) - Math.atan2(L[q + 3][1] - L[q][1], L[q + 3][0] - L[q][0]))); turn = Math.max(turn, b - Math.max(0, q - i) * .01); } want = turn > .35 ? 5 : turn > .16 ? 9 : S?.level ? 13 : 16; if (before) want = Math.min(want, 9); }
        D.h = r.heading; let free = want > 12; const ch = Math.cos(r.heading), sh = Math.sin(r.heading); for (const b of G.traffic.bodies) { const dx = b.x - x, dz = b.z - z, a = dx * ch + dz * sh, C = Math.abs(Math.cos((b.h ?? r.heading) - r.heading)), s = Math.sqrt(1 - C * C); if (Math.abs((b.y ?? r.pos.y) - r.pos.y) < 3 && a > 0 && a < 42 && Math.abs(dz * ch - dx * sh) < b.hw * C + b.hl * s + .8) want = Math.min(want, Math.max(0, (a - b.hl * C - b.hw * s - 2.6) * .7));
          // who drives beside his line the same way: he does not steer into him, but stays behind until there is room
          if (a > .3 && a < 25 && C > .85 && b.v > 1 && b.v < r.v - .5 && Math.abs((b.y ?? r.pos.y) - r.pos.y) < 3) for (const t of [.3, .6, .9, 1.2]) { const h = r.heading + (D.spin ?? 0) * t / 2, c1 = Math.cos(h), s1 = Math.sin(h), u = dx + (Math.cos(b.h) * b.v - c1 * r.v) * t, w1 = dz + (Math.sin(b.h) * b.v - s1 * r.v) * t; if (Math.abs(u * ch + w1 * sh) < b.hl + 1.1 && Math.abs(w1 * ch - u * sh) < b.hw + .55) { want = Math.min(want, b.v * .85); break; } } }
        D.open = free && want > 12 ? (D.open ?? 0) + dt : 0; if (D.open > 1 /* one moment is not enough: behind a slow vehicle the way looks free each time the bike leans */ && r.v < 5.5) D.crawl = (D.crawl ?? 0) + dt; press('ArrowLeft', hold < 0); press('ArrowRight', hold > 0); press('ArrowUp', r.v < want); press('ArrowDown', want < .3 ? r.v > .1 /* he wants to stand: he brakes to the end and does not roll into the one in front */ : r.v > want + (want < 5 ? .8 : 2.5) && r.v > .6); D.i = i; // The original browser checks a stand once per second. Keep its report time.
        if (now - epoch >= checkAt) {
          checkAt += 1000;
          if (D.still > 20) D.run = false;
        }
        if (D.fell) D.run = false;
        if (D.run && live) requestAnimationFrame(tick); else if (!D.run) for (const k in down) press(k, false);
      }; if (live) { window.__log = D; requestAnimationFrame(tick); } else return { tick, down, D };

}
export function finish(G = window.__game, W = window.__way, D = window.__log) {
  const m = D.ms.slice().sort((a, b) => a - b), at = f => m.length ? +m[m.length * f | 0].toFixed(0) : null, r = G.ride; D.run = false; return { slow: D.slow ?? [], ok: D.ok, hits: D.hits ?? [], crawl: D.crawl ?? 0, lost: D.lost, fell: D.fell, hit: D.hit, off: D.off, most: D.most, at: D.at, high: D.high, t: D.t, v: D.v / D.t, touch: (G.traffic.crash.count?.touch ?? 0) - D.touch, med: at(.5), p99: at(.99), over50: m.filter(x => x > 50).length, now: `${r.frame.street ? r.frame.street.name || r.frame.street.cls : 'Murree Road'} ${r.pos.x.toFixed(0)}, ${r.pos.z.toFixed(0)}`, done: D.i / W.L.length };
}
export function report(say, time, from, to, plan, o) {
    say(o.ok && !o.fell && o.most < 20 && o.off < .25 && !(o.crawl > 25), `${time}: ${from} to ${to}, ${plan.len.toFixed(0)} m by ${plan.names.join(' > ')}; bridges: ${plan.over.join('; ') || 'none'}\n       ${o.ok ? 'arrived' : o.lost ?? `not there (${(o.done * 100).toFixed(0)}%)`} on ${o.now} after ${o.t.toFixed(0)} s, ${(o.v * 3.6).toFixed(0)} km/h, ${o.high.toFixed(0)} m on bridges, falls ${o.fell}${o.hit ? ' (' + o.hit + ')' : ''}, touches ${o.touch}${o.hits.length ? ' (' + o.hits.join('; ') + ')' : ''}, ${o.crawl.toFixed(0)} s slow on a free road, longest stand ${o.most.toFixed(1)} s${o.most > 3 ? ' at ' + o.at : ''}, at most ${(o.off * 100).toFixed(0)} cm off the surface${o.med == null ? '' : `, frames: median ${o.med}, 99 percent ${o.p99} ms, over 50 ms ${o.over50}${o.slow.length ? ' (second, ms, place: ' + o.slow.slice(0, 40).map(q => q.map(v => v.toFixed(0)).join(' ')).join('; ') + ')' : ''}`}`);
}
export const pairs = rides => rides === '0' ? [] : (rides ?? 'murree>way/432454513/40,way/432454513/5>murree').split(',').map(r => r.split('>'));

export async function simulateWays(args, G, T, around, readGaps) {
  const { ride:r, traffic:t } = G, { wayOf, place } = planner(T);
  const log = [], pictures = [], time = args.time ?? 'golden';
  let bad = 0, seconds = 0, x, z;
  const say = (ok, line) => { log.push((ok ? '  ok  ' : 'FAULT ') + line); if (!ok) bad++; };
  const hz = +(args.hz ?? 60);
  if (!(hz >= 15 && hz <= 120)) throw Error('Use --hz=15 to 120');
  const clock = i => args.exact ? i * 1000 / hz : Math.round(i * 10000 / hz) / 10;
  function ground() { around(x = r.pos.x, z = r.pos.z); }
  const input = { wheelie:0, steer:0, throttle:0, brake:0 };
  function move(n, steer, throttle, brake = 0) {
    Object.assign(input, { steer, throttle, brake });
    for (let i = 0; i < n && !t.crash.falling; i++) {
      if (Math.abs(r.pos.x-x)>24 || Math.abs(r.pos.z-z)>24) ground();
      r.update(1/120, input);
      if (!t.crash.falling) G.advance();
      seconds += 1/120;
    }
  }
  function snap(name) {
    if (args.pics) pictures.push({ name:time+'_'+name+'.jpg', street:r.frame.street?.id, s:r.s, at:r.at, lat:r.lat, dir:r.dir, heading:r.heading });
  }
  t.locals.read();
  await readGaps(t.locals.walkers);
  const start = G.route.toLoop('north', +(args.s ?? 8560));
  r.go(start, 1.1 - r.path.at(start).w/2);
  for (const [n,[from,to]] of pairs(args.rides).entries()) {
    const plan = wayOf(from,to);
    if (!plan) { say(false, 'no way from '+from+' to '+to); continue; }
    const W = plan.page;
    if (!W.start && !(r.frame.street && Math.hypot(r.pos.x-W.q.x,r.pos.z-W.q.z)<60)) {
      const S = T.streets[W.a];
      r.streets.put(S,W.s,S.oneway ? -W.q.w/5 : -W.q.w/4,1);
      r.v = 0;
      t.locals.reset();
    }
    ground();
    const { tick, down, D } = drive(G,W,false);
    const max = Math.ceil(plan.len/6+60);
    let steps = 0, seen = 0;
    const past = [];
    for (let f=1; D.run && f<=max*hz; f++) {
      const now = clock(f), end = Math.floor(now*.12+1e-7);
      move(end-steps,+!!down.ArrowRight-!!down.ArrowLeft,+!!down.ArrowUp,+!!down.ArrowDown);
      steps = end;
      tick(now);
      if (args.row) {
        const near = () => `t ${(f/hz).toFixed(1)} at ${r.pos.x.toFixed(1)}, ${r.pos.z.toFixed(1)} to ${(r.heading*57.3).toFixed(0)} v ${r.v.toFixed(1)} street ${r.frame.street?.id}\n   `+t.locals.tell(r.pos.x,r.pos.z,45).join('\n   ');
        const hits = (D.hits?.length ?? 0)+(D.fell ?? 0);
        if (f%hz===0 && D.still>=+args.row) log.push(`STANDS ${D.still.toFixed(1)} s, `+near());
        if (hits>seen) { log.push(...past.map(q=>'BEFORE THE HIT '+q), 'HIT '+near()); seen = hits; past.length = 0; }
        if (f%(hz/2)===0 && past.push(near())>6) past.shift();
      }
      if (args.trace && f%hz===0) log.push([f/hz,r.at.toFixed(1),r.v.toFixed(2),r.frame.street?.id,t.bodies.length].join(" "));
      if (args.pics && f%hz===0) {
        const s=f/hz-1, up=r.frame.street?.level>0;
        if (s%15===12 || up && s%3===0) snap(n+'_'+String(s).padStart(3,'0')+(up?'_bridge':''));
      }
    }
    report(say,time,from,to,plan,finish(G,W,D));
    if (t.crash.falling) break;
  }
  for (const at of args.bush?.split(',') ?? []) {
    if (t.crash.falling) break;
    const { S,s } = place(at);
    r.streets.put(S,s,-S.path.at(s,{}).w/4,1);
    r.v = 3;
    ground();
    const edge = () => T.near(r.pos.x,r.pos.z).find(q=>q.S===S)?.e ?? 9;
    let most=-9, slow=0, turn=0;
    move(84,-1,1);
    for (let i=0;i<40;i++) { move(12,0,1); most=Math.max(most,edge()); if (r.v<.4) slow+=.1; }
    while (turn<20 && edge()>-.4) { move(12,1,1); turn+=.1; }
    snap('bush');
    say(!t.crash.falling && turn<6, `off the ramp at ${at}: ${most.toFixed(1)} m beside the asphalt, stood ${slow.toFixed(1)} s, back on it after ${turn.toFixed(1)} s of steering`);
  }
  log.push(bad ? 'FAULTS '+bad : 'no faults');
  return {ok:!bad,log,seconds,pictures};
}
