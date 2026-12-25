// The start goes on while the rider looks at another tab. A hidden page gets no pictures at all, and its timers run once a
// second: a start that waits for those stands still until the rider comes back. So everything in the start waits with these three.
let mail, clock, n = 0; const line = []; const rests = new Map(), ring = k => { const f = rests.get(k); rests.delete(k); f?.(); };
/** a worker's timers keep their pace */
function byWorker(ms, ok) {
  rests.set(++n, ok);
  if (clock === undefined) try {
    clock = new Worker(URL.createObjectURL(new Blob(['onmessage = ({ data: [n, ms] }) => setTimeout(() => postMessage(n), ms);'], { type: 'text/javascript' })));
    clock.onmessage = e => ring(e.data); clock.onerror = () => { clock = null; for (const k of [...rests.keys()]) ring(k); };
  } catch { clock = null; }
  if (clock) clock.postMessage([n, ms]); else setTimeout(ring, ms, n);
}
/** lets everything else on the page have a turn */
export const turn = () => new Promise(ok => { if (!document.hidden) { setTimeout(ok); return; } if (!mail) { mail = new MessageChannel(); mail.port1.onmessage = () => line.shift()(); } line.push(ok); mail.port2.postMessage(0); });
export const rest = ms => new Promise(ok => { if (document.hidden) byWorker(ms, ok); else setTimeout(ok, ms); });
/** until the next picture. The bar shows then how far we are, and the card has worked off its line: going on sooner makes a busy PC slower.
 *  A page that is hidden while it waits goes on by the timer */
export const picture = () => document.hidden ? turn() : new Promise(ok => { const late = setTimeout(ok, 2000); requestAnimationFrame(() => { clearTimeout(late); ok(); }); });
