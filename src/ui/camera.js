// The slow camera behind the start and pause screens, and the short dark moment between a screen and the ride.
import * as THREE from 'three';
import { get } from './store.js';

export function createCamera(ctx, { ride, rig, bike }) {
  const cam = ctx.camera, at = new THREE.Vector3(), look = new THREE.Vector3(), P = {}, fade = () => ctx.post.final.uniforms.fade;
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const SHOTS = { // seconds, and where the camera is t seconds in
    bike: { time: 16, at(t) { const side = ride.lat > 0.6 ? -1 : 1, a = ride.heading + side * (2.45 - t * 0.095), r = 3.5 + t * 0.03, b = ride.heading; at.set(ride.pos.x + Math.cos(a) * r, ride.pos.y + 1.05 + t * 0.028, ride.pos.z + Math.sin(a) * r); look.set(ride.pos.x + Math.cos(b) * 0.1, ride.pos.y + 0.62, ride.pos.z + Math.sin(b) * 0.1); return 44; } },
    street: { time: 20, at(t) { const p = ride.path.at(ride.s + 9 + t * 1.5, P); at.set(p.x + p.rx * 0.6, p.y + 3.1 + t * 0.035, p.z + p.rz * 0.6); const q = ride.path.at(ride.s + 44 + t * 1.5, P); look.set(q.x - q.rx * 1.5, q.y + 3.6, q.z - q.rz * 1.5); return 50; } },
    back: { time: 16, at(t) { const p = ride.path.at(ride.s + 34 - t * 1.1, P); at.set(p.x + p.rx * 2.2, p.y + 2.5 + t * 0.03, p.z + p.rz * 2.2); const q = ride.path.at(ride.s - 6, P); look.set(q.x - q.rx, q.y + 2.4, q.z - q.rz); return 46; } },
  };
  let on = false, less = false, order = [], n = 0, t = 0, leave = null, out = 0, rise = 0;
  // at night a lamp stands behind the camera, so the bike is never a dark shape
  const lamp = lit => { const h = ride.heading, s = ride.lat > 0.6 ? -1 : 1, x = ride.pos.x - Math.sin(h) * s * 1.2, z = ride.pos.z + Math.cos(h) * s * 1.2; ctx.pools.set('menu', lit ? [x, ride.pos.y, z, 2.0, 1.45, 0.9, 7.5] : null); };
  const place = () => { const S = SHOTS[order[n % order.length]], fov = S.at(t); cam.position.copy(at); cam.up.set(0, 1, 0); cam.lookAt(look); cam.fov = cam.aspect < 1 ? fov * 1.3 : fov; cam.updateProjectionMatrix(); cam.updateMatrixWorld(); };
  return {
    get leaving() { return !!leave; },
    show(list) { lamp(true); on = true; less = get('pindi-motion') === 'less'; order = list; n = 0; t = 0; rise = 0; bike.setMode?.('chase'); fade().value = 0; },
    /** the bike stands somewhere else now */
    moved() { if (on) lamp(true); n = t = 0; },
    /** back to the rider's eyes; then() runs in the short dark moment */
    close(then) { if (!on) return then?.(); if (leave) return; leave = then ?? (() => {}); out = 0.22; },
    /** after the rider's own camera, every frame */
    update(dt) {
      if (!on) { if (rise > 0) { rise += dt; fade().value = Math.min(1, rise / 0.35); if (rise >= 0.35) rise = 0; } return; }
      const f = fade();
      if (leave) { out -= dt; f.value = Math.max(0, out / 0.22); if (out > 0) return place(); const go = leave; leave = null; on = false; lamp(false); bike.setMode?.(rig.mode); rise = 0.001; go(); return; }
      if (still.matches || less) { t = 3; f.value = Math.min(1, f.value + dt / 0.4); return place(); } // no travel and no cuts
      const S = SHOTS[order[n % order.length]]; t += dt; if (t >= S.time) { t = 0; n++; } f.value = Math.min(1, t / 0.9, (SHOTS[order[n % order.length]].time - t) / 0.7 + 0.02); place();
    },
  };
}
