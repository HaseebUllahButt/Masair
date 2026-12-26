// One lighting choice for a whole office floor or a run of rooms.
// A glow code of 1 rounds to zero and keeps Frame.wall from assigning random bulbs.
import { L, mat, night } from '../../city/placekit.js';

export const tinted = c => mat(L.OFFICE, c, 1);
export const cool = mat(L.METAL, 0xb8d5dc, night(.24));
export const warm = mat(L.METAL, 0xe1b985, night(.26));
export const lobby = mat(L.METAL, 0xffd398, night(.36));
const dim = mat(L.METAL, 0x81a7b6, night(.12));
const amber = mat(L.METAL, 0xbc956b, night(.15));

export function officePane(color, floor, seed = 0) {
  const slot = (floor + seed * 3) % 13;
  if (slot === 1 || slot === 6 || slot === 7) return cool;
  if (slot === 4 || slot === 11) return dim;
  return tinted(color);
}

export function rooms(floor, group, seed = 0) {
  const n = (floor * 7 + group * 5 + seed * 11 + floor * group * 3) % 19;
  if (n < 3) return warm;
  if (n < 6) return amber;
  return tinted([0x477b90, 0x598ca2, 0x366478][n % 3]);
}
