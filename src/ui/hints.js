// Thin ghost hints, only for the first ride: what each thumb does, or the keys. Never two at a time: the next one waits
// until the last one has faded. They leave when they were used. On touch the first two come back when the bike has stood
// untouched for long.
import { get, put } from './store.js';
const IDLE = 45; // s without a touch, standing still
const LOOK = 9; // s that the look or the wheelie hint stays, or 1 s more once it was used
const READ = { speed: 4, steer: 1.5 }; // s that a hint stays at least, also when the thumb does it at once
const FADE = 1; // s for the last hint to go, see .hint in index.html

/** canLook: the camera can turn the head. canLift: the front wheel can come up */
export function createHints(phone, canLook, canLift) {
  const ids = { speed: 'hintSpeed', steer: 'hintSteer', keys: 'hintKeys', look: 'hintLook', lookKeys: 'hintLookKeys', lift: 'hintLift', liftKeys: 'hintLiftKeys' }, el = {}; for (const k in ids) el[k] = document.getElementById(ids[k]);
  const seen = k => get(k) === 'seen', need = { speed: !seen('pindi-hints'), steer: !seen('pindi-hints'), keys: !seen('pindi-keys') }, used = {};
  let on = false, t = 0, idle = 0, off = 0, now = null, gap = 0, age = 0, looked = seen('pindi-look') ? 99 : 0, lifted = seen('pindi-lift') ? 99 : 0; // looked, lifted: s that the hint was on
  const lookDone = () => { looked = 99; put('pindi-look', 'seen'); }, liftDone = () => { lifted = 99; put('pindi-lift', 'seen'); };
  const show = k => { if (k === now) return; if (now) { el[now].classList.remove('on'); gap = FADE; } now = null; if (k && gap <= 0) { now = k; age = 0; el[k].classList.add('on'); } };
  return {
    start(touch = phone) { on = true; t = idle = gap = 0; this.touch = touch; },
    stop() { on = false; show(null); if (looked < 99 && looked >= LOOK - 1) lookDone(); }, // it was used: not again after a pause
    used(what) {
      idle = 0;
      if (what === 'look') { if (canLook && looked < 99) { used.look = (used.look ?? 0) + 1; if (used.look > 8 || !this.touch) { if (looked) looked = Math.max(looked, LOOK - 1); else lookDone(); } } return; } // found without the hint: never show it
      if (what === 'wheelie') { if (lifted < 99) liftDone(); return; }
      if (what === 'keys') { if (need.keys && !off) off = 5; return; }
      this.touch = true; if (need[what] && t >= 0.6) used[what] = (used[what] ?? 0) + 1;
    },
    /** canNow: at this speed the wheel would come up */
    update(dt, v, canNow) {
      if (!on) return; t += dt; age += dt; gap -= dt; const touch = !!this.touch;
      if (off > 0 && (off -= dt) <= 0) { need.keys = false; put('pindi-keys', 'seen'); off = 0; }
      for (const k of ['speed', 'steer']) if (need[k] && used[k] >= 12 && (now === k ? age > READ[k] : k === 'steer')) { need[k] = false; if (!need.steer && !need.speed) put('pindi-hints', 'seen'); }
      idle = v > 0.5 ? 0 : idle + dt; if (touch && idle > IDLE) { need.steer = need.speed = true; used.steer = used.speed = 0; idle = -1e9; }
      const first = touch ? (need.speed ? 'speed' : need.steer ? 'steer' : null) : need.keys ? 'keys' : null, late = t > 3 && !off;
      show(t <= 0.8 ? null : first ?? (!late ? null : canLook && looked < LOOK ? (touch ? 'look' : 'lookKeys') : canLift && canNow && lifted < LOOK ? (touch ? 'lift' : 'liftKeys') : null));
      if ((now === 'look' || now === 'lookKeys') && (looked += dt) >= LOOK) lookDone();
      if ((now === 'lift' || now === 'liftKeys') && (lifted += dt) >= LOOK) liftDone();
    },
  };
}
