// Starts the workers that build the vehicles. Answers a list for traffic.js, or null: then traffic.js builds them itself.
import { startWorker } from '../core/start-worker.js';

export function buildVehicles(progress = () => {}) {
  // one worker for each two threads that the road, the city and the page leave free
  const of = Math.max(1, Math.min(4, Math.floor((navigator.hardwareConcurrency || 4) / 2) - 1)), team = [], cars = []; let ready = 0, built = 0;
  return new Promise(ok => {
    const stop = () => { for (const w of team) w.terminate(); }; let saved = 0;
    function add(part) {
      const w = startWorker(() => new Worker(new URL('./fleet-worker.js', import.meta.url), { type: 'module' })); team.push(w);
      w.onmessage = ({ data }) => {
        if (data.missing) { for (let i = 1; i < of; i++) add(i); return; }
        if (data.one) { progress(++built / data.total); return; }
        if (data.kept) { progress(1); stop(); ok(data.cars); return; }
        if (data.saved) { if (++saved === of) stop(); return; }
        cars.push(...data.cars); if (++ready === of) ok(cars.sort((a, b) => a.at - b.at));
      };
      w.onerror = e => { console.warn('Local vehicle build', e.message); stop(); ok(null); };
      w.postMessage({ part, of });
    }
    add(0);
  });
}
