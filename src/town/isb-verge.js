// The same city material and night pools as on Murree Road. The map owns
// the sidewalks. Only the separate path inside the planted verge goes here.
import { L, mat, night, PlaceFrame, dice } from '../city/placekit.js';
import { shrub } from '../city/isb.js';
import { handheld } from '../city/mesh.js';
import { mast } from '../city/props.js';
import { tallLamp } from '../landmarks/saddar/parts.js';

const steel = mat(L.METAL, 0x899493), dark = mat(L.METAL, 0x566367);
const led = mat(L.METAL, 0xfff8ee, night(1, 4));
const pavers = mat(L.PAVE, 0xd2b399), edge = mat(L.CONCRETE, 0xc6beb0);
const green = mat(L.METAL, 0x146647);

function post(F, h, lod) {
  // Saddar's pole for service roads. Longer outreach on the five-lane road.
  if (h === 8.2 && !lod) return tallLamp(F, 0, 0);
  if (h === 7.1 && !lod) mast(F, false);
  else {
    F.tube(0, 0, -.35, h, .135, .065, lod ? 4 : 7, steel, false, .66);
    if (!lod) F.tube(0, 0, -.36, .45, .23, .16, 6, dark);
  }
  const arm = h > 10 ? 3.25 : 1.42;
  F.bar([0, h - .14, 0], [arm, h + .24, 0], .053, steel);
  F.plain(() => {
    if (!lod) F.box(arm - .37, arm + .42, h + .21, h + .34, -.18, .18, dark, 'u');
    F.box(arm - .36, arm + .41, h + .1, h + .21, -.17, .17, led, lod ? '' : 't');
  });
}

function gantry(F, label, boards, angle, lod) {
  F.tube(0, 0, -.55, 8.45, .25, .18, lod ? 5 : 8, steel);
  F.box(-.36, .36, -.6, .62, -.36, .36, edge, 'u');
  for (const y of [6.1, 8.18]) F.bar([0, y, 0], [10.5, y, 0], .11, steel);
  if (lod !== 2) for (let j = 0; j < 10; j++)
    F.bar([j, j % 2 ? 6.1 : 8.18, 0], [j + 1, j % 2 ? 8.18 : 6.1, 0], .048, steel);
  F.box(1.42, 10.56, 5.91, 8.37, .12, .27, green, 'u');
  boards.push([label, ...F.at(5.99, 7.14, .302), angle]);
}

function path(F, points, height, lod) {
  const at = i => {
    const x = points[i] / 100, z = points[i + 1] / 100;
    return [x, height(x, z) + .11, z];
  };
  const a = at(0), b = at(2), c = at(6), d = at(4);
  const inset = (p, q) => p.map((v, i) => v * .91 + q[i] * .09);
  const lower = ([x, y, z]) => [x, y - .6, z];
  F.plain(() => {
    if (lod) F.face([a, b, c, d], pavers);
    else {
      const l = inset(a, b), r = inset(b, a), s = inset(c, d), t = inset(d, c);
      F.face([a, l, t, d], edge);
      F.face([l, r, s, t], pavers);
      F.face([r, b, c, s], edge);
    }
    for (const [p, q] of [[a, d], [c, b]]) F.face([p, q, lower(q), lower(p)], edge);
  });
}

// Low clipped planting. The tallest part stays below a rider's eyes.
// The city shrub can reach 1.15 times its radius. Use the same cluster
// and colour in both forms so that flowers do not change on approach.
export function bed(mesh, [u,v,r], height, lod) {
  const x = u/100, z = v/100, y = height(x,z), R = dice(u + ':' + v);
  const h = r/100 * R.in(.61,1.04), bloom = R.is(.08);
  const first = mesh.n;
  if (lod === 2) {
    const tip = mesh.v(x,y+h,z,0,1,0,0,1,bloom ? 0xb08438 : 0x6c843e,.95,L.LEAF);
    let prev;
    for (let i=0; i<=6; i++) {
      const a = i*Math.PI/3, c = Math.cos(a), s = Math.sin(a);
      const base = mesh.v(x+r*.009*c,y-.09,z+r*.009*s,.8*c,.6,.8*s,c,s,0x455029,.74,L.LEAF);
      if (i) mesh.tri(prev,tip,base);
      prev = base;
    }
    return;
  }
  shrub(mesh,{x,y,z,r:r*.0084,h,bloom},lod || handheld.on);
  for (let i=first*4; i<mesh.n*4; i+=4) {
    mesh.col[i] = mesh.col[i]*.76 + 9;
    mesh.col[i+1] *= .78;
    mesh.col[i+2] = mesh.col[i+2]*.82 + 8;
  }
}

export function verge(mesh, b, lod, height, fill, boards) {
  const ground = new PlaceFrame(mesh, 0, 0, 0, 1, 0);
  for (const row of b.beds) bed(mesh, row, height, lod);
  for (const strip of b.paths) path(ground, strip, height, lod);
  for (const [u, v, a, h, label] of b.posts) {
    const x = u / 100, z = v / 100;
    const F = new PlaceFrame(mesh, x, height(x, z), z, Math.cos(a), Math.sin(a));
    if (label) gantry(F, label, boards, a, lod);
    else {
      post(F, h, lod);
      if (fill) mesh.light(...F.at(h > 10 ? 3.68 : 2.04, h - 2.73, 0), 0xfff2e0,
        h > 10 ? 1.8 : 1.3, h > 10 ? 24 : 20);
    }
  }
}
