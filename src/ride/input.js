// Keyboard, gamepad and phone. Everything ends up as steer (-1..1, right is +), throttle and brake (0..1) and
// wheelie (0 or 1). keys: the wheelie comes from the keyboard, so wheelie.js keeps the balance. The two thumbs are in src/ui/thumbs.js; the glass they touch is #touch, with nothing drawn on it.
import { Thumbs } from '../ui/thumbs.js';
import { Look } from '../ui/look.js';
import { LIFT } from './wheelie.js';
const KEYS = { ArrowLeft: 'l', KeyA: 'l', ArrowRight: 'r', KeyD: 'r', ArrowUp: 'u', KeyW: 'u', ArrowDown: 'd', KeyS: 'd', Space: 'w', ShiftLeft: 'w', ShiftRight: 'w' };
const NONE = () => ({ l: 0, r: 0, u: 0, d: 0, w: 0 });

/** the throttle of a calm hand that brings the front to its balance point and keeps it there; w: the wheelie of the ride */
export const floating = w => (w?.a == null ? 0.5 : Math.min(1, Math.max(0, 0.5 + (LIFT.sweet - w.a) * 1.6 - w.w * 0.7)));

export class Input {
  /** on: view, pause, night, horn(on), look(x, y), used('steer' | 'speed' | 'keys' | 'look') */
  constructor(on = {}) {
    this.on = on; this.live = this.open = false; this.k = NONE(); this.held = NONE(); // held: also counted while no ride is on
    this.thumbs = new Thumbs(); this.eyes = new Look(); this.q = this.e = 0; this.seen = [0, 0]; this.tilt = null; this.zero = null; this.pad = {};
    // A press of Space that began in the ride belongs to the bike until it ends: it presses no button and scrolls nothing,
    // also when a pause puts the focus on a button in between.
    this.mine = false; const space = e => { if (e.code !== 'Space') return; if (e.type === 'keydown' && !e.repeat) this.mine = this.live; if (this.mine || this.live || !(e.target instanceof HTMLButtonElement || e.target instanceof HTMLAnchorElement)) e.preventDefault(); };
    addEventListener('keydown', space, true); addEventListener('keyup', space, true);
    addEventListener('keydown', e => {
      if (e.ctrlKey || e.metaKey || e.altKey) return; if (KEYS[e.code]) this.held[KEYS[e.code]] = 1; if (!this.live) return;
      if (KEYS[e.code]) { e.preventDefault(); if (!this.k[KEYS[e.code]]) { this.k[KEYS[e.code]] = 1; on.used?.('keys'); } return; } // also from a repeat: a key held since before the ride began counts
      if (e.code === 'KeyQ' || e.code === 'KeyE') { this[e.code === 'KeyQ' ? 'q' : 'e'] = 1; on.used?.('look'); return; }
      if (e.repeat) return;
      if (e.code === 'KeyC') on.view?.(); if (e.code === 'KeyH') on.horn?.(true); if (e.code === 'KeyN') on.night?.();
    });
    addEventListener('keyup', e => { if (KEYS[e.code]) this.k[KEYS[e.code]] = this.held[KEYS[e.code]] = 0; if (e.code === 'KeyQ') this.q = 0; if (e.code === 'KeyE') this.e = 0; if (e.code === 'KeyH') on.horn?.(false); });
    addEventListener('blur', () => { this.letGo(); this.held = NONE(); });
    const glass = document.getElementById('touch'), T = this.thumbs, E = this.eyes;
    glass.addEventListener('pointerdown', e => { if (!this.open) return; e.preventDefault(); const { pointerId: id, clientX: x, clientY: y } = e;
      if (e.pointerType === 'mouse') { glass.setPointerCapture(id); return E.drag(id, x, y); }
      T.down(id, x, y, e.timeStamp, innerWidth); if (T.right?.id === id) E.down(id, x, y, innerWidth);
    });
    glass.addEventListener('pointermove', e => {
      if (e.pointerType === 'mouse') { E.dragged(e.pointerId, e.clientX, e.clientY); if (Math.abs(E.mouse?.x ?? 0) > 0.1) on.used?.('look'); return; }
      T.move(e.pointerId, e.clientX, E.move(e.pointerId, e.clientX, e.clientY, T), e.timeStamp);
      if (Math.abs(T.steer) > 0.3) on.used?.('steer'); if (T.right?.dir) on.used?.('speed'); if (E.finger?.x) on.used?.('look');
    });
    for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) glass.addEventListener(n, e => { T.up(e.pointerId); E.up(e.pointerId); });
    glass.addEventListener('contextmenu', e => e.preventDefault());
  }
  static isPhone() { return matchMedia('(pointer: coarse)').matches; }
  /** The ride comes: thumbs may land already. go(): it is here, and a key that is held counts from now on. */
  ready() { this.open = true; }
  go() { this.live = this.open = true; this.k = { ...this.held }; }
  stop() { this.live = this.open = false; this.letGo(); }
  /** nothing is held any more: a pause, a call, another window */
  letGo() { this.k = NONE(); this.thumbs.reset(); this.eyes.reset(); this.q = this.e = 0; this.glance([0, 0]); this.on.horn?.(false); }
  /** tells the camera, only when the wish changes */
  glance(to) { if (to[0] === this.seen[0] && to[1] === this.seen[1]) return; this.seen = to; this.on.look?.(to[0], to[1]); }
  get tilting() { return this.listening != null; }
  /** Steering by tilting the phone. The way the phone is held now is straight on. Resolves false if the phone says no. */
  async useTilt(on = true) {
    if (!on) { if (this.listening) removeEventListener('deviceorientation', this.listening); this.listening = null; this.tilt = null; return true; }
    this.zero = null; if (this.listening) return true;
    const D = window.DeviceOrientationEvent; if (!D) return false;
    if (D.requestPermission && await D.requestPermission().catch(() => 'no') !== 'granted') return false;
    let angle = null;
    this.listening = e => {
      if (e.gamma == null) return; const a = screen.orientation?.angle ?? window.orientation ?? 0, t = a === 90 ? e.beta : a === 270 || a === -90 ? -e.beta : a === 180 ? -e.gamma : e.gamma;
      if (a !== angle) { angle = a; this.zero = null; } this.zero ??= t; this.tilt = Math.max(-1, Math.min(1, (t - this.zero) / 24));
    };
    addEventListener('deviceorientation', this.listening); return true;
  }
  /** buttons of a gamepad, once per press */
  press(g, i, down, up) { const p = !!g.buttons[i]?.pressed; if (p === !!this.pad[i]) return; this.pad[i] = p; if (p) down?.(); else up?.(); }
  gamepad() { for (const g of navigator.getGamepads?.() ?? []) if (g?.connected) return g; return null; }

  /** ride: for its speed and slope */
  read(dt, ride) {
    const k = this.k, up = !!ride?.wheelUp, T = this.thumbs.read(dt, ride?.v ?? 0, ride?.pitch ?? 0, up, floating(ride?.wheelie)); if (up) this.on.used?.('wheelie');
    let steer = k.r - k.l, throttle = Math.max(k.u, T.throttle), brake = Math.max(k.d, T.brake), wheelie = Math.max(k.w, T.wheelie);
    if (T.left) steer = T.steer; else if (this.tilt != null && !steer) steer = Math.abs(this.tilt) < 0.04 ? 0 : this.tilt;
    const g = this.gamepad(); if (g) {
      const x = g.axes[0] ?? 0, a = Math.abs(x) > 0.1 ? Math.sign(x) * ((Math.abs(x) - 0.1) / 0.9) ** 1.3 : 0; if (Math.abs(a) > Math.abs(steer)) steer = a;
      throttle = Math.max(throttle, g.buttons[7]?.value ?? 0, g.buttons[0]?.pressed ? 1 : 0); brake = Math.max(brake, g.buttons[6]?.value ?? 0, g.buttons[1]?.pressed ? 1 : 0); if (g.buttons[5]?.pressed) wheelie = 1;
      this.press(g, 3, this.on.view); this.press(g, 9, this.on.pause); this.press(g, 2, () => this.on.horn?.(true), () => this.on.horn?.(false));
    }
    this.eyes.key = this.e - this.q; this.glance(this.eyes.read(g));
    return { steer, throttle, brake, wheelie, keys: !!k.w };
  }
}
