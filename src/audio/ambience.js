import { approach, filter, gain, modulate, noiseLoop } from './nodes.js';

export const ZONES = ['city', 'climb', 'murree', 'lookout', 'lake'];

function noiseBand(context, output, noise, { low, high, level, offset, gust }) {
  const volume = gain(context, output, level);
  const lowPass = filter(context, volume, 'lowpass', high);
  const highPass = filter(context, lowPass, 'highpass', low);
  noiseLoop(context, highPass, noise, offset);
  if (gust) {
    modulate(context, volume.gain, gust, level * 0.30);
    modulate(context, volume.gain, gust * 2.53, level * 0.13);
  }
}

function stream(context, output, noise) {
  const volume = gain(context, output, 0.11);
  const ripple = filter(context, volume, 'bandpass', 1330, 1.8);
  noiseLoop(context, ripple, noise, 4.3);
  modulate(context, ripple.frequency, 4.7, 260);
  modulate(context, ripple.frequency, 7.3, 150);
  modulate(context, volume.gain, 9.8, 0.019);
  modulate(context, volume.gain, 1.21, 0.027);
}

function voice(context, output, noise, frequency, index) {
  const volume = gain(context, output, 0.0046);
  const pan = context.createStereoPanner();
  pan.pan.value = (index - 1) * 0.49;
  pan.connect(volume);

  const voice = context.createOscillator();
  voice.type = 'sawtooth';
  voice.frequency.value = frequency;
  modulate(context, voice.frequency, 0.47 + index * 0.29, frequency * 0.072);
  modulate(context, voice.frequency, 1.3 + index * 0.56, frequency * 0.028);
  voice.connect(filter(context, pan, 'bandpass', 465 + index * 135, 1.75));
  voice.connect(filter(context, gain(context, pan, 0.56), 'bandpass', 1420 - index * 230, 2.7));
  voice.start();
  noiseLoop(context, filter(context, gain(context, pan, 0.22), 'bandpass', 1070, 0.9), noise, index + 1);
  modulate(context, volume.gain, 2.9 + index * 0.36, 0.0017);
  modulate(context, volume.gain, 0.63 + index * 0.21, 0.0022);
}

function panTo(context, output, position) {
  const pan = context.createStereoPanner();
  pan.pan.value = position;
  pan.connect(output);
  return pan;
}

function envelope(context, output, at, duration, level, attack) {
  const volume = gain(context, output, 0);
  volume.gain.setValueAtTime(0, at);
  volume.gain.linearRampToValueAtTime(level, at + attack);
  volume.gain.exponentialRampToValueAtTime(0.00001, at + duration - 0.008);
  volume.gain.linearRampToValueAtTime(0, at + duration);
  return volume;
}

function tone(context, output, type, at, duration, level, attack, from, through, to, finish) {
  const oscillator = context.createOscillator();
  oscillator.type = type;
  oscillator.frequency.setValueAtTime(from, at);
  oscillator.frequency.exponentialRampToValueAtTime(through, at + duration * 0.38);
  oscillator.frequency.exponentialRampToValueAtTime(to, at + duration);
  const volume = envelope(context, output, at, duration, level, attack);
  oscillator.connect(volume);
  oscillator.start(at);
  oscillator.stop(at + duration);
  oscillator.onended = () => {
    oscillator.disconnect();
    volume.disconnect();
    finish?.();
  };
}

