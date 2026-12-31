// At low quality a full 256 m mesh often reaches round the camera and
// behind a whole street of shops. Keep the original triangles, but let
// the camera and the town visibility map reject smaller squares.
export function pieces(g) {
  if (!g) return [];
  const { pos, at, idx } = g;
  // Keep sparse pieces together to limit uploads and draw calls.
  if (idx.length < 2700) return [g];
  const step = idx.length >= 18000 ? 64 : 128;
  const buckets = new Map();
  for (let i = 0; i < idx.length; i += 3) {
    const a = idx[i]*3, b = idx[i+1]*3, c = idx[i+2]*3;
    const x = Math.floor((at[0] + (pos[a]+pos[b]+pos[c])/3) / step);
    const z = Math.floor((at[2] + (pos[a+2]+pos[b+2]+pos[c+2])/3) / step);
    const key = x * 65536 + z;
    let list = buckets.get(key);
    if (!list) buckets.set(key, list = []);
    list.push(i);
  }
  if (buckets.size < 2) return [g];
  return cut(g, buckets.values());
}
/** The tiled walls (layer 40 and more) as a piece of their own: they have a short shader, and the rest of the ground needs nothing of it */
export function tilesApart(g) {
  if (!g?.lay) return [g];
  const { idx, lay } = g, plain = [], tiles = [];
  for (let i = 0; i < idx.length; i += 3) (lay[idx[i] * 4] >= 40 ? tiles : plain).push(i);
  if (!tiles.length) return [g];
  const out = cut(g, plain.length ? [plain, tiles] : [tiles]); out.at(-1).tiles = true; return out;
}
/** lists: the first index of each triangle, for each piece */
function cut(g, lists) {
  const { pos, at, idx } = g;
  const local = new Uint32Array(pos.length / 3), out = [];
  for (const list of lists) {
    // Keep the mesh origin. Adjacent pieces must draw their common edge
    // with exactly the same coordinates. Wall indices still precede land.
    const vertices = [], indices = new Uint32Array(list.length * 3);
    let n = 0, walls = 0;
    for (const i of list) {
      for (let j = i; j < i+3; j++) {
        const v = idx[j];
        if (!local[v]) local[v] = vertices.push(v);
        indices[n++] = local[v]-1;
      }
      if (i < g.walls) walls = n;
    }
    const take = (src, width) => {
      const dst = new src.constructor(vertices.length * width);
      for (let i = 0; i < vertices.length; i++) {
        const from = vertices[i]*width;
        for (let j = 0; j < width; j++) dst[i*width+j] = src[from+j];
      }
      return dst;
    };
    out.push({ at, walls, pos: take(pos,3), nor: take(g.nor,4), col: take(g.col,4),
      uv: take(g.uv,g.lay ? 2 : 4), lay: g.lay && take(g.lay,4),
      idx: vertices.length < 65536 ? new Uint16Array(indices) : indices });
    for (const i of vertices) local[i] = 0;
  }
  return out;
}
