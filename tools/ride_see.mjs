// The same nearby vehicles, positions and headings as the SEE probe.
import { format } from 'node:util';

export function observer(spec, ride, local, lines) {
  const [start, end, interval, radius] = spec.split(',').map(Number);
  const every = Math.round(interval * 120);
  if (![start, end, every, radius].every(Number.isFinite) || end < start || every < 1 || radius < 0)
    throw Error('Use --see=begin,end,interval,radius');
  return tick => {
    const t = tick / 120;
    if (t < start || t > end || tick % every) return;
    const C = Math.cos(ride.heading), Q = Math.sin(ride.heading);
    lines.push(`T ${t.toFixed(1)} RIDER v ${(ride.v*3.6).toFixed(0)} at ${ride.at.toFixed(1)} lat ${(ride.latNow ?? ride.lat).toFixed(2)} hw ${(ride.road.w/2).toFixed(1)} head ${ride.heading.toFixed(2)} back ${ride.back?.toFixed(2)}`);
    const distance = c => Math.hypot(c.x - ride.pos.x, c.z - ride.pos.z);
    function relative(c) {
      const x = c.x - ride.pos.x, z = c.z - ride.pos.z;
      return (x*C + z*Q).toFixed(1) + '/' + (z*C - x*Q).toFixed(1);
    }
    for (const c of [...local.cars].sort((a,b) => distance(a) - distance(b))) {
      if (distance(c) < radius) lines.push(format('   ', relative(c), 't',
        Math.atan2(c.sh*C-c.ch*Q, c.ch*C+c.sh*Q).toFixed(1), 'v', c.v.toFixed(1), local.tell(c.x,c.z,.01)[0]?.slice(0,170)));
    }
    for (const w of local.walkers.list) {
      if (distance(w) < Math.min(radius,14)) lines.push(format('    walker', relative(w), 'v', (w.v ?? 0).toFixed(1), w.why ?? w.cross ?? ''));
    }
  };
}

export function intersection(town, x, z) {
  const main = town.nodes.some(n => n.join && Math.hypot(n.x-x,n.z-z) < 60);
  const big = town.nodes.some(n => Math.hypot(n.x-x,n.z-z) < 45 &&
    new Set(n.ends.filter(e => e.S.path?.length > 100 && e.S.path.at(Math.min(e.s,e.S.path.length-1),{}).w >= 6).map(e => e.S.name)).size > 1);
  return (main ? 'MAIN ' : big ? 'BIG ' : 'small ') + x.toFixed(0) + ',' + z.toFixed(0) + ' ';
}
