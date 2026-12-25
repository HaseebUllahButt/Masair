// The stop at Bank Road. Slow down on the far left just before the open gate: the bike rolls in by itself and stands, and
// the view settles on the lit street. Any key rides on. It works like the lake stops (src/look/lake/visit.js), but loads nothing.
import * as THREE from 'three';
import { BANK } from './parts.js';
export const STOP = { id: 'bank', name: 'Bank Road, Saddar', ur: 'بینک روڈ، صدر', bay: 316, reach: 17,
  lane: [[2.9, -9], [3.5, -4.6], [6, -1], [10, 1.2], [14, 2], [20, 1.8], [27, .7]], // [along the street, to its right], in metres from Murree Road
  eye: [29, -.6, 1.78], look: [1.5, 1.6] }; // look = degrees to the right of the street, degrees up
const ease = t => { t = Math.min(1, Math.max(0, t)); return t * t * t * (t * (t * 6 - 15) + 10); }, wrap = a => a - 2 * Math.PI * Math.round(a / (2 * Math.PI)), RAD = Math.PI / 180;
const place = (along, side) => [BANK.x + BANK.fx * along - BANK.fz * side, BANK.z + BANK.fz * along + BANK.fx * side];

/** a smooth line through points [x, z], read by distance */
class Way {
  constructor(points) { const c = new THREE.CatmullRomCurve3(points.map(p => new THREE.Vector3(p[0], 0, p[1])), false, 'centripetal'); this.p = c.getSpacedPoints(80); this.len = c.getLength(); }
  at(d, o) { const f = Math.min(1, Math.max(0, d / this.len)) * 80, i = Math.min(79, Math.floor(f)); return o.lerpVectors(this.p[i], this.p[i + 1], f - i); }
}

