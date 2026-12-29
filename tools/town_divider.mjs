// Commercial Market Road. Check the map and the ground the bike actually hits.
import assert from 'node:assert/strict';
import { Vector3 } from 'three';
import { around, town, world } from './drawn.mjs';
import { shapesOf } from '../src/town/ground.js';

const pair = [229815097,233822661].map(id => town.streets.find(s => s.edges[0][15] === id));
const { S } = shapesOf([...town.cells.values()]);
const a = new Vector3(), b = new Vector3();
let count = 0, top = 0, biggest = 0;
function check(x,z,rise=0) {
  const y = town.height(x,z);
  const t = world.cast(a.set(x,y+1,z), b.set(x,y-1,z), false);
  const dy = Math.abs(1 - 2*t - rise);
  assert.ok(dy < .035, 'Height off by ' + dy + ' at ' + x + ',' + z);
  biggest = Math.max(biggest,dy);
  count++;
}
for (const road of pair) {
  assert.ok(road.oneway && road.lanes === 2);
  for (let s = 0; s < road.path.length; s += .5) {
    const p = road.path.at(s);
    around(p.x,p.z);
    for (let l = -3.2; l <= 3.21; l += .2) check(p.x+l*p.rx,p.z+l*p.rz);
    if (s < 30 || road.path.length-s < 15) continue;
    // Cars stand nose in. Follow the flat concrete to the front doors.
    if (p.z < -3598 && p.z > -4146) for (let l=3.35;l<14.26;l+=.5) {
      const x = p.x-l*p.rx, z = p.z-l*p.rz;
      const top = S.at(x,z);
      // At a rounded corner the asphalt itself can extend past the lane.
      assert.ok(top?.apron || (l < 3.5 && top?.kind === 'road'), 'Shop edge at '+road.id+'/'+s+' lateral '+l);
      check(x,z);
    }
    const x = p.x + p.rx*3.49, z = p.z + p.rz*3.49;
    check(x,z);
    if (Math.abs(z+3874)<8 || Math.abs(z+4059)<10) continue;
    assert.ok(S.at(x+.5*p.rx,z+.5*p.rz)?.divider, 'Missing edge at '+road.id+'/'+s);
    check(x+.5*p.rx,z+.5*p.rz,.15);
    const other = pair.find(o => o !== road);
    const q = other.path.at(other.path.nearest(x,z).s);
    const u = (p.x+q.x)/2, v = (p.z+q.z)/2;
    assert.equal(S.at(u,v)?.divider,'soil', 'Bed at '+road.id+'/'+s);
    check(u,v,.15);
    top++;
  }
}
// Small triangles at lane mouths used to stand above Circular Road.
// Check both sides all the way round the two corners in the film.
const circular = town.streets.find(s => s.edges[0][15] === 23013908);
for (let s=230; s<=289; s+=.16) {
  const p = circular.path.at(s);
  around(p.x,p.z);
  for (const sign of [-1,1]) for (let e=0;e<=.9;e+=.1) {
    const l = sign*(p.w/2+e), x = p.x+l*p.rx, z = p.z+l*p.rz;
    if (S.at(x,z)) check(x,z);
  }
}
// Test the full crossing between lane centres, with space on both sides
// for the approach and exit arcs. End turns use the existing road network.
for (const [x,z,u,v] of [[509.02,-3874.84,521.28,-3873.71],[501.24,-4057.23,511.39,-4061.16]]) {
  around(x,z);
  const len = Math.hypot(u-x,v-z), dx = (u-x)/len, dz = (v-z)/len;
  for (let m=0; m<len; m+=.2) for (let d=-4.5; d<=4.51; d+=.25) {
    check(x+m*dx-d*dz,z+m*dz+d*dx);
  }
}
console.log(count, 'samples including', top, 'cross sections. Maximum error', (biggest*1000).toFixed(1), 'mm');
