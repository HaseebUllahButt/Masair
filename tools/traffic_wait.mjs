// Sample once per quarter second. Only a closed chain of the same stopped
// drivers is a fault. A slow queue at a busy crossing can still make progress.
function stopped(c) {
  return c.v < .3 && c.still > 0 && !c.rest && !c.halt && !(c.rev > 0) &&
    !(c.hit > 0) && !(c.dwell > 0) && !c.loop &&
    !(c.road < 0 && (c.pass || c.by === 'rider' || c.by === 'people'));
}

function blocker(c, T) {
  if (c.ask && !c.ask.held && T.t - c.whyT < .5) {
    // A priority decision can hold a driver with nothing directly in front.
    const reason = c.why ?? '';
    if (/the rider|people/.test(reason) && !reason.startsWith('lets the row')) return;
    const id = /^(?:row behind|after|crosses|meets|lets in|came later than|stands in the way:|lets the row of the rider go:|no room behind) (\d+)$/.exec(reason);
    if (id) return T.cars.find(q => q.id === +id[1]);
  }
  return c.front;
}

function clear(c, D, T) {
  if (c.ask || c.end || c.by || c.front || c.road >= 0 && !(c.room > 8)) return false;
  const ahead = b => {
    if (b === c || Math.abs(b.y - c.y) > 3) return false;
    const dx = b.x - c.x, dz = b.z - c.z, a = dx*c.ch + dz*c.sh;
    return a > 0 && a < c.hl + (b.hl ?? 1) + 10 && Math.abs(dz*c.ch - dx*c.sh) < c.hw + (b.hw ?? .6) + 2;
  };
  return !ahead(D.rider) && !D.cars.some(ahead) && !T.cars.some(ahead) && !T.walkers.list.some(ahead);
}

const name = c => c.kind.id + ' ' + c.id;
const place = c => (c.leg?.S.name || 'road ' + c.road) + ' at ' + Math.round(c.x) + ', ' + Math.round(c.z);

export function watchWaits(D, T, fault, report) {
  const turns = new WeakMap(), active = new Map();
  D.onTurnWait = (c, q) => turns.set(c, { time: D.t, q });
  return t => {
    const next = new Map();
    function track(c, key, seconds, tell) {
      let e = active.get(c);
      if (!e || e.key !== key) active.set(c, e = { key, since:t });
      e.last = t;
      if (!e.told && t - e.since >= seconds) { e.told = true; tell(e.since); }
    }
    function record(c) {
      if (!stopped(c)) return;
      const turn = turns.get(c);
      const q = c.road < 0 ? blocker(c,T) : turn?.time === D.t ? turn.q : null;
      if (q) next.set(c, q);
      else if (clear(c,D,T)) track(c, 'clear', 15, since =>
        report('CHECK clear road ahead of ' + name(c) + ' on ' + place(c) + ' from second ' + since.toFixed(1)));
    }
    D.cars.forEach(record);
    T.cars.forEach(record);
    // Remove each visited edge once. A queue leading into a cycle is not part of it.
    for (const first of next.keys()) {
      const path = [];
      let c = first;
      while (next.has(c)) {
        path.push(c);
        const q = next.get(c);
        next.delete(c);
        c = q;
      }
      const i = path.indexOf(c);
      if (i < 0) continue;
      const cycle = path.slice(i);
      const start = cycle.reduce((a,b) => a.id < b.id ? a : b);
      const j = cycle.indexOf(start);
      const chain = [...cycle.slice(j), ...cycle.slice(0,j), start].map(name).join(' > ');
      track(start, chain, 10, since =>
        fault('drivers wait for each other ' + chain + ' on ' + place(start) + ' from second ' + since.toFixed(1)));
    }
    for (const [c, e] of active) if (e.last !== t) active.delete(c);
  };
}