function birds(context, output, at, random, distant = false) {
  const pan = panTo(context, output, random() * 1.6 - 0.8);
  const myna = random() < 0.4;
  const count = myna ? 3 : 5;
  const base = (myna ? 1480 : 2400) * (0.88 + random() * 0.23);
  const level = distant ? 0.0035 : 0.0105;
  let time = at;
  for (let i = 0; i < count; i++) {
    const pitch = base * (0.91 + random() * 0.23);
    const length = (myna ? 0.15 : 0.095) + random() * 0.085;
    const rise = myna ? 1.17 : 1.41;
    const finish = i === count - 1 ? () => pan.disconnect() : undefined;
    tone(context, pan, 'sine', time, length, level, 0.020, pitch, pitch * rise, pitch * 0.77, finish);
    if (myna) {
      tone(context, pan, 'triangle', time, length, level * 0.24, 0.023, pitch * 0.66, pitch, pitch * 0.53);
    }
    time += length + 0.036 + random() * 0.055;
  }
}

function crow(context, output, at, random, noise) {
  const pan = panTo(context, output, -0.52 + random() * 0.81);
  const throat = filter(context, pan, 'bandpass', 1090, 1.08);
  for (let i = 0; i < 2; i++) {
    const time = at + i * 0.40;
    const length = i ? 0.26 : 0.32;
    const band = envelope(context, throat, time, length, 0.071, 0.049);
    const breath = context.createBufferSource();
    breath.buffer = noise;
    breath.connect(band);
    breath.start(time, random() * 6);
    breath.stop(time + length);
    breath.onended = () => { breath.disconnect(); band.disconnect(); };
    const finish = i === 1 ? () => { throat.disconnect(); pan.disconnect(); } : undefined;
    tone(context, throat, 'sawtooth', time, length, 0.025, 0.057, 313, 365, 215, finish);
  }
}

function farHorn(context, output, at, random) {
  const pan = panTo(context, output, random() * 1.2 - 0.6);
  const pitch = 298 + random() * 90;
  tone(context, pan, 'triangle', at, 0.43, 0.014, 0.043, pitch, pitch * 1.01, pitch * 0.99);
  tone(context, pan, 'sine', at, 0.43, 0.008, 0.036, pitch * 1.29, pitch * 1.30, pitch * 1.28, () => pan.disconnect());
}

function rickshaw(context, output, at, random) {
  const direction = random() < 0.5 ? -1 : 1;
  const length = 3.7;
  const pan = panTo(context, output, -0.85 * direction);
  pan.pan.setValueAtTime(-0.85 * direction, at);
  pan.pan.linearRampToValueAtTime(0.80 * direction, at + length);
  const obstruction = filter(context, pan, 'lowpass', 440);
  obstruction.frequency.setValueAtTime(440, at);
  obstruction.frequency.exponentialRampToValueAtTime(1400, at + 1.7);
  obstruction.frequency.exponentialRampToValueAtTime(310, at + length);
  const engine = context.createOscillator();
  engine.type = 'sawtooth';
  const pitch = 63 + random() * 16;
  engine.frequency.setValueAtTime(pitch, at);
  engine.frequency.linearRampToValueAtTime(pitch * 1.39, at + 1.56);
  engine.frequency.exponentialRampToValueAtTime(pitch * 0.97, at + 2.41);
  engine.frequency.linearRampToValueAtTime(pitch * 1.11, at + length);

  const volume = gain(context, obstruction, 0);
  volume.gain.setValueAtTime(0, at);
  volume.gain.linearRampToValueAtTime(0.005, at + 0.7);
  volume.gain.exponentialRampToValueAtTime(0.054, at + 1.75);
  volume.gain.exponentialRampToValueAtTime(0.0001, at + length - 0.06);
  volume.gain.linearRampToValueAtTime(0, at + length);
  const exhaust = filter(context, volume, 'highpass', 110);
  engine.connect(exhaust);
  engine.start(at);
  engine.stop(at + length);
  engine.onended = () => {
    engine.disconnect();
    exhaust.disconnect();
    volume.disconnect();
    obstruction.disconnect();
    pan.disconnect();
  };
}

