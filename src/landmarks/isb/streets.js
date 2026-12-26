// Islamabad plots are batched by CITY. The caller supplies a rectangle
// wholly inside the mapped polygon, with its street edge at d = 0.
import { dice } from '../../city/placekit.js';
import { block } from './blocks.js';
import { home } from './homes.js';
import { station } from './station.js';
import { green } from './green.js';

export const KINDS = {
  villa:      { w: [6, 32], d: [8, 42], floors: [1, 3] },
  flats:      { w: [8, 42], d: [8, 38], floors: [3, 6] },
  office:     { w: [6, 48], d: [8, 42], floors: [3, 12] },
  glass:      { w: [9, 44], d: [9, 42], floors: [4, 16] },
  government: { w: [14, 60], d: [12, 42], floors: [2, 6] },
  petrol:     { w: [16, 46], d: [16, 42], floors: [1, 1] },
  metro:      { w: [18, 120], d: [4, 10], floors: [1, 1] },
  green:      { w: [6, 42], d: [4, 18], floors: [0, 0] },
};

const models = { villa: home, flats: home, office: block, glass: block, government: block, petrol: station, metro: station, green };

// Use the same layout for the three distances and collisions. Without a
// frame the model stops as soon as it knows which parts take up space.
function plot(F, { kind, width, depth, floors, seed = 0, sides = {}, tree }, lod) {
  const limits = KINDS[kind];
  if (!Object.hasOwn(KINDS, kind) || !Number.isFinite(width + depth) ||
      width < limits.w[0] || depth < limits.d[0]) return [];
  const w = Math.min(width, limits.w[1]), d = Math.min(depth, limits.d[1]);
  const random = dice(kind + '/' + seed);
  const n = Math.max(limits.floors[0], Math.min(limits.floors[1], Math.round(floors ?? limits.floors[0])));
  const boxes = [];
  const solid = (a, b, c, e, y0, y1) => {
    if (!F) boxes.push({ box: [a, b, c, e], y0, y1 });
  };
  models[kind](F, { kind, w, d, n, sides, tree, random, solid }, lod);
  return boxes;
}

export function drawPlot(F, options, lod) { plot(F, options, lod); }
export function solids(options) { return plot(null, options, 0); }
