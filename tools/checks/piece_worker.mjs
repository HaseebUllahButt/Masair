import { checkpoint } from './pieces.mjs';
import { parentPort } from 'node:worker_threads';
import * as modules from 'node:module';
import { trackInputs, restoreInputs, inputKey } from './finished.mjs';

const files = modules.registerHooks && trackInputs([
  'tools/checks/piece_worker.mjs', 'tools/checks/pieces.mjs', 'tools/checks/blocks.mjs',
  'tools/checks/slot.mjs', 'tools/rides.mjs', 'tools/ride_sim.mjs',
]);
const { simulate } = await import('../ride_worker.mjs');
const { resetGround, shareGround } = await import('../drawn.mjs');
const common = files?.();
if (common && !process.env.NODE_OPTIONS && !process.env.PINDI_INPUTS && !process.execArgv.some(a => /^(-r|--(?:import|require|loader|experimental-loader))/.test(a))) shareGround(inputKey());
let first = true;
parentPort.on('message', async ({ args, key }) => {
  if (!first) {
    restoreInputs(common);
    resetGround();
  }
  first = false;
  const report = await simulate(args);
  if (key) checkpoint(key, report, files?.());
  parentPort.postMessage(report);
});