function bells(context, output, at, random) {
  const pan = panTo(context, output, 0.26);
  const base = 341 + random() * 21;
  const partials = [
    [0.5, 0.009, 2.9], [1, 0.019, 2.6], [1.19, 0.009, 1.75], [1.50, 0.006, 1.35],
    [2.01, 0.006, 0.92], [2.52, 0.003, 0.62],
  ];
  for (const delay of [0, 1.13]) {
    for (const [ratio, level, duration] of partials) {
      const hz = base * ratio;
      const finish = delay !== 0 && ratio === 0.5 ? () => pan.disconnect() : undefined;
      tone(context, pan, 'sine', at + delay, duration, level, 0.008, hz, hz, hz, finish);
    }
  }
}

export function makeAmbience(context, output, noise, random) {
  const buses = Object.fromEntries(ZONES.map(name => [name, gain(context, output, 0)]));
  noiseBand(context, buses.city, noise, { low: 35, high: 230, level: 0.39, offset: 0.5, gust: 0.18 });
  noiseBand(context, buses.city, noise, { low: 290, high: 1050, level: 0.13, offset: 3.7 });
  noiseBand(context, buses.climb, noise, { low: 120, high: 820, level: 0.19, offset: 0.6, gust: 0.37 });
  stream(context, buses.climb, noise);
  noiseBand(context, buses.murree, noise, { low: 110, high: 660, level: 0.16, offset: 5.1, gust: 0.17 });
  [115, 151, 188].forEach((hz, i) => voice(context, buses.murree, noise, hz, i));
  noiseBand(context, buses.lookout, noise, { low: 65, high: 530, level: 0.26, offset: 1.8, gust: 0.23 });
  noiseBand(context, buses.lookout, noise, { low: 440, high: 1550, level: 0.10, offset: 5.9, gust: 0.39 });

  // the lake: a low wide hush, small waves on stone that come and go, reeds in the wind
  noiseBand(context, buses.lake, noise, { low: 60, high: 420, level: 0.20, offset: 2.2, gust: 0.09 });
  noiseBand(context, buses.lake, noise, { low: 1900, high: 5200, level: 0.016, offset: 4.6, gust: 0.13 });
  [[640, 0.21, 0.052, -0.45, 1.1], [980, 0.34, 0.034, 0.40, 3.4], [420, 0.13, 0.060, 0.1, 5.7]].forEach(([hz, slow, level, side, offset]) => {
    const wave = gain(context, panTo(context, buses.lake, side), level * 0.55);
    const band = filter(context, wave, 'bandpass', hz, 1.3);
    noiseLoop(context, band, noise, offset);
    modulate(context, wave.gain, slow, level * 0.5);
    modulate(context, wave.gain, slow * 2.7, level * 0.24);
    modulate(context, band.frequency, slow * 1.9, hz * 0.22);
  });

  const cityCalls = [(c, o, at, r) => birds(c, o, at, r, true), crow, rickshaw, (c, o, at, r) => birds(c, o, at, r), farHorn, (c, o, at, r) => birds(c, o, at, r, true)];
  let cityCall = 0;
  let current;
  let next = Infinity;

  function zone(name, time) {
    if (name === current) return;
    current = name;
    next = name === null ? Infinity : time + 0.75 + random() * 1.1;
    for (const id of ZONES) approach(buses[id].gain, id === name ? 1 : 0, time, 0.56);
  }

  function update(time) {
    if (next > time + 0.10) return;
    const at = Math.max(next, time + 0.025);
    const bus = buses[current];
    if (current === 'city') {
      cityCalls[cityCall](context, bus, at, random, noise);
      cityCall = (cityCall + 1) % cityCalls.length;
      next = at + 2.6 + random() * 3.7;
    } else if (current === 'murree') {
      bells(context, bus, at, random);
      next = at + 15 + random() * 14;
    } else {
      const distant = current === 'lookout' || current === 'lake' && random() < 0.6;
      birds(context, bus, at, random, distant);
      next = at + (distant ? 9 : 3.1) + random() * (distant ? 9 : 3);
    }
  }

  return { zone, update };
}
