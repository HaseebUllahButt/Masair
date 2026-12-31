// Five places thing by thing, as pictures show them: Banni Chowk, Jamia Masjid Road, the first 130 m of Hamilton Road, Tyre Bazaar and Asghar Mall Road up to 1,738 m. No rule parks anything there.
// 1. Banni Chowk, street pictures of August and September 2026. Inside this circle no rule places anything at all.
// Metres east (e) and south (s) of the old mark of the tower, as in real-banni.js, read by eye with a van or a door as the scale: good to 1 or 2 m. h: the compass direction its front looks to.
// Seen but not made: a black van with a yellow roof (no such paint), a cart wrapped in cloth beside the parked vans, a goat, and a pickup at Rahat Pharmacy that would stand on the asphalt of the game.
import { CARS, FIT, FOOT } from '../city/sizes.js';
import { dice } from '../city/mesh.js';
import { bikeLooks } from '../city/bikeshapes.js';
import { paintFor } from '../ride/mix.js';
import { backOf } from '../models/rickshaw-backs.js';
import { POSE, KAMEEZ } from '../city/people.js';
import { LINE } from './real-tyre.js';
import { LINE as FORK } from './real-asghar.js';
import { at3 } from './real-asghar-3.js';
import { at4 } from './real-asghar-4.js';
import { at5 } from './real-asghar-5.js';

const MARK = [-275.2, -2392.78], ROUND = 50, ID = 'banni:real';
const round = (x, z) => Math.hypot(x - MARK[0], z - MARK[1]) < ROUND;
/** a thing of the five lists, by its seed */
export const onList = seed => /^(banni|jamia|hamilton|tyre|asghar):real/.test(seed);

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
/** is this one of the people of the lists? They may stand up to 1 m from their place */
export const inList = (x, z) => PEOPLE.some(([, e, s]) => Math.hypot(MARK[0] + e - x, MARK[1] + s - z) < 1.1) || HAM_PEOPLE.some(([, s, l]) => (([a, b]) => Math.hypot(a - x, b - z) < 1.6)(ham(s, l))) || TYRE_PEOPLE.some(([, s, l]) => (([a, b]) => Math.hypot(a - x, b - z) < 1.6)(tyr(s, l))) || ASG.people.some(([, s, l]) => (([a, b]) => Math.hypot(a - x, b - z) < 1.6)(asg(s, l))) || ASG3.people.some(([, s, l]) => (([a, b]) => Math.hypot(a - x, b - z) < 1.6)(at3(s, l))) || ASG4.people.some(([, s, l]) => (([a, b]) => Math.hypot(a - x, b - z) < 1.6)(at4(s, l))) || ASG5.people.some(([, s, l]) => (([a, b]) => Math.hypot(a - x, b - z) < 1.6)(at5(s, l)));

/** a seed for which choose() of city/parked.js takes this model and a clean paint of this sort. Beige: a dusty white */
const PAINT = { white: (r, g, b) => Math.min(r, g, b) > 220, cream: (r, g, b) => r > 220 && b < 215, silver: (r, g, b) => Math.abs(r - 181) < 7 && Math.abs(b - 186) < 9, blue: (r, g, b) => r < 165 && b > r + 15,
  grey: (r, g, b) => r > 90 && r < 135 && Math.abs(r - b) < 25, dark: (r, g, b) => Math.max(r, g, b) < 85, red: (r, g, b) => r > 130 && g < 90,
  teal: (r, g, b) => r < 70 && b > 90 && g > b - 5, beige: (r, g, b) => Math.min(r, g, b) > 220 /* a white one after years in the dust */ };
function carSeed(t, model, paint, id) {
  for (let n = 0; n < 20000; n++) {
    const seed = id + '.' + n, q = dice('parked' + (dice(t + seed)() * 1e6 | 0)), list = Object.entries(FIT[t]); let k = q() * list.reduce((a, b) => a + b[1], 0), m = list[0][0]; for (const [name, v] of list) if ((k -= v) < 0) { m = name; break; }
    if (m !== model) continue; const c = paintFor(m.replace('park-', ''), q); if (PAINT[paint](c >> 16, c >> 8 & 255, c & 255) && (paint === 'beige' ? q.is(.5) && q.in(.12, .45) > .33 : !q.is(.5))) return seed;
  } throw Error('no seed for ' + model + ' ' + paint);
}
/** the same for a rickshaw with this back (models/rickshaw-backs.js): 1 to 4 have a green body, 5 and 6 a yellow one */
function autoSeed(back, id) { for (let n = 0; n < 2000; n++) { const seed = id + '.' + n; if (backOf(dice('rickshaw' + seed)() * 1e6 | 0).back === back) return seed; } throw Error('no seed for the back ' + back); }
/** a seed for a red or a black CD 70 or CG 125. bikeLooks() looks at the bikes that stand there already, so they are asked too */
function bikeSeed(had, x, z, colour, id) {
  const at = { t: 'bike', x: Math.round(x * 100) / 100, z: Math.round(z * 100) / 100 }, near = had.filter(o => o.t === 'bike'); for (let n = 0; n < 400; n++) { const o = bikeLooks([...near, { ...at, seed: id + '.' + n }]).at(-1); if (o.model < 2 && (colour === 'r' ? o.paint < 4 : o.paint > 3 && o.paint < 7)) return id + '.' + n; } return id;
}
const NARROW = [-.3, .3, -.98, .98, 1.38], NEAR = [0, .2, -.2, .4, -.4, .65, -.65, .9, -.9], STEPS = NEAR.flatMap(a => NEAR.map(b => [a, b])).sort((a, b) => Math.hypot(...a) - Math.hypot(...b));
/** puts the list on the ground, before any rule. Whatever finds no room within 1.2 m of its place is named in lost */
function placeList({ put, person, land, items, lost }) {
  const way = h => [Math.sin(h * Math.PI / 180), -Math.cos(h * Math.PI / 180)], free = c => c.tag === 'door' || c.tag === 'way' && /^way/.test(c.own); // the ways that the rules keep open
  const set = (name, e, s, make) => { for (const [a, b] of STEPS) { const it = make(...spot(e + a, s + b)); if (it) return it; } lost.push(`Banni Chowk: ${name} at ${e.toFixed(1)}, ${s.toFixed(1)} finds no room`); return null; };
  VANS.forEach(([model, paint, e, s, h], i) => { const [a, b] = way(h), seed = carSeed('van', model, paint, ID + i); set(model, e, s, (x, z) => put('van', x, z, a, b, seed, { real: true, kerb: .2, skip: free })); });
  BIKES.forEach(([c, e, s, h], i) => { const [a, b] = way(h), id = ID + (20 + i); set('bike ' + i, e, s, (x, z) => { const it = put('bike', x, z, -b, a, id, { real: true, kerb: .15, foot: NARROW, skip: free }); if (it) it.seed = bikeSeed(items(x, z).filter(o => o !== it), x, z, c, id); return it; }); });
  const benches = BENCHES.map(([e, s, h], i) => { const [a, b] = way(h); return set('bench', e, s, (x, z) => put('bench', x, z, b, -a, ID + (60 + i), { real: true, skip: free })); });
  PEOPLE.forEach(([kind, e, s, pose, e1, s1, seat], i) => { const b = benches[seat], [x1, z1] = spot(e1, s1), face = (x, z) => Math.atan2(x1 - x, z1 - z), o = { real: true, skip: c => free(c) || c.tag === 'front' && c.y0 > land(...spot(e, s)) + 1.6 /* a cloth over his head */ };
    if (seat === undefined) set('person ' + i, e, s, (x, z) => person(kind, x, z, face(x, z), POSE[pose], ID + 'who' + i, o));
    else if (b) { const u = i % 2 ? 1.25 : .42, x = b.x + b.rx * u - b.rz * .15, z = b.z + b.rz * u + b.rx * .15; if (!person(kind, x, z, Math.atan2(-b.rz, b.rx), POSE.sit, ID + 'who' + i, { ...o, with: 'bench' + b.seed, y: b.y, seat: .46 })) lost.push('Banni Chowk: nobody sits on the bench ' + seat); } });
}

