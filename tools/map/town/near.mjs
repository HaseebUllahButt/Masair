// During planning all streets are already loaded. The distance from a point
// to a segment changes by at most the distance the point moved. In a 4 m
// square keep the segments within one diagonal of the best for each street.
export function indexStreets(town) {
  const outside = town.outside.bind(town), version = town.version;
  const grid = new Map(), key = (i, j) => i * 100003 + j;
  const side = 4, radius = 2.83, reach = 30; // Town.near uses a strict 30 m cut
  // Reuse Town's broad search, including its order for ties. The 4 m squares
  // divide the 16 m squares in Town.file exactly, including negative streets.
  function shortlist(i, j) {
    const x = (i + .5) * side, z = (j + .5) * side;
    const boxes = town.grid.get((Math.floor(x / 16) + 4096) * 8192 + Math.floor(z / 16) + 4096);
    const roads = new Map();
    for (const { P, i: from, to } of boxes ?? []) {
      if (!roads.has(P)) roads.set(P, { P, min: reach + radius, width: 0, indices: [], distances: [] });
      const road = roads.get(P);
      for (let k = from; k < to; k++) {
        const ax = P.x[k], az = P.z[k], bx = P.x[k + 1] - ax, bz = P.z[k + 1] - az;
        const t = Math.max(0, Math.min(1, ((x - ax) * bx + (z - az) * bz) / (bx * bx + bz * bz || 1e-9)));
        const dx = x - ax - bx * t, dz = z - az - bz * t, d = Math.sqrt(dx * dx + dz * dz);
        if (d > road.min + 2 * radius) continue;
        road.indices.push(k);
        road.distances.push(d);
        road.min = Math.min(road.min, d);
        road.width = Math.max(road.width, P.w[k], P.w[k + 1]);
      }
    }
    let cap = reach;
    for (const r of roads.values()) cap = Math.min(cap, r.min + radius);
    const list = [];
    for (const r of roads.values()) {
      if (r.min - radius - r.width / 2 > cap) continue;
      const indices = r.indices.filter((_, k) => r.distances[k] <= r.min + 2 * radius);
      if (indices.length) list.push({ P: r.P, indices });
    }
    grid.set(key(i, j), list);
    return list;
  }
  town.outside = (x, z, y) => {
    if (y !== undefined || town.version !== version) return outside(x, z, y);
    const i = Math.floor(x / side), j = Math.floor(z / side);
    const list = grid.get(key(i, j)) ?? shortlist(i, j);
    let e = 99;
    for (const { P, indices } of list) {
      let d2 = reach * reach, w;
      for (const k of indices) {
        const ax = P.x[k], az = P.z[k], bx = P.x[k + 1] - ax, bz = P.z[k + 1] - az;
        const t = Math.max(0, Math.min(1, ((x - ax) * bx + (z - az) * bz) / (bx * bx + bz * bz || 1e-9)));
        const dx = x - ax - bx * t, dz = z - az - bz * t, d = dx * dx + dz * dz;
        if (d < d2) { d2 = d; w = P.w[k] + (P.w[k + 1] - P.w[k]) * t; }
      }
      if (w !== undefined) e = Math.min(e, Math.sqrt(d2) - w / 2);
    }
    return e;
  };
}
