// See docs/TRAFFIC.md for the evidence. All weights and driving choices are estimates.
// Columns: % city morning/night, lake morning/night, free km/h city/lake,
// lane preference (0 kerb, 1 median), fraction 10+ years old, nominal metres, habits.
// These kinds use the street weights in town/traffic-kinds.js. They do
// not enter the draws for Murree Road or the lake.
const street = [0, 0, 0, 0];
const rows = {
  cd70:       [[28,21,18,14], [40,49], 0.35, 0.34, [0.72,1.68,1.9], { bike:true, stop:0.03 }],
  cg125:      [[12,10,12,10], [47,58], 0.55, 0.28, [0.76,1.72,1.94], { bike:true, stop:0.02 }],
  delivery:   [[2,5,1,2],     [42,50], 0.36, 0.19, [0.72,1.68,1.9], { bike:true, stop:0.13 }],
  auto:       [[8,6,0,0],     [35,35], 0.12, 0.39, [1.37,1.83,2.72], { stop:0.9 }],
  qingqi:     [[0,0,0,0],     [28,28], 0.05, 0.40, [1.43,1.86,3.14], { stop:0.6 }],
  mehran:     [[4,4,3,3],     [41,52], 0.50, 0.84, [1.405,1.41,3.3]],
  alto:       [[8,9,9,9],     [45,58], 0.60, 0,    [1.475,1.49,3.395]],
  corolla:    [[5,7,9,9],     [52,78], 0.92, 0.12, [1.775,1.475,4.62]],
  oldcorolla: [[3,3,3,3],     [47,64], 0.67, 1,    [1.695,1.48,4.53]],
  city:       [[4,5,5,6],     [51,74], 0.85, 0.25, [1.748,1.49,4.44]],
  cultus:     [[3,3,3,3],     [44,56], 0.56, 0,    [1.6,1.54,3.6]],
  civic:      [[3,4,5,6],     [53,80], 0.94, 0.06, [1.799,1.433,4.63]],
  wagonr:     [[2,2,2,2],     [42,55], 0.48, 0.18, [1.475,1.67,3.6]],
  swift:      [[2,3,5,6],     [49,70], 0.72, 0,    [1.735,1.52,3.845]],
  haval:      [[3,5,9,11],    [52,78], 0.90, 0,    [1.886,1.724,4.653]],
  bolan:      [[4,3,3,2],     [37,47], 0.27, 0.57, [1.395,1.845,3.255], { bus:0.25 }],
  every:      [[2,2,3,3],     [39,51], 0.34, 0,    [1.475,1.895,3.395], { bus:0.13 }],
  ravi:       [[2,2,3,3],     [36,45], 0.16, 0.50, [1.395,1.65,3.23]],
  hiace:      [[4,4,6,5],     [42,57], 0.38, 0.42, [1.88,2.285,5.38], { bus:0.60 }],
  coach:      [[1,1.5,1,2],   [38,54], 0.34, 0.32, [2.56,3.93,12], { bus:0.70, big:true }],
  bedford:    [[0,0.5,0,1],   [32,44], 0.12, 0.95, [2.54,4.43,8.43], { big:true }],
  handcart:   [street, [4,4],   0.03, 0,    [1.08,1.77,2.32]],
  scooter:    [street, [34,34], 0.25, 0,    [0.72,1.65,1.84], { bike:true }],
  family:     [street, [30,30], 0.28, 0.34, [0.72,1.68,1.9], { bike:true }],
  bikeLoad:   [street, [27,27], 0.15, 0.34, [0.98,1.83,2.11], { bike:true }],
  raviLoad:   [street, [28,28], 0.14, 0.50, [1.395,2.05,3.23]],
  hiaceDoor:  [street, [30,30], 0.17, 0.42, [2.06,2.285,5.38], { bus:0.75 }],
  qingqiFull: [street, [21,21], 0.05, 0.40, [1.43,1.86,3.14], { stop:0.9 }],
  donkey:     [street, [6,6],   0.03, 0,    [1.47,1.75,3.85]],
  shehzore:   [street, [28,28], 0.16, 0.35, [1.85,2.48,5.15]],
  tanker:     [street, [23,23], 0.12, 0.4,  [2.25,2.94,6.45], { big:true }],
  isbFeeder:  [street, [35,35], 0.1,  0,    [2.55,3.35,10], { big:true, bus:1 }],
};