// 2. Jamia Masjid Road. One ride of 19 July 2024 gives a photo about every 10 m (KartaView 9179897, frames 015 to 068), and each parked vehicle and bike below stands in one of them.
// Metres of the road, counted from its west end, good to about 4 m; the turn is an estimate. In the frames 015 to 018, 022 to 024, 034, 052 and 055 the metres of the map were wrong: the order of the photos gives them.
// Not made: three jeeps, a dark Hiace and a red loader rickshaw (no such model), the light blue, light green and dark green paint of three cars. The fruit carts and cloth stalls of the photos (north side 200 to 305 m, 370 to 500 m, 600 to 650 m) stay out: the owner wants no carts.
// No room in the game: a white van at 634 m and a white box truck at 717 m north, a pickup at 688 m south, six bikes at the mouths of side lanes.
const HAMILTON = 1020614430, TYRE_WAY = 23526315, ASGHAR_WAY = 233822659, ASGHAR_WEST = 23013759, JAMIA = 'Jamia Masjid Road', END = 741; // from here on the circle of Banni Chowk
/** [metre, model, paint, how far the nose turns from the road to the shops, in degrees: over 90 it looks against the traffic of its side]. t: another sort of vehicle */
const NORTH = [[316, 'city', 'silver', 118], [321.5, 'corolla', 'white', 112], [327.5, 'corolla', 'white', 60], [357.5, 'every', 'white', 25], [413.5, 'park-raviLoad', 'white', 150], [420.5, 'bolan', 'white', 165], [426.5, 'park-raviLoad', 'white', 176],
  [461, 'alto', 'white', 20], [520, 'alto', 'white', 8], [566, 'park-raviLoad', 'white', 172], [583, 'swift', 'white', 10], [607.5, 'corolla', 'dark', 14], [617, 'civic', 'silver', 10], [625, 'alto', 'white', 170]];
const SOUTH = [[105, 'wagonr', 'grey', 8], [140.6, 'bolan', 'white', 176], [146.5, 'every', 'blue', 4], [153, 'wagonr', 'white', 6], [182, 'corolla', 'grey', 10], [199, 'alto', 'silver', 6] /* frames 021 and 022: 7 and 9 m farther on than the map says, or they stand before the wrong houses */,
  [317, 'mehran', 'dark', 22], [322.5, 'swift', 'dark', 26], [333, 'alto', 'silver', 14], [373, 'mehran', 'dark', 16], [385, 'alto', 'silver', 12], [426, 'bolan', 'white', 10], [434, 'cultus', 'white', 8], [447.5, 'every', 'white', 172],
  [536, 'mehran', 'grey', 12], [543.5, 'cultus', 'red', 10], [561, 'park-raviLoad', 'white', 170], [566, 'park-raviLoad', 'white', 8], [572.5, 'corolla', 'silver', 8], [585, 'alto', 'white', 6], [628, 'alto', 'silver', 10], [633, 'cultus', 'red', 12],
  [661, 'park-raviLoad', 'white', 172], [701, 'wagonr', 'dark', 176], [709.5, 'alto', 'grey', 12], [714.5, 'alto', 'white', 14], [727, 'corolla', 'silver', 10]];
const WAITING = [[1, 289, 'qingqi'], [1, 351, 'rickshaw'], [1, 364.5, 'qingqi'], [1, 368.5, 'rickshaw'], [1, 477.5, 'rickshaw'], [1, 482, 'rickshaw'], [1, 645.5, 'rickshaw'], [1, 649.5, 'rickshaw'], [1, 732, 'rickshaw'], [-1, 543, 'rickshaw']];
/** bikes, all with the back to the road. Rows: from, to, metres between two (under 1 m they stand close together, nearly at one angle, as in the frames 015 to 019). Then the single ones */
const ROWS = { '-1': [[100, 116.5, .85], [130, 153, .85], [154.5, 167, 1.3], [352, 362, 1.7]], 1: [[107.8, 117, .85], [126.4, 138, .85], [149.2, 150.1, .8]] };
const SINGLE = { '-1': [214.5, 219, 222, 226, 285, 444, 452, 458, 493, 499, 500.5, 513, 537, 539, 598, 599.5, 674, 677.5, 680.5, 692, 694, 697, 709, 711.5],
  1: [218, 221, 257, 259, 282, 357, 392.5, 397, 437, 440, 443, 459, 462, 485, 488, 496, 498.5, 501, 509, 511.5, 513, 531, 555, 558.5, 596, 600, 601.5, 603, 667, 669, 671.5, 674, 681] };
/** ESTIMATED: no photo looks at the first 100 m. A few bikes in threes, as in the photos that follow, so that the road is one whole */
for (const [sg, at] of [[-1, [18, 43, 69, 88]], [1, [24, 51, 82]]]) for (const s of at) SINGLE[sg].push(s, s + 1.2, s + 2.5);

// 3. Hamilton Road, 0 to 130 m, with the corner at the gate of Raja Bazaar. gt3: picture at the gate, August 2026, looks west. tyre: photo 2014038521 of 19 July 2024, looks from Tyre Bazaar to the crossing at 130 m.
// [metres west of the start of the road, metres north of its line, ..., the way the nose looks: 0 west, 90 north, -90 south], read by eye, good to 1 or 2 m. In gt3 the traffic runs about 4 m farther south than the
// asphalt of the game: what stands on that asphalt in the picture stands beside it here, before the same house. Between 30 and 110 m no picture shows what is parked there: nothing.
// Left out: the carts, umbrellas, workers and their tools (the owner's word), a rickshaw behind the blocks, and a second row of bikes at Tyre Bazaar that would stand on the asphalt.
const HAM_LINE = [-882.01, -1824.7, -.9978, -.0669], ham = (s, l) => [HAM_LINE[0] + HAM_LINE[2] * s - HAM_LINE[3] * l, HAM_LINE[1] + HAM_LINE[3] * s + HAM_LINE[2] * l];
const HAM_BIKES = [ // r = red, b = black, c = an old black bicycle
  ['c', -16.9, 3.6, 95], ['r', -13.9, 3.5, 100], ['r', -8.8, 3.6, -12], // before the shop with the paper flowers: gt3
  ['r', .8, -12.9, -35], // before the orange corner house: gt3
  ['c', 116.9, 11.7, -140], ['r', 117.2, 10.7, -145], ['r', 117.8, 9.9, -148], ['b', 118.4, 9.1, -143], ['r', 118.9, 8.3, -146], ['b', 119.5, 7.5, -150], ['r', 120, 6.7, -144], // at the corner of Tyre Bazaar, close together: tyre
];
/** who, metres west, metres north, pose, looks to; on: sits on this bike of the list */
const HAM_PEOPLE = [
  [5, -12.3, 4.4, 'look', -12.3, 7], [4, -11.4, 4.4, 'look', -11.4, 7], // two women choose paper flowers: gt3
  [3, 5.2, 4.6, 'look', 6.4, 8], [6, 6, 4.8, 'stand', 5.2, 4.6], // a man with a rucksack and a boy at the old corner house: gt3
  [0, -4.7, -14.45, 'talk', -4.7, -15.1], [1, -4.7, -15.1, 'talk', -4.7, -14.45], [2, -3.4, -14.8, 'crouch', -4.7, -14.8], // men beside the orange house: gt3. Its reserved ground ends at -14.1
  [3, 2.4, -14.7, 'look', 2.4, -17], [0, 3.7, -14.8, 'crouch', 3.9, -10], [2, 4.6, -14.7, 'crouch', 3.7, -14.8], // one before the shutter, two rest on the step: gt3
  [0, 116.2, 12.6, 'look', 116.9, 11.7], [3, 118.9, 8.3, 'ride', 0, 0, 8], // the owner of a bike, and one who rests on his: tyre
];

