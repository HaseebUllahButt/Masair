// A shop edit can change several blocks. Compare the actual plan, including
// the owners behind a building and every grid square the last check read.
// Keep empty squares too. A new neighbour can turn a pass into a fault.
import { serialize } from 'node:v8';
import { blocks, hash } from '../../../tools/checks/blocks.mjs';
import { inputKey } from '../../../tools/checks/finished.mjs';

export function cellChecks(grid, ofOwner, spots) {
  // Roads, terrain, sign artwork, lake stops and drawing code remain global.
  // inspect() plans without known.js. checkCity checks that file separately.
  const common = inputKey([], ['public/map/shops.json', 'src/city/known.js']);
  const read = blocks('city', common), write = blocks('city', common, true);
  const sums = new Map(), owners = new Map();
  function ownership(id) {
    if (!owners.has(id)) owners.set(id, hash(serialize(ofOwner.get(id)?.map(q => q.poly))));
    return owners.get(id);
  }
  let touched, last, people;
  function nearby(key) {
    if (touched && last !== key) {
      touched.add(key);
      last = key;
    }
    return grid.get(key);
  }
  function digest(key) {
    if (!sums.has(key)) sums.set(key, hash(serialize(grid.get(key)?.map(
      ({ poly, box, y0, y1, top, own, tag }) => [poly, box, y0, y1, top, own, tag]
    ))));
    return sums.get(key);
  }
  function cell(id, data, run) {
    if (!common) return run();
    let local;
    try {
      const own = data.back?.map(b => ownership(b.own));
      if (data.people?.length) people ??= hash(serialize(spots?.map(l => [l.x, l.z, l.rx, l.rz, l.nx, l.nz, l.people])));
      local = hash(serialize([data, own, data.people?.length ? people : null]));
    } catch { return run(); } // A new object with a function cannot be saved.
    const previous = read(id, local);
    if (previous && previous.keys.every(([k, sum]) => digest(k) === sum)) return previous.result;
    return write(id, local, () => {
      touched = new Set();
      last = undefined;
      try {
        const result = run();
        return { result, keys: Array.from(touched, k => [k, digest(k)]) };
      } finally { touched = null; }
    }).result;
  }
  return { nearby, cell };
}
