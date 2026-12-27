// pq reserves the second place before this process starts. Both halves see
// identical options. Keep their original order for the report and thresholds.
import { Worker, workerData, parentPort } from 'node:worker_threads';
export const group = workerData?.group;
export async function split(url, name, list, run, parallel = true) {
  const half = Math.floor(list.length / 2);
  if (group) {
    if (group !== name) throw Error('Unexpected worker group ' + name);
    parentPort.postMessage(list.slice(half).map(run));
    process.exit(0);
  }
  if (!parallel || process.env.PQ_WORKERS !== '2' || list.length < 6) return list.map(run);
  const worker = new Worker(new URL(url), { argv: process.argv.slice(2), workerData: { group: name } });
  const remote = new Promise((resolve, reject) => {
    let rows;
    worker.once('message', data => { rows = data; });
    worker.once('error', reject);
    worker.once('exit', code => {
      if (code || rows?.length !== list.length - half) reject(Error(name + ' worker did not finish'));
      else resolve(rows);
    });
  });
  return list.slice(0, half).map(run).concat(await remote);
}
