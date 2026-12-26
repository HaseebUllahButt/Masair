// People who stand on the pavement and a bike that rolls back toward them, stops anywhere and goes on again: nobody may walk through it.
//   node tools/clear_test.mjs
import { stepAside, blocked, walkOn, spotOn, BODY } from '../src/city/clear.js';
const worstAt = {}; let when = '', n = 0, bad = 0, worst = 9; const dt = 1 / 60;
for (const from of [2.5, 3.4, 5]) for (const off of [-.8, -.3, 0, .3, .8]) for (let roll = .5; roll < 9; roll += .5) for (const rank of [0, 3]) {
  n++; const m = { o: 0, v: 0, rank }; let bike = from, near = 9, c = null, crowd = 0; // the person's own place is 0, the bike comes from +from and rolls toward - ; its tail points to -
  for (let t = 0; t < 14; t += dt) {
    const rolls = t > .9 && from - bike < roll, leaves = t > 9; if (rolls) bike -= 2.2 * dt; if (leaves) bike += (t - 9) * 3 * dt;
    const away = Math.hypot(bike, off) > 7 && leaves; if ((crowd -= dt) <= 0) crowd = .2, c = /* the game looks every .2 s */ away || t < .3 ? null : { x: bike - (rolls ? .35 : 0), z: off, r: rolls ? 3 : 1.4 };
    const o = stepAside(m, 0, 0, c, 1, 0, dt); for (const f of [.6, 0, -.35, -.7]) { const e = Math.hypot(bike + f - o, off) - .26; if (e < near) { near = e; when = `at ${t.toFixed(2)} s, he is ${(bike - o).toFixed(2)} behind, ${rolls ? 'rolls' : 'stands'}`; } }
  }
  if (near < 0) { bad++; if (bad < 4) console.log(`FAULT someone ${from} m behind, ${off} m to the side: the bike rolls ${roll} m, nearest ${near.toFixed(2)} ${when}`); } worst = Math.min(worst, near);
}
// the same for people who walk up and down: a loop of 60 m with two rows, the bike rolls back along one of them
const LANES = [.78, 1.42], TURN = .32, arc = Math.PI * TURN, len = 60, L = 2 * len + 2 * arc;
for (const tail of [-1, 1]) for (const oc of [.35, .6, .78, .95, 1.1, 1.25, 1.42, 1.7]) for (let start = 0; start < 12; start += .37) for (const roll of [1, 2.9, 5]) for (const many of [1, 3]) for (const put of tail > 0 ? [34, 53, 55.6, 57.5] : [34, 7, 4.4, 2.5]) {
  n++; const list = Array.from({ length: many }, (_, i) => ({ d: ((put - 14 + start + i * 1.1 + L) % L), e: 0 })).concat({ d: len + arc + (len - put) - 2 + start, e: 0 }), l = { s0: 0, s1: len, len, L, v: 1.1, list }; let bike = put, near = 9, held = false; /* a body at the tail stops the bike */ const from = bike;
  for (let t = 0, c = 0, crowd = 0; t < 9; t += dt) { const rolls = t > 2 && !held && Math.abs(from - bike) < roll; if (rolls) bike += tail * 2.2 * dt; if ((crowd -= dt) <= 0) { crowd = rolls ? .03 : .2; c = t > .2 ? { s: bike + (rolls ? tail * .35 : 0), r: rolls ? 3 : 1.4 } : 0; }
    walkOn(l, t, dt, c ? blocked(l, LANES, arc, c.s, oc, c.r + BODY) : [], c ? { s: c.s, o: oc, lanes: LANES } : null); if (t < 1.8) continue; /* he has just been put there */ for (const w of l.list) { const [u, o] = spotOn(l, LANES, w.d + t * l.v - (w.lag ?? 0)); for (const f of [.6, 0, -.35, -.7]) { const e = Math.hypot(bike - tail * f - u, oc - o) - .26; if (e < .1 && f < 0) held = true; if (e < near) { near = e; when = `at ${t.toFixed(2)} s, ${((u - bike) * tail).toFixed(2)} behind, ${rolls ? 'rolls' : 'stands'}, bike at ${bike.toFixed(1)}`; } } } }
  worstAt[`row ${oc}, from ${put}`] = Math.max(worstAt[`row ${oc}, from ${put}`] ?? 0, -near); if (near < -.02) { bad++; if (bad < 8) console.log(`FAULT somebody who walks, start ${start.toFixed(1)}, tail ${tail}, row ${oc}, from ${put} of ${len}: the bike rolls ${roll} m, nearest ${near.toFixed(2)} ${when}`); } worst = Math.min(worst, near);
}
if (process.argv.includes('--where')) for (const [k, v] of Object.entries(worstAt)) if (v > .02) console.log(k, v.toFixed(2)); console.log(bad ? 'FAULTS' : 'no faults', `${bad} of ${n}, nearest ${worst.toFixed(2)} m, body ${BODY}`); process.exitCode = bad ? 1 : 0;
