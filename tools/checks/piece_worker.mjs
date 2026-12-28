import { parentPort } from 'node:worker_threads';
import * as modules from 'node:module';
import { trackInputs, restoreInputs } from './finished.mjs';

const files = modules.registerHooks && trackInputs([
  'tools/checks/piece_worker.mjs', 'tools/checks/pieces.mjs', 'tools/checks/blocks.mjs',
  'tools/checks/slot.mjs', 'tools/rides.mjs', 'tools/ride_sim.mjs',
]);
const { simulate } = await import('../ride_worker.mjs');
const { resetGround } = await import('../drawn.mjs');
const common = files?.();
let first = true;
parentPort.on('message', async args => {
  if (!first) {
    restoreInputs(common);
    resetGround();
  }
  first = false;
  const report = await simulate(args);
  parentPort.postMessage({ report, files: files?.() });
});
