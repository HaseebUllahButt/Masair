// The engine of a Honda CD 70: one small cylinder of 72 cc that fires once in two turns of the crank.
// Each stroke rings the same short pipe and a small silencer, but no two strokes are quite alike. On top come
// the ticking valves, the breath of the carburettor and the whirr of the chain. Tuned against recordings of
// real CD 70s, see docs/BIKE.md. Idle is 1500 a minute, the top is 9500.
const IDLE = 1500, TOP = 9500;

class BikeEngine extends AudioWorkletProcessor {
  static get parameterDescriptors() {
    const p = (name, defaultValue, minValue, maxValue) => ({ name, defaultValue, minValue, maxValue, automationRate: 'k-rate' });
    return [p('rpm', IDLE, 900, TOP), p('throttle', 0, 0, 1), p('load', 0, 0, 1), p('shift', 0, 0, 1), p('chain', 0, 0, 1)];
  }

  constructor() {
    super();
    this.seed = 0x19fe380a;
    this.rpm = IDLE;
    this.throttle = this.load = this.shift = this.chain = 0;
    this.phase = this.head = this.links = this.wander = 0;
    this.interval = 1;
    this.ticked = false;
    this.pipe = new Float32Array(2 ** Math.ceil(Math.log2(0.08 * sampleRate)));
    this.suction = this.breath = this.breathSlow = this.whirr = this.whirrSlow = 0;
    this.previousPressure = this.highPass = this.popCooldown = 0;
    this.dc = Math.exp(-2 * Math.PI * 38 / sampleRate);
    this.smooth = 1 - Math.exp(-1 / (0.009 * sampleRate));
    this.fast = 1 - Math.exp(-2 * Math.PI * 2300 / sampleRate);
    this.slow = 1 - Math.exp(-2 * Math.PI * 760 / sampleRate);
    // [pitch, strength, how long it rings]: a dry putt, not a deep thump
    this.putt = this.response(0.060, [[74, 0.50, 0.012], [132, 1.0, 0.012], [214, 0.46, 0.009], [338, 0.24, 0.006]], 0.0016);
    this.bark = this.response(0.034, [[262, 0.80, 0.0070], [392, 0.40, 0.0052], [930, 0.42, 0.0040], [1460, 0.34, 0.0030]], 0.0003);
    this.tick = this.response(0.012, [[1180, 0.60, 0.0030], [2350, 0.50, 0.0020], [3600, 0.20, 0.0012]], 0.0001);
    this.pop = this.response(0.040, [[150, 0.6, 0.009], [410, 0.4, 0.006], [1150, 0.3, 0.003]], 0.0005);
  }

  random() {
    this.seed = (Math.imul(this.seed, 1664525) + 1013904223) >>> 0;
    return this.seed / 4294967296;
  }

  response(duration, modes, attack) {
    return Float32Array.from({ length: Math.ceil(duration * sampleRate) }, (_, i) => {
      const t = i / sampleRate, end = Math.min(1, (duration - t) / 0.006);
      return (1 - Math.exp(-t / attack)) * end * modes.reduce((sum, [hz, gain, ring]) => sum + gain * Math.exp(-t / ring) * Math.sin(2 * Math.PI * hz * t), 0);
    });
  }

  strike(response, gain) {
    const mask = this.pipe.length - 1;
    for (let i = 0; i < response.length; i++) this.pipe[(this.head + i) & mask] += response[i] * gain;
  }

  fire() {
    const rev = (this.rpm - IDLE) / (TOP - IDLE), cut = 1 - 0.72 * this.shift, on = this.throttle * cut;
    // at idle the strokes come a little unevenly, in slow waves; with revs they fall into line
    this.wander += (this.random() * 2 - 1 - this.wander) * 0.35;
    const loose = (1 - rev) ** 3 * (1 - 0.7 * on);
    const pressure = 1 + (0.16 * loose + 0.05) * (this.random() * 2 - 1) + 0.16 * loose * this.wander;
    this.interval = 1 + (this.random() * 2 - 1) * (0.006 + 0.03 * loose) + 0.05 * loose * this.wander;
    this.strike(this.putt, pressure * (0.60 + 0.12 * on - 0.32 * rev) * (0.70 + 0.30 * Math.min(1, on * 4 + (1 - rev) ** 4)));
    this.strike(this.bark, pressure * (0.13 + 0.72 * on + 0.16 * this.load + 0.12 * rev));
    this.strike(this.tick, (0.17 + 0.09 * rev) * (0.8 + 0.4 * this.random()));
    this.ticked = false;
    if (this.popCooldown > 0 || this.rpm < 4200 || this.throttle > 0.05) return;
    if (this.random() < 0.012 * rev) { this.strike(this.pop, 0.16 + this.random() * 0.16); this.popCooldown = sampleRate * (0.2 + this.random() * 0.5); }
  }

  process(inputs, outputs, parameters) {
    const out = outputs[0][0], rpm = parameters.rpm[0], throttle = parameters.throttle[0], load = parameters.load[0], shift = parameters.shift[0], chain = parameters.chain[0];
    const level = 1 - 0.22 * Math.max(0, (this.rpm - IDLE) / (TOP - IDLE)) ** 2;
    for (let i = 0; i < out.length; i++) {
      this.rpm += (rpm - this.rpm) * this.smooth;
      this.throttle += (throttle - this.throttle) * this.smooth;
      this.load += (load - this.load) * this.smooth;
      this.shift += (shift - this.shift) * this.smooth;
      this.chain += (chain - this.chain) * this.smooth;
      this.phase += this.rpm * (1 + 0.05 * this.shift) / (120 * sampleRate);
      this.popCooldown--;
      if (this.phase >= this.interval) { this.phase -= this.interval; this.fire(); }
      // the second valve closes a little before the next stroke
      if (!this.ticked && this.phase > 0.58) { this.ticked = true; this.strike(this.tick, (0.12 + 0.07 * this.throttle) * (0.8 + 0.4 * this.random())); }

      const noise = this.random() * 2 - 1, opening = Math.max(0, 1 - Math.abs(this.phase / this.interval - 0.56) * 3.45);
      this.suction += (opening * opening - this.suction) * this.fast;
      this.breath += (noise - this.breath) * this.fast;
      this.breathSlow += (this.breath - this.breathSlow) * this.slow;
      const hiss = this.breath - this.breathSlow, intake = hiss * (0.10 + 0.90 * this.suction) * (0.04 + 0.95 * this.throttle * (1 - 0.8 * this.shift));
      // the chain: a soft whirr that beats with its links, 490 a second at 74 km/h
      this.links += this.chain * 530 / sampleRate; if (this.links >= 1) this.links -= 1;
      const whirr = hiss * this.chain * (0.09 + 0.16 * Math.max(0, Math.sin(2 * Math.PI * this.links)));

      const pressure = this.pipe[this.head] + intake + whirr;
      this.pipe[this.head] = 0;
      this.head = (this.head + 1) & (this.pipe.length - 1);
      this.highPass = this.dc * (this.highPass + pressure - this.previousPressure);
      this.previousPressure = pressure;
      out[i] = this.highPass * level / (1 + 0.65 * Math.abs(this.highPass));
    }
    return true;
  }
}

registerProcessor('pindi-bike-engine', BikeEngine);
