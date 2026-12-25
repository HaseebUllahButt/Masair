// How a Honda CD 70 rides. The hand asks for a lean; the lean makes the turn. So the line, the lean and the view always
// agree. Units: metres, seconds, radians. No drawing and no world here: ride.js gives the road, tools/feel.mjs measures it.
//   lean     follows the hand like a mass on a damped spring: quick at town speed, slower when the wheels turn fast
//   turn     yaw rate = g * tan(lean) / speed; at walking speed the bar steers: speed * tan(bar) / wheelbase
//   grip     braking and turning share one circle of grip
//   engine   72 cc, four gears, a dip at each change; weak drum brakes that need a moment to bite
const DEG = Math.PI / 180, G = 9.81;
export const clamp = (x, a, b) => (x < a ? a : x > b ? b : x);
export const lerp = (a, b, t) => a + (b - a) * t;
export const smoothstep = (e0, e1, x) => { const t = clamp((x - e0) / (e1 - e0), 0, 1); return t * t * (3 - 2 * t); };
/** goes toward a value, the same at every frame rate */
export const follow = (x, to, rate, dt) => x + (to - x) * (1 - Math.exp(-rate * dt));

export const B = {
  mass: 158, // 90 kg with fuel, and a light rider
  wheelbase: 1.206, height: 0.92, // axle to axle; the common centre of mass above the road
  rpm: [0, 1098, 743, 531, 392], // engine turns a minute for each m/s, by gear (docs/BIKE.md)
  torque: 5.1, first: 330, // newton metres at best; the clutch slips in the first metres and gives this push at most
  drag: 0.215, roll: 0.017, // half air density x drag area (a rider who sits upright); tyres and chain
  shift: [0, 20 / 3.6, 36 / 3.6, 55 / 3.6, 99], shiftTime: 0.36,
  engineBrake: [0, 1.5, 1.15, 0.85, 0.6], // m/s2 with a closed throttle, by gear
  brake: 4.7, brakeRise: 5, // drums: a long smooth stop, about a quarter of a second to bite
  grip: 0.75,
  lean: 36 * DEG, leanFast: 27 * DEG, // full hand: at town speed, and at 80 km/h
  peg: 34 * DEG, // the footrest begins to scrape
  bar: 32 * DEG, walk: 2.2, ride: 4.4, // the most the bar turns; below walk the bar steers, above ride the lean does
};
const top = B.shift.length - 1;

export function newState() { return { v: 0, lat: 0, latVel: 0, heading: 0, lean: 0, leanV: 0, want: 0, bar: 0, bend: 0, acc: 0, gear: 1, clutch: 0, squeeze: 0, use: 0, slide: 0, scrape: 0, throttleLoad: 0, shake: 0, edgeT: 0, edgeHit: false }; }

/** turns of the engine a minute, for the sound: 1500 when it idles */
export const rpmOf = (gear, v) => clamp(v * B.rpm[gear], 1500, 9500);
/** push of the engine in m/s2 at full throttle. The torque is best in the middle and falls away at the top */
export function pull(v, gear) { const n = Math.max(v * B.rpm[gear], 2600), t = B.torque * clamp(1 - ((n - 5200) / 6400) ** 2 - Math.max(0, n - 7900) / 5200, 0, 1); return Math.min(B.first, t * B.rpm[gear] * 0.10472 * 0.86) / B.mass; }
/** speed: engine, gears, air, slope, brakes. pitch = slope in radians, up is + */
export function drive(st, throttle, brake, pitch, dt, coast = 1) {
  st.clutch = Math.max(0, st.clutch - dt); if (!st.clutch) { if (st.v > (st.hold ? 8600 / B.rpm[st.gear] : B.shift[st.gear]) && st.gear < top) { st.gear++; st.clutch = B.shiftTime; } else if (st.gear > 1 && st.v < B.shift[st.gear - 1] * 0.74) { st.gear--; st.clutch = B.shiftTime * 0.6; } }
  st.squeeze = follow(st.squeeze, brake, brake > st.squeeze ? B.brakeRise : 12, dt); st.throttleLoad = follow(st.throttleLoad, throttle, throttle > st.throttleLoad ? 6 : 10, dt); const open = st.throttleLoad, on = st.clutch ? 0.12 : 1;
  const side = Math.abs(st.v * st.v * st.bend), room = Math.sqrt(Math.max(0.09, 1 - Math.min(0.98, (side / (B.grip * G)) ** 2))) * B.grip * G, stop = Math.min(B.brake * st.squeeze, room);
  let a = pull(st.v, st.gear) * open * on - (B.drag * st.v * st.v) / B.mass - G * Math.sin(pitch); const drag = B.roll * G + B.engineBrake[st.gear] * (1 - open) * on * coast * Math.min(1, st.v / 2.5) + stop;
  const v = st.v + a * dt; st.v = Math.max(0, v - drag * dt); if (st.v < 0.02 && a < drag) st.v = 0; st.acc = follow(st.acc, st.v > 0 ? a - drag : 0, 14, dt); st.use = Math.hypot(side, stop) / (B.grip * G);
}
/** the throttle that just holds speed v on a slope (rad, up is +): for a thumb that sets a speed */
export function cruise(v, pitch = 0) { let g = 1; while (g < top && v > B.shift[g]) g++; const eb = B.engineBrake[g] * Math.min(1, v / 2.5); return clamp((B.drag * v * v / B.mass + B.roll * G + G * Math.sin(pitch) + eb) / (pull(v, g) + eb), 0, 1); }
/** the most lean the hand can ask for at speed v */
export const leanLimit = v => lerp(B.lean, B.leanFast, smoothstep(9, 22, v));
/** lean and turn. hand -1..1 (+ right); add = bend (1 / radius) that the road help asks for */
export function steer(st, hand, dt, add = 0) {
  const v = Math.max(st.v, 0.01), walk = 1 - smoothstep(B.walk, B.ride, v), k0 = Math.tan(hand * B.bar) / B.wheelbase + add, k = clamp(k0, -B.grip * G / (v * v), B.grip * G / (v * v)), byBar = Math.atan(v * v * k / G), byLean = hand * leanLimit(v) + Math.atan(v * v * add / G);
  const lim = Math.atan(B.grip * Math.sqrt(Math.max(0.05, 1 - (Math.min(st.squeeze * B.brake, 5) / (B.grip * G)) ** 2))); st.want = clamp(lerp(byLean, byBar, walk), -lim, lim);
  // a mass on a spring, just under critical damping. The turning wheels hold the bike up: slower to tip in when fast
  const w = lerp(8.4, 4.6, smoothstep(5, 21, v)), z = 0.92; st.leanV += (w * w * (st.want - st.lean) - 2 * z * w * st.leanV) * dt; st.leanV = clamp(st.leanV, -2.6, 2.6); st.lean += st.leanV * dt;
  const kl = G * Math.tan(st.lean) / (v * v); st.bend = lerp(kl, follow(st.bend, k, 9, dt), walk);
  // what the bar does: first a little the other way, then into the turn
  st.bar = follow(st.bar, Math.atan(st.bend * B.wheelbase) - (1 - walk) * clamp(st.leanV * 0.075 + (st.want - st.lean) * 0.05, -0.09, 0.09), 22, dt); st.scrape = Math.max(0, Math.abs(st.lean) - B.peg);
}
