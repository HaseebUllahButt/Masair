import { faizabad } from './faizabad.js';
import { street } from './street.js';
import { landmarks } from './landmarks.js';
import { large } from './large.js';
import { median } from './median.js';
import { bikes } from './bikes.js';
import { cars } from './cars.js';
import { entry, material } from './kit.js';
import { buildPier, buildMetro, buildStation } from './metro.js';
import { transport, bus } from './vehicle.js';
export const MODELS = {
  ...faizabad,
  ...street,
  ...landmarks,
  ...large,
  ...median,
  ...cars,
  ...bikes,
  pier: entry(6.57, 7.6, 2.42, buildPier),
  viaduct: entry(14.1, 17.61, 58.68, () =>
    buildMetro({ rise: 9, track: Array.from({ length: 15 }, (_, i) => [i * i * 0.024, 9, 4 * i - 28]) }),
  ),
  station: entry(22.6, 20, 62, () => buildStation()),
  metrobus: transport(2.55, 3.43, 18, (low) => bus(low)),
};
/** the shaders of the Metro and of the street, asked for before the first of their parts is there */
export function modelShaders(shaders) { for (const n of ['concrete', 'body', 'stationGlass']) shaders.soon(material(n)); }
