// The thumb logic of src/ui/thumbs.js with the real handling, without a browser: node tools/ui/thumbs.mjs
import { Thumbs, T } from '../../src/ui/thumbs.js';
import { Look } from '../../src/ui/look.js';
import { newState, drive } from '../../src/ride/handling.js';
let bad = 0; const ok = (name, yes, note = '') => { if (!yes) bad++; console.log(yes ? 'ok   ' : 'FAULT', name, note); };
const W = 844, DT = 1 / 60; let th, st, now;
const fresh = (v = 0) => { th = new Thumbs(); st = newState(); st.v = v; th.v = v; now = 0; };
const run = s => { for (let i = 0; i < Math.round(s / DT); i++) { th.read(DT, st.v, 0, !!th.wheelie); drive(st, th.throttle, th.brake, 0, DT); now += DT * 1000; } };
/** a slide in 60 small moves a second while the bike runs */
const slide = (id, x0, y0, x1, y1, s) => { const n = Math.max(1, Math.round(s / DT)); for (let i = 1; i <= n; i++) { th.move(id, x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n, now); run(DT); } };

fresh(); th.down(1, 200, 200, 0, W); th.move(1, 200 + T.reach, 200, 9); ok('full steer right', th.steer === 1);
th.move(1, 420, 200, 9); th.move(1, 420 - T.reach, 200, 9); ok('steer follows a long slide', Math.abs(th.steer) < 1e-9); th.move(1, 700, 200, 9); ok('sliding over the middle still steers', th.steer === 1 && !th.right); th.up(1); ok('let go: straight', th.steer === 0);
th.down(1, 20, 200, 0, W); th.move(1, 0, 200, 9); ok('near the edge there is still some left', th.steer < -0.4, th.steer.toFixed(2));

fresh(15); th.down(2, 600, 200, 0, W); run(3); ok('landing keeps the speed', Math.abs(st.v - 15) < 0.4, st.v.toFixed(1));
th.up(2); fresh(8); th.down(2, 600, 200, 0, W); slide(2, 600, 200, 600, 160, 0.3); run(16); const a = st.v; run(3); ok('up 40 px, hold: 8 m/s faster and steady', a > 15.2 && a < 16.6 && Math.abs(st.v - a) < 0.3, a.toFixed(1)); /* a CD 70 needs its time */
slide(2, 600, 160, 600, 130, 0.2); th.up(2); const b = st.v; run(1); ok('let go: rolls off softly', st.v < b && b - st.v < 4.5, `${b.toFixed(1)} -> ${st.v.toFixed(1)} in 1 s`);
fresh(10); th.down(2, 600, 300, 0, W); slide(2, 600, 300, 600, 150, 0.2); const c = st.v; slide(2, 600, 150, 600, 180, 0.2); run(0.4); ok('a small pull down slows at once, also while gathering speed', st.v < c && st.v > c - 9, `${c.toFixed(1)} -> ${st.v.toFixed(1)}`);
fresh(17); th.down(2, 600, 150, 0, W); slide(2, 600, 150, 600, 230, 0.2); let t = 0; while (st.v > 0.05 && t < 9) { run(DT); t += DT; } ok('a firm pull stops from 61 km/h', t < 4.3, t.toFixed(1) + ' s'); run(1.5); ok('the brake stays full', th.brake === 1); ok('and the bike stays still under the thumb', st.v < 0.05);
fresh(0); th.down(2, 600, 200, 0, W); run(0.3); ok('a short touch does not set off', st.v < 0.01); run(3); ok('a still press on a standing bike sets off gently', st.v > 4 && st.v < 5.6, st.v.toFixed(1));
fresh(12); th.down(2, 600, 200, 0, W); slide(2, 600, 200, 600, 235, 0.12); slide(2, 600, 235, 600, 185, 0.12); ok('quick down and up: wheelie', th.wheelie === 1, st.v.toFixed(1)); run(1); ok('it holds, half throttle', th.wheelie === 1 && Math.abs(th.throttle - .5) < .05, th.throttle.toFixed(2)); slide(2, 600, 185, 600, 173, .1); ok('12 px up: a little more', Math.abs(th.throttle - .6) < .05); slide(2, 600, 173, 600, 215, 0.1); ok('30 px down: a quarter', th.wheelie && Math.abs(th.throttle - .25) < .05, th.throttle.toFixed(2)); slide(2, 600, 215, 600, 275, 0.1); ok('far down ends it and slows', !th.wheelie && th.throttle === 0);
fresh(12); th.down(2, 600, 200, 0, W); slide(2, 600, 200, 600, 235, 0.5); slide(2, 600, 235, 600, 185, 0.4); ok('a slow down and up is no wheelie', !th.wheelie);
fresh(12); th.down(2, 600, 200, 0, W); slide(2, 600, 200, 600, 120, 0.15); ok('a fast start is no wheelie', !th.wheelie);
fresh(12); th.down(1, 200, 200, 0, W); th.down(2, 600, 200, 0, W); th.move(1, 240, 200, 9); slide(2, 600, 200, 600, 160, 0.2); ok('two thumbs at once', th.steer > 0.3 && th.throttle > 0.3); th.up(2); ok('one lets go, the other steers on', th.steer > 0.3 && !th.right); th.reset(); ok('reset drops both', !th.left && !th.steer);

