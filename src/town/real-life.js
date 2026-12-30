// Banni Chowk, thing by thing: what stood there in the street pictures of August and September 2026. Inside this circle no rule parks or places anything.
// Metres east (e) and south (s) of the old mark of the tower, as in real-banni.js, read by eye with a van or a door as the scale: good to 1 or 2 m. h: the compass direction its front looks to.
// Seen but not made: a black van with a yellow roof (no such paint), a cart wrapped in cloth beside the parked vans, a goat, and a pickup at Rahat Pharmacy that would stand on the asphalt of the game.
import { FIT } from '../city/sizes.js';
import { dice } from '../city/mesh.js';
import { bikeLooks } from '../city/bikeshapes.js';
import { paintFor } from '../ride/mix.js';
import { POSE } from '../city/people.js';

const MARK = [-275.2, -2392.78], ROUND = 50, ID = 'banni:real';
/** only the list below stands here */
export const listed = (x, z) => Math.hypot(x - MARK[0], z - MARK[1]) < ROUND;
/** a thing of the list, by its seed */
export const onList = seed => String(seed).startsWith(ID);

const VANS = [ // the open corner between Kohati Bazaar and Circular Road: k10_90, k10_180, aug26_kohati_219 and 264
  ['every', 'blue', 25.5, 2.9, 80], ['bolan', 'white', 21.9, 3, 262], ['bolan', 'white', 22.2, 5.1, 258], ['bolan', 'white', 20.4, 9.3, 292], ['park-raviLoad', 'white', 18.2, 3.1, 78],
  ['mehran', 'white', 17.4, 5.2, 256], ['mehran', 'silver', 16, 7.2, 286], ['mehran', 'cream', 19.4, 7.2, 280],
  ['park-raviLoad', 'white', 15.8, -8, 82], // before Haq Bahoo, in August and in September: k10_0, aug26_kohati_309
];
const BIKES = [ // r = red, b = black
  // before the shacks of Kohati Bazaar, close together, the back to the road: aug26_kohati_84 and 129, k38_270
  // counted there: 10 to 12 in the front row, one hand apart, nearly all red. A few more stand behind them, there the shops of the game leave no room
  ...[[30.4, 'r', 153], [31.3, 'r', 148], [32.2, 'r', 151], [33.1, 'b', 146], [34, 'r', 150], [34.9, 'r', 154], [35.8, 'r', 148], [36.7, 'r', 151], [37.6, 'r', 147], [38.5, 'b', 152], [39.4, 'r', 149], [40.3, 'r', 153]].map(([e, c, h]) => [c, e, 1.1 - (e - 30) * .195, h]),
  ['r', 8.3, -6.6, 8], ['b', 9.3, -6.8, 352], ['b', 10.4, -7.2, 20], ['r', 11.4, -7.5, 350], // Rahat Pharmacy and the printing house: k10_0, aug26_kohati_309. Towards Saidpur Road there is no room beside the asphalt
  ['r', -22.7, 13, 205], ['r', -26.2, 12.9, 214], ['b', -29.4, 12.8, 150], ['b', -17, 15.2, 170], // before the food shops: j21_180, centre_270
  ['r', -24, -2, 12], ['r', -22.9, -2.3, 350], ['b', -21.7, -2.4, 5], // before Al Shifa: centre_270, j21_90
];
const BENCHES = [[-19.4, 14.4, 8], [47.6, -14.8, 170]]; // before Nasrullah: centre_180. Before the yellow shutters: aug26_kohati_354
/** who, e, s, pose, looks to e, s; seat: on the bench with this number */
const PEOPLE = [
  [0, -19.9, 14.5, 'sit', -19.9, 8, 0], [2, -18.8, 14.3, 'sit', -18.8, 8, 0], // they wait on the bench at the food shop: j21_180
  [3, -25.6, 14.6, 'stand', -25.4, 8], // in the door of the oil shop: j21_180
  [2, -27.2, -2.4, 'crouch', -26.6, 4], // before the counter of Al Shifa: j21_0
  [0, -8, -5.2, 'phone', -8.2, 2], // at the pole beside Kausar Medicos: centre_0
  [0, 4.6, -6.5, 'crouch', 5.4, -6.1], [3, 5.5, -6.2, 'crouch', 4.6, -6.5], // two men rest at the corner of Rahat Pharmacy: centre_90
  [2, 16, 3.5, 'stand', 18.2, 3.1], // beside the pickup: aug26_kohati_219
  [1, 42.6, -.9, 'stand', 41.3, -1.1], // at the end of the row of bikes: aug26_kohati_84
  [0, 47.4, -13.8, 'look', 47.7, -15], // at the bench before the shutters: aug26_kohati_354
  [0, -11.6, 18.4, 'crouch', -10.8, 18.8], [1, -10.7, 18.9, 'crouch', -11.6, 18.4], // before M Ismail: centre_180
];
const spot = (e, s) => [MARK[0] + e, MARK[1] + s];
/** does one of these bikes stand right before this front? Then its goods stay inside, on the ground there is no room for them */
export const flush = f => BIKES.some(([, e, s]) => { const [x, z] = spot(e, s), dx = x - f.a[0], dz = z - f.a[1], u = dx * f.rx + dz * f.rz, d = dx * f.nx + dz * f.nz; return u > -.5 && u < f.len + .5 && d > 0 && d < 2.8; });
/** is this one of the people of the list? They may stand up to 1 m from their place */
export const inList = (x, z) => PEOPLE.some(([, e, s]) => Math.hypot(MARK[0] + e - x, MARK[1] + s - z) < 1.1);

