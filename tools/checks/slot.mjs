// A slot runs one job at a time. Do not start a worker for a saved result.
import { Worker } from 'node:worker_threads';
export function slot(url, options) {
  let worker, pending, failure;
  return {
    run(job) {
      if (failure) throw failure;
      if (pending) throw Error('Worker still busy');
      if (!worker) {
        worker = new Worker(url, options);
        const fail = err => { failure = err; pending?.reject(err); };
        worker.on('error', fail);
        worker.on('exit', code => fail(failure ?? Error('Worker ended, exit ' + code)));
        worker.on('message', data => {
          pending.resolve(data);
          pending = null;
        });
      }
      return new Promise((resolve, reject) => {
        pending = { resolve, reject };
        worker.postMessage(job);
      });
    },
    close() { return worker?.terminate(); },
  };
}
