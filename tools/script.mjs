// Where does the script time go? A ride by the self-steering rider with real traffic, drawn picture by picture, with a profile of the page's own thread.
// Times are processor time of that thread: waiting for other programs does not count. Names need a readable build: npx vite build --minify false --outDir /tmp/x
//   BASE=http://127.0.0.1:5490 pq pic node tools/script.mjs [--from=160 --speed=20 --frames=900 --q=medium --time=golden --top=25 --under=name --mobile]
import { open, visit, args } from './browser.mjs';
const { browser, page, errors } = await open({ w: 1688, h: 883, mobile: !!args.mobile }), F = +(args.frames ?? 900), cdp = await (page.context()).newCDPSession(page);
try {
  await cdp.send('Performance.enable', { timeDomain: 'threadTicks' }); await cdp.send('Profiler.enable'); await cdp.send('Profiler.setSamplingInterval', { interval: 250 });
  await visit(page, `auto=1&q=${args.q ?? 'medium'}&dir=${args.dir ?? 'north'}&s=${args.from ?? 160}&time=${args.time ?? 'golden'}&${args.query ?? ''}`);
  const ride = (n, speed) => page.evaluate(async ([n, speed]) => {
    const G = window.__game, { ride, rig, traffic, frame, autopilot, ctx } = G, dt = 1 / 30, js = [], ch = new MessageChannel(); let go; ch.port1.onmessage = () => go(); ctx.renderer.setAnimationLoop(null); const s0 = ride.s; let draws = 0;
    for (let i = 0; i < n; i++) { const t = performance.now(); rig.step(dt, () => autopilot(ride, speed), d => traffic?.step?.(d, ride)); frame(dt, true); js.push(performance.now() - t); draws += window.__stats.all; await new Promise(r => { go = r; ch.port2.postMessage(0); }); if (i % 3 === 0) await new Promise(requestAnimationFrame); }
    js.sort((a, b) => a - b); return { metres: Math.round(ride.s - s0), wall: [js[n >> 1], js[Math.floor(n * 0.95)]].map(v => +v.toFixed(1)), draws: Math.round(draws / n), cars: traffic?.drivers?.list?.length ?? traffic?.cars?.length };
  }, [n, speed]), at = async () => Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map(m => [m.name, m.value]));
  await ride(60, +(args.speed ?? 20)); const a = await at(); await cdp.send('Profiler.start'); const r = await ride(F, +(args.speed ?? 20)), { profile: p } = await cdp.send('Profiler.stop'), b = await at();
  console.log(JSON.stringify({ ...r, 'thread ms a frame': +((b.TaskDuration - a.TaskDuration) * 1000 / F).toFixed(2), 'heap MB': Math.round(b.JSHeapUsedSize / 1e6) }));
  const node = new Map(p.nodes.map(n => [n.id, n])), own = new Map(), hits = new Map(), up = new Map(); for (const n of p.nodes) for (const c of n.children ?? []) up.set(c, n.id); p.samples.forEach((id, i) => hits.set(id, (hits.get(id) ?? 0) + 1));
  const name = n => { const c = n.callFrame, f = c.url.split('/').pop().replace(/-[\w-]{8}\.js.*|\?.*/, ''); return `${c.functionName || '(no name)'} ${f}${c.lineNumber >= 0 ? ':' + (c.lineNumber + 1) : ''}`; }, all = new Map(), idle = [...hits].filter(([id]) => /^\((idle|program|root)\)/.test(node.get(id).callFrame.functionName)).reduce((s, [, h]) => s + h, 0);
  const total = p.samples.length - idle, perFrame = (b.TaskDuration - a.TaskDuration) * 1000 / F, ms = h => (h / total * perFrame).toFixed(2);
  for (const [id, h] of hits) { if (/^\((idle|program|root)\)/.test(node.get(id).callFrame.functionName)) continue; own.set(name(node.get(id)), (own.get(name(node.get(id))) ?? 0) + h); const seen = new Set(); for (let k = id; k; k = up.get(k)) { const m = name(node.get(k)); if (!seen.has(m)) { seen.add(m); all.set(m, (all.get(m) ?? 0) + h); } } }
  const show = (title, map) => { console.log(title); for (const [k, h] of [...map].sort((x, y) => y[1] - x[1]).slice(0, +(args.top ?? 25))) console.log(`  ${ms(h).padStart(6)}  ${k}`); };
  show('own time, ms a frame', own); show('with all that it calls, ms a frame', all);
} finally { await browser.close(); } process.exitCode = errors.length ? 1 : 0;
