import { clamp } from './handling.js';

/** where a vehicle stands and how it leans, f = how far between its last two steps. The sines stay with it, for its shade and its lamps: ch, sh of its direction, cp, sp of the slope */
export function pose(c, f, roads, p) {
  const s = c.ps + (c.s - c.ps) * f, l = c.plat + (c.lat - c.plat) * f, o = roads[c.road].at(s, p), t = l / (o.w / 2), h = o.a + c.yaw + (c.flip ? Math.PI : 0), x = c.x = o.x + o.rx * l, z = c.z = o.z + o.rz * l, y = c.y = o.y + 0.05 * (1 - Math.min(1, t * t)); c.h = h;
  const g = c.flip ? -o.grade : o.grade, cp = c.cp = 1 / Math.sqrt(1 + g * g), sp = c.sp = -g * cp, ch = c.ch = Math.cos(h), sh = c.sh = Math.sin(h), roll = (c.bike ? clamp(c.latV * 0.12 + o.k * c.v * c.v / 9.8, -0.4, 0.4) : 0) + c.rz; let a = cp, b = sp; if (c.rx !== 0) { const u = Math.cos(c.rx), v = Math.sin(c.rx); a = cp * u - sp * v; b = sp * u + cp * v; }
  const u = roll ? Math.cos(roll) : 1, v = roll ? Math.sin(roll) : 0, e = c.m.elements; // as turned(), with the yaw 90 degrees minus h
  e[0] = sh * u + ch * v * b; e[1] = a * v; e[2] = sh * v * b - ch * u; e[3] = 0; e[4] = ch * u * b - sh * v; e[5] = a * u; e[6] = ch * v + sh * u * b; e[7] = 0; e[8] = a * ch; e[9] = -b; e[10] = a * sh; e[11] = 0; e[12] = x; e[13] = y; e[14] = z; e[15] = 1;
}

export function rock(c, dt) { if (!(c.rx || c.rxV || c.rz || c.rzV)) return; c.rxV += (-c.rx * 95 - c.rxV * 4.2) * dt; c.rzV += (-c.rz * 80 - c.rzV * 3.8) * dt; c.rx = clamp(c.rx + c.rxV * dt, -0.12, 0.12); c.rz = clamp(c.rz + c.rzV * dt, -0.12, 0.12); if (Math.abs(c.rx) + Math.abs(c.rz) + Math.abs(c.rxV) * 0.1 + Math.abs(c.rzV) * 0.1 < 2e-4) c.rx = c.rz = c.rxV = c.rzV = 0; }

/** a hit car: pushed a little, rocks on its springs; after a fall it brakes and puts on its hazard lights */
export function struck(c, n, power, stop) { const fx = Math.cos(c.h), fz = Math.sin(c.h), f = -(n.x * fx + n.z * fz), l = -(n.x * -fz + n.z * fx), k = Math.min(1, 1100 / (300 * c.size[2] * c.size[1])); c.rxV += -f * 1.1 * power * k; c.rzV += l * 1.5 * power * k; c.v = Math.max(0, c.v + f * power * 1.6 * k); c.latV += l * power * 0.7 * k; c.hit = 0.8; c.passed = true; if (stop) { c.halt = true; c.hazard = 14; } }
