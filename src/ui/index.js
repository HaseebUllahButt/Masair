// Everything between the rider's hands and the game: the screens, the thumbs and keys, the pause mark, the hints,
// full screen, the phone's back gesture and calls. main.js reads ui.playing and ui.read(dt).
import { Input } from '../ride/input.js';
import { createCamera } from './camera.js';
import { createMenu } from './menu.js';
import { createHints } from './hints.js';
import { get, put } from './store.js';
import { createMap } from './map.js';
import { LIFT } from '../ride/wheelie.js';
const $ = id => document.getElementById(id);

export function createUi(ctx, { ride, rig, bike, traffic, audio, quality, changeStart }) {
  const phone = Input.isPhone(), camera = createCamera(ctx, { ride, rig, bike }), hints = createHints(phone, !!rig.glance, LIFT.on), root = document.documentElement;
  let playing = false, busy = false, label = 'Ride';

  // ---- sound: soft behind a screen, silent when the page is away, for example in a call ----
  const loud = () => get('pindi-sound', 'on') === 'on', volume = () => document.hidden ? audio.off() : audio.setMaster(!loud() || menu.open ? 0 : 1);
  // silent from the start: the sound files stay where they are until the sound is wanted
  const wake = () => { if (loud()) audio.start().then(volume).catch(e => console.warn('sound', e)); };
  /** the key V, the speaker mark and the setting all come here */
  let quiet = 0; function sound(on) {
    put('pindi-sound', on ? 'on' : 'off'); if (playing) { wake(); $('note').textContent = on ? 'Sound on' : 'Silent'; $('note').classList.add('on'); quiet = 1; } volume(); menu.paint();
  }
  $('soundBtn').onclick = () => sound(!loud());

  const view = () => { rig.mode = rig.mode === 'fp' ? 'chase' : 'fp'; bike.setMode?.(rig.mode); rig.sync(true); };
  const night = () => { ctx.time.toggle(); put('pindi-time', ctx.time.id); menu.paint(); };
  const input = new Input({ view, night, pause: () => pause(), horn: on => audio.horn(on), look: (x, y) => rig.glance?.(x, y), used: what => hints.used(what) });
  const tilt = on => input.useTilt(on);
  const loading = () => { busy = true; $('start').classList.remove('ready'); $('ride').disabled = true; $('ride').textContent = 'Loading'; changeStart?.(); };
  const menu = createMenu(ctx, { ride, rig, camera, traffic, quality, phone, loading, api: { sound, tilt, map: v => map.set(v) } });

  // ---- the map: it is large over the pause. From a ride it goes back to the ride, from the pause screen to that screen ----
  let rode = false;
  const map = createMap(ride, { open() { if (busy || menu.open === 'start') return; rode = playing; if (playing) pause(); if (menu.open !== 'pause') return; guard(); map.open(); }, close() { input.pad[8] = input.pad[9] = held = true; if (rode) on(); else menu.show(menu.page); } });
  $('mapBtn').onclick = () => map.next(true);

  // ---- full screen and sideways: asked for with the tap on Ride, and fine without ----
  let full = false;
  function widen() {
    if (!phone) return; const ask = root.requestFullscreen ?? root.webkitRequestFullscreen; if (!ask) return;
    const turn = () => { full = !!document.fullscreenElement; if (get('pindi-screen', 'side') === 'side') screen.orientation?.lock?.('landscape').catch(() => {}); else screen.orientation?.unlock?.(); };
    if (document.fullscreenElement) return turn(); try { ask.call(root, { navigationUI: 'hide' })?.then(turn, () => {}); } catch { /* not here */ }
  }
  // in full screen the first back gesture only ends full screen: that is a pause too
  document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement && full) { full = false; pause(); } });

  // ---- the back gesture: one entry in the history stands for "riding, or inside a page" ----
  let guarded = false; const guard = () => { if (!guarded) { guarded = true; history.pushState({ pindi: 1 }, ''); } };
  addEventListener('popstate', () => { guarded = false; if (map.big) map.close(); else if (playing) pause(); else while (menu.open && menu.back()); });
  $('start').addEventListener('click', () => { if (menu.page) guard(); }); $('pause').addEventListener('click', () => { if (menu.page) guard(); });

  // ---- the pause mark ----
  const mark = $('pauseBtn'); let seen = 0;
  const near = () => { seen = 2; mark.classList.add('on'); };
  addEventListener('pointerdown', e => { if (playing && e.clientY < Math.max(90, innerHeight * 0.2)) near(); }, true);
  addEventListener('pointermove', e => { if (playing && e.pointerType === 'mouse' && e.clientY < 90) near(); });
  mark.onclick = () => pause();

  // ---- riding and not riding ----
  function ride_() { playing = true; input.go(); input.zero = null; rig.pause(); root.classList.remove('still'); root.classList.add('riding'); $('touch').classList.add('on'); hints.start(); near(); menu.gone(); volume(); }
  function away(then) { if (camera.leaving) return; menu.leave(); root.classList.remove('still'); input.ready(); $('touch').classList.add('on'); // thumbs may land in the dark moment
    camera.close(() => { ride_(); then?.(); if (document.hidden) pause(); }); }
  function go() {
    if (busy || menu.open !== 'start') return;
    window.rideLoad?.accept?.(ctx.time.id, Math.abs(ride.s - ride.route.toLoop('south', 4395)) < 400 ? 'lake' : 'city');
    wake(); audio.zone('city'); widen(); guard();
    if (get('pindi-steer') === 'tilt') tilt(true).then(ok => { if (!ok) put('pindi-steer', null); }); away();
  }
  function on() { if (menu.open !== 'pause') return; wake(); widen(); guard(); away(); }
  function pause() {
    if (!playing) return; playing = false; input.stop(); rig.pause(); root.classList.remove('riding'); root.classList.add('still'); $('note').classList.remove('on'); $('touch').classList.remove('on'); mark.classList.remove('on'); seen = 0; hints.stop(); ctx.hud?.hide?.();
    camera.show(['bike', 'street']); menu.enter('pause'); volume();
  }
  $('ride').onclick = go; $('resume').onclick = on;
  addEventListener('keydown', e => {
    if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.code === 'Escape' || e.code === 'KeyP') { if (playing) pause(); else if (!menu.back() && menu.open === 'pause') on(); }
    else if (e.code === 'KeyV') sound(!loud());
    else if (e.code === 'KeyM') { if (playing) map.next(); else if (menu.open === 'pause') map.next(true); }
    else if (!playing && e.code === 'KeyN') night();
    else if (!playing && e.code === 'Enter' && !(e.target instanceof HTMLElement && e.target.closest('button,a'))) { if (menu.open === 'start') go(); else on(); }
  });
  document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); volume(); });
  addEventListener('pagehide', () => pause());

  /** a gamepad moves through the screens too */
  let held = true; function pad(dt) {
    const g = input.gamepad(); if (!g) return; const b = i => !!g.buttons[i]?.pressed;
    if (map.big) { map.pad(g, dt); const any = b(0) || b(1) || b(8) || b(9); if (any && !held) { if (b(8)) map.next(); else map.close(); } held = any; return; }
    if (menu.open === 'pause' && b(8) && !held) { held = true; return map.next(true); }
    const y = Math.round((g.axes[1] ?? 0) * 0.8), d = b(13) || b(15) || y > 0 ? 1 : b(12) || b(14) || y < 0 ? -1 : 0, any = d || b(0) || b(1) || b(8) || b(9);
    if (any && !held) { root.classList.add('keys'); if (d) menu.step(d); else if (b(1)) menu.back(); else if (b(9)) { if (menu.open === 'start') go(); else on(); } else document.activeElement?.click?.(); }
    held = !!any; if (playing) input.pad[9] = b(9); // the press that rode on must not pause again
  }

  return {
    menu, input, camera, phone, map, get playing() { return playing; }, pause, go,
    /** the first screen. name: another word on the button, for example after a restart in mid ride */
    start(name = 'Ride') { label = name; root.classList.add('still'); this.ready(); menu.enter('start');
      const load = window.rideLoad;
      load?.firstPicture?.();
      if (load?.ready?.() && load.pressed) { go(); const c = $('start').classList; c.toggle('quick', c.contains('off')); setTimeout(() => c.remove('pressed'), 500); } // pressed long ago: the words of this screen are not painted just to fade away
    },
    ready() { busy = false; menu.paint(); $('start').classList.add('ready'); $('ride').textContent = label; $('ride').disabled = false; if (menu.open === 'start' && !menu.page) $('ride').focus({ preventScroll: true }); },
    /** tests ride without a screen */
    bench() { playing = true; root.classList.add('riding'); },
    read: dt => input.read(dt, ride),
    update(dt) { camera.update(dt); if (playing) { map.update(dt); const g = input.gamepad(); if (g) input.press(g, 8, () => map.next()); hints.update(dt, ride.v, ride.v > LIFT.from + 0.2 && ride.v < LIFT.to - 0.6 && Math.abs(ride.leanTotal) < 0.25); if (seen > 0 && (seen -= dt) <= 0) mark.classList.remove('on'); if (quiet > 0 && (quiet -= dt) <= 0) $('note').classList.remove('on'); } else if (menu.open) pad(dt); },
  };
}
