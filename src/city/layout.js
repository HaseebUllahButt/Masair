// Decides once, for the whole road, where everything in the city stands. Each thing claims its space in the
// shared grid (claims.js) before it may exist, most important first: Metro, landmarks, buildings, shop
// fronts, the walking strip, poles and wires, trees, stalls, vehicles, people.
import { LOOSE } from './loose-wires.js';
import { DEEPER } from './deep.js';
import { leh, bankDistance } from '../core/ground/marir.js';
import { dice } from './mesh.js';
import { CELL, SPECIES, TREE, PARKED, FOOT, MARGIN } from './sizes.js';
import { Claims, rect, inside, centre, bounds, within } from './claims.js';
import { split, fit, metroSpaces, fillRows, widen, rowHeight } from './plots.js';
import { prep } from './building.js'; import { THERE, MEN_THERE } from './people.js';
import { ROUTE, SIDE } from './roads.js';
import { walkRise } from '../core/ground/murree.js';
import { groupOf, signKey } from './kinds.js'; import { owned } from './owned.js';
import { guessed } from './carts.js';
import { findLandmarks } from './places.js';
import { placeSpots } from './spots.js';
import { murreeHouses, MURREE } from '../town/real-murree.js';
import { planSides } from './sides.js'; import { UNEVEN } from './heights.js'; import { bareWalk } from './strips.js'; import { lines } from './lines.js';
import { MURREE as FILMED } from '../town/counts.js';
import { planGreen, isGreen, GREEN_Z, LAST, STOPS as ISB_STOPS } from './isb.js';
import { belowDeck, openDeck } from './below.js';
import { placeStops, inGlimpse, BOXES, LEVEL, TREE_AT, ACCENTS, SIGN } from '../look/lake/plan.js';

export * from './sizes.js';
// how busy and how full of parked vehicles each part is (docs/CITY.md says which of this comes from photos)
const FEEL = { saddar: { life: .75, park: .75 }, old: { life: 1, park: .6 }, mid: { life: .95, park: .7 }, north: { life: .8, park: .85 } };
/** south of this line lies the city, north of it the green road to the lake */
const CITY = GREEN_Z;
/** trees beside Murree Road that pictures of 2026 show, outside the parks of the map: side, from, to in north metres, distance from the kerb.
 *  The first three are read from a ride film, so their places are good to about 40 m */
const SEEN_TREES = [['north', 440, 545, [6, 10]], ['north', 880, 990, [5, 9]], ['south', 590, 680, [5, 9]], ['south', 893, 912, [6, 10]], ['north', 7000, 7270, [3.4, 7]], ['south', 4468, 4514, [6, 10]]];
export const PERSON = { man: 0, vest: 1, elder: 2, youth: 3, woman: 4, chadar: 5, boy: 6, girl: 7 }, POSE = { stand: 0, walk: 1, sit: 2, talk: 3, pour: 4, serve: 5, phone: 6, bag: 11 };
const STEP = 34; // metres between poles
// houses that must go. m3618: see below. 23628078: Moti Plaza, now two models. The others are made up, and the photos of 2022 and 2024 show open ground there: slopes beside the railway, the park, the apron of the helmet shops
// Waris Khan stair roofs and forecourt, OSM 1302809170, 1302809171 and 1302809172.
// Committee Chowk east stair, OSM 1302809167, on the estimated roof.
// Liaquat Bagh stair roofs on OSM steps 1302809159 and 1302809160.
// Shamsabad stair roofs along OSM 1220364381.
const OPEN = new Set(['m8699', 'm8611', 'm3821', 'm3657', 'm3569', 'm3838', 'm3958', 'm4013', 'm3618', '23628078', 'i0-1365', 'i0-1393', 'i0-1827', 'i0-1841', 'i0-1855', 'i1-8953', 'i1-8939', 'i1-8015', 'i1-7959', 'r1-19202', 'r1-19197', 'r1-19149', 'r1-19141', 'r1-19123', 'i0-2471', 'r0-2477', 'm3536', 'r1-19357']);
const FEW = [['north', 426, 852], ['north', 1160, 1330], ['south', 1004, 1330], ['north', 1330, 1845], ['north', 1897, 2012], ['south', 1330, 1600], ['south', 2334, 2412], ['south', 2544, 2650], ['committee-n', 2988, 3052], ['north', 3506, 3896], ['south', 3600, 3830], ['north', 4072, 4384]], few = (tag, n) => FEW.some(([t, a, b]) => t === tag && n > a && n < b); // here the ride film shows hardly a parked bike and no seller (t025 to t048)
const NO_POLES = [['north', 490, 690], ['north', 745, 926], ['north', 1165, 1850], ['south', 1008, 1870], ['north', 1905, 2012], ['north', 4090, 4384]]; // the garden wall at Saddar: the ride film shows no pole and no wire along it (t048 to t053). Before it only single poles near the transformers (t029 to t047)
const inLeh = (x, z) => z < -120 && z > -330 && bankDistance(x, z, leh) < 14; // the open cut of the Leh at Marir
const THIN = [['north', 344, 926], ['north', 1004, 2370], ['north', 2440, 2860], ['north', 3760, 4090], ['south', 1330, 2860]]; // thin power lines only: the ride film shows no thick black bundle here (t020 to t053)
const PI = Math.PI, BRIDGE = 3776; // north metres of the footbridge at Waris Khan: the south end of its left stair on the map (OSM 1302809170, METRO). The stair goes down to 3,796 m
/** what a ride film shows at one place, left side of Murree Road: things [thing, metres from the start, metres from the asphalt, turn: 0 looks to the shops, PI to the road, -PI / 2 back at the rider, letters that choose model and paint of a vehicle] and people
 *  [kind, metres, metres from the asphalt, pose, what he looks at: metres, metres]. The start is the footbridge or the south edge of a shop by its name (town/real-murree.js), so a shop that moves takes its goods along.
 *  Frames f052 to f062, 13:21 to 14:11. The walkers need the first 1.8 m, so bins and stalls stand a little farther back than in the film */
const SCENES = [
  { at: 'Office Master', things: [['water', .2, 3, PI], ['chairs', 2.6, 3.1, PI], ['cycle', 5.4, 2.7, 0]], people: [['elder', 2.25, 3.1, 'sit', 2.25, 0], ['man', 2.95, 3.1, 'sit', 2.25, 1]] },
  { at: 'bridge', things: [['sapling', -41, 2.98, 0], ['extinguishers', -31.4, 3, PI], ['extinguishers', -29.7, 3.1, PI], ['board', -35.2, 2.7, -PI / 2], ['car', -22.4, 3.05, 0, 'k192'] /* a dark blue one, as in f055 */, ['palmpot', -1.7, 3.12, PI], ['cycle', .3, 2.8, .15], ['whitepot', 1.6, 3.5, PI], ['ucbin', 2.7, 2.86, -PI / 2], ['ucbin', 4, 2.9, -PI / 2], ['whitepot', 5.6, 3.5, PI]],
    people: [['man', -28.6, 2.4, 'talk', -27.8, 2.6], ['elder', -27.8, 2.6, 'talk', -28.6, 2.4], ['man', 10, 3, 'talk', 10.8, 2.7], ['elder', 10.8, 2.7, 'talk', 10, 3], ['man', 22.4, 5.4, 'stand', 20, 0]] },
  { at: 'Al Habib', things: [['covered', 1.6, 2.72, 0], ['chairs', 6, 3.3, PI], ['chairs', 9.4, 3.4, PI]], people: [['man', 7.15, 2.9, 'talk', 8.2, 2.8], ['elder', 8.2, 2.8, 'talk', 7.15, 2.9], ['man', 11.3, 2.9, 'look', 11.3, 6]] },
  { at: 'Toy corner', things: [['rims', 1.4, 3.3, PI], ['toys', 4.2, 3.3, PI], ['toys', 7.1, 3.4, PI], ['cycle', 9.7, 3.3, .1]], people: [['man', 4.6, 2.42, 'look', 4.4, 3.3], ['boy', 5.6, 2.42, 'look', 5.8, 3.4], ['man', 8.7, 2.6, 'talk', 9.4, 2.4], ['elder', 9.5, 2.45, 'talk', 8.7, 2.6]] },
  { at: 'Sonex Fans', things: [['cartons', .8, 3.2, PI], ['cartons', 2.1, 3.3, PI], ['fridge', 6.2, 3.4, PI], ['bags', 9.6, 2.6, PI]], people: [] },
  { at: 'Pak Electronics', things: [['fans', 1.6, 3.3, PI], ['fans', 3.9, 3.4, PI], ['stools', 6, 3.1, PI], ['cartons', 7.6, 3.4, PI]], people: [['man', 4.8, 2.6, 'look', 3.9, 3.4]] },
  { at: 'Gujranwala Sweets', things: [['bike', 3.4, 2.75, PI / 2], ['bike', 5.6, 2.7, PI / 2 + .12], ['bike', 8, 2.75, PI / 2 - .1]], people: [['man', -.9, 2.8, 'talk', -.1, 2.6], ['youth', -.1, 2.6, 'talk', -.9, 2.8], ['elder', 1.5, 2.6, 'stand', 1.5, 0]] },
  { at: 'Laboratory row', things: [['bananas', 2, 2.6, PI], ['bananas', 9.4, 2.6, PI], ['bananas', 12.1, 2.6, PI]], people: [['man', .62, 2.6, 'look', 2, 2.5], ['youth', 7.9, 2.6, 'look', 9.4, 2.5], ['man', 13.6, 2.6, 'talk', 14.3, 2.5], ['youth', 14.3, 2.5, 'talk', 13.6, 2.6]] }, // three banana carts at the road edge, a seller at each (f100)
];
/** the shops of SCENES: the film shows what stands before them, so they put out no goods of their own */ const SHOWN = new Set(SCENES.map(S => S.at));
/** where SCENES says all: nothing else is put at the kerb or along the strip */ const staged = (tag, n) => tag === 'north' && (n > BRIDGE - 48 && n < BRIDGE + 24 || n > 3841 && n < 3853);
/** the busiest parts of the road, in north metres (round 12). What stands there is a guess after the crowded bazaars of the town: no street picture shows these pavements.
 *  spots: at the road edge, each some 11 m. line: how full of bikes. wares: before the shops */
