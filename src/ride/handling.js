// How the bike rides: quick and simple, like the old game (Masair) and like other bike games. One law for everything: the
// hand tips the bike, the tip pushes it to that side, and without a hand it stands up and runs straight along the road.
// Lean and line come from the same number, so they always agree. Along the road, across it and round: the same steering.
// Units: metres, seconds, radians. No drawing and no world here: ride.js gives the road, tools/feel.mjs measures it.
const DEG = Math.PI / 180, G = 9.81;
export const clamp = (x, a, b) => (x < a ? a : x > b ? b : x);
export const lerp = (a, b, t) => a + (b - a) * t;
export const smoothstep = (e0, e1, x) => { const t = clamp((x - e0) / (e1 - e0), 0, 1); return t * t * (3 - 2 * t); };
/** goes toward a value, the same at every frame rate */
export const follow = (x, to, rate, dt) => x + (to - x) * (1 - Math.exp(-rate * dt));

/** THE FEEL. Change a number here and ride. In brackets: the old game */
export const FEEL = {
  // steering
  lean: 33 * DEG, leanFast: 28 * DEG, // full lean in town and at 80 km/h (33)
  tip: 11, tipFast: 8.5, // how quick the lean is, in town and at 80 km/h: it starts softly and ends softly, with no hard stop. 10 = most of the lean in 0.35 s
  key: 7, // how fast a key counts, in full hands a second
  push: 19, // sideways push for the lean, m/s2 (a real bike 9.8, the old game 40)
  hold: 1.9, still: 2.3, ease: 9, // how fast it runs straight again: with a hand on the bar, and without; and how softly that begins
  over: 0.45, // it leans to the other side while it comes straight, as a real bike does: this part of the true lean
  most: 35 * DEG, // the most it points across the road at speed (38)
  bend: 0.4, // the part of a bend that is left for the rider (0.40)
  edge: 15, gap: 0.35, // the edge of the road holds the bike: how hard it slows the way to the kerb, m/s2, and the metres it keeps (28)
  // turning round: hold the steering at low speed
  round: [7.5, 10.5], circle: 2.35, pace: 4.6, // m/s where it fades; the smallest radius; the speed in the turn
  // engine and brakes
  go: 4.4, top: 21.9, coast: 1.7, slope: 0.75, // m/s2 at full throttle, m/s, m/s2 with a closed throttle, part of a hill that is felt
  shift: 0.13, cut: 0.3, punch: 0.4, // a gear change: seconds, what is left of the push, and the extra push after it
  brake: 10.4, bite: 16, // m/s2, and how fast it comes
};
export const B = {
  wheelbase: 1.206, height: 0.92, // axle to axle; the common centre of mass above the road
  rpm: [0, 1098, 743, 531, 392], // engine turns a minute for each m/s, by gear (docs/BIKE.md)
  shift: [0, 20 / 3.6, 36 / 3.6, 55 / 3.6, 99],
  peg: 32 * DEG, bar: 28 * DEG, // the footrest begins to scrape; the most the bar turns
};
const top = B.shift.length - 1;

export function newState() { return { v: 0, lat: 0, latVel: 0, heading: 0, lean: 0, leanV: 0, tip: 0, tipV: 0, back: 0, over: 0, held: 0, free: 0, auto: 0, bar: 0, bend: 0, acc: 0, gear: 1, clutch: 0, after: 0, squeeze: 0, use: 0, slide: 0, circle: FEEL.circle, pace: FEEL.pace, wait: 0, pivot: 0, scrape: 0, throttleLoad: 0, shake: 0, edgeT: 0, edgeHit: false }; }

