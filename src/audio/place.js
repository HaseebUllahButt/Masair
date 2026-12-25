// What stands round the rider, for the sound: the Metro deck above, and shops at the road side. Both come from the map files.
import { clamp } from './nodes.js';
import { loadMap } from '../core/maps.js';
import { covered } from '../landmarks/underpass/shell.js';
const CELL = 32, key = (x, z) => Math.floor(x / CELL) * 4096 + Math.floor(z / CELL);
function grid(points) { const g = new Map(); for (const p of points) { const k = key(p[0], p[2]), l = g.get(k); if (l) l.push(p); else g.set(k, [p]); } return g; }
function* round(g, x, z) { for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) yield* g.get(key(x + i * CELL, z + j * CELL)) ?? []; }

export async function openPlace(route, root = '') {
  const [metro, shops] = await Promise.all(root ? ['metro', 'shops'].map(n => fetch(`${root}map/${n}.json`).then(r => r.json())) : ['metro', 'shops'].map(loadMap)); // the game has them already; tests name a folder
  const deck = grid(metro.track), stalls = grid(shops.shops.map(s => [s.x, 0, s.z]));
  // Committee Chowk: the closed box (roof and two walls), and the open cut round it, where only the outer wall on the left sends sound back
  const box = [], cuts = [];
  for (const way of ['north', 'south']) {
    const P = route[way], ends = covered(P); if (!ends) continue;
    let [a, b] = ends; const low = s => s > 0 && s < P.length && P.at(s).kind === 'underpass'; while (low(a - 1)) a--; while (low(b + 1)) b++;
    box.push(ends.map(s => route.toLoop(way, s))); cuts.push([a, b].map(s => route.toLoop(way, s)));
  }
  // the road below a flyover: concrete above and beside, so horn and engine come back (core/route.js, ways)
  const under = (x, y, z) => { let k = 0; for (const w of route.ways ?? []) { const b = w.path, i = b.n >> 1; if (Math.abs(b.x[i] - x) + Math.abs(b.z[i] - z) > b.n * 1.1) continue; const P = route[w.dir], n = P.nearest(x, z, w.from, w.to); if (n.d < 18 && P.y[n.s | 0] - y > 3.4) k = Math.max(k, clamp((18 - n.d) / 9, 0, 1)); } return k; };
  const now = { deck: 0, shops: 0, inTunnel: false, left: 0, right: 0 };
  /** edges: what the road ends in on both sides (ride.crash.edges()) */
  return (pos, path, edges) => {
    let near = 1e9, sum = 0;
    for (const p of round(deck, pos.x, pos.z)) { const up = p[1] - pos.y; if (up > 3.5 && up < 16) near = Math.min(near, Math.hypot(p[0] - pos.x, p[2] - pos.z)); }
    for (const p of round(stalls, pos.x, pos.z)) sum += Math.max(0, 1 - Math.hypot(p[0] - pos.x, p[2] - pos.z) / 34);
    now.deck = Math.max(clamp((13 - near) / 7, 0, 1), under(pos.x, pos.y, pos.z)); now.shops = clamp(sum / 3, 0, 1);
    now.inTunnel = box.some(([a, b]) => path >= a && path <= b); const cut = cuts.find(([a, b]) => path > a && path < b); // the wall of the cut is highest in the middle
    now.left = cut ? 1 - Math.abs((path - cut[0]) / (cut[1] - cut[0]) * 2 - 1) : edges?.L?.kind === 'wall' ? 0.8 : 0; now.right = !cut && edges?.R?.kind === 'wall' ? 0.8 : 0; if (now.inTunnel) now.deck = 0; return now;
  };
}
