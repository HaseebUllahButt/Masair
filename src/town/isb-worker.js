import '../core/steady.js';
import { mapped, loadMap, mapBytes } from '../core/maps.js';
import { buildRoute } from '../core/route.js';
import { openSheet, handheld } from '../city/mesh.js';
import { Town } from './net.js';
import { openPack } from './packs.js';
import { blocks, buildBlock } from './isb-plots.js';

let town, land, sheet, list;
async function start(low) {
  const base = await mapped;
  handheld.on = low;
  const [route, index, terrain, rows, ramp, signs] = await Promise.all([
    ...['route', 'town/index', 'terrain', 'isb/scenery', 'isb/ramp'].map(loadMap),
    fetch(new URL('tex/city/sheet.json', base)).then(r => r.json()),
  ]);
  sheet = openSheet(signs);
  land = terrain;
  town = new Town(index, buildRoute(route), n => loadMap('town/' + n));
  await openPack('isb', { town, land, load: loadMap, bytes: mapBytes });
  list = blocks(rows, ramp);
  postMessage({ list: list.map(({ x, z, pad, place, trees }) => [x, z, pad, !!place, !!trees?.length]) });
}

async function draw({ id, lod, fill }) {
  const b = list[id], { x, z } = b, r = 145;
  if (!b.loaded) {
    await Promise.all([town.need(town.within(x - r, z - r, x + r, z + r)), land.need(x - r, z - r, x + r, z + r)]);
    b.loaded = true;
  }
  const d = buildBlock(b, lod, sheet, (x, z) => town.land(x, z, land.height(x, z)), fill, (x, z) => town.height(x, z, 0));
  const move = [...Object.values(d.g), d.trees, d.parked, d.people, d.lights]
    .filter(a => a?.buffer).map(a => a.buffer);
  postMessage({ id, ...d }, move);
}

self.onmessage = ({ data }) => {
  const task = data.id === undefined ? start(data.low) : draw(data);
  task.catch(e => postMessage({ ...data, error: String(e.stack ?? e) }));
};
