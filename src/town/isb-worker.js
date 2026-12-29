import '../core/steady.js';
import { mapped, loadMap, mapBytes } from '../core/maps.js';
import { buildRoute } from '../core/route.js';
import { openSheet, handheld, L } from '../city/mesh.js';
import { Town } from './net.js';
import { openPack } from './packs.js';
import { blocks, buildBlock } from './isb-plots.js';
import { doors, signAt, MOSQUE, LOOP } from './isb-part.js';

let town, land, sheet, list;
async function start(low, blue, all) {
  const base = await mapped;
  handheld.on = low;
  const [route, index, terrain, rows, ramp, signs] = await Promise.all([
    ...['route', 'town/index', 'terrain', 'isb/scenery', 'isb/ramp'].map(loadMap),
    fetch(new URL('tex/city/sheet.json', base)).then(r => r.json()),
  ]);
  sheet = openSheet(signs);
  land = terrain;
  town = new Town(index, buildRoute(route), n => loadMap('town/' + n));
  await openPack(all ? 'isb!' : 'isb', { town, land, load: loadMap, bytes: mapBytes });
  if (blue) {
    const [north, { default: mall }, { default: towers }, { default: avenue }, loop] = await Promise.all([
      loadMap('isb/blue'), import('../landmarks/isb/centaurus.js'), import('../landmarks/isb/blueArea.js'), import('../landmarks/isb/avenue.js'),
      LOOP || all ? loadMap('isb/loop-side') : [],
    ]);
    const places = [mall, ...towers, ...avenue];
    if (LOOP || all) {
      const { loopPlaces } = await import('../landmarks/isb/loop.js');
      places.push(...loopPlaces(north));
    }
    if (MOSQUE || all) {
      const [approach, { default: mosque }] = await Promise.all([
        loadMap('isb/mosque'), import('../landmarks/isb/faisal.js'),
      ]);
      north.push(...approach);
      places.push(mosque);
    }
    list = blocks(rows.concat(north, loop), ramp, places);
  } else list = blocks(rows, ramp);
  for (const [x, z, ...door] of doors(town)) { // each closed road has a sign, drawn with the block beside it
    let near, best = 90;
    for (const b of list) { const d = b.place ? 99 : Math.hypot(b.x - x, b.z - z); if (d < best) { best = d; near = b; } }
    (near ? near.doors ??= [] : []).push(door);
  }
  postMessage({ list: list.map(({ x, z, pad, place, trees }) => [x, z, pad, !!place, !!trees?.length]) });
}

// Leaves go to the end of the triangles that cast a shadow. A bike rides
// through bushes and grass: src/ride/solids.js stops at `firm`.
function firm(g) {
  const { idx, aux, cast } = g, soft = [];
  let n = 0;
  for (let i = 0; i < cast; i += 3) {
    const [a, b, c] = [idx[i], idx[i + 1], idx[i + 2]];
    if ([a, b, c].every(v => aux[v * 4] === L.LEAF)) soft.push(a, b, c);
    else { idx[n] = a; idx[n + 1] = b; idx[n + 2] = c; n += 3; }
  }
  idx.set(soft, n);
  g.firm = n;
}

async function draw({ id, lod, fill }) {
  const b = list[id], { x, z } = b, r = Math.max(145, b.pad + 30);
  if (!b.loaded) {
    await Promise.all([town.need(town.within(x - r, z - r, x + r, z + r)), land.need(x - r, z - r, x + r, z + r)]);
    b.closed = b.doors?.map(d => signAt(town, ...d)).filter(Boolean);
    b.loaded = true;
  }
  const d = buildBlock(b, lod, sheet, (x, z) => town.land(x, z, land.height(x, z)), fill, (x, z) => town.height(x, z, 0));
  if (d.g) firm(d.g);
  const move = [...Object.values(d.g), d.trees, d.parked, d.people, d.lights]
    .filter(a => a?.buffer).map(a => a.buffer);
  postMessage({ id, ...d }, move);
}

self.onmessage = ({ data }) => {
  const task = data.id === undefined ? start(data.low, data.blue, data.all) : draw(data);
  task.catch(e => postMessage({ ...data, error: String(e.stack ?? e) }));
};
