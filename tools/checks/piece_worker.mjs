import { parentPort, workerData } from 'node:worker_threads';
import { trackInputs } from './finished.mjs';

const files = workerData.record && trackInputs([
  'tools/checks/piece_worker.mjs', 'tools/checks/pieces.mjs', 'tools/checks/blocks.mjs',
  'tools/rides.mjs', 'tools/ride_sim.mjs',
]);
const { simulate } = await import('../ride_worker.mjs');
const report = await simulate(workerData.args);
parentPort.postMessage({ report, files: files && files() });
