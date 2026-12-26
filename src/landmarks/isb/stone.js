// Each place has one drawing routine. Keep its coordinates local, even for large sites.
import { L, mat, night } from '../../city/placekit.js';

export const stone = (color, glow = 0) => mat(L.PLASTER, color, glow ? night(glow) : 0);
export const ivory = stone(0xf1efe5);
export const bulb = mat(L.METAL, 0xffdb95, night(.95));
export const steel = mat(L.METAL, 0x596569);
export const glass = (color, seed) => mat(L.OFFICE, color, night(.64, seed % 6));

export function landmark(id, x, z, heading, size, draw, extra = {}) {
  return {
    id, at: { x, z, heading }, size, signs: {},
    near(F) { draw(F, 0); },
    middle(F) { draw(F, 1); },
    far(F) { draw(F, 2); },
    ...extra,
  };
}

// Four outward faces of a rectangle about its centre, starting at the street.
export function sides(F, w, d, draw) {
  for (let i = 0; i < 4; i++) {
    const half = (i % 2 ? d : w) / 2, depth = (i % 2 ? w : d) / 2;
    draw(F.sub(0, 0, 0, -i * Math.PI / 2).sub(0, 0, depth), half, i);
  }
}
