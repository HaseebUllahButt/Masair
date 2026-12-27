// Fixed starts for traffic regressions. No changes to the drivers' decisions.
import assert from 'node:assert/strict';

export const scenes = { saidpur: '2:944-1170', pair: '11:612-625' };

export function placePair(T, ids) {
  const D = T.D, street = T.town.streets[2];
  assert.equal(street.name, 'Saidpur Road');
  assert(street.oneway);

  T.n = T.t = 0;
  T.cars.length = 0;
  // At 950 m the road is 6.5 m wide. Put the bike 45 cm ahead, with 1.5 cm between the sides.
  // Place each separately. A newly added vehicle normally needs a much larger gap.
  const cars = ids.map(id => {
    const bike = id === 'cd70';
    const kind = D.kinds.find(k => k.id === id);
    const like = bike ? .625 - 1.06 / 4.064 : .625; // lane() on this one-way road
    const c = T.add(street, 950 + (bike ? .45 : 0), 1, kind, like, bike ? 8 : 7);
    assert(c);
    T.cars.pop();
    c.v = 1.3;
    c.near = true;
    return c;
  });
  T.cars.push(...cars);
  return cars;
}

export function setup(game, scene) {
  const { ride, traffic: { drivers: D, locals: T } } = game;
  if (scene === 'saidpur') {
    D.locate(0, 0, 0, 0, true);
    T.read();
    placePair(T, ['auto', 'cd70']);
    // Leave the road ahead clear. Let the rider follow this pair.
    T.fresh = false;
    T.tick = Infinity;
  } else if (scene === 'pair') {
    const S = T.town.streets[11];
    const at = Math.min(612, S.path.length - 20);
    ride.streets.put(S, at, 1-S.path.at(at).w/2, 1);
  } else throw Error('Unknown scene: ' + scene);
}

// A rider at rest can see a jam ahead without joining the queue.
// The two fronts face each other for more than twelve seconds.
export function noses(T, pairs, t, faults) {
  for (const c of T.cars) {
    if (c.v >= .5 || Math.hypot(c.x-T.D.rider.x, c.z-T.D.rider.z)>120) continue;
    for (const q of T.cars) {
      if (q.id<=c.id || q.v>=.5 || c.ch*q.ch+c.sh*q.sh>=-.6 || Math.abs(q.y-c.y)>3) continue;
      const dx=q.x-c.x, dz=q.z-c.z, along=dx*c.ch+dz*c.sh;
      if (along<0 || along-c.hl-q.hl>4 || Math.abs(dz*c.ch-dx*c.sh)>c.hw+q.hw+.25) continue;
      const key=c.id+' '+q.id;
      let e=pairs.get(key);
      if (!e) pairs.set(key, e={ start:t });
      e.last=t;
      if (!e.told && t-e.start>12) {
        e.told=true;
        faults.push(`nose to nose ${c.kind.id} ${c.id} and ${q.kind.id} ${q.id} at ${c.x.toFixed(0)}, ${c.z.toFixed(0)} from second ${e.start.toFixed(1)}\ntell ${T.tell(c.x,c.z,25).join('\n')}`);
      }
    }
  }
  for (const [key,e] of pairs) if (t-e.last>2) pairs.delete(key);
}

// Match the stationary --at=pair --hold=1 observer in town_traffic.mjs.
// The observer stays one metre from the left edge. Only traffic advances.
export function watchCrossing({ drivers: D, locals: T }, duration, faults) {
  const S = T.town.streets[11], at = Math.min(612,S.path.length-20);
  const q = S.path.at(at, {}), side = -Math.max(.6,q.w/2-1);
  const x = q.x+q.rx*side, z = q.z+q.rz*side, observer = {heading:q.a};
  const p = {}, m = { elements: new Float64Array(16) }, pairs = new Map();
  D.locate(x,z,0,q.a,true,null);
  for (let n=0; n<duration*40; n++) {
    D.locate(x,z,0,q.a,false,null);
    if (T.town.layered) D.rider.y=q.y;
    D.step(1/40);
    for (const c of D.cars) {
      D.roads[c.road].at(c.s,p);
      c.x=p.x+p.rx*c.lat; c.z=p.z+p.rz*c.lat; c.h=p.a+c.yaw;
      c.ch=Math.cos(c.h); c.sh=Math.sin(c.h);
    }
    for (const c of T.cars) T.pose(c,n*.37%1,m);
    T.step(1/40,observer);
    for (const c of T.cars) T.set(c,c.u,c.side);
    if ((n+1)%10===0) noses(T,pairs,n/40,faults);
  }
}
