// Owner fault 15: "random carts everywhere, remove them". Carts, stalls, tea stands and the umbrellas of sellers stay only where a film or a
// photo shows one at that very place. Everything that places things asks here; tools/map/town/cut.mjs takes them out of the saved town plan.
export const CARTS = /^(fruitcart|rehri|cart|barrow|donkey|juice|tikka|degh|umbrella|spread|fruit|chai|barber|cobbler)$/;
/** the start of the seed of the things that a picture shows at their exact place */
const SEEN = [
  /:real\d/, // town/real-shops.js: each with its film
  /~pale$/, // Sarafa Bazar before Patiala Jewellers, film idvK3c8V_9Q 02:15 to 02:18
  /~film\d+$/, // Sarafa Bazar, one red umbrella farther on the same side, film idvK3c8V_9Q 02:21 to 02:33
  /^zarkonPlaza/, // Saddar, the open corner before the juice shop: landmarks/saddar/north.js
];
/** is this a cart or a stall that no picture shows? */
export const guessed = (t, seed) => CARTS.test(t) && !SEEN.some(r => r.test(seed));
