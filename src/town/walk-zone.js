// The road remains open to the player and walkers. Only drivers see these
// extra ends of streets. The map outline is in centimetres.
const CLEAR = 3; // room to turn before a wheel, load or passenger reaches the line
export class WalkZone {
  constructor(outline) {
    this.points = outline.map(([x, z]) => [x / 100, z / 100]);
    const xs = this.points.map(p => p[0]), zs = this.points.map(p => p[1]);
    this.left = Math.min(...xs) - 10;
    this.right = Math.max(...xs) + 10;
    this.top = Math.min(...zs) - 10;
    this.bottom = Math.max(...zs) + 10;
    const area = this.points.reduce((sum, p, i, list) => {
      const q = list.at(i - 1);
      return sum + q[0] * p[1] - p[0] * q[1];
    }, 0);
    this.direction = Math.sign(area);
    this.ends = new WeakMap();
  }

  // Signed distance and outward direction at the closest edge, including
  // the two short edges beside Hamilton Road and the Fowara roundabout.
  distance(x, z) {
    if (x < this.left || x > this.right || z < this.top || z > this.bottom) return Infinity;
    let inside = false, best = Infinity, a = this.points.at(-1);
    for (const b of this.points) {
      const dx = b[0] - a[0], dz = b[1] - a[1], px = x - a[0], pz = z - a[1];
      if ((a[1] > z) !== (b[1] > z) && px < dx * pz / dz) inside = !inside;
      const t = Math.max(0, Math.min(1, (px * dx + pz * dz) / (dx * dx + dz * dz || 1)));
      const u = px - dx * t, v = pz - dz * t, d = u * u + v * v;
      if (d < best) {
        best = d;
        const l = Math.sqrt(d);
        this.nx = l ? u / l : this.direction * dz / Math.hypot(dx, dz);
        this.nz = l ? v / l : -this.direction * dx / Math.hypot(dx, dz);
      }
      a = b;
    }
    if (inside && best) { this.nx *= -1; this.nz *= -1; }
    return (inside ? -1 : 1) * Math.sqrt(best);
  }

  // Scan once when a street loads. A street may run through the whole
  // bazaar, so both approaches need their own end. Keep the ring open.
  read(S) {
    if (this.ends.has(S)) return;
    const ends = [];
    this.ends.set(S, ends);
    const [x0, x1, z0, z1] = S.box;
    if (!S.lanes || x1 < this.left || x0 > this.right || z1 < this.top || z0 > this.bottom) return;
    const p = {}, n = Math.ceil(S.path.length * 2);
    let blocked;
    for (let i = 0; i <= n; i++) {
      const s = S.path.length * i / n;
      S.path.at(s, p);
      const closed = this.distance(p.x, p.z) < CLEAR;
      if (i && closed !== blocked) {
        const at = closed ? s - S.path.length / n : s;
        const { x, z } = S.path.at(at, p);
        ends.push({ s: at, N: { id: 'walk ' + S.id + '/' + i, x, z, back: closed ? 1 : -1, ends: [{ S, s: at }] } });
      }
      blocked = closed;
    }
  }
  next(S, s, d, stop) {
    for (const gate of this.ends.get(S) ?? []) {
      if (gate.N.back === d && (gate.s - s) * d >= 0 && (!stop || (gate.s - stop.s) * d <= 0)) stop = gate;
    }
    return stop;
  }
  closed(S, p) {
    return S.lanes === 0 || this.distance(p.x, p.z) < CLEAR;
  }
  // Curves at the ends of the bazaar can graze the outline even on an
  // open road. Allow for the whole body, including lean, at any heading.
  keep(c) {
    const distance = this.distance(c.x, c.z);
    if (distance > 8) return;
    const gap = Math.hypot(c.hl, c.hw, c.size[1]) + .05 - distance;
    if (gap > 0) {
      c.x += this.nx * gap;
      c.z += this.nz * gap;
    }
  }
}
