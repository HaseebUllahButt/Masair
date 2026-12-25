// The engine of the CD 70, played stroke by stroke from real recordings (public/audio/strokes.bin, made by tools/audio/strokes.py).
// One bang for each two turns. At the speed of the recording this gives the recording back; at other speeds only the gap between
// the bangs changes, so the pipe keeps its own tone. Every stroke is another real one, with its own strength and its own small delay.
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

export function unpack(buffer) {
  const size = new DataView(buffer).getUint32(0, true), head = JSON.parse(String.fromCharCode(...new Uint8Array(buffer, 4, size))), bytes = new Uint8Array(buffer, 4 + size), law = new Float32Array(256), banks = {};
  for (let i = 0; i < 256; i++) { const u = (i - 128) / 127; law[i] = Math.sign(u) * (256 ** Math.min(1, Math.abs(u)) - 1) / 255; }
  for (const b of head.banks) {
    const data = new Float32Array(b.size + 8); for (let i = 0; i < b.size; i++) data[i + 1] = law[bytes[b.at + i]] * b.peak;
    banks[b.name] = { data, marks: b.marks, count: b.marks.length - 1, at: 0, left: 0, middle: head.rate * (b.marks.length - 1) / (b.marks.at(-1) - b.marks[0]) };
  }
  return { rate: head.rate, banks };
}

export class Strokes {
  constructor(sampleRate, seed = 7) {
    this.sr = sampleRate; this.seed = seed; this.phase = 0.6; this.gap = 1; this.sway = 0; this.voices = []; this.free = []; this.level = 0; this.pop = 0; this.was = 0; this.cut = 0; this.shifted = 0;
    this.click = this.crack = this.air = this.air2 = this.whirPhase = this.a = this.b = this.c = 0; this.begins = [];
  }
  load(bank) { this.rate = bank.rate; this.banks = bank.banks; }
  random() { this.seed = (Math.imul(this.seed, 1664525) + 1013904223) >>> 0; return this.seed / 4294967296; }
  bell() { return this.random() + this.random() + this.random() + this.random() - 2; } // about -1..1, mostly near 0 (spread 0.58)

  // the next stroke of a bank: go on in the order of the recording, now and then jump to a place with nearly the same engine speed
  next(bank, f) {
    if (bank.left-- <= 0 || bank.at >= bank.count) {
      let best = 1e9;
      for (let i = 0; i < 4; i++) { const k = Math.floor(this.random() * bank.count), miss = Math.abs(Math.log(this.rate / (bank.marks[k + 1] - bank.marks[k]) / f)) + this.random() * 0.04; if (miss < best) { best = miss; bank.at = k; } }
      bank.left = 5 + Math.floor(this.random() * 9);
    }
    return bank.at++;
  }

  play(name, f, volume, late, wait) {
    if (volume < 0.01) return;
    const bank = this.banks[name], k = this.next(bank, f), from = bank.marks[k], own = bank.marks[k + 1] - from, home = this.rate / own;
    const pitch = Math.min(1.15, Math.max(0.87, (f / home) ** 0.28)), step = this.rate / this.sr * pitch, gap = this.sr / f, whole = own / step, rise = Math.min(gap, whole) * 0.11;
    const hold = Math.min(whole, gap * 1.75), fall = whole <= gap * 1.06 ? rise : rise + (hold - gap) * 0.75; // a longer stroke dies away under the next one
    const v = this.free.pop() ?? {}; v.data = bank.data; v.pos = Math.max(1, from + 1 - rise * step + late * step); v.step = step; v.age = late; v.rise = rise; v.fade = hold + rise - fall; v.fall = fall; v.end = hold + rise;
    v.wait = wait; v.volume = volume / Math.sqrt(Math.max(1, hold / gap) ** 0.8); this.voices.push(v);
  }

  fire(f, throttle, late, wait) {
    const idle = 1 - smooth(12.6, 16.5, f), pull = smooth(0.08, 0.55, throttle) * (1 - idle) * smooth(13, 21, f), high = smooth(33, 47, f), slow = (1 - smooth(16, 20, f)) * (1 - idle);
    // strong and weak bangs: a cold idle swings more than a pulling engine
    let strength = 1 + this.bell() * (0.07 + 0.05 * idle + 0.03 * (1 - pull) * (1 - idle));
    if (idle > 0.5 && this.random() < 0.035) strength *= 0.62; // now and then one that hardly burns
    if (this.pop > 0) { this.pop -= 1 / f; if (this.random() < 0.10) { strength *= 1.45; this.crack = 1; } else if (this.random() < 0.2) strength *= 0.6; }
    const body = 0.52 + 0.30 * throttle + 0.18 * smooth(20, 62, f), soft = Math.sqrt(1 - pull), hard = Math.sqrt(pull), S = strength * body;
    this.play('idle', f, S * Math.sqrt(idle) * 1.05, late, wait);
    this.play('slow', f, S * soft * Math.sqrt(slow), late, wait);
    this.play('light', f, S * soft * Math.sqrt(Math.max(0, 1 - idle - slow)), late, wait);
    this.play('pull', f, S * hard * Math.sqrt(1 - high), late, wait);
    this.play('high', f, S * hard * Math.sqrt(high), late, wait);
    // time from one bang to the next: a slow sway and a small chance error
    this.sway = this.sway * 0.86 + this.bell() * (0.004 + 0.016 * idle); this.gap = 1 + this.sway + this.bell() * (0.004 + 0.012 * idle);
  }

