// The rider's eyes in the box below Iqbal Road. They open slowly in the dark and close quicker in the light, so the
// roof looks dark for a moment, the walls come up, and the exit is bright and soft before it settles.
import { shared } from '../../look/shared.js';
import { SPOT } from './shell.js';

/** metres from the nearer mouth, 0 outside. Works for both ways, from the place in the world */
export const inside = p => (Math.abs(p.x - 7) < 14 && p.y < 0 ? Math.max(0, Math.min(SPOT.z0 - p.z, p.z - SPOT.z1)) : 0);

/** call once a frame. jump: no slow change, for pictures */
export function eyes(pos, dt, jump) {
  const e = shared.eye, d = inside(pos), t = Math.min(1, d / 7), to = 1 + (0.55 - 0.35 * shared.night.value) * t * t * (3 - 2 * t);
  if (jump) e.value = to; else if (e.value !== to) { e.value += (to - e.value) * (1 - Math.exp(-dt / (to > e.value ? 0.55 : 0.38))); if (Math.abs(e.value - to) < 0.002) e.value = to; }
  return d > 0;
}
