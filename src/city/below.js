// Life on the open ground under a flyover: tea stands, carts, parked rickshaws and bikes, people who sit in the shade.
// Pictures of Chandni Chowk (.pindi-data/ref/below) show shade, planted islands and parked bikes; which stand is where is a guess.
import { bridges } from '../landmarks/flyover/deck.js';
import { rect } from './claims.js';
const deckOf = (road, s) => bridges.find(d => d.road === road && s > d.start + 2 && s < d.end - 2);
/** is the road here an open deck on piers, with ground below that people use? */
export const openDeck = (rib, s) => rib.route === 1 || rib.route === 2 ? !!deckOf(rib.route, s) : false;
const LOW = r => r.route !== 1 && r.route !== 2; // the roads on the ground: the decks above do not count

export function belowDeck({ net, route, claims, here, land, dice, put, man, vendor, teaPeople, group, WHO, POSE }) {
  for (const d of bridges) { const M = d.road === 1 ? route.north : route.south, p = {};
    for (const s of d.seats) { M.at(s, p); if (!here(p.x, p.z)) continue; const y = land(p.x, p.z); claims.add(rect(p.x, p.z, p.dx, p.dz, -1.25, 1.25, -1.45, 1.45), y - 1, y + 4.4, 'pier', 'deck' + d.road + s); }
    // side -1: the edge towards the lower road; +1: the wide strip between both rows of piers
    const at = (t, s, l, turn, seed, o = {}) => { M.at(s, p); const x = p.x + p.rx * l, z = p.z + p.rz * l; if (!here(x, z)) return null; const a = turn, rx = -p.dx * Math.cos(a) + p.dz * Math.sin(a), rz = -p.dz * Math.cos(a) - p.dx * Math.sin(a); return put(t, x, z, rx, rz, 'deck' + d.road + seed, { y: land(x, z) + .02, roads: LOW, kerb: .9, ...o }); };
    for (let k = 0, s = d.start + 6; s < d.end - 8; k++, s += 6.2) { const R = dice('deck' + d.road + k), r = R(), ds = R.in(-.6, .6), id = 'a' + k;
      // the front row looks to the lower road
      if (k % 7 === 2) { const it = at('chai', s, -2.1, 0, id); if (it) teaPeople(it); }
      else if (r < .22) { const it = at(R.of(['fruit', 'cart', 'juice', 'tikka']), s + ds, -2.9, 0, id); if (it) vendor(it, R); }
      else if (r < .5) for (let i = 0, n = R.of([1, 1, 2]), t = R.is(.3) ? Math.PI : 0; i < n; i++) at('rickshaw', s + ds + i * R.in(3.3, 4.2) - 1, -3.5 + R.in(-.15, .3), t + R.in(-.22, .22), id + i);
      else if (r < .72) for (let i = 0, n = R.of([4, 5, 6]); i < n; i++) at('bike', s - 2.2 + i * .84, -3.6, R.in(-.1, .1), id + i);
      else if (r < .86) { const b = at('bench', s, -2.6, 0, id); if (b) for (const u of [.42, 1.25]) if (R.is(.8)) man(b, u, .15, 0, POSE.sit, R.of(WHO.mid), .46); }
      else at(R.of(['plants', 'drum', 'tyres', 'plants', 'bricks']), s + ds, R.in(-3.6, -2.2), R.in(-.3, .3), id);
      // the shade in the middle: rickshaws wait in a slanting row, bikes, small groups
      const q = dice('deckmid' + d.road + k), v = q(), m = 'm' + k;
      if (v < .42) { const t = q.of([Math.PI / 2 + .35, Math.PI / 2 - .4, -Math.PI / 2 + .3, .15, Math.PI - .12]), n = q.of([1, 2, 2]); for (let i = 0; i < n; i++) at('rickshaw', s + i * q.in(2.7, 3.5) - 1.2, 3.0 + q.in(-.4, .3), t + q.in(-.24, .24), m + i); } else if (v < .6) for (let i = 0; i < 5; i++) at('bike', s - 2 + i * .84, 2.9, Math.PI + q.in(-.1, .1), m + i);
      else if (v < .74) { const b = at('bench', s, 2.5, Math.PI, m); if (b) for (const u of [.42, 1.25]) if (q.is(.7)) man(b, u, .15, 0, POSE.sit, q.of(WHO.mid), .46); } else if (v < .86) at(q.of(['plants', 'drum', 'bricks', 'tyres']), s, q.in(2, 3.4), q.in(-.4, .4), m);
      else { M.at(s, p); const x = p.x + p.rx * 2.8, z = p.z + p.rz * 2.8; if (here(x, z) && (net.near(x, z, LOW)?.e ?? 9) > 1.5) group(x, z, q.of([2, 3]), q, 'deck' + d.road + m, { y: land(x, z) + .02, roads: LOW }); }
    } }
}
