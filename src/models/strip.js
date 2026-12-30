// The planted strip in the middle of Murree Road, Saddar to Faizabad, as counted in the ride film of 6 November 2026,
// in street photos of 30 June 2024 and of August 2026 (list with pictures: .pindi-data/real/murree-strip.md).
// Plants: numbers of PLANTS in city/foliage.js, drawn by the page together with the trees.
const BUSH = 0, BLOOM = 1, TUFT = 2, HEDGE = 4, PALM = 6, YUCCA = 8, FIR = 9;
/** north metres: from, to, bed. Between them the strip is bare */
const RUNS = [
  [256, 338, 'saddar'],
  [424, 518, 'lawn'], [518, 600, 'boxes'], [600, 636, 'low'], [636, 724, 'lawn'],
  [732, 846, 'leggy'], [846, 906, 'mixed'], [906, 974, 'spikes'], [1002, 1110, 'leggy'], [1110, 1212, 'garden'],
  [1434, 1552, 'court'], [1558, 1600, 'dry'], [1760, 1880, 'low'], [1880, 1990, 'fir'], [2020, 2170, 'fir'], [2170, 2320, 'mixed'], [2320, 2560, 'low'], [2560, 2700, 'ragged'],
  [2700, 3090, 'cut'], [3120, 3400, 'low'], [3400, 3560, 'low'], [3720, 3900, 'thin'], [3900, 4130, 'mound'], [4130, 4340, 'thin'], [4340, 4430, 'clipped'], [4430, 4500, 'fir'], [4500, 4620, 'clipped'], [4620, 4720, 'fir'],
  [5330, 5980, 'dry'],
  [6590, 6740, 'low'], [6740, 6990, 'balls'], [6990, 7140, 'clipped'],
  [7390, 7630, 'swords'], [7630, 7710, 'mound'], [7710, 7830, 'clipped'], [7830, 7940, 'mixed'],
  [8220, 8300, 'balls'], [8300, 8600, 'clipped'], [8600, 8780, 'bloom'],
];
/** the white Metro stairs (Saddar, Mareer, Liaquat Bagh) stand here over the whole width, north metres: no plants. They are not in metro.json */
const STAIRS = [[458, 477], [1260, 1290], [2058, 2086]];
/** ground: how much grass grows in the soil, and the width of the paved edge beside the bed (metres) */
const GROUND = { lawn: [.86, .28], boxes: [.82, .28], low: [.34, .28], dry: [.17, .28], balls: [.40, .3], clipped: [.16, .75], swords: [.08, .85], mound: [.2, .75], mixed: [.16, .4], cut: [.2, .3], court: [.2, .6] };
export const FIRST = RUNS[0][0], LAST = RUNS.at(-1)[1];
export function stripAt(s) { for (const [a, b, bed] of RUNS) { if (s < a) return null; if (s < b) return bed; } return null; }
export const groundOf = bed => GROUND[bed] ?? [.14, .34];
const dice = (s, i) => { let h = Math.imul(s | 0, 0x9e3779b1) ^ Math.imul(i + 1, 0x85ebca6b); h = Math.imul(h ^ h >>> 15, 0x2c1b3c6d); h = Math.imul(h ^ h >>> 12, 0x297a2d39); return ((h ^ h >>> 15) >>> 0) / 4294967296; };

/**
 * Plants for two metres of the strip.
 * o: s (north metres), gap (width of the island), rot (its direction), at(u, t) a point u metres on and t metres to the right of the middle,
 * free(x, z, r) nothing stands within r there, put(kind, x, y, z, half length, height, half depth, turn, tone), stem(x, y, z, height, radius, colour)
 */