export async function createBankStop(ctx, { ride, route, rig }) {
  const S = STOP, lane = S.lane.map(p => place(...p)), floor = (x, z) => ctx.terrain.height(x, z) + .06, [ex, ez] = place(S.eye[0], S.eye[1]), eyeAt = new THREE.Vector3(ex, floor(ex, ez) + S.eye[2], ez), home = new THREE.Vector3(...[BANK.x, 0, BANK.z]);
  const yaw = -(BANK.heading + S.look[0]) * RAD, a = new THREE.Vector3(), b = new THREE.Vector3(), q = new THREE.Quaternion(), e = new THREE.Euler(0, 0, 0, 'YXZ'), look = new THREE.Vector3(Math.sin(-yaw), 0, -Math.cos(yaw)), update = ride.update.bind(ride);
  let now = null, phase = null, T = 0, mix = 0, cool = 0, left = false;
  /** puts the bike on the lane, d metres down */
  function seat(d) { now.d = d; now.way.at(d, a); now.way.at(Math.min(now.way.len, d + 1.6), b); if (d > now.way.len - 1.7) { now.way.at(d - 1.6, b); b.set(2 * a.x - b.x, 0, 2 * a.z - b.z); }
    const h = Math.atan2(b.z - a.z, b.x - a.x), t = wrap(h - ride.heading), ground = floor(a.x, a.z); now.y += (ground - now.y) * Math.min(1, .02 + d * .01); ride.pos.set(a.x, now.y, a.z); ride.heading += now.jump ? t : t * .1; now.jump = false; ride.pitch = 0; ride.cornerLean += (Math.max(-.3, Math.min(.3, t * 2.2 * Math.min(1, ride.v / 5))) - ride.cornerLean) * .05; ride.st.lean *= .95; ride.wheelAngle += ride.v / 120 / .305; }
  ride.update = (dt, input) => { if (!now) return update(dt, input); ride.steer = 0; ride.brake = phase === 'down' ? .1 : .3; ride.throttle = phase === 'down' && ride.v < now.want ? .2 : 0; if (phase !== 'down') { ride.v = 0; return; }
    const rest = now.way.len - now.d; now.want = Math.min(4.6, Math.sqrt(2 * 1.1 * Math.max(0, rest)) + .25); ride.v += Math.max(-4 * dt, Math.min(2 * dt, now.want - ride.v)); seat(now.d + ride.v * dt); if (rest < .25) { ride.v = 0; phase = 'rest'; T = 0; } };
  function begin() { const x = ride.pos.x, z = ride.pos.z, fx = Math.cos(ride.heading), fz = Math.sin(ride.heading), ahead = lane.filter(p => (p[0] - x) * fx + (p[1] - z) * fz > 3.5 || (p[0] - home.x) * BANK.fx + (p[1] - home.z) * BANK.fz > 5); now = { way: new Way([[x, z], ...ahead]), d: 0, y: ride.pos.y, want: 4.6, back: { s: ride.s, lat: ride.lat } }; phase = 'down'; T = mix = 0; }
  function stop() { if (!now) return; now = phase = null; mix = 0; cool = 9; left = true; if (ctx.city) ctx.city.look = null; }
  function onward() { if (!now || phase !== 'rest') return; const go = () => { if (!now) return; const p = now.back; stop(); ride.go(p.s, p.lat); ride.v = 3; rig.sync(true); }; if (ctx.hud.fade(go) === false) return; phase = 'leave'; T = 0; ctx.hud.hide(); }
  if (typeof addEventListener !== 'undefined') { addEventListener('keydown', k => { if (!k.repeat && phase === 'rest' && T > 1.2 && !/Escape|KeyP|KeyN|KeyM|Shift|Control|Alt|Meta|Print/.test(k.code)) onward(); }); addEventListener('pointerdown', k => { if (phase === 'rest' && T > 1.2 && k.target?.id !== 'pauseBtn') onward(); }); }
  const api = { get at() { return now && S; }, get resting() { return phase === 'rest'; }, get mix() { return mix; }, onward, stop,
    /** tests and pictures: roll in now, or (still) stand there at once */
    go(still) { stop(); ride.go(route.toLoop('north', S.bay), -route.north.at(S.bay, {}).w / 2 + 1.6); ride.v = still ? 0 : 3; begin(); if (still) { now.y = floor(...lane.at(-1)); now.jump = true; seat(now.way.len); phase = 'rest'; T = 60; mix = 1; } },
    update(dt, playing) {
      cool -= dt; if (left && home.distanceToSquared(a.set(ride.pos.x, 0, ride.pos.z)) > 3600) left = false;
      if (!now) { if (!playing || cool > 0 || left || ctx.lake?.visit.at) return; if (Math.abs(ride.pos.x - home.x) > 60 || Math.abs(ride.pos.z - home.z) > 60) return; const o = route.side(ride.s); if (o.dir === 'north' && Math.abs(o.s - S.bay) < S.reach && ride.lat < -ride.road.w / 2 + 3.6 && ride.v < 5 && ride.throttle < .1) begin(); return; }
      T += dt; if (playing && phase === 'rest' && T > 1.4 && !now.said) { now.said = true; ctx.hud?.name?.(S.name, S.ur, 7); }
      if (phase === 'rest') mix = Math.min(1, mix + dt / 3.6); const k = ease(mix); if (ctx.city) ctx.city.look = look; if (k <= 0) return; const cam = ctx.camera, t = ctx.uniforms.time.value;
      e.set((S.look[1] + Math.sin(t * .13) * .4) * RAD, yaw - Math.sin(t * .07) * 1.8 * RAD, 0); q.copy(cam.quaternion).slerp(e2.setFromEuler(e), k); a.copy(eyeAt); a.y += Math.sin(t * .9) * .006; cam.position.lerp(a, k); cam.quaternion.copy(q); cam.fov += (62 - cam.fov) * k; if (cam.aspect < 1.2) cam.fov = Math.min(86, 62 * (1.2 / cam.aspect) ** .45); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    } };
  const e2 = new THREE.Quaternion(); return ctx.bankStop = api;
}
