// What hangs on the shop fronts and which shops are open, for each street type (src/town/street-kinds.js) or part of Murree Road.
// One row for each type, so that the streets differ as the real ones do. `seen` says where a number comes from. No `seen`: an estimate.
//
// boards   shares of shops with 1, 2 and 3 boards over each other. The rest has none, or only letters painted on the wall
// open     shares of open, half shut and shut shops
// one      how often one owner has the whole front, with one wide board over all doors
// pale     how many boards are white, cream or light blue printed sheets
// blade    how many of the tall narrow boards that fit are really there (the plan keeps the room for them)
// lean     [how often big boards lean over the street, how many over each other at most]
// roof     how often a large advert or a board stands on the roof
// awning   how often a cloth roof hangs under the board
// painted  how often a shop without a board has its name painted on the wall in blue or red letters
// glass    how often an open shop has a glass front with a door. The others are open from wall to wall
// feet     how often the lower wall is painted blue, or another colour, with white above
// veranda  the shops lie behind white pillars, on a tiled floor with steps
const ANY = { boards: [.6, .24, .05], open: [.8, .05, .15], one: .45, pale: .4, blade: .3, lean: [0, 0], roof: .12, awning: .45, painted: .4, feet: .3, glass: .6 };
const row = o => ({ ...ANY, ...o });
export const FRONTS = {
  any: ANY,
  // Circular Road, bike market. Film GrGy3WJ6Aic by day, 26 fronts counted: 18 with one board, 5 with two, 3 with none; 18 of 23 boards pale; about 10 awnings.
  // SCOUT counted a second board on 40 of 100 fronts (.pindi-data/real/circular-road.md), I on 19: the number here lies between. 90 of 100 shops open
  bikes: row({ mix: ['auto', 'auto', 'food', 'tea', 'grocery'], boards: [.61, .29, .01], open: [.88, .02, .1], one: .62, pale: .76, blade: .1, roof: .05, awning: .5, painted: .7, feet: .6, glass: .45, seen: 'film GrGy3WJ6Aic' }),
  // the same film, the printers near Banni Chowk, 20 fronts counted: 11 with one board, 7 with two, 1 with three, 1 with none; about half of them pale. SCOUT: a second board on half of them, 80 to 85 of 100 open
  print: row({ mix: ['food', 'tea', 'grocery', 'health', 'phone'], boards: [.51, .41, .04], open: [.82, .03, .15], one: .5, pale: .52, blade: .2, roof: .08, awning: .5, painted: .08, feet: .25, seen: 'film GrGy3WJ6Aic' }),
  // Commercial Market, counted in .pindi-data/real/commercial-market.md (film yHsts0tdhkU, November 2026, night): one lit board over a shop, no second one but on rare corners;
  // in the white verandas none, or a small box across the walk; 85 to 95 of 100 shops open. How much of the road has verandas is an estimate
  market: row({ boards: [.9, .05, 0], open: [.92, .02, .06], one: .7, pale: .16, blade: .04, roof: .05, awning: .02, painted: 0, feet: 0, glass: 1, veranda: .58, seen: 'film yHsts0tdhkU' }),
  // the short part of Commercial Market Road east of the round crossing: no picture shows it. One board for each shop as in the photos of the road beside it (estimated)
  arches: row({ boards: [.92, .04, 0], open: [.92, .02, .06], one: .4, pale: .16, blade: .02, roof: 0, awning: 0, painted: 0, feet: 0, glass: 1, seen: 'estimated' }),
  // the lane with the brick arches: the arch before the shop carries the board, the shop behind it has none
  walk: row({ boards: [.5, 0, 0], open: [.8, 0, .2], one: .2, pale: .1, blade: 0, roof: 0, awning: 0, painted: 0, feet: 0, seen: '4 pictures, August 2026' }), // behind the arches of Raja Bazaar
  archlane: row({ boards: [.06, 0, 0], open: [.94, .01, .05], one: .4, pale: .1, blade: 0, roof: 0, awning: 0, painted: 0, feet: 0, glass: 1, seen: 'film yHsts0tdhkU' }),
  // Banni Chowk, film 6vLalxe4Hiw by day: large pale boards on the roof edge of low shops, nearly all shops open
  chowk: row({ boards: [.66, .24, .02], open: [.88, .03, .09], pale: .55, blade: .1, awning: .5 }),
  // wide roads with plazas set back (film euoOVKo0HQc of Saidpur Road): a board over the door, now and then a clinic or an academy above it
  avenue: row({ boards: [.56, .16, .03], pale: .45, blade: .15, awning: .15, feet: .05, roof: .1 }), sixth: row({ boards: [.58, .2, .04], pale: .45, blade: .15, awning: .18, feet: .05 }), homes: row({ boards: [.55, .12, .02], pale: .45, blade: .1, awning: .15, feet: .05 }),
  // Sarafa Bazar, film idvK3c8V_9Q, July 2025: a dark board with gold letters over the glass, a small lit name box across the lane
  gold: row({ boards: [.78, .16, .02], open: [.92, .02, .06], pale: .05, blade: .4, lean: [.3, 1], awning: .3, painted: 0, feet: 0, mix: ['jewel', 'jewel', 'jewel', 'spice', 'spice', 'tea'], seen: 'film idvK3c8V_9Q' }),
  lane: row({ boards: [.6, .14, .02], open: [.86, .04, .1], blade: .3, lean: [.15, 1], pale: .3 }),
  // parts of Murree Road
  saddar: row({ boards: [.58, .26, .06], open: [.72, .06, .22] }), old: row({ boards: [.54, .32, .08], open: [.72, .06, .22], blade: .4 }), mid: row({ boards: [.56, .28, .06], open: [.72, .06, .22] }), north: row({ boards: [.6, .22, .04], open: [.72, .06, .22] }),
};
/** made-up names: which kinds of shop stand beside each other, for a house without a trade of its own */
export const MIX = {
  saddar: ['cloth', 'phone', 'office', 'shoes', 'food', 'bank', 'health', 'office', 'home'], old: ['cloth', 'jewel', 'food', 'tea', 'grocery', 'auto', 'home', 'health', 'shoes', 'office'], mid: ['jewel', 'cloth', 'home', 'health', 'food', 'phone', 'shoes', 'grocery', 'office'], north: ['auto', 'phone', 'home', 'health', 'food', 'office', 'tea', 'grocery', 'bank', 'cloth'],
};
/** the same for the looks of the town streets */
export const LOOK_MIX = {
  saddar: ['office', 'cloth', 'shoes', 'phone', 'food', 'modern'],
  raja: ['cloth', 'shoes', 'jewel', 'home', 'modern', 'grocery'],
  bikes: ['food', 'tea', 'grocery', 'phone', 'office', 'home'], lane: ['grocery', 'tea', 'cloth', 'home', 'food'], cream: ['shoes', 'food', 'home', 'grocery', 'cloth', 'phone'], brown: ['cloth', 'food', 'jewel', 'grocery', 'home', 'tea'], market: ['cloth', 'shoes', 'food', 'phone', 'health', 'modern'], mall: ['modern', 'cloth', 'shoes', 'phone', 'food'],
};
/** who hangs a board before an upper floor */
export const UPSTAIRS = ['office', 'office', 'office', 'health', 'health', 'phone', 'cloth', 'hotel'];
/** printed sheets as they hang in the bike market and beside the wide roads: ground, letters, second colour */
export const PRINTS = [['#eef0ee', '#1c4f9a', '#c4231f'], ['#f3efe2', '#b3202a', '#1f4a7a'], ['#dfe8ec', '#17456a', '#c8342c'], ['#f4f1ea', '#22222a', '#c4231f'], ['#cfe3ea', '#1b4f6e', '#b3202a'], ['#ece6d6', '#7a1f28', '#1f5a4a'], ['#e6e2d8', '#1f5a4a', '#b3202a'], ['#d9dfe2', '#8a1f24', '#22304a']];
/** trades whose names can hang as such a sheet */
export const PRINTED = ['bikes', 'auto', 'row', 'print', 'phone', 'health', 'food', 'tea', 'grocery', 'home', 'cloth', 'shoes', 'modern', 'office'];
/** what each kind of shop puts out before its door (src/town/street-plan.js). A thing of this table never stands before another shop, a home or a wall */
export const GOODS = {
  bikes: ['tyres', 'tyres', 'cartons', 'drum', 'chairs', 'board'], auto: ['tyres', 'tyres', 'drum', 'cartons'], print: ['board', 'board', 'cartons', 'bundle', 'chairs'], food: ['degh', 'chairs', 'chairs', 'cooler', 'crates', 'water'], tea: ['chairs', 'chairs', 'cooler', 'water'], grocery: ['sacks', 'crates', 'cartons', 'cooler', 'water'],
  cloth: ['rack', 'dummies', 'swatch', 'bundle', 'heap'], shoes: ['shoewall', 'shoerow', 'shoerow', 'cartons'], jewel: ['glasscase', 'chairs'], health: ['board', 'chairs', 'water'], phone: ['glasscase', 'glasscase', 'board', 'cartons'], home: ['chairs', 'pots', 'cartons', 'trunks', 'rugs', 'charpai'], office: ['board'], bank: [], hotel: ['chairs', 'board', 'water'],
  books: ['bookpile', 'bookpile', 'cartons', 'board'], landa: ['heap', 'bundle', 'rack', 'shoerow'], spice: ['sacks', 'sacks', 'pots', 'bundle'], modern: ['rack', 'dummies', 'swatch', 'board'],
};
export const SOLD = new Set(Object.values(GOODS).flat());
