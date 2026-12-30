// The shared road network with a memory: for each 6 m square it keeps only the few road pieces that can be the
// nearest there. Same answers as Net.near, many times faster, which matters because the layout asks a million times.
import { roadsideRise } from '../core/ground/murree.js';
import { Net, smooth, RIDDEN, BESIDE } from '../core/ground/net.js';
const BIG = 24, SMALL = 6, REACH = SMALL * Math.SQRT2 + .01; let FAR = new Float64Array(256);
export const ROUTE = r => r.route, SIDE = r => !r.route;
export class Roads extends Net {
  /** call when all roads are in; until then every question goes the long way */
  seal() { this.lines = new Map(this.route.map(l => [l, r => r === l])); this.memo = new Map([ROUTE, SIDE, RIDDEN, BESIDE, undefined, ...this.lines.values()].map(t => [t, { squares: new Map(), x: NaN, z: NaN, b: null, e: 0, t: 0, d: 0 }])); }
  /** the nearest point of one carriageway of the route */
  line(l, x, z) { return this.near(x, z, this.lines?.get(l) ?? (r => r === l)); }
  /** the road pieces that can be the nearest somewhere in a small square */
  few(M, i, j, test) {
    const cx = (i + .5) * SMALL, cz = (j + .5) * SMALL, all = this.grid.get(Math.floor(cx / BIG) * 100003 + Math.floor(cz / BIG)); let L = null;
    if (all) {
      let best = 1e9; if (all.length > FAR.length) FAR = new Float64Array(all.length * 2);
      for (let n = 0; n < all.length; n++) { const g = all[n]; if (test && !test(g.r)) { FAR[n] = 1e9; continue; } let t = ((cx - g.ax) * g.bx + (cz - g.az) * g.bz) / g.l2; t = t < 0 ? 0 : t > 1 ? 1 : t; const dx = cx - g.ax - g.bx * t, dz = cz - g.az - g.bz * t, d = Math.sqrt(dx * dx + dz * dz) - g.hw; FAR[n] = d; if (d < best) best = d; }
      if (best < 1e8) { L = []; for (let n = 0; n < all.length; n++) if (FAR[n] <= best + REACH) L.push(all[n]); }
    }
    M.squares.set(i * 200003 + j, L); return L;
  }
  near(x, z, test) {
    const M = this.memo?.get(test); if (!M) return super.near(x, z, test);
    // the same place is often asked twice in a row: for the height of the land and for the distance to the road
    if (x !== M.x || z !== M.z) {
      const i = Math.floor(x / SMALL), j = Math.floor(z / SMALL); let L = M.squares.get(i * 200003 + j); if (L === undefined) L = this.few(M, i, j, test);
      let b = null, bd = 1e9, bt = 0, bD = 0; if (L) for (let n = 0; n < L.length; n++) { const g = L[n]; let t = ((x - g.ax) * g.bx + (z - g.az) * g.bz) / g.l2; t = t < 0 ? 0 : t > 1 ? 1 : t; const dx = x - g.ax - g.bx * t, dz = z - g.az - g.bz * t, d = Math.sqrt(dx * dx + dz * dz), e = d - g.hw; if (e < bd) { bd = e; b = g; bt = t; bD = d; } }
      M.x = x; M.z = z; M.b = b; M.e = bd; M.t = bt; M.d = bD;
    }
    const b = M.b, t = M.t; if (!b) return null;
    return { r: b.r, d: M.d, e: M.e, hw: b.hw, y: b.ay + b.by * t, x: b.ax + b.bx * t, z: b.az + b.bz * t, i: b.i, t, side: (x - b.ax) * -b.bz + (z - b.az) * b.bx };
  }
  /** same rule as Net.land */
  land(x, z) { const T = this.terrain.height(x, z), q = this.near(x, z, ROUTE); if (!q) return T; const e = q.y - this.terrain.height(q.x, q.z), g = 1 - smooth(.5, 1.3, Math.abs(e)); return g <= 0 ? T : T + (q.y + roadsideRise(q) - T) * g * (1 - smooth(6, 24, q.e)); }
}