// 4. Tyre Bazaar, all 168 m: 17 photos of one ride, Friday 19 July 2024, 14:45, KartaView 2014038265 to 2014038521 (the last three digits stand behind each group). Most shops are shut at this hour.
// [metres from Hamilton Road, metres beside the line as in real-tyre.js: south-east more than 0, ..., the way the nose looks: 0 to the chowk, 90 south-east, 180 to Hamilton Road, -90 north-west], good to about 3 m.
// North-west only about 1.2 m lie between the asphalt of the game and the walls, in the photos about 3 m. So the bikes there stand nearly along the road, and three parked vehicles find no room:
// a white pickup with a high frame at 18 to 23 m, a big blue box truck at 67 to 75 m, an old grey van at 113 to 117 m. Also left out: tyres and tools on the walk, carts and umbrellas (the owner's word), all that drives.
const onto = L => (s, l) => { const [s0, x, z, c, d] = L.findLast(q => s >= q[0]) ?? L[0]; return [x + c * (s - s0) - d * l, z + d * (s - s0) + c * l]; }, tyr = onto(LINE);
/** metre, beside, what, model, paint, nose */
const TYRE_CARS = [
  [48, 5, 'car', 'swift', 'white', 0], // a small white SUV, its front to the chowk: 409, 425, 441, 457
  [60, -4.7, 'van', 'alto', 'red', 0], // 409
];
const TYRE_BIKES = [
  ['b', 18.9, 5.3, 74], ['r', 19.9, 5.3, 86], ['b', 21.4, 5.3, 97], ['r', 22.7, 5.3, 80], // four beside the row at the tile house, the back to the road: 473, 489
  ['r', 42, 5.1, 120], ['b', 43, 5.1, 116], // at the pole before the SUV: 457, 441
  ['r', 142.4, 6, -70], ['r', 147.8, 6.4, 70], ['r', 151.6, 7, 25], // before the charcoal house and the corner house: 281, 297
  ['b', 24.2, -4.7, 188], // 489
  ['b', 28.4, -4.7, -168], ['r', 30.5, -4.7, -172], ['b', 34.7, -4.7, -170], // before the snack shop: 409, 441, 457
  ['b', 38.6, -4.7, -165], ['r', 42.2, -4.7, 165], // at the pole with the transformer, before the bare wall: 457
  ['r', 123, -4.6, -172], ['b', 131.9, -4.5, -170], ['b', 134, -4.5, -174], // before the shoe market and the tyre shop: 297, 313
];
/** who, metre, beside, pose, looks to */
const TYRE_PEOPLE = [
  [0, 41.1, 4.4, 'look', 42, 5.1], [3, 41, 5.2, 'look', 42, 5.1], [2, 40.3, 4.8, 'look', 42, 5.1], [6, 40.2, 5.5, 'look', 42, 5.1], [1, 39.6, 4.3, 'look', 42, 5.1], [3, 39.4, 5.1, 'look', 42, 5.1], [0, 38.8, 4.7, 'look', 42, 5.1], // six men and a boy look at one bike: 457
  [2, 86, 4.5, 'crouch', 86, 0], [3, 86.9, 4.5, 'crouch', 86, 0], // two rest on the kerb: 361, 393
  [3, 143.5, 6, 'look', 142.4, 6], [0, 144.4, 5.6, 'talk', 145.4, 6.6], [2, 145.4, 6.6, 'crouch', 144.4, 5.6], [3, 148.6, 6.8, 'look', 147.8, 6.4], // at the bikes before the charcoal house: 281, 297
  [0, 117.6, -4.5, 'talk', 118.4, -4.5], [3, 118.4, -4.5, 'talk', 117.6, -4.5], // two of the four men who stand before the old van: 313, 345
  [2, 136, -4.5, 'stand', 136, 0], // in the door of the tyre shop: 297, 313
  [2, 74.4, -4.6, 'stand', 74.4, 0], [1, 72.6, -5, 'crouch', 72.6, 0], // before the shut shops: 377, 393
  [0, 56.4, -4.7, 'look', 56.4, -8], // at the shop with the rims: 409
  [3, 43.7, -4.5, 'talk', 44.5, -4.5], [0, 44.5, -4.5, 'talk', 43.7, -4.5], [2, 40.2, -5, 'crouch', 40.2, 0], [1, 37.4, -4.5, 'phone', 37.4, 0], // at the red bike, before the bare wall, at the pole: 441, 457
];

// 5. Asghar Mall Road, part 1, 0 to 291 m from the fork at Murree Road: 35 photos of one ride, Sunday 30 June 2024, about 18:00, KartaView 9103993. The ride passes both ways, so what stands at one place twice is parked.
// [metres from the fork, metres beside the middle as in real-asghar.js: north more than 0, kind, model, paint (of a rickshaw: its back), the way the nose looks: 0 west, 90 north, 180 to Murree Road], good to about 4 m. The three lanes in the south and the
// two service roads in the north stay free. Between the asphalt and the walls lie about 2 m: bikes stand at an angle, everything else along the road.
// Left out, no such model: a double cabin pickup at 160 m north, a white Fortuner with three people behind it at 188 m south, two loader rickshaws. No room: a van and a hatchback in the lanes, a small truck in the lane at 102 m,
// two pale Mehrans at the lane at 280 m, the second row of the bike shop, five bikes behind the cars at 51 to 60 m. Out by the owner's word: food stalls, a fruit stall, sacks and racks on the walk.
const asg = onto(FORK);
const ASGHAR_CARS = [
  [24.8, 7.6, 'van', 'alto', 'white', 180], [21.1, 7.6, 'van', 'mehran', 'white', 180], // at the corner
  [33.4, 7.45, 'qingqi', '', '', 180], [36.7, 7.45, 'qingqi', '', '', 180], [40, 7.45, 'qingqi', '', '', 180], [43.3, 7.45, 'qingqi', '', '', 180], // the Qingqi stand
  [87.7, 7.5, 'van', 'mehran', 'white', 180], [92, 7.5, 'van', 'bolan', 'cream', 180], [96.8, 7.5, 'rickshaw', '', 2, 180], [109, 7.62, 'car', 'swift', 'blue', 180], [117.6, 7.5, 'car', 'city', 'white', 180],
  [138.4, 7.5, 'rickshaw', '', 5, 180], [143.4, 7.6, 'car', 'corolla', 'white', 0], [153, 7.5, 'van', 'park-raviLoad', 'white', 180], [165, 7.6, 'car', 'cultus', 'red', 180], [188, 7.5, 'van', 'mehran', 'cream', 180], [199, 7.6, 'car', 'corolla', 'dark', 180],
  [231, 10.6, 'car', 'wagonr', 'white', 95], [238.4, 8.2, 'van', 'alto', 'white', 176], [243, 8.4, 'van', 'mehran', 'white', 184], // on the open ground before the yellow yard wall
  [252.8, 10.6, 'car', 'oldcorolla', 'grey', 86], [255.8, 10.9, 'car', 'cultus', 'white', 93], [260.2, 7.45, 'van', 'mehran', 'white', 0], [264.9, 7.42, 'rickshaw', '', 4, 180], [270.6, 7.45, 'van', 'mehran', 'red', 180], [279, 7.45, 'van', 'alto', 'white', 180], // the workshop under the trees
  [34.6, -7.4, 'van', 'every', 'white', 180], [41.2, -7.5, 'car', 'swift', 'white', 180], [48, -7.58, 'car', 'civic', 'silver', 180], [53.2, -7.4, 'van', 'alto', 'white', 0], [57.3, -7.58, 'car', 'wagonr', 'dark', 0], [62.6, -7.4, 'van', 'every', 'blue', 0],
  [68, -7.58, 'car', 'wagonr', 'white', 0], [77.6, -7.4, 'van', 'mehran', 'white', 180], [82.2, -7.4, 'van', 'every', 'white', 0], [86, -7.6, 'car', 'swift', 'blue', 180], [90.9, -7.55, 'car', 'corolla', 'dark', 0], // before the jewellers
  [126.2, -7.4, 'rickshaw', '', 3, 180], [155, -7.62, 'car', 'city', 'white', 0], [176.6, -7.62, 'car', 'corolla', 'silver', 0], [233.3, -7.42, 'van', 'bolan', 'blue', 0], [243.4, -7.5, 'rickshaw', '', 6, 0],
  [250.6, -7.5, 'van', 'mehran', 'white', 0], [255, -7.5, 'van', 'mehran', 'cream', 0], [269.4, -7.5, 'rickshaw', '', 6, 180], [272.6, -7.5, 'rickshaw', '', 5, 180],
];
const ASGHAR_BIKES = [
  ['r', 27.4, 8.6, 60], ['r', 28.6, 8.8, 72], // on the paved ground at the corner
  ['r', 44.7, -7.58, -40], ['r', 94.4, -7.62, -38], ['b', 95.5, -7.64, -40], ['r', 117.4, -7.66, -40], ['b', 118.5, -7.66, -38], ['r', 119.6, -7.66, -41], ['b', 122.1, -7.66, -40], ['r', 123.3, -7.66, -37],
  ['b', 142.8, -7.64, -40], ['r', 143.9, -7.64, -38], ['r', 160.2, -7.64, -41], ['b', 161.3, -7.64, -39], ['r', 186.2, -7.66, -40], ['r', 187.3, -7.66, -38], ['r', 239.6, -7.66, -40],
  ...[...Array.from({ length: 10 }, (_, i) => 197.4 + i * 1.07), ...Array.from({ length: 6 }, (_, i) => 210.6 + i * 1.07)].map((s, i) => ['rrbrrrbrrrrbrrbr'[i], s, -7.66, [-39, -41, -38, -40, -41][i % 5]]), // the bike shop, a pole stands between
];
const ASGHAR_PEOPLE = [
  [1, 26.4, 8.6, 'look', 27.4, 8.6], // at the bikes at the corner
  [0, 45.4, 7.2, 'talk', 46, 7.8], [2, 46, 7.8, 'talk', 45.4, 7.2], [3, 48.4, 7.4, 'stand', 48.4, 0], // drivers of the Qingqi stand
  [5, 94.7, 7.3, 'stand', 94.7, 0], [0, 114.6, 7.4, 'look', 116, 7.6], [1, 121.4, 8, 'stand', 121.4, 0],
  [0, 195.5, 7.3, 'look', 197, 7.6], [3, 195.6, 8, 'look', 197, 7.6], // at the front of the dark Corolla
  [0, 275.2, 7.6, 'look', 273.4, 8.6], [2, 282, 7.5, 'crouch', 280.5, 7.6], [3, 283.6, 7.6, 'talk', 284.4, 7.7], [0, 284.4, 7.7, 'talk', 283.6, 7.6], // men of the workshop
  [0, 50.8, -7.2, 'talk', 50.9, -7.9], [2, 50.9, -7.9, 'talk', 50.8, -7.2], [3, 74.6, -7.8, 'stand', 74.6, 0], // before the jewellers
  [0, 113.6, -7.7, 'talk', 114.4, -7.6], [1, 114.4, -7.6, 'talk', 113.6, -7.7], [2, 115.6, -8, 'stand', 115.6, 0], [0, 122.1, -7.6, 'ride', 0, 0, 8], // at the flour shop
  [2, 145.6, -7.5, 'talk', 146.4, -7.6], [0, 146.4, -7.6, 'talk', 145.6, -7.5], [1, 148, -7.9, 'crouch', 148, 0], [3, 149.4, -7.7, 'stand', 149.4, 0], // at the general store
  [0, 158, -8, 'look', 158, -10], [3, 185, -7.6, 'look', 186.2, -7.6], [0, 196.2, -7.6, 'look', 197.6, -7.6], [2, 217.2, -7.7, 'look', 215.8, -7.6], // the last two at the bike shop
  [0, 237.7, -7.6, 'talk', 238.4, -7.9], [1, 238.4, -7.9, 'talk', 237.7, -7.6],
];

