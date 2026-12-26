// Rolling back in the real game with real touches: standing on the road, from a stop, nose against the kerb.
//   pq pic node tools/ui/reverse_live.mjs [--size=390x844] [--time=night]        pictures in shots/lead/r5/ui
import { mkdirSync } from 'node:fs';
import { open, base, args } from '../browser.mjs';
const [w, h] = (args.size ?? '390x844').split('x').map(Number), time = args.time ?? 'golden', out = 'shots/lead/r5/ui/', at = `${w}x${h}-${time}`; mkdirSync(out, { recursive: true });
const { browser, page, errors } = await open({ w, h, mobile: true }), wait = ms => page.waitForTimeout(ms); let bad = 0;
const ok = (n, y, note = '') => { if (!y) bad++; console.log(y ? 'ok   ' : 'FAULT', at, n, note); };
const st = () => page.evaluate(() => { const r = __game.ride, p = r.pos, a = r.heading; return { x: p.x, z: p.z, c: Math.cos(a), s: Math.sin(a), v: r.v, back: r.back, brake: r.brake, throttle: r.throttle, loose: !!r.loose, wheel: !!r.wheelUp }; });
/** metres along the way the bike looked at the start: minus is backwards */
const along = (a, b) => +((b.x - a.x) * a.c + (b.z - a.z) * a.s).toFixed(2);
try {
  await page.addInitScript(t => { for (const k of ['pindi-hints', 'pindi-look', 'pindi-keys', 'pindi-lift']) localStorage.setItem(k, 'seen'); localStorage.setItem('pindi-time', t); localStorage.setItem('pindi-screen', 'free'); }, time);
  await page.goto(base + '/index.html?x=1'); await page.waitForFunction(() => /^Ride/.test(document.getElementById('ride')?.textContent) && window.__game, null, { timeout: 200000 }); await page.tap('#ride'); await page.waitForFunction(() => document.documentElement.classList.contains('riding'), null, { timeout: 60000 }); await wait(1200);
  const c = await page.context().newCDPSession(page), X = Math.round(w * .76), Y = Math.round(h * .66), f = (type, y) => c.send('Input.dispatchTouchEvent', { type, touchPoints: y == null ? [] : [{ x: X, y, id: 2 }] });
  const slide = async (a, b) => { for (let i = 1; i <= 8; i++) { await f('touchMove', a + (b - a) * i / 8); await wait(20); } };
  const place = (s, lat) => page.evaluate(([s, lat]) => { const g = __game; g.traffic.setLevel('quiet'); g.ride.go(g.route.toLoop('north', s), lat); g.ride.v = 0; g.rig.sync(true); g.traffic.reset?.(); g.traffic.staged = true; }, [s, lat]);
  const trip = async name => { // the thumb lands, pulls down 45 px and holds, then pushes up
    let a = await st(); await f('touchStart', Y); await slide(Y, Y + 45); await wait(1800); let b = await st(); ok(name + ': thumb down rolls back', along(a, b) < -1 && !b.wheel, along(a, b) + ' m'); await page.screenshot({ path: `${out}${at}-${name.replace(/\W+/g, '-')}.png`, scale: 'css' });
    await slide(Y + 45, Y - 15); await wait(2200); const e = await st(); ok(name + ': thumb up goes forward', along(b, e) > 1 && !e.wheel, along(b, e) + ' m'); return e; };
  await place(900, -3); await wait(500); await trip('standing');
  // the same thumb brakes to a stop and stays down
  await slide(Y - 15, Y + 60); let from = null; for (let i = 0; i < 60 && !from; i++) { await wait(60); const s = await st(); if (s.v < .05) from = s; } ok('brakes to a stop', !!from); await wait(2400); const b = await st(); ok('held after the stop: rolls back', from && along(from, b) < -1, from && along(from, b) + ' m'); await f('touchEnd'); await wait(900); const r = await st(); await wait(500); ok('let go: stands', Math.abs(along(r, await st())) < .1);
  // a thumb that rests first, then pulls
  await place(900, -3); await wait(400); const q = await st(); await f('touchStart', Y); await wait(900); await slide(Y, Y + 45); await wait(3500); ok('rested thumb, then down: rolls back', (await st()).back > 1 || along(q, await st()) < -1, JSON.stringify(await st())); await f('touchEnd'); await wait(800);
  // the nose against the left kerb, straight at it and at a slant: the thumb pushes on first, then pulls down
  for (const turn of [90, 45]) {
    await place(900, -3); await wait(400); await page.evaluate(turn => { const r = __game.ride, p = r.road, l = Math.atan2(-p.rz, -p.rx), a = p.a + Math.sign(Math.sin(l - p.a)) * turn * Math.PI / 180, m = p.w / 2 - .75; r.release(); r.pos.set(p.x - p.rx * m - Math.cos(a) * .6, r.pos.y, p.z - p.rz * m - Math.sin(a) * .6); r.level = r.pos.y; r.heading = a; r.v = 0; r.near(); __game.rig.sync(true); }, turn);
    const a = await st(); await f('touchStart', Y); await slide(Y, Y - 8); await wait(1100); const b = await st(); console.log('      pushed at the kerb,', turn, 'degrees:', along(a, b), 'm, speed', b.v.toFixed(1), 'edge', await page.evaluate(() => +(__game.ride.road.w / 2 - Math.abs(__game.ride.latNow)).toFixed(2))); await f('touchEnd'); await wait(700); await page.evaluate(() => { __game.ride.v = 0; }); await wait(300); // a slanted push slides along the kerb: stand first
    await trip(`kerb ${turn}`); await f('touchEnd'); await wait(500);
  }
} finally { console.log(at, 'page errors:', errors.filter(e => !/NETWORK_CHANGED/.test(e)).length, bad ? bad + ' faults' : 'no faults'); await browser.close(); } process.exitCode = bad ? 1 : 0;
