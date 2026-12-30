// Finds the triangles of a drawn piece that stand near the road and sorts them into squares of 2 m, for falls and kerbs.
// Pure numbers, so a worker does it (solids-worker.js); without one solids.js does it bit by bit.
export const C = 2, key = (i, j) => (i + 20000) * 40000 + (j + 20000);
const allLevels = [-Infinity, Infinity];
const V = new Float64Array(9);

/** a list of numbers for each square, in three flat lists */
export class Squares {
  constructor(o) { Object.assign(this, o); }
  static of(map) {
    let bits = 3, n = 0; while (1 << bits < map.size * 2) bits++; for (const l of map.values()) n += l.length; const K = new Int32Array(1 << bits).fill(-1), S = new Int32Array(2 << bits), ids = new Int32Array(n), down = 32 - bits; let at = 0;
    for (const [k, l] of map) { let h = Math.imul(k, 0x9e3779b1) >>> down; while (K[h] !== -1) h = h + 1 & K.length - 1; K[h] = k; S[h * 2] = at; ids.set(l, at); S[h * 2 + 1] = at += l.length; } return new Squares({ K, S, ids, down });
  }
  /** where the list of this square starts in S, or -1 */
  find(k) { const K = this.K; let h = Math.imul(k, 0x9e3779b1) >>> this.down; while (K[h] !== k) { if (K[h] === -1) return -1; h = h + 1 & K.length - 1; } return h * 2; }
}

