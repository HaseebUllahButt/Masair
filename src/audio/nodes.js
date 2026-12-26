export const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

export function randomGenerator(seed) {
  let state = seed >>> 0;
  const random = () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
  random.state = () => state;
  return random;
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

/** lists of numbers as a sound, one for each side */
export function soundBuffer(context, sides, rate = context.sampleRate) {
  const buffer = context.createBuffer(sides.length, sides[0].length, rate);
  sides.forEach((data, side) => buffer.copyToChannel(data, side));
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