const BAZAAR = [
  // Saddar as the ride film of November 2026 shows it (docs/SADDAR.md): crowds and bike rows at the Metro office, the footbridge and Zarkon Plaza, sellers and parked bikes along the garden walls, shops from the mosque on.
  // side: only there. kerb: metres from the kerb to the middle of a bike in the row. busy, wall: how many people and how many goods, 1 = as in a bazaar. cars: how full the kerb is of parked cars, vans and rickshaws.
  { from: 232, to: 316, side: 'north', spots: ['fruitcart', 'juice', 'rehri', 'umbrella'], line: .8, kerb: 3.2, wares: ['plants', 'plants', 'water', 'bookpile', 'chairs', 'cone'], busy: 1, wall: .55 },
  { from: 344, to: 426, side: 'north', spots: ['umbrella', 'fruitcart', 'juice', 'rehri', 'tikka', 'umbrella'], line: 1, kerb: 3.2, wares: ['dummies', 'shoerow', 'board', 'rack', 'heap', 'cartons', 'glasscase', 'bookpile'], busy: 1, wall: .75 },
  // from Adamjee Road to the garden wall, counted in the film frames t024 to t048: cars stand along the edge, hardly a bike, no sellers
  { from: 426, to: 444, side: 'north', cars: 1, spots: [], line: .05, kerb: 3.2, wares: ['cone'], busy: .5, wall: .1 }, // cars before the hoarding (t024)
  { from: 444, to: 470, side: 'north', cars: .25, spots: [], line: .3, kerb: 3.2, wares: ['cone'], busy: .4, wall: .1 },
  { from: 470, to: 528, side: 'north', cars: .6, spots: [], line: .05, kerb: 3.2, wares: ['cone'], busy: .15, wall: .05 },
  { from: 528, to: 640, side: 'north', cars: .8, spots: [], line: .04, kerb: 3.2, wares: ['cone', 'board', 'plants'], busy: .35, wall: .15 },
  { from: 640, to: 704, side: 'north', cars: 0, spots: [], line: .04, kerb: 3.2, wares: ['plants', 'pots'], busy: .25, wall: .12 },
  { from: 704, to: 792, side: 'north', cars: 1, spots: [], line: .03, kerb: 3.2, wares: ['cone', 'tyres'], busy: .2, wall: .08 }, // open dusty ground at road level
  { from: 792, to: 852, side: 'north', cars: .12, spots: [], line: .03, kerb: 3.2, wares: ['cone', 'tyres'], busy: .1, wall: .05 }, // the fuel stop: nobody waits there
  // along the long garden wall the film shows a bare walk (t049 to t053), then parked loaders, bikes and buyers (t054 to t056), then cars in a row at the rough wall (t056 to t058)
  { from: 852, to: 932, side: 'north', cars: .08, spots: [], line: .06, kerb: 3.2, wares: ['cone'], busy: 0, wall: .02 },
  { from: 932, to: 962, side: 'north', cars: .75, spots: ['rehri'], line: .8, kerb: 3.2, wares: ['sacks', 'cartons', 'plants'], busy: .9, wall: .2 },
  { from: 962, to: 1004, side: 'north', cars: .95, spots: [], line: .3, kerb: 3.2, wares: ['cone', 'sacks'], busy: .4, wall: .08 },
  // 1004 to 1330, left: cars nose in before the raw concrete house, some bikes at the hospital wall, then two fuel stations and a dusty yard (t059 to t065, l01 to l03, photos of June 2024)
  { from: 1004, to: 1062, side: 'north', cars: .85, spots: [], line: .08, kerb: 3.2, wares: ['cone', 'bricks'], busy: .35, wall: .08 },
  { from: 1062, to: 1160, side: 'north', cars: .4, spots: [], line: .3, kerb: 3.2, wares: ['cone', 'plants'], busy: .35, wall: .08 },
  { from: 1160, to: 1330, side: 'north', cars: 0, spots: [], line: .03, kerb: 3.2, wares: ['cone'], busy: .25, wall: .04 },
  { from: 344, to: 640, side: 'south', cars: .3, spots: ['rehri', 'fruitcart', 'umbrella'], line: .4, kerb: 3.2, wares: ['plants', 'pots', 'bookpile', 'swatch', 'heap'], busy: .5, wall: .35 },
  { from: 746, to: 846, side: 'south', cars: .35, spots: ['umbrella', 'juice', 'fruitcart', 'rehri'], line: .95, kerb: 3.2, wares: ['tyres', 'chairs', 'water', 'cartons', 'board', 'cone', 'drum'], busy: 1, wall: .7 },
  // the car dealers and the cream yard wall: cars in a row, no sellers (t049 to t052). Then the plazas: cars and bikes before them, few sellers (t052 to t057)
  { from: 846, to: 912, side: 'south', cars: .95, spots: [], line: .12, kerb: 3.2, wares: ['cone', 'tyres'], busy: .3, wall: .08 },
  { from: 912, to: 1004, side: 'south', cars: .7, spots: ['rehri'], line: .7, kerb: 3.2, wares: ['cartons', 'chairs', 'water'], busy: .6, wall: .25 },
  { from: 1004, to: 1330, side: 'south', cars: .02, spots: [], line: .01, kerb: 3.2, wares: ['cone'], busy: .12, wall: 0 }, // garden walls and an empty wide walk: the photos of June 2024 show one snack stand and hardly a person
  // 1430 to 1880 (photos of 2022 and 2024, film l05 to l09): cars before the two plazas, sellers at the hotels, a long row of bikes at the helmet shops, an empty walk along the park walls
  { from: 1330, to: 1378, side: 'north', cars: .2, spots: [], line: .1, kerb: 3.2, wares: ['cone'], busy: .03, wall: .02 }, // beside the blocks under the bridge
  { from: 1378, to: 1430, side: 'north', cars: .3, spots: [], line: .1, kerb: 3.2, wares: ['cone'], busy: .2, wall: .02 },
  { from: 1330, to: 1476, side: 'south', cars: .1, spots: [], line: .1, kerb: 3.2, wares: ['cone'], busy: .2, wall: .02 },
  { from: 1430, to: 1504, side: 'north', cars: .2, spots: [], line: .35, kerb: 3.2, wares: ['cone'], busy: .3, wall: .06 },
  { from: 1504, to: 1840, side: 'north', cars: 0, spots: [], line: .02, kerb: 3.2, wares: ['plants'], busy: .15, wall: .02 },
  { from: 1840, to: 1897, side: 'north', cars: .2, spots: [], line: 1, kerb: 3.2, wares: ['tyres', 'rack', 'drum', 'dummies'], busy: .45, wall: .7 },
  { from: 1897, to: 1940, side: 'north', cars: .1, spots: [], line: .05, kerb: 3.2, wares: ['cone'], busy: .25, wall: .05 },
  { from: 1940, to: 2012, side: 'north', cars: 0, spots: [], line: .04, kerb: 3.2, wares: ['cone'], busy: .3, wall: .02 },
  { from: 1476, to: 1590, side: 'south', cars: .7, spots: [], line: .5, kerb: 3.2, wares: ['plants', 'board', 'swatch'], busy: .4, wall: .2 },
  { from: 2012, to: 2100, side: 'north', cars: .3, spots: ['umbrella'], line: .2, kerb: 3.2, wares: ['cone', 'plants'], busy: .45, wall: .1 }, // the open corner before the park: grey bins, waiting rickshaws
  { from: 1772, to: 1880, side: 'south', cars: .5, spots: ['fruitcart', 'umbrella', 'tikka'], line: .6, kerb: 3.2, wares: ['cartons', 'chairs', 'water', 'board'], busy: .9, wall: .5 },
  // 2010 to 2860, from the ride film of November 2026 (f001 to f021) and the photos of June 2024: a dense row of bikes before every parts shop, cars nose in at the plazas, a row of fruit carts at the school wall,
  // hardly anybody at the graveyard wall and the girls' school
  { from: 2012, to: 2100, side: 'south', cars: .1, spots: ['umbrella'], line: .6, kerb: 3.2, wares: ['chairs', 'water', 'board'], busy: .6, wall: .3 },
  { from: 2137, to: 2222, side: 'south', cars: .6, spots: ['juice'], line: .3, kerb: 3.2, wares: ['cartons', 'board', 'chairs'], busy: .5, wall: .25 },
  { from: 2222, to: 2334, side: 'south', cars: .3, spots: ['umbrella', 'fruitcart'], line: .35, kerb: 3.2, wares: ['cartons', 'chairs', 'water'], busy: .5, wall: .3 },
  { from: 2334, to: 2412, side: 'south', close: 1, cars: 0, spots: ['fruitcart', 'fruitcart', 'rehri', 'fruitcart', 'fruitcart'], line: .04, kerb: 3.2, wares: ['cone'], busy: .22, wall: .02 },
  { from: 2412, to: 2486, side: 'south', cars: .6, spots: [], line: .3, kerb: 3.2, wares: ['plants', 'board'], busy: .4, wall: .15 },
  { from: 2486, to: 2544, side: 'south', cars: .95, spots: [], line: .15, kerb: 3.2, wares: ['plants'], busy: .2, wall: .1 }, // hotels with parked cars before them (photo of 2022)
  { from: 2544, to: 2656, side: 'south', cars: 0, spots: [], line: .02, kerb: 3.2, wares: ['cone'], busy: .15, wall: .02 },
  { from: 2656, to: 2860, side: 'south', cars: .3, spots: ['umbrella', 'rehri'], line: .9, kerb: 3.2, wares: ['tyres', 'rack', 'drum', 'cartons'], busy: .8, wall: .6 },
  { from: 2150, to: 2246, side: 'north', cars: .1, spots: ['umbrella'], line: 1, kerb: 3.2, wares: ['tyres', 'rack', 'drum', 'cartons'], busy: .95, wall: .9 },
  { from: 2246, to: 2302, side: 'north', cars: .1, spots: [], line: .06, kerb: 3.2, wares: ['cone'], busy: .3, wall: .02 },
  { from: 2302, to: 2404, side: 'north', cars: .5, spots: ['umbrella'], line: .7, kerb: 3.2, wares: ['tyres', 'rack', 'drum', 'cartons', 'chairs'], busy: .85, wall: .6 },
  { from: 2404, to: 2460, side: 'north', cars: .4, spots: [], line: .3, kerb: 3.2, wares: ['tyres', 'cone'], busy: .4, wall: .1 },
  { from: 2460, to: 2512, side: 'north', cars: .35, spots: [], line: .04, kerb: 3.2, wares: ['cone'], busy: .45, wall: .02 },
  { from: 2512, to: 2624, side: 'north', cars: .2, spots: ['rehri'], line: 1, kerb: 3.2, wares: ['tyres', 'rack', 'drum', 'cartons', 'dummies'], busy: 1, wall: .95 },
  { from: 2624, to: 2860, side: 'north', cars: .15, spots: ['umbrella', 'rehri'], line: .95, kerb: 3.2, wares: ['tyres', 'rack', 'drum', 'cartons'], busy: .9, wall: .8 },
  { from: 2606, to: 2860, side: 'committee-n', cars: .15, spots: ['umbrella', 'rehri'], line: .95, kerb: 3.2, wares: ['tyres', 'rack', 'drum', 'cartons'], busy: .9, wall: .8 }, // the shops behind the chequered walls stand on the service roads
  { from: 2656, to: 2860, side: 'committee-s', cars: .3, spots: ['umbrella', 'rehri'], line: .9, kerb: 3.2, wares: ['tyres', 'rack', 'drum', 'cartons'], busy: .8, wall: .6 },
  { from: 1880, to: 2290, spots: ['fruitcart', 'umbrella', 'juice', 'rehri', 'tikka', 'umbrella', 'fruitcart'], line: .7, wares: ['cartons', 'chairs', 'water', 'board', 'glasscase', 'rack', 'plants', 'bookpile'] }, // Liaquat Bagh: snacks, papers, travellers
  { from: 2988, to: 3052, side: 'committee-n', cars: 1, spots: ['fruitcart'], line: .3, kerb: 3.2, wares: ['cartons', 'sacks', 'cone'], busy: .4, wall: .4 }, // cars, vans and rickshaws wait before the round tower (photos 2000077577, 1999556681)
  { from: 2922, to: 3052, side: 'committee-n', cars: .85, spots: ['fruitcart', 'rehri'], line: .5, kerb: 3.2, wares: ['cartons', 'sacks', 'chairs', 'rack', 'cone'], busy: .6, wall: .5 }, // parked cars, pickups and rickshaws before the shops (photo 2000077497)
  { from: 3076, to: 3158, side: 'committee-n', cars: .35, spots: [], line: .5, kerb: 3.2, wares: ['cartons', 'cone'], busy: .4, wall: .3 }, // rickshaws and bikes before the bank and the blind hall (f027, f028)
  { from: 3076, to: 3158, side: 'north', cars: .35, spots: [], line: .5, kerb: 3.2, wares: ['cartons', 'cone'], busy: .4, wall: .3 }, // rickshaws and bikes before the bank and the blind hall (f027, f028)
  { from: 3158, to: 3190, side: 'north', cars: 0, spots: [], line: .35, kerb: 3.2, wares: ['chairs', 'chairs', 'cartons'], busy: .2, wall: 1 }, // steel furniture: rows of chairs outside (f033)
  { from: 3190, to: 3326, side: 'north', cars: .05, spots: ['rehri'], line: .85, kerb: 3.2, wares: ['cartons', 'water', 'tyres', 'rack'], busy: .25, wall: .7 }, // food, paan and helmets: bikes at the kerb, few walkers (f035 to f041)
  { from: 3326, to: 3372, side: 'north', cars: 0, spots: [], line: .7, kerb: 3.2, wares: ['chairs', 'chairs', 'chairs', 'cartons'], busy: .3, wall: 1 }, // piles of coloured plastic chairs (f042, f043)
  { from: 3372, to: 3400, side: 'north', cars: .3, spots: [], line: .6, kerb: 3.2, wares: ['chairs', 'cartons'], busy: .4, wall: .4 }, // (f044)
  { from: 2900, to: 3200, spots: ['umbrella', 'fruitcart', 'rehri', 'degh', 'juice', 'umbrella'], line: .8, wares: ['cartons', 'bundle', 'chairs', 'water', 'heap', 'shoerow', 'rack', 'cone', 'sacks'] }, // Committee Chowk: hotels, coach passengers
  { from: 3418, to: 3506, side: 'north', cars: .05, spots: ['umbrella', 'rehri'], line: 1, kerb: 3.2, wares: ['tyres', 'rack', 'drum', 'chairs'], busy: .55, wall: .9 }, // motorbike parts: bikes in rows, men at work on the walk (f046, f047, photo 2000078121)
  // Waris Khan, counted for each frame in .pindi-data/real/waris-khan-life.md. No fruit cart and no food stall in f051 to f062
  { from: 3506, to: 3612, side: 'north', cars: .04, spots: [], line: .12, kerb: 3.2, wares: ['chairs', 'cartons'], busy: .08, wall: .25 }, // closed shutters, a nearly empty walk (f051, f052)
  { from: 3612, to: 3668, side: 'north', cars: .25, spots: [], line: .25, kerb: 3.2, wares: ['chairs', 'cartons', 'rack'], busy: .15, wall: .35 }, // a van at the lane, one bike here and there (f052, f053)
  { from: 3668, to: BRIDGE - 48, side: 'north', cars: .3, spots: [], line: .5, kerb: 3.2, wares: ['cone'], busy: .12, wall: .06 }, // bikes before the Honda shop and RONIN, one SUV (f054). FRONTS: Honda at 3,712 m, the round house with the fire extinguishers 3,728 to 3,754
  { from: BRIDGE - 48, to: BRIDGE - 4, side: 'north', cars: .6, spots: [], line: .06, kerb: 3.2, wares: ['cone'], busy: .3, wall: .05 }, // a car along the kerb, men at the fire extinguishers (f055)
  { from: BRIDGE - 4, to: BRIDGE + 24, side: 'north', cars: 0, spots: [], line: 0, kerb: 3.2, wares: [], busy: .05, wall: 0 }, // bridge and stair: only what SCENES puts there (f056 to f058)
  { from: 3464, to: 3600, side: 'south', cars: .1, spots: ['rehri'], line: .3, kerb: 3.2, wares: ['chairs', 'cartons', 'sacks'], busy: .4, wall: .2 }, // the wide, nearly empty walk of the right side (photos 1999497817, 1999497753)
  { from: 3600, to: 3830, side: 'south', cars: .3, spots: [], line: .2, kerb: 3.2, wares: ['chairs', 'cartons', 'sacks'], busy: .2, wall: .2 }, // furniture shops with cars before them (f054, right side)
  { from: BRIDGE + 24, to: 3841, side: 'north', cars: 0, spots: [], line: .25, kerb: 3.2, wares: ['chairs', 'chairs', 'cartons'], busy: .3, wall: .7 }, // chairs outside, men before the shops (f059)
  { from: 3841, to: 3853, side: 'north', cars: 0, spots: [], line: 0, kerb: 3.2, wares: [], busy: .1, wall: 0 }, // toys and rims: only what SCENES puts there (f060)
  { from: 3853, to: 3880, side: 'north', cars: 0, spots: [], line: .22, kerb: 3.2, wares: ['cartons'], busy: .12, wall: .4 }, // coolers and fans, one bike at the kerb (f061, f062)
  { from: 3880, to: 3910, side: 'north', cars: 0, spots: [], line: .45, kerb: 3.2, wares: ['cone'], busy: .2, wall: 0 }, // mouth of Kohati Bazar and the glass front of the sweet house: people and a few bikes, no cart (f063 to f066)
  { from: 3910, to: 3942, side: 'north', cars: .1, spots: [], line: .6, kerb: 3.2, wares: ['cartons'], busy: .3, wall: .5 }, // to the band shop (f067 to f069)
  { from: 3942, to: 4004, side: 'north', cars: .1, spots: [], line: .4, kerb: 3.2, wares: ['tyres'], busy: .3, wall: .3 }, // cycle shop, planter, fuel station (f070 to f074)
  { from: 4004, to: 4072, side: 'north', cars: .1, spots: ['juice'], line: 1, kerb: 3.2, wares: ['cartons', 'tyres'], busy: .35, wall: .4 }, // rows of bikes, a juice stall (f076 to f083)
  { from: 4072, to: 4384, side: 'north', cars: .15, spots: [], line: .3, kerb: 3.2, wares: ['plants', 'cone'], busy: .08, wall: .08 }, // the jewellers: cars with the nose to the shops, some bikes (f085 to f094)
  { from: 3290, to: 3830, spots: ['rehri', 'umbrella', 'fruitcart', 'rehri', 'degh', 'umbrella'], line: .92, wares: ['chairs', 'chairs', 'cartons', 'bundle', 'pots', 'water', 'tyres', 'sacks', 'heap', 'cone'] }, // Waris Khan: bikes, chairs, tools
];