  // rpm, throttle 0..1, pace 0..1 of the bike's top speed, gate 0..1 (1 = clutch in for a gear change)
  render(out, rpm, throttle, pace, gate) {
    if (!this.banks) return out.fill(0);
    const f = Math.max(9, rpm / 120), { voices } = this, n = out.length;
    if (this.was > 0.35 && throttle < 0.12 && f > 28) { this.pop = 0.9; this.was = 0; } else this.was = Math.max(throttle, this.was * (1 - n / this.sr * 3));
    if (gate > 0.5 && !this.shifted) { this.shifted = 1; this.click = 1; } else if (gate < 0.1) this.shifted = 0;
    const power = throttle * (1 - gate), tone = 1 - Math.exp(-6.283 * 900 / this.sr), tooth = 14 * rpm / 60 / 3.1 / this.sr; // teeth of the chain a second
    // 1. the bangs that begin in this block
    const step = f / this.sr, begins = this.begins; let phase = this.phase, at = 0, count = 0; begins.length = 0;
    for (;;) { const i = Math.max(at, Math.ceil((this.gap - phase) / step) + at - 1); if (i >= n) { phase += (n - at) * step; break; } phase += (i + 1 - at) * step - this.gap; at = i + 1; begins.push(i); this.fire(f, power, Math.min(1, Math.max(0, phase / step)), i); if (++count > 3) break; }
    // 2. the strokes that sound now
    out.fill(0);
    for (let k = voices.length - 1; k >= 0; k--) {
      const v = voices[k], d = v.data, { step: go, rise, fade, fall, volume } = v, to = Math.min(n, v.wait + Math.ceil(v.end - v.age)); let pos = v.pos, age = v.age;
      for (let i = v.wait; i < to; i++) {
        const j = pos | 0, t = pos - j, p = d[j - 1], q = d[j], r = d[j + 1], s = d[j + 2]; let e = volume;
        if (age < rise) { const u = age / rise; e *= u * u * (3 - 2 * u); } else if (age > fade) { const u = Math.max(0, 1 - (age - fade) / fall); e *= u * u * (3 - 2 * u); }
        out[i] += e * (q + 0.5 * t * (r - p + t * (2 * p - 5 * q + 4 * r - s + t * (3 * (q - r) + s - p)))); pos += go; age++;
      }
      if (age >= v.end) { voices[k] = voices[voices.length - 1]; voices.pop(); this.free.push(v); } else { v.pos = pos; v.age = age; v.wait = 0; }
    }
    // 3. what lies round them: the clutch, air, chain, gear pedal
    let { cut, air, air2, whirPhase: whir, level, seed } = this, b = 0, turn = this.phase, next = begins[0] ?? -1; const breath = 0.05 + 0.34 * power, chain = 0.035 * pace;
    for (let i = 0; i < n; i++) {
      turn += step; if (i === next) { turn = 0; next = begins[++b] ?? -1; }
      cut += (gate - cut) * 0.004; // the clutch takes the push away, not the turning
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; const noise = seed / 2147483648 - 1; air += (noise - air) * tone; air2 += (air - air2) * 0.03;
      const u = turn < 1 ? 4 * turn * (1 - turn) : 0; whir += tooth; if (whir >= 1) whir -= 1; const link = 1 - whir; // air into the carburettor between the bangs; the teeth of the chain
      let y = out[i] * (1 - 0.55 * cut) + (air - air2) * u * u * breath + (noise - air) * link * link * chain;
      if (this.click > 0.0005) { const w = 6.283 / this.sr, k = this.click; this.a += w * 185; this.b += w * 2350; this.c += w * 3720; y += k * (Math.sin(this.a) * 0.55 + (Math.sin(this.b) * 0.22 + Math.sin(this.c) * 0.12 + noise * 0.10) * k * k); this.click *= 1 - 95 / this.sr; }
      if (this.crack > 0.001) { y += (noise - air * 0.5) * this.crack * 0.5; this.crack *= 1 - 260 / this.sr; }
      level += (1 - level) * 0.0002; out[i] = y * 0.17 * level;
    }
    Object.assign(this, { phase, cut, air, air2, whirPhase: whir, level, seed });
  }
}

if (typeof AudioWorkletProcessor !== 'undefined') registerProcessor('pindi-strokes', class extends AudioWorkletProcessor {
  static get parameterDescriptors() { return [['rpm', 1400, 900, 9500], ['throttle', 0, 0, 1], ['pace', 0, 0, 1], ['shift', 0, 0, 1]].map(([name, defaultValue, minValue, maxValue]) => ({ name, defaultValue, minValue, maxValue, automationRate: 'k-rate' })); }
  constructor() { super(); this.engine = new Strokes(sampleRate); this.port.onmessage = e => { this.engine.load(unpack(e.data)); }; }
  process(_, [[out]], p) { this.engine.render(out, p.rpm[0], p.throttle[0], p.pace[0], p.shift[0]); return true; }
});
