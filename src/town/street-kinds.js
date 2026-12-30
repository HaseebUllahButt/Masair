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
// fence      how much of that strip has an iron fence, where it has no bushes. lot: a strip wider than 6.5 m is full of parked cars and bikes
// web        how often wires cross the street: a few thin ones from a pole, or a web from house to house (WEBS)
// crowd      people who walk or stand before the shops, for each 3 m of the edge
// people     how often a group stands or sits at the edge
// full       a crowded bazaar: how full the free edge is of goods, 0 to 1. wares: what lies at the shops. edge: what stands nearer to the road
// spots, every  what stands first at the road edge (umbrellas, fruit carts) and one in how many metres, before the bikes take the room
// least      metres from the asphalt to a real shop, also where the map draws a house nearer: before the bike shops lie two rows and a way for people (film GrGy3WJ6Aic, 06:14; the metres are an estimate)
// stands     false: no umbrellas and no handcarts of sellers, only those that a picture shows (things in real-shops.js)
// masts      tall floodlights: [metre, side as in T.sg, kind of thing], from a film
// arcade     brick arches with black boards stand before the shops. folk: who walks there (kinds of people.js), when it is not the usual mix
// line       how much of the edge has long rows of parked bikes
// parks      what stands at the kerb where 'cars' says so. Without it: cars, vans and rickshaws
// market     the walking street: sellers, handcarts and shoppers stand on the paving on both sides of the free strip
// no         sellers that never stand there, also not at the mouth of a side lane
// mix        which vehicles park there, and how often. sells: which stands of sellers, when not all. sparse: metres from one umbrella or handcart to the next
// median     how often a bush stands on the strip between the two roads of a wide street. 1: only bushes stand there, and nobody parks on it (photos of Saddar)
// level      worn concrete lies level with the road (flatEdge in market.js): vehicles stand from the edge of the asphalt on
// narrow     the gold lane: single bikes flush at closed shutters where it is narrow, a row at an angle on one side where it is wide (street-life.js)
// kerb       a loaded cart at the kerb, one every 40 to 60 m, on one side after the other
// poles      false: no poles and no wires stand in this street
// shade      how often a cloth roof on posts stands before the shops, for each 3.4 m. tarp: how often a cloth hangs from house to house, for each 6 m
const MEN_ = [0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 3, 3, 3, 3, 3, 6, 5]; // the bike market and the printers of Circular Road: 95 to 98 of 100 are men (counted, .pindi-data/real/circular-road.md)
export const KINDS = {
  bikes: { stands: false, folk: MEN_, trade: ['bikes', 'bikes', 'bikes', 'auto'], back: 5.4, least: 5.4, share: .97, look: 'bikes', floors: [2, 2, 3, 3, 4], bikes: .95, rows: 2, stalls: 0, cars: .3, people: .5, things: ['tyres', 'tyres', 'water', 'board'], crowd: .65, web: .5, line: .9, full: .72, shade: 0, tarp: 0, wares: ['tyres', 'tyres', 'cartons', 'tyres', 'cooler', 'water', 'chairs', 'bundle', 'board'], edge: ['bike', 'bike', 'bike', 'bike', 'bike', 'bike', 'chairs', 'board', 'tyres'] },
  print: { stands: false, folk: MEN_, trade: ['print', 'print', 'print', 'food', 'home'], back: 2.9, share: .95, look: 'bikes', floors: [2, 3, 3, 4], bikes: .65, rows: 1, stalls: 0, cars: .35, people: .6, things: ['board', 'board', 'cooler', 'plants'], crowd: .7, web: .5, line: .7, full: .75, shade: .1, tarp: 0, wares: ['cartons', 'cartons', 'bundle', 'board', 'plants', 'cooler', 'water', 'chairs', 'bookpile'], edge: ['bike', 'bike', 'bike', 'bike', 'board', 'chairs', 'sacks'] },
  // Kohati Bazaar: shoes, used goods, furniture, tiled steps. Cream and brown houses of three floors
  kohati: { trade: ['shoes', 'shoes', 'landa', 'home', 'grocery', 'tea'], back: 2.3, share: .96, look: 'cream', floors: [2, 3, 3, 3, 4], bikes: .4, rows: 1, stalls: .2, cars: .3, people: .8, crowd: .7, web: .5, line: .75, full: .8, shade: .4, tarp: 0, spots: ['umbrella', 'rehri', 'fruitcart', 'cart'], every: [12, 19], wares: ['shoerow', 'shoerow', 'heap', 'heap', 'cartons', 'bundle', 'glasscase', 'chairs', 'rack', 'cooler', 'water'], edge: ['bike', 'bike', 'bike', 'bike', 'rehri', 'board', 'chairs', 'sacks', 'shoerow'], things: ['sacks', 'crates', 'board', 'bench', 'cooler'] },
  // Jamia Masjid Road: tall brown houses close together, long balconies on every floor, umbrellas, rickshaws
  jamia: { trade: ['cloth', 'food', 'grocery', 'spice', 'home', 'jewel'], back: 1.9, share: .97, look: 'brown', floors: [3, 3, 4, 4], bikes: .35, rows: 1, stalls: .35, cars: .35, people: .9, crowd: .85, web: 0, line: .75, full: .85, shade: .45, tarp: 0, spots: ['umbrella', 'umbrella', 'umbrella', 'fruitcart', 'rehri', 'fruit'], every: [9, 15], wares: ['sacks', 'crates', 'heap', 'shoerow', 'chairs', 'cartons', 'bundle', 'pots', 'cooler', 'water', 'glasscase'], edge: ['bike', 'bike', 'bike', 'bike', 'rehri', 'fruitcart', 'sacks', 'crates', 'board'], things: ['crates', 'sacks', 'cooler', 'board'] },
  // Saidpur Road near Banni: carts with vegetables, food shops, repair shops
  carts: { trade: ['food', 'food', 'grocery', 'auto', 'home', 'health'], back: 3.2, share: .94, look: 'cream', floors: [2, 2, 3, 3], bikes: .35, rows: 1, stalls: .5, cars: .4, people: .8, crowd: .6, web: .35, line: .65, full: .72, shade: .4, tarp: 0, spots: ['fruitcart', 'cart', 'rehri', 'fruitcart', 'umbrella', 'tikka'], every: [15, 26], wares: ['degh', 'crates', 'sacks', 'chairs', 'cooler', 'water', 'cartons', 'bundle', 'plants', 'glasscase'], edge: ['bike', 'bike', 'bike', 'fruitcart', 'rehri', 'sacks', 'crates', 'board', 'chairs'], things: ['crates', 'sacks', 'bricks', 'bricks', 'wheelbin', 'drum'], level: true, mix: ['car', 'car', 'car', 'car', 'car', 'van', 'van', 'pickup', 'rickshaw', 'rickshaw'] },
  // the wide part of Saidpur Road: plazas set back, cars parked before them
  avenue: { trade: ['health', 'food', 'office', 'home', 'phone', 'modern'], back: 6.7, median: .85, angled: true, share: .8, look: 'market', floors: [2, 3, 3, 4], bikes: .3, rows: 1, stalls: .15, cars: .85, people: .35, things: ['plants', 'plants', 'board', 'dustbin'], level: true, crowd: .42, folk: [0, 0, 0, 0, 0, 0, 1, 1, 2, 3, 3, 4], mix: ['car', 'car', 'car', 'car', 'car', 'car', 'car', 'car', 'van', 'van', 'pickup', 'rickshaw'] },
  // Asghar Mall Road: old brown houses, vans and loader rickshaws, later schools and clinics
  asghar: { trade: ['food', 'health', 'grocery', 'phone', 'cloth', 'home'], back: 3.4, share: .92, look: 'brown', floors: [2, 3, 3, 4], bikes: .4, rows: 1, stalls: .45, cars: .42, parks: ['van', 'van', 'loadbike', 'pickup', 'rickshaw', 'qingqi', 'car', 'barrow'], people: .8, crowd: .72, web: .55, line: .5, full: .74, shade: .36, tarp: 0, spots: ['fruitcart', 'umbrella', 'cart', 'rehri', 'fruit'], every: [11, 19], wares: ['sacks', 'crates', 'cartons', 'chairs', 'cooler', 'water', 'bundle', 'pots', 'glasscase'], edge: ['bike', 'bike', 'bike', 'bike', 'fruitcart', 'rehri', 'sacks', 'board', 'chairs'], things: ['sacks', 'cooler', 'board', 'dustbin'] },
  // Commercial Market: new glass plazas and long shop rows, clothes, shoes and cosmetics, racks outside, bikes side by side
  market: { stands: false, shady: true, trade: ['modern', 'modern', 'cloth', 'cloth', 'shoes', 'shoes', 'jewel', 'food', 'phone'], back: 5.2, share: .97, look: 'mall', floors: [2, 2, 3, 3, 4], bikes: .4, rows: 2, stalls: 0, angled: true, cars: .62, people: .9, things: ['plants', 'board'], crowd: .85, line: .7, full: .4, shade: 0, tarp: 0, folk: [0, 0, 0, 1, 2, 3, 3, 3, 4, 4, 5, 6], wares: ['plants', 'chairs', 'board', 'plants'], edge: ['bike', 'bike', 'plants', 'board'] },
  // the short narrow part of Commercial Market Road east of the round crossing. No picture shows it: shops of the market, few people and no parked rows are a guess
  arches: { stands: false, trade: ['modern', 'modern', 'cloth', 'cloth', 'shoes', 'jewel'], back: 5.2, share: 1, look: 'mall', floors: [2, 3, 3, 4], bikes: .12, rows: 1, stalls: 0, cars: 0, people: 1, crowd: .95, line: .18, full: .3, poles: false, shade: 0, tarp: 0, folk: [0, 0, 1, 2, 3, 3, 3, 4, 4, 4, 5, 5, 6, 7], wares: ['plants', 'chairs', 'board'], edge: ['plants', 'board'], things: ['plants', 'board'] },
  // the rebuilt walking lane of Commercial Market, from the Al Janat Mall to T2 Plaza: brick arches with one dark board each, black lamp posts, benches, planters, wooden boxes,
  // families. No vehicles, no poles, no wires. Film yHsts0tdhkU of November 2026, about 12 m between the arches. SCOUT has proved the area; the lane runs on the south side of the mall, the exact line is estimated
  archlane: { trade: ['modern', 'modern', 'cloth', 'cloth', 'shoes', 'jewel', 'books'], back: 3.2, share: 1, look: 'mall', floors: [3, 3, 4, 4], arcade: true, masts: [[96, 1, 'flood'], [73, -1, 'flood'], [53, 1, 'flood'], [24, 1, 'flood'], [4, -1, 'floodpole']], bikes: 0, rows: 1, stalls: 0, cars: 0, people: 1, crowd: .95, line: 0, full: .3, poles: false, shade: 0, tarp: 0, folk: [0, 0, 1, 2, 3, 3, 3, 4, 4, 4, 5, 5, 6, 7], spots: ['steelbench', 'lamppost', 'planter', 'steelbench', 'wheelbin', 'lamppost', 'planter', 'slatbox'], every: [5, 9], wares: ['dummies', 'rack', 'shoewall', 'glasscase'], edge: ['steelbench', 'planter', 'wheelbin', 'planter', 'steelbench'], things: ['planter', 'steelbench', 'wheelbin'] },
  // Sixth Road: two roads with a planted strip, food, clinics, schools and offices
  sixth: { folk: [0, 0, 0, 1, 1, 2, 3, 3, 3, 4, 5, 6], trade: ['phone', 'food', 'health', 'office', 'modern', 'phone', 'food', 'print', 'home'], back: 5.8, median: .62, fence: .5, angled: true, share: .86, look: 'market', floors: [2, 3, 3, 4], bikes: .4, rows: 2, stalls: .03, cars: .62, people: .75, crowd: .62, web: 0, line: .5, full: .52, shade: .14, tarp: 0, spots: ['chai', 'umbrella', 'chai'], every: [50, 95], wares: ['chairs', 'chairs', 'glasscase', 'cartons', 'plants', 'cooler', 'water', 'board', 'degh', 'dummies'], edge: ['bike', 'bike', 'bike', 'bike', 'bike', 'board', 'chairs', 'chairs'], things: ['plants', 'board', 'dustbin', 'cooler', 'bench'], level: true, mix: ['car', 'car', 'car', 'car', 'car', 'car', 'car', 'van', 'pickup', 'rickshaw', 'rickshaw'], sells: ['chai'], no: ['fruitcart', 'fruit', 'cart', 'juice', 'rehri', 'barrow', 'tikka'] },
  // Fifth Road and Road 4B: homes with a yard, clinics and offices between them
  homes: { trade: ['health', 'food', 'office', 'grocery', 'modern', 'home', 'tea'], back: 4.8, median: .6, fence: .35, angled: true, share: .72, look: 'market', floors: [2, 2, 3, 3], bikes: .35, rows: 1, stalls: .3, cars: .55, people: .65, crowd: .5, web: 0, line: .42, full: .44, shade: .14, tarp: 0, spots: ['fruitcart', 'cart', 'umbrella', 'plants', 'fruit', 'tikka'], every: [16, 28], wares: ['plants', 'chairs', 'crates', 'cooler', 'water', 'cartons', 'board', 'glasscase', 'sacks'], edge: ['bike', 'bike', 'bike', 'bike', 'plants', 'fruitcart', 'rehri', 'board', 'chairs'], things: ['plants', 'plants', 'dustbin', 'bench', 'bricks'] },
  // Banni Chowk: carts with bananas and oranges side by side, food shops and pharmacies, crowds round the brick tower
  chowk: { folk: [0, 0, 0, 1, 1, 1, 2, 3, 3, 5], trade: ['food', 'grocery', 'health', 'food', 'tea', 'cloth'], share: .97, look: 'bikes', floors: [2, 2, 3, 3], bikes: .3, rows: 1, stalls: .6, cars: .2, people: .95, crowd: .95, web: .6, line: .6, full: .9, shade: .5, tarp: 0, spots: ['fruitcart', 'fruitcart', 'fruitcart', 'umbrella', 'fruit'], every: [3.4, 6.5], wares: ['degh', 'crates', 'sacks', 'chairs', 'cooler', 'water', 'glasscase', 'cartons', 'bundle'], edge: ['bike', 'bike', 'bike', 'fruitcart', 'rehri', 'sacks', 'crates', 'chairs', 'board'], things: ['crates', 'sacks', 'cooler', 'bench'] },
  // Kartarpura Road: the food street, big pans before the shops, plastic chairs. No film seen: what stands there is a guess
  kartar: { trade: ['food', 'food', 'food', 'tea', 'grocery'], back: 1.6, share: .96, look: 'lane', floors: [2, 3, 3, 4], bikes: .4, rows: 1, stalls: .3, cars: 0, people: .9, crowd: .9, web: .8, line: .6, full: .9, shade: .5, tarp: .45, wares: ['degh', 'degh', 'degh', 'chairs', 'chairs', 'cooler', 'water', 'sacks', 'crates', 'glasscase'], edge: ['bike', 'bike', 'bike', 'rehri', 'fruitcart', 'chairs', 'chairs', 'umbrella', 'sacks'], things: ['bench', 'cooler', 'board'] },
  // Charpai Bazaar: string beds and furniture, as its name says. No film seen: the rest is a guess
  beds: { trade: ['home', 'home', 'landa', 'cloth', 'tea'], back: 1.5, share: .96, look: 'lane', floors: [2, 3, 3, 4], bikes: .4, rows: 1, stalls: .2, cars: 0, people: .8, crowd: .8, web: .85, line: .55, full: .9, shade: .4, tarp: .5, wares: ['charpai', 'charpai', 'charpai', 'charpai', 'chairs', 'bundle', 'heap', 'cartons', 'water'], edge: ['bike', 'bike', 'bike', 'charpai', 'rehri', 'chairs', 'sacks', 'umbrella'], things: ['bench', 'cooler', 'board'] },
  street: { trade: ['grocery', 'food', 'home', 'health', 'cloth', 'tea', 'phone'], back: 2.7, share: .88, look: 'bikes', floors: [2, 2, 3, 3], bikes: .45, rows: 1, stalls: .4, cars: .35, parks: ['car', 'rickshaw', 'rickshaw', 'qingqi', 'loadbike', 'pickup', 'barrow'], people: .8, crowd: .72, web: .55, line: .5, full: .74, shade: .38, tarp: 0, spots: ['fruitcart', 'umbrella', 'rehri', 'cart', 'fruit'], every: [10, 18], wares: ['crates', 'sacks', 'chairs', 'cooler', 'water', 'cartons', 'bundle', 'pots', 'plants'], edge: ['bike', 'bike', 'bike', 'fruitcart', 'rehri', 'sacks', 'board', 'chairs'], things: ['plants', 'drum', 'bricks', 'dustbin', 'sacks'] },
  // Iqbal Road is the old Trunk Bazaar (Dawn): painted steel trunks in piles before the shops, hotels, tea
  trunk: { trade: ['home', 'home', 'home', 'hotel', 'food', 'cloth', 'phone', 'tea'], back: 2.9, median: .15, fence: .9, share: .97, look: 'brown', floors: [2, 3, 3, 4], bikes: .55, rows: 1, stalls: .35, cars: .36, parks: ['car', 'rickshaw', 'rickshaw', 'qingqi', 'loadbike', 'pickup', 'barrow', 'donkey'], people: .85, crowd: .85, web: .7, line: .5, full: .88, shade: .4, tarp: 0, spots: ['umbrella', 'rehri', 'fruitcart', 'cart'], every: [10, 18], wares: ['trunks', 'trunks', 'trunks', 'trunks', 'trunks', 'chairs', 'cartons', 'water', 'pots', 'bundle'], edge: ['bike', 'bike', 'bike', 'trunks', 'trunks', 'rehri', 'fruitcart', 'board', 'chairs'], things: ['trunks', 'board', 'cooler', 'drum'] },
  // Saddar. Kashmir Road (12 photos of KartaView, 30 June and 1 July 2024, day): branded clothes, shoes, tailors. Cars stand close together at an angle or along the road, 3 to 5 for 20 m,
  // 0 to 3 bikes, 1 to 3 people, no stall. The median has round bushes only. verge: its east end near the Metro: walls, dirt, a few huts, some rickshaws. How far the shops stand back is an estimate
  kashmir: { trade: ['shoes', 'cloth', 'modern', 'shoes', 'office', 'cloth', 'modern', 'bank'], back: 5.6, median: 1, angled: true, share: .96, look: 'saddar', floors: [2, 3, 3, 4, 4], bikes: .3, rows: 1, stalls: 0, stands: false, cars: .85, people: .4, crowd: .45, web: 0, level: true, folk: [0, 1, 3, 3, 4, 4, 5, 6, 7, 2, 0, 3], things: ['plants', 'board', 'dustbin'], mix: ['car', 'car', 'car', 'car', 'car', 'car', 'car', 'car', 'car', 'van', 'pickup', 'rickshaw'] },
  verge: { trade: ['auto', 'auto', 'home', 'food'], back: 5.6, median: 1, share: .96, look: 'cream', floors: [1, 2, 2, 3], bikes: .1, rows: 1, stalls: 0, stands: false, cars: .3, people: .2, crowd: .2, web: 0, level: true, folk: [0, 0, 0, 1, 1, 2, 3, 3, 4], things: ['dustbin'], mix: ['car', 'car', 'pickup', 'rickshaw', 'rickshaw'] },
  // Haider Road (12 photos of one ride, Sunday 30 June 2024, 13:12 to 13:14): banks, copy shops, offices, long walls. Cars at an angle on level sand and concrete, 2 to 5 for 20 m before shops,
  // 0 to 3 bikes, 0 to 3 people, one green umbrella in the whole street. A median of about 3 m with round bushes and no parking on it
  haider: { trade: ['bank', 'office', 'print', 'office', 'shoes', 'bank', 'office', 'modern'], back: 6.2, median: 1, angled: true, share: .95, look: 'saddar', floors: [2, 3, 3, 4], bikes: .3, rows: 1, stalls: 0, stands: false, cars: .85, people: .35, crowd: .4, web: 0, level: true, folk: [0, 0, 0, 1, 1, 2, 3, 3, 4], things: ['plants', 'board', 'dustbin'], mix: ['car', 'car', 'car', 'car', 'car', 'car', 'car', 'car', 'car', 'van', 'pickup', 'rickshaw'] },
  // Adamjee Road: two markets for mobile phones, car parts, the small Chhota Bazar
  adamjee: { trade: ['phone', 'phone', 'auto', 'auto', 'modern', 'food', 'home', 'phone'], back: 3, share: .96, look: 'market', floors: [2, 3, 3, 4], bikes: .65, rows: 1, stalls: .35, cars: .4, parks: ['car', 'car', 'rickshaw', 'rickshaw', 'van', 'loadbike', 'pickup'], people: .85, crowd: .82, web: .5, line: .62, full: .78, shade: .32, tarp: 0, spots: ['umbrella', 'fruitcart', 'rehri', 'juice'], every: [11, 19], wares: ['tyres', 'glasscase', 'glasscase', 'cartons', 'cartons', 'chairs', 'water', 'cooler', 'drum'], edge: ['bike', 'bike', 'bike', 'bike', 'rehri', 'fruitcart', 'board', 'tyres', 'chairs'], things: ['tyres', 'board', 'cartons', 'cooler'] },
  // Canning Road: carpets and things made by hand
  carpets: { trade: ['home', 'home', 'cloth', 'home', 'jewel', 'food', 'home'], back: 2.9, share: .97, look: 'cream', floors: [2, 3, 3, 4], bikes: .5, rows: 1, stalls: .3, cars: .38, people: .8, crowd: .72, web: .4, line: .5, full: .8, shade: .3, tarp: 0, spots: ['umbrella', 'fruitcart', 'rehri', 'plants'], every: [13, 22], wares: ['rugs', 'rugs', 'rugs', 'rugs', 'pots', 'swatch', 'chairs', 'water', 'charpai'], edge: ['bike', 'bike', 'bike', 'rugs', 'board', 'rehri', 'plants', 'chairs'], things: ['plants', 'board', 'bench', 'cooler'] },
  // the roads to the station: hotels, tea, food at every hour, rickshaws in rows. A guess
  station: { trade: ['hotel', 'food', 'tea', 'hotel', 'grocery', 'phone', 'food', 'health'], back: 3, share: .95, look: 'brown', floors: [2, 3, 3, 4], bikes: .45, rows: 1, stalls: .5, cars: .5, parks: ['rickshaw', 'rickshaw', 'rickshaw', 'qingqi', 'qingqi', 'hiace', 'car', 'barrow', 'donkey'], people: .9, crowd: .8, web: .6, line: .42, full: .82, shade: .42, tarp: 0, spots: ['fruitcart', 'umbrella', 'cart', 'rehri', 'fruit', 'juice'], every: [9, 16], wares: ['degh', 'degh', 'chairs', 'chairs', 'cooler', 'water', 'bundle', 'trunks', 'cartons', 'glasscase'], edge: ['bike', 'bike', 'fruitcart', 'rehri', 'chairs', 'bundle', 'board', 'sacks'], things: ['bench', 'cooler', 'bundle', 'board'] },
  // Hospital Road: chemists, clinics, tea and fruit for those who visit. A guess after its name
  clinics: { trade: ['health', 'health', 'health', 'food', 'tea', 'grocery', 'hotel'], back: 2.9, share: .96, look: 'cream', floors: [2, 3, 3, 4], bikes: .55, rows: 1, stalls: .4, cars: .42, parks: ['car', 'car', 'rickshaw', 'rickshaw', 'qingqi', 'van'], people: .85, crowd: .76, web: .45, line: .55, full: .76, shade: .36, tarp: 0, spots: ['fruitcart', 'juice', 'umbrella', 'fruit', 'cart'], every: [10, 18], wares: ['cartons', 'cartons', 'chairs', 'chairs', 'cooler', 'water', 'glasscase', 'plants', 'crates'], edge: ['bike', 'bike', 'bike', 'fruitcart', 'rehri', 'chairs', 'board'], things: ['bench', 'cooler', 'board', 'plants'] },
  // the other streets of Saddar: clothes, bags, food, watches from handcarts (The News). Which street sells what is a guess
  saddar: { trade: ['cloth', 'food', 'modern', 'grocery', 'shoes', 'phone', 'home', 'health'], back: 3, median: .4, fence: .6, share: .96, look: 'cream', floors: [2, 3, 3, 4], bikes: .55, rows: 1, stalls: .38, cars: .4, parks: ['car', 'car', 'rickshaw', 'rickshaw', 'qingqi', 'loadbike', 'van', 'barrow'], people: .85, crowd: .8, web: .55, line: .55, full: .78, shade: .36, tarp: 0, folk: [0, 0, 1, 1, 2, 3, 3, 4, 4, 5, 6, 7], spots: ['fruitcart', 'umbrella', 'rehri', 'juice', 'cart'], every: [10, 18], wares: ['rack', 'dummies', 'glasscase', 'shoerow', 'heap', 'cartons', 'chairs', 'water', 'cooler', 'swatch'], edge: ['bike', 'bike', 'bike', 'rehri', 'fruitcart', 'rack', 'board', 'heap', 'chairs'], things: ['board', 'rack', 'cooler', 'dustbin', 'bench'] },
  // Sarafa Bazar: a lane of 3 m, jeweller beside jeweller, glass and warm light, brown shutters, thick wires
  gold: { trade: ['jewel'], share: 1, look: 'lane', floors: [3, 3, 4, 4], bikes: .85, rows: 1, stalls: 0, cars: 0, people: .9, crowd: .95, doors: 1.6, web: 1, line: .85, full: .92, shade: .42, tarp: .6, wares: ['glasscase', 'glasscase', 'glasscase', 'chairs', 'chairs', 'chairs', 'water', 'water', 'pots', 'bundle', 'bundle', 'cartons', 'sacks'], edge: ['bike', 'bike', 'bike', 'bike', 'bike', 'bike', 'umbrella', 'water', 'water', 'chairs', 'sacks'], things: ['bench', 'glasscase', 'board'], level: true, narrow: true, sparse: [22, 36], folk: [0, 0, 0, 0, 0, 1, 1, 1, 2, 3, 3, 3, 4, 5], no: ['fruitcart', 'fruit', 'juice', 'cart', 'tikka', 'chai', 'barrow'] },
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
  // side lanes without a film: small shops under homes, some neighbours who talk, a cart now and then, goods and pots at the doors, cloth between the houses
  lane: { trade: ['grocery', 'tea', 'cloth', 'home', 'food', 'health'], share: .62, look: 'lane', floors: [2, 3, 3, 4], bikes: .45, rows: 1, stalls: .25, cars: 0, people: .8, crowd: .62, web: .75, line: .4, full: .45, shade: .22, tarp: .3, spots: ['fruitcart', 'rehri', 'fruitcart', 'umbrella'], every: [26, 48], wares: ['chairs', 'sacks', 'cartons', 'water', 'plants', 'crates', 'pots', 'bundle'], edge: ['bike', 'bike', 'plants', 'chairs', 'sacks', 'drum'], things: ['plants', 'plants', 'drum', 'dustbin', 'sacks', 'cartons', 'water', 'chairs', 'bundle'] },
};
// the north half of old Saidpur Road (film euoOVKo0HQc, 02:00 to 03:48, by day): big trees, vegetable carts with red umbrellas, cars along the edge, few shops and few bikes. A car stands wholly beside the road there, so our own houses stand 4.6 m from it (estimated from the film)
KINDS.leafy = { ...KINDS.carts, back: 4.6, bikes: .2, full: .34, crowd: .45, spots: ['fruitcart', 'umbrella', 'fruitcart', 'rehri', 'umbrella'], every: [11, 19] };
// the last 21 m of Kohati Bazar before Murree Road: men and a few bikes at the corner, no cart and no stall (ride film, f063 to f066)
KINDS.kohatimouth = { ...KINDS.kohati, spots: undefined, stands: false, stalls: 0, edge: ['bike', 'bike', 'bike', 'board', 'chairs', 'sacks', 'shoerow'] };
for (const k in KINDS) KINDS[k].name = k;
/** English name of the street in the map (and its class, where the parts differ) -> its stretches */
export const STREETS = {
  'Kohati Bazaar': [{ to: .13, kind: 'chowk' }, { to: .95, kind: 'kohati' }, { to: 1, kind: 'kohatimouth' }],
  'Jamia Masjid Road': [{ to: .93, kind: 'jamia' }, { to: 1, kind: 'chowk' }],
  'Saidpur Road|tertiary': [{ to: .5, kind: 'leafy' }, { to: .92, kind: 'carts' }, { to: 1, kind: 'chowk' }],
  'Saidpur Road|secondary': [{ to: 1, kind: 'avenue' }],
  'Asghar Mall Road': [{ to: 1, kind: 'asghar' }],
  'Commercial Market lane': [{ to: 1, kind: 'archlane' }],
  'Commercial Market Road': [{ to: 1, kind: 'market' }], // the short part east of the round crossing is narrow and quiet: PART below
  '|secondary': [{ to: 1, kind: 'market' }], // the roads round the market have no name in the map
  'Sixth Road': [{ to: 1, kind: 'sixth' }],
  'Fifth Road': [{ to: 1, kind: 'homes' }],
  'Fourth B Road': [{ to: 1, kind: 'homes' }],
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
  'Iqbal Road': [{ to: 1, kind: 'trunk' }],
  'Fowara Chowk': [{ to: 1, kind: 'electric' }],
  'Kashmir Road (Dalhousie Road)': [{ to: 1, kind: 'kashmir' }],
  'Haider Road (Lawrence Road)': [{ to: 1, kind: 'haider' }],
  'Haider Road': [{ to: 1, kind: 'haider' }],
  'Adamjee Street': [{ to: 1, kind: 'adamjee' }],
  'Mackeson Road': [{ to: 1, kind: 'adamjee' }],
  'Naseer ud Din Road (Canning Road)': [{ to: 1, kind: 'carpets' }],
  'Railway Road': [{ to: 1, kind: 'station' }],
  'Station Road': [{ to: 1, kind: 'station' }],
  'Hospital Road': [{ to: 1, kind: 'clinics' }],
  'Holy Family Road': [{ to: 1, kind: 'clinics' }], // the hospital stands farther along it: a guess, no picture seen
  'Bakery Road': [{ to: 1, kind: 'saddar' }],
  'Brownlow Street': [{ to: 1, kind: 'saddar' }],
  'Nashtar Street (Lytton Street)': [{ to: 1, kind: 'saddar' }],
  'Burton Road': [{ to: 1, kind: 'saddar' }],
  'Police Station Road': [{ to: 1, kind: 'saddar' }],
  'Hari Road': [{ to: 1, kind: 'saddar' }],
  'Garden Road': [{ to: 1, kind: 'saddar' }],
  'Circular Road': [{ to: .66, kind: 'bikes' }, { to: .93, kind: 'print' }, { to: 1, kind: 'chowk' }],
};
/** Webs of thick wire from house to house: only in streets where a film shows them. The number = metres from one try to the next. Films and frames: docs/TOWN-LIFE.md
 *  Sarafa Bazar idvK3c8V_9Q 00:33, 00:36, 01:15 to 01:30, 02:18. Kohati Bazaar uZ-BjU6WA_I. Circular Road GrGy3WJ6Aic 00:55, 01:17, 02:01 (cables cross the road, the thick bundles hang along the first floor) */
export const WEBS = { 'Sarafa Bazar': 1.3, 'Kohati Bazaar': 5, 'Circular Road': 9 };
/** streets of one name that differ: by where they start */
const PART = (S, s) => S.name === 'Commercial Market Road' && S.path.w[0] < 5 ? 'arches' : S.name === 'Kashmir Road (Dalhousie Road)' && S.path.at(s, at_).x > -630 ? 'verge' : null, at_ = {};
const BIG = /primary|secondary|tertiary|unclassified/;
export function kindOf(S, s) { const part = PART(S, s); if (part) return KINDS[part]; const f = s / S.path.length, row = STREETS[S.name + '|' + S.cls] ?? STREETS[S.name]; return KINDS[row ? row.find(r => f <= r.to + 1e-6)?.kind ?? row.at(-1).kind : BIG.test(S.cls) ? 'street' : 'lane']; }