// Part 2, 291 to 560 m: 25 more photos of the same ride. Left out, no such model: two loader rickshaws, at 321 and 532 m south. The two cars at 343 and 348 m wear a cloth in the photos.
const ASGHAR2_CARS = [
  [301, 7.6, 'car', 'cultus', 'white', 180], [308, 11.4, 'car', 'corolla', 'dark', 100], [342.6, 7.6, 'car', 'cultus', 'grey', 180], [347.6, 7.6, 'car', 'corolla', 'dark', 180], [353.2, 7.5, 'van', 'bolan', 'white', 180], [358.4, 7.8, 'hiace', 'park-hiaceDoor', 'cream', 180],
  [394.8, 7.7, 'car', 'cultus', 'white', 180], [408.6, 7.5, 'rickshaw', '', 2, 180], [418.8, 7.7, 'car', 'cultus', 'dark', 180], [433.4, 7.5, 'rickshaw', '', 2, 180], [437.4, 7.5, 'rickshaw', '', 3, 180], [451.6, 7.7, 'car', 'city', 'white', 180],
  [468.2, 7.4, 'rickshaw', '', 5, 180], [472, 7.4, 'van', 'alto', 'white', 180], [496, 7.7, 'car', 'civic', 'white', 180], [518.4, 7.6, 'car', 'wagonr', 'silver', 0],
  [288, -7.6, 'car', 'cultus', 'silver', 0], [292.2, -7.5, 'van', 'alto', 'white', 0], [309, -7.5, 'van', 'every', 'white', 0], [329, -7.5, 'rickshaw', '', 1, 0], [347.2, -7.6, 'car', 'swift', 'silver', 180], [377, -7.5, 'rickshaw', '', 3, 0],
  [399.8, -7.55, 'car', 'corolla', 'dark', 0], [404.6, -7.55, 'car', 'cultus', 'dark', 0], [423.2, -7.4, 'rickshaw', '', 4, 0], [429.6, -7.55, 'car', 'cultus', 'white', 0], [442, -7.55, 'car', 'swift', 'white', 0], [452.6, -7.4, 'rickshaw', '', 2, 0],
  [463.4, -7.5, 'rickshaw', '', 2, 0], [466.4, -7.5, 'rickshaw', '', 4, 0], [508.6, -7.7, 'car', 'city', 'silver', 180],
];
const ASGHAR2_BIKES = [
  ['r', 293, 7.75, 48], ['b', 294.1, 7.75, 44], ['r', 295.2, 7.75, 50], // under the tree
  ['b', 426.6, 7.72, 40], ['r', 427.8, 7.72, 38], ['b', 457.4, 7.66, 40], ['r', 458.5, 7.66, 38], ['r', 507.6, 7.62, 38], ['b', 508.8, 7.62, 40], ['r', 539.4, 7.7, 40],
  ['r', 296, -7.62, -40], ['b', 304, -7.62, -42], ['r', 333.4, -7.64, -40], ['b', 334.5, -7.64, -38], ['r', 335.6, -7.64, -41], ['r', 336.7, -7.64, -39], ['r', 363.4, -7.64, -40], ['b', 366.2, -7.64, -38], ['r', 367.4, -7.64, -41], ['r', 369, -7.64, -39],
  ['b', 394, -7.6, -40], ['r', 426, -7.6, -40], ['r', 458, -7.68, -38], ['b', 459.2, -7.68, -36], ['r', 500.6, -7.7, -42], ['b', 501.8, -7.7, -39], ['r', 514, -7.7, -44],
  ...[516.2, 517.3, 518.4, 520.9, 522, 523.1, 524.2, 526, 527.1, 528.2, 529.3].map((s, i) => ['rbrrbrbrrbrb'[i], s, -7.64, [-41, -39, -40][i % 3]]), // before the food shop, the back to the road
  ...[535.6, 536.7, 537.8, 538.9, 541.8, 542.9, 544, 545.1].map((s, i) => ['rrbrrrbr'[i], s, -7.62, [-39, -41, -38][i % 3]]),
  ...[[552, 8.2], [552.9, 7.7], [553.7, 7.3], [554.6, 6.9], [557.1, 5.6], [557.9, 5.1], [558.7, 4.7], [559.6, 4.2], [560.5, 3.8]].map(([s, l], i) => ['rrbrrrbrr'[i], s, l, 62 + [-9, 5, -4, 8, -6][i % 5]]), // before the bird shops, along the bend
];
const ASGHAR2_PEOPLE = [
  [0, 291.9, 7.9, 'look', 293, 7.7], [2, 296.8, 7.4, 'talk', 297.5, 7.7], [3, 297.5, 7.7, 'talk', 296.8, 7.4], [0, 398.2, 12, 'talk', 399, 12.2], [3, 399, 12.2, 'talk', 398.2, 12],
  [2, 431.4, 7.4, 'look', 433, 7.5], [0, 439.6, 7.6, 'stand', 439.6, 0], [1, 474.5, 7.4, 'look', 473.4, 7.4], [3, 499.6, 9.6, 'stand', 499.6, 0], [0, 537.8, 7.9, 'look', 539, 7.7],
  [0, 555.8, 6.7, 'look', 556.2, 8.4], [2, 556.2, 6.1, 'look', 556.8, 8], [3, 561.8, 3.4, 'talk', 562.6, 3.1], [0, 562.6, 3.1, 'talk', 561.8, 3.4], // at the bird shops
  [2, 338.2, -7.6, 'look', 337, -7.6], [1, 361.2, -8.1, 'stand', 361.2, 0], [3, 370.9, -8, 'stand', 370.9, 0], [0, 366.2, -7.6, 'ride', 0, 0, ASGHAR_BIKES.length + 17], [2, 372.6, -7.6, 'stand', 372.6, 0],
  [0, 474.4, -7.6, 'talk', 475.2, -7.7], [3, 475.2, -7.7, 'talk', 474.4, -7.6], [1, 512, -7.5, 'talk', 512.7, -7.9], [0, 512.7, -7.9, 'talk', 512, -7.5], [2, 511.9, -8.3, 'look', 512.7, -7.9],
  [3, 531.2, -8, 'crouch', 531.2, 0], [0, 534, -8.1, 'crouch', 534, 0],
];