/** a seed for which choose() of city/parked.js takes this model and a clean paint of this sort */
const PAINT = { white: (r, g, b) => Math.min(r, g, b) > 220, cream: (r, g, b) => r > 220 && b < 215, silver: (r, g, b) => Math.abs(r - 180) < 6 && b > r, blue: (r, g, b) => r < 165 && b > r + 15 };
function carSeed(t, model, paint, id) {
  for (let n = 0; n < 20000; n++) {
    const seed = id + '.' + n, q = dice('parked' + (dice(t + seed)() * 1e6 | 0)), list = Object.entries(FIT[t]); let k = q() * list.reduce((a, b) => a + b[1], 0), m = list[0][0]; for (const [name, v] of list) if ((k -= v) < 0) { m = name; break; }
    if (m !== model) continue; const c = paintFor(m.replace('park-', ''), q); if (PAINT[paint](c >> 16, c >> 8 & 255, c & 255) && !q.is(.5)) return seed;
  } throw Error('no seed for ' + model + ' ' + paint);
}
/** a seed for a red or a black CD 70 or CG 125. bikeLooks() looks at the bikes that stand there already, so they are asked too */
function bikeSeed(had, x, z, colour, id) {
  const at = { t: 'bike', x: Math.round(x * 100) / 100, z: Math.round(z * 100) / 100 }, near = had.filter(o => o.t === 'bike'); for (let n = 0; n < 400; n++) { const o = bikeLooks([...near, { ...at, seed: id + '.' + n }]).at(-1); if (o.model < 2 && (colour === 'r' ? o.paint < 4 : o.paint > 3 && o.paint < 7)) return id + '.' + n; } return id;
}
const NARROW = [-.3, .3, -.98, .98, 1.38], NEAR = [0, .2, -.2, .4, -.4, .65, -.65, .9, -.9], STEPS = NEAR.flatMap(a => NEAR.map(b => [a, b])).sort((a, b) => Math.hypot(...a) - Math.hypot(...b));
/** puts the list on the ground, before any rule. Whatever finds no room within 1.2 m of its place is named in lost */
export function placeList({ put, person, land, items, lost }) {
  const way = h => [Math.sin(h * Math.PI / 180), -Math.cos(h * Math.PI / 180)], free = c => c.tag === 'door' || c.tag === 'way' && /^way/.test(c.own); // the ways that the rules keep open
  const set = (name, e, s, make) => { for (const [a, b] of STEPS) { const it = make(...spot(e + a, s + b)); if (it) return it; } lost.push(`Banni Chowk: ${name} at ${e.toFixed(1)}, ${s.toFixed(1)} finds no room`); return null; };
  VANS.forEach(([model, paint, e, s, h], i) => { const [a, b] = way(h), seed = carSeed('van', model, paint, ID + i); set(model, e, s, (x, z) => put('van', x, z, a, b, seed, { real: true, kerb: .2, skip: free })); });
  BIKES.forEach(([c, e, s, h], i) => { const [a, b] = way(h), id = ID + (20 + i); set('bike ' + i, e, s, (x, z) => { const it = put('bike', x, z, -b, a, id, { real: true, kerb: .15, foot: NARROW, skip: free }); if (it) it.seed = bikeSeed(items(x, z).filter(o => o !== it), x, z, c, id); return it; }); });
  const benches = BENCHES.map(([e, s, h], i) => { const [a, b] = way(h); return set('bench', e, s, (x, z) => put('bench', x, z, b, -a, ID + (60 + i), { real: true, skip: free })); });
  PEOPLE.forEach(([kind, e, s, pose, e1, s1, seat], i) => { const b = benches[seat], [x1, z1] = spot(e1, s1), face = (x, z) => Math.atan2(x1 - x, z1 - z), o = { real: true, skip: c => free(c) || c.tag === 'front' && c.y0 > land(...spot(e, s)) + 1.6 /* a cloth over his head */ };
    if (seat === undefined) set('person ' + i, e, s, (x, z) => person(kind, x, z, face(x, z), POSE[pose], ID + 'who' + i, o));
    else if (b) { const u = i % 2 ? 1.25 : .42, x = b.x + b.rx * u - b.rz * .15, z = b.z + b.rz * u + b.rx * .15; if (!person(kind, x, z, Math.atan2(-b.rz, b.rx), POSE.sit, ID + 'who' + i, { ...o, with: 'bench' + b.seed, y: b.y, seat: .46 })) lost.push('Banni Chowk: nobody sits on the bench ' + seat); } });
}
