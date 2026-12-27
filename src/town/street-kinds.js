// What each town street sells and how it looks. Read from street films of 2023 to 2025 (list of films and notes: docs/TOWN-LIFE.md).
// The film shows the trade and the look of a stretch, not the address of each shop: which shop stands where is a guess.
//
// from, to   part of the street, 0 to 1 from its start in the map data
// trade      groups of shop signs (city/kinds.js, wares.js), the more often a name stands here the more often it comes
// look       set of house forms and wall colours in city/building.js
// share      how many of the houses have shops. back: metres from the asphalt to a front that the map does not know
// floors     floors of houses whose height the map only guesses
// bikes      how much of the free edge is full of parked motorbikes, 0 to 1. rows: how many rows deep at most
// stalls     how often a stall or a cart stands at the edge. things: what else stands there
// cars       how often a car, van or rickshaw is parked where the edge is wide enough
// angled     cars stand side by side at an angle, where the edge is wide enough. median: how full of flower bushes the strip between two roads is
// web        how often a bundle of wires crosses the lane from house to house, for each 5 m
// crowd      people who walk or stand before the shops, for each 3 m of the edge
// people     how often a group stands or sits at the edge
// full       a crowded bazaar: how full the free edge is of goods, 0 to 1. wares: what lies at the shops. edge: what stands nearer to the road
// spots, every  what stands first at the road edge (umbrellas, fruit carts) and one in how many metres, before the bikes take the room
// arcade     brick arches with black boards stand before the shops. folk: who walks there (kinds of people.js), when it is not the usual mix
// line       how much of the edge has long rows of parked bikes
// parks      what stands at the kerb where 'cars' says so. Without it: cars, vans and rickshaws
// market     the walking street: sellers, handcarts and shoppers stand on the paving on both sides of the free strip
// kerb       a loaded cart at the kerb, one every 40 to 60 m, on one side after the other
// poles      false: no poles and no wires stand in this street
// shade      how often a cloth roof on posts stands before the shops, for each 3.4 m. tarp: how often a cloth hangs from house to house, for each 6 m
export const KINDS = {
  bikes: { trade: ['bikes', 'bikes', 'bikes', 'auto'], back: 3.3, share: .97, look: 'bikes', floors: [2, 2, 3, 3, 4], bikes: .95, rows: 2, stalls: .1, cars: .3, people: .5, things: ['tyres', 'tyres', 'drum', 'board'], crowd: .65, web: .5, line: .9, full: .72, shade: .4, tarp: 0, spots: ['umbrella', 'rehri', 'cart'], every: [20, 32], wares: ['tyres', 'tyres', 'cartons', 'drum', 'cooler', 'water', 'chairs', 'bundle', 'board'], edge: ['bike', 'bike', 'bike', 'bike', 'bike', 'bike', 'rehri', 'chairs', 'board'] },
  print: { trade: ['print', 'print', 'print', 'food', 'home'], back: 2.9, share: .95, look: 'bikes', floors: [2, 3, 3, 4], bikes: .65, rows: 1, stalls: .25, cars: .35, people: .6, things: ['board', 'board', 'cooler', 'plants'], crowd: .7, web: .5, line: .7, full: .75, shade: .45, tarp: 0, spots: ['umbrella', 'fruitcart', 'rehri', 'cart'], every: [13, 21], wares: ['cartons', 'cartons', 'bundle', 'board', 'plants', 'cooler', 'water', 'chairs', 'bookpile'], edge: ['bike', 'bike', 'bike', 'bike', 'rehri', 'board', 'chairs', 'sacks'] },
  // Kohati Bazaar: shoes, used goods, furniture, tiled steps. Cream and brown houses of three floors
  kohati: { trade: ['shoes', 'shoes', 'landa', 'home', 'grocery', 'tea'], back: 2.3, share: .96, look: 'cream', floors: [2, 3, 3, 3, 4], bikes: .4, rows: 1, stalls: .2, cars: .3, people: .8, crowd: .7, web: .5, line: .75, full: .8, shade: .4, tarp: 0, spots: ['umbrella', 'rehri', 'fruitcart', 'cart'], every: [12, 19], wares: ['shoerow', 'shoerow', 'heap', 'heap', 'cartons', 'bundle', 'glasscase', 'chairs', 'rack', 'cooler', 'water'], edge: ['bike', 'bike', 'bike', 'bike', 'rehri', 'board', 'chairs', 'sacks', 'shoerow'], things: ['sacks', 'crates', 'board', 'bench', 'cooler'] },
  // Jamia Masjid Road: tall brown houses close together, long balconies on every floor, umbrellas, rickshaws
  jamia: { trade: ['cloth', 'food', 'grocery', 'spice', 'home', 'jewel'], back: 1.9, share: .97, look: 'brown', floors: [3, 3, 4, 4], bikes: .35, rows: 1, stalls: .35, cars: .35, people: .9, crowd: .85, web: .7, line: .75, full: .85, shade: .45, tarp: 0, spots: ['umbrella', 'umbrella', 'umbrella', 'fruitcart', 'rehri', 'fruit'], every: [9, 15], wares: ['sacks', 'crates', 'heap', 'shoerow', 'chairs', 'cartons', 'bundle', 'pots', 'cooler', 'water', 'glasscase'], edge: ['bike', 'bike', 'bike', 'bike', 'rehri', 'fruitcart', 'sacks', 'crates', 'board'], things: ['crates', 'sacks', 'cooler', 'board'] },
  // Saidpur Road near Banni: carts with vegetables, food shops, repair shops
  carts: { trade: ['food', 'food', 'grocery', 'auto', 'home', 'health'], back: 3.2, share: .94, look: 'cream', floors: [2, 2, 3, 3], bikes: .35, rows: 1, stalls: .5, cars: .4, people: .8, crowd: .6, web: .35, line: .65, full: .72, shade: .4, tarp: 0, spots: ['fruitcart', 'fruitcart', 'cart', 'umbrella', 'fruit', 'rehri'], every: [8, 14], wares: ['degh', 'crates', 'sacks', 'chairs', 'cooler', 'water', 'cartons', 'bundle', 'plants', 'glasscase'], edge: ['bike', 'bike', 'bike', 'fruitcart', 'rehri', 'sacks', 'crates', 'board', 'chairs'], things: ['crates', 'sacks', 'bricks', 'dustbin', 'drum'] },
  // the wide part of Saidpur Road: plazas set back, cars parked before them
  avenue: { trade: ['health', 'food', 'office', 'home', 'phone', 'modern'], back: 6.7, median: .85, angled: true, share: .8, look: 'market', floors: [2, 3, 3, 4], bikes: .3, rows: 1, stalls: .15, cars: .85, people: .35, things: ['plants', 'plants', 'board', 'dustbin'] },
  // Asghar Mall Road: old brown houses, vans and loader rickshaws, later schools and clinics
  asghar: { trade: ['food', 'health', 'grocery', 'phone', 'cloth', 'home'], back: 3.4, share: .85, look: 'brown', floors: [2, 3, 3, 4], bikes: .4, rows: 1, stalls: .45, cars: .6, people: .6, things: ['sacks', 'cooler', 'board', 'dustbin'] },
  // Commercial Market: new glass plazas and long shop rows, clothes, shoes and cosmetics, racks outside, bikes side by side
  market: { trade: ['modern', 'modern', 'cloth', 'cloth', 'shoes', 'shoes', 'jewel', 'food', 'phone'], back: 5.2, share: .97, look: 'mall', floors: [2, 2, 3, 3, 4], bikes: .4, rows: 2, stalls: .3, angled: true, cars: .62, people: .9, things: ['rack', 'rack', 'rack', 'plants', 'board', 'cooler', 'dustbin'], crowd: .85, line: .7, full: .66, shade: .12, tarp: 0, folk: [0, 1, 3, 3, 4, 4, 4, 5, 5, 6, 7, 2], spots: ['juice', 'plants', 'bench', 'fruitcart', 'tikka'], every: [15, 24], kerb: ['barrow', 'barrow', 'barrow', 'donkey', 'loadbike'], wares: ['rack', 'rack', 'shoewall', 'shoewall', 'swatch', 'swatch', 'dummies', 'dummies', 'glasscase', 'chairs', 'water', 'cartons', 'heap', 'plants'], edge: ['bike', 'bike', 'bike', 'bike', 'bike', 'rack', 'board', 'swatch', 'plants', 'chairs'] },
  // the rebuilt walking part: brick arches with black boards before the shops, lamp posts, benches, plants, families. Seen in a film of November 2026; which part of the market it is, is a guess
  arches: { trade: ['modern', 'modern', 'cloth', 'cloth', 'shoes', 'jewel'], back: 5.2, share: 1, look: 'mall', floors: [2, 3, 3, 4], arcade: true, bikes: .12, rows: 1, stalls: .12, cars: 0, people: 1, crowd: .95, line: .18, full: .6, shade: 0, tarp: 0, folk: [0, 1, 3, 3, 4, 4, 4, 5, 5, 6, 7, 7, 2], spots: ['lamppost', 'bench', 'plants', 'lamppost', 'dustbin'], every: [5, 9], wares: ['dummies', 'dummies', 'rack', 'shoewall', 'swatch', 'glasscase', 'chairs', 'plants'], edge: ['bench', 'plants', 'dustbin', 'board', 'bike', 'water'], things: ['plants', 'bench', 'dustbin'] },
  // Sixth Road: two roads with a planted strip, food, clinics, schools and offices
  sixth: { trade: ['food', 'health', 'office', 'modern', 'phone', 'home', 'food'], back: 6.2, median: .7, angled: true, share: .78, look: 'market', floors: [2, 3, 3, 4], bikes: .35, rows: 1, stalls: .2, cars: .7, people: .4, things: ['plants', 'board', 'dustbin', 'cooler'] },
  // Fifth Road and Road 4B: homes with a yard, clinics and offices between them
  homes: { trade: ['health', 'office', 'grocery', 'home'], back: 5.2, median: .5, share: .34, look: 'market', floors: [2, 2, 2, 3], bikes: .16, rows: 1, stalls: .08, cars: .5, people: .2, things: ['plants', 'plants', 'dustbin'] },
  // Banni Chowk: carts with bananas and oranges side by side, food shops and pharmacies, crowds round the brick tower
  chowk: { trade: ['food', 'grocery', 'health', 'food', 'tea', 'cloth'], share: .97, look: 'bikes', floors: [2, 2, 3, 3], bikes: .3, rows: 1, stalls: .6, cars: .2, people: .95, crowd: .95, web: .6, line: .6, full: .9, shade: .5, tarp: 0, spots: ['fruitcart', 'fruitcart', 'fruitcart', 'umbrella', 'fruit'], every: [3.4, 6.5], wares: ['degh', 'crates', 'sacks', 'chairs', 'cooler', 'water', 'glasscase', 'cartons', 'bundle'], edge: ['bike', 'bike', 'bike', 'fruitcart', 'rehri', 'sacks', 'crates', 'chairs', 'board'], things: ['crates', 'sacks', 'cooler', 'bench'] },
  // Kartarpura Road: the food street, big pans before the shops, plastic chairs. No film seen: what stands there is a guess
  kartar: { trade: ['food', 'food', 'food', 'tea', 'grocery'], back: 1.6, share: .96, look: 'lane', floors: [2, 3, 3, 4], bikes: .4, rows: 1, stalls: .3, cars: 0, people: .9, crowd: .9, web: .8, line: .6, full: .9, shade: .5, tarp: .45, wares: ['degh', 'degh', 'degh', 'chairs', 'chairs', 'cooler', 'water', 'sacks', 'crates', 'glasscase'], edge: ['bike', 'bike', 'bike', 'rehri', 'fruitcart', 'chairs', 'chairs', 'umbrella', 'sacks'], things: ['bench', 'cooler', 'board'] },
  // Charpai Bazaar: string beds and furniture, as its name says. No film seen: the rest is a guess
  beds: { trade: ['home', 'home', 'landa', 'cloth', 'tea'], back: 1.5, share: .96, look: 'lane', floors: [2, 3, 3, 4], bikes: .4, rows: 1, stalls: .2, cars: 0, people: .8, crowd: .8, web: .85, line: .55, full: .9, shade: .4, tarp: .5, wares: ['charpai', 'charpai', 'charpai', 'charpai', 'chairs', 'bundle', 'heap', 'cartons', 'water'], edge: ['bike', 'bike', 'bike', 'charpai', 'rehri', 'chairs', 'sacks', 'umbrella'], things: ['bench', 'cooler', 'board'] },
  street: { trade: ['grocery', 'food', 'home', 'health', 'cloth', 'tea', 'phone'], share: .6, look: 'bikes', floors: [2, 2, 3, 3], bikes: .45, rows: 1, stalls: .3, cars: .35, people: .5, things: ['plants', 'drum', 'bricks', 'dustbin', 'sacks'] },
  // Sarafa Bazar: a lane of 3 m, jeweller beside jeweller, glass and warm light, brown shutters, thick wires
  gold: { trade: ['jewel', 'jewel', 'jewel', 'jewel', 'cloth'], share: 1, look: 'lane', floors: [3, 3, 4, 4], bikes: .85, rows: 1, stalls: .2, cars: 0, people: .9, crowd: .95, web: 1, line: .85, full: .92, shade: .42, tarp: .6, wares: ['glasscase', 'glasscase', 'glasscase', 'chairs', 'chairs', 'water', 'pots', 'bundle', 'bundle', 'cartons', 'cartons', 'cooler', 'heap', 'plants', 'sacks'], edge: ['bike', 'bike', 'bike', 'bike', 'bike', 'bike', 'rehri', 'rehri', 'umbrella', 'cone', 'sacks', 'water', 'chairs'], things: ['bench', 'cooler', 'glasscase', 'board'] },
  // Urdu Bazar: school books, paper, stamps, wedding cards; more and more shops now sell wedding clothes (Dawn, 2026)
  books: { trade: ['books', 'books', 'print', 'books', 'cloth', 'cloth'], back: 1.35, share: .98, look: 'lane', floors: [2, 3, 3, 4], bikes: .7, rows: 1, stalls: .2, cars: 0, people: .85, crowd: .9, web: 1, line: .7, full: .88, shade: .38, tarp: .5, wares: ['bookpile', 'bookpile', 'bookpile', 'cartons', 'cartons', 'swatch', 'dummies', 'board', 'chairs', 'water', 'bundle', 'cooler'], edge: ['bike', 'bike', 'bike', 'bike', 'rehri', 'bookpile', 'cartons', 'umbrella', 'cone', 'water'], things: ['board', 'bench', 'cooler', 'cartons'] },
  // Landa Bazaar: used clothes, shoes and quilts, on racks and in heaps before the shops
  used: { trade: ['landa', 'landa', 'landa', 'shoes', 'cloth'], back: 1.45, share: .98, look: 'lane', floors: [2, 2, 3, 3], bikes: .5, rows: 1, stalls: .35, cars: 0, people: .9, crowd: .95, web: .95, line: .45, full: .95, shade: .6, tarp: .55, wares: ['rack', 'rack', 'rack', 'heap', 'heap', 'shoerow', 'shoerow', 'bundle', 'bundle', 'dummies', 'chairs', 'water'], edge: ['rehri', 'rehri', 'heap', 'heap', 'shoerow', 'rack', 'rack', 'umbrella', 'umbrella', 'bike', 'bike', 'bundle'], things: ['rack', 'bench', 'sacks', 'bundle'] },
  // Sootar Gali, Tal Wali Gali: thread, lace, pots, spices, tools
  bazaar: { trade: ['spice', 'home', 'cloth', 'home', 'grocery', 'spice'], back: 1.3, share: .97, look: 'lane', floors: [3, 3, 4], bikes: .6, rows: 1, stalls: .3, cars: 0, people: .85, crowd: .9, web: 1, line: .6, full: .9, shade: .45, tarp: .55, wares: ['sacks', 'sacks', 'pots', 'pots', 'bundle', 'bundle', 'cartons', 'cartons', 'chairs', 'water', 'drum'], edge: ['bike', 'bike', 'bike', 'rehri', 'rehri', 'sacks', 'pots', 'umbrella', 'cone', 'water'], things: ['sacks', 'drum', 'bench', 'cartons'] },
  // Bazaar Kalan: wedding dresses and fancy clothes, jewellery, electronics, flowers (read in the newspapers, no film seen)
  kalan: { trade: ['cloth', 'cloth', 'jewel', 'cloth', 'phone', 'modern'], back: 1.5, share: .98, look: 'lane', floors: [3, 3, 4], bikes: .65, rows: 1, stalls: .25, cars: 0, people: .9, crowd: .95, web: 1, line: .6, full: .9, shade: .4, tarp: .6, wares: ['dummies', 'dummies', 'swatch', 'swatch', 'rack', 'glasscase', 'bundle', 'cartons', 'plants', 'chairs', 'water'], edge: ['bike', 'bike', 'bike', 'rehri', 'umbrella', 'swatch', 'plants', 'cone', 'water'], things: ['bench', 'cooler', 'board', 'glasscase'] },
  // Raja Bazaar from Fawara Chowk to Dingi Khoi Chowk: a walking street since November 2026. Brick arcades, gates, planters, benches, lamps and
  // boards come from landmarks/raja. Nothing of ours stands before the house fronts: no goods, bikes, cloth, poles or wires
  walk: { trade: ['cloth', 'cloth', 'home', 'jewel', 'grocery', 'shoes', 'food', 'modern'], share: 1, look: 'brown', floors: [2, 3, 3, 4], bikes: 0, rows: 0, stalls: 0, cars: 0, people: 0, crowd: 0, web: 0, poles: false, things: [], market: true },
  // Ganj Mandi Road, Dalgran Bazaar, Namak Mandi: wholesale of grain, pulses, salt and spices. Sacks in piles, handcarts and porters (trade list of the chamber of commerce, newspapers 2024 to 2026)
  grain: { trade: ['spice', 'grocery', 'spice', 'grocery', 'grocery', 'tea'], back: 1.7, share: .98, look: 'lane', floors: [2, 3, 3, 4], bikes: .45, rows: 1, stalls: .4, cars: .3, parks: ['pickup', 'donkey', 'donkey', 'barrow', 'barrow', 'truck'], people: .9, crowd: .9, web: 1, line: .45, full: .95, shade: .45, tarp: .5, spots: ['cart', 'rehri', 'cart', 'umbrella'], every: [9, 16], wares: ['sacks', 'sacks', 'sacks', 'sacks', 'heap', 'cartons', 'bundle', 'water', 'chairs', 'drum'], edge: ['rehri', 'sacks', 'sacks', 'cart', 'bike', 'bike', 'umbrella', 'cartons'], things: ['sacks', 'drum', 'cartons'] },
  // Narankari Bazaar: more than a thousand small shops, dry fruit, sweets, cosmetics, cartons with foreign goods
  sweets: { trade: ['grocery', 'food', 'grocery', 'modern', 'spice', 'home'], back: 1.3, share: .98, look: 'lane', floors: [2, 3, 3, 4], bikes: .4, rows: 1, stalls: .4, cars: .22, parks: ['barrow', 'barrow', 'pickup', 'loadbike', 'loadbike'], people: .95, crowd: .95, web: 1, line: .4, full: .95, shade: .45, tarp: .6, wares: ['cartons', 'cartons', 'cartons', 'sacks', 'glasscase', 'glasscase', 'bundle', 'heap', 'chairs', 'water'], edge: ['rehri', 'rehri', 'cartons', 'umbrella', 'bike', 'cone', 'water'], things: ['cartons', 'sacks', 'drum'] },
  // Bohar Bazaar: the wholesale market for medicine, the red Lal Haveli above it
  medicine: { trade: ['health', 'health', 'health', 'health', 'grocery', 'tea', 'office'], back: 1.7, share: .98, look: 'brown', floors: [2, 3, 3, 4], bikes: .75, rows: 1, stalls: .3, cars: .24, parks: ['pickup', 'loadbike', 'loadbike', 'barrow', 'rickshaw', 'car'], people: .85, crowd: .9, web: .95, line: .7, full: .88, shade: .4, tarp: .3, spots: ['umbrella', 'rehri', 'fruitcart'], every: [14, 24], wares: ['cartons', 'cartons', 'cartons', 'cartons', 'glasscase', 'chairs', 'water', 'bundle'], edge: ['bike', 'bike', 'bike', 'cartons', 'rehri', 'umbrella', 'chairs'], things: ['cartons', 'sacks', 'drum'] },
  // Old Sabzi Mandi Road: vegetables, as its name says. The rest is a guess
  greens: { trade: ['grocery', 'grocery', 'food', 'spice', 'tea'], back: 1.4, share: .97, look: 'lane', floors: [2, 2, 3], bikes: .3, rows: 1, stalls: .5, cars: .3, parks: ['donkey', 'barrow', 'barrow', 'pickup'], people: .95, crowd: .95, web: .9, line: .3, full: .95, shade: .6, tarp: .55, wares: ['crates', 'crates', 'crates', 'sacks', 'heap', 'cartons', 'water', 'chairs'], edge: ['fruitcart', 'fruitcart', 'crates', 'rehri', 'umbrella', 'sacks'], things: ['crates', 'sacks', 'drum'] },
  // Liaquat Road: electronics and phones round Imperial Market, hotels, food, parked cars and bikes (trade list, newspapers)
  electric: { trade: ['phone', 'phone', 'home', 'phone', 'food', 'hotel', 'office'], back: 3.1, share: .97, look: 'brown', floors: [2, 3, 3, 4, 4], bikes: .85, rows: 2, stalls: .35, cars: .42, parks: ['car', 'car', 'truck', 'hiace', 'rickshaw', 'rickshaw', 'loadbike', 'pickup', 'qingqi'], people: .8, crowd: .85, web: .7, line: .85, full: .82, shade: .42, tarp: 0, spots: ['umbrella', 'fruitcart', 'rehri', 'fruit'], every: [10, 18], wares: ['cartons', 'cartons', 'cartons', 'cooler', 'glasscase', 'chairs', 'water', 'board'], edge: ['bike', 'bike', 'bike', 'bike', 'rehri', 'fruitcart', 'cartons', 'board', 'chairs'], things: ['board', 'cartons', 'cooler', 'dustbin'] },
  // Gawalmandi, Tyre Bazaar: car parts, tyres, paint
  parts: { trade: ['auto', 'auto', 'auto', 'home', 'tea', 'food'], back: 2.9, share: .95, look: 'bikes', floors: [2, 2, 3, 3], bikes: .7, rows: 1, stalls: .25, cars: .42, parks: ['truck', 'pickup', 'tanker', 'car', 'car', 'loadbike', 'van'], people: .75, crowd: .75, web: .7, line: .65, full: .82, shade: .4, tarp: 0, spots: ['umbrella', 'rehri', 'cart'], every: [16, 28], wares: ['tyres', 'tyres', 'tyres', 'drum', 'cartons', 'cooler', 'water', 'chairs'], edge: ['bike', 'bike', 'bike', 'tyres', 'rehri', 'drum', 'board'], things: ['tyres', 'drum', 'board'] },
  // Hamilton Road, City Saddar Road, Kashmiri Bazaar, Gordon College Road: mixed trade. No picture seen, a guess after their neighbours
  mixed: { trade: ['home', 'cloth', 'food', 'grocery', 'health', 'books', 'phone', 'landa'], back: 2.6, share: .96, look: 'cream', floors: [2, 3, 3, 4], bikes: .65, rows: 1, stalls: .4, cars: .34, parks: ['car', 'car', 'rickshaw', 'rickshaw', 'qingqi', 'pickup', 'loadbike'], people: .85, crowd: .85, web: .75, line: .65, full: .85, shade: .45, tarp: 0, spots: ['fruitcart', 'umbrella', 'rehri', 'fruit'], every: [9, 16], wares: ['cartons', 'bundle', 'sacks', 'pots', 'chairs', 'water', 'swatch', 'glasscase', 'cooler'], edge: ['bike', 'bike', 'bike', 'rehri', 'fruitcart', 'sacks', 'board', 'chairs'], things: ['cartons', 'drum', 'board', 'dustbin'] },
  lane: { trade: ['grocery', 'tea', 'cloth', 'home'], share: .5, look: 'lane', floors: [2, 3, 3, 4], bikes: .55, rows: 1, stalls: .15, cars: 0, people: .5, crowd: .4, web: .75, things: ['plants', 'drum', 'dustbin', 'sacks', 'cartons', 'water', 'chairs', 'bundle'] },
};
/** English name of the street in the map (and its class, where the parts differ) -> its stretches */
export const STREETS = {
  'Kohati Bazaar': [{ to: .13, kind: 'chowk' }, { to: 1, kind: 'kohati' }],
  'Jamia Masjid Road': [{ to: .93, kind: 'jamia' }, { to: 1, kind: 'chowk' }],
  'Saidpur Road|tertiary': [{ to: .92, kind: 'carts' }, { to: 1, kind: 'chowk' }],
  'Saidpur Road|secondary': [{ to: 1, kind: 'avenue' }],
  'Asghar Mall Road': [{ to: 1, kind: 'asghar' }],
  'Commercial Market Road': [{ to: 1, kind: 'market' }], // the short part east of the round crossing has the arches: PART below
  '|secondary': [{ to: 1, kind: 'market' }], // the roads round the market have no name in the map
  'Road 6': [{ to: 1, kind: 'sixth' }],
  'Road 5': [{ to: 1, kind: 'homes' }],
  'Road 4B': [{ to: 1, kind: 'homes' }],
  'Sarafa Bazar': [{ to: 1, kind: 'gold' }],
  'New Sarafa Bazar': [{ to: 1, kind: 'gold' }],
  'Urdu Bazar': [{ to: 1, kind: 'books' }],
  'Landa Bazaar': [{ to: 1, kind: 'used' }],
  'Bazaar Kalan': [{ to: 1, kind: 'kalan' }],
  'Sootar Gali': [{ to: 1, kind: 'bazaar' }],
  'Tal Wali Gali': [{ to: 1, kind: 'bazaar' }],
  'Kartarpura Road': [{ to: 1, kind: 'kartar' }],
  'Charpai Bazaar': [{ to: 1, kind: 'beds' }],
  'Raja Bazar|walk': [{ to: 1, kind: 'walk' }],
  'Raja Bazar|secondary': [{ to: 1, kind: 'mixed' }],
  'Hamilton Road': [{ to: 1, kind: 'mixed' }],
  'Ganj Mandi Road': [{ to: 1, kind: 'grain' }],
  'Dalgiran Bazar': [{ to: 1, kind: 'grain' }],
  'Namak Mandi Bazar': [{ to: 1, kind: 'grain' }],
  'Naswari Bazaar': [{ to: 1, kind: 'grain' }],
  'Narankari Bazaar': [{ to: 1, kind: 'sweets' }],
  'Qasai Gali': [{ to: 1, kind: 'greens' }],
  'Old Sabzi Mandi Road': [{ to: 1, kind: 'greens' }],
  'Bohar Bazaar': [{ to: 1, kind: 'medicine' }],
  'Bazar Talwaran': [{ to: 1, kind: 'bazaar' }],
  'Liaqat Road': [{ to: 1, kind: 'electric' }],
  'Tyre Bazaar': [{ to: 1, kind: 'parts' }],
  'Gawalmandi Road': [{ to: 1, kind: 'parts' }],
  'City Saddar Road': [{ to: 1, kind: 'mixed' }],
  'Kashmiri Bazaar Road': [{ to: 1, kind: 'mixed' }],
  'Gordon College Road': [{ to: 1, kind: 'mixed' }],
  'College Road': [{ to: 1, kind: 'mixed' }],
  'Circular Road': [{ to: .74, kind: 'bikes' }, { to: .87, kind: 'print' }, { to: 1, kind: 'chowk' }],
};
/** streets of one name that differ: by where they start */
const PART = (S, s) => S.name === 'Commercial Market Road' && S.path.w[0] < 5 ? 'arches' : null;
const BIG = /primary|secondary|tertiary|unclassified/;
export function kindOf(S, s) { const part = PART(S, s); if (part) return KINDS[part]; const f = s / S.path.length, row = STREETS[S.name + '|' + S.cls] ?? STREETS[S.name]; return KINDS[row ? row.find(r => f <= r.to + 1e-6)?.kind ?? row.at(-1).kind : BIG.test(S.cls) ? 'street' : 'lane']; }
