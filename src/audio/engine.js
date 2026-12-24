// One exhaust stroke per two crank revolutions. Each stroke excites the same
// pipe resonances, but its timing and pressure vary from cycle to cycle.
class BikeEngine extends AudioWorkletProcessor {
  static get parameterDescriptors() {
    return [
      { name: 'rpm', defaultValue: 1200, minValue: 1200, maxValue: 9000, automationRate: 'k-rate' },
      { name: 'throttle', defaultValue: 0, minValue: 0, maxValue: 1, automationRate: 'k-rate' },
      { name: 'load', defaultValue: 0, minValue: 0, maxValue: 1, automationRate: 'k-rate' },
      { name: 'shift', defaultValue: 0, minValue: 0, maxValue: 1, automationRate: 'k-rate' },
    ];
  }

  constructor() {
    super();
    this.seed = 0x19fe380a;
    this.rpm = 1200;
    this.throttle = 0;
    this.load = 0;
    this.shift = 0;
    this.phase = 0;
    this.interval = 1;
    this.head = 0;
    this.pipe = new Float32Array(2 ** Math.ceil(Math.log2(0.073 * sampleRate)));
    this.suction = 0;
    this.breath = 0;
    this.breathSlow = 0;
    this.previousPressure = 0;
    this.highPass = 0;
    this.popCooldown = 0;
    this.dc = Math.exp(-2 * Math.PI * 32 / sampleRate);
    this.smooth = 1 - Math.exp(-1 / (0.009 * sampleRate));
    this.fast = 1 - Math.exp(-2 * Math.PI * 1900 / sampleRate);
    this.slow = 1 - Math.exp(-2 * Math.PI * 510 / sampleRate);
    this.exhaust = this.response(0.072, [
      [80, 1.0, 0.017], [145, 0.45, 0.013], [284, 0.24, 0.009],
    ], 0.0023);
    this.pressure = this.response(0.030, [
      [213, 0.36, 0.006], [410, 0.32, 0.0055], [706, 0.15, 0.004],
    ], 0.00085);
    this.pop = this.response(0.048, [
      [115, 0.76, 0.010], [325, 0.36, 0.007], [1080, 0.30, 0.0035],
    ], 0.00045);
    for (let i = 0, color = 0; i < this.pop.length; i++) {
      const t = i / sampleRate;
      color += 0.23 * (this.random() * 2 - 1 - color);
      this.pop[i] += color * 1.16 * (1 - Math.exp(-t * 4800)) * Math.exp(-t * 390);
    }
  }

  random() {
    this.seed = (Math.imul(this.seed, 1664525) + 1013904223) >>> 0;
    return this.seed / 4294967296;
  }

  response(duration, modes, attack) {
    return Float32Array.from({ length: Math.ceil(duration * sampleRate) }, (_, i) => {
      const t = i / sampleRate;
      const end = Math.min(1, (duration - t) / 0.006);
      const resonances = modes.reduce((sum, [hz, gain, decay]) =>
        sum + gain * Math.exp(-t / decay) * Math.sin(2 * Math.PI * hz * t), 0);
      return (1 - Math.exp(-t / attack)) * end * resonances;
    });
  }

  strike(response, gain) {
    const mask = this.pipe.length - 1;
    for (let i = 0; i < response.length; i++) this.pipe[(this.head + i) & mask] += response[i] * gain;
  }

  fire() {
    const rev = (this.rpm - 1200) / 7800;
    const jitter = 0.009 + 0.038 * (1 - rev) * (1 - this.throttle * 0.55);
    const pressure = 0.91 + 0.18 * this.random();
    this.interval = 1 + (this.random() * 2 - 1) * jitter;
    this.strike(this.exhaust, pressure * (0.50 + 0.32 * this.throttle - 0.04 * rev));
    this.strike(this.pressure, pressure * (0.14 + this.throttle * 0.56 + this.load * 0.16));

    if (this.popCooldown > 0 || this.rpm < 2650 || this.throttle > 0.09) return;
    const chance = (0.003 + 0.027 * rev) * (1 - this.throttle / 0.09);
    if (this.random() < chance) {
      this.strike(this.pop, 0.38 + this.random() * 0.40);
      this.popCooldown = sampleRate * (0.065 + this.random() * 0.15);
    }
  }

  process(inputs, outputs, parameters) {
    const out = outputs[0][0];
    const rpm = parameters.rpm[0];
    const throttle = parameters.throttle[0];
    const load = parameters.load[0];
    const shift = parameters.shift[0];
    // Compensate for the exhaust pulses stacking up near the pipe's main resonance.
    const pipeLevel = 1 - 0.20 * ((this.rpm - 1200) / 7800) ** 6;
    for (let i = 0; i < out.length; i++) {
      this.rpm += (rpm - this.rpm) * this.smooth;
      this.throttle += (throttle - this.throttle) * this.smooth;
      this.load += (load - this.load) * this.smooth;
      this.shift += (shift - this.shift) * this.smooth;
      this.phase += (this.rpm + (9000 - this.rpm) * this.shift * 0.19) / (120 * sampleRate);
      this.popCooldown--;
      if (this.phase >= this.interval) {
        this.phase -= this.interval;
        this.fire();
      }

      // The intake opens in the part of the cycle ahead of the next exhaust pulse.
      const opening = Math.max(0, 1 - Math.abs(this.phase / this.interval - 0.56) * 3.45);
      this.suction += (opening * opening - this.suction) * this.fast;
      this.breath += (this.random() * 2 - 1 - this.breath) * this.fast;
      this.breathSlow += (this.breath - this.breathSlow) * this.slow;
      const intake = (this.breath - this.breathSlow) *
        (0.12 + 0.88 * this.suction) * (0.045 + 0.48 * this.throttle);

      const pressure = this.pipe[this.head] + intake;
      this.pipe[this.head] = 0;
      this.head = (this.head + 1) & (this.pipe.length - 1);
      this.highPass = this.dc * (this.highPass + pressure - this.previousPressure);
      this.previousPressure = pressure;
      out[i] = this.highPass * pipeLevel / (1 + 0.65 * Math.abs(this.highPass));
    }
    return true;
  }
}

registerProcessor('pindi-bike-engine', BikeEngine);
