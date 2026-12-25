// Plays the sound of the game faster than real time and saves 20 s files: node src/audio/dev/render.mjs [--out=shots/lead/r5/sound] [--only=idle,pull]
import { mkdirSync, writeFileSync } from 'node:fs';
import { open, base, args } from '../../../tools/browser.mjs';
const out = args.out ?? 'shots/lead/r5/sound', only = args.only?.split(',') ?? ['idle', 'pull', 'steady45', 'street', 'engine_pull', 'engine_idle', 'engine_steady45']; mkdirSync(out, { recursive: true });
const { browser, page, errors } = await open({ w: 200, h: 200 });
try { await page.goto(base + '/src/models/dev/bike.html');
  for (const name of only) {
    const r = await page.evaluate(async ([name, file]) => {
      const { createMix } = await import(file), { B, rpmOf, pull } = await import('/src/ride/handling.js'), S = 20, R = 44100, c = new OfflineAudioContext(2, R * S, R), alone = name.startsWith('engine_'), what = name.replace('engine_', ''), m = await createMix(c); await m.ready; m.setMaster(1, 0); if (!alone) m.zone('city', 0);
      const dt = 1 / 60; let v = what === 'steady45' ? 12.5 : what === 'street' ? 7 : 0, g = what === 'steady45' ? 4 : what === 'street' ? 2 : 1, clutch = 0, rpm = 1500;
      for (let t = 0; t < S - 0.05; t += dt) {
        const go = what === 'pull' ? (t < 3 ? 0 : t < 15 ? 1 : 0) : what === 'idle' ? 0 : what === 'street' ? 0.3 + 0.25 * Math.sin(t * 0.8) : 0.36;
        if (what === 'pull') { v = Math.max(0, v + (go && !clutch ? pull(v, g) - 0.06 - 0.0016 * v * v : go ? -0.2 : t > 15 ? -1.7 : 0) * dt); } else if (what === 'street') v = 7 + 1.4 * Math.sin(t * 0.5);
        clutch = Math.max(0, clutch - dt); if (!clutch) { if (go && v > B.shift[g] && g < 4) { g++; clutch = B.shiftTime; m.shift(t); } else if (g > 1 && v < B.shift[g - 1] * 0.74) { g--; clutch = B.shiftTime * 0.6; m.shift(t); } }
        const want = clutch ? rpmOf(g, v) * 0.82 : Math.max(rpmOf(g, v), 1500 + 2900 * go * Math.min(1, Math.max(0, 1 - v / 3.5))); rpm += (Math.min(want, 9500) - rpm) * (1 - Math.exp(-13 * dt));
        m.update({ rpm, throttle: go, speed: alone ? Math.min(v, 3.7) : v, gear: g, altitude01: 0, deck: what === 'street' && t > 8 && t < 14 ? 1 : 0, left: what === 'street' && t > 14 ? 1 : 0, shops: alone ? 0 : what === 'idle' || what === 'street' ? 0.8 : 0.25 }, t);
      }
      if (what === 'pull' && !alone) { m.horn(true, 17.2); m.horn(false, 17.6); }
      const t0 = performance.now(), b = await c.startRendering(), ms = performance.now() - t0, L = b.getChannelData(0), Q = b.getChannelData(1), i = new Int16Array(L.length * 2); let peak = 0, sum = 0;
      for (let k = 0; k < L.length; k++) for (const [n, x] of [[0, L[k]], [1, Q[k]]]) { peak = Math.max(peak, Math.abs(x)); sum += x * x; i[k * 2 + n] = Math.max(-1, Math.min(1, x)) * 32767; }
      let s = ''; const u = new Uint8Array(i.buffer); for (let k = 0; k < u.length; k += 8192) s += String.fromCharCode(...u.subarray(k, k + 8192)); return { peak, rms: Math.sqrt(sum / L.length / 2), cost: ms / S / 60, d: btoa(s) };
    }, [name, '/src/audio/mix.js']);
    const d = Buffer.from(r.d, 'base64'), h = Buffer.alloc(44); h.write('RIFF', 0); h.writeUInt32LE(36 + d.length, 4); h.write('WAVEfmt ', 8); h.writeUInt32LE(16, 16); h.writeUInt16LE(1, 20); h.writeUInt16LE(2, 22); h.writeUInt32LE(44100, 24); h.writeUInt32LE(176400, 28); h.writeUInt16LE(4, 32); h.writeUInt16LE(16, 34); h.write('data', 36); h.writeUInt32LE(d.length, 40);
    writeFileSync(`${out}/${name}.wav`, Buffer.concat([h, d])); console.log(name, 'peak', r.peak.toFixed(2), 'mean', (20 * Math.log10(r.rms)).toFixed(1), 'dB, all sound work', r.cost.toFixed(2), 'ms for a 60th of a second');
  } } finally { console.log('page errors', errors.length, errors.slice(0, 3)); await browser.close(); }
