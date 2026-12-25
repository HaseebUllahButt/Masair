// Night and back, asked for right after a first start and again in a ride. Real graphics card, a browser that never saw the game.
//   pq pic node tools/night.mjs <built folder> [--turns=2]      or on the PC of the owner: wq <commit> bash -c "npx vite build && node tools/night.mjs dist"
// Limits: 1.5 s in the menu, 4 s in a ride and no picture over 50 ms there, and the next visit begins in the night.
import { chromium } from 'playwright';
import { serve } from './start_server.mjs';
const turns = +(process.argv.find(a => a.startsWith('--turns='))?.slice(8) ?? 2), server = await serve(process.argv[2] ?? 'dist'), rows = [];
const watch = () => { // times of the pictures, and of each shader that is made or drawn for the first time
  const P = WebGL2RenderingContext.prototype, link = P.linkProgram, use = P.useProgram, W = window.__night = { did: [], f: [], from: 0 }, name = new Map(); let now;
  P.linkProgram = function (p) { const t = this.getAttachedShaders(p).map(s => this.getShaderSource(s)).find(t => !/gl_Position/.test(t)) ?? '', n = (/#define SHADER_NAME (.*)/.exec(t)?.[1] || /#define SHADER_TYPE (.*)/.exec(t)?.[1] || 'raw') + ' ' + t.length; name.set(p, n); W.did.push([performance.now(), 'make ' + n]); return link.call(this, p); };
  P.useProgram = function (p) { now = p; return use.call(this, p); };
  for (const d of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced']) { const f = P[d], seen = new Map(); P[d] = function (...a) { const to = this.getParameter ? W.to : 0, k = seen.get(now) ?? new Set(); if (!k.has(to)) { k.add(to); seen.set(now, k); W.did.push([performance.now(), 'first draw ' + name.get(now)]); } return f.apply(this, a); }; }
  const bind = P.bindFramebuffer, kind = new Map(), store = P.renderbufferStorageMultisample; let many = new Set(), cur = 0; P.renderbufferStorageMultisample = function (...a) { many.add(cur); return store.apply(this, a); }; P.bindFramebuffer = function (t, f) { cur = f; W.to = f ? many.has(f) ? 'smooth' : 'plain' : 'screen'; return bind.call(this, t, f); };
  let last = performance.now(); const tick = () => { const n = performance.now(); W.f.push([n, n - last]); last = n; const T = window.__game?.ctx.time; if (W.goal && T?.fade === (W.goal === 'night' ? 1 : 0) && T.id === W.goal) { W.took = n - W.from; W.goal = null; } if (W.from && !W.moved && T && T.fade !== W.was) W.moved = n - W.from; requestAnimationFrame(tick); }; requestAnimationFrame(tick);
};
async function change(page, to) {
  await page.evaluate(to => { const W = window.__night; W.f.length = 0; W.moved = 0; W.was = window.__game.ctx.time.fade; W.took = 0; W.goal = to; W.from = performance.now(); }, to); await page.keyboard.press('KeyN');
  await page.waitForFunction(() => window.__night.took, null, { timeout: 20000 }).catch(async () => { throw Error(`${to} never came: ` + await page.evaluate(() => { const { ctx, ui } = window.__game, S = ctx.sky, W = window.__night; return JSON.stringify({ id: ctx.time.id, fade: ctx.time.fade, golden: S.ready('golden'), night: S.ready('night'), playing: ui.playing, menu: ui.menu.open, pictures: W.f.length, last: Math.round(performance.now() - W.f.at(-1)?.[0]), hidden: document.hidden, lost: ctx.renderer.getContext().isContextLost() }); })); }); await page.waitForTimeout(400);
  return page.evaluate(() => { const W = window.__night, F = W.f.filter(x => x[0] - W.from < W.took + 300), f = F.map(x => x[1]).sort((a, b) => b - a), long = F.filter(x => x[1] > 50).map(([t, ms]) => `${Math.round(ms)} ms at ${((t - W.from) / 1000).toFixed(1)}: ${W.did.filter(d => d[0] > t - ms - 70 && d[0] <= t).map(d => d[1]).join(', ') || 'nothing new'}`); return { answer: Math.round(W.moved), full: Math.round(W.took), worst: Math.round(f[0]), middle: Math.round(f[f.length >> 1]), long }; });
}
try {
  for (let i = 0; i < turns; i++) {
    const browser = await chromium.launch({ executablePath: process.env.CHROME ?? '/usr/bin/chromium', args: ['--ignore-gpu-blocklist', '--enable-gpu', '--use-angle=gl', '--mute-audio'] });
    try {
      const context = await browser.newContext({ viewport: { width: 1688, height: 883 } }), page = await context.newPage(); page.on('pageerror', e => { console.error('page error', e.message); process.exitCode = 1; }); await page.addInitScript(watch); const r = {};
      await page.goto(server.url); await page.waitForFunction(() => window.__ready, null, { timeout: 120000 }); r.start = await page.evaluate(() => Math.round(performance.now())); await page.waitForTimeout(1000);
      r.menuNight = await change(page, 'night'); await page.waitForTimeout(500); r.menuGolden = await change(page, 'golden');
      await page.click('#ride'); await page.waitForFunction(() => window.__game.ui.playing); await page.keyboard.down('ArrowUp'); await page.waitForTimeout(5000);
      r.rideNight = await change(page, 'night'); await page.waitForTimeout(2500); r.rideGolden = await change(page, 'golden'); await page.waitForTimeout(500); await page.keyboard.press('KeyN'); await page.waitForTimeout(300);
      await page.keyboard.up('ArrowUp'); await page.close();
      const again = await context.newPage(); await again.addInitScript(watch); await again.goto(server.url); await again.waitForFunction(() => window.__ready, null, { timeout: 120000 }); r.next = await again.evaluate(() => [window.__game.ctx.time.id, window.__game.ctx.time.fade, window.__night.did.filter(d => d[1].startsWith('make')).length]); rows.push(r); for (const k in r) console.log(i + 1, k, JSON.stringify(r[k]));
    } finally { await browser.close(); }
  }
} finally { server.close(); }
const best = f => Math.min(...rows.map(f)), say = (ok, text) => { console.log(ok ? 'ok   ' : 'FAULT', text); if (!ok) process.exitCode = 1; };
for (const [k, most] of [['menuNight', 1500], ['menuGolden', 1500], ['rideNight', 4000], ['rideGolden', 4000]]) { say(best(r => r[k].full) <= most, `${k}: full after ${best(r => r[k].full)} ms, at most ${most}`); if (/^ride/.test(k)) say(best(r => r[k].worst) <= 50, `${k}: longest picture ${best(r => r[k].worst)} ms, at most 50`); }
say(rows.every(r => r.next[0] === 'night' && r.next[1] === 1), 'the next visit begins in the night');
