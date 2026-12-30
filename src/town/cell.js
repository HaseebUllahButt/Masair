// The build writes one file per cell. See packCell in tools/map/town/client.mjs.
export function unpackCell(buffer) {
  const b = new Uint8Array(buffer), known = [];
  let at = 0;
  function count() {
    let n = 0, shift = 0;
    do {
      if (at === b.length || shift > 28) throw Error('Bad road cell');
      n |= (b[at] & 127) << shift;
      shift += 7;
    } while (b[at++] & 128);
    return n;
  }
  const signed = n => (n >>> 1) ^ -(n & 1);
  const list = read => Array.from({length: count()}, read);
  let x = 0, z = 0;
  function ring() {
    const n = count(), points = [];
    while (points.length < n) {
      const tag = count();
      if (tag & 1) {
        // Walk back along the adjoining surface. Copy each point for the mesh builder.
        const [other, i] = known[known.length - (tag + 1) / 2];
        const m = count();
        for (let j = 0; j <= m; j++) points.push(other[i - j].slice());
      } else {
        known.push([points, points.length]);
        points.push([x + signed(tag / 2), z + signed(count())]);
      }
      [x,z] = points.at(-1);
    }
    return points;
  }
  const area = () => list(ring);
  const last = [0,0,0];
  const edges = list(() => {
    const step = [0,0,0];
    return [count(), count(), list((_, i) => last.map((v, j) => {
      const delta = signed(count()) + step[j];
      if (i) step[j] = delta;
      return last[j] = v + delta;
    }))];
  });
  const junctions = list(() => [count(), area()]), asphalt = list(area), walks = list(area);
  const plots = list(() => [ring(), count(), null, null, null, count()]);
  const extra = at < b.length ? JSON.parse(new TextDecoder().decode(b.subarray(at))) : {};
  return {edges, junctions, asphalt, walks, plots, ...extra};
}
