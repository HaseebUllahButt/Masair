// Masair. Measure one carriageway from its verge. No scripted ride or browser.
// node tools/traffic/flow.mjs saddar normal 1 180
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { route, town } from '../drawn.mjs';
import { Drivers, lanesOf, busStops, KINDS, LEVELS } from '../../src/ride/drivers.js';
import { VEHICLES } from '../../src/models/vehicles.js';
import { Crossing } from '../../src/ride/iqbal.js';
import { Locals } from '../../src/town/traffic.js';

const [site, mode, first='1', span='180', runs='1'] = process.argv.slice(2);
const mark = { saddar:600, faizabad:7850 }[site], seconds = +span;
assert(mark && (mode === 'night' || Object.hasOwn(LEVELS, mode)));
for (const n of [+first,seconds,+runs]) assert(Number.isSafeInteger(n) && n > 0);
const read = name => JSON.parse(readFileSync(new URL('../../public/map/'+name+'.json',import.meta.url)));
const roads = lanesOf(route), stops = busStops(route, read('bus'));
const ids = Object.keys(KINDS).filter(id => VEHICLES[id]);
const sizes = Object.fromEntries(ids.map(id => {
  const {width,height,length} = VEHICLES[id].meta;
  return [id,[width,height,length]];
}));
const groups = {
  bikes:['cd70','cg125','delivery','bikeLoad','family','scooter'],
  rickshaws:['auto','qingqi','qingqiFull'],
  cars:['mehran','alto','corolla','oldcorolla','city','cultus','civic','wagonr','swift','haval'],
  vans:['bolan','every','ravi','hiace','raviLoad','hiaceDoor','shehzore'],
  heavy:['coach','bedford','tanker','isbFeeder'], other:['donkey','handcart']
};
const group = Object.fromEntries(Object.entries(groups).flatMap(([name,kinds])=>kinds.map(k=>[k,name])));
const north = roads[0].at(mark,{});
const hz = 40, warm = 60;
async function count(road,seed) {
  // Use the closest point across the median. The south path has its own origin.
  const line = road ? roads[1].nearest(north.x,north.z).s : mark;
  const p = roads[road].at(line,{}), edge = p.w/2 + 3;
  const D = new Drivers(roads,{stops,sizes,seed,thin:11/13});
  D.use(ids,mode==='night');
  D.level = mode==='night' ? 'normal' : mode;
  const local = D.locals = new Locals(D,town,sizes,seed);
  const side = D.crossing = new Crossing(D,sizes);
  local.read();
  await local.walkers.read(async name => read(name),[...town.cells.keys()]);
  // Record actual transfers, not intentions. A driver can abandon a turn.
  const junctions = {};
  let counting = false, initial = 0;
  const record = (at,key) => {
    const row = junctions[Math.round(at)] ??= {joins:0,exits:0};
    row[key]++;
  };
  const {enter,leave} = local;
  local.enter = function(c,I) {
    const from = c.road;
    enter.call(this,c,I);
    if (counting && from===road && c.road===-1) record(I.N.join.s,'exits');
  };
  local.leave = function(c,o) {
    leave.call(this,c,o);
    if (counting && c.road===road) record(o.s,'joins');
  };
  const passed = new Set(), mix = Object.fromEntries(Object.keys(groups).map(k=>[k,0]));
  let samples=0, speed=0, lineSpeed=0;
  for (let tick=-warm*hz;tick<seconds*hz;tick++) {
    D.locate(p.x-p.rx*edge,p.z-p.rz*edge,0,p.a,tick===-warm*hz,p.y);
    if (tick===-warm*hz) {
      assert.equal(D.main,road);
      assert(!D.me[road].on);
      assert(!roads.some(r=>r.way?.side===road && r.way.from<line+50 && r.way.to>line-50),'Choose a line off the fork');
    }
    if (!tick) {
      counting = true;
      initial = D.edge[road].clock?.back.entered ?? 0;
    }
    side.step(1/hz);
    D.step(1/hz);
    local.step(1/hz,{heading:p.a});
    if (tick<0) continue;
    for (const c of D.lists[road]) {
      if (c.loop) continue;
      if (c.ps<line && c.s>=line && !passed.has(c.id)) {
        passed.add(c.id);
        mix[group[c.kind.id] ?? 'other']++;
        lineSpeed+=c.v;
      }
      // All vehicles, including those stopped, contribute time in the 100 m strip.
      if (c.s>=line-50 && c.s<line+50) { samples++; speed+=c.v; }
    }
  }
  const n=passed.size, gate=D.edge[road].clock?.back;
  const entry = gate && { admitted:gate.entered-initial, maxDelay:gate.delayed,
    waitingSeconds:Math.max(0,gate.elapsed-D.edge[road].clock.mean) };
  console.log(JSON.stringify({site,dir:road?'south':'north',line,mode,seed,seconds,n,
    flow:n*3600/seconds,density:samples*10/(hz*seconds),kmh:samples?speed*3.6/samples:null,
    crossingKmh:n?lineSpeed*3.6/n:null,mix,entry,junctions}));
}
for(let seed=+first;seed<+first + +runs;seed++) for (const road of [0,1]) await count(road,seed);
