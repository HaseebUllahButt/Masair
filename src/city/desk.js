// The worker that plans and builds the city. It begins with the page: it reads the map and grows the trees while the page
// still makes the picture ready. The city (index.js) comes later and takes it over.
import { startWorker } from '../core/start-worker.js';
import { shareMaps } from '../core/maps.js';

export const FIRST_R = 480; // metres round the start that are planned first
export const SECOND = { on: 1000, r: 900 }; // the plan after it, which also comes with the game: how much further along the road its middle lies, and its metres round it
export const NEAR = [28, 62, 86, 120], NEXT = 22; // how near a block shows its small parts, for each picture quality, and how much earlier it is asked for
export const SIGNS = 345; // metres round the start where every sign must be there before Ride: the 300 m of the start and the way to its place in front of the bike
export class Desk {
  constructor() {
    this.wait = new Map(); this.serial = 0; const w = this.worker = startWorker(() => new Worker(new URL('./worker.js', import.meta.url), { type: 'module' }), shareMaps);
    w.onmessage = ({ data }) => { const job = this.wait.get(data.key); this.wait.delete(data.key); if (job) data.error ? job[1](new Error(data.error)) : job[0](data); };
    w.onerror = e => { console.error('city worker', e.message); globalThis.rideLoad?.fail(); };
    w.postMessage({ base: document.baseURI }); this.trees = this.ask({ kind: 'trees' });
  }
  ask(q) { return new Promise((ok, no) => { q.key = ++this.serial; this.wait.set(q.key, [ok, no]); this.worker.postMessage(q); }); }
  /** the houses round the start. level 0 = a phone. keep: they stay in the browser for the next start (core/kept.js). next: what the worker builds by itself after the plan. first: this is the place where every new ride begins, its plan came with the game */
  begin(level, x, z, keep, first) { this.low(level === 0); this.window = { x, z, r: FIRST_R }; this.first = this.ask({ kind: 'window', ...this.window, keep, first, next: { near: NEAR[level] + NEXT, reach: SIGNS } }); this.first.catch(() => {}); }
  low(low) { this.worker.postMessage({ low }); }
}
