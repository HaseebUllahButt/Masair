// Is the echo of the box really heard? Renders the game's own sound in the open and in the box, and measures what is left just after the
// horn stops. Then a ride at 12 m/s through the 24.5 m box, with the box told 10 times a second as in the game.   pq cpu node src/landmarks/underpass/dev/echo.mjs
import { open, base, args } from '../../../../tools/browser.mjs';
const { browser, page, errors } = await open({ w: 200, h: 200 });
try { await page.goto(base + '/src/models/dev/bike.html');
  const r = await page.evaluate(async () => {
    const { createMix } = await import('/src/audio/mix.js'), R = 44100, out = {}, dB = x => +(20 * Math.log10(Math.max(x, 1e-6))).toFixed(1);
    const run = async (S, state, horn) => { let seed = 7; Math.random = () => (seed = (seed * 16807) % 2147483647) / 2147483647; const c = new OfflineAudioContext(2, R * S, R), m = await createMix(c); await m.ready; m.setMaster(1, 0); if (horn) { m.horn(true, horn[0]); m.horn(false, horn[1]); } for (let t = 0; t < S - 0.05; t += 1 / 60) m.update({ altitude01: 0, deck: 0, left: 0, right: 0, shops: 0, inTunnel: false, ...state(t) }, t); const b = await c.startRendering(), L = b.getChannelData(0); return (a, z) => { let s = 0; for (let i = Math.round(a * R); i < z * R; i++) s += L[i] * L[i]; return Math.sqrt(s / ((z - a) * R)); }; };
    for (const box of [false, true]) { const f = await run(5, () => ({ rpm: 1500, throttle: 0, speed: 0, gear: 1, engineOff: true, inTunnel: box }), [2, 2.6]); out[box ? 'box' : 'open'] = { horn: dB(f(2.2, 2.6)), after: dB(f(2.72, 3.0)), later: dB(f(3.0, 3.3)) }; }
    const ride = on => run(8, t => ({ rpm: 5200, throttle: 0.35, speed: 12, gear: 4, inTunnel: on && Math.floor(t * 10) / 10 >= 3 && Math.floor(t * 10) / 10 < 5.04 })), a = await ride(true), b = await ride(false); out.ride = {}; for (const [k, p, q] of [['before', 2, 2.9], ['first half second', 3, 3.5], ['inside', 3.6, 5], ['one second after', 6, 7]]) out.ride[k] = [dB(a(p, q)), dB(b(p, q))]; return out;
  });
  console.log('horn, in the open:', JSON.stringify(r.open), '\nhorn, in the box: ', JSON.stringify(r.box)); for (const [k, v] of Object.entries(r.ride)) console.log('engine', k.padEnd(18), 'with the box', v[0], 'dB, without', v[1], 'dB'); console.log('page errors', errors.length);
} finally { await browser.close(); }