const TRADES = new Set(['auto', 'jewel', 'home', 'phone', 'cloth', 'food']); // trades that keep together in Pindi
/** gives every real shop of shops.json a front: the nearest one with room. A plaza gets the name on top of the whole
 *  building. The buildings round a shop take up its trade. Returns the shops that found no front */
function hangNames({ shops, plots, modelled }) {
  const lost = [], own = s => owned(s, modelled);
  const list = shops.map(s => ({ ...s, own: own(s) })), mids = plots.map(p => centre(p.poly));
  for (const s of list.filter(s => !s.own).sort((a, b) => !!b.big - !!a.big || (a.id < b.id ? -1 : 1))) {
    let to = null, bd = 62; plots.forEach((p, i) => { if (p.civic || p.real || Math.hypot(mids[i][0] - s.x, mids[i][1] - s.z) > 110) return; const plaza = s.front === 'plaza' && p.lv > 1 && !p.board, low = s.front === 'plaza' ? Math.max(0, 4 - p.lv) * 4 : 0;
      for (const e of p.E) { if (!e.street || e.hide > 2 || e.len < 3) continue; const x = s.x - e.a[0], z = s.z - e.a[1], u = Math.min(e.len, Math.max(0, x * e.rx + z * e.rz)), d = Math.hypot(x - e.rx * u, z - e.rz * u) + (plaza ? e.len > 6 ? 0 : 5 : Math.max(0, e.shops.length + 1 - Math.floor(e.len / 3.4)) * 9 + (p.board ? 2 : 0)) + (s.front === 'plaza' && !plaza ? 14 : 0) + low + (e === p.main ? 0 : 4); if (d < bd) { bd = d; to = { p, e, t: u / e.len, plaza }; } } });
    if (!to) { if (s.sure !== false) lost.push(s); continue; } // a shop whose place is only a guess may be left out
    to.p.shopish = true; if (to.plaza) { to.p.board = s; to.p.main = to.e; } else to.e.shops.push({ ...s, t: to.t });
  }
  plots.forEach((p, i) => { let bd = 70; for (const s of list) { if (!TRADES.has(groupOf(s.kind))) continue; const d = Math.hypot(mids[i][0] - s.x, mids[i][1] - s.z); if (d < bd) { bd = d; p.trade = groupOf(s.kind); p.row = groupOf(s.kind) === 'auto' && s.s < 3650; } } });
  return lost;
}

/** win = { x, z, r }: only what stands within r of that place is planned, for a quick start. Every seed is tied to its own
 *  spot, so that the inner part (r less MARGIN) is the same as in the plan of the whole road: dev/windows.mjs proves it. */