// Part 3, 560 to 955 m, over the crossing with Saidpur Road at 727 m: 58 photos of the same ride, both ways, and 9 of 19 July 2024. [metres from the fork, metres beside the middle as at3() in real-asghar-3.js], good to about 6 m.
// Left out, no such model: three loader rickshaws, a truck with glass at 823 m and a small jeep at 658 m south. Out by the owner's word: tents with melons, fruit carts, a drinks stall, trailers for donkeys.
const ASGHAR3_CARS = [
  [576, 7.27, 'qingqi', '', '', 180], [772, 6.41, 'van', 'park-raviLoad', 'white', 180], [797, 6.3, 'rickshaw', '', 1, 0], [812.4, 6.31, 'van', 'mehran', 'silver', 180], [846, 6.26, 'van', 'alto', 'blue', 180], [895.4, 6.2, 'rickshaw', '', 1, 180], [902.4, 6.2, 'rickshaw', '', 2, 180], [928, 10.6, 'rickshaw', '', 2, 180],
  [595.6, -7.4, 'rickshaw', '', 3, 180], [666.2, -7.26, 'van', 'every', 'white', 0], [679, -7.46, 'car', 'corolla', 'silver', 0], [744, -5.97, 'qingqi', '', '', 0], [753.6, -6.02, 'qingqi', '', '', 0], [757.4, -6.02, 'qingqi', '', '', 0], [776.8, -6.0, 'rickshaw', '', 4, 0], [781.6, -6.0, 'rickshaw', '', 3, 0], [784.8, -6.0, 'rickshaw', '', 2, 0],
  [794.6, -6.11, 'van', 'alto', 'white', 0], [803, -6.1, 'rickshaw', '', 4, 0], [830.2, -6.26, 'van', 'park-raviLoad', 'blue', 0], [839, -6.15, 'rickshaw', '', 2, 0], [844.4, -6.15, 'rickshaw', '', 6, 0], [852.4, -6.52, 'truck', '', '', 0], [883, -6.15, 'rickshaw', '', 1, 0],
];
const ASGHAR3_BIKES = [
  ['b', 567, 7.52, 36], ['r', 579.6, 7.45, 34], ['r', 594.2, 7.62, 36], ['b', 595.3, 7.6, 34], ['r', 597.4, 7.63, 37], ['b', 599.6, 7.61, 35], ['r', 646, 7.82, 36], ['b', 648.2, 7.8, 34], ['b', 650.4, 7.83, 37], ['r', 651.5, 7.81, 35], ['r', 656, 7.82, 36], ['r', 657.1, 7.8, 34], ['b', 658.2, 7.83, 37], ['r', 659.3, 7.81, 35], ['b', 660.4, 7.82, 36], ['r', 674.5, 7.77, 36], ['b', 675.6, 7.75, 34], ['r', 676.7, 7.78, 37], ['r', 677.8, 7.76, 35], ['b', 682.4, 7.72, 36], ['r', 683.5, 7.7, 34],
  ['r', 691, 7.77, 36], ['r', 692.1, 7.75, 34], ['b', 693.2, 7.78, 37], ['r', 694.3, 7.76, 35], ['r', 695.4, 7.77, 36], ['b', 696.5, 7.75, 34], ['r', 702.4, 7.72, 36], ['b', 703.5, 7.7, 34], ['r', 704.6, 7.73, 37], ['r', 765, 6.57, 36], ['r', 783.6, 6.57, 36], ['b', 784.7, 6.55, 34], ['r', 785.8, 6.58, 37], ['r', 791, 6.57, 36], ['r', 800.4, 6.52, 36], ['r', 801.5, 6.5, 34], ['b', 802.6, 6.53, 37], ['r', 803.7, 6.51, 35], ['r', 808.6, 6.47, 36],
  ['b', 817, 6.47, 36], ['r', 819.2, 6.4, 34], ['r', 823, 6.43, 37], ['b', 826.6, 6.42, 36], ['r', 832.6, 6.4, 34], ['b', 835.2, 6.43, 37], ['r', 839.6, 6.41, 35], ['b', 865, 6.37, 36], ['r', 878, 6.42, 36], ['b', 879.1, 6.4, 34], ['r', 880.2, 6.43, 37], ['r', 898.3, 6.42, 36], ['r', 908.6, 6.42, 36], ['r', 909.7, 6.4, 34], ['b', 910.8, 6.43, 37], ['b', 913, 6.42, 36], ['r', 914.1, 6.4, 34], ['r', 915.2, 6.43, 37], ['b', 935.8, 6.42, 36], ['r', 940.4, 6.35, 34],
  ['r', 570.6, -7.72, -36], ['b', 571.7, -7.7, -34], ['r', 572.8, -7.73, -37], ['r', 573.9, -7.71, -35], ['b', 585, -7.67, -36], ['r', 590.8, -7.65, -34], ['r', 621, -8.6, -36], ['r', 682.6, -7.47, -36], ['b', 683.7, -7.45, -34], ['r', 684.8, -7.48, -37], ['r', 688, -7.47, -36], ['b', 689.1, -7.45, -34], ['r', 690.2, -7.48, -37], ['r', 691.3, -7.46, -35], ['b', 692.4, -7.47, -36], ['b', 698.2, -7.47, -36], ['b', 699.3, -7.45, -34], ['r', 700.4, -7.48, -37], ['r', 705.4, -7.47, -36], ['r', 706.5, -7.45, -34], ['b', 708.6, -7.48, -37], ['r', 709.7, -7.46, -35], ['r', 713.2, -7.47, -36], ['b', 714.3, -7.45, -34], ['r', 715.4, -7.48, -37], ['r', 716.5, -7.46, -35], ['b', 717.6, -7.47, -36],
  ['b', 787.6, -6.22, -36], ['r', 788.7, -6.2, -34], ['r', 812, -6.32, -36], ['b', 813.1, -6.3, -34], ['r', 814.2, -6.38, -37], ['r', 824.8, -6.37, -36], ['r', 869.6, -6.42, -36], ['b', 870.7, -6.35, -34], ['r', 872.8, -6.38, -37], ['r', 898.4, -6.37, -36], ['r', 899.5, -6.35, -34], ['b', 900.6, -6.38, -37], ['b', 906, -6.37, -36], ['b', 913.4, -6.37, -36], ['b', 914.5, -6.35, -34], ['r', 924, -6.37, -36], ['b', 925.1, -6.4, -34], ['r', 926.2, -6.43, -37], ['r', 935, -6.42, -36], ['r', 936.1, -6.4, -34], ['b', 937.2, -6.43, -37], ['r', 939.4, -6.41, -35], ['b', 941.6, -6.42, -36], ['r', 946.4, -6.4, -34],
];
const ASGHAR3_PEOPLE = [
  [0, 568.4, 7.55, 'look', 567, 7.55], [3, 592.4, 7.8, 'stand', 592.4, 0], [1, 640.2, 7.9, 'stand', 640.2, 0], [2, 685.2, 8.05, 'crouch', 685.2, 0], [0, 698.2, 7.8, 'look', 696.6, 7.8], [3, 805.2, 6.55, 'look', 803.8, 6.55], [0, 815.2, 6.4, 'look', 813.9, 6.3], [2, 863.4, 6.5, 'look', 864.8, 6.4],
  [0, 889.4, 6.7, 'crouch', 889.4, 0], [3, 890.6, 6.7, 'crouch', 890.6, 0], [1, 916.8, 6.35, 'talk', 917.6, 6.55], [0, 917.6, 6.55, 'talk', 916.8, 6.35], [2, 940.4, 6.4, 'ride', 0, 0, 59], [0, 941.9, 6.4, 'phone', 941.9, 0], [3, 942.8, 6.6, 'look', 940.6, 6.3],
  [0, 645.2, -7.35, 'talk', 646, -7.55], [2, 646, -7.55, 'talk', 645.2, -7.35], [1, 694.2, -7.45, 'look', 692.6, -7.45], [3, 704, -7.7, 'stand', 704, 0], [0, 708.6, -6.4, 'ride', 0, 0, 80], [0, 746.2, -6.1, 'look', 745.2, -6.0], [2, 863.4, -6.55, 'stand', 863.4, 0], [5, 880.2, -6.7, 'stand', 880.2, 0], [0, 947.7, -6.45, 'look', 946.6, -6.45],
];

