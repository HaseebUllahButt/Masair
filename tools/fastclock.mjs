// A fast clock for tests in the real game: the page runs its own code step by step, 1/60 s each, as fast as the processor can, and draws
// nothing. For questions about riding and traffic (touches, falls, stops, jams). NOT for frame times, start times or looks.
//   await clock(page, { seed });  before the page opens. With a seed every run has the same traffic, as far as loading allows
//   await quick(page);            after the start: from here the time runs fast.  await normal(page): real time and drawing again
export async function clock(page, { seed } = {}) {
  await page.addInitScript(seed => {
    const raf = requestAnimationFrame.bind(window), now = performance.now.bind(performance), later = setTimeout.bind(window), forget = clearTimeout.bind(window);
    const F = window.__clock = { on: false, v: 0, ticks: 0, waited: 0, out: 0 }, frames = new Map(), timers = new Map(); let id = 1e9, from = 0;
    performance.now = () => F.on ? F.v + Math.min(now() - from, 12) : now(); // inside one step the real work counts, so limits for slow work still end
    window.requestAnimationFrame = f => { const k = ++id; frames.set(k, f); if (!F.on) raf(t => { if (!F.on && frames.delete(k)) f(t); }); return k; };
    window.cancelAnimationFrame = k => frames.delete(k);
    window.setTimeout = (f, ms = 0, ...a) => { if (!F.on || typeof f !== 'function') return later(f, ms, ...a); const k = ++id; timers.set(k, [F.v + ms, f, a]); return k; };
    window.clearTimeout = k => { timers.delete(k) || forget(k); };
    // what the workers and the network still owe us: the fast time waits for it, or the city would come late
    const get = window.fetch.bind(window); window.fetch = (...a) => { F.out++; const p = get(...a); p.then(r => r.clone().arrayBuffer()).catch(() => {}).finally(() => { F.out--; }); return p; };
    const W = window.Worker; let said = 0, asked = 0; window.Worker = class extends W { constructor(...a) { super(...a); this.addEventListener('message', () => { said = now(); }); } postMessage(...a) { asked = now(); return super.postMessage(...a); } };
    if (seed !== undefined) { let s = seed * 7919 + 1; Math.random = () => { s = Math.imul(s ^ s >>> 15, s | 1); s ^= s + Math.imul(s ^ s >>> 7, s | 61); return ((s ^ s >>> 14) >>> 0) / 4294967296; }; const day = 1.8e12 - 1.8e12 % 9973 + seed; Date.now = () => day; }
    const ch = new MessageChannel(), rest = () => new Promise(ok => later(ok, 2));
    ch.port1.onmessage = async () => {
      if (!F.on) return; from = now(); F.v += 1000 / 60; F.ticks++;
      for (const [k, [at, f, a]] of timers) if (at <= F.v) { timers.delete(k); f(...a); }
      const list = [...frames.values()]; frames.clear(); for (const f of list) try { f(F.v); } catch (e) { later(() => { throw e; }); }
      if (F.ticks % 15 === 0) { const t = now(); while (now() - t < 120 && (F.out > 0 || asked > said || now() - said < 6)) await rest(); F.waited += now() - t; }
      ch.port2.postMessage(0);
    };
    F.go = () => { if (F.on) return; F.v = now(); F.t0 = F.v; F.real = F.v; from = now(); F.on = true; ch.port2.postMessage(0); };
    F.stop = () => { F.on = false; for (const [k, f] of [...frames]) raf(t => { if (frames.delete(k)) f(t); }); for (const [k, [at, f, a]] of [...timers]) { timers.delete(k); later(f, Math.max(0, at - F.v), ...a); } };
  }, seed);
}
export const quick = page => page.evaluate(() => { const r = __game.ctx.renderer; __clock.draw ??= r.render; r.render = () => {}; __clock.go(); });
export const normal = page => page.evaluate(() => { __clock.stop(); __game.ctx.renderer.render = __clock.draw; });