/** turns of the engine a minute, for the sound: 1500 when it idles */
export const rpmOf = (gear, v) => clamp(v * B.rpm[gear], 1500, 9500);
/** push of the engine in m/s2 at full throttle: strong at once, and it falls away toward the top speed */
export const pull = v => FEEL.go * Math.max(0, 1 - (v / FEEL.top) ** 2);
/** speed: engine, gears, slope, brakes. pitch = slope in radians, up is + */
export function drive(st, throttle, brake, pitch, dt) {
  st.clutch = Math.max(0, st.clutch - dt); st.after = Math.max(0, st.after - dt); if (!st.clutch) { if (st.v > (st.hold ? 8600 / B.rpm[st.gear] : B.shift[st.gear]) && st.gear < top) { st.gear++; st.clutch = FEEL.shift; st.after = FEEL.shift + 0.3; } else if (st.gear > 1 && st.v < B.shift[st.gear - 1] * 0.8) { st.gear--; st.clutch = FEEL.shift; } }
  st.squeeze = follow(st.squeeze, brake, FEEL.bite, dt); st.throttleLoad = follow(st.throttleLoad, throttle, 22, dt); const open = st.throttleLoad, gear = st.clutch ? FEEL.cut : 1 + FEEL.punch * st.after / 0.3;
  const a = pull(st.v) * open * gear - G * Math.sin(pitch) * FEEL.slope, drag = FEEL.coast * (1 - open) * Math.min(1, st.v / 2) + FEEL.brake * st.squeeze, v = st.v + a * dt;
  st.v = clamp(v - drag * dt, 0, FEEL.top + 0.4); if (st.v < 0.02 && a < drag) st.v = 0; st.acc = follow(st.acc, st.v > 0 ? a - drag : 0, 26, dt); st.use = st.squeeze;
}
/** the throttle that just holds speed v on a slope (rad, up is +): for a thumb that sets a speed */
export function cruise(v, pitch = 0) { const eb = FEEL.coast * Math.min(1, v / 2); return clamp((eb + G * Math.sin(pitch) * FEEL.slope) / (pull(v) + eb), 0, 1); }
export const leanLimit = v => lerp(FEEL.lean, FEEL.leanFast, smoothstep(9, 22, v));
/** how fast a tip of the bike (-1 to 1) turns it, radians a second */
const yaw = (tip, v, circle = FEEL.circle) => { const t = Math.abs(tip); return Math.sign(tip) * Math.min(FEEL.push * Math.tan(t * leanLimit(v)) / Math.max(v, 0.5), t * v / circle); };
/** the hand that turns the bike with w radians a second, on top of what it does by itself (st.auto) */
export const handFor = (w, v) => { const t = Math.abs(w), u = Math.max(v, 0.5); return Math.sign(w) * clamp(Math.max(Math.atan(t * u / FEEL.push) / leanLimit(v), t * FEEL.circle / u), 0, 1); };
/** hand -1..1 (+ right). off = angle to the road, k = bend of the road (1 / radius), left and right = metres to the kerbs, on = 0..1 how much there is a road */
export function steer(st, hand, dt, off = 0, k = 0, left = 99, right = 99, on = 1) {
  const v = st.v, h = Math.abs(hand), was = st.lean;
  // the tip follows the hand like a heavy thing on a soft spring: no jump in its speed, no swing past the hand, the same at every frame rate
  { const q = lerp(FEEL.tip, FEEL.tipFast, smoothstep(8, 21, v)), x = st.tip - hand, n = st.tipV + q * x, e = Math.exp(-q * dt); st.tip = hand + (x + n * dt) * e; st.tipV = (st.tipV - q * n * dt) * e; if (Math.abs(st.tip - hand) < 1e-4 && Math.abs(st.tipV) < 1e-3) { st.tip = hand; st.tipV = 0; } }
  st.lean = (st.tip * leanLimit(v) + st.over) * clamp(v / 4.5, 0, 1); st.leanV = (st.lean - was) / dt;
  // held at low speed, the pull back to the road fades away: the same steering then takes the bike round
  st.held = h > 0.55 ? Math.min(1, st.held + dt / 0.5) : Math.max(0, st.held - dt / 0.4); st.free = smoothstep(0.35, 1, st.held) * (1 - smoothstep(FEEL.round[0], FEEL.round[1], v)) * (1 - smoothstep(st.pace + 0.8, st.pace + 2.4, v)) * (1 - st.wait);
  const back = on * (1 - st.free), u = Math.max(v, 0.5), lim = Math.max(v / st.circle, st.pivot * st.free);
  const free = 1 - smoothstep(0.05, 0.5, h); st.back = follow(st.back, -back * lerp(FEEL.hold, FEEL.still, free) * clamp(off, -0.9, 0.9), FEEL.ease, dt);
  st.over = follow(st.over, FEEL.over * free * Math.atan(clamp(st.back, -lim, lim) * v / FEEL.push), FEEL.ease, dt);
  st.auto = clamp(back * k * v * (1 - FEEL.bend * Math.min(1, h * 4 + 0.15)) + st.back, -lim, lim);
  let w = yaw(st.tip, v, st.circle); if (st.pivot && st.free && Math.abs(w) < st.pivot * st.free * h) w = st.pivot * st.free * hand; // the foot is down and the bike comes round on it
  if (w * off > 0) w *= 1 - back * smoothstep(0.55 * FEEL.most, FEEL.most, Math.abs(off)); w = clamp(w + st.auto, -lim, lim);
  // the kerb comes near: the bike may point to it only as much as it can still turn away
  const side = Math.sign(off), room = (side < 0 ? left : right) - FEEL.gap, may = Math.atan(Math.sqrt(2 * FEEL.edge * Math.max(0, room)) / u) - (room < 0 ? 0.03 : 0), near = back * smoothstep(3, 6, v); if (near && side) w = side * Math.min(side * w, lerp(side * w, clamp((may - Math.abs(off)) * 9 - FEEL.edge / u * (room > 0 ? 1 : 0), -lim, lim), near)); st.bend = v > 0.05 ? w / v : 0;
  st.bar = follow(st.bar, hand * lerp(B.bar, 0.12, smoothstep(1, 9, v)), 26, dt); st.scrape = Math.max(0, Math.abs(st.lean) - B.peg);
}