// Part 4, 955 to 1,383 m, from Holy Family Road to the side road at 1,383 m: 69 photos of the same ride, both ways, and 34 of 19 July 2024. The same places as at4() in real-asghar-4.js, good to about 6 m.
// Left out, no such model: a tractor with a blue trailer at 990 m south, two scooters (bikes stand there), dark rickshaw backs. Out by the owner's word: a juice stall, tents with vegetables and sacks, a food stand, a melon cart, clothes on the wall.
const ASGHAR4_CARS = [
  [1009, 6.26, 'van', 'bolan', 'white', 180], [1024, 6.2, 'rickshaw', '', 5, 0], [1057, 6.41, 'car', 'city', 'white', 0], [1070, 9, 'car', 'cultus', 'dark', 90], [1091, 6.26, 'van', 'alto', 'silver', 180], [1117, 6.41, 'car', 'corolla', 'dark', 180], [1140, 6.2, 'rickshaw', '', 4, 180], [1178, 6.2, 'rickshaw', '', 2, 180],
  [1231.5, 6.43, 'truck', '', '', 180], [1257, 6.26, 'van', 'every', 'white', 180], [1272.5, 6.2, 'rickshaw', '', 3, 180], [1280.5, 6.2, 'rickshaw', '', 1, 180], [1287.5, 6.2, 'rickshaw', '', 6, 180], [1294, 6.26, 'van', 'every', 'white', 0], [1312, 6.26, 'van', 'alto', 'silver', 0],
  [1018, -6.41, 'car', 'corolla', 'dark', 0], [1093, -6.41, 'car', 'corolla', 'white', 0], [1106, -6.26, 'van', 'park-raviLoad', 'white', 180], [1208, -11, 'qingqi', '', '', -70], [1213.8, -9.2, 'van', 'every', 'white', -45], [1219.5, -6.41, 'car', 'city', 'white', 0], [1223.4, -9.8, 'car', 'cultus', 'grey', -50], [1228.4, -10.4, 'truck', '', '', -55],
  [1262.5, -6.41, 'car', 'cultus', 'red', 0], [1262.2, -9, 'car', 'corolla', 'white', 0], [1262.6, -11.6, 'car', 'city', 'white', 0],
];
const ASGHAR4_BIKES = [
  ['r', 963, 6.42, 36], ['r', 966.5, 6.4, 34], ['b', 971, 6.43, 37], ['b', 974.5, 6.41, 35], ['r', 979, 6.42, 36], ['b', 1005, 6.42, 36], ['b', 1013.5, 6.42, 36], ['r', 1014.6, 6.4, 34], ['r', 1015.7, 6.43, 37], ['b', 1016.8, 6.41, 35], ['b', 1017.9, 6.42, 36], ['b', 1019, 6.4, 34], ['r', 1020.1, 6.43, 37], ['b', 1028.2, 6.42, 36], ['b', 1029.3, 6.4, 34], ['r', 1030.4, 6.43, 37], ['b', 1031.5, 6.41, 35],
  ['r', 1043, 6.42, 36], ['b', 1044.1, 6.4, 34], ['b', 1046, 6.43, 37], ['r', 1048.6, 6.41, 35], ['b', 1050.8, 6.42, 36], ['b', 1051.9, 6.4, 34], ['r', 1064, 6.42, 36], ['b', 1074.6, 6.42, 36], ['b', 1077, 6.4, 34], ['r', 1079.2, 6.43, 37], ['b', 1094.6, 6.42, 36], ['r', 1095.7, 6.4, 34], ['b', 1096.8, 6.43, 37], ['r', 1098.8, 6.41, 35], ['b', 1099.9, 6.42, 36], ['r', 1101, 6.4, 34],
  ['r', 1121.4, 6.42, 36], ['b', 1122.5, 6.4, 34], ['r', 1124.8, 6.43, 37], ['b', 1127.6, 6.41, 35], ['r', 1159, 6.42, 36], ['b', 1200, 6.42, 36], ['r', 1212.4, 6.42, 36], ['b', 1215.4, 6.4, 34], ['b', 1216.5, 6.43, 37], ['r', 1217.6, 6.41, 35], ['b', 1218.7, 6.42, 36], ['b', 1237.6, 6.42, 36], ['r', 1238.7, 6.4, 34], ['b', 1268, 6.42, 36], ['b', 1276.6, 6.4, 34], ['r', 1345, 6.42, 36],
  ['r', 964.8, -6.42, -36], ['b', 966, -6.4, -34], ['b', 968.2, -6.43, -37], ['r', 980, -6.42, -36], ['r', 1013.4, -6.42, -36], ['b', 1030, -6.42, -36], ['r', 1034, -6.42, -36], ['b', 1035.1, -6.4, -34], ['r', 1036.2, -6.43, -37], ['b', 1040.4, -6.42, -36], ['b', 1041.5, -6.4, -34], ['r', 1042.6, -6.43, -37], ['b', 1043.7, -6.41, -35], ['b', 1044.8, -6.42, -36], ['r', 1048, -6.42, -36], ['b', 1049.1, -6.4, -34], ['r', 1050.2, -6.43, -37], ['b', 1055.4, -6.41, -35], ['r', 1056.5, -6.42, -36],
  ['b', 1058.6, -6.42, -36], ['b', 1059.7, -6.4, -34], ['r', 1061, -6.43, -37], ['r', 1066.2, -6.42, -36], ['b', 1067.3, -6.4, -34], ['b', 1072.6, -6.43, -37], ['r', 1073.7, -6.41, -35], ['b', 1074.8, -6.42, -36], ['b', 1080.4, -6.42, -36], ['r', 1084, -6.4, -34], ['b', 1110.4, -6.42, -36], ['b', 1111.5, -6.4, -34], ['r', 1112.6, -6.43, -37], ['r', 1115, -6.41, -35], ['r', 1126.4, -6.42, -36], ['b', 1129.4, -6.4, -34], ['b', 1130.5, -6.43, -37], ['r', 1148, -6.42, -36], ['r', 1177.4, -6.42, -36], ['b', 1183.4, -6.4, -34], ['r', 1192.4, -6.42, -36],
  ['r', 1271, -6.42, -36], ['b', 1272.1, -6.4, -34], ['b', 1273.2, -6.43, -37], ['r', 1274.3, -6.41, -35], ['r', 1275.4, -6.42, -36], ['b', 1276.8, -6.4, -34], ['b', 1277.9, -6.43, -37], ['r', 1279, -6.41, -35], ['r', 1281, -6.42, -36], ['b', 1283, -6.4, -34], ['b', 1296, -6.42, -36], ['b', 1297.6, -6.4, -34], ['r', 1298.7, -6.43, -37], ['b', 1301, -6.41, -35], ['r', 1303, -6.42, -36], ['b', 1309.8, -6.42, -36], ['r', 1316.6, -6.42, -36], ['r', 1317.7, -6.4, -34], ['b', 1318.8, -6.43, -37], ['r', 1320.6, -6.41, -35], ['r', 1321.7, -6.42, -36], ['r', 1325.6, -6.4, -34], ['b', 1326.7, -6.43, -37], ['r', 1328.4, -6.41, -35], ['b', 1331, -6.42, -36], ['r', 1334.4, -6.4, -34], ['r', 1336, -6.43, -37],
  ['r', 1357, -6.42, -36], ['r', 1365.8, -6.42, -36], ['r', 1366.9, -6.4, -34], ['b', 1368, -6.43, -37], ['r', 1370.8, -6.41, -35], ['b', 1371.9, -6.42, -36],
];
const ASGHAR4_PEOPLE = [
  [3, 963, 6.4, 'ride', 0, 0, 0], [1, 964.7, 6.45, 'talk', 963.4, 6.4], [2, 1021.8, 7.05, 'stand', 1021.8, 0], [0, 1064, 6.4, 'ride', 0, 0, 23], [1, 1074.6, 6.4, 'ride', 0, 0, 24], [3, 1093.4, 7.05, 'stand', 1093.4, 0], [0, 1220.3, 6.45, 'look', 1219, 6.4], [2, 1221.2, 6.75, 'talk', 1220.3, 6.45], [1, 1225.6, 6.55, 'stand', 1225.6, 0], [0, 1240.4, 6.45, 'stand', 1240.4, 0], [3, 1260.6, 6.45, 'stand', 1260.6, 0], [0, 1283.2, 6.45, 'talk', 1284.1, 6.65], [1, 1284.1, 6.65, 'talk', 1283.2, 6.45], [2, 1283.6, 7.25, 'talk', 1283.7, 6.55], [0, 1309.4, 6.35, 'look', 1310.6, 6.25],
  [1, 970, -6.45, 'talk', 970.9, -6.65], [0, 970.9, -6.65, 'talk', 970, -6.45], [2, 1031.8, -6.95, 'stand', 1031.8, 0], [3, 1044.8, -6.4, 'ride', 0, 0, 62], [3, 1052.4, -6.45, 'look', 1051, -6.4], [0, 1053.3, -6.65, 'look', 1054.6, -6.45], [2, 1063, -6.95, 'stand', 1063, 0], [0, 1071, -6.45, 'look', 1072.2, -6.4], [2, 1121, -7.15, 'stand', 1121, 0],
  [0, 1148, -6.4, 'ride', 0, 0, 85], [1, 1171, -7.15, 'stand', 1171, 0], [0, 1194.2, -6.45, 'look', 1193, -6.4], [1, 1216, -6.35, 'look', 1217.6, -6.35], [2, 1285, -6.55, 'crouch', 1283.8, -6.45], [0, 1286.2, -6.75, 'stand', 1286.2, 0], [0, 1323.6, -6.55, 'look', 1322.4, -6.45], [1, 1334.4, -6.4, 'ride', 0, 0, 114], [2, 1371.9, -6.4, 'ride', 0, 0, 121],
];

