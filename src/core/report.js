// A short line about the ride every 5 seconds, for a trial on a phone we cannot see. Only with ?report=1.
// It holds numbers of the game and nothing about the rider. The test server writes the lines to its log.
import { countMemory } from './memory.js';
export function createReport(canvas) {
  const mem = countMemory(), ms = [], js = [], t0 = performance.now(), id = Math.random().toString(36).slice(2, 6), n1 = v => +v.toFixed(1); let last = t0, G = null, battery = null, long = 0, stops = [];
  navigator.getBattery?.().then(b => { battery = b; }, () => {});
  try { new PerformanceObserver(l => { for (const e of l.getEntries()) { long++; if (e.duration > 90) stops.push([Math.round(e.startTime), Math.round(e.duration)]); } }).observe({ type: 'longtask', buffered: true }); } catch { /* not in this browser */ }
  const send = (kind, o) => { const t = `${id} ${Math.round((performance.now() - t0) / 1000)}s ${kind} ${typeof o === 'string' ? o : JSON.stringify(o)}`.slice(0, 1900); try { navigator.sendBeacon('./report', t); } catch { /* offline */ } if (new URLSearchParams(location.search).get('report') === 'show') console.log(t); };
  canvas.addEventListener('webglcontextlost', () => send('LOST', { mb: Math.round(mem.total() / 1e6), peak: Math.round(mem.peak / 1e6), hidden: document.hidden })); document.addEventListener('visibilitychange', () => send(document.hidden ? 'HIDDEN' : 'SHOWN', ''));
  function line(now) {
    const a = [...ms].sort((x, y) => x - y), b = [...js].sort((x, y) => x - y), at = (l, f) => l.length ? n1(l[Math.min(l.length - 1, Math.floor(l.length * f))]) : 0, { ctx, post, pace, ride, route } = G, st = window.__stats ?? {}, side = route.side(ride.s), M = 1e6;
    send('RIDE', { fps: n1(ms.length / (now - last) * 1000), ms: [at(a, .5), at(a, .95), at(a, 1)], late: a.filter(v => v > 25).length, long, stops: stops.sort((x, y) => y[1] - x[1]).slice(0, 3).map(e => e[1]), load: ctx.load || undefined, script: [at(b, .5), at(b, .95)], gpu: pace.gpu ? n1(pace.gpu) : undefined, q: ctx.quality.name, screen: [canvas.width, canvas.height], picture: [post.vw, post.vh], scale: pace.scale, held: pace.why, limit: n1(pace.limit), beat: pace.beat, draws: st.calls, all: st.all, tris: st.triangles, tex: st.tex, geo: st.geo,
      mb: [mem.seen.buffers, mem.seen.textures, mem.seen.targets].map(v => Math.round(v / M)), peak: Math.round(mem.peak / M), heap: performance.memory ? Math.round(performance.memory.usedJSHeapSize / M) : undefined, at: `${side.dir} ${Math.round(side.s ?? ride.s)}`, kmh: Math.round(ride.v * 3.6), time: ctx.time.id, menu: G.menu?.open || undefined, power: battery ? [n1(battery.level * 100), battery.charging ? 'in' : 'out'] : undefined });
    ms.length = js.length = 0; long = 0; stops = []; last = now;
  }
  /** how the start went: ms of each step of the bar, and every stop of the page over 90 ms as [when, how long] */
  const begun = () => { send('START', { steps: Object.fromEntries(performance.getEntriesByType('mark').filter(m => m.name.startsWith('ride-')).map(m => [m.name.slice(5), Math.round(m.startTime)])), aside: G.ctx.renderer.extensions.has('KHR_parallel_shader_compile'), shaders: G.ctx.renderer.info.programs.length, cores: navigator.hardwareConcurrency }); send('STOPS', stops); stops = []; };
  return { set game(g) { G = g; begun(); }, /** one frame: time since the last one, and time the script took */ add(now, gap, script) { ms.push(gap); js.push(script); if (G && now - last > 5000) line(now); } };
}
