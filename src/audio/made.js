// The sounds that are made and not recorded: a long noise, the echo of a tunnel and a rickshaw that passes. They take a tenth of a
// second or more, so made-worker.js makes them beside the page.
import { randomGenerator } from './nodes.js';
import { Strokes, unpack } from './strokes.js';

function noise(rate, random) {
  return [0, 1].map(() => {
    const data = new Float32Array(rate * 8);
    for (let i = 0; i < data.length; i++) {
      const edge = Math.min(i, data.length - 1 - i) / (rate * 0.018);
      data[i] = (random() * 2 - 1) * Math.min(1, edge);
    }
    return data;
  });
}

function tunnelImpulse(rate, random) {
  return [0, 1].map(channel => {
    const data = new Float32Array(Math.ceil(rate * 0.77));
    for (let i = 0, color = 0; i < data.length; i++) {
      const time = i / rate - (channel === 0 ? 0.023 : 0.029);
      if (time < 0) continue;
      color += (random() * 2 - 1 - color) * 0.18;
      data[i] = color * Math.min(1, time * 145) * Math.exp(-time * 8);
    }
    for (const [delay, amplitude] of [[0.036, 0.55], [0.063, -0.39], [0.105, 0.32]]) {
      data[Math.round(rate * (delay + channel * 0.007))] += amplitude;
    }
    return data;
  });
}

/** seed: the chance goes on from here for the sounds that come after these */
export function first(rate, seed) {
  const random = randomGenerator(seed), long = noise(rate, random), echo = tunnelImpulse(rate, random);
  return { long, echo, seed: random.state() };
}

export const PASS_RATE = 22050;
/** a rickshaw that comes, passes and goes: the same real strokes, slower and rougher, in one short recording */
export function passing(strokes) {
  const rate = PASS_RATE, data = new Float32Array(rate * 5), engine = new Strokes(rate, 91), block = 441; engine.load(unpack(strokes));
  for (let i = 0; i + block <= data.length; i += block) { const t = i / rate; engine.render(data.subarray(i, i + block), 3150 + 260 * Math.sin(t * 1.9) + 420 * Math.max(0, t - 2.6), 0.62, 0.5, 0); }
  return data;
}
