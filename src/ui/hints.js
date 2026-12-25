// Thin ghost hints, only for the first ride: where each thumb goes, or one line with the keys. They leave when they
// were used. On touch they come back, once in a while, when the bike has stood untouched for long.
import { get, put } from './store.js';
const IDLE = 45; // s without a touch, standing still
const LOOK = 9; // s that the look hint stays, or 1 s more once it was used

/** canLook: the camera can turn the head. canLift: the front wheel can come up */
export function createHints(phone, canLook, canLift) {
  const $ = id => document.getElementById(id), left = $('hintSteer'), right = $('hintSpeed'), keys = $('hintKeys'), eyes = $('hintLook'), eyeKeys = $('hintLookKeys'), lift = $('hintLift'), liftKeys = $('hintLiftKeys'), used = {}; let on = false, t = 0, idle = 0, off = 0, looked = get('pindi-look') === 'seen' ? 99 : 0, lifted = get('pindi-lift') === 'seen' ? 99 : 0; // s that the look and the wheelie hint were on
  const need = { steer: get('pindi-hints') !== 'seen', speed: get('pindi-hints') !== 'seen', keys: get('pindi-keys') !== 'seen' };
  const show = (e, y) => e.classList.toggle('on', y);
  return {
    start(touch = phone) { on = true; t = idle = 0; this.touch = touch; },
    stop() { on = false; for (const e of [left, right, keys, eyes, eyeKeys, lift, liftKeys]) show(e, false); },
    used(what) {
      idle = 0; if (what === 'look') { if (canLook && looked < 99) { used.look = (used.look ?? 0) + 1; if (used.look > 8 || !this.touch) { if (looked) looked = Math.max(looked, LOOK - 1); else { looked = 99; put('pindi-look', 'seen'); } } } return; } // found without the hint: never show it
      if (what === 'wheelie') { if (lifted < 99) { lifted = 99; put('pindi-lift', 'seen'); } return; }
      if (what === 'keys') { if (need.keys && !off) off = 5; return; }
      if (!this.touch) { this.touch = true; show(keys, false); } if (!need[what] || t < 0.6) return; used[what] = (used[what] ?? 0) + 1;
      if (used[what] < 12) return; need[what] = false; if (!need.steer && !need.speed) put('pindi-hints', 'seen');
    },
    /** canNow: at this speed the wheel would come up */
    update(dt, v, canNow) {
      if (!on) return; t += dt; if (off > 0 && (off -= dt) <= 0) { need.keys = false; put('pindi-keys', 'seen'); off = 0; }
      idle = v > 0.5 ? 0 : idle + dt; if (this.touch && idle > IDLE) { need.steer = need.speed = true; used.steer = used.speed = 0; idle = -1e9; }
      const ready = t > 0.8; show(left, ready && !!this.touch && need.steer); show(right, ready && !!this.touch && need.speed); show(keys, ready && !this.touch && need.keys);
      // the look comes last, when the right thumb or the key line is done, and only once
      const now = ready && canLook && looked < LOOK && t > 3 && !off && !(this.touch ? need.steer || need.speed : need.keys); show(eyes, now && !!this.touch); show(eyeKeys, now && !this.touch);
      if (now && (looked += dt) >= LOOK) { looked = 99; put('pindi-look', 'seen'); }
      // the wheelie comes after the look, only while it would work, and only once
      const up = ready && canLift && canNow && lifted < LOOK && t > 3 && !off && (looked >= 99 || !canLook) && !(this.touch ? need.steer || need.speed : need.keys); show(lift, up && !!this.touch); show(liftKeys, up && !this.touch);
      if (up && (lifted += dt) >= LOOK) { lifted = 99; put('pindi-lift', 'seen'); }
    },
  };
}
