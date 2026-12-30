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
const travel = {quiet:54, normal:35, rush:26, night:49};

class Gate {
  constructor(s) {
    this.s = s;
    this.left = this.pause = this.elapsed = this.retry = 0;
    this.kind = null;
    this.remaining = this.bikes = this.autos = 0;
    this.entered = this.delayed = 0;
  }
  // Draw from a hundred arrivals without replacement. The order varies by
  // seed. A bike can still arrive beside another bike in the same group.
  choose(D, mix, pools, edge) {
    if (!this.remaining) {
      this.remaining = 100;
      this.bikes = Math.round(mix.bikes * 100);
      this.autos = Math.round(mix.rickshaws * 100);
    }
    const n = D.rnd() * this.remaining--;
    const pool = n < this.bikes ? pools.bikes : n < this.bikes + this.autos ? pools.autos : pools.rest;
    if (pool === pools.bikes) this.bikes--;
    if (pool === pools.autos) this.autos--;
    edge.with = false;
    if (!pool.total) return D.pick(false);
    let r = D.rnd() * pool.total;
    for (const k of pool.kinds) if ((r -= k.share) < 0) return k;
    return pool.kinds[0];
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
    this.cruise = !D.night && GAME.murree.cruiseKmh[D.level] / 3.6 || 0;
    this.mix = D.night ? GAME.murree.nightMix : GAME.murree.dayMix;
    const pool = test => {
      const kinds = D.kinds.filter(k => k.share && test(k));
      return { kinds, total:kinds.reduce((sum,k) => sum + k.share,0) };
    };
    this.pools = {
      bikes:pool(k => k.bike),
      autos:pool(k => k.id === 'auto'),
      rest:pool(k => !k.bike && k.id !== 'auto'),
    };
    this.time = D.t;
    this.back = new Gate(low);
    this.front = new Gate(high);
  }

  // Keep the spread of speeds, including slower vehicles. Drivers arriving
  // from outside this section slow down gradually in drive().
  limit(c, speed) {
    return this.cruise ? Math.min(speed, this.cruise * (.9 + c.phase / 31.4)) : speed;
  }

  // Project earlier groups on startup or into the new strip after turning round.
  fill(D, a, b, e, keep) {
    const clock = new Gate(a);
    for (let s = a; s < b; s += this.speed * clock.interval(D,this.group,this.mean)) {
      if (Math.abs(s-D.me[this.road].s) <= keep) continue;
      const c = D.enter(this.road,s,e,clock.choose(D,this.mix,this.pools,e),true);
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
    if (!gate.kind) gate.kind = gate.choose(D,this.mix,this.pools,e);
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
