// Does a finger go through the grip or the lever? Every step from resting to a fully pulled lever, on numbers.   node tools/models/hands_check.mjs
import { FINGERS, GRIP, LEVER, POSES, chain, leverAt, mixed, thick } from '../../src/models/hands.js';
let worst = [9, ''], gap = 0, bad = 0;
for (let u = 0; u <= 100; u++) { const use = u / 100, { pull } = mixed(0, use);
  FINGERS.forEach((f, i) => { const p = chain(f, i < 2 ? mixed(i, use).angles : POSES.HOLD[i]), [lx, ly] = leverAt(f.at[0], pull); let grip = 9, lever = 9;
    for (let k = 0; k < 3; k++) for (let j = 0; j <= 20; j++) { const t = j / 20, x = p[k][1] + (p[k + 1][1] - p[k][1]) * t, y = p[k][2] + (p[k + 1][2] - p[k][2]) * t, r = thick(f, k + t); grip = Math.min(grip, Math.hypot(x, y) - r - GRIP.r); lever = Math.min(lever, Math.hypot(x - lx, y - ly) - r - LEVER.r); }
    const m = Math.min(grip, lever), say = `finger ${i + 1}, use ${use}: ${(grip * 1000).toFixed(1)} mm from the grip, ${(lever * 1000).toFixed(1)} mm from the lever`; if (m < worst[0]) worst = [m, say]; if (m < -0.0025) { bad++; console.log('FAULT', say); } if (u === 0) { gap = Math.max(gap, grip); console.log(say); } if (u === 100 && i < 2) { console.log(say); if (lever > 0.003) { bad++; console.log('FAULT the finger does not hold the lever'); } } }); }
console.log('deepest:', worst[1], '| widest gap at rest', (gap * 1000).toFixed(1), 'mm'); console.log(bad ? 'FAULTS ' + bad : 'no faults'); process.exitCode = bad ? 1 : 0;
