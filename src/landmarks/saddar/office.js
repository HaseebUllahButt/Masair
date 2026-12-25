// Metro Control Office: the red and grey building behind the round end of the Metro track. Read from the ride film of November 2026.
import { L, mat, night } from '../../city/placekit.js';
import { C } from './parts.js';
const RED = mat(L.PLASTER, C.red), GREY = mat(L.PLASTER, 0xb4b3af), PALE = mat(L.PANEL, 0xdcdad4), DARK = mat(L.METAL, 0x23262b), GLASS = mat(L.OFFICE, 0x7fa8dc), W = 23.5, A = -20.5, BACK = -19.5, FRONT = -3, TOP = 19;
const verse = { en: '', ur: 'فَبِأَيِّ آلَاءِ رَبِّكُمَا تُكَذِّبَانِ', bg: '#2f5b73', fg: '#d8e6ea', c2: '#7fa6b8', shape: 4 };

function body(F, lod) {
  // three grey floors with long barred windows
  F.box(A, W, 0, 11.2, BACK, FRONT, GREY, 'ub', 1, .8);
  const S = F.sub(A, 0, 0, Math.PI / 2); // the south end, where the riders come from: u runs towards the road
  for (let f = 0; f < 3; f++) { const v = 1.5 + f * 3.55;
    for (let i = 0; i < 4; i++) { const a = A + 6.4 + i * 8.6, z = a + 7.4; if (z > W - 4) continue; F.wall(a, z, v, v + 1.75, FRONT + .02, mat(L.METAL, 0x2c3036, night(.35, 4)));
      if (!lod) { F.box(a - .1, z + .1, v + 1.75, v + 1.9, FRONT, FRONT + .22, PALE, 'b'); F.box(a - .1, z + .1, v - .12, v, FRONT, FRONT + .16, PALE, 'b'); F.fine(() => { for (let k = 1; k < 15; k++) F.box(a + k * .5 - .02, a + k * .5 + .02, v, v + 1.75, FRONT + .03, FRONT + .07, mat(L.METAL, 0x7d8286), 'btu'); }); } }
    if (!lod) F.box(A + 5.2, W, 3.42 + f * 3.55, 3.55 + f * 3.55, FRONT, FRONT + .05, PALE, 'b'); }
  // two floors of blue glass, set back, under the red roof frame
  F.box(A + 2, W - 2, 11.2, TOP - 1.6, BACK + 1, FRONT - 1.6, GLASS, 'ut'); if (!lod) for (let i = 0; i <= 10; i++) { const u = A + 9 + i * 3.4; if (u < W - 4) F.box(u - .11, u + .11, 11.2, TOP - 1.6, FRONT - 1.6, FRONT - 1.4, PALE, 'btu'); }
  F.box(A + 2, W - 2, 14.3, 14.8, BACK + 1, FRONT - 1.35, GREY, 'b');
  // the red parts: end slab to the road, roof frame, north end
  F.box(A - .05, A + 5, 0, 11.6, BACK + 8, FRONT + .35, RED, 'ub', 1, .85); F.box(W - 3.4, W, 0, TOP, BACK, FRONT + .35, RED, 'ub', 1, .85); F.box(A + 11, W, TOP - 1.7, TOP, BACK, FRONT + .1, RED, 'b');
  // the red tower over the entrance: open under its white band
  F.box(A, A + 11.5, 11.2, TOP + 2.2, BACK, -10.5, RED, 'ub'); S.plain(() => { S.face([[-18.6, 14.4, .06], [-11.4, 14.4, .06], [-11.4, 15.6, .06], [-18.6, 17.2, .06]], DARK); S.face([[-18.6, 17.2, .07], [-11.4, 15.6, .07], [-11.4, TOP + 1.2, .07], [-18.6, TOP + 1.2, .07]], PALE); });
  // the open car gate on the south end with the verse above it
  S.plain(() => { S.box(-15.8, -4.4, 0, 4.1, .02, .05, mat(L.METAL, 0x191b1f), 'b'); }); S.box(-16.2, -4, 4.1, 4.35, 0, .5, GREY, 'b'); S.box(-10.3, -9.9, 0, 4.1, 0, .35, GREY, 'b');
}
export default {
  id: 'metroOffice', at: { x: -919.5, z: 771.5, heading: 132.2 }, size: [48, 20, 21.6], signs: { verse },
  solid: [{ box: [-21.2, 24, -20, -2.4], y0: 0, y1: 21.6 }, { box: [-15, 15.6, -2.4, 0], y0: 0, y1: 3.2 }],
  near(F) {
    body(F, 0); const S = F.sub(A, 0, 0, Math.PI / 2); S.board('verse', -15.4, 4.4, 10.4, .02);
    // low brick terrace with a dense bed of palms and shrubs along the footway
    F.box(-14.6, 15.4, 0, .62, -2.3, -.1, mat(L.BRICK, 0xb08068), 'u', 1, .75); F.box(-14.7, 15.5, .62, .72, -2.35, -.05, mat(L.CONCRETE, 0xc9c2b4), 'u');
    for (let i = 0; i < 19; i++) { const u = -13.6 + i * 1.55, big = i % 4 === 0, R = Math.sin(i * 12.9) * .5 + .5, n = big ? 9 : 7, len = big ? 1.15 : .8, h = big ? 1.25 : .55; // fronds stay over the bed
      for (let k = 0; k < n; k++) { const a = k / n * 6.283 + R * 3, c = Math.cos(a), s = Math.sin(a), y = .7 + (big ? .9 : .1); F.face([[u, y, -1.2], [u + c * len * .55 - s * .16, y + h, -1.2 + s * len * .55 + c * .16], [u + c * len, y + h * .55, -1.2 + s * Math.min(1, len)], [u + c * len * .55 + s * .16, y + h, -1.2 + s * len * .55 - c * .16]], mat(L.LEAF, big ? 0x7fa04c : k & 1 ? 0x55743a : 0x6d8f45)); }
      if (big) F.tube(u, -1.2, .7, 1.62, .13, .1, 6, mat(L.BARK, 0x8a7a62), false); }
    F.fine(() => { for (const u of [-12, -4, 4, 12, 20]) F.wall(u, u + .5, 1.1, 1.8, -2.98, mat(L.PANEL, 0xe8b820)); });
  },
  middle(F) { body(F, 1); F.box(-14.6, 15.4, 0, .7, -2.3, -.1, mat(L.BRICK, 0xb08068), 'u'); F.box(-14, 15, .7, 1.7, -1.9, -.5, mat(L.LEAF, 0x5d7f3c), 'u'); const S = F.sub(A, 0, 0, Math.PI / 2); S.wall(-15.4, -5, 4.4, 7, .04, mat(L.PLASTER, 0x3f6b82)); },
  far(F) { F.box(A, W, 0, 11.2, BACK, FRONT, GREY, 'u'); F.box(A, A + 11.5, 11.2, TOP + 2.2, BACK, -10.5, RED, 'u'); F.box(A + 11.5, W, 11.2, TOP, BACK, FRONT, GLASS, 'ut'); F.box(A + 11.5, W, TOP - 1.7, TOP, BACK, FRONT + .1, RED, 'u'); F.box(A, A + 5, 0, 11.6, BACK + 8, FRONT + .3, RED, 'u'); },
  lights: [-14, -2, 10].map(u => ({ u, d: 1.2, colour: 0xffe2b8, power: .9, radius: 9 })),
  things: [], people: [{ kind: 'youth', pose: 'phone', u: -10, d: 1.2, look: 20 }, { kind: 'man', pose: 'stand', u: 3, d: 1.3, look: -30 }],
};
