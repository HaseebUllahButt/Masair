// One 64 metre block per draw. scenery.py stores the inscribed rectangles
// and the space for each crown in cm. The street grid supplies the heights.
import { Mesh } from '../city/mesh.js';
import { PlaceFrame, dice, mat, L } from '../city/placekit.js';
import { PARKED, SPECIES } from '../city/sizes.js';
import { drawPlot, extras } from '../landmarks/isb/streets.js';
import { woodland } from '../landmarks/isb/green.js';
import { addRamp, closed, drawRamp } from './isb-faizabad.js';
import { streetLife } from './isb-life.js';
import { verge } from './isb-verge.js';
import bridge from '../landmarks/isb/zeroPoint.js';
import monument from '../landmarks/isb/pakistanMonument.js';

const concrete = mat(L.CONCRETE, 0x978b7a);

export function blocks(rows, ramp, landmarks = []) {
  const list = rows.map(([i, j, houses, trees, posts = [], paths = [], beds = [], life = []]) => ({
    x: i * 64 + 32, z: j * 64 + 32, houses, trees, posts, paths, beds, life, pad: houses.length ? 54 : 35,
  }));
  if (ramp) addRamp(list, ramp);
  for (const place of [bridge, monument, ...landmarks]) {
    const { x, z, heading } = place.at, a = heading * Math.PI / 180;
    const rx = -Math.cos(a), rz = -Math.sin(a), half = place.size[1] / 2;
    list.push({ x: x + rz * half, z: z - rx * half, pad: place === bridge ? 58 : place === monument ? 30 : Math.ceil(Math.hypot(place.size[0] / 2, half)), place, rx, rz });
    if (place.clears) for (const b of list) b.houses = b.houses?.filter(([u, v, turn, , d]) => { // the plain block of the map makes way
      const p = u / 100 + Math.sin(turn) * d / 200 - x, q = v / 100 - Math.cos(turn) * d / 200 - z, deep = p * rz - q * rx;
      return Math.abs(p * rx + q * rz) > place.clears[0] / 2 || deep < 0 || deep > place.clears[1];
    });
    for (const [x, z, r, kind = 2] of place.trees ?? []) { // its own trees join the block of the map they stand in
      const b = list.find(b => b.houses && Math.abs(x - b.x) <= 32 && Math.abs(z - b.z) <= 32);
      if (b) b.trees = [...b.trees, [x * 100, z * 100, r * 100, kind]];
    }
  }
  return list;
}

function lights(F, list) {
  for (const l of list ?? []) F.m.light(...F.at(l.u, l.v, l.d), l.colour, l.power, l.radius);
}

function yard(F, options, trees, parked) {
  const e = extras(options), R = dice(options.seed);
  for (const t of e.trees)
    trees.push(SPECIES.indexOf(t.kind), ...F.at(t.u, 0, t.d), t.size, R() * 6.283, R());
  for (const t of e.things) {
    const a = (t.turn ?? 0) * Math.PI / 180, c = Math.cos(a), s = Math.sin(a);
    parked.push(...F.at(t.u, t.v ?? 0, t.d), F.rx * c + F.nx * s, F.rz * c + F.nz * s,
      PARKED.indexOf(t.t), Math.floor(R() * 1e6));
  }
  lights(F, e.lights);
}

// The pad meets the high corner. Extend its edges down into the slope.
function pad(F, width, depth, height) {
  let lo = Infinity, hi = -Infinity;
  for (const u of [-width / 2, 0, width / 2]) for (const d of [0, -depth / 2, -depth]) {
    const [x, , z] = F.at(u, 0, d), h = height(x, z);
    lo = Math.min(lo, h);
    hi = Math.max(hi, h);
  }
  F.o[1] = hi + .035;
  F.box(-width / 2, width / 2, lo - hi - .45, 0, -depth, 0, concrete, 'u');
}