export const ADS = { n: 72, step: 22 }; // 72 different adverts, 22 m of road for each: 1.56 km until one comes again
export function makeLayout({ net, route, metro, data, zoneOf, toRoad, edge, stops: lakeside = [], win = null, known = null, spots: modelled = [], shops = [] }) {
  const here = (x, z, more = 0) => !win || Math.hypot(x - win.x, z - win.z) < win.r + more; // more = how far a thing reaches round its middle
  const lakeStops = placeStops(lakeside);
  const clearView = (x,z) => lakeStops.some(s => s.keep(x, z));
  const claims = new Claims(), cells = new Map(), land = (x, z) => net.land(x, z), walks = [], wires = [];
  const cell = (x, z) => { const k = Math.floor(x / CELL) + '_' + Math.floor(z / CELL); return cells.get(k) ?? cells.set(k, { plots: [], items: [], trees: [], people: [], wires: [], floor: [] }).get(k); };
  for (const m of metroSpaces(metro)) { if (!here(...m.poly[0])) continue; const c = claims.add(m.poly, m.y0, m.y1, m.tag); c.gap = m.gap; c.low = m.low; }
  // Reserve both faces and the ledge of every retaining wall, even below road level.
  for(const rib of net.ribs){
    for(let i=1;i<rib.pts.length;i++){
      const [x,y,z]=rib.pts[i-1], [u,v,w]=rib.pts[i]; if(!here(x,z))continue; const h=net.terrain.height(x,z);
      if(Math.abs(y-h)<.65 && Math.abs(v-net.terrain.height(u,w))<.65)continue;
      const d=Math.hypot(u-x,w-z);
      if(!d)continue;
      const width=rib.hwAt?.(rib.s[i-1])??rib.hw;
      const extent=width+(Math.abs(y-h)<1.15?4.1:y<h?2.3:1.25);
      claims.add(rect(x,z,(u-x)/d,(w-z)/d,-.5,d+.5,-extent,extent),openDeck(rib,rib.s[i])?Math.min(y,v)-1.7:Math.min(y,v,h)-2,Math.max(y,v,h)+2,'retaining wall');
    }
  }
  const buildings = data.flatMap(d => d.d.buildings), spots = placeSpots({ spots: modelled, claims, buildings, land }), landmarks = findLandmarks({ net, route, claims, buildings, land, toRoad, known, replaced: spots.flatMap(s => s.replaces) }), views = landmarks.map(l => l.view);

  // ---- buildings: the best known outlines first, then the guessed ones round them
  for (const b of buildings) { b.name = ''; b.shops = b.shops.filter(s => s.kind === 'bus_stop'); } // the names come from shops.json
  // Two outlines of the machine-made map cover the whole wedge between Murree Road and the start of Circular Road. The house row of Murree Road keeps its front line and
  // is 9 to 16 m deep; the ground behind it belongs to the bike shops of Circular Road (film GrGy3WJ6Aic, 00:11 to 01:00), which the town plan puts there
  for (const b of buildings) if (OPEN.has(b.id)) b.gone = true; else if (b.id === 'm4037') b.poly = [[135.05, -408.98], [147.1, -412.7], [145.6, -417.2], [133.55, -413.38]]; else if (b.id === 'm3623') b.poly = [[41.2, -1992.3], [50.3, -1991.9], [53.1, -2048.8], [50.8, -2048.9], [50.5, -2041.5], [43.2, -2045.2], [47, -2047.5], [47.5, -2056.2], [57.3, -2051.3], [58.8, -2064.2], [64.1, -2170.8], [48.1, -2171.6], [45.4, -2118], [42.8, -2064.9], [42.5, -2058], [38.9, -2056.6], [38.3, -2045.4], [38, -2038], [43.5, -2037.7]];
  { const own = new Set(MURREE.flatMap(r => r.replaces ?? [])); for (const b of buildings) if (own.has(b.id)) b.gone = true; buildings.push(...murreeHouses(route, land).filter(b => here(b.x, b.z, 40))); }
  for (const b of buildings) if (!b.gone && b.dist < 75 && b.source !== 'osm' && inLeh(b.x, b.z)) b.gone = true; // the open cut of the Leh at Marir: no house stands in the river
  const rank = b => ({ real: -1, osm: 0, ml: 2, infill: 4 }[b.source] ?? 2), near = buildings.filter(b => b.dist < 75 && !b.gone).sort((a, b) => rank(a) - rank(b) || (a.id < b.id ? -1 : 1)), plots = []; let dropped = 0;
  // a house has a body behind its front, not only a thin face (tools/map/town/deep.mjs measures them and finds the free ground)
  const deeper = p => { const d = p && DEEPER[p.id]; if (d === undefined || !p) return p; if (!d) return null; const a = p.poly[p.front]; p.poly = Array.from({ length: d.length / 2 }, (_, i) => [d[i * 2] / 100, d[i * 2 + 1] / 100]); if (a) p.front = p.poly.reduce((m, q, i) => Math.hypot(q[0] - a[0], q[1] - a[1]) < Math.hypot(p.poly[m][0] - a[0], p.poly[m][1] - a[1]) ? i : m, 0); return p; };
  for (const b of near) for (const p0 of split(widen(b), { toRoad, zone: zoneOf(b.z) })) { const p = deeper(fit(p0, claims, net)); if (!p) { dropped++; continue; } claims.add(p.poly, p.base - 2, p.base + p.h + (p.low ? .9 : 5.5), 'plot', p.id); p.parent = b.id; if (/^m3623\/[0-2]$/.test(p.id)) p.paint = [-.75, .67]; /* their backs stand at the start of Circular Road, painted as in the film (building.js, painted) */ plots.push(p); }
  for (const b of fillRows({ net, route, claims, areas: data.flatMap(d => d.d.areas ?? []), views, here })) { const p = deeper(fit({ ...b, ...rowHeight(b, zoneOf(b.z)) }, claims, net)); if (!p) continue; claims.add(p.poly, p.base - 2, p.base + p.h + (p.low ? .9 : 5.5), 'plot', p.id); p.parent = b.id; plots.push(p); }
  for (const b of buildings) if (b.dist >= 75 && !b.gone && b.dist < 260) { const base = Number.isFinite(b.base) ? b.base : land(b.x, b.z); if (claims.hit(b.poly, base, base + b.h + 3)) { b.gone = true; continue; } claims.add(b.poly, base - 2, base + b.h + 3, 'plot', b.id); }
  for (const p of plots) prep(p, { land, toRoad, zone: zoneOf(centre(p.poly)[1]) }); // walls, and which of them face the road

  // ---- walls: hidden by a neighbour, or with room for things that stick out
  const own = p => c => c.own === p.id || c.tag === 'walk';
  for (const p of plots) for (const e of p.E) {
    let hide = 1e9; for (const t of [.06, .3, .5, .7, .94]) { const x = e.a[0] + e.rx * e.len * t + e.nx * .4, z = e.a[1] + e.rz * e.len * t + e.nz * .4, c = claims.at(x, z, c => c.tag === 'plot' && c.own !== p.id); hide = Math.min(hide, c ? c.y1 - 5.5 : -1e9); if (hide < -1e8) break; } e.hide = Math.max(0, Math.min(p.h, hide - e.g)); e.dg = e.du = e.ds = 0;
  }
  const lost = hangNames({ shops: shops.filter(s => here(s.x, s.z)), plots, modelled });
  const roadRoom = (x, z) => { const q = net.near(x, z, ROUTE), o = net.near(x, z, SIDE); return Math.min(q ? q.e - 1.8 : 99, o ? o.e - .35 : 99); };
  const box = (e, u0, u1, d0, d1) => rect(e.a[0], e.a[1], e.rx, e.rz, u0, u1, d0, d1);
  const fronts = plots.flatMap(p => p.E.filter(e => e.street && e.hide < p.h - 2.5).map(e => ({ p, e }))).sort((a, b) => (b.e === b.p.main) - (a.e === a.p.main) || b.e.len - a.e.len);
  for (const { p, e } of fronts) {
    // The last shop can be much closer to the corner than 1% of a long wall.
    for(const u of [.17,e.len-.17])for(let d=.15;d<e.inner;d+=.15){
      if(!inside(p.poly,e.a[0]+e.rx*u-e.nx*d,e.a[1]+e.rz*u-e.nz*d)){e.inner=Math.max(.16,d-.15);break;}
    }
    e.space = Math.min(...[0, .25, .5, .75, 1].map(t => roadRoom(e.a[0] + e.rx * e.len * t, e.a[1] + e.rz * e.len * t)));
    for (const d of [2.1, 1.7, 1.3, .95, .4]) if (d <= Math.min(e.space, SHOWN.has(p.real?.name) ? .4 : p.real?.goods ?? 9) && claims.take(box(e, 0, e.len, .02, d), e.g - .5, e.g + 3.3, 'front', p.id, own(p))) { e.dg = d; break; }
    for (const d of [1.56, .8, .5, .2]) if (d <= e.space && claims.take(box(e, 0, e.len, .02, d), e.g + 2.9, e.g + p.h + 1.2, 'front', p.id, own(p))) { e.du = d; break; }
    const R = dice(p.id + 'blade' + e.a[0]); if (p.lv > 1 && p.shopish && e.du >= .5 && R.is(p.zone === 'old' ? .62 : .42)) { const fh = (p.h - 4) / Math.max(1, p.lv - 1), hh = Math.min((p.lv - 1) * fh - .5, R.of([2.4, 3, 3.6, 4.2])), w = hh / 3, u = R.is(.5) ? .12 : e.len - .3, v = 4.6; if (hh > 1.7 && e.du + w + .15 <= e.space && claims.take(box(e, u - .1, u + .3, e.du, e.du + w + .15), e.g + v - .1, e.g + v + hh + .1, 'blade', p.id, own(p))) e.blade = { u, v, hh, w, d: e.du }; }
  }
  for (const p of plots) for (const e of p.E) if (!e.street && e.len > 2.5 && e.hide < p.h - 1.5) for (const d of [.62, .26]) if (d < roadRoom(e.a[0] + e.rx * e.len / 2, e.a[1] + e.rz * e.len / 2) && claims.take(box(e, .02, e.len - .02, .02, d), e.g + Math.max(e.hide, .1), e.g + p.h + 1, 'wall', p.id, own(p))) { e.ds = d; break; }
  for (const p of plots) { const m = centre(p.poly); cell(m[0], m[1]).plots.push(p); }
  // ---- large adverts: at most one house in each ADS.step metres of the road carries one, and the picture comes from the place, so the same one is never nearer than 1.5 km
  { const best = new Map(); for (const p of plots) { p.ad = null; if (!p.shopish || p.civic || p.low || p.lv < 2 || !(p.main?.len > 6.6) || dice(p.id + 'bare').is(.32)) continue; const m = centre(p.poly), q = route.north.nearest(m[0], m[1]); if (q.d > 62) continue; const k = Math.floor(q.s / ADS.step), v = dice(p.id + 'ad')(), b = best.get(k); if (!b || v < b.v) best.set(k, { v, p }); } for (const [k, b] of best) b.p.ad = k % ADS.n; }

  // ---- the two stops at the lake: all that stands there claims its place first
  const clash = []; for (const s of lakeStops) { if (!here(s.ex, s.ez, 100)) continue; const box = (u0, u1, v0, v1) => { const [x, z] = s.at(0, 0); return rect(x, z, s.fx, s.fz, u0, u1, v0, v1); }; for (const b of BOXES[s.id]) { const poly = box(...b.slice(1, 5)), hit = claims.hit(poly, s.top + b[5], s.top + b[6]); if (hit) clash.push([s.id, b[0], hit.tag, hit.own]); claims.add(poly, s.top + b[5], s.top + b[6], 'lake ' + b[0], 'lake' + s.id); } const [u, v] = TREE_AT[s.id]; claims.add(box(u - 6.6, u + 6.6, v - 4.6, v + 6.4), s.top + 4.2, s.top + 10, 'crown', 'lake tree'); claims.add(box(s.wall.from, s.wall.to, -s.wall.deep, 0), s.top - 3, s.top + .01, 'lake floor', 'lake' + s.id); }
  for (const s of lakeStops) { const p = route.south.at(s.bay - SIGN.before), k = p.w / 2 + SIGN.off, x = p.x - p.rx * k, z = p.z - p.rz * k; claims.add(rect(x, z, p.rx, p.rz, -1.35, 1.35, -.6, .6), land(x, z) - .5, land(x, z) + 3.2, 'lake sign', 'lake sign' + s.id); claims.add(rect(x - p.dx * 16, z - p.dz * 16, p.rx, p.rz, -2, 2, -16, 16), land(x, z) + .3, land(x, z) + 6, 'sign view', 'lake sign' + s.id); }
  if (clash.length) console.error('lake stop: things meet', JSON.stringify(clash));

  // ---- helpers for everything loose
  const offRoad = (poly, k, roads) => { for (let i = 0; i < poly.length; i++) { const a = poly[i], b = poly[(i + 1) % poly.length]; for (const t of [0, .5]) { const x = a[0] + (b[0] - a[0]) * t, z = a[1] + (b[1] - a[1]) * t, q = net.near(x, z, roads); if (q && q.e < k) return false; } } const m = centre(poly), q = net.near(m[0], m[1], roads); return !q || q.e >= k; };
  /** puts a thing at (x, z) with its right hand along (rx, rz) if its space is free */
  { const m = landmarks.find(l => l.id === 'clock'); if (m) cell(m.x, m.z).items.push({ t: 'clock', x: m.x, y: m.y, z: m.z, rx: Math.cos(m.turn), rz: -Math.sin(m.turn), seed: '6th' }); }
  const CARS = /^(car|van|rickshaw|coach)$/;
  const put = (t, x, z, rx, rz, seed, o = {}) => { if (clearView(x,z) || (t === 'bike' || CARS.test(t)) && UNEVEN.some(q => q[3] === (t === 'bike' ? 2 : 4) && Math.hypot(q[0] - x, q[1] - z) < q[2]) /* not all wheels could stand here: it looks for the next place */) return null; const f = FOOT[t], poly = rect(x, z, rx, rz, f[0], f[1], f[2], f[3]), ys = poly.map(p => land(...p)), y = o.y ?? land(x, z) + .02; if (Math.max(...ys) - Math.min(...ys) > 1.1 || !offRoad(poly, o.kerb ?? .35, o.roads)) return null; const id = t + seed;
    if (CARS.test(t) || t === 'crates') { const near = rect(x, z, rx, rz, f[0] - .9, f[1] + .9, f[2] - .9, f[3] + .9); if (claims.hit(near, y, y + 2, c => t === 'crates' ? !CARS.test(c.tag) : c.tag !== 'crates')) return null; } // fruit crates and vehicles keep apart
    // The pole head extends past its base. Its upper arms reach 9.5 m.
    const head=t==='pole'?rect(x,z,rx,rz,-.94,.94,-.18,.18):null;
    if(head && claims.hit(head,y+7.1,y+9.55))return null;
    if (!claims.take(poly, y - .2, y + f[4], t, id, o.skip ? c => c.tag === o.skip : undefined)) return null; if(head)claims.add(head,y+7.1,y+9.55,t,id); const it = { t, x, y, z, rx, rz, seed, ...o, roads: undefined };
    if (head) { const arm = rect(x, z, rx, rz, .3, 2.35, -.16, .16), own = c => c.own === id, over = q => q && q.e < .4 && y + 5.8 < q.y + 4.6; if (claims.hit(arm, y + 5.8, y + 6.85, own) || arm.some(p => over(net.near(...p)) || over(net.nearMain(...p)))) it.dark = true; else claims.add(arm, y + 5.8, y + 6.85, t, id); } // the arm of its street lamp; where that finds no room, or hangs lower than 4.6 m over a higher road beside a ramp, there is no lamp
    // A cart that no picture shows is planned and then left out with its seller and buyers, so nothing else moves
    if (guessed(t, seed)) left.add(id); else cell(x, z).items.push(it); return it; };
  const left = new Set(), PR = .27; let together = false;
  /** who comes first when the last step keeps only as many as the film shows: 2 = SCENES shows him, 1 = he has something to do, 0 = he waits alone. Groups that only stand are nowhere in the film */
  const first = (seed, busy) => /^(scene|chairs)/.test(seed) && SCENES.some(S => seed.includes(S.at)) || SCENES.some(S => seed.startsWith(S.at)) ? 2 : busy ? 1 : 0; // room one person needs
  const person = (kind, x, z, face, pose, seed, o = {}) => { const y = o.y ?? land(x, z) + .02, poly = rect(x, z, 1, 0, -PR, PR, -PR, PR); if (!o.with && (!offRoad(poly, .3, o.roads) || claims.hit(rect(x, z, 1, 0, -PR - .4, PR + .4, -PR - .4, PR + .4), y, y + 1.8, c => !/^(pole|transformer|trunk)$/.test(c.tag)))) return false; if (!claims.take(poly, y, y + 1.8, 'person', o.with ?? 'p' + seed, c => o.with && c.own === o.with && c.tag !== 'person')) return false; if (o.with && left.has(o.with) || together) return true; const R = dice(seed + 'who'); someone(first(String(o.with ?? seed), o.with), kind, x, y, z, face, pose, R(), R(), o.seat ?? .45); return true; };
  const someone = (rank, kind, x, ...rest) => { const c = cell(x, rest[1]); c.people.push(kind, x, ...rest); (c.ranks ??= []).push(rank); };
  const ALONE = [POSE.phone, POSE.phone, POSE.bag, POSE.bag, 9]; // what one person alone does: reads the phone, waits with a bag, folds the arms (POSE in people.js)
  const WHO = { saddar: [0, 0, 1, 2, 3, 3, 4, 4, 5, 6, 7], old: THERE, mid: THERE, north: [0, 0, 1, 1, 2, 3, 3, 4, 5, 6, 7] }, MEN = MEN_THERE, WOMEN = [4, 4, 5];
  const facing = (x, z, tx, tz) => Math.atan2(tx - x, tz - z); // turn round y that looks at a point, 0 = +z
  /** a few people round a middle point, looking at each other */
  const group = (x, z, n, R, seed, o = {}) => { together = true; const a0 = R() * 6.28, sort = R.is(.72) ? MEN : R.is(.6) ? WOMEN : [6, 6, 7]; let k = 0; for (let i = 0; i < n; i++) { const a = a0 + i / n * 6.28 + R.in(-.2, .2), r = n === 2 ? .48 : .55 + n * .06, px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r; if (person(R.of(sort), px, pz, facing(px, pz, x, z), i === 0 || R.is(.45) ? POSE.talk : POSE.stand, seed + '_' + i, o)) k++; } together = false; return k; };

  // what belongs to a modelled landmark: its own benches, stalls and people. They may stand on its ground, but in nothing else
  for (const s of spots) { const at = (u, d) => [s.x + s.rx * u + s.nx * d, s.z + s.rz * u + s.nz * d], own = c => c.own === s.id; if (!here(s.x, s.z, 100)) continue;
    s.things.forEach((o, i) => { const [x, z] = at(o.u, o.d), a = (o.turn ?? 0) * Math.PI / 180, rx = s.rx * Math.cos(a) + s.nx * Math.sin(a), rz = s.rz * Math.cos(a) + s.nz * Math.sin(a), f = FOOT[o.t]; if (!f) return s.problems.push('unknown thing ' + o.t); const y = o.v === undefined ? land(x, z) + .02 : s.y + o.v, poly = rect(x, z, rx, rz, f[0], f[1], f[2], f[3]), hit = claims.hit(poly, y, y + f[4], own); if (hit) return s.problems.push(`${o.t} ${i} at u ${o.u} d ${o.d} meets ${hit.tag} ${hit.own ?? ''}`); claims.add(poly, y, y + f[4], o.t, s.id); if (!guessed(o.t, s.id + i)) cell(x, z).items.push({ t: o.t, x, y, z, rx, rz, seed: s.id + i, own: s.id }); });
    if (s.id === 'zarkonPlaza') /* the only ones that a picture shows */ s.people.forEach((o, i) => { const [x, z] = at(o.u, o.d), a = (o.look ?? 0) * Math.PI / 180, R = dice('at' + s.id + i); if (s.things.some(t => guessed(t.t, s.id) && Math.hypot(t.u - o.u, t.d - o.d) < 1.6)) return; someone(2, PERSON[o.kind ?? 'man'], x, o.v === undefined ? land(x, z) + .02 : s.y + o.v, z, Math.atan2(s.nx, s.nz) + a, POSE[o.pose ?? 'stand'], R(), R(), o.seat ?? .45); claims.add(rect(x, z, 1, 0, -PR, PR, -PR, PR), s.y - 1, s.y + 3, 'person', s.id); }); }

  const beside = Q => route.ways.filter(w => route[w.dir] === Q); // where a road runs below a flyover, its kerb is the kerb with the shops
  const northOf = (Q, m) => { if (!/^(south|committee)/.test(Q.tag)) return m; const p = Q.at(m, {}); return route.north.nearest(p.x, p.z).s; }; // the lists above count along the north road on both sides
  const sides = [route.north, route.south, ...route.ways.map(w => w.path)].map(Q => { const cut = beside(Q);
    const at = {}, spot = (s, o) => { const p = Q.at(s, at), k = p.w / 2 + o, x = p.x - p.rx * k, z = p.z - p.rz * k, flat = p.kind !== 'bridge' && p.kind !== 'underpass' && Math.abs(p.y - net.terrain.height(p.x, p.z)) < 1; return { x, z, flat, y: flat && o < 1.9 ? p.y + walkRise(Q.tag, s) : land(x, z) + .02, py: p.y, rx: -p.dx, rz: -p.dz, dx: p.dx, dz: p.dz, a: p.a, zone: zoneOf(p.z) }; }; // the frame looks away from the road: turn a stall by Math.PI
    const free = (s, max = 32) => { const p = Q.at(s, {}); if(p.z < CITY) return 0; for (let o = 2.3; o < max; o += .7) { const k = p.w / 2 + o, x = p.x - p.rx * k, z = p.z - p.rz * k; if (claims.at(x, z, c => c.tag === 'plot' || c.tag === 'landmark') || o > 3 && (net.near(x, z)?.e ?? 9) < .2) return o; } return max; };
    const near = win && Uint8Array.from({ length: Math.ceil(Q.length / 4) + 2 }, (_, i) => { const p = Q.at(Math.min(Q.length, i * 4), {}); return here(p.x, p.z) ? 1 : 0; }), on = s => !cut.some(w => s > w.from && s < w.to) && (!win || near[Math.max(0, Math.min(near.length - 1, Math.round(s / 4)))] === 1); // is this place of the road in the window?
    return { Q, spot, free, on, tag: Q.tag };
  });

  // ---- one tree, if its trunk and its crown find room. The trees of modelled landmarks come first, then the walkers, poles and wires
  let why = '';
  const tree = (sp, x, z, size, seed, sure, place) => { if (!sure && ((!/^(green|row)L/.test(seed) && z < -10000 && z > -13200 && x > 4000 && x < 7400 && land(x,z)<27.75) || clearView(x,z) || inGlimpse(route, x, z) || views.some(v => inside(v, x, z)))) return null;
    // The ground worker puts planters, lamps and fencing in this strip.
    const [a,b]=net.route.map(l=>net.line(l,x,z));
    if(place!=='strip' && a?.side>0 && b?.side>0 && a.e+b.e<14)return null;
    if (z < -8400 && [[4, 0], [-4, 0], [0, 4], [0, -4], [3, 3], [-3, 3], [3, -3], [-3, -3]].some(d => net.floor(x + d[0], z + d[1]) < land(x, z) - 1.3)) return false; // the bank falls away to a lower road here
    const T = TREE[sp], y = land(x, z) - .05, t = T[0] * size, r = T[1] * size, id = place && place !== 'strip' ? place : 'tree' + seed, own = place && place !== 'strip' ? c => c.own === place && (place.startsWith('grove') || !/trunk|crown/.test(c.tag)) : undefined, tr = rect(x, z, 1, 0, -t, t, -t, t), oct = Array.from({ length: 8 }, (_, i) => [x + Math.cos(i * .785 + .39) * r * 1.09, z + Math.sin(i * .785 + .39) * r * 1.09]); if (!offRoad(tr, .55) || (net.near(x,z)?.e??99) < r+(place==='strip'?-.08:.12)) { why = `its crown (${r.toFixed(1)} m) reaches a road ${(net.near(x, z)?.e ?? 99).toFixed(1)} m away`; return false; } const bar = claims.hit(tr, y, y + T[2] * size + .5, own) ?? claims.hit(oct, y + T[2] * size, y + T[3] * size, own); if (bar) { why = `it meets ${bar.tag} ${bar.own ?? ''}`; return false; } claims.add(tr, y, y + T[2] * size, 'trunk', id); claims.add(oct, y + T[2] * size, y + T[3] * size, 'crown', id); const R = dice(seed + 'tree'); cell(x, z).trees.push(sp, x, y, z, size, R() * 6.28, z > CITY ? R() - 2 : R()); return true; }; // a tone below 0 = grey with the dust of the road
  for (const s of spots) if (here(s.x, s.z, 100)) s.trees.forEach((o, i) => { const sp = typeof o.kind === 'number' ? o.kind : SPECIES.indexOf(o.kind); if (!TREE[sp]) return s.problems.push('unknown tree ' + o.kind); if (!tree(sp, s.x + s.rx * o.u + s.nx * o.d, s.z + s.rz * o.u + s.nz * o.d, o.size ?? 1, s.id + i, true, s.id)) s.problems.push(`no room for tree ${i} at u ${o.u} d ${o.d}: ${why}`); });

  // ---- the walking strip next to the kerb: nothing may ever stand on it
  for (const { Q, spot, tag, on } of sides) { let from = null; const end = s => { if (from != null && s - from > 17) walks.push({ side: tag, s0: from + 1, s1: s - 3 }); from = null; };
    for (let s = 6; s < Q.length - 6; s += 2) { if (!on(s)) { end(s); continue; } const q = spot(s, 1.1), poly = rect(q.x, q.z, q.rx, q.rz, -1.05, 1.05, -.68, .68), o = net.near(q.x, q.z, SIDE), g = net.near(q.x, q.z), ok = q.flat && g.e > .95 && (!o || o.e > 1.1 || Math.abs(o.y - q.y) > 3) && claims.take(poly, q.y - .1, q.y + 2, 'walk', 'walk' + tag, c => c.tag.startsWith('walk') && c.own === 'walk' + tag || c.tag === 'landmark room'); if (ok) { from ??= s; claims.add(rect(q.x, q.z, q.rx, q.rz, -1.05, 1.05, -.99, .99), q.y - .1, q.y + 2, 'walk room', 'walk' + tag); } else end(s); } end(Q.length - 6); } // walk room: nothing placed later comes nearer than half a metre to a line of walkers

  // Keep the lowest strand above the full width of every junction.
  const lowCable=(a,b,lo,margin)=>{
    const steps=Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1]));
    for(let j=0;j<=steps;j++){
      const t=j/(steps||1);
      if(net.onOther(a[0]+t*(b[0]-a[0]),a[1]+t*(b[1]-a[1]),lo,null,margin,5.35))return true;
    }
    return false;
  };
  // ---- poles and wires
  const posts = []; // each pole with the one before it
  const L = lines({ net, claims, cell });
  for (const { Q, spot, tag, on } of sides) { let last = null; const north = m => northOf(Q, m);
    for (let k = 0; k * STEP + 9 < Q.length - 4; k++) { if (!on(k * STEP + 9) || isGreen(route, Q.at(k * STEP + 9, {}), LAST) || NO_POLES.some(([side, a, b]) => side === Q.tag && north(k * STEP + 9) > a && north(k * STEP + 9) < b)) { last = null; continue; } let e = null; const R = dice(tag + 'pole' + k); for (const ds of [0, 5, -5, 10, -10]) { const s = k * STEP + 9 + ds; if (s < 4 || s > Q.length - 5) continue; for (const o of [2.53, 3.1, 4.6, 7]) { const q = spot(s, o); if (!q.flat && o < 4) continue; if (inLeh(q.x, q.z)) continue; const it = put(k % 9 === 4 && o > 2.2 ? 'transformer' : 'pole', q.x, q.z, -q.dz, q.dx, tag + k, { y: land(q.x, q.z) }) ?? put('pole', q.x, q.z, -q.dz, q.dx, tag + k, { y: land(q.x, q.z) }); if (it) { e = { it, q, s, R }; break; } } if (e) break; }
      if (e && last && e.s - last.s < STEP * 1.7) L.hang(last.it, e.it, tag, tag + k, THIN.some(([t, a, z]) => t === tag && north(e.s) > a && north(e.s) < z)), posts.push([last, e, Q, tag + k]); // the bundle hangs in boxes between two poles (lines.js)
      last = e; if (!e) continue; // service cables from the pole to the houses
      const near = fronts.filter(f => f.e.g != null && Math.abs(f.e.a[0] - e.it.x) < 26 && Math.abs(f.e.a[1] - e.it.z) < 26); for (let i = 0, n = R.of([1, 2, 3, 4]); i < n && near.length; i++) { const { p, e: w } = R.of(near), u = w.len * R.in(.1, .9), x = w.a[0] + w.rx * u + w.nx * .03, z = w.a[1] + w.rz * u + w.nz * .03, dx = x - e.it.x, dz = z - e.it.z, l = Math.hypot(dx, dz), v = w.g + Math.min(p.h - .4, R.in(3.7, 6.2)); if (l < 2 || l > 24 || (dx * w.nx + dz * w.nz) / l > -.25) continue; const y0 = e.it.y + 6.6, P = rect(e.it.x + dx / l * .5, e.it.z + dz / l * .5, dx / l, dz / l, 0, l - .6, -.65, .65); if (lowCable([e.it.x,e.it.z],[x,z],Math.min(v,y0)-.6,.55)||claims.hit(P, Math.min(v, y0) - .9, Math.max(v, y0) + .1, c => c.tag === 'wire' || c.own === p.id && c.tag !== 'plot')) continue; claims.add(P, Math.min(v, y0) - .9, Math.max(v, y0) + .1, 'wire', 'wire' + tag).to = p.id; cell(e.it.x, e.it.z).wires.push({ a: e.it, to: [x, v, z], seed: tag + k + 'd' + i }); } } }

  // ---- shelters with people waiting: one near every stop on the map, on its own side
  const stops = data.flatMap(d => d.d.points).filter(p => p.kind === 'bus_stop').concat(ISB_STOPS.map(([lane, s]) => ({ ...route[lane].at(s, {}), lane }))), seen = [];
  stops.forEach(p => { if (!here(p.x, p.z)) return; const i = Math.round(p.x) + '_' + Math.round(p.z); for (const S of sides) { if (p.lane && S.Q !== route[p.lane]) continue; const n = S.Q.nearest(p.x, p.z); if (n.d > 45 || !S.on(n.s) || seen.some(q => q[0] === S.tag && Math.abs(q[1] - n.s) < 220)) continue; for (const ds of p.lane ? [0, 8, -8, 16, -16, 26, -26, 40, -40, -60, -75] : [30, -40, 55, -65, 80, -95, 110]) { const s = n.s + ds; if (s < 30 || s > S.Q.length - 30) continue; const q = S.spot(s, 3.6); q.rx = -q.rx; q.rz = -q.rz; /* open to the road */ if (!q.flat || views.some(v => inside(v, q.x, q.z))) continue; const it = put('shelter', q.x, q.z, q.rx, q.rz, S.tag + i, { y: q.y - .02 }); if (!it) continue; seen.push([S.tag, n.s]); const R = dice('wait' + S.tag + i), W = { x: q.x, z: q.z }; const loc = (u, d) => [W.x + q.rx * u - q.rz * d, W.z + q.rz * u + q.rx * d], look = Math.atan2(-q.rz, q.rx); for (const [u, d, sit] of [[-1.6, -.42, 1], [-.8, -.42, 1], [.9, -.42, 1], [-2.4, .5, 0], [1.9, .55, 0], [2.6, .1, 0], [.2, .75, 0]]) if (R.is(.68)) { const [x, z] = loc(u, d); person(R.of(WHO[q.zone]), x, z, look + (sit ? 0 : R.in(-.9, .9)), sit ? POSE.sit : R.of([0, 0, 3, 6]), it.t + it.seed + u, { with: it.t + it.seed, y: it.y + (sit ? 0 : .02), seat: .46 }); } break; } } });

  // ---- the service lane: where the shops stand far back, old Murree Road has a second small road beside the pavement
  for (const { Q, spot, tag, free, on } of sides) { let row = []; const O = [6.0, 9.9], close = () => { if (row.length > 6) row.forEach((s, i) => { if (i + 1 >= row.length) return; const a = spot(s, O[0]), b = spot(row[i + 1], O[0]), c = spot(row[i + 1], O[1]), d = spot(s, O[1]), poly = [[a.x, a.z], [b.x, b.z], [c.x, c.z], [d.x, d.z]]; // A six-metre panel can cross a narrow side road between its two ends.
      // Check both kerbs and the centre every half metre before adding the panel.
      for(let j=0;j<=12;j++){
        const u=j/12;
        for(const v of [0,.5,1]){
          const at=k=>((1-u)*a[k]+u*b[k])*(1-v)+((1-u)*d[k]+u*c[k])*v;
          if((net.near(at('x'),at('z'))?.e??99)<.6)return;
        }
      }
      if (claims.hit(poly, a.y - .3, a.y + 2, q => q.tag === 'lane')) return; claims.add(poly, a.y - .3, a.y + 2, 'lane', 'lane' + tag); cell((a.x + c.x) / 2, (a.z + c.z) / 2).floor.push({ lane: poly, k: i });
      const R = dice(tag + 'lane' + s); if (R.is(FEEL[a.zone].park * .5)) { const p = spot(s + 3, 8.95), kind = R.of(['car', 'car', 'van', 'rickshaw']); put(kind, p.x, p.z, -p.rx, -p.rz, tag + 'lane' + s, { skip: 'lane', y: land(p.x, p.z) + .06 }); } }); row = []; };
    for (let s = 12; s < Q.length - 12; s += 6) { if (!on(s)) { close(); continue; } const q = spot(s, 5), w = free(s), e = [spot(s, O[0]), spot(s, (O[0] + O[1]) / 2), spot(s, O[1])]; if (q.flat && w > 13.5 && e.every(p => (net.near(p.x, p.z)?.e ?? 9) > .6 && Math.abs(land(p.x, p.z) - q.y) < .9)) row.push(s); else close(); } close(); }

  belowDeck({ net, route, claims, here, land, dice, put, man, vendor, teaPeople, group, WHO, POSE });

  // the chosen trees at the two stops come first
  for (const s of lakeStops) if (here(s.ex, s.ez, 100)) ACCENTS[s.id].forEach(([sp, u, v, size], i) => { const [x, z] = s.at(u, v); if (!tree(sp, x, z, size, 'accent' + s.id + i, true)) console.error('lake stop: no room for tree', s.id, i); });

  // ---- Islamabad: power towers, the green middle strip and the trees beside the road, from pictures
  const woods = planGreen({ route, sides, claims, cell, land, tree, net, here });

  // ---- trees. The lake road has them everywhere. In the city only where a picture shows them; parks come further down
  for (const { Q, spot, tag, free, on } of sides) for (let k = 0; k * 9 < Q.length - 6; k++) { if (!on(k * 9)) continue; const R = dice(tag + 'tree' + k), s = k * 9 + 3 + R.in(-2, 2), q0 = spot(s, 3); if (isGreen(route, q0)) continue; const w = free(s), city = q0.z > CITY, north = city ? route.north.nearest(q0.x, q0.z).s : 0, seen = city && SEEN_TREES.find(t => route[t[0]] === Q && north > t[1] && north < t[2]);
    if (!city || seen) { const isb = !city && isGreen(route, q0, LAST), sp = R.of(seen ? [0, 5, 0, 1] : isb ? [0, 0, 1, 5, 5, 1, 6] : [0, 0, 1, 2, 5, 3, 6]); for (const [t, z] of [[sp, R.in(.78, 1.15)], [sp, .66], [R.of([1, 5]), .7], [seen ? 0 : isb ? 1 : 3, .62]]) { const o = t === 6 ? 7 : seen ? R.in(...seen[3]) : R.in(2.9, Math.min(8, Math.max(3.4, w - 5))), q = spot(s, o); if (t === 6 && w < 14) continue; if (tree(t, q.x, q.z, z, tag + k)) break; } continue; }
    if (!q0.flat || w < 4.2 || !R.is(.42) || staged(tag, northOf(Q, s))) continue; const id = tag + 'k' + k, set = (t, o, turn = 0, ds = 0) => { const p = spot(s + ds, o), c = Math.cos(turn), n = Math.sin(turn); return put(t, p.x, p.z, p.rx * c - p.rz * n, p.rz * c + p.rx * n, id + ds); }, r = R(); if (r < .5 && few(tag, northOf(Q, s))) continue; // the rest of the kerb: what really stands there
    if (r < .36) for (let i = 0, n = R.of([2, 3, 4, 6]); i < n; i++) set('bike', R.in(2.98, 3.25), R.in(-.3, .3), i * R.in(.84, 1.1)); else if (r < .5) { const it = set('cart', 3.6, Math.PI); if (it) vendor(it, R); } else if (r < .8) set(R.of(q0.zone === 'old' ? ['tyres', 'drum', 'bricks', 'plants', 'tyres', 'board'] : ['board', 'bricks', 'bricks', 'plants', 'dustbin', 'drum']), R.in(2.6, 3)); else { const p = spot(s, R.in(2.7, Math.min(4, w - 1.5))); group(p.x, p.z, R.of([2, 3]), R, id); } }

  // A staggered belt of taller trees behind the first line of street trees.
  // Use the same clearance tests as every other tree. Keep both views open.
  for (const { Q, spot, tag, on } of sides) {
    for (let s = 8; s < Q.length - 8; s += 7) {
      if (!on(s)) continue;
      const p = Q.at(s);
      if (p.z > -8450 || p.w > 10.3 || isGreen(route, p)) continue;
      const R = dice('bank' + tag + s), q0b = isGreen(route, p, LAST);
      for (let row = 0; row < 6; row++) {
        const q = spot(s + R.in(-2, 2), 10 + row * 8 + R.in(-2, 2));
        if (q.y < 27.5 && q.x > 4000 && q.z > -13180) continue;
        tree(R.of(q0b ? [0, 0, 1, 5] : [0, 0, 2, 3, 5]), q.x, q.z, R.in(1.05, 1.55), 'bank' + tag + s + '/' + row);
      }
    }
  }
  // groves on the bank round the two stops, with room between them for grass and for the view
  for (const s of lakeStops) for (let i = 0; i < 1500; i++) { const R = dice('grove' + s.id + i), a = R() * 6.283, d = 26 + Math.sqrt(R()) * 250, x = s.ex + Math.cos(a) * d, z = s.ez + Math.sin(a) * d; if (!here(x, z)) continue; const h = land(x, z); if (h < LEVEL + .55 || Math.sin(x * .045) + Math.sin(z * .038 + 1) + R() * 1.2 < .35) continue; tree(R.of([0, 0, 5, 2, 1, 5, 3]), x, z, R.in(.85, 1.45), 'grove' + s.id + i); }

  // ---- in front of the shops, in the shop's own frame: d is measured from the wall
  for (const { p, e } of fronts) {
    if (!p.shopish || e.len < 3.4 || e.dg < .4) continue; const R = dice(p.id + 'fr' + e.a[0]), F = FEEL[p.zone], X = (u, d) => [e.a[0] + e.rx * u + e.nx * d, e.a[1] + e.rz * u + e.nz * d]; let room = 0; // open ground before the wall
    for (let d = e.dg + .2; d < 22; d += .6) { const [x, z] = X(e.len / 2, d), q = net.near(x, z); if (q && q.e < .5 || claims.at(x, z, c => c.tag === 'plot' || c.tag === 'landmark' || c.tag === 'walk')) break; room = d; } e.room = room;
    if (SHOWN.has(p.real?.name)) continue; const D0 = e.dg + .15, out = Math.atan2(e.nx, e.nz), P = (t, u, d, turn, k, o) => { const [x, z] = X(u, d), c = Math.cos(turn), s = Math.sin(turn); return put(t, x, z, e.rx * c + e.nx * s, e.rz * c + e.nz * s, p.id + ':' + (e.a[0] | 0) + ':' + k, o); }; // turn as in Frame.sub
    if (p.real?.cars && room > 6.5) { for (let u = 1.6, i = 0; u < e.len - 1.4; u += R.in(2.35, 2.75), i++) if (R.is(p.real.cars)) P(R.of(['car', 'car', 'car', 'car', 'van']), u, D0 + 2.75 + R.in(-.2, .25), (R.is(.25) ? -1 : 1) * Math.PI / 2 + R.in(-.09, .09), 'c' + i); } // cars nose to the wall, as before the hotels
    else if (room > 2.6 && R.is(p.row ? .97 : .84)) { const lean = R.of([.42, -.42, .3, -.3, 0]), gap = .78 / Math.cos(lean) + .02, n0 = Math.floor((e.len - 1.2) / gap), a = R.in(.5, .95), hole = R() * n0 | 0, bikes = (d, a, k) => { for (let i = 0; i < n0; i++) if (R.is(a) && i !== hole) P('bike', .8 + i * gap + R.in(-.1, .1), d + R.in(-.14, .2), lean + R.in(-.2, .2) + (R.is(.12) ? Math.PI : 0), k + i); };
      bikes(D0 + 1.14, a, 'b'); if (p.row && room > 4.9 && R.is(.7)) bikes(D0 + 3.1, a * .8, 'B'); else if (room > 5.4 && R.is(.4)) bikes(room - 1.1, a * .5, 'E'); } // a row of motorbikes before nearly every shop
    else if (room > 1.2 && R.is(p.row ? .9 : .7)) for (let u = 1.2, i = 0; u < e.len - 1; u += R.in(2.02, 2.9), i++) if (R.is(.7)) P('bike', u, D0 + .6, Math.PI / 2 + R.in(-.08, .08) + (R.is(.4) ? Math.PI : 0), 'b' + i); // narrow pavement: along the wall
    if (room > 7.4 && R.is(F.park * (p.row ? .4 : 1))) { const d = Math.max(D0 + 5, Math.min(room - 2.6, 7.6)), slant = R.of([Math.PI / 2, Math.PI / 2 + .3, Math.PI / 2 - .28]); for (let u = 1.1, i = 0; u < e.len - .6; u += 2.35, i++) { const r = R(); if (r < .62) P(R.is(.3) ? 'van' : 'car', u, d, slant + (R.is(.22) ? Math.PI : 0), 'c' + i); else if (r < .76) P('rickshaw', u, d, slant, 'r' + i); else if (r < .92) for (let j = 0; j < 3; j++) P('bike', u - .75 + j * .78, d + R.in(-.2, .2), R.in(-.1, .1), 'cb' + i + j); } }
    for (let i = 0, n = Math.max(1, Math.round(e.len / 4.2)); i < n; i++) { if (!R.is(F.life * .85) || room < 1.6) continue; const u = (i + R.in(.25, .75)) * e.len / n, r = R(), k = 'l' + i, person1 = (u1, d1, kind, face, pose, o) => { const [x, z] = X(u1, d1); return person(kind, x, z, face, pose, p.id + k + u1.toFixed(1), o); };
      if (r < .1 && room > 4.6) { const it = P('chai', u, D0 + 1.6, 0, k); if (it) teaPeople(it); } else if (r < .2 && room > 3) { const it = P(R.of(['juice', 'tikka', 'cart', 'fruit']), u, D0 + 1.6, 0, k); if (it) vendor(it, R); }
      else if (r < .28) P('crates', u, D0 + .3, 0, k); else if (r < .35) P(R.of(['cooler', 'board', 'drum']), u, D0 + .45, 0, k); else if (r < .41) P(R.of(['plants', 'tyres', 'sacks', 'bricks']), u, D0 + .5, 0, k);
      else if (r < .5) { const it = P('bench', u, D0 + .35, 0, k); if (it) { const w = { with: 'bench' + it.seed, seat: .46, y: it.y }; person1(u + .42, D0 + .5, R.of(MEN), out, POSE.sit, w); if (R.is(.6)) person1(u + 1.25, D0 + .5, R.of(MEN), out, POSE.sit, w); } }
      else if (r < .57 && room > 2.4) { const it = P(R.of(['barber', 'cobbler']), u, D0 + .95, 0, k); if (it) vendor(it, R); }
      else if (r < .8) { const [x, z] = X(u, D0 + R.in(.6, Math.max(.7, Math.min(2.4, room - .6)))); group(x, z, R.of([2, 2, 3, 4]), R, p.id + k); }
      else if (r < .93) { const shop = R.is(.55); person1(u, shop ? D0 + R.in(.6, 1.3) : D0 + .35, R.of(WHO[p.zone]), out + (shop ? Math.PI : 0) + R.in(-.25, .25), shop ? R.of([0, POSE.bag, POSE.phone]) : R.of(ALONE)); } /* looks into the shop, or leans at its wall with something to do */ }
  }
  function loc(it, u, d) { return [it.x + it.rx * u - it.rz * d, it.z + it.rz * u + it.rx * d]; }
  function man(it, u, d, look, pose, kind, seat) { const [x, z] = loc(it, u, d); return person(kind, x, z, Math.atan2(-it.rz, it.rx) + look, pose, it.t + it.seed + u, { with: it.t + it.seed, y: it.y, seat }); } // look 0 = the way the stall faces
  function teaPeople(it) { const R = dice(it.seed + 'tea'); man(it, -.45, -.85, 0, POSE.pour, PERSON.vest); if (R.is(.6)) man(it, .6, -.8, .2, POSE.serve, PERSON.youth); for (const [u, d, l] of [[-2.55, 1.2, .1], [-1.75, 1.2, -.1], [1.6, 2.05, 0], [2.4, 2.05, .1]]) if (R.is(.75)) man(it, u, d, l, POSE.sit, R.of(MEN), .46); if (R.is(.6)) man(it, .3, 1.0, Math.PI + .2, POSE.stand, R.of(MEN)); }
  function vendor(it, R) { const u = { cart: -.3, fruit: .4, juice: .2, tikka: 0, barber: .62, cobbler: -.35 }[it.t]; if (it.t === 'barber') { man(it, 0, .12, 0, POSE.sit, R.of([0, 2, 3]), .5); man(it, .55, -.35, -1.0, POSE.serve, PERSON.vest); return; } if (it.t === 'cobbler') { man(it, u, -.2, 0, POSE.sit, PERSON.elder, .3); return; } man(it, u, { tikka: -.9, juice: -.8 }[it.t] ?? -1.12, 0, it.t === 'tikka' ? POSE.serve : R.of([POSE.stand, POSE.serve]), R.of([0, 0, 0, 1, 1, 3])); if (R.is(.55)) man(it, u + .5, { tikka: .52, juice: .85 }[it.t] ?? .82, Math.PI + R.in(-.3, .3), POSE.stand, R.of(WHO.old)); }

  // ---- what a film shows at one place comes first (SCENES)
  { const { spot, on } = sides[0]; for (const S of SCENES) { const own = plots.find(p => p.real?.name === S.at && p.real.street === 'Murree Road')?.real, s0 = S.at === 'bridge' ? BRIDGE : own ? own.s - own.w / 2 : null; if (s0 === null) continue;
    S.things.forEach(([t, u, o, turn, look = ''], i) => { if (!on(s0 + u)) return; const p = spot(s0 + u, o), c = Math.cos(turn), n = Math.sin(turn); put(t, p.x, p.z, p.rx * c - p.rz * n, p.rz * c + p.rx * n, S.at + i + look); });
    S.people.forEach(([kind, u, o, pose, u2, o2], i) => { if (!on(s0 + u)) return; const p = spot(s0 + u, o), at = [p.x, p.z], q = spot(s0 + u2, o2), sits = pose === 'sit' && S.things.findIndex(t => t[0] === 'chairs'); if (sits !== false || offRoad(rect(...at, 1, 0, -PR, PR, -PR, PR), .3)) person(PERSON[kind], ...at, facing(...at, q.x, q.z), { look: 8, crouch: 10 }[pose] ?? POSE[pose], S.at + 'who' + i, sits === false ? { with: 'scene' + S.at } : { with: 'chairs' + S.at + sits, seat: .45 }); }); } }
  // ---- the strip between the pavement and the shops: stalls, waiting vehicles, small things, people
  for (const { Q, spot, tag, free, on } of sides) for (let k = 0; k * 7 < Q.length - 8; k++) { if (!on(k * 7)) continue;
    const R = dice(tag + 'strip' + k), s = k * 7 + 6 + R.in(-1, 1), w = free(s), q = spot(s, 2.9), F = FEEL[q.zone]; if (!q.flat || w < 4.6 || bareWalk(tag, s) || staged(tag, northOf(Q, s))) continue; const r = R(), busy = w < 30 ? F.life : F.life * .25, id = tag + 's' + k; if (!R.is(busy)) continue; const at = (t, o, turn = 0) => { const p = spot(s, o), c = Math.cos(turn), n = Math.sin(turn); return put(t, p.x, p.z, p.rx * c - p.rz * n, p.rz * c + p.rx * n, id); };
    if (r < .56 && !(r >= .23 && r < .42 && w > 8) && few(tag, northOf(Q, s))) continue;
    if (r < .17) { const it = at(R.of(['fruit', 'cart', 'cart', 'juice', 'tikka']), 3.6, Math.PI); if (it) vendor(it, R); } else if (r < .23 && w > 9) { const it = at('chai', 5.2, Math.PI); if (it) teaPeople(it); }
    else if (r < .42 && w > 8) { const n = R.of([1, 2, 3, 4]), kind = R.of(['rickshaw', 'car', 'car', 'van']); for (let i = 0; i < n; i++) { const p = spot(s + i * 5.1, 3.5); put(kind === 'van' && R.is(.4) ? 'car' : kind, p.x, p.z, -p.rx, -p.rz, id + 'v' + i); } } // waiting in a row along the strip
    else if (r < .56) for (let i = 0, n = R.of([3, 4, 5]); i < n; i++) { const p = spot(s + i * .92 + R.in(-.09, .09), 3.1 + R.in(-.12, .15)), a = R.in(-.3, .3), c = Math.cos(a), n = Math.sin(a); put('bike', p.x, p.z, p.rx * c - p.rz * n, p.rz * c + p.rx * n, id + 'b' + i); }
    else if (r < .66) at(R.of(['dustbin', 'bricks', 'drum', 'plants', 'bricks', 'plants']), 2.7); else if (r < .7) at('cat', 2.4, R() * 6);
    else if (r < .84) { const p = spot(s, R.in(2.7, Math.min(5, w - 1.8))); group(p.x, p.z, R.of([2, 2, 3]), R, id); } else { const p = spot(s, 2.35); person(R.of(WHO[q.zone]), p.x, p.z, Math.atan2(-q.rz, q.rx) + PI + R.in(-.5, .5), R.of(ALONE), id); /* waits at the kerb for a wagon and looks at the road */ }
  }
  // ---- the busiest parts once more: whatever room is left fills up, as in the bazaars. Walkers keep their strip, and about 1 m stays open every 13 m
  for (const { Q, spot, tag, free, on } of sides) {
    // every choice hangs on the place alone, never on where the plan begins: a quick start must place the same things
    const memo = new Map(), zone_ = s => { const k = Math.floor(s / 10); if (!memo.has(k)) { const q = spot(Math.min(Q.length - 1, k * 10 + 5), 3), n = q.z < CITY ? 0 : route.north.nearest(q.x, q.z).s; memo.set(k, BAZAAR.find(b => n > b.from && n < b.to && (b.side ?? Q.tag) === Q.tag) ?? null); } return memo.get(k); }, open_ = s => s % 13 < 1.1;
    const at = (t, s, o, turn, id) => { const p = spot(s, o), c = Math.cos(turn), n = Math.sin(turn); return put(t, p.x, p.z, p.rx * c - p.rz * n, p.rz * c + p.rx * n, id); };
    const deep = s => { const p = Q.at(s, {}); for (let o = 1.8; o < 16; o += .15) { const k = p.w / 2 + o, x = p.x - p.rx * k, z = p.z - p.rz * k; if (claims.at(x, z, c => /^(plot|landmark)/.test(c.tag)) || (net.near(x, z)?.e ?? 9) < .3) return o; } return 16; }; // metres from the kerb to the wall, to the centimetre where it matters: many of these pavements are only 2.5 to 4 m deep
    const run = (name, step, f) => { for (let s = 8; s < Q.length - 8; s += step) { if (!on(s) || open_(s)) continue; const B = zone_(s); if (!B || !spot(s, 3).flat) continue; const w = deep(s); if (w > 2.35) f(s, w, B, dice(tag + name + Math.round(s * 10)), tag + name + Math.round(s * 10)); } };
    const behind_ = (it, t, s, o, id) => { const q = spot(s, o + (t === 'umbrella' ? .7 : .95)); person(dice(id + 'seller').of(MEN), q.x, q.z, Math.atan2(-q.rz, q.rx) + Math.PI, POSE.serve, id + 'v', { with: t + it.seed }); };
    run('bc', 1.35, (s, w, B, R, id) => { if (w < 4.3 || !dice(tag + 'cars' + Math.floor(s / 16.2)).is(B.cars ?? 0)) return; const t = R.of(few(tag, northOf(Q, s)) ? ['car', 'car', 'car', 'car', 'car', 'van'] : ['car', 'car', 'car', 'van', 'rickshaw']), back = R.is(.12) ? Math.PI : 0, own = back + R.in(-.03, .03); for (const o of [3.12, 3.3]) if (at(t, s, o, own, id)) return; }); // in a row along the kerb: first, they need the most room
    // 'close' sets a second row of carts between the first: one every 4 m, as along the school wall
    for (const [name, more] of [['bz', 0], ['by2', 4.2]]) run(name, 8.5, (s, w, B, R, id) => { if (more && !B.close) return; s += more; const t = !B.spots.length ? null : w > 4.2 ? R.of(B.spots) : w > 3.1 ? R.of(['rehri', 'fruitcart', 'rehri']) : null; if (!t) return; for (const [ds, o] of w > 4.2 ? [[0, 3], [2, 3], [-2, 3.2], [4, 3], [0, 4.4]] : [[0, 2.5], [1.5, 2.5], [-1.5, 2.5], [3, 2.5]]) { if (o > w - .6) continue; const it = at(t, s + ds, o, Math.PI, id); if (!it) continue; if (/juice|tikka/.test(t)) vendor(it, R); else behind_(it, t, s + ds, o, id); break; } });
    run('by', 9, (s, w, B, R, id) => { if (!B.kerb || w < 9.5 || !B.spots.length) return; if (R.is(.3) && w > 11) { const it = at('chai', s, w - 4.2, Math.PI, id); if (it) return teaPeople(it); } const t = R.of(B.spots); for (const o of [6.6, 7.4, 8.2]) { const it = o < w - 2.6 && at(t, s, o, R.is(.7) ? Math.PI : 0, id); if (!it) continue; if (/juice|tikka/.test(t)) vendor(it, R); return; } }); // Saddar: the open ground before the shops
    run('bf', .78, (s, w, B, R, id) => { if (!B.kerb || w < 7 || !dice(tag + 'front' + Math.floor(s / 6.24)).is(B.line * .8)) return; const lean = dice(tag + 'frontlean' + Math.floor(s / 6.24)).of([0, .3, -.3, .42]); at('bike', s + R.in(-.12, .12), w - 2.35 + R.in(-.12, .16), lean + R.in(-.2, .2) + (R.is(.12) ? Math.PI : 0), id); }); // and bikes before their doors
    run('bl', .78, (s, w, B, R, id) => { const G = dice(tag + 'rowof' + Math.floor(s / 7.8)), lean = G.is(B.line) ? G.of([0, .32, -.32, .45, .14]) : null; if (lean === null) return; const turn = lean + R.in(-.2, .2) + (R.is(.12) ? Math.PI : 0); s += R.in(-.12, .12);
      const kerb = B.kerb ?? 3.2; if (w < kerb + 1.05) { if (Math.round((s - 8) / .78) % 3 === 0) at('bike', s, B.kerb ? 2.55 : 2.27, Math.PI / 2 + R.in(-.03, .03) + (R.is(.4) ? Math.PI : 0), id); return; } /* along the road */ if (!at('bike', s, kerb + R.in(-.12, .14), turn, id) && w > 6.4 || w > 8.5 && R.is(.7)) at('bike', s, kerb + 2.25, turn, id + 'b'); });
    run('bw', 1.25, (s, w, B, R, id) => { const wall = B.wall ?? 1; if (R.is(.85 * wall)) for (const o of [.42, .62, .85, 1.2]) if (w - o > 2.05 && at(R.of(B.wares), s, w - o, Math.PI + R.in(-.06, .06), id)) break; if (w > 6.5 && R.is(.6 * wall)) at(R.of(B.wares), s + .4, R.in(4.3, w - 2.2), Math.PI + R.in(-.3, .3), id + 'm'); });
    run('bp', 1.3, (s, w, B, R, id) => { if (B.busy !== undefined && !dice(id + 'busy').is(B.busy)) return; for (const o of [R.in(2.15, Math.max(2.2, Math.min(7, w - .4))), R.in(2.15, Math.max(2.2, Math.min(9, w - .4))), ...(B.kerb && w > 3 ? [w - R.in(.5, 1.3)] : [])]) { const q = spot(s, o); if (w > 3.4 && R.is(.7)) group(q.x, q.z, R.of([2, 2, 3]), R, id + o.toFixed(1)); else person(R.of(WHO.old), q.x, q.z, Math.atan2(-q.rz, q.rx) + (o < 3 ? PI : 0) + R.in(-.3, .3), R.of(o < 3 ? ALONE : [0, 0, POSE.bag, POSE.phone]), id + o.toFixed(1)); /* at the kerb one waits, farther back one looks at the shops */ } });
  }
  // big old boards that lean over the pavement there, one over the other, as in the bazaars of the town. Not on a house with a real name of its own
  for (const { p, e } of fronts) { if (!p.shopish || p.board || e.shops?.length || e.g == null || e.hide > 2 || e.len < 2.6 || !dice(p.id + 'leans' + e.a[0]).is(.7)) continue; const m = [e.a[0] + e.rx * e.len / 2, e.a[1] + e.rz * e.len / 2]; if (m[1] < CITY) continue; const n = route.north.nearest(...m); if (!BAZAAR.some(b => n.s > b.from && n.s < b.to) || (net.near(...m)?.e ?? 99) > 16) continue;
    const du = Math.max(e.du ?? 0, .2); lean: for (const [a, z] of [[.08, .92], [.05, .62], [.38, .95], [.05, .45], [.55, .95]].map(k => k.map(v => v * e.len))) for (const k of [.62, .42]) { if (z - a < 1.7) continue; const b = box(e, a, z, du, du + k), y0 = e.g + 3.5, y1 = e.g + Math.min(p.h + .4, 8.6); if (y1 - y0 > .8 && offRoad(b, .2) && claims.take(b, y0, y1, 'lean', p.id, c => c.own === p.id || c.tag === 'walk')) { e.lean = [a, z, k, y1 - e.g]; break lean; } } }
  // bundles of wire from house to house, close before the walls. Each end hangs on a short iron bracket at a real wall. tools/map/town/wire_ends.mjs finds those that touch a board or a balcony, and they are left out
  for (const { Q, spot, tag, on } of sides) { const outer = s => { const p = Q.at(s, {}); for (let o = 1.9; o < 14; o += .1) { const k = p.w / 2 + o, x = p.x - p.rx * k, z = p.z - p.rz * k, c = claims.at(x, z, c => /^(plot|front|lean)$/.test(c.tag)); if (c) return { o, own: c.own }; if ((net.near(x, z)?.e ?? 9) < .3) return null; } return null; };
    // the wall strip between two windows of a real house that is nearest to s: no bracket stands in a pane
    const pier = (s, own) => { const f = fronts.find(({ p }) => p.id === own); if (!f?.p.real?.face) return s; const { e, p } = f, W = e.len, n = p.real.face.bays ?? Math.max(1, Math.round(W / 3.4)), bw = W / n, q = spot(s, 2), r = spot(s + 1, 2), way = Math.sign((r.x - q.x) * e.rx + (r.z - q.z) * e.rz) || 1, u = (q.x - e.a[0]) * e.rx + (q.z - e.a[1]) * e.rz, to = Math.min(W - .25, Math.max(.25, Math.round(u / bw) * bw)); return Math.abs(to - u) < bw ? s + (to - u) * way : s; };
    const eye = s => { if (s > Q.length - 8 || !on(s)) return null; let h = outer(s); if (!h) return null; const s2 = pier(s, h.own), h2 = s2 === s ? h : outer(s2); if (h2?.own === h.own) { s = s2; h = h2; } const b = claims.at(...(t => [t.x, t.z])(spot(s, h.o + 1.8)), c => c.tag === 'plot' && c.own === h.own); let wall = null, o = h.o - .1; for (; o < h.o + 1.7; o += .05) { const t = spot(s, o); if (claims.at(t.x, t.z, c => c.tag === 'plot' && c.own === h.own)) { wall = [t.x, t.z]; break; } } const q = spot(s, o - .35); return b && wall && { wall, x: q.x, z: q.z, rx: q.rx, rz: q.rz, own: h.own, top: b.y1 - 5.8, g: land(q.x, q.z) }; };
    for (let s = 9; s < Q.length - 9; s += 3.2) { if (!on(s)) continue; const q = spot(s, 3); if (!q.flat || q.z < CITY) continue; const id = tag + 'bv' + Math.round(s * 10), R = dice(id); if (!R.is(.2)) continue; const n = route.north.nearest(q.x, q.z).s; if (!BAZAAR.some(b => n > b.from && n < b.to)) continue;
      const a = eye(s); if (!a) continue; for (let n = 0; n < 2; n++) { const b = eye(s + R.in(5, 15)); if (!b) continue; const dx = b.x - a.x, dz = b.z - a.z, l = Math.hypot(dx, dz), g = Math.max(a.g, b.g); let v = g + R.in(4.3, 7.4), y = v + R.in(-.6, .6); if (l < 3) continue; if (lowCable([a.x, a.z], [b.x, b.z], Math.min(v, y) - .75, .3)) { v = Math.max(v, g + 6.2); y = Math.max(y, g + 6.2); } /* over a lane 5 m stay free */ if (v > a.top || y > b.top || lowCable([a.x, a.z], [b.x, b.z], Math.min(v, y) - .75, .3)) continue;
      const poly = rect(a.x, a.z, dx / l, dz / l, 0, l, -.1, .1), lo = Math.min(v, y) - .75, hi = Math.max(v, y) + .2; if (claims.hit(poly, lo, hi, c => c.own !== 'web' && (c.tag === 'landmark room' || !/^(plot|metro|landmark|crown|trunk|pole|transformer|lamp)/.test(c.tag)))) continue; /* nothing of this may stand in its way; boards and balconies: see LOOSE */ Object.assign(claims.add(poly, lo, hi, 'wire', 'web'), { to: a.own, from: b.own }); if (!LOOSE.has(id)) cell(a.x, a.z).wires.push({ a: { t: 'eye', x: a.x, y: v, z: a.z, rx: a.rx, rz: a.rz, seed: 0 }, to: [b.x, y, b.z], walls: [a.wall, b.wall], seed: id }); break; } } }
  // ---- floor in front of the shops and the lane behind the strip
  for (const { p, e } of fronts) if (p.shopish && e.room > 1) { const m = [e.a[0] + e.rx * e.len / 2, e.a[1] + e.rz * e.len / 2]; let to=Math.min(e.room-.1,9.5);
    // Stop the paving before station stairs, piers and retaining walls.
    while(to>.5 && (!offRoad(box(e,0,e.len,0,to),.35)||claims.hit(box(e,0,e.len,0,to),e.g-2,e.g+2,c=>!/trunk|metro|retaining wall/.test(c.tag))))to-=.5;
    if(to>.5)cell(...m).floor.push({e,p,to}); }
  for (const { Q, spot, free, tag, on } of sides) for (let k = 0; k * 5 < Q.length - 12; k++) { if (!on(k * 5)) continue; const R = dice(tag + 'ground' + k), s = 6 + k * 5 + R.in(-2, 2), w = free(s); if (w < 5 || !R.is(.6)) continue; const r = R.in(.7, 1.9), q = spot(s, R.in(3.6 + r, Math.max(3.7 + r, Math.min(16, w - r)))); if (!q.flat || claims.at(q.x, q.z, c => /plot|landmark|lane/.test(c.tag)) || claims.hit(rect(q.x, q.z, q.dx, q.dz, -r * 1.5, r * 1.5, -r, r), q.y - .5, q.y + .1, c => !/plot|landmark|lane|trunk|metro|retaining wall/.test(c.tag)) || !offRoad(rect(q.x, q.z, q.dx, q.dz, -r * 1.5, r * 1.5, -r, r), .3)) continue; cell(q.x, q.z).floor.push({ patch: r, x: q.x, z: q.z, dx: q.dx, dz: q.dz, seed: tag + k, lift: (k % 5) * .004 }); }
  // ---- greenery: in the parks, cemeteries and woods of the map, and by the lake wherever there is an open patch
  const areas = data.flatMap(d => d.d.areas).filter(a => a.poly && /park|garden|cemet|wood|forest/.test(a.kind)).map(a => ({ poly: a.poly, box: bounds(a.poly) })), want = new Set(); for (const { Q, on } of sides) for (let s = 0; s < Q.length; s += 20) { if (!on(s)) continue; const p = Q.at(s, {}); for (const o of [-60, 0, 60]) want.add(Math.floor((p.x + p.rx * o) / CELL) + '_' + Math.floor((p.z + p.rz * o) / CELL)); }
  for (const id of want) { const [ci, cj] = id.split('_').map(Number); for (let i = 0; i < 5; i++) for (let j = 0; j < 5; j++) { const R = dice(`g${id}_${i}_${j}`), x = (ci * CELL) + (i + R() * .9) * CELL / 5, z = (cj * CELL) + (j + R() * .9) * CELL / 5, park = areas.some(a => within(a.box, x, z) && inside(a.poly, x, z)); if (z > CITY && !park || !R.is(z > CITY ? .5 : .76) || isGreen(route, { x, z })) continue; const q = net.near(x, z); if (q && q.e < 3) continue; tree(R.of(z > CITY ? [0, 0, 5, 1, 5, 6] : park ? isGreen(route, { x, z }, LAST) ? [0, 0, 1, 5, 6] : [0, 0, 2, 5, 3, 1, 6] : [0, 5, 2, 1, 5]), x, z, R.in(.8, 1.2), id + i + j); } }
  // ---- the verges along the lake road: tufts, silver grass, wild flowers and fallen leaves, thick by the path and
  // thinner under the trees. Each has looked for a free spot. [kind, x, y, z, size, turn, tone], drawn by look/lake/plants.js
  const wave = (x, z) => Math.sin(x * .13 + z * .05) + Math.sin(z * .17 - x * .04 + 2) + Math.sin((x + z) * .061);
  for (const { Q, spot, tag, on } of sides) for (let s = 6; s < Q.length - 6; s += .24) { if (!on(s)) continue;
    const p = Q.at(s); if (p.z > CITY) continue; const R = dice(tag + 'verge' + Math.round(s * 100)), o = 3.75 + Math.pow(R(), 2.1) * 19, q = spot(s + R() * .6, o), x = q.x, z = q.z, y = land(x, z); if (y < LEVEL + .45) continue;
    const n = net.near(x, z); if (n && n.e < (n.r.route ? 3.55 : .5) || claims.at(x, z, c => c.y0 < y + .4 && c.y1 > y && !/crown|wire/.test(c.tag))) continue; if (Math.abs(net.terrain.height(x, z) - y) > 1.2) continue;
    const w = wave(x, z), k = R(), shade = !!claims.at(x, z, c => c.tag === 'crown'), kind = shade && k < .42 ? 4 : w > 1.15 && k < .62 ? 3 : w < -1.3 && k < .30 && o > 5 ? 1 : k > .93 ? 3 : 2; const c = cell(x, z); (c.verge ??= []).push(kind, x, y - .02, z, (kind === 2 ? .85 : .8) + R() * .75, R() * 6.283, R()); }
  // ---- behind the front row: last, so that it can move nothing of the street itself
  const behind = planSides({ net, route, sides, claims, cells, cell, buildings, plots, areas: data.flatMap(d => d.d.areas ?? []), views, land, here, toRoad, zoneOf, offRoad, put, tree, hang: L.hang, woods }) ?? {}; L.join(cells, fronts);
  // Saddar: thick black bundles from pole to pole, lower than the power lines, after join() took away the poles that stood alone. The houses there are modelled places, so nothing hangs on their walls
  for (const [a, b, Q, k] of posts) { const m = Q.at((a.s + b.s) / 2, {}); if (m.z < CITY) continue; const n = route.north.nearest(m.x, m.z).s, R = dice('bundle' + k); if (THIN.some(([t, a, z]) => t === Q.tag && n > a && n < z)) continue; if (!BAZAAR.some(z => z.kerb && n > z.from && n < z.to && z.side === Q.tag)) continue;
    const A = a.it, B = b.it; if (![A, B].every(q => cell(q.x, q.z).items.includes(q))) continue; const dx = B.x - A.x, dz = B.z - A.z, l = Math.hypot(dx, dz); for (let i = 0; i < 2; i++) { const h = R.in(4.7, 5.3) + i * .55, u = A.y + h, v = B.y + h + R.in(-.25, .25), poly = rect(A.x, A.z, dx / l, dz / l, 0, l, -.2, .2), lo = Math.min(u, v) - .8, hi = Math.max(u, v) + .25, own = c => c.tag === 'wire' || c.own === A.t + A.seed || c.own === B.t + B.seed;
      if (lowCable([A.x, A.z], [B.x, B.z], lo, .3) || claims.hit(poly, lo, hi, own)) continue; Object.assign(claims.add(poly, lo, hi, 'wire', 'web'), { to: A.t + A.seed, from: B.t + B.seed }); cell(A.x, A.z).wires.push({ a: { t: 'eye', x: A.x, y: u, z: A.z, rx: -dz / l, rz: dx / l, seed: 0 }, to: [B.x, v, B.z], seed: 'bundle' + k + i }); } }
  // ---- people: on each stretch of Murree Road only as many as its film shows (town/counts.js), those with something to do first. Each block of 64 m counts for itself, so a part of the city gives the same as the whole
  for (const [id, c] of cells) { if (!c.people.length) continue; const rows = new Map(), keep = new Set(), [ci, cj] = id.split('_').map(Number);
    for (let i = 0; i < c.ranks.length; i++) { const x = c.people[i * 9 + 1], z = c.people[i * 9 + 3], n = route.north.nearest(x, z), p = route.north.at(n.s, {}), row = n.d < 32 && (x - p.x) * p.rx + (z - p.z) * p.rz < 0 && FILMED.find(r => n.s >= r[0] && n.s < r[1]); if (row) (rows.get(row) ?? rows.set(row, []).get(row)).push(i); else if (c.ranks[i] === 2) keep.add(i); }
    for (const [row, l] of rows) { let m = 0; const p = {}; for (let s = row[0] + 1; s < row[1]; s += 2) { route.north.at(s, p); const k = p.w / 2 + 4; if (Math.floor((p.x - p.rx * k) / CELL) === ci && Math.floor((p.z - p.rz * k) / CELL) === cj) m += 2; }
      const R = dice('few' + id + row[0]), most = Math.floor(row[3] * m / 20 + R()), luck = new Map(l.map(i => [i, dice('few' + c.people[i * 9 + 1].toFixed(2) + c.people[i * 9 + 3].toFixed(2))()])); let n = 0;
      for (const i of l.sort((a, b) => c.ranks[b] - c.ranks[a] || luck.get(a) - luck.get(b))) if (c.ranks[i] === 2 || n < most) { keep.add(i); n++; } }
    c.people = c.ranks.flatMap((_, i) => keep.has(i) ? c.people.slice(i * 9, i * 9 + 9) : []); delete c.ranks; }
  return { claims, cells, walks, wires, plots, landmarks, spots, dropped, lost, behind };
}
