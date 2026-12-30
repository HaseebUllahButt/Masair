// A stop at the lake. Slow down in the lay-by: the bike rolls down the small lane by itself, stands, and the view
// settles over the water. Any key rides on.
import * as THREE from 'three';
const ease = t => { t = Math.min(1, Math.max(0, t)); return t * t * t * (t * (t * 6 - 15) + 10); }, DOWN = 8.8, wrap = a => a - 2 * Math.PI * Math.round(a / (2 * Math.PI));

class Track {
  constructor(p) { this.p = p; this.s = [0]; for (let i = 1; i < p.length; i++) this.s.push(this.s[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][2] - p[i - 1][2])); this.len = this.s[this.s.length - 1]; }
  at(d, o = {}) { d = Math.min(this.len, Math.max(0, d)); let i = 0; while (i < this.p.length - 2 && this.s[i + 1] < d) i++; const a = this.p[i], b = this.p[i + 1], f = (d - this.s[i]) / Math.max(1e-6, this.s[i + 1] - this.s[i]); o.x = a[0] + (b[0] - a[0]) * f; o.y = a[1] + (b[1] - a[1]) * f; o.z = a[2] + (b[2] - a[2]) * f; return o; }
}

export function createVisit(ctx, { ride, route, rig, stops, surface }) {
  let now = null, phase = null, T = 0, mix = 0, left = null, cool = 0, stillness = 0; const cam = { p: new THREE.Vector3(), q: new THREE.Quaternion() }, e = new THREE.Euler(0, 0, 0, 'YXZ'), q = new THREE.Quaternion(), v = new THREE.Vector3(), a = {}, b = {};
  const update = ride.update.bind(ride), say = s => ctx.hud?.name?.(s.name, s.ur, 7);
  /** the way down for one visit: from where the bike is onto the lane, or only the end of a long road */
  function track(s) {
    const L = s.lane; if (s.far) return new Track(L.slice(0, -1)); const P = ride.path, pts = [], h = Math.min(8, 3 + ride.v * .6); let k = 0, best = 1e9; const x = ride.pos.x, z = ride.pos.z, fx = Math.cos(ride.heading), fz = Math.sin(ride.heading); void P;
    L.forEach((p, i) => { const dx = p[0] - x, dz = p[2] - z, f = dx * fx + dz * fz, d = Math.hypot(dx, dz); if (f > 7 && d < best) { best = d; k = i; } }); const c = L[k], n = L[Math.min(L.length - 1, k + 1)], g = Math.hypot(n[0] - c[0], n[2] - c[2]) || 1, w = Math.min(best * .45, 9);
    for (let i = 0; i < 8; i++) { const t = i / 8, u = 1 - t, m = [u * u * u, 3 * u * u * t, 3 * u * t * t, t * t * t]; pts.push([m[0] * x + m[1] * (x + fx * h) + m[2] * (c[0] - (n[0] - c[0]) / g * w) + m[3] * c[0], ride.pos.y + (c[1] + .05 - ride.pos.y) * t, m[0] * z + m[1] * (z + fz * h) + m[2] * (c[2] - (n[2] - c[2]) / g * w) + m[3] * c[2]]); }
    return new Track([...pts, ...L.slice(k, -1)]);
  }
  /** puts the bike on the lane, d metres down */
  function seat(d) { now.d = d; now.way.at(d, a); now.way.at(d + 2.2, b); const back = d > now.way.len - 2.3; if (back) { now.way.at(d - 2.2, b); b.x = 2 * a.x - b.x; b.z = 2 * a.z - b.z; } const h = Math.atan2(b.z - a.z, b.x - a.x); ride.pos.set(a.x, surface(a.x, a.z, a.y), a.z); const turn = wrap(h - ride.heading); ride.heading = now.d0 === undefined ? h : ride.heading + turn * .10; now.d0 = d; ride.pitch = 0; ride.cornerLean += (Math.max(-.3, Math.min(.3, turn * 2.2 * Math.min(1, ride.v / 5))) - ride.cornerLean) * .05; ride.st.lean *= .95; ride.wheelAngle += ride.v / 120 / .305; }
  ride.update = (dt, input) => {
    if (!now) return update(dt, input); ride.steer = 0; ride.brake = phase === 'down' ? .1 : .3; ride.throttle = phase === 'down' && ride.v < now.want ? .25 : 0; if (phase !== 'down') { ride.v = Math.max(0, ride.v - 6 * dt); if (ride.v) seat(Math.min(now.way.len, now.d + ride.v * dt)); return; }
    const rest = now.way.len - now.d; now.want = Math.min(now.s.far ? 6 : DOWN, Math.sqrt(2 * 1.5 * Math.max(0, rest)) + .25); ride.v += Math.max(-4 * dt, Math.min(2.2 * dt, now.want - ride.v)); seat(now.d + ride.v * dt); if (rest < .25) { ride.v = 0; phase = 'rest'; T = 0; }
  };
  function begin(s) { now = { s, way: track(s), d: 0, want: DOWN, back: { s: ride.s, lat: ride.lat } }; phase = 'down'; T = mix = 0; ride.audio?.zone?.('lake'); }
  function arrive(s) { // Lake View Park lies at the end of a long park road: the last part of it is ridden
    ctx.hud.fade(() => { begin(s); ride.st.lat = -30; ride.v = 5; seat(0); rig.sync(true); }); cool = 3; }
  function onward() { if (!now || phase === 'leave') return; phase = 'leave'; T = 0; ctx.hud?.hide?.(); ctx.hud.fade(() => { const p = now.back; stop(); ride.go(p.s, p.lat); ride.v = 3; rig.sync(true); ctx.lakeVisit = null; }); cool = 9; }
  function stop() { if (!now) return; now = phase = null; mix = 0; cool = 9; ride.audio?.zone?.('city'); left = ride.pos.clone(); }
  if (typeof addEventListener !== 'undefined') { addEventListener('keydown', k => { if (!k.repeat && phase === 'rest' && T > 1.2 && !/Escape|KeyP|KeyN|KeyM|KeyV|Shift|Control|Alt|Meta|Print/.test(k.code)) onward(); }); addEventListener('pointerdown', k => { if (phase === 'rest' && T > 1.2 && k.target?.id !== 'pauseBtn' && !k.target?.closest?.('#map,#mapBig')) onward(); }); }
  return {
    get stop() { return now ? () => stop() : () => {}; }, get at() { return now?.s ?? null; }, get resting() { return phase === 'rest'; }, get mix() { return mix; }, onward,
    /** tests and pictures: stand at a stop now */
    go(id, still) { const s = stops.find(o => o.id === id); stop(); const l = route.toLoop('south', s.bay); ride.go(l, -5.6); ride.v = 0; if (!still) return s.far ? arrive(s) : begin(s); begin(s); ride.st.lat = -30; seat(now.way.len); phase = 'rest'; T = 60; mix = 1; },
    /** is the rider asking for a stop? open = the road is there to ride */
    look(dt, playing) {
      cool -= dt; if (!playing) return; T += dt; if (now) { if (phase === 'rest' && T > 1.4 && !now.said) { now.said = true; say(now.s); } return; } if (cool > 0) return; if (left && left.distanceTo(ride.pos) > 60) left = null; const o = route.side(ride.s); if (o.dir !== 'south') return; stillness = 0; void stillness;
      for (const s of stops) if (Math.abs(o.s - s.bay) < 30 && ride.lat < -ride.road.w / 2 + 3.6 && ride.v < 5 && ride.throttle < .1 && !(ride.dir < 0) && !ride.loose) { if (s.far) arrive(s); else begin(s); return; }
    },
    /** the eye leaves the saddle and walks to the wall */
    camera(camera, dt, time) {
      if (!now) return; const s = now.s, to = phase === 'rest' ? 1 : phase === 'leave' ? mix : ease((now.d - (now.way.len - 16)) / 16) * .0; if (phase === 'rest') mix = Math.min(1, mix + dt / 3.8); else if (phase === 'down') mix = to; const k = ease(mix); if (k <= 0) return;
      cam.p.set(s.ex, s.top + s.eye[2], s.ez); const br = Math.sin(time * .9) * .006; cam.p.y += br; e.set((s.look[1] + Math.sin(time * .13) * .5) * Math.PI / 180, -(s.look[0] + Math.sin(time * .071) * 2.2) * Math.PI / 180, 0); cam.q.setFromEuler(e);
      camera.position.lerp(cam.p, k); camera.position.y += Math.sin(k * Math.PI) * .12; q.copy(camera.quaternion).slerp(cam.q, k); camera.quaternion.copy(q); camera.fov += (s.fov ?? 64 - camera.fov) * k * 0 + (64 - camera.fov) * k; if (camera.aspect < 1.2) camera.fov = Math.min(88, 64 * (1.2 / camera.aspect) ** .45); camera.updateProjectionMatrix(); camera.updateMatrixWorld(); void v;
    },
  };
}
