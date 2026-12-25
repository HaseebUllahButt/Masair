// Iqbal Road crosses above the rider at Committee Chowk. These vehicles
// share the paint and glass batches but never join the roads below.
import { Euler, Matrix4 } from 'three';

// Centre lines in map chunks -1_-6 and 0_-6. The one-way approaches
// continue across 230837995-0 eastbound and 230837997-0 westbound.
const east = [[-67,-1467.47],[-35.1,-1463.02],[-7.58,-1460.57],[20.45,-1459.07],[38.67,-1456.16],[40.05,-1455.94],[47.04,-1453.99],[56.44,-1451.22]];
const west = [[-60.84,-1461.37],[-36.02,-1457.42],[-7.36,-1453.93],[20.02,-1450.74],[44.18,-1445.71],[54,-1443.12]];

function centre(line, x) {
  let i = 1;
  while (i < line.length - 1 && x > line[i][0]) i++;
  const a = line[i - 1], b = line[i];
  return a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0]);
}

// Each group travels at one pace. Keep the gap when it comes round again.
const flow = [
  ['auto', east, 4.6, 5], ['cd70', east, 4.6, 39], ['alto', east, 4.6, 78],
  ['bolan', west, -5.3, 21], ['cg125', west, -5.3, 55], ['mehran', west, -5.3, 93],
];
export const crossingCount = flow.length;

export function iqbalTraffic(fleet) {
  const crossing = flow.map(([id, line, speed, offset]) => ({
    kind: { id }, line, speed, offset, matrix: new Matrix4(), paint: () => offset / 110,
  }));
  const visible = [], angles = new Euler(0, 0, 0, 'YXZ');
  let active = false;

  return function draw(cars, terrain, rider, eye, time, lamps, staged) {
    if (staged || !terrain || (rider.x - 6) ** 2 + (rider.z + 1456) ** 2 > 160 ** 2) {
      if (active) {
        for (const c of crossing) fleet.drop(c);
        active = false;
        visible.length = 0;
      }
      fleet.choose(cars);
      return;
    }
    visible.length = 0;
    for (const c of cars) visible.push(c);
    for (const c of crossing) {
      if (!active && !fleet.take(c, c.paint)) continue;
      if (c.slot == null) continue;
      const travel = time * Math.abs(c.speed), s = Math.sign(c.speed);
      const x = -5 + s * ((travel + c.offset) % 110 - 55);
      const z = centre(c.line, x), y = terrain.height(x, z) + 0.055;
      const a = centre(c.line, x - s), b = centre(c.line, x + s);
      const rise = terrain.height(x + s, b) - terrain.height(x - s, a);
      angles.set(-Math.atan2(rise, Math.hypot(2, b - a)), Math.atan2(2 * s, b - a), 0);
      c.matrix.makeRotationFromEuler(angles).setPosition(x, y, z);
      c.d2 = (x - eye.x) ** 2 + (z - eye.z) ** 2;
      c.spin = travel / 0.29 % (2 * Math.PI);
      visible.push(c);
    }
    active = true;
    fleet.choose(visible);
    for (const c of crossing) if (c.slot != null) fleet.set(c, c.matrix, c.spin, 0, 0, 0.25 + 0.75 * lamps);
  };
}