// Part 5, 1,383 to 1,738 m, from the side road at 1,383 m to the crossing with Bagh Sardaran Road: 73 photos, both rides to the west, 30 June and 19 July 2024. The same places as at5() in real-asghar-5.js, good to about 6 m.
// Left out, no such model: a loader rickshaw at 1,505 m south, a truck with drinks at 1,437 m south. Out by the owner's word: all fruit carts, hand carts and cloth roofs.
const ASGHAR5_CARS = [
  [1543, 7.61, 'car', 'cultus', 'grey', 180], [1618, 7.4, 'rickshaw', '', 5, 180], [1638, 7.46, 'van', 'every', 'white', 180], [1644, 7.61, 'car', 'city', 'white', 180], [1661, 7.46, 'van', 'mehran', 'white', 180], [1679, 7.4, 'rickshaw', '', 2, 180], [1725, 7.42, 'qingqi', 'park-qingqiFull', 'red', 180], [1728.2, 7.4, 'rickshaw', '', 6, 180], [1731.4, 7.42, 'qingqi', 'park-qingqiFull', 'teal', 180],
  [1398, -7.35, 'van', 'park-raviLoad', 'white', 0], [1405, -9.75, 'hiace', 'park-hiaceDoor', 'beige', -90], [1492, -8.75, 'car', 'cultus', 'red', -90], [1648, -7.46, 'van', 'park-raviLoad', 'white', 0], [1700, -7.46, 'van', 'bolan', 'white', 0], [1725, -7.61, 'car', 'cultus', 'silver', 0],
];
const ASGHAR5_BIKES = [
  ['b', 1433, 7.62, 36], ['r', 1562, 7.62, 36], ['b', 1563.1, 7.6, 34], ['r', 1571, 7.62, 36], ['b', 1588, 7.62, 36], ['r', 1595, 7.62, 36], ['b', 1654, 7.62, 36], ['r', 1666, 7.62, 36], ['r', 1667.1, 7.6, 34], ['b', 1669.4, 7.63, 37], ['r', 1671.8, 7.61, 35], ['r', 1712.4, 7.62, 36], ['b', 1713.5, 7.6, 34], ['r', 1716, 7.63, 37],
  ['r', 1597, -7.62, -36], ['b', 1603, -7.62, -36], ['b', 1640, -7.62, -36], ['b', 1669, -7.62, -36], ['r', 1675, -7.62, -36], ['b', 1682, -7.62, -36], ['r', 1685.4, -7.6, -34], ['r', 1695.8, -7.62, -36], ['r', 1716.4, -7.62, -36], ['b', 1717.5, -7.6, -34], ['b', 1719.8, -7.63, -37],
];
const ASGHAR5_PEOPLE = [
  [1, 1423.6, 7.85, 'look', 1424.5, 8.25], [0, 1424.5, 8.25, 'crouch', 1423.6, 7.85], [2, 1425.9, 8.3, 'crouch', 1424.6, 7.85], [0, 1433, 7.6, 'ride', 0, 0, 0], [1, 1564.3, 7.55, 'talk', 1565.2, 7.75], [5, 1565.2, 7.75, 'talk', 1564.3, 7.55], [3, 1588, 7.6, 'ride', 0, 0, 4], [0, 1655.4, 7.65, 'phone', 1656.5, 0], [1, 1717.4, 7.65, 'talk', 1718.3, 7.85], [0, 1718.3, 7.85, 'talk', 1717.4, 7.65],
  [4, 1604.3, -7.65, 'look', 1603.2, -7.55], [5, 1605.1, -7.95, 'talk', 1604.3, -7.65], [4, 1655, -8.15, 'look', 1655.2, -9.15], [5, 1656, -8.25, 'look', 1656.1, -9.15], [4, 1657.2, -8.05, 'talk', 1658.1, -8.25], [1, 1658.1, -8.25, 'talk', 1657.2, -8.05], [0, 1676.3, -7.65, 'crouch', 1675.2, -7.55], [2, 1677.6, -8.15, 'stand', 1677.6, 0], [3, 1736.8, -8.25, 'stand', 1736.8, 0],
];

const HAM = { name: 'Hamilton Road', id: 'hamilton:real', at: ham, along: () => HAM_LINE.slice(2), bikes: HAM_BIKES, people: HAM_PEOPLE, cars: [] };
const TYR = { name: 'Tyre Bazaar', id: 'tyre:real', at: tyr, along: s => (LINE.findLast(q => s >= q[0]) ?? LINE[0]).slice(3), bikes: TYRE_BIKES, people: TYRE_PEOPLE, cars: TYRE_CARS };
const ASG = { name: 'Asghar Mall Road', id: 'asghar:real', at: asg, along: s => (FORK.findLast(q => s >= q[0]) ?? FORK[0]).slice(3), bikes: [...ASGHAR_BIKES, ...ASGHAR2_BIKES], people: [...ASGHAR_PEOPLE, ...ASGHAR2_PEOPLE], cars: [...ASGHAR_CARS, ...ASGHAR2_CARS], long: true /* every car takes its true length */ };
const middle = at => s => { const [a, b] = at(s - 5, 0), [c, d] = at(s + 5, 0), n = Math.hypot(c - a, d - b); return [(c - a) / n, (d - b) / n]; };
const ASG3 = { name: 'Asghar Mall Road, part 3', id: 'asghar:real-w', at: at3, along: middle(at3), bikes: ASGHAR3_BIKES, people: ASGHAR3_PEOPLE, cars: ASGHAR3_CARS, long: true };
const ASG4 = { name: 'Asghar Mall Road, part 4', id: 'asghar:real-x', at: at4, along: middle(at4), bikes: ASGHAR4_BIKES, people: ASGHAR4_PEOPLE, cars: ASGHAR4_CARS, long: true };
const ASG5 = { name: 'Asghar Mall Road, part 5', id: 'asghar:real-v', at: at5, along: middle(at5), bikes: ASGHAR5_BIKES, people: ASGHAR5_PEOPLE, cars: ASGHAR5_CARS, long: true };
/** puts one of these lists on the ground. Whatever finds no room within 1.2 m of its place is named in lost */
function named({ put, person, items, lost, land }, { name, id, at, along, bikes: B, people, cars, long }) {
  const free = c => c.tag === 'door' || c.tag === 'landmark room' || c.tag === 'way' && /^way/.test(c.own), under = (s, l) => c => free(c) || c.tag === 'front' && c.y0 > land(...at(s, l)) + 1.6, nose = (s, h) => { const a = h * Math.PI / 180, [c, d] = along(s); return [c * Math.cos(a) - d * Math.sin(a), d * Math.cos(a) + c * Math.sin(a)]; };
  const set = (what, s, l, make) => { for (const [a, b] of STEPS) { const it = make(...at(s + a, l + b)); if (it) return it; } lost.push(`${name}: ${what} at ${s}, ${l} finds no room`); return null; };
  cars.forEach(([s, l, t, model, paint, h], i) => { const [a, b] = nose(s, h), seed = model ? carSeed(t, model, paint, id + 'car' + i) : t === 'rickshaw' && paint ? autoSeed(paint, id + 'car' + i) : id + 'car' + i; set(model || t, s, l, (x, z) => put(t, x, z, a, b, seed, { real: true, kerb: .1, box: long && t === 'car' ? [-CARS[model][0] / 2 - .08, CARS[model][0] / 2 + .08, FOOT.car[2], FOOT.car[3], CARS[model][1] + .12] : undefined, skip: under(s, l) })); });
  const bikes = B.map(([c, s, l, h], i) => { const [a, b] = nose(s, h), key = id + i; if (c === 'c') return set('bicycle', s, l, (x, z) => put('cycle', x, z, a, b, key, { real: true, kerb: .15, skip: free })); return set('bike ' + i, s, l, (x, z) => { const it = put('bike', x, z, -b, a, key, { real: true, kerb: .15, foot: NARROW, skip: free }); if (it) it.seed = bikeSeed(items(x, z).filter(o => o !== it), x, z, c, key); return it; }); });
  // clothes: neighbours within 6 m wear another colour, and nobody the two loud ones at the end of the list, mustard and brick red, which no photo of these streets shows
  const worn = [], dressed = (key, s, l) => { let k = key; for (let n = 0; n < 60; n++) { k = n ? key + '.' + n : key; const c = KAMEEZ[dice(k + 'who')() * KAMEEZ.length | 0]; if (KAMEEZ.indexOf(c) < KAMEEZ.length - 2 && !worn.some(o => o.c === c && Math.hypot(o.s - s, o.l - l) < 6)) { worn.push({ c, s, l }); break; } } return k; };
  people.forEach(([kind, s, l, pose, s1, l1, on], i) => { const key = dressed(id + 'who' + i, s, l), o = { real: true, skip: under(s, l) };
    if (on !== undefined) { const b = bikes[on]; if (b && person(kind, b.x - b.rz * .24, b.z + b.rx * .24, Math.atan2(b.rz, -b.rx), POSE.ride, key, { ...o, skip: c => o.skip(c) || c.tag === 'bike', with: 'bike' + b.seed })) b.up = true; else lost.push(name + ': nobody sits on the bike ' + on); return; }
    const [x1, z1] = at(s1, l1); set('person ' + i, s, l, (x, z) => person(kind, x, z, Math.atan2(x1 - x, z1 - z), POSE[pose], key, o)); });
}

