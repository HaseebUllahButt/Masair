// The handling of the Godot game (Masair, branch r6-polish, scripts/motorcycle.gd), ported 1:1.
// The owner liked how that bike rode, so the maths and the numbers are kept as they were. Pure JS,
// no three.js and no world queries: ride.js feeds it the road, tools/ride.mjs tests it.
//
// The model (from the Godot comments): steering sets a *lean target*. The bike takes time to fall into
// the lean (a rate limit, quicker on the way out), the lean makes sideways acceleration, and the
// sideways velocity carries and has to be caught. The road's own curve pushes you out a little
// (corner_load) so you hold a lean through a bend. A soft force near the edge, then the tyres catch
// on the edge and bleed speed. Heading is the direction of travel, slewed at 2.4 rad/s.
//
// Units are the same as Godot (metres, m/s, radians). Only the top speed is ours: this is a 125cc
// street bike that runs out of breath at 130 km/h, not a 200 km/h cafe racer.

const DEG = Math.PI / 180;

export const H = {
  // longitudinal (Godot: motorcycle.gd + bike_catalog "MESA 400", the default bike)
  topSpeed: 38.6, // the drag holds it at 36 m/s, 130 km/h. Godot: 55.5556 (200 km/h)
  engineAccel: 8.5, // Godot: 12, a 400 cc bike. Gentler suits a 125 and a calm street
  brakeAccel: 16.0,
  engineBrake: 3.2,
  rollDrag: 0.03,
  gradeFactor: 0.75, // hills cost and pay back: a -= 9.81 * sin(pitch) * 0.75
  // lateral
  maxLean: 33 * DEG,
  leanInRate: 210 * DEG, // rad/s
  leanOutRate: 255 * DEG,
  highSpeedLeanRate: 0.60, // share of the lean rate left at speed, smoothstep(20, 48, v)
  flickGain: 180 * DEG, // a bar flick tips faster: rate += min(|d steer| * 180, 140) deg/s
  flickMax: 140 * DEG,
  flickWindow: 1 / 60, // Godot ran physics at 60 Hz: the flick bonus lasted exactly one of its ticks
  leanGrip: 40.0, // lateral accel per unit tan(lean)
  cornerLoad: 0.40, // share of the corner's centrifugal load you hold with lean
  gripDamp: 2.45,
  maxLatSpeed: 13.4,
  steerAuthoritySpeed: 7.5,
  maxHeading: 38 * DEG,
  headingRate: 2.4, // rad/s
  headingMinSpeed: 9.0,
  // road edge
  halfWidth: 0.42,
  roadEdgeMargin: 0.38,
  edgeRecoveryZone: 1.2,
  edgeRecoveryForce: 28.0,
  edgeSpeedBleed: 20.0,
};

export const clamp = (x, a, b) => (x < a ? a : x > b ? b : x);
export const lerp = (a, b, t) => a + (b - a) * t;
export const moveToward = (x, to, d) => (Math.abs(to - x) <= d ? to : x + Math.sign(to - x) * d);
export const smoothstep = (e0, e1, x) => { const t = clamp((x - e0) / (e1 - e0), 0, 1); return t * t * (3 - 2 * t); };
/** Godot lerp(a, b, 1 - exp(-rate * dt)): frame-rate independent exponential follow. */
export const follow = (x, to, rate, dt) => x + (to - x) * (1 - Math.exp(-rate * dt));

export function newState() {
  return { v: 0, lat: 0, latVel: 0, lean: 0, heading: 0, prevSteer: 0, flickT: 0, flickRate: 0, throttleLoad: 0, shake: 0, edgeT: 0, edgeHit: false };
}

/** Godot _drive(): speed from throttle, brake, drag and grade. pitch = road pitch (rad, + uphill). */
export function drive(st, throttle, brake, pitch, dt, h = H) {
  let a = 0;
  if (throttle > 0) a += h.engineAccel * throttle * Math.max(1 - (st.v / h.topSpeed) ** 2, 0);
  else a -= h.engineBrake;
  a -= h.brakeAccel * brake;
  a -= h.rollDrag * st.v;
  a -= 9.81 * Math.sin(pitch) * h.gradeFactor;
  st.v = clamp(st.v + a * dt, 0, h.topSpeed);
  st.throttleLoad = throttle;
}

/**
 * Godot _steer(): lean, sideways force, edge. steer -1..1 (+ right), k = road curvature (+ = bending right),
 * left/right = the rideable surface's edges in lateral metres (left negative).
 */
