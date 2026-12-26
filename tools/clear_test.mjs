// People who stand on the pavement and a bike that rolls back toward them, stops anywhere and goes on again: nobody may walk through it.
//   node tools/clear_test.mjs
import { stepAside, BODY } from '../src/city/clear.js';
let n = 0, bad = 0, worst = 9; const dt = 1 / 60;
for (const from of [2.5, 3.4, 5]) for (const off of [-.8, -.3, 0, .3, .8]) for (let roll = .5; roll < 9; roll += .5) for (const rank of [0, 3]) {
  n++; const m = { o: 0, v: 0, rank }; let bike = from, near = 9; // the person's own place is 0, the bike comes from +from and rolls toward - ; its tail points to -
  for (let t = 0; t < 14; t += dt) {
    const rolls = t > .9 && from - bike < roll, leaves = t > 9; if (rolls) bike -= 2.2 * dt; if (leaves) bike += (t - 9) * 3 * dt;
    const away = Math.hypot(bike, off) > 7 && leaves, c = away || t < .3 ? null : { x: bike - (rolls ? 1.2 : 0), z: off, r: rolls ? 2.3 : 1.4 };
    const o = stepAside(m, 0, 0, c, 1, 0, dt); for (const f of [.6, 0, -.35, -.7]) near = Math.min(near, Math.hypot(bike + f - o, off) - .26);
  }
  if (near < 0) { bad++; if (bad < 4) console.log(`FAULT someone ${from} m behind, ${off} m to the side: the bike rolls ${roll} m, nearest ${near.toFixed(2)}`); } worst = Math.min(worst, near);
}
console.log(bad ? 'FAULTS' : 'no faults', `${bad} of ${n}, nearest ${worst.toFixed(2)} m, body ${BODY}`); process.exitCode = bad ? 1 : 0;
