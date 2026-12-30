// How crowded each street is: vehicles for each km of street on a normal day (cars), and people who walk on the road or cross it (folk).
// Estimated from still pictures of street films of 2025 (.pindi-data/ref/town): Banni and Circular Road show about 8 to 14 moving vehicles in one view, most of them bikes.
// Only on the walking strips. The part still open to traffic keeps its usual numbers.
// The arch lane beside the Al Janat Mall: 4 to 10 people walk on each 20 m in the film yHsts0tdhkU (15 pictures, 01:55 to 03:35, November 2026, evening). Its day is not seen.
export const WALK = { 'Raja Bazar': 420, 'Commercial Market lane': 420 };
const CALM = { cars: 52, folk: 0 };
// Estimated foot traffic along the new shop fronts. Use the existing
// vehicle count and give bikes a larger share, even on short links.
const offices = { cars: CALM.cars, folk: 80, bike: 1.5 };
const shops = { cars: CALM.cars, folk: 110, bike: 1.8 };
const FRONTAGES = {
  'Sixth Road': offices,
  'Fifth Road': offices,
  'Fourth B Road': offices,
  'Asghar Mall Road': offices,
  'Jamia Masjid al-Hanan Road': offices,
  'Imam Barra Road': offices,
  'Iqbal Road': shops,
  'Kashmir Road (Dalhousie Road)': shops,
  'Haider Road (Lawrence Road)': shops,
  'Haider Road': shops,
  'Adamjee Street': shops,
  'Mackeson Road': shops,
  'Naseer ud Din Road (Canning Road)': shops,
  'Railway Road': offices,
  'Station Road': offices,
  'Hospital Road': offices,
  'Bakery Road': shops,
  'Brownlow Street': shops,
  'Nashtar Street (Lytton Street)': shops,
  'Burton Road': shops,
  'Police Station Road': shops,
  'Hari Road': shops,
  'Garden Road': shops,
};
// Only the original bazaars reserve more traffic for the rider's own road.
// A new row of shop fronts does not reduce traffic in neighbouring streets.
const BUSY = {
  // Raja Bazaar estimates. Leave room for bikes to pass in the three lanes under 3.3 m.
  'Ganj Mandi Road': { cars: 85, folk: 230 },
  'Dalgiran Bazar': { cars: 75, folk: 290 },
  'Namak Mandi Bazar': { cars: 48, folk: 290 },
  'Naswari Bazaar': { cars: 55, folk: 300 },
  'Narankari Bazaar': { cars: 48, folk: 290 },
  'Bohar Bazaar': { cars: 80, folk: 310 },
  'Liaqat Road': { cars: 85, folk: 230 },
  'Sarafa Bazar': { cars: 85, folk: 330 }, 'New Sarafa Bazar': { cars: 75, folk: 310 }, 'Urdu Bazar': { cars: 85, folk: 270 }, 'Landa Bazaar': { cars: 80, folk: 330 }, 'Bazaar Kalan': { cars: 80, folk: 300 }, 'Sootar Gali': { cars: 55, folk: 270 }, 'Tal Wali Gali': { cars: 50, folk: 230 },
  'Circular Road': { cars: 105, folk: 115 }, 'Kohati Bazaar': { cars: 105, folk: 170 }, 'Saidpur Road': { cars: 95, folk: 105 }, 'Jamia Masjid Road': { cars: 90, folk: 120 }, 'Kartarpura Road': { cars: 80, folk: 160 }, 'Commercial Market Road': { cars: 95, folk: 125 },
};
// The divided part of a road with a wide apron before the shops: people walk on the apron and not on the asphalt.
// Film saidpur2_01, 00:00 to 01:24: one person crosses in eight pictures, nobody walks along the road, few walk on the apron.
// cars: about 28 for each km of one half by day, so that 670 to 710 an hour pass at 25 km/h, as the survey counted (docs/TOWN-FLOW.md).
// rush: how many more there are in rush than the usual level gives. pace: the part of his own speed that a driver takes there.
// The survey has no speeds. The lead chose 20 to 25 km/h by day and 12 to 15 in rush as values for the game.
const APRON = { 'Saidpur Road': { cars: 52, folk: 50, rush: 1.55, pace: { normal: .85, rush: .5 } } };
export const rushOf = S => busy(S).rush ?? 1;
// Late evening: the part of the vehicles by day. A Lahore study gives 2.5 % of a day in such an hour and 6 % by day, so .42 of them pass.
// They drive a little faster, so fewer are on the road at one time. The bazaars stay as full as their evening films.
// The other wide roads of Islamabad have fewer vehicles by day than the real evening, so they keep theirs.
const EVENING = .4, FULL = .85;
export const nightOf = S => S.pack ? /^(7th|Jinnah|Faisal) Avenue/.test(S.name ?? '') ? EVENING : FULL : byApron(S) || !BUSY[S.name] ? EVENING : FULL;
export const paceOf = (S, level) => byApron(S) ? APRON[S.name].pace[level] ?? 1 : 1;
export const byApron = S => !!S?.oneway && !!APRON[S.name];
// Jinnah and Faisal Avenue: the survey counted 33,000 to 73,000 vehicles a day for each direction. The game aims at 60 to 70 % of that,
// because every vehicle costs drawing time and the rider needs free ways between them (docs/TOWN-FLOW.md).
// rush: the usual level would give 1.32 times the day, the survey hours give 1.17.
const JINNAH = { cars: 98, folk: 0, rush: .89 }, FAISAL = { cars: 110, folk: 0, rush: .89 };
const WIDE = { 'Jinnah Avenue': JINNAH, 'Jinnah Avenue Bridge': JINNAH, 'Faisal Avenue': FAISAL, 'Faisal Avenue Underpass': FAISAL };
export const busy = S => (S.pack && WIDE[S.name] || (byApron(S) ? APRON[S.name] : BUSY[S.name])) ?? FRONTAGES[S.name] ?? CALM;
export const bazaar = name => !!BUSY[name];
