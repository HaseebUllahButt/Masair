// Owner fault 17: "too many random people everywhere". People on foot only where a film or a photo of that street was counted, and only so many.
// [who stands or sits, who walks] for 20 m of the whole street by day, the low end of the count. A street that is not here has nobody.
// tools/map/town/cut.mjs thins the saved plan with the first number, busy.js gives walkers.js the second one.
export const COUNTED = {
  'Circular Road': [4, 2], // films GrGy3WJ6Aic and 6vLalxe4Hiw: 6 to 12 before the shops of the bike market
  'Sarafa Bazar': [3.5, 2], // film idvK3c8V_9Q: 5 to 10 in the lane, 6 to 12 in the wider part, 1 to 4 of them in the middle for 30 m
  'Kohati Bazaar': [4, 2], // film uZ-BjU6WA_I: 8 to 15 round the corners and carts; the carts are gone
  'Commercial Market Road': [1.5, 1], // eleven photos of July 2024, noon: 1 to 4
  'Saidpur Road': [1.5, 1], // films _Q4QXtnsSo4 and euoOVKo0HQc: 2 to 6 along the wide part, 4 to 8 under the trees
  'Sixth Road': [2.5, 1.5], // photos of KartaView 2024: 4 to 10
  'Kashmir Road (Dalhousie Road)': [.7, .4], 'Haider Road (Lawrence Road)': [.7, .4], 'Haider Road': [.7, .4], // 24 photos of June and July 2024: 0 to 3
};
/** Murree Road, both sides together. The ride film (f024 to f102) shows 66 people on foot: one or two in a view */
export const MURREE_FOLK = { stand: 1.2, walk: 300 }; // who stands, for 100 m; metres of pavement from one walker to the next
