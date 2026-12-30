// The town planner reads the full source file. The game already has the
// resulting houses and street furniture in the separate town life files.
// Town.need uses the edge number. The ground worker shades the outline
// from its storey count. Keep both in their original columns.
export function roadCell({ places, poles, wires, areas, plots, ...ground }) {
  ground.plots = plots.map(p => [p[0], p[1], null, null, null, p[5]]);
  return ground;
}

// A shared kerb is the same line in opposite directions on the two surfaces.
// Write its points once, then the distance back to its first point and the run length.
export function packCell({edges, junctions, asphalt, walks, plots, ...extra}) {
  const bytes = [], known = new Map();
  function count(n) {
    if (!Number.isSafeInteger(n) || n < 0 || n > 0x7fffffff) throw Error('Bad town value ' + n);
    while (n >= 128) { bytes.push(128 | n & 127); n >>>= 7; }
    bytes.push(n);
  }
  const signed = n => (n << 1) ^ (n >> 31);
  const list = (items, write) => { count(items.length); items.forEach(write); };
  // Each outline starts near the previous one, even far from the map origin.
  let x = 0, z = 0;
  function ring(points) {
    count(points.length);
    for (let i = 0; i < points.length;) {
      const p = points[i], key = p.join(','), prev = known.get(key);
      if (prev) {
        let m = 1;
        while (i + m < points.length && m <= prev.at &&
          points[i + m].join(',') === prev.points[prev.at - m].join(',')) m++;
        count(2 * (known.size - prev.id) - 1);
        count(m - 1);
        i += m;
      } else {
        known.set(key, {id: known.size, points, at: i++});
        count(signed(p[0] - x) * 2);
        count(signed(p[1] - z));
      }
      [x,z] = points[i - 1];
    }
  }
  const area = rings => list(rings, ring);
  const last = [0,0,0];
  list(edges, ([id, start, points]) => {
    count(id); count(start);
    // The centre line advances in regular steps. Store the change in each step.
    // A new line starts near the previous end. Reset its direction.
    const step = [0,0,0];
    list(points, (p,i) => p.forEach((v, j) => {
      count(signed(v - last[j] - step[j]));
      if (i) step[j] = v - last[j]; last[j] = v;
    }));
  });
  list(junctions, ([n, rings]) => { count(n); area(rings); });
  list(asphalt, area);
  list(walks, area);
  list(plots, p => { ring(p[0]); count(p[1]); count(p[5]); });
  if (Object.keys(extra).length) bytes.push(...new TextEncoder().encode(JSON.stringify(extra)));
  return Uint8Array.from(bytes);
}