export const dayDensity = { golden: 0.93, night: 0.76, lakeGolden: 0.72, lakeNight: 0.55 };
const mixes = [0, 1, 2, 3].map(i => Object.fromEntries(
  Object.entries(rows).map(([id, [shares, speeds, like, age, size, habits]]) =>
    [id, { share: shares[i], v: speeds[i >> 1] / 3.6, like, age, size, ...habits }]),
));
export function mixFor(lake, night) {
  return mixes[(lake ? 2 : 0) + (night ? 1 : 0)];
}
export const KINDS = mixes[0];

// Map points from public/map/bus.json. The hospital is an estimated road point by OSM way 23013910.
// They indicate demand. Drivers must find a safe kerb, away from the actual intersection.
const local = ['auto', 'bolan', 'hiace', 'every'];
export const WAIT = [
  [-787.4, 645.7, 0.8],   // Saddar
  [-204.4, 30.6, 0.5],    // Marrir
  [40.9, -302.6, 0.4],    // Moti Mehal
  [71.8, -656.9, 0.7],    // Liaquat Bagh
  [3.4, -1533, 0.8],      // Committee Chowk
  [100.3, -2302.4, 0.5],  // Waris Khan
  [228.3, -2592, 0.4],    // Naz Cinema
  [483, -3070, 0.85, ['auto', 'bolan', 'every']], // Benazir Bhutto Hospital
  [645.7, -3301.1, 0.7],  // Chandni Chowk
  [935.5, -4028.3, 0.5],  // Rehmanabad
  [1187.4, -4818.2, 0.8], // Sixth Road
  [1308, -5310.2, 0.5],   // Double Road
  [1423.9, -5598.9, 0.6], // Shamsabad
  [1654.1, -6784.6, 0.9], // Faizabad
].map(([x, z, share, kinds = local]) => ({ x, z, share, kinds }));

// The fleet finds the shirt by its original colour.
export const CLOTH = { cd70: 0xd1d0bb, delivery: 0xd1d0bb, cg125: 0x5e788e, auto: 0x164198, qingqi: 0xd0b391,
  family: 0xd1d0bb, bikeLoad: 0xd1d0bb, scooter: 0xd1d0bb, qingqiFull: 0xd0b391 };
const white = 0xeeeae3, silver = 0xb4bbc1, dark = 0x23262b, grey = 0x656d74;
// Estimated car colours before fading. Each entry represents 2.5 percent.
const repeat = (paint, count) => Array(count).fill(paint);
const neutral = [...repeat(white, 20), ...repeat(silver, 8), ...repeat(grey, 6), ...repeat(dark, 4)];
const cars = [...neutral, 0x29405e, 0x962631];
const premium = [...neutral, 0x274058, 0x274058];
const vans = [white, white, white, 0xd4d4ce, 0x9fb0b4];
const bikes = [0x16171b, 0x16171b, 0xa3161c, 0xa3161c, 0x1f3557];
const qingqi = [0x187771, 0x9c2a26, 0x2f5f94, 0x3d7a3a];
const paints = {
  family: bikes, bikeLoad: bikes, raviLoad: vans, hiaceDoor: vans,
  qingqiFull: qingqi, isbFeeder: [0x75dfd5],
  cd70: bikes, cg125: bikes, delivery: bikes, civic: premium, haval: premium,
  bolan: vans, hiace: vans, every: vans, ravi: vans,
  auto: [0x259542, 0x14743c, 0x49a74f],
  qingqi,
  coach: [0xe5e6e0, 0xd9cfae, 0xc7d3da],
  bedford: [0xc52026, 0x1d6a4b, 0x1f4f86, 0xd08a1c],
};
// On an auto the second tint belongs to the rear canvas. Use the same
// swatch as the body so a given shade of green always has its own top.
const tops = [0x164198, 0x20212b, 0x254979];
export const autoCanvas = swatch => tops[Math.floor(swatch * tops.length)];
export function paintFor(id, rnd, age = KINDS[id]?.age ?? 0, swatch = rnd()) {
  const palette = paints[id] ?? cars;
  const c = palette[Math.floor(swatch * palette.length)];
  if (rnd() >= age) return c;
  // Sun and dust soften contrast. Tint once per vehicle, including the far shape.
  const faded = (channel, sand) => Math.round(channel * 0.78 + sand * 0.22);
  return (faded(c >> 16, 196) << 16) | (faded((c >> 8) & 255, 176) << 8) | faded(c & 255, 146);
}
