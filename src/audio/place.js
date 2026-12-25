// What stands round the rider, for the sound: the Metro deck above, and shops at the road side. Both come from the map files.
import { clamp } from './nodes.js';
// Committee Chowk, path metres: the closed box (roof and two walls) and the open cut, where only the outer wall on the left sends sound back
const BOX = [['north', 2871.5, 2896], ['south', 18642.5, 18667]], CUT = [['north', 2694, 3090], ['south', 18456, 18852]];
const CELL = 32, key = (x, z) => Math.floor(x / CELL) * 4096 + Math.floor(z / CELL);
function grid(points) { const g = new Map(); for (const p of points) { const k = key(p[0], p[2]), l = g.get(k); if (l) l.push(p); else g.set(k, [p]); } return g; }
function* round(g, x, z) { for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) yield* g.get(key(x + i * CELL, z + j * CELL)) ?? []; }

export async function openPlace(route, root = import.meta.env?.BASE_URL ?? '/') {
  const [metro, shops] = await Promise.all(['metro', 'shops'].map(n => fetch(`${root}map/${n}.json`).then(r => r.json())));
  const deck = grid(metro.track), stalls = grid(shops.shops.map(s => [s.x, 0, s.z])), [box, cuts] = [BOX, CUT].map(l => l.map(([way, a, b]) => [route.toLoop(way, a), route.toLoop(way, b)]));
  const now = { deck: 0, shops: 0, inTunnel: false, left: 0, right: 0 };
  /** edges: what the road ends in on both sides (ride.crash.edges()) */
  return (pos, path, edges) => {
    let near = 1e9, sum = 0;
    for (const p of round(deck, pos.x, pos.z)) { const up = p[1] - pos.y; if (up > 3.5 && up < 16) near = Math.min(near, Math.hypot(p[0] - pos.x, p[2] - pos.z)); }
    for (const p of round(stalls, pos.x, pos.z)) sum += Math.max(0, 1 - Math.hypot(p[0] - pos.x, p[2] - pos.z) / 34);
    now.deck = clamp((13 - near) / 7, 0, 1); now.shops = clamp(sum / 3, 0, 1);
    now.inTunnel = box.some(([a, b]) => path >= a && path <= b); const cut = cuts.find(([a, b]) => path > a && path < b); // the wall of the cut is highest in the middle
    now.left = cut ? 1 - Math.abs((path - cut[0]) / (cut[1] - cut[0]) * 2 - 1) : edges?.L?.kind === 'wall' ? 0.8 : 0; now.right = !cut && edges?.R?.kind === 'wall' ? 0.8 : 0; if (now.inTunnel) now.deck = 0; return now;
  };
}