// looking with the right thumb: the same finger goes to both, as in src/ride/input.js
let eye; const land = v => { fresh(v); eye = new Look(); th.down(2, 600, 250, 0, W); eye.down(2, 600, 250, W); }, go = (x0, y0, x1, y1, s) => { const n = Math.max(1, Math.round(s / DT)); for (let i = 1; i <= n; i++) { const x = x0 + (x1 - x0) * i / n, y = y0 + (y1 - y0) * i / n + Math.sin(i) * 2; th.move(2, x, eye.move(2, x, y, th), now); run(DT); } }, wish = () => eye.read(null)[0];
land(12); go(600, 250, 510, 250, .25); ok('90 px to the left: a full look left', wish() < -.95, wish().toFixed(2)); run(1.5); ok('the speed stays', Math.abs(st.v - 12) < .5, st.v.toFixed(1)); go(510, 250, 600, 250, .25); ok('back in the middle: the road ahead', wish() === 0); go(600, 250, 690, 250, .25); ok('and to the right', wish() > .95);
land(12); go(600, 250, 510, 268, .3); run(1); ok('a look that sinks 18 px does not brake', wish() < -.9 && Math.abs(st.v - 12) < .6, st.v.toFixed(1)); const v0 = st.v; go(510, 268, 510, 330, .2); run(.6); ok('a clear pull down brakes, still looking', st.v < v0 - 2 && wish() < -.9, st.v.toFixed(1));
land(8); go(600, 250, 640, 130, .3); ok('a thumb that goes up in a bow does not look', wish() === 0 && th.right.want > 20, wish()); land(8); go(600, 250, 660, 190, .3); ok('a slide at 45 degrees does not look', wish() === 0);
land(12); go(600, 250, 620, 250, .15); ok('20 px is inside the dead zone', wish() === 0);
land(12); go(600, 250, 585, 285, .1); go(585, 285, 605, 235, .12); ok('the wheelie pull still works, no look', th.wheelie === 1 && wish() === 0); go(605, 235, 520, 235, .2); ok('no look while the wheel is up', wish() === 0 && th.wheelie === 1);
land(12); go(600, 250, 510, 250, .1); go(510, 250, 600, 250, .1); go(600, 250, 510, 250, .1); ok('fast looks to and fro are no wheelie', !th.wheelie); land(0); go(600, 250, 510, 250, .3); run(2); ok('looking from a standing bike does not set off', st.v < .05 && wish() < -.9, st.v.toFixed(1)); eye.up(2); ok('let go: the road ahead', wish() === 0);
process.exitCode = bad ? 1 : 0;
