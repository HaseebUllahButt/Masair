// One real start: when does the sound begin, does it stop in the pause and in a hidden tab, does it live after a fall?
//   node src/audio/dev/start.mjs            keys on a computer
//   node src/audio/dev/start.mjs --blocked  touch on a phone, and the sound files do not load
import { open, base, args } from '../../../tools/browser.mjs';
const bad = [], say = (ok, t) => { console.log(ok ? '  ok ' : 'FAULT', t); if (!ok) bad.push(t); }, { browser, page, errors } = await open(args.blocked ? { w: 844, h: 390, mobile: true } : { w: 1000, h: 560 });
await page.addInitScript(() => { const A = window.AudioContext, join = AudioNode.prototype.connect; window.__sound = []; window.AudioContext = class extends A { constructor(...a) { super(...a); this.ear = this.createAnalyser(); this.ear.fftSize = 8192; join.call(this.ear, super.destination); window.__sound.push(this); } }; AudioNode.prototype.connect = function (to, ...r) { return join.call(this, to instanceof AudioDestinationNode && this !== this.context.ear && this.context.ear ? this.context.ear : to, ...r); }; });
if (args.blocked) await page.route('**/audio/s*.*', r => (/strokes\.bin|street\.mp3/.test(r.request().url()) ? r.abort() : r.continue()));
const hear = async (wait = 0) => { await page.waitForTimeout(wait); return page.evaluate(async () => { const c = window.__sound.at(-1); if (!c) return { state: 'none', level: 0 }; const x = new Float32Array(8192); let m = 0; for (let i = 0; i < 5; i++) { c.ear.getFloatTimeDomainData(x); m = Math.max(m, Math.sqrt(x.reduce((s, v) => s + v * v, 0) / 8192)); await new Promise(r => setTimeout(r, 90)); } return { state: c.state, level: c.state === 'running' ? +m.toFixed(4) : 0, count: window.__sound.length }; }); }, T = s => JSON.stringify(s);
try { await page.goto(`${base}/?report=1&q=low`, { timeout: 60000 }); await page.waitForFunction(() => /Ride/.test(document.getElementById('ride')?.innerText ?? '') && document.getElementById('ride').offsetParent, null, { timeout: 120000, polling: 300 });
  let s = await hear(); say(s.level === 0, `before the first touch: silent ${T(s)}`);
  if (args.blocked) await page.tap('#ride'); else await page.click('#ride'); s = await hear(6000); say(s.state === 'running' && s.level > 0.002, `after Ride: ${T(s)}`);
  if (args.blocked) { s = await hear(4000); say(s.level > 0.002, `without the files the wind and the city still sound: ${T(s)}`); say(await page.evaluate(() => !/error|wrong/i.test(document.body.innerText)), 'no error on the screen'); }
  else { await page.keyboard.down('ArrowUp'); s = await hear(5000); say(s.level > 0.01, `riding: ${T(s)}`); await page.keyboard.up('ArrowUp');
    await page.keyboard.press('Escape'); s = await hear(1200); say(s.state === 'suspended', `pause: ${T(s)}`);
    await page.click('#resume'); s = await hear(4500); say(s.state === 'running' && s.level > 0.002, `ride on: ${T(s)}`);
    await page.evaluate(() => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => true }); document.dispatchEvent(new Event('visibilitychange')); }); s = await hear(1200); say(s.state === 'suspended', `hidden tab: ${T(s)}`);
    await page.evaluate(() => { delete document.hidden; document.dispatchEvent(new Event('visibilitychange')); }); await page.click('#resume'); s = await hear(4500); say(s.state === 'running' && s.level > 0.002, `back again: ${T(s)}`);
    await page.keyboard.down('ArrowUp'); await page.waitForTimeout(3000); await page.keyboard.up('ArrowUp');
    const fell = await page.evaluate(async () => { const { ride: r, THREE: { Vector3: V } } = window.__game, c = r.crash, n = c.count.fall; c.begin({ kind: 'road', n: new V(0, 1, 0), vn: 0, vt: r.v, t: new V(), side: 1, front: 0, part: 'front', at: r.pos.clone() }); await new Promise(ok => setTimeout(ok, 900)); return c.count.fall - n; });
    s = await hear(); say(s.state === 'running' && s.level > 0.001, `in the fall: ${T(s)}`); s = await hear(6000); say(fell > 0 && s.state === 'running' && s.level > 0.002, `after ${fell} fall: ${T(s)}`); }
} catch (e) { say(false, 'stopped: ' + e.message.split('\n')[0]); }
const real = errors.filter(e => !/Failed to load resource|ERR_FAILED/.test(String(e))); say(!real.length, `page errors ${real.length} ${real.slice(0, 2)}`); await browser.close(); console.log(bad.length ? 'FAULTS ' + bad.length : 'no faults'); process.exitCode = bad.length ? 1 : 0;
