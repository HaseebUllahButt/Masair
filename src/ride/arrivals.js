// The survey covers the Faizabad approach. The two paths have opposite origins.
import { REAL, GAME } from '../traffic-data.js';

export function onApproach(road, s) {
  const north = road ? 21544 - s : s;
  return north >= 7000 && north <= 9000;
}

export function hourly(road, level, night) {
  const count = REAL.murree.faizabad[road ? 'south' : 'north'].vehicles;
  const mode = level === 'normal' && night ? 'night' : level;
  const fraction = mode === 'quiet' ? REAL.hourShare.normal * GAME.murree.quietOfNormal :
    mode === 'rush' ? REAL.hourShare.rush * GAME.murree.rushOfEstimate : REAL.hourShare[mode];
  return Math.round(count * fraction);
}

// Mean speed in the 100 m strip, rounded from the fixed line counts.
// This projects unseen traffic onto the moving window. It never sets a driver's speed.
const travel = {quiet:54, normal:44, rush:42, night:49};

class Gate {
  constructor(s) {
    this.s = s;
    this.left = this.pause = this.elapsed = this.retry = 0;
    this.kind = null;
    this.entered = this.delayed = 0;
  }
  // Spend exactly n mean intervals per group. Save time inside a group and
  // put it into the gap before the next one.
  interval(D, group, mean) {
    if (!this.left) this.left = Math.round(D.between(group));
    if (--this.left) {
      const short = mean * D.rnd(.55,.9);
      this.pause += mean - short;
      return short;
    }
    const gap = mean + this.pause;
    this.pause = 0;
    return gap;
  }
}

export class Arrivals {
  constructor(D, road, group, low, high) {
    this.road = road;
    this.group = group;
    this.level = D.level;
    this.night = D.night;
    this.mean = 3600 / hourly(road,D.level,D.night);
    this.speed = travel[D.night && D.level === 'normal' ? 'night' : D.level] / 3.6;
    this.time = D.t;
    this.back = new Gate(low);
    this.front = new Gate(high);
  }

  // Project earlier groups on startup or into the new strip after turning round.
  fill(D, a, b, e, keep) {
    const clock = new Gate(a);
    for (let s = a; s < b; s += this.speed * clock.interval(D,this.group,this.mean)) {
      if (Math.abs(s-D.me[this.road].s) <= keep) continue;
      const c = D.enter(this.road,s,e,D.next(e,false));
      if (c) c.age = 9;
    }
  }

  advance(D, low, high, E) {
    const dt = D.t - this.time;
    this.time = D.t;
    this.admit(D,this.back,E.a,low,dt,1);
    this.admit(D,this.front,E.b,high,dt,-1);
  }

  admit(D, gate, e, s, dt, direction) {
    // A moving observer meets fewer vehicles from behind and may catch up
    // with a group ahead. Count only traffic moving into the active strip.
    const elapsed = direction * (dt - (s - gate.s) / this.speed);
    gate.s = s;
    if (elapsed <= 0) return;
    gate.elapsed += elapsed;
    if (gate.elapsed < this.mean || D.t < gate.retry) return;
    // Keep the same driver first if the lane or a joining vehicle blocks entry.
    if (!gate.kind) gate.kind = D.entryKind(this.road,s,D.next(e,false));
    if (!D.enter(this.road,s,e,gate.kind,true)) {
      gate.retry = D.t + .15;
      gate.delayed = Math.max(gate.delayed,gate.elapsed-this.mean);
      return;
    }
    gate.kind = null;
    gate.entered++;
    gate.elapsed -= gate.interval(D,this.group,this.mean);
    gate.retry = D.t + .4; // Never release the whole queue in a single step.
  }
}