export function buildBlock(b, lod, sheet, height, fill, pavement = height) {
  const mesh = new Mesh(lod === 0 ? 16384 : 2048), trees = [], parked = [], people = [], boards = [];
  let garden = 0; // trees of the houses come first
  const { x, z, place } = b;
  if (place) {
    const F = new PlaceFrame(mesh, place.at.x, 39.5, place.at.z, b.rx, b.rz, sheet);
    if (place === monument) {
      const h = Array.from({ length: 16 }, (_, i) =>
        height(x + Math.sin(i * Math.PI / 8) * 28, z + Math.cos(i * Math.PI / 8) * 28));
      F.o[1] = Math.max(height(x, z), ...h);
      F.tube(0, -29, Math.min(...h) - F.o[1] - 1, 0, 28, 28, lod === 2 ? 12 : 24, concrete, false);
    } else if (place.id === 'faisalMosque') {
      // The model already has a four metre foundation. Sink it into the bank.
      F.land = height;
      const corners = [];
      for (const u of [-68,0,68]) for (const d of [-7,-130,-253]) {
        const [x,,z] = F.at(u,0,d);
        corners.push(height(x,z));
      }
      F.o[1] = Math.max(...corners)-3.55;
      const foot = Math.min(...corners)-F.o[1]-.4;
      if (foot<0) {
        F.box(-68,68,foot,0,-149,-7,concrete,'ut');
        F.box(-54,54,foot,0,-253,-149,concrete,'ut');
      }
    } else if (place.foundation) {
      place.foundation(F, height, pavement);
    } else if (place !== bridge) {
      pad(F, place.size[0], place.size[1], height);
    }
    place[['near', 'middle', 'far'][lod]](F);
    if (fill) lights(F, place.lights);
    if (fill && place.id === 'faisalMosque') {
      // Small groups on the raised marble court, clear of the pool and galleries.
      const R = dice(place.id);
      for (const [u,d] of [[-34,-32],[-13,-23],[4,-42],[26,-18],[32,-36]]) {
        for (const i of [-1,0,1]) people.push(R.of([0,2,3,5]), ...F.at(u+i*1.35,4.01,d+R()),
          R.in(1,4), R.of([0,0,3]), R(), R(), .45);
      }
    }
  } else {
    for (const [u, v, angle, w, d, kind, floors, sector] of b.houses) {
      const F = new PlaceFrame(mesh, u / 100, 0, v / 100, Math.cos(angle), Math.sin(angle), sheet);
      const opts = { width: w / 100, depth: d / 100, kind, floors, sector, seed: u + '/' + v };
      pad(F, opts.width, opts.depth, height);
      drawPlot(F, opts, lod);
      if (fill) yard(F, opts, trees, parked);
    }
    garden = trees.length;
    verge(mesh, b, lod, height, fill, boards);
    streetLife(mesh, b.life, lod, height, pavement, boards, fill ? people : null, fill ? parked : null, sheet);
    for (const [u, v, a] of b.closed ?? []) closed(new PlaceFrame(mesh, u, pavement(u, v) ?? height(u, v), v, Math.cos(a), Math.sin(a)), a, boards, lod);
    if (b.ramp) drawRamp(mesh, b.ramp, lod, boards);
    for (const [u, v, r, k, h, canopy] of b.trees) {
      const F = new PlaceFrame(mesh, u / 100, h == null ? height(u / 100, v / 100) : h / 1000, v / 100, 1, 0);
      woodland(F, r / 100, k, lod, h == null && !canopy ? height : null, fill ? trees : null);
    }
  }
  if (!mesh.t) { const i = mesh.v(x, 0, z, 0, 1, 0, 0, 0, 0, 0, 0); mesh.tri(i, i, i); } // a far wood is only a list of trees
  const result = { g: mesh.done(x, 0, z), at: [x, 0, z], lod, boards, signs: [...mesh.ids] };
  if (fill) Object.assign(result, {
    garden, trees: new Float32Array(trees), parked: new Float32Array(parked),
    lights: new Float32Array(mesh.lights), people: new Float32Array(people),
  });
  return result;
}