export function steer(st, steerIn, brake, k, left, right, dt, h = H) {
  const authority = clamp(st.v / h.steerAuthoritySpeed, 0, 1);
  const target = steerIn * h.maxLean * authority;
  let rate = Math.abs(target) > Math.abs(st.lean) ? h.leanInRate : h.leanOutRate;
  rate *= lerp(1, h.highSpeedLeanRate, smoothstep(20, 48, st.v));
  // the flick: Godot added the bonus for one 60 Hz tick after the input changed; keep the same duration
  const dSteer = steerIn - st.prevSteer; st.prevSteer = steerIn;
  if (dSteer !== 0) { st.flickRate = Math.min(Math.abs(dSteer) * h.flickGain, h.flickMax); st.flickT = h.flickWindow; }
  if (st.flickT > 0) { const share = Math.min(dt, st.flickT) / dt; rate += st.flickRate * share; st.flickT -= dt; }
  st.lean = moveToward(st.lean, target, rate * dt);

  // lean makes side force; the road's curve throws you the other way
  let aLat = h.leanGrip * Math.tan(st.lean);
  aLat -= k * st.v * st.v * h.cornerLoad;
  // shut the throttle and the bike tucks in; feed it and it runs a little wide
  const driveLoad = st.throttleLoad - brake;
  aLat *= lerp(1.10, 0.88, clamp(driveLoad * 0.5 + 0.5, 0, 1));
  // soft edge force: a readable warning before the edge
  const safeL = left + h.halfWidth + h.roadEdgeMargin, safeR = right - h.halfWidth - h.roadEdgeMargin, z = h.edgeRecoveryZone;
  let edgeT = 0;
  if (st.lat < safeL + z) { edgeT = clamp((safeL + z - st.lat) / Math.max(z, 0.01), 0, 1); aLat += h.edgeRecoveryForce * edgeT * edgeT; }
  else if (st.lat > safeR - z) { edgeT = clamp((st.lat - safeR + z) / Math.max(z, 0.01), 0, 1); aLat -= h.edgeRecoveryForce * edgeT * edgeT; }
  st.edgeT = edgeT;
  st.latVel += aLat * dt;
  st.latVel *= Math.exp(-h.gripDamp * dt);
  const cap = latSpeedLimit(st.v, h);
  st.latVel = clamp(st.latVel, -cap, cap);
  st.lat += st.latVel * dt;
  st.edgeHit = false;
  if (st.lat < safeL || st.lat > safeR) {
    // no off-road state: the edge catches the tyres and bleeds speed
    st.lat = clamp(st.lat, safeL, safeR);
    st.latVel = 0;
    st.v = Math.max(st.v - h.edgeSpeedBleed * dt, 0);
    st.shake = Math.max(st.shake, 0.35);
    st.edgeHit = true;
  }
}

/** A bike moves sideways by pointing across the road, so sideways speed <= forward speed * tan(heading limit). */
export function latSpeedLimit(v, h = H) { return Math.min(h.maxLatSpeed, Math.max(v, 2.5) * Math.tan(h.maxHeading)); }

/** Godot: heading slews toward the direction of travel. surfaceLatVel is 0 on the main road. */
export function heading(st, dt, h = H) {
  const want = clamp(Math.atan2(st.latVel, Math.max(st.v, h.headingMinSpeed)), -h.maxHeading, h.maxHeading);
  st.heading = moveToward(st.heading, want, dt * h.headingRate);
}

/** One Godot physics tick, in its order: drive, steer, (caller advances along the road), heading. */
export function tick(st, input, road, dt, h = H) {
  st.shake = Math.max(0, st.shake - dt * 2.5);
  drive(st, input.throttle, input.brake, road.pitch, dt, h);
  steer(st, input.steer, input.brake, road.k, road.left, road.right, dt, h);
  heading(st, dt, h);
}

// ---- presentation numbers from the same Godot files (used by camera.js) ----
export const VIEW = {
  HEAD_UPRIGHT: 0.56, // how much more upright the head stays than the frame
  VISUAL_LEAN: 0.72, // how much of the lean the drawn bike takes
  lookIntoLean: 0.18, // the eyes go a little toward the exit: look yaw = lean * 0.18
  lookRate: 7, // follow rates (1/s) for lerp(x, t, 1 - exp(-rate * dt))
  pitchRate: 9,
  rollRate: 6, // slower than the rest: the neck settles into a corner rather than snapping
  fovRate: 4,
  roadPitchCounter: 0.2, // the head keeps 20% of the road's pitch out of the view
  fovBase: 76, fovSpeed: 9, // vertical degrees; 76 at rest, +9 at top speed
  bobBase: 6, bobPerSpeed: 0.5, bobAmp: 0.006, // bob phase rate and height (m) * (0.3 + v/top)
  shakeAmp: 0.12,
  barMax: 11 * DEG, barLean: 0.15, barRate: 12, // bars: steer * 11 deg + lean * 0.15, rate 12
  revsRate: 6,
};
