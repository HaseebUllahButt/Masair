import { ZONES } from './ambience.js';
import { createMix, DEFAULT_RIDE } from './mix.js';
import { clamp } from './nodes.js';
import { openPlace } from './place.js';

// Speed is in metres per second, matching Ride.v. Call start from a user gesture.
export function createAudio() {
  const ride = { ...DEFAULT_RIDE };
  let context, sleep;
  let mix;
  let starting;
  let master = 1;
  let sounding = false;
  let area = 'city';
  let gone = false; // another tab has the ride now: silent for good
  let live = false; // the ride tells the speed of the engine
  let place, asked = false, wait = 0; // what stands round the rider: known once the map files are read

  function start() {
    if (gone) return new Promise(() => {});
    if (starting) return starting;
    if (mix) { clearTimeout(sleep); return context.resume().then(doze); } // a phone wakes the sound only inside a touch

    const load = globalThis.rideLoad, early = load?.audio;
    if (load) load.audio = null;
    context = early && early.state !== 'closed' ? early : new AudioContext({ latencyHint: 'interactive' });
    starting = Promise.all([context.resume(), createMix(context)])
      .then(([, ready]) => {
        mix = ready;
        mix.setMaster(master);
        mix.zone(area);
        mix.horn(sounding);
        mix.update(ride);
        doze();
      })
      .catch(async error => {
        await context.close();
        context = undefined;
        throw error;
      })
      .finally(() => { starting = undefined; });
    return starting;
  }

  // no sound wanted (a pause, a hidden tab, sound off): fade out, then stop all the work
  function doze() {
    clearTimeout(sleep);
    if (!mix) return;
    if (master > 0) { if (context.state !== 'running') context.resume().catch(() => {}); }
    else sleep = setTimeout(() => { if (master === 0) context?.suspend().catch(() => {}); }, 350);
  }

  return {
    start,
    // The audio clock controls smoothing, independent of the game's frame time.
    update(state, dt) {
      live = true;
      for (const key of ['rpm', 'throttle', 'speed', 'gear', 'altitude01']) {
        if (Number.isFinite(state[key])) ride[key] = state[key];
      }
      for (const key of ['onRoadEdge', 'inTunnel', 'engineOff']) {
        if (state[key] !== undefined) ride[key] = Boolean(state[key]);
      }
      if (mix && state.route && !asked) { asked = true; openPlace(state.route).then(f => { place = f; }).catch(error => console.warn('The sound does not know the road:', error.message)); }
      if (place && state.pos && (wait -= dt || 0.02) <= 0) { wait = 0.1; Object.assign(ride, place(state.pos, state.path, state.edges)); ride.shops = Math.max(ride.shops, this.crowd ?? 0); /* people on the road round him: their voices come forward (ride/traffic.js) */ }
      mix?.update(ride);
    },
    /** the engine comes to life under the rider before the ride moves: one short turn of the throttle, then idle */
    kick() {
      let t = 0; const step = setInterval(() => {
        if (live) return clearInterval(step);
        t += 0.05; const open = t < 1 ? Math.sin(Math.PI * t) ** 2 : 0; if (t >= 1) clearInterval(step);
        ride.rpm = DEFAULT_RIDE.rpm + 1500 * open; ride.throttle = 0.35 * open; mix?.update(ride);
      }, 50);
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
      doze();
    },
    /** silent at once, without a fade: the page is hidden, or (for good) another tab rides now */
    off(forever = false) { gone ||= forever; master = 0; mix?.setMaster(0); clearTimeout(sleep); context?.suspend().catch(() => {}); },
    zone(name) {
      if (!ZONES.includes(name)) return;
      area = name;
      mix?.zone(area);
    },
  };
}
