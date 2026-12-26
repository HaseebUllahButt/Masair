// Starts the worker that builds the vehicles. first: the kinds that every street needs, for the start. All others come after go(), when
// the street is ready and the processor is free: each kind alone, and grids (what a body can hit) of the first kinds.
// One worker does it all, core/shapes-worker.js: the second kind costs a third of the first, since the browser knows the code by then.
// first answers a list for traffic.js, or null: then traffic.js builds what is missing itself.
import { shapeMaker } from '../core/shapes.js';

export function buildVehicles(progress = () => {}) {
  let tell, hear, end, wanted, failed = false; const came = [], here = new Set(), w = shapeMaker('fleet');
  const ready = new Promise(ok => { end = ok; }), told = () => { if (failed || wanted?.every(id => here.has(id))) end(); }, pass = what => { if (hear) hear(what); else came.push(what); };
  const out = {
    first: new Promise(ok => { tell = ok; }),
    /** ids: kinds that stand at the start already. Answers when these are here */
    go(ids = [], quick) { if (!wanted) { wanted = ids; if (!failed) w.postMessage({ go: ids, quick }); told(); } return ready; },
    /** the ride can begin: what nobody waited for may be made now */
    rest() { if (!failed) w.postMessage({ rest: true }); },
    /** f gets { rest: [one kind] } and { grids } as they come, or null: no more will come */
    each(f) { hear = f; for (const what of came.splice(0)) f(what); },
    /** all in one list, for a test */
    async whole() { const cars = await out.first; if (!cars) return null; return new Promise(ok => { out.each(what => { if (!what) ok(null); else if (what.rest) cars.push(...what.rest); else if (what.grids) for (const g of what.grids) { const c = cars.find(c => c.at === g.at); if (c) c.shape = g.shape; } else ok(cars.sort((a, b) => a.at - b.at)); }); out.go([], true); }); },
  };
  w.onmessage = ({ data }) => {
    if (data.done) progress(data.done); else if (data.first) { progress(1); tell(data.first); } else { if (data.rest) for (const c of data.rest) here.add(c.kind.key); pass(data); told(); if (data.saved) w.terminate(); }
  };
  w.onerror = e => { console.warn('Local vehicle build', e.message); failed = true; w.terminate(); tell(null); pass(null); told(); };
  w.postMessage({}); return out;
}