/** zone: 4 m squares near the road with its lowest and highest level. wide: the same in 64 m squares */
export class Sieve {
  constructor(zone, groundBand = new Set()) {
    this.groundBand = groundBand;
    this.zone = zone; const wide = this.wide = new Map(); // for pieces spread over kilometres (one mesh with all landmark lamps): their fine squares are millions
    for (const [k, [lo, hi]] of zone) { const a = Math.floor(k / 40000) - 20000 >> 4, b = k % 40000 - 20000 >> 4, q = key(a, b), e = wide.get(q); if (!e) wide.set(q, [lo, hi, a * 64, b * 64]); else { if (lo < e[0]) e[0] = lo; if (hi > e[1]) e[1] = hi; } }
  }
  /** one more square near a road: the streets of the town come while the bike rides */
  more(k, lo, hi) { const e = this.zone.get(k), a = Math.floor(k / 40000) - 20000 >> 4, b = k % 40000 - 20000 >> 4, q = key(a, b), w = this.wide.get(q); if (!e) this.zone.set(k, [lo, hi]); else { e[0] = Math.min(e[0], lo); e[1] = Math.max(e[1], hi); } if (!w) this.wide.set(q, [lo, hi, a * 64, b * 64]); else { w[0] = Math.min(w[0], lo); w[1] = Math.max(w[1], hi); } }
  // The ground band uses 16 m squares, four times the normal cell size.
  levelsAt(j, a, b) {
    return j.ground && this.groundBand.has(key(a >> 2, b >> 2)) ? allLevels : this.zone.get(key(a, b));
  }
  /** the levels of the road under a piece, so that high floors are skipped at once */
  levels(j) { let lo = 1e9, hi = -1e9; if (j.r > 300 && j.ground) { j.lo = -Infinity; j.hi = Infinity; return; } if (j.r > 300) { for (const q of this.wide.values()) if (q[2] < j.x + j.r && q[2] + 64 > j.x - j.r && q[3] < j.z + j.r && q[3] + 64 > j.z - j.r) { if (q[0] < lo) lo = q[0]; if (q[1] > hi) hi = q[1]; } } else if (this.nearRoad(j)) {
      const a0 = j.a0 = Math.floor((j.x - j.r) / 4), b0 = j.b0 = Math.floor((j.z - j.r) / 4), na = j.na = Math.floor((j.x + j.r) / 4) - a0 + 1, nb = j.nb = Math.floor((j.z + j.r) / 4) - b0 + 1, G = j.grid = new Float64Array(na * nb * 2); // lowest and highest road level of each square, for a quick look by number
      for (let a = 0, o = 0; a < na; a++) for (let b = 0; b < nb; b++, o += 2) { const q = this.levelsAt(j, a0 + a, b0 + b); if (q) { G[o] = q[0] - 1.5; G[o + 1] = q[1] + 5; if (q[0] < lo) lo = q[0]; if (q[1] > hi) hi = q[1]; } else { G[o] = 1e9; G[o + 1] = -1e9; } }
    } j.lo = lo - 1.5; j.hi = hi + 5; }
  /** is there any road in the 64 m squares under the piece? Most pieces stand behind the first row of houses: they are done with this look */
  nearRoad(j) {
    if (j.r > 300) return true;
    if (j.ground) {
      for (let a = Math.floor((j.x-j.r)/16); a <= (j.x+j.r)/16; a++)
        for (let b = Math.floor((j.z-j.r)/16); b <= (j.z+j.r)/16; b++)
          if (this.groundBand.has(key(a,b))) return true;
    }
    for (let a = Math.floor((j.x - j.r) / 64); a <= (j.x + j.r) / 64; a++) for (let b = Math.floor((j.z - j.r) / 64); b <= (j.z + j.r) / 64; b++) if (this.wide.has(key(a, b))) return true; return false; }
  /** does the road come near this square, between these heights? */
  touches(j, a, b, y0, y1) { const G = j.grid, i = a - j.a0, k = b - j.b0; if (G && i >= 0 && k >= 0 && i < j.na && k < j.nb) { const o = (i * j.nb + k) * 2; return y1 > G[o] && y0 < G[o + 1]; } const q = this.levelsAt(j, a, b); return !!q && y1 > q[0] - 1.5 && y0 < q[1] + 5; }
  /** looks at the next n corners of the piece. True when it is done */
  sift(j, n = Infinity) {
    const { pos, ix, e, out, cells } = j, end = Math.min(j.len, j.i + n), v = V;
    for (; j.i < end; j.i += 3) {
      // the height first: most of a house stands above the road's reach, and then nothing else is worked out
      const o0 = (ix ? ix[j.i] : j.i) * 3, o1 = (ix ? ix[j.i + 1] : j.i + 1) * 3, o2 = (ix ? ix[j.i + 2] : j.i + 2) * 3, ax = pos[o0], ay = pos[o0 + 1], az = pos[o0 + 2], bx = pos[o1], by = pos[o1 + 1], bz = pos[o1 + 2], cx = pos[o2], cy = pos[o2 + 1], cz = pos[o2 + 2];
      const Y0 = e[1] * ax + e[5] * ay + e[9] * az + e[13], Y1 = e[1] * bx + e[5] * by + e[9] * bz + e[13], Y2 = e[1] * cx + e[5] * cy + e[9] * cz + e[13], y0 = Math.min(Y0, Y1, Y2), y1 = Math.max(Y0, Y1, Y2); if (y0 > j.hi || y1 < j.lo) continue;
      const X0 = e[0] * ax + e[4] * ay + e[8] * az + e[12], X1 = e[0] * bx + e[4] * by + e[8] * bz + e[12], X2 = e[0] * cx + e[4] * cy + e[8] * cz + e[12], W0 = e[2] * ax + e[6] * ay + e[10] * az + e[14], W1 = e[2] * bx + e[6] * by + e[10] * bz + e[14], W2 = e[2] * cx + e[6] * cy + e[10] * cz + e[14], x0 = Math.min(X0, X1, X2), x1 = Math.max(X0, X1, X2), z0 = Math.min(W0, W1, W2), z1 = Math.max(W0, W1, W2);
      const a1 = Math.floor(x1 / 4), b0 = Math.floor(z0 / 4), b1 = Math.floor(z1 / 4); let near = false; for (let a = Math.floor(x0 / 4); a <= a1 && !near; a++) for (let b = b0; b <= b1; b++) if (this.touches(j, a, b, y0, y1)) { near = true; break; } if (!near) continue;
      v[0] = X0; v[1] = Y0; v[2] = W0; v[3] = X1; v[4] = Y1; v[5] = W1; v[6] = X2; v[7] = Y2; v[8] = W2;
      const id = out.length / 9; for (let k = 0; k < 9; k++) out.push(v[k]); for (let a = Math.floor(x0 / C); a <= Math.floor(x1 / C); a++) for (let b = Math.floor(z0 / C); b <= Math.floor(z1 / C); b++) { const k = key(a, b), l = cells.get(k); if (l) l.push(id); else cells.set(k, [id]); }
    }
    return j.i >= j.len;
  }
  /** what is kept of a piece, or null when no part of it is near the road */
  static kept(j) {
    if (!j.out.length) return null; const tri = new Float32Array(j.out), box = [1e9, 1e9, -1e9, -1e9]; for (let i = 0; i < tri.length; i += 3) { box[0] = Math.min(box[0], tri[i]); box[1] = Math.min(box[1], tri[i + 2]); box[2] = Math.max(box[2], tri[i]); box[3] = Math.max(box[3], tri[i + 2]); }
    return { tri, box, cells: Squares.of(j.cells) };
  }
}
