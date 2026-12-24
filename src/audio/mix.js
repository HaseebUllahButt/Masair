import { makeAmbience } from './ambience.js';
import { approach, clamp, filter, gain, modulate, noiseBuffer, noiseLoop, randomGenerator } from './nodes.js';

function tunnelImpulse(context, random) {
  const buffer = context.createBuffer(2, Math.ceil(context.sampleRate * 0.77), context.sampleRate);
  for (let channel = 0; channel < 2; channel++) {
    const data = buffer.getChannelData(channel);
    for (let i = 0, color = 0; i < data.length; i++) {
      const time = i / context.sampleRate - (channel === 0 ? 0.023 : 0.029);
      if (time < 0) continue;
      color += (random() * 2 - 1 - color) * 0.18;
      data[i] = color * Math.min(1, time * 145) * Math.exp(-time * 8);
    }
    for (const [delay, amplitude] of [[0.036, 0.55], [0.063, -0.39], [0.105, 0.32]]) {
      data[Math.round(context.sampleRate * (delay + channel * 0.007))] += amplitude;
    }
  }
  return buffer;
}

function bikeHorn(context, target) {
  const gate = gain(context, target, 0);
  const color = filter(context, gate, 'lowpass', 2400);
  const real = new Float32Array(7);
  const imag = Float32Array.of(0, 0.68, 0.48, 0.39, 0.18, 0.13, 0.06);
  const wave = context.createPeriodicWave(real, imag);
  for (const [frequency, level] of [[407, 0.157], [422, 0.053]]) {
    const oscillator = context.createOscillator();
    oscillator.setPeriodicWave(wave);
    oscillator.frequency.value = frequency;
    modulate(context, oscillator.frequency, 19, 1.8);
    oscillator.connect(gain(context, color, level));
    oscillator.start();
  }
  return gate.gain;
}

function peakGuard(context, target) {
  const shaper = context.createWaveShaper();
  const knee = 0.80;
  shaper.curve = Float32Array.from({ length: 4097 }, (_, index) => {
    const input = index / 2048 - 1;
    const amplitude = Math.abs(input);
    if (amplitude <= knee) return input;
    const excess = (amplitude - knee) / (1 - knee);
    return Math.sign(input) * (knee + (1 - knee) * excess * (1 - excess / 2));
  });
  shaper.connect(target);
  return shaper;
}

export const DEFAULT_RIDE = {
  rpm: 1200, throttle: 0, speed: 0, gear: 0, onRoadEdge: false, inTunnel: false, altitude01: 0,
};

export async function createMix(context, { seed = 0xb19382e0 } = {}) {
  await context.audioWorklet.addModule(new URL('./engine.js', import.meta.url));

  const random = randomGenerator(seed);
  const noise = noiseBuffer(context, random);
  const master = gain(context, context.destination, 0);
  const output = peakGuard(context, master);
  const exterior = filter(context, output, 'lowpass', 15500);
  const nearby = gain(context, exterior);
  const wet = gain(context, output, 0);
  const echo = context.createConvolver();
  echo.buffer = tunnelImpulse(context, random);
  echo.connect(wet);
  const reflectionLowPass = filter(context, echo, 'lowpass', 3550);
  nearby.connect(filter(context, reflectionLowPass, 'highpass', 128));

  const ambienceLevel = gain(context, exterior);
  const ambience = makeAmbience(context, ambienceLevel, noise, random);
  const hornGate = bikeHorn(context, nearby);
  const engine = new AudioWorkletNode(context, 'pindi-bike-engine', {
    numberOfInputs: 0, outputChannelCount: [1],
  });
  const motorColor = filter(context, gain(context, nearby, 0.96), 'lowpass', 3900);
  engine.connect(motorColor);

  const windLevel = gain(context, exterior, 0);
  const gust = gain(context, windLevel, 0.83);
  modulate(context, gust.gain, 0.48, 0.11);
  modulate(context, gust.gain, 1.37, 0.06);
  const windColor = filter(context, gust, 'lowpass', 550);
  noiseLoop(context, filter(context, windColor, 'highpass', 115), noise, 2.1);

  const tyreLevel = gain(context, nearby, 0);
  const tread = gain(context, tyreLevel, 0.78);
  const bumps = context.createOscillator();
  bumps.type = 'sine';
  bumps.frequency.value = 20;
  bumps.connect(gain(context, tread.gain, 0.22));
  bumps.start();
  const tyreColor = filter(context, tread, 'lowpass', 245);
  noiseLoop(context, filter(context, tyreColor, 'highpass', 46), noise, 6.2);
  noiseLoop(context, filter(context, gain(context, tyreLevel, 0.057), 'bandpass', 1370, 1.5), noise, 0.8);

  const rpmParam = engine.parameters.get('rpm');
  const throttleParam = engine.parameters.get('throttle');
  const loadParam = engine.parameters.get('load');
  const shiftParam = engine.parameters.get('shift');

  function update(state, time = context.currentTime) {
    const { rpm, throttle, speed, gear, onRoadEdge, inTunnel, altitude01 } = state;
    const pace = clamp(speed / 31, 0, 1);
    const uphill = clamp(altitude01, 0, 1);
    const power = clamp(throttle, 0, 1);
    approach(rpmParam, clamp(rpm, 1200, 9000), time, 0.059);
    approach(throttleParam, power, time, 0.038);
    approach(loadParam, clamp((gear - 1) / 4, 0, 1) * power, time, 0.09);
    approach(motorColor.frequency, 2200 + power * 2500, time, 0.12);

    approach(windLevel.gain, pace ** 1.53 * (0.42 + uphill * 0.10) * (inTunnel ? 0.57 : 1), time, 0.18);
    approach(windColor.frequency, 430 + 1820 * pace + uphill * 180, time, 0.20);
    approach(tyreLevel.gain, onRoadEdge ? 0.88 * pace ** 0.57 : 0, time, 0.057);
    approach(tyreColor.frequency, 120 + 300 * pace, time, 0.11);
    approach(bumps.frequency, 7 + 35 * pace, time, 0.15);

    approach(exterior.frequency, inTunnel ? 3450 : 15500, time, 0.22);
    approach(wet.gain, inTunnel ? 0.14 : 0, time, 0.23);
    approach(ambienceLevel.gain, inTunnel ? 0.29 : 1, time, 0.28);
    ambience.update(time);
  }

  function shift(time = context.currentTime) {
    shiftParam.cancelScheduledValues(time);
    shiftParam.setTargetAtTime(1, time, 0.013);
    shiftParam.setTargetAtTime(0, time + 0.042, 0.035);
  }

  return {
    update,
    shift,
    horn(on, time = context.currentTime) {
      approach(hornGate, on ? 1 : 0, time, on ? 0.012 : 0.025);
    },
    setMaster(volume, time = context.currentTime) {
      approach(master.gain, clamp(volume, 0, 1), time, 0.035);
    },
    zone(name, time = context.currentTime) {
      ambience.zone(name, time);
    },
  };
}
