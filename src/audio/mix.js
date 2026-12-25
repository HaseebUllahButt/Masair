import { makeAmbience } from './ambience.js';
import { makeCrashSounds } from './crash.js';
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

// the thin disc horn of a CD 70: one buzzing plate, weak in the bass and strong between 1.5 and 4 kHz
function bikeHorn(context, target) {
  const gate = gain(context, target, 0);
  const color = filter(context, filter(context, gate, 'lowpass', 4600), 'highpass', 520);
  const imag = Float32Array.of(0, 0.20, 0.24, 0.30, 0.38, 0.46, 0.44, 0.40, 0.30, 0.24, 0.15, 0.10, 0.06);
  const wave = context.createPeriodicWave(new Float32Array(imag.length), imag);
  for (const [frequency, level] of [[418, 0.24], [421.5, 0.10]]) {
    const oscillator = context.createOscillator();
    oscillator.setPeriodicWave(wave);
    oscillator.frequency.value = frequency;
    modulate(context, oscillator.frequency, 23, 2.4);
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
  rpm: 1500, throttle: 0, speed: 0, gear: 0, onRoadEdge: false, inTunnel: false, altitude01: 0,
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
  const motorLevel = gain(context, nearby, 0.96);
  const motorColor = filter(context, motorLevel, 'lowpass', 4600);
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

  const falls = makeCrashSounds(context, output, noise, { nearby, exterior, wind: windLevel, ambience: ambienceLevel });

  const rpmParam = engine.parameters.get('rpm');
  const throttleParam = engine.parameters.get('throttle');
  const loadParam = engine.parameters.get('load');
  const shiftParam = engine.parameters.get('shift');
  const chainParam = engine.parameters.get('chain');

  function update(state, time = context.currentTime) {
    const { rpm, throttle, speed, gear, onRoadEdge, inTunnel, altitude01, engineOff } = state;
    approach(motorLevel.gain, engineOff ? 0 : 0.96, time, engineOff ? 0.5 : 0.12); // at the lake the rider switches it off
    const pace = clamp(speed / 25, 0, 1); // the bike ends at about 22 m/s
    const uphill = clamp(altitude01, 0, 1);
    const power = clamp(throttle, 0, 1);
    approach(rpmParam, clamp(rpm, 1500, 9500), time, 0.059);
    approach(throttleParam, power, time, 0.038);
    approach(loadParam, clamp((gear - 1) / 3, 0, 1) * power, time, 0.09);
    approach(motorColor.frequency, 2600 + power * 2600, time, 0.12);
    approach(chainParam, clamp(speed / 22, 0, 1), time, 0.1);

    approach(windLevel.gain, pace ** 1.53 * (0.42 + uphill * 0.10) * (inTunnel ? 0.57 : 1), time, 0.18);
    approach(windColor.frequency, 430 + 1820 * pace + uphill * 180, time, 0.20);
    approach(tyreLevel.gain, onRoadEdge ? 0.88 * pace ** 0.57 : 0, time, 0.057);
    approach(tyreColor.frequency, 120 + 300 * pace, time, 0.11);
    approach(bumps.frequency, 7 + 35 * pace, time, 0.15);

    approach(exterior.frequency, inTunnel ? 3450 : 15500, time, 0.22);
    approach(wet.gain, inTunnel ? 0.14 : 0, time, 0.23);
    approach(ambienceLevel.gain, inTunnel ? 0.29 : 1, time, 0.28);
    ambience.update(time);
    falls.keep(time);
  }

  function shift(time = context.currentTime) {
    shiftParam.cancelScheduledValues(time);
    shiftParam.setTargetAtTime(1, time, 0.013);
    shiftParam.setTargetAtTime(0, time + 0.042, 0.035);
  }

  // a close clean pass: one soft plucked note, a step higher for each pass in a row; and a dull knock for a touch
  const NOTES = [0, 3, 5, 7, 10, 12, 15, 17];
  function pluck(hz, level, at, length) {
    const v = gain(context, exterior, 0); v.gain.setValueAtTime(0, at); v.gain.linearRampToValueAtTime(level, at + 0.006); v.gain.exponentialRampToValueAtTime(0.0001, at + length); v.connect(echoSend);
    for (const [ratio, part] of [[1, 1], [2.01, 0.32], [3.02, 0.10]]) { const o = context.createOscillator(); o.frequency.value = hz * ratio; o.connect(gain(context, v, part)); o.start(at); o.stop(at + length + 0.05); if (ratio === 1) o.onended = () => v.disconnect(); }
  }
  const echoSend = gain(context, echo, 0.35);
  function pass(strength = 1, streak = 0, side = 0, time = context.currentTime) {
    const hz = 392 * 2 ** (NOTES[Math.min(streak, NOTES.length - 1)] / 12); pluck(hz, 0.030 + 0.030 * strength, time + 0.01, 1.1); pluck(hz * 1.4983, 0.016 + 0.014 * strength, time + 0.09, 1.3);
    const place = context.createStereoPanner(); place.pan.setValueAtTime(side * 0.25, time); place.pan.linearRampToValueAtTime(side * 0.85, time + 0.3); place.connect(exterior); const w = gain(context, place, 0), b = filter(context, w, 'bandpass', 700, 0.8), n = context.createBufferSource(); n.buffer = noise; n.connect(b); w.gain.setValueAtTime(0, time); w.gain.linearRampToValueAtTime(0.16 * strength + 0.05, time + 0.07); w.gain.exponentialRampToValueAtTime(0.0005, time + 0.45); b.frequency.setValueAtTime(1100, time); b.frequency.exponentialRampToValueAtTime(330, time + 0.4); n.start(time, streak % 5); n.stop(time + 0.5); n.onended = () => { w.disconnect(); place.disconnect(); };
  }
  // somebody else's horn: one or two short taps, soft, from their side of the road
  function tap(side = 0, level = 1, kind = 'car', time = context.currentTime) {
    const place = context.createStereoPanner(), soft = filter(context, place, 'lowpass', 700 + 1500 * level); place.pan.value = side * 0.7; place.connect(exterior); const hz = { bike: [430, 451], car: [349, 440], big: [196, 247] }[kind] ?? [349, 440], twice = Math.random() < 0.55; let end = null;
    for (const [at, len] of twice ? [[0, 0.09], [0.17, 0.11]] : [[0, 0.13]]) for (const f of hz) { const v = gain(context, soft, 0), o = context.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f; o.connect(v); v.gain.setValueAtTime(0, time + at); v.gain.linearRampToValueAtTime(0.026 * level, time + at + 0.012); v.gain.setValueAtTime(0.026 * level, time + at + len); v.gain.linearRampToValueAtTime(0, time + at + len + 0.05); o.start(time + at); o.stop(time + at + len + 0.07); end = o; }
    end.onended = () => place.disconnect();
  }
  function bump(time = context.currentTime) { const v = gain(context, nearby, 0), o = context.createOscillator(); o.type = 'triangle'; o.frequency.setValueAtTime(120, time); o.frequency.exponentialRampToValueAtTime(46, time + 0.16); v.gain.setValueAtTime(0.42, time); v.gain.exponentialRampToValueAtTime(0.001, time + 0.24); o.connect(v); o.start(time); o.stop(time + 0.26); o.onended = () => v.disconnect(); }

  return {
    update,
    shift,
    pass,
    tap,
    bump,
    falls,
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
