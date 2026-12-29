import spans from './footbridges.js';
import kulsum from './kulsum.js';
import friendship from './friendship.js';

// These are the saved front point of the generic plot and a tree planted on
// the monument. Replace them only in the worker that draws the open loop.
export function loopPlaces(north) {
  for (const row of north) {
    if (row[0] === 11 && row[1] === -204)
      row[2] = row[2].filter(([x,z]) => x !== 70967 || z !== -1304868);
    if (row[0] === 10 && row[1] === -204)
      row[3] = row[3].filter(([x,z]) => x !== 66231 || z !== -1304091);
  }
  return [...spans, kulsum, friendship];
}
