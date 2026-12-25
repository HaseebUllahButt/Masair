// Bank Road is a walking street: nobody may ride in. Hundreds of short rides at the mouth with the real shapes of the game, from both
// carriageways and from the paving before the gate: straight at it, hard left, in reverse, turning round, and at random.
//   pq pic node src/landmarks/saddar/dev/closed.mjs [--seed=1] [--part=0|1|2]
import { open, visit, args } from '../../../../tools/browser.mjs';
import { BANK } from '../parts.js';
const { browser, page, errors } = await open({ w: 640, h: 360 }); let bad = 0; const say = (ok, text) => { console.log(ok ? 'ok  ' : 'BAD ', text); if (!ok) bad++; };
try {
  await visit(page, 'shot=1&clean=1&q=low&dir=north&s=329&time=golden'); let worst = 0;
  for (const [mid, from, to] of [[240, 200, 280], [335, 280, 390], [435, 390, 480]].filter((_, i) => !args.part || +args.part === i)) {
    const r = await page.evaluate(async ([B, mid, from, to, seed]) => {
      const G = window.__game, { ride, route, THREE } = G, T = 1 / 120; ride.go(route.toLoop('north', mid), 0); G.rig.sync(true); await G.settle(); const C = ride.crash, W = C.world; W.at ??= ride.pos.clone(); W.work(1e9);
      let free = 0; let q = seed * 7919 + mid; const R = (a, b) => { q = (q * 16807) % 2147483647; return a + (b - a) * q / 2147483647; }, own = p => { const x = p.x - B.x, z = p.z - B.z; return [x * B.fx + z * B.fz, -x * B.fz + z * B.fx]; }, at = (al, sd) => [B.x + B.fx * al - B.fz * sd, B.z + B.fz * al + B.fx * sd];
      const a = new THREE.Vector3(), b = new THREE.Vector3(), out = { rides: 0, inside: [], paving: 0, near: 0, falls: 0, jump: 0, away: 0, rise: 0, turn: 0, left: 0, waiting: W.waiting(60), gate: 0 }; const begin = C.begin; C.begin = function () { out.falls++; this.fell = true; ride.v = 0; };
      const y0 = G.ctx.terrain.height(...at(17, 0)); for (let sd = -12.2; sd <= 13; sd += .05) { a.set(at(15.5, sd)[0], y0 + .6, at(15.5, sd)[1]); b.set(at(18.6, sd)[0], y0 + .6, at(18.6, sd)[1]); if (W.cast(a, b, false) < 1) free = 0; else out.gate = Math.max(out.gate, free += .05); }
      const wrap = v => v - 2 * Math.PI * Math.round(v / (2 * Math.PI)), aim = at(30, 0);
      const go = (start, how, secs) => { out.rides++; C.fell = false; C.falling = false; start(); let deep = -99, steer = 0, next = 0; const x0 = ride.pos.x, z0 = ride.pos.z;
        for (let t = 0; t < secs && !C.fell; t += T) { const p = ride.pos, off = wrap(Math.atan2(aim[1] - p.z, aim[0] - p.x) - ride.heading), back = how === 'back' || how === 'mix' && Math.floor(t / 4) % 2; if (t > next) { next = t + R(.3, 1.5); steer = R(-1, 1); }
          const s = how === 'left' ? -1 : how === 'round' ? 1 : how === 'wild' ? (R(0, 1) < .6 ? Math.max(-1, Math.min(1, off * 2)) : steer) : back ? Math.max(-1, Math.min(1, -wrap(off + Math.PI) * 2)) : Math.max(-1, Math.min(1, off * 2)); const x = p.x, y = p.y, z = p.z, h = ride.heading;
          ride.update(T, back ? { steer: s, throttle: 0, brake: 1 } : { steer: s, throttle: how === 'round' ? .6 : 1, brake: 0 }); const d = Math.hypot(p.x - x, p.z - z), [al, sd] = own(p); { const j = t < .1 ? 0 : d - Math.max(ride.v, 1.5) * T * 1.7; /* at the start the test itself may set the bike against something */ if (Math.abs(sd) > 14 || al < 4) out.away = Math.max(out.away, j); else if (j > out.jump) { out.jump = j; out.where = [how, 'along ' + al.toFixed(1), 'side ' + sd.toFixed(1), 'v ' + ride.v.toFixed(1), 't ' + t.toFixed(2), 'touches ' + JSON.stringify(C.last?.kind ?? null)]; } } out.rise = Math.max(out.rise, Math.abs(p.y - y)); out.turn = Math.max(out.turn, Math.abs(wrap(ride.heading - h)));
          if (Math.abs(sd) < 13.2 && al < 70) deep = Math.max(deep, al); }
        if (deep > 17.4) out.inside.push([how, +x0.toFixed(1), +z0.toFixed(1), +deep.toFixed(1)]); else if (deep > 6.3) out.paving++; if (deep > 3) out.near++; };
      for (let s = from; s < to; s += 10) for (const dir of ['north', 'south']) for (const how of ['aim', 'left', 'back', 'mix', 'round', 'wild']) go(() => { ride.go(route.toLoop(dir, dir === 'north' ? s : route.south.length - s), R(-3.5, 3.5)); ride.v = R(0, 7); }, how, how === 'wild' || how === 'mix' ? 16 : 9);
      // from the paving before the gate, in case somebody gets there: along the whole line, forwards and in reverse
      if (mid === 335) for (let sd = -11.5; sd <= 12; sd += 1.1) for (const how of ['aim', 'back', 'wild', 'mix']) go(() => { ride.go(route.toLoop('north', 329 + sd), -3); ride.release(); const p = at(R(10, 14), sd); ride.pos.x = p[0]; ride.pos.z = p[1]; ride.pos.y = ride.level = G.ctx.terrain.height(...p) + .1; ride.heading = Math.atan2(B.fz, B.fx) + (how === 'back' ? Math.PI : 0) + R(-.6, .6); ride.v = how === 'back' ? 0 : R(1, 5); }, how, 8);
      C.begin = begin; ride.go(route.toLoop('north', mid), 0); return out;
    }, [BANK, mid, from, to, +(args.seed ?? 1)]);
    const { inside, ...rest } = r; console.log(`north ${from} to ${to}`, JSON.stringify(rest)); worst += r.near; say(!inside.length, `${r.rides} rides, ${inside.length} got past the gate ${JSON.stringify(inside.slice(0, 5))}`); say(r.jump < .1 && r.rise < .12 && r.turn < .12, `at the mouth: jump ${r.jump.toFixed(3)} m (elsewhere on this road ${r.away.toFixed(3)}), rise ${r.rise.toFixed(3)} m, turn ${(r.turn * 57.3).toFixed(1)} degrees in one step at most`); if (mid === 335) say(r.gate < .6, `widest gap in the line of the gate ${r.gate.toFixed(2)} m`);
  }
  if (!args.part || args.part === '1') say(worst > 20, `${worst} rides came to the kerb of the mouth`); say(!errors.length, `${errors.length} errors on the page ${errors.slice(0, 3)}`);
} finally { await browser.close(); }
process.exit(bad ? 1 : 0);
