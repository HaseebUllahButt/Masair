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
// people     how often a group stands or sits at the edge
export const KINDS = {
  bikes: { trade: ['bikes', 'bikes', 'bikes', 'auto'], back: 3.3, share: .9, look: 'bikes', floors: [2, 2, 3, 3, 4], bikes: .95, rows: 2, stalls: .1, cars: .3, people: .5, things: ['tyres', 'tyres', 'drum', 'board'] },
  print: { trade: ['print', 'print', 'print', 'food', 'home'], back: 2.9, share: .85, look: 'bikes', floors: [2, 3, 3, 4], bikes: .65, rows: 1, stalls: .25, cars: .35, people: .6, things: ['board', 'board', 'cooler', 'plants'] },
  chowk: { trade: ['food', 'grocery', 'health', 'tea', 'cloth'], share: .8, look: 'bikes', floors: [2, 2, 3, 3], bikes: .4, rows: 1, stalls: .8, cars: .25, people: .8, things: ['crates', 'sacks', 'cooler', 'bench'] },
  street: { trade: ['grocery', 'food', 'home', 'health', 'cloth', 'tea', 'phone'], share: .6, look: 'bikes', floors: [2, 2, 3, 3], bikes: .45, rows: 1, stalls: .3, cars: .35, people: .5, things: ['plants', 'drum', 'bricks', 'dustbin', 'sacks'] },
  lane: { trade: ['grocery', 'tea', 'cloth'], share: .4, look: 'lane', floors: [2, 3, 3, 4], bikes: .3, rows: 1, stalls: .12, cars: 0, people: .35, things: ['plants', 'drum', 'dustbin', 'sacks'] },
};
/** English name of the street in the map -> its stretches */
export const STREETS = {
  'Circular Road': [{ to: .74, kind: 'bikes' }, { to: .95, kind: 'print' }, { to: 1, kind: 'chowk' }],
};
const BIG = /primary|secondary|tertiary|unclassified/;
export function kindOf(S, s) { const f = s / S.path.length, row = STREETS[S.name]; return KINDS[row ? row.find(r => f <= r.to + 1e-6)?.kind ?? row.at(-1).kind : BIG.test(S.cls) ? 'street' : 'lane']; }
