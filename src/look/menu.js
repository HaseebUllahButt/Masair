// The start and pause screens: a slow camera over the street, a small title and the few choices there are.
// Choices are kept in the browser. Everything here is plain HTML, so it works with keys, mouse and thumbs.
import * as THREE from 'three';

const $ = id => document.getElementById(id), store = globalThis.localStorage;
const get = (k, d) => { try { return store.getItem(k) ?? d; } catch { return d; } }, put = (k, v) => { try { if (v == null) store.removeItem(k); else store.setItem(k, v); } catch { /* private window */ } };

export function createMenu(ctx, { ride, rig, bike, traffic, audio, quality, phone, changeStart }) {
  // ---- the choices ----
  const ROWS = [
    { id: 'time', name: 'Time', opts: [['golden', 'Golden hour'], ['night', 'Night']], now: () => ctx.time.id, set: v => { put('pindi-time', v); ctx.time.set(v); } },
    { id: 'traffic', name: 'Traffic', opts: [['quiet', 'Quiet'], ['normal', 'Normal'], ['rush', 'Rush']], now: () => get('pindi-traffic', phone ? 'quiet' : 'normal'), set: v => { put('pindi-traffic', v); traffic?.setLevel?.(v); } },
    { id: 'falls', name: 'Falls', opts: [['full', 'Real'], ['gentle', 'Gentle']], now: () => get('pindi-falls', 'full'), set: v => { put('pindi-falls', v === 'gentle' ? v : null); if (ride.crash) ride.crash.full = v === 'full'; } },
    { id: 'sound', name: 'Sound', opts: [['on', 'On'], ['off', 'Off']], now: () => get('pindi-sound', 'on'), set: v => { put('pindi-sound', v); api.volume(); } },
    { id: 'picture', name: 'Picture', opts: [['auto', 'Auto'], ['low', 'Light'], ['medium', 'Medium'], ['high', 'Fine'], ['ultra', 'Best']], now: () => get('pindi-quality', 'auto'), set: v => { put('pindi-quality', v === 'auto' ? null : v); put('pindi-at', JSON.stringify([Math.round(ride.s), +ride.lat.toFixed(1)])); location.reload(); } },
    { id: 'place', name: 'Start', opts: [['city', 'Saddar'], ['lake', 'Rawal Lake']],
      now: () => ride.pos.z < -8300 ? 'lake' : 'city',
      set: v => {
        changeStart?.();
        const lake = v === 'lake';
        ride.go(ride.route.toLoop(lake ? 'south' : 'north', lake ? 4395 : 160), lake ? -3.4 : -4);
        ride.v = 0; rig.sync(true); traffic?.reset?.(); lamp(true); n = t = 0;
      } },
  ];
  $('falls')?.remove(); const lists = [];
  const paint = () => { for (const [row, b, v] of lists) b.setAttribute('aria-checked', String(row.now() === v)); };
  for (const box of document.querySelectorAll('.choices')) for (const row of ROWS) {
    if (row.id === "place" && !box.closest("#start")) continue;
    const line = document.createElement('div'); line.className = 'choice'; line.setAttribute('role', 'radiogroup'); line.setAttribute('aria-label', row.name); const n = document.createElement('span'); n.textContent = row.name; line.append(n);
    for (const [v, text] of row.opts) { const b = document.createElement('button'); b.type = 'button'; b.setAttribute('role', 'radio'); b.dataset.set = row.id + ':' + v; b.textContent = text; b.onclick = () => { if (row.now() !== v) row.set(v); paint(); }; line.append(b); lists.push([row, b, v]); }
    box.append(line);
  }
  paint(); traffic?.setLevel?.(ROWS[1].now());

  // ---- the slow camera ----
  const cam = ctx.camera, at = new THREE.Vector3(), look = new THREE.Vector3(), P = {}, fade = () => ctx.post.final.uniforms.fade;
  const SHOTS = { // seconds, and where the camera is t seconds in
    bike: { time: 16, at(t) { const side = ride.lat > 0.6 ? -1 : 1, a = ride.heading + side * (2.45 - t * 0.095), r = 3.5 + t * 0.03, b = ride.heading; at.set(ride.pos.x + Math.cos(a) * r, ride.pos.y + 1.05 + t * 0.028, ride.pos.z + Math.sin(a) * r); look.set(ride.pos.x + Math.cos(b) * 0.1, ride.pos.y + 0.62, ride.pos.z + Math.sin(b) * 0.1); return 44; } },
    street: { time: 20, at(t) { const p = ride.path.at(ride.s + 9 + t * 1.5, P); at.set(p.x + p.rx * 0.6, p.y + 3.1 + t * 0.035, p.z + p.rz * 0.6); const q = ride.path.at(ride.s + 44 + t * 1.5, P); look.set(q.x - q.rx * 1.5, q.y + 3.6, q.z - q.rz * 1.5); return 50; } },
    back: { time: 16, at(t) { const p = ride.path.at(ride.s + 34 - t * 1.1, P); at.set(p.x + p.rx * 2.2, p.y + 2.5 + t * 0.03, p.z + p.rz * 2.2); const q = ride.path.at(ride.s - 6, P); look.set(q.x - q.rx, q.y + 2.4, q.z - q.rz); return 46; } },
  };
  let open = null, order = [], n = 0, t = 0, leave = null, out = 0;
  // at night a lamp stands behind the camera, so the bike is never a dark shape
  const lamp = on => { const h = ride.heading, s = ride.lat > 0.6 ? -1 : 1, x = ride.pos.x - Math.sin(h) * s * 1.2, z = ride.pos.z + Math.cos(h) * s * 1.2; ctx.pools.set('menu', on ? [x, ride.pos.y, z, 2.0, 1.45, 0.9, 7.5] : null); };
  const show = (name, list) => { lamp(true); open = name; order = list; n = 0; t = 0; bike.setMode?.('chase'); fade().value = 0; };
  const api = {
    get open() { return open; },
    start() { show('start', ['street', 'bike', 'back']); $('start').classList.add('ready'); $('ride').focus(); },
    pause() { paint(); show('pause', ['bike', 'street']); $('pause').classList.remove('off'); $('resume').focus(); this.volume(); },
    /** back to the rider's eyes; then() runs in the short dark moment */
    close(then) { if (!open || leave) return; $('start').classList.add('off'); $('pause').classList.add('off'); leave = then ?? (() => {}); out = 0.22; },
    volume() { const on = ROWS[3].now() === 'on'; audio.setMaster(!on ? 0 : open ? 0.14 : 1); },
    paint,
    /** moves the camera while a screen is open. Runs after the rider's own camera. */
    update(dt) {
      if (!open) return; const f = fade();
      if (leave) { out -= dt; f.value = Math.max(0, out / 0.22); if (out > 0) return this.place(); const go = leave; leave = null; open = null; lamp(false); bike.setMode?.(rig.mode); go(); this.volume(); rise = 0.001; return; }
      const S = SHOTS[order[n % order.length]]; t += dt; if (t >= S.time) { t = 0; n++; } f.value = Math.min(1, t / 0.9, (SHOTS[order[n % order.length]].time - t) / 0.7 + 0.02); this.place();
    },
    place() { const S = SHOTS[order[n % order.length]], fov = S.at(t); cam.position.copy(at); cam.up.set(0, 1, 0); cam.lookAt(look); cam.fov = cam.aspect < 1 ? fov * 1.3 : fov; cam.updateProjectionMatrix(); cam.updateMatrixWorld(); },
    /** the picture comes back after a screen closes */
    settle(dt) { if (rise > 0) { rise += dt; fade().value = Math.min(1, rise / 0.35); if (rise >= 0.35) rise = 0; } },
  };
  let rise = 0; return api;
}
/** where the rider stood when the picture quality was changed, once */
export function savedPlace() { const v = get('pindi-at', null); put('pindi-at', null); try { const [s, lat] = JSON.parse(v); return Number.isFinite(s) && Number.isFinite(lat) ? { s, lat } : null; } catch { return null; } }
