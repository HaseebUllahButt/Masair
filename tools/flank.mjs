// The bike stands against the flank of a car, a van, a rickshaw and a cart: with the throttle open it must come free. Eight angles, both sides, two places on the flank.
//   pq pic node tools/flank.mjs [--only=city] [--show: each case] [--trace: how it moved] [--old: without the help along the flank, as before: the test must fail]
import { open, visit, args } from './browser.mjs';
const { browser, page, errors } = await open({ w: 640, h: 360 }); await page.addInitScript(() => { window.WebSocket = class { addEventListener() {} send() {} close() {} }; }); // saved files must not reload the page in the middle of a test
let bad = 0, n = 0; try {
  await visit(page, `shot=1&q=medium&s=${args.s ?? 5450}`);
  for (const kind of (args.only ?? 'city,hiace,auto,handcart,cd70').split(',')) {
    const r = await page.evaluate(async ([kind, old, trace]) => {
      const G = __game, { ride: r, rig, traffic: t, route } = G, c = t.crash, out = []; c.slides = !old; const o = [0, 0, 0]; const s = r.s, p = {}; r.path.at(s, p); for (let i = 0; c.world.waiting(120) && i < 400; i++) { c.world.work(20); await new Promise(done => setTimeout(done, 10)); }
      for (const side of [-1, 1]) for (const deg of [0, 12, 25, 45, 70, 90, 120, 160]) for (const at of [.45, -.3]) {
        t.reset(); if (c.falling) c.cancel(); t.staged = true; r.go(s, 0); rig.sync(true); const b = t.put(kind, 8, 1); if (!b) return { none: true }; b.v = b.v0 = 0; b.halt = true; b.cd = 99; b.grow = 1; b.age = 9; b.fixed = true; t.step(1 / 60, r); t.update(1 / 60, true, rig.s);
        const a = deg / 57.3, hl = b.size[2] / 2, hw = b.size[0] / 2, C = Math.cos(b.h), S = Math.sin(b.h), x0 = b.x + C * hl * 2 * at, z0 = b.z + S * hl * 2 * at, h = b.h - side * a; // side 1: the bike stands on its right, and turns its nose to the left, to the car
        const put = q => { r.go(s, 0); r.release(); r.pos.x = x0 - S * side * q; r.pos.z = z0 + C * side * q; r.heading = h; r.near(); r.v = 0; r.nose = 0; r.slip = 0; };
        const deep = () => { const m = c.matrix().clone(), w = r.pos.clone(); let d = 9; for (const q of c.probes) { w.set(q[0], q[1], q[2]).applyMatrix4(m); d = Math.min(d, b.solid.at(w.x, w.y, w.z, o) - q[3]); } return d; };
        let q = hw + 1.3; for (put(q); deep() > .01 && q > 0; q -= .02) put(q - .02); // up to the first touch
        const x = r.pos.x, z = r.pos.z, falls = c.count.fall; let free = null, pen = 9; const tr = []; for (let i = 0; i < 180; i++) { rig.pause(); rig.step(1 / 60, { steer: 0, throttle: 1, brake: 0 }, d => t.step(d, r)); if (deg < 90 || i > 5) pen = Math.min(pen, deep()); if (free == null && Math.hypot(r.pos.x - x, r.pos.z - z) > 1.2 && r.v > .8) free = (i + 1) / 60; if (trace && i % 10 === 9) tr.push([(i + 1) / 60, r.v, r.back, r.nose, ((r.pos.x - b.x) * C + (r.pos.z - b.z) * S), ((r.pos.z - b.z) * C - (r.pos.x - b.x) * S), (r.heading - b.h) * 57.3, r.walk, r.hop, c.last?.front ?? 9].map(v => +(v ?? 0).toFixed(2)).join(' ')); }
        out.push({ side, deg, at, free: free && +free.toFixed(2), pen: +pen.toFixed(2), fell: c.count.fall - falls, v: +r.v.toFixed(1), nose: +(r.nose ?? 0).toFixed(1), loose: r.loose, ...trace && { tr } }); if (c.falling) c.cancel(); }
      t.staged = false; return { out }; }, [kind, !!args.old, !!args.trace]);
    if (r.none) { console.log(`  ${kind} is not in the traffic`); continue; } const wrong = r.out.filter(e => !(e.free <= 2) || e.free == null || e.pen < -.12 || e.fell); n += r.out.length; bad += wrong.length;
    console.log(`${wrong.length ? 'FAULT' : '  ok '} ${kind}: ${r.out.length - wrong.length} of ${r.out.length} free, the slowest ${Math.max(...r.out.map(e => e.free ?? 99))} s, deepest ${Math.min(...r.out.map(e => e.pen))} m`); for (const e of args.show ? r.out : wrong.slice(0, 12)) { const { tr, ...q } = e; console.log('     ', JSON.stringify(q)); for (const l of tr ?? []) console.log('         ', l); }
  }
  console.log(`${n - bad} of ${n} came free, page errors ${errors.length}`); if (bad || errors.length) process.exitCode = 1;
} finally { await browser.close(); }
