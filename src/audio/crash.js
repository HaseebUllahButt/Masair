// Sounds of touches and falls, made from noise and a few tones: tyre chirp, knock, scrape, thud, slide.
// hush() muffles the world to a soft hum with the birds on top while the fall runs in slow motion.
import { approach, clamp, filter, gain, noiseLoop } from './nodes.js';

export function makeCrashSounds(context, output, noise, { nearby, exterior, wind, ambience }) {
  const bus = filter(context, output, 'lowpass', 9000);
  const birds = gain(context, output, 0);
  ambience.connect(filter(context, birds, 'highpass', 1500));
  let hushed = false;

  function burst(type, hz, q, level, attack, length, time, slide = 1) {
    const v = gain(context, bus, 0), f = filter(context, v, type, hz, q), n = context.createBufferSource();
    n.buffer = noise; n.connect(f);
    v.gain.setValueAtTime(0.0001, time); v.gain.linearRampToValueAtTime(level, time + attack); v.gain.exponentialRampToValueAtTime(0.0002, time + attack + length);
    if (slide !== 1) f.frequency.exponentialRampToValueAtTime(hz * slide, time + attack + length);
    n.start(time, Math.random() * 6, attack + length + 0.05); n.onended = () => v.disconnect();
  }
  function tone(type, from, to, level, length, time) {
    const v = gain(context, bus, 0), o = context.createOscillator();
    o.type = type; o.frequency.setValueAtTime(from, time); o.frequency.exponentialRampToValueAtTime(to, time + length);
    v.gain.setValueAtTime(level, time); v.gain.exponentialRampToValueAtTime(0.0002, time + length); o.connect(v); o.start(time); o.stop(time + length + 0.03); o.onended = () => v.disconnect();
  }
  // bent metal rings in a few tones that do not fit together
  const ring = (level, time, pitch = 1) => { for (const [hz, l, s] of [[523, 0.5, 0.35], [871, 0.32, 0.26], [1390, 0.2, 0.2], [2310, 0.1, 0.12]]) tone('triangle', hz * pitch, hz * pitch * 0.985, level * l, s, time); };

  // steel on asphalt and cloth on asphalt, always running, opened only while something slides
  const steel = gain(context, bus, 0), cloth = gain(context, bus, 0);
  noiseLoop(context, filter(context, steel, 'bandpass', 2300, 1.1), noise, 1.3, 0.9);
  noiseLoop(context, filter(context, gain(context, steel, 0.7), 'bandpass', 640, 2.2), noise, 4.1, 0.6);
  noiseLoop(context, filter(context, cloth, 'lowpass', 520), noise, 2.7, 0.8);

  return {
    /** a light touch: chirp of the tyre and a knock */
    touch(power, kind, time = context.currentTime) {
      const p = clamp(power, 0, 1);
      burst('bandpass', kind === 'kerb' ? 620 : 1150, 5, 0.10 + 0.12 * p, 0.012, 0.13 + 0.1 * p, time, 0.72);
      tone('triangle', kind === 'kerb' ? 96 : 135, 48, 0.16 + 0.26 * p, 0.16, time);
      if (kind !== 'kerb') ring(0.05 + 0.07 * p, time);
    },
    /** the front wheel comes back to the road: a chirp and a soft thump, no metal */
    land(power, time = context.currentTime) { const p = clamp(power, 0, 1); burst('bandpass', 1500, 6, 0.07 + 0.13 * p, 0.008, 0.1 + 0.09 * p, time, 0.68); tone('sine', 92, 44, 0.12 + 0.22 * p, 0.15, time); },
    /** the hit that throws the rider */
    crash(type, power, time = context.currentTime) {
      const p = clamp(power, 0, 1);
      tone('sine', 118, 34, 0.55 + 0.2 * p, 0.42, time); burst('lowpass', 1500, 0.7, 0.42 * p + 0.16, 0.004, 0.34, time, 0.3); burst('highpass', 2600, 0.7, 0.09 * p, 0.003, 0.2, time + 0.012);
      ring(0.16 * p + 0.05, time + 0.008, 0.86); if (type === 'lowside') burst('bandpass', 1050, 5, 0.2, 0.02, 0.4, time, 0.6);
    },
    thud(power, what, time = context.currentTime) {
      const p = clamp(power, 0, 1);
      tone('sine', what === 'metal' ? 128 : 88, 36, 0.12 + 0.30 * p, 0.2, time); burst('lowpass', what === 'metal' ? 1300 : 480, 0.7, 0.05 + 0.13 * p, 0.005, 0.15, time, 0.5); if (what === 'metal') ring(0.03 + 0.06 * p, time, 0.7);
    },
    scrape(metal = 0, body = 0, time = context.currentTime) {
      approach(steel.gain, clamp(metal, 0, 1) * 0.16, time, 0.04); approach(cloth.gain, clamp(body, 0, 1) * 0.30, time, 0.05);
    },
    hush(on, time = context.currentTime) {
      hushed = Boolean(on); approach(bus.frequency, on ? 1250 : 9000, time + (on ? 0.12 : 0), on ? 0.22 : 0.3); approach(birds.gain, on ? 0.9 : 0, time, on ? 0.35 : 0.5); approach(nearby.gain, on ? 0.10 : 1, time, on ? 0.12 : 0.4);
    },
    /** called after the mix has set its own values */
    keep(time = context.currentTime) { if (hushed) { approach(exterior.frequency, 620, time, 0.18); approach(wind.gain, 0.04, time, 0.12); } },
  };
}
