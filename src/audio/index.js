import { ZONES } from './ambience.js';
import { createMix, DEFAULT_RIDE } from './mix.js';
import { clamp } from './nodes.js';

// Speed is in metres per second, matching Ride.v. Call start from a user gesture.
export function createAudio() {
  const ride = { ...DEFAULT_RIDE };
  let context;
  let mix;
  let starting;
  let master = 1;
  let sounding = false;
  let area = 'city';

  function start() {
    if (starting) return starting;
    if (mix) return context.resume();

    context = new AudioContext({ latencyHint: 'interactive' });
    starting = Promise.all([context.resume(), createMix(context)])
      .then(([, ready]) => {
        mix = ready;
        mix.setMaster(master);
        mix.zone(area);
        mix.horn(sounding);
        mix.update(ride);
      })
      .catch(async error => {
        await context.close();
        context = undefined;
        throw error;
      })
      .finally(() => { starting = undefined; });
    return starting;
  }

  return {
    start,
    // The audio clock controls smoothing, independent of the game's frame time.
    update(state, dt) {
      for (const key of ['rpm', 'throttle', 'speed', 'gear', 'altitude01']) {
        if (Number.isFinite(state[key])) ride[key] = state[key];
      }
      for (const key of ['onRoadEdge', 'inTunnel', 'engineOff']) {
        if (state[key] !== undefined) ride[key] = Boolean(state[key]);
      }
      mix?.update(ride);
    },
    shift() {
      mix?.shift();
    },
    /** soft reward for a close clean pass */
    pass(strength, streak, side = 0) {
      mix?.pass(strength, streak, side);
    },
    /** a light horn tap from another vehicle: side -1..1, level 0..1, kind bike | car | big */
    tap(side, level, kind) { mix?.tap(side, level, kind); },
    bump() {
      mix?.bump();
    },
    // touches and falls (src/ride/crash.js); silent until the sound has started
    touch(power, kind) { mix?.falls.touch(power, kind); },
    /** the front wheel lands after a wheelie */
    land(power) { mix?.falls.land(power); },
    crash(type, power) { mix?.falls.crash(type, power); },
    thud(power, what) { mix?.falls.thud(power, what); },
    scrape(metal, body) { mix?.falls.scrape(metal, body); },
    hush(on) { mix?.falls.hush(on); },
    horn(on) {
      sounding = Boolean(on);
      mix?.horn(sounding);
    },
    setMaster(volume) {
      if (!Number.isFinite(volume)) return;
      master = clamp(volume, 0, 1);
      mix?.setMaster(master);
    },
    zone(name) {
      if (!ZONES.includes(name)) return;
      area = name;
      mix?.zone(area);
    },
  };
}
