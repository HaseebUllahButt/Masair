// Keyboard, gamepad and phone. Everything ends up as steer (-1..1, right is +), throttle and brake (0..1).
const KEYS = { ArrowLeft: 'l', KeyA: 'l', ArrowRight: 'r', KeyD: 'r', ArrowUp: 'u', KeyW: 'u', ArrowDown: 'd', KeyS: 'd', Space: 'd' };
export class Input {
  constructor(on = {}) {
    this.k = { l: 0, r: 0, u: 0, d: 0 }; this.touch = { steer: 0, go: 0, stop: 0 }; this.tilt = null; this.on = on; this.pad = {}; this.steer = 0; this.usedTouch = false;
    addEventListener('keydown', e => {
      if (e.repeat) { if (KEYS[e.code]) e.preventDefault(); return; } if (KEYS[e.code]) { this.k[KEYS[e.code]] = 1; if (!(e.target instanceof HTMLButtonElement)) e.preventDefault(); }
      if (e.code === 'KeyC') on.view?.(); if (e.code === 'KeyH') on.horn?.(true); if (e.code === 'KeyT') on.turn?.(); if (e.code === 'Escape' || e.code === 'KeyP') on.pause?.(); if (e.code === 'Enter' && !(e.target instanceof HTMLButtonElement)) on.enter?.();
    });
    addEventListener('keyup', e => { if (KEYS[e.code]) this.k[KEYS[e.code]] = 0; if (e.code === 'KeyH') on.horn?.(false); });
    addEventListener('blur', () => { this.k = { l: 0, r: 0, u: 0, d: 0 }; this.touch = { steer: 0, go: 0, stop: 0 }; on.horn?.(false); });
    const st = document.getElementById('stick'), knob = st.firstElementChild; let id = null;
    const move = e => { const b = st.getBoundingClientRect(), x = Math.max(-1, Math.min(1, ((e.clientX - b.left) / b.width - 0.5) * 2.3)); this.touch.steer = Math.sign(x) * Math.abs(x) ** 1.35; knob.style.transform = `translateX(${x * (b.width / 2 - 30)}px)`; };
    st.addEventListener('pointerdown', e => { id = e.pointerId; st.setPointerCapture(id); move(e); }); st.addEventListener('pointermove', e => e.pointerId === id && move(e));
    const up = e => { if (e.pointerId !== id) return; id = null; this.touch.steer = 0; knob.style.transform = ''; }; st.addEventListener('pointerup', up); st.addEventListener('pointercancel', up);
    for (const [el, n] of [['go', 'go'], ['stop', 'stop']]) { const b = document.getElementById(el); b.addEventListener('pointerdown', e => { b.setPointerCapture(e.pointerId); this.touch[n] = 1; }); for (const t of ['pointerup', 'pointercancel']) b.addEventListener(t, () => { this.touch[n] = 0; }); }
  }
  static isPhone() { return matchMedia('(pointer: coarse)').matches; }
  async useTilt() {
    const D = window.DeviceOrientationEvent; if (!D) return false; if (D.requestPermission && await D.requestPermission().catch(() => 'no') !== 'granted') return false;
    let zero = null; addEventListener('deviceorientation', e => { if (e.gamma == null) return; const a = screen.orientation?.angle ?? 0, t = a === 90 ? e.beta : a === 270 ? -e.beta : e.gamma; zero ??= t; this.tilt = Math.max(-1, Math.min(1, (t - zero) / 24)); }); return true;
  }
  read(dt) {
    const k = this.k; let steer = k.r - k.l, thr = k.u, brk = k.d; const T = this.touch;
    if (T.steer) steer = T.steer; else if (this.tilt != null && !steer) steer = Math.abs(this.tilt) < 0.04 ? 0 : this.tilt; thr = Math.max(thr, T.go); brk = Math.max(brk, T.stop);
    for (const g of navigator.getGamepads?.() ?? []) {
      if (!g?.connected) continue; const x = g.axes[0] ?? 0, a = Math.abs(x) > 0.1 ? Math.sign(x) * ((Math.abs(x) - 0.1) / 0.9) ** 1.3 : 0; if (Math.abs(a) > Math.abs(steer)) steer = a;
      thr = Math.max(thr, g.buttons[7]?.value ?? 0, g.buttons[0]?.pressed ? 1 : 0); brk = Math.max(brk, g.buttons[6]?.value ?? 0, g.buttons[1]?.pressed ? 1 : 0);
      const press = (i, f, up) => { const p = !!g.buttons[i]?.pressed; if (p !== !!this.pad[i]) { this.pad[i] = p; if (p) f?.(); else up?.(); } }; press(3, this.on.view); press(9, this.on.pause); press(2, () => this.on.horn?.(true), () => this.on.horn?.(false)); break;
    }
    return { steer, throttle: thr, brake: brk };
  }
}
