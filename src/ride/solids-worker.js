// Sorts the drawn shapes near the road for falls and kerbs, away from the pictures.
import { Sieve } from './sift.js';
let sieve = null;
onmessage = ({ data: q }) => {
  if (q.zone) { const { keys, levels } = q.zone, m = new Map(); for (let i = 0; i < keys.length; i++) m.set(keys[i], [levels[i * 2], levels[i * 2 + 1]]); sieve = new Sieve(m, q.zone.groundBand); return; }
  if (q.more) { const { keys, levels } = q.more; for (let i = 0; i < keys.length; i++) sieve.more(keys[i], levels[i * 2], levels[i * 2 + 1]); return; }
  const j = { ...q, i: 0, out: [], cells: new Map() }; sieve.levels(j); if (j.lo <= j.hi) sieve.sift(j); const kept = Sieve.kept(j);
  postMessage({ id: q.id, kept }, kept ? [kept.tri.buffer, kept.cells.K.buffer, kept.cells.S.buffer, kept.cells.ids.buffer] : []);
};