export function plantStrip(o) {
  const bed = stripAt(o.s); if (!bed || STAIRS.some(([a, b]) => o.s >= a - 4 && o.s < b + 2)) return;
  const n = Math.round(o.s / 2), r = i => dice(n, i), edge = o.gap / 2 - groundOf(bed)[1], along = o.rot - Math.PI / 2, on = (block, i) => dice(Math.floor(n / block), i + 90);
  // w: half width over all. Returns false where a pier, a post or the lane is too near
  const plant = (kind, u, t, half, h, deep, i, { up = 0, turn = r(i) * 6.283, reach = Math.max(half, deep), tone = .08 + r(i + 40) * .88 } = {}) => { const [x, y, z] = o.at(u, t); if (Math.abs(t) + (kind === HEDGE ? deep : reach) > edge + .12 || !o.free(x, z, reach)) return false; o.put(kind, x, y - .02 + up, z, half, h, deep, turn, tone); return true; };
  /** where the rows stand: one in the middle of a narrow strip, else one on each side; middle: a third one in a wide strip */
  const rows = (half, middle = 5.2) => { const e = edge - half; return e < half * 1.35 ? [0] : o.gap > middle ? [-e, 0, e] : [-e, e]; };
  const sticks = (u, t, h, i, k = 2) => { for (let j = 0; j < k; j++) { const [x, y, z] = o.at(u + (r(i + j) - .5) * .7, t + (r(i + j + 7) - .5) * .2); o.stem(x, y, z, h, .016 + r(i + j) * .01, 0x5d5142); } };
  const shrub = (u, t, h, i, w = .5) => plant(BUSH, u, t, w * (.85 + r(i) * .3), h * (.85 + r(i + 1) * .35), w * (.8 + r(i + 2) * .3), i, { reach: w * 1.16 });
  const tree = (u, t, h, w, i, colour = 0x6d6254) => { if (plant(BUSH, u, t, w, w * 1.5, w, i, { up: h - w * 1.2, reach: Math.min(w, edge) })) { const [x, y, z] = o.at(u, t); o.stem(x, y, z, h - w * .7, .035 + w * .02, colour); } };
  const hedge = (h, deep, t, gap = 0, up = 0) => { if (gap && on(6, 3 + Math.round(t)) < gap) return; for (const u of [-.5, .5]) plant(HEDGE, u, t, .53, h * (.94 + r(u + 5) * .12), deep, u + 5, { up, turn: along + (r(u + 9) < .5 ? Math.PI : 0), reach: .62 }); };
  const yucca = (u, t, h, i) => plant(YUCCA, u, t, h, h, h, i, { reach: h * .36 });
  switch (bed) {
    case 'saddar': // a thick row of dark bushes along the kerb, small trees above it, a few sword plants
      for (const t of rows(.55)) for (const u of [-.5, .5]) if (r(u * 2 + t + 11) > .05) shrub(u, t, 1.05, Math.round(20 + u * 2 + t * 5), .55);
      if (n % 4 === 2) tree(0, (r(1) - .5) * edge, 2.7 + r(2) * 1.2, .95 + r(7) * .2, 3); if (n % 5 === 0) yucca(.3, (r(4) - .5) * (edge - .6), 1.9 + r(5) * .5, 6); break;
    case 'lawn': // short grass; one lone bush now and then
      if (n % 9 === 4) shrub(0, (r(1) - .5) * edge, 1.35, 2, .6); if (r(3) < .3) plant(TUFT, r(4) - .5, (r(5) - .5) * edge * 1.6, .3, .22, .3, 6); break;
    case 'boxes': // grass with low clipped boxes and round heads on stems in the middle
      if (n % 12 < 7) { hedge(.62, .42, 0); if (n % 12 === 3) tree(0, 0, 2.0, .62, 3); } else if (n % 12 === 9) shrub(0, 0, 1.0, 2, .6); break;
    case 'low': // green shrubs to the knee, with open places
      for (const t of rows(.5)) for (const u of [-.52, .52]) if (on(4, Math.round(t)) > .2 && r(u * 2 + t * 3 + 12) > .12) shrub(u, t, .62, Math.round(20 + u * 2 + t * 5), .5); if (n % 13 === 6) tree(0, edge * .3, 2.2, .7, 3); break;
    case 'cut': // Committee Chowk, beside the open cut: bright shrubs close together
      for (const t of rows(.5, 4.4)) for (const u of [-.5, .5]) shrub(u, t, .72, Math.round(20 + u * 2 + t * 5), .52); break;
    case 'leggy': // an old hedge to the chest: leaves above, bare stems below, holes
      if (o.s >= 990) if (o.s < 1300) { // the same hedge from half as many, wider bushes: the busiest place of the road
        if (r(30) > .1 && plant(BUSH, 0, 0, 1.12, 1.14 * (.86 + r(31) * .3), .42, 32, { up: .2, tone: .04 + r(33) * .4, turn: along, reach: .5 }) && n % 2) sticks(0, 0, .6, 34, 1); break; }
      for (const t of rows(.4, 9)) for (const u of [-.5, .5]) { const i = Math.round(30 + u * 2 + t * 5); if (r(i) < .13 || !plant(BUSH, u, t, .74, 1.14 * (.86 + r(i + 1) * .3), .42, i, { up: .24, tone: .04 + r(i + 40) * .4, turn: o.rot + Math.PI / 2 + (r(i + 3) - .5) * .4, reach: .5 })) continue; sticks(u, t, .62, i); }
      if (n % 11 === 5) tree(0, 0, 2.6 + r(1) * .8, .8, 3); if (n % 17 === 9) plant(PALM, 0, 0, 1.0, .95, 1.0, 5, { up: .55, reach: .6 }); break;
    case 'ragged': // thin old shrubs with holes between them, bare sticks, dry soil
      for (const t of rows(.4, 9)) for (const u of [-.5, .5]) { const i = Math.round(30 + u * 2 + t * 5), k = r(i), full = on(7, Math.round(t)) > .3; if (k < (full ? .3 : .8)) { if (k > .1) sticks(u, t, .55 + k, i, 1); continue; } if (plant(BUSH, u + (r(i + 4) - .5) * .4, t, .36 + k * .30, .60 + r(i + 1) * .75, .40, i, { up: .04, tone: .04 + r(i + 40) * .5, reach: .5 })) sticks(u, t, .6, i); }
      if (n % 19 === 7) tree(0, 0, 2.3, .6, 3); break;
    case 'mixed': // shrubs of all heights with sticks and dry soil between them
      for (const t of rows(.45, 7)) for (const u of o.s < 1000 ? [0] : [-.5, .5]) { const i = Math.round(30 + u * 2 + t * 5), k = r(i); if (k < .3) continue; shrub(u, t, .7 + k * .85, i, .36 + k * .14); if (k > .6) sticks(u, t, .5, i, 1); }
      if (n % 5 === 1) yucca(0, (r(1) - .5) * (edge - .6), 1.5 + r(2) * .7, 3); if (n % 15 === 8) tree(0, 0, 3.0, .85, 4); break;
    case 'garden': // Mareer, a narrow strip: clipped hedge to the waist, dark round heads on stems above it, sword plants in the holes
      if (n % 9 < 7) { hedge(1.0, .42, 0); if (n % 3 === 1) tree(0, 0, 2.7 + r(1) * .7, .74 + r(2) * .12, 3, 0x5a4c3c); else if (r(4) < .45) yucca(.2, 0, 1.9 + r(5) * .35, 6); }
      else if (n % 9 === 7) { yucca(0, 0, 2.15 + r(5) * .2, 6); yucca(.9, 0, 1.4, 8); } else shrub(.3, 0, .75, 7, .5); break;
    case 'court': // before the bridge, a wide strip: clipped hedges along both kerbs; round heads, sword plants, firs and short palms between them
      for (const t of rows(.42, 99)) if (o.s < 1518) hedge(1.0, .42, t, .2); else for (const u of [-.5, .5]) { const i = Math.round(30 + u * 2 + t * 5); if (plant(BUSH, u, t, .72, 1.25 * (.9 + r(i + 1) * .25), .44, i, { up: .3, tone: .06 + r(i + 40) * .4, turn: along, reach: .5 })) sticks(u, t, .7, i); }
      { const t = (r(1) - .5) * (edge - 1.6) * 1.5, k = n % 8;
        if (k === 1 || k === 4) tree(0, t, 2.6 + r(2) * .9, .85 + r(3) * .15, 3, 0x5a4c3c); else if (k === 2 || k === 6) yucca(0, t, 1.8 + r(5) * .6, 6);
        else if (k === 3) plant(PALM, 0, t, 1.2, 1.15, 1.2, 5, { up: .5, reach: .8 }); else if (k === 7 && n % 16 === 7) { const h = 2.9 + r(1) * .6; plant(FIR, 0, t, h, h, h, 2, { reach: h * .34 }); } else shrub(0, t, .8, 7, .6); } break;
    case 'spikes': // sword plants on bare stems, two to three metres high, small shrubs at their feet
      for (const t of rows(.72, 9)) { const i = Math.round(30 + t * 5); if (r(i) > .2) yucca((r(i + 1) - .5) * .5, t, 1.7 + r(i + 2) * 1.0, i); if (r(i + 3) > (o.s < 1000 ? .5 : .2)) shrub(.75, t, .65, i + 4, .44); } if (n % 14 === 5) tree(0, 0, 2.7, .85, 5); break;
    case 'swords': // the same plants in a closed row
      for (const t of rows(.66, 6.4)) for (const u of [-.5, .5]) { const i = Math.round(30 + u * 2 + t * 5); if (r(i) > .16) yucca(u, t, 1.55 + r(i + 2) * .75, i); if (r(i + 6) > .35) yucca(u + .25, t * .86, .95 + r(i + 7) * .25, i + 8); } if (n % 3 === 0) for (const t of rows(.4, 9)) shrub(0, t * .72, .5, 61, .4); break;
    case 'fir': // tiered dark firs near the piers over low shrubs
      for (const t of rows(.5)) if (on(4, Math.round(t)) > .3) for (const u of [-.52, .52]) if (r(u * 2 + t * 3 + 12) > .2) shrub(u, t, .7, Math.round(20 + u * 2 + t * 5), .5);
      if (n % 10 === 4) { const h = Math.min(3.2 + r(1) * 1.2, edge / .33); plant(FIR, 0, 0, h, h, h, 2, { reach: h * .34 }); } break;
    case 'thin': // mostly dry soil, thin flowering shrubs in short groups
      for (const t of rows(.4, 9)) if (on(5, Math.round(t)) > .5) for (const u of [-.5, .5]) { const i = Math.round(30 + u * 2 + t * 5); if (r(i) > .3) plant(r(i + 5) < .16 ? BLOOM : BUSH, u, t, .40, .62 + r(i + 1) * .3, .38, i, { reach: .46 }); } break;
    case 'mound': // broad round mounds of leaves, open soil between
      if (n % 6 < 3) for (const t of rows(.95, 7)) plant(BUSH, 0, t, .98, .95 + r(3) * .25, .9, Math.round(20 + t * 3), { reach: 1.05 }); else if (n % 6 === 4) shrub(0, edge * .4, .7, 7, .45); break;
    case 'clipped': // clipped boxes to the waist, a hole between two of them
      for (const t of rows(.42, 8.6)) hedge(o.s < 5000 ? 1.0 : 1.08, .40, t, .22); if (n % 16 === 7) plant(PALM, 0, 0, 1.1, 1.0, 1.1, 5, { up: .5, reach: .7 }); break;
    case 'balls': // round clipped heads on stems over low shrubs, short palms
      for (const t of rows(.46, 9)) for (const u of [-.5, .5]) if (r(u * 2 + t * 3 + 12) > .2) shrub(u, t, .55, Math.round(20 + u * 2 + t * 5), .46);
      if (n % 2 === 0) tree(0, edge * (n % 4 ? .3 : -.3), 2.4 + r(1) * .5, 1.0, 3, 0x7a6f60); if (n % 11 === 4) plant(PALM, .4, 0, 1.0, .95, 1.0, 5, { up: .25, reach: .7 }); break;
    case 'dry': // brown soil with thin grass: clipped bushes in two steps, thin young trees, a short palm
      if (n % 4 === 2) { const t = (r(1) - .5) * edge * .7; if (plant(BUSH, 0, t, .62, .78, .62, 2, { reach: .7 })) plant(BUSH, 0, t, .42, .60, .42, 3, { up: .72, reach: .45 }); }
      if (n % 6 === 5) tree(0, (r(3) - .5) * edge, 2.5 + r(4) * 1.1, .8, 5); if (n % 24 === 13) plant(PALM, 0, 0, 1.45, 1.35, 1.45, 5, { up: 1.0, reach: .9 }); if (r(8) < .8) plant(TUFT, r(9) - .5, (r(10) - .5) * edge * 1.7, .3, .24, .3, 11); break;
    case 'bloom': // Faizabad: a thick hedge with red tips
      for (const t of rows(.5, 8)) for (const u of [-.52, .52]) { const i = Math.round(30 + u * 2 + t * 5); if (r(i) > .08) plant(r(i + 5) < .3 ? BLOOM : BUSH, u, t, .56, 1.05 + r(i + 1) * .25, .48, i, { reach: .55 }); } if (n % 9 === 3) tree(0, 0, 2.7, .85, 4); break;
  }
}
