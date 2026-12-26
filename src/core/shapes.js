// The page's side of shapes-worker.js: shapeMaker('bike') is like a worker of its own, but all makers share one.
import { startWorker } from './start-worker.js';
import { shareMaps } from './maps.js';
const makers = new Map(); let worker, broken;
export function shapeMaker(role) {
  const maker = { postMessage: d => broken ? setTimeout(() => maker.onerror?.(broken)) : worker.postMessage({ role, d }), terminate() { makers.delete(role); } }; makers.set(role, maker);
  if (!worker) {
    worker = startWorker(() => new Worker(new URL('./shapes-worker.js', import.meta.url), { type: 'module' }), w => shareMaps(w, false));
    worker.onmessage = ({ data: { role, d, error } }) => { const m = makers.get(role); if (error) m?.onerror?.({ message: error }); else m?.onmessage?.({ data: d }); };
    worker.onerror = e => { broken = e; for (const m of [...makers.values()]) m.onerror?.(e); }; // it did not come at all
  }
  return maker;
}
