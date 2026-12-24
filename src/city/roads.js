// The shared road network with a memory: for each 6 m square it keeps only the few road pieces that can be the
// nearest there. Same answers as Net.near, many times faster, which matters because the layout asks a million times.
import { Net, smooth } from '../core/ground/net.js';
const BIG = 24, SMALL = 6, REACH = SMALL * Math.SQRT2 + .01;
export const ROUTE = r => r.route, SIDE = r => !r.route;
export class Roads extends Net {
  /** call when all roads are in; until then every question goes the long way */
  seal() { this.memo = new Map([[ROUTE, new Map()], [SIDE, new Map()], [undefined, new Map()]]); }
  near(x, z, test) {
    const memo = this.memo?.get(test); if (!memo) return super.near(x, z, test); const i = Math.floor(x / SMALL), j = Math.floor(z / SMALL), k = i * 200003 + j; let L = memo.get(k);
    if (L === undefined) { const cx = (i + .5) * SMALL, cz = (j + .5) * SMALL, all = this.grid.get(Math.floor(cx / BIG) * 100003 + Math.floor(cz / BIG)); L = null; if (all) { let best = 1e9; const e = []; for (const g of all) { if (test && !test(g.r)) { e.push(1e9); continue; } const t = Math.min(1, Math.max(0, ((cx - g.ax) * g.bx + (cz - g.az) * g.bz) / g.l2)), d = Math.hypot(cx - g.ax - g.bx * t, cz - g.az - g.bz * t) - g.hw; e.push(d); if (d < best) best = d; } if (best < 1e8) L = all.filter((g, n) => e[n] <= best + REACH); } memo.set(k, L); }
    if (!L) return null; let b = null, bd = 1e9, bt = 0, bD = 0; for (const g of L) { let t = ((x - g.ax) * g.bx + (z - g.az) * g.bz) / g.l2; t = t < 0 ? 0 : t > 1 ? 1 : t; const dx = x - g.ax - g.bx * t, dz = z - g.az - g.bz * t, d = Math.sqrt(dx * dx + dz * dz), e = d - g.hw; if (e < bd) { bd = e; b = g; bt = t; bD = d; } }
    return { r: b.r, d: bD, e: bd, hw: b.hw, y: b.ay + b.by * bt, x: b.ax + b.bx * bt, z: b.az + b.bz * bt, i: b.i, t: bt, side: (x - b.ax) * -b.bz + (z - b.az) * b.bx };
  }
  /** same rule as Net.land */
  land(x, z) { const T = this.terrain.height(x, z), q = this.near(x, z, ROUTE); if (!q) return T; const e = q.y - this.terrain.height(q.x, q.z), g = 1 - smooth(.5, 1.3, Math.abs(e)); return g <= 0 ? T : T + (q.y + .10 - T) * g * (1 - smooth(6, 24, q.e)); }
}
