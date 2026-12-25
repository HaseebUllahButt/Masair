export const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

export function randomGenerator(seed) {
  let state = seed >>> 0;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

export function gain(context, target, volume = 1) {
  const node = context.createGain();
  node.gain.value = volume;
  node.connect(target);
  return node;
}

export function filter(context, target, type, frequency, q = 0.7) {
  const node = context.createBiquadFilter();
  node.type = type;
  try { node.frequency.automationRate = 'k-rate'; } catch { /* an old browser keeps the slow way */ } // moves in small steps: a quarter of the work
  node.frequency.value = frequency;
  node.Q.value = q;
  node.connect(target);
  return node;
}

export function noiseBuffer(context, random) {
  const buffer = context.createBuffer(2, context.sampleRate * 8, context.sampleRate);
  for (let channel = 0; channel < buffer.numberOfChannels; channel++) {
    const data = buffer.getChannelData(channel);
    for (let i = 0; i < data.length; i++) {
      const edge = Math.min(i, data.length - 1 - i) / (context.sampleRate * 0.018);
      data[i] = (random() * 2 - 1) * Math.min(1, edge);
    }
  }
  return buffer;
}

export function noiseLoop(context, target, buffer, offset = 0, rate = 1) {
  const source = context.createBufferSource();
  source.buffer = buffer;
  source.loop = true;
  source.playbackRate.value = rate;
  source.connect(target);
  source.start(0, offset);
  return source;
}

export function modulate(context, parameter, frequency, depth) {
  const oscillator = context.createOscillator();
  oscillator.frequency.value = frequency;
  oscillator.connect(gain(context, parameter, depth));
  oscillator.start();
}

const targets = new WeakMap();

export function approach(parameter, value, time, smoothing) {
  if (targets.get(parameter) === value) return;
  targets.set(parameter, value);
  parameter.setTargetAtTime(value, time, smoothing);
}
