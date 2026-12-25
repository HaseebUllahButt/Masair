// Starts the workers that build the vehicles. first: the kinds that every street needs, for the start. rest: all others,
// a moment later. Both answer a list for traffic.js, or null: then traffic.js builds what is missing itself.
import { startWorker } from '../core/start-worker.js';

export function buildVehicles(progress = () => {}) {
  // one worker for each two threads that the road, the city and the page leave free
  const of = Math.max(1, Math.min(4, Math.floor((navigator.hardwareConcurrency || 4) / 2) - 1)), team = [], cars = { first: [], rest: [] }, came = { first: 0, rest: 0 }, tell = {};
  const out = { first: new Promise(ok => { tell.first = ok; }), rest: new Promise(ok => { tell.rest = ok; }) }; let saved = 0;
  const stop = () => { for (const w of team) w.terminate(); }, sorted = l => l.sort((a, b) => a.at - b.at);
  function add(part) {
    const w = startWorker(() => new Worker(new URL('./fleet-worker.js', import.meta.url), { type: 'module' })); team.push(w);
    w.onmessage = ({ data }) => {
      if (data.missing) { for (let i = 1; i < of; i++) add(i); return; }
      if (data.saved) { if (++saved === of) stop(); return; }
      const g = data.group; cars[g].push(...data.cars); came[g]++; if (g === 'first') progress(data.kept ? 1 : came[g] / of);
      if (data.kept || came[g] === of) tell[g](sorted(cars[g])); if (data.kept && g === 'rest') stop();
    };
    w.onerror = e => { console.warn('Local vehicle build', e.message); stop(); tell.first(null); tell.rest(null); };
    w.postMessage({ part, of });
  }
  add(0); return out;
}