/** the lists on the ground of this plan: path = the line of Jamia Masjid Road, if the plan holds it */
export function lists(streets) {
  const P = streets.find(S => S.name === JAMIA && S.path)?.path, all = BIKES.map(([, e, s]) => spot(e, s)), side = (s, sg, e) => { const p = P.at(s), l = (p.w / 2 + e) * sg; return [p.x + p.rx * l, p.z + p.rz * l]; };
  const bikes = P ? [-1, 1].flatMap(sg => [...ROWS[sg].flatMap(([a, b, gap], k) => Array.from({ length: Math.floor((b - a) / gap) + 1 }, (_, i) => [a + i * gap + dice('row' + sg + k + i).in(-.12, .12) * (gap < 1 ? .3 : 1), gap < 1 ? 4 : 16])), ...SINGLE[sg].map(s => [s, 16])].filter(([s]) => s < Math.min(END, P.length)).map(([s, turn], i) => { const R = dice('jamia bike' + sg + i); return { sg, s, a: (sg < 0 ? 62 : 118) + R.in(-turn, turn), c: R.is(.46) ? 'r' : R.is(.85) ? 'b' : 'x', id: `jamia:real${sg < 0 ? 'n' : 's'}${i}` }; })) : [];
  for (const b of bikes) all.push(side(b.s, b.sg, 1.25));
  const H = streets.some(S => S.path && S.edges.some(e => Math.abs(e[15]) === HAMILTON)), west = (x, z) => { if (!H) return false; const dx = x - HAM_LINE[0], dz = z - HAM_LINE[1], s = dx * HAM_LINE[2] + dz * HAM_LINE[3], l = -dx * HAM_LINE[3] + dz * HAM_LINE[2]; return s > -20 && s < 125 && l > -16 && l < 8 || s > 110 && s < 124 && l > 0 && l < 16; };
  if (H) for (const [, s, l] of HAM_BIKES) all.push(ham(s, l));
  const T = streets.find(S => S.path && S.edges.some(e => Math.abs(e[15]) === TYRE_WAY))?.path, tyres = (x, z) => { if (!T) return false; const q = T.nearest(x, z); return q.s > 1 && q.s < T.length - 1 && q.d < 12; };
  if (T) for (const [, s, l] of TYRE_BIKES) all.push(tyr(s, l));
  const way = id => streets.find(S => S.path && S.edges.some(e => Math.abs(e[15]) === id))?.path, A = way(ASGHAR_WAY), W = way(ASGHAR_WEST), fork = (x, z) => { const a = A?.nearest(x, z), w = W?.nearest(x, z); return !!a && a.s > 1 && a.s < A.length - 1 && a.d < 17 || !!w && w.s > 13 && w.s < W.length - 1 && w.d < 17; }; // the first way of the map runs to the fork, the second one to Saidpur Road
  if (A) for (const [s, l] of [...ASG.bikes.map(b => b.slice(1, 3)), ...ASG.cars.flatMap(([s, l]) => [[s - 1.2, l], [s + 1.2, l]])]) all.push(asg(s, l));
  for (const Q of [A && W && ASG3, W && ASG4, W && ASG5]) if (Q) for (const [s, l] of [...Q.bikes.map(b => b.slice(1, 3)), ...Q.cars.flatMap(([s, l]) => [[s - 1.2, l], [s + 1.2, l]])]) all.push(Q.at(s, l));
  const road = (x, z) => { if (!P) return false; const q = P.nearest(x, z); return q.s < END + 1 && q.d < P.at(q.s).w / 2 + 9; };
  return {
    /** does only the list decide here? */
    listed: (x, z, t) => round(x, z) || west(x, z) || tyres(x, z) || fork(x, z) || PARKS.test(t) && road(x, z), round, house: (S, x, z) => S.name === JAMIA || round(x, z),
    /** the open ground behind the shops' edge of Jamia Masjid Road, as the car park at 285 to 345 m: in the photos nobody stands about there, only people at the shops and beside the road */
    yard: (x, z) => { if (west(x, z) || tyres(x, z) || fork(x, z)) return true; if (!P) return false; const q = P.nearest(x, z); return q.s > 8 && q.s < END - 6 && q.d > P.at(q.s).w / 2 + 5 && q.d < 25; },
    /** does one of the bikes, or a car of Asghar Mall Road, stand right before this front? Then its goods stay inside, on the ground there is no room for them */
    flush: f => all.some(([x, z]) => { const dx = x - f.a[0], dz = z - f.a[1], u = dx * f.rx + dz * f.rz, d = dx * f.nx + dz * f.nz; return u > -.5 && u < f.len + .5 && d > 0 && d < 2.8; }),
    place(K) { placeList(K); if (P) street(K, P, side, bikes); if (H) named(K, HAM); if (T) named(K, TYR); if (A) named(K, ASG); if (A && W) named(K, ASG3); if (W) { named(K, ASG4); named(K, ASG5); } },
  };
}
const PARKS = /^(bike|loadbike|car|van|rickshaw|coach|pickup|truck|tanker|hiace|qingqi|donkey|barrow)$/, VAN = /bolan|every|ravi|mehran|alto/;
const ASIDE = [0, .5, -.5, 1, -1, 1.6, -1.6, 2.3, -2.3], OUT = [0, .25, .5, .8, 1.2, 1.7];
function street({ put, land, items, lost }, P, side, bikes) {
  const free = c => c.tag === 'door' || c.tag === 'landmark room' /* the row west and east of the gate of the Markazi Jamia Masjid; the gate itself has no bikes in ROWS */ || c.tag === 'way' && /^way/.test(c.own), nose = (s, sg, a) => { const p = P.at(s), c = Math.cos(a * Math.PI / 180) * -sg, n = Math.sin(a * Math.PI / 180) * sg; return [p.dx * c + p.rx * n, p.dz * c + p.rz * n]; };
  const set = (name, s, sg, a, long, wide, aside, make) => { const r = a * Math.PI / 180, e = Math.abs(Math.sin(r)) * long + Math.abs(Math.cos(r)) * wide + .3; for (const o of OUT) for (const d of aside) { const it = make(...side(s + d, sg, e + o), ...nose(s + d, sg, a)); if (it) return true; } if (name !== 'bike' && Math.min(a, 180 - a) > 4) return set(name, s, sg, a > 90 ? 177 : 3, long, wide, aside, make); /* no room at an angle: along the road */ lost.push(`Jamia Masjid Road: ${name} at ${s.toFixed(0)} ${sg < 0 ? 'north' : 'south'} finds no room`); };
  for (const [sg, list] of [[-1, NORTH], [1, SOUTH]]) list.forEach(([s, model, paint, a], i) => { const t = VAN.test(model) ? 'van' : 'car', low = !/bolan|every|ravi/.test(model), f = FOOT[t], seed = carSeed(t, model, paint, `jamia:real${sg < 0 ? 'N' : 'S'}${i}`); set(model, s, sg, a, f[1], f[3], ASIDE, (x, z, dx, dz) => put(t, x, z, dx, dz, seed, { real: true, kerb: .2, skip: low ? c => free(c) || c.tag === 'front' && c.y0 > land(x, z) + 1.6 /* a cloth roof over a low car */ : free })); });
  WAITING.forEach(([sg, s, t], i) => { const f = FOOT[t]; set(t, s, sg, 5, f[1], f[3], ASIDE, (x, z, dx, dz) => put(t, x, z, dx, dz, 'jamia:real' + i, { real: true, kerb: .2, skip: free })); });
  for (const { sg, s, a, c, id } of bikes) set('bike', s, sg, a, .98, .3, ASIDE.slice(0, 5), (x, z, dx, dz) => { const it = put('bike', x, z, -dz, dx, id, { real: true, kerb: .15, foot: NARROW, skip: free }); if (it && c !== 'x') it.seed = bikeSeed(items(x, z).filter(o => o !== it), x, z, c, id); return it; });
}
