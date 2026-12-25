// Keep only the plain requests sent before the first reply. A transferred
// map port cannot be sent twice, so attach a fresh one on each attempt.
export function startWorker(make, attach) {
  const waits = [300, 1000, 2000, 4000];
  let active, timer, pending = [], attempt = 0, stopped = false;
  const client = {
    postMessage(data) {
      pending?.push(data);
      active?.postMessage(data);
    },
    terminate() {
      stopped = true;
      clearTimeout(timer);
      active?.terminate();
      pending = null;
    },
  };
  function start() {
    const worker = active = make();
    worker.onmessage = event => {
      if (stopped || worker !== active) return;
      pending = null;
      client.onmessage?.(event);
    };
    worker.onerror = event => {
      if (stopped || worker !== active) return;
      // A failed script download gives an error without a source line.
      // Never replay work after a reply or a runtime exception.
      if (!pending || event.lineno || attempt === waits.length) {
        client.onerror?.(event);
        return;
      }
      event.preventDefault();
      worker.terminate();
      active = null;
      timer = setTimeout(start, waits[attempt++]);
    };
    attach?.(worker);
    for (const request of pending) worker.postMessage(request);
  }
  start();
  return client;
}
