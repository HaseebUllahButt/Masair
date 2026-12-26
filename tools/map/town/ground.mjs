// The game adjusts ramps near a raised road. Its result fixes the join.
import {readFileSync} from 'node:fs';
import {Net} from '../../../src/core/ground/net.js';

export function ground(route) {
  const load = name => JSON.parse(readFileSync('public/map/' + name + '.json'));
  const dem = load('terrain'), data = readFileSync('public/map/terrain.bin');
  const height = (x,z) => {
    const u = (x-dem.x0)/dem.step, v = (z-dem.z0)/dem.step;
    const get = (i,j) => data.readFloatLE(4*(i+j*dem.nx));
    const row = j => get(u|0,j)*(1-u+(u|0)) + get((u|0)+1,j)*(u-(u|0));
    return row(v|0)*(1-v+(v|0)) + row((v|0)+1)*(v-(v|0));
  };
  return new Net(route, {height}, load('metro'));
}
