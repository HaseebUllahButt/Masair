// The start and pause screens. Each shows one button, and one small thing at a time: the choices of one group, or
// the settings. Plain HTML, so it works with keys, mouse, thumbs, a gamepad and a screen reader.
import { get, put } from './store.js';
import { savePlace } from '../core/lost.js';
import { nearest } from '../ride/hud.js';
const near = (ride, way, s) => Math.abs(ride.s - ride.route.toLoop(way, s)) < 400;
const $ = id => document.getElementById(id);
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; if (tag === 'button') e.type = 'button'; return e; };

export function createMenu(ctx, { ride, rig, camera, traffic, quality, phone, api, loading }) {
  void quality;
  // A tap on a place moves on to the time, and then the first screen comes back.
  // ---- the choices. now: the present one. set: what a tap does. line: how it reads under the Ride button ----
  const G = {
    place: { name: 'Start', opts: [['city', 'Saddar'], ['lake', 'Rawal Lake']], now: () => near(ride, 'south', 4395) ? 'lake' : near(ride, 'north', 160) ? 'city' : '', // neither, after a reload half way
      set: v => { loading(); const lake = v === 'lake'; ride.go(ride.route.toLoop(lake ? 'south' : 'north', lake ? 4395 : 160), lake ? -3.4 : -4); ride.v = 0; rig.sync(true); traffic?.reset?.(); camera.moved(); } },
    time: { name: 'Time', opts: [['golden', 'Golden hour'], ['night', 'Night']], now: () => ctx.time.id, set: v => { put('pindi-time', v); ctx.time.set(v); } },
    sound: { name: 'Sound', opts: [['on', 'On'], ['off', 'Off']], now: () => get('pindi-sound', 'on'), set: v => api.sound(v === 'on') },
    traffic: { name: 'Traffic', opts: [['quiet', 'Quiet'], ['normal', 'Normal'], ['rush', 'Rush']], now: () => get('pindi-traffic', phone ? 'quiet' : 'normal'), set: v => { put('pindi-traffic', v); traffic?.setLevel?.(v); } },
    falls: { name: 'Crashes', opts: [['full', 'Real'], ['gentle', 'Gentle']], now: () => get('pindi-falls', 'full'), set: v => { put('pindi-falls', v === 'gentle' ? v : null); if (ride.crash) ride.crash.full = v === 'full'; } },
    view: { name: 'View', opts: [['fp', 'From the bike'], ['chase', 'From behind']], now: () => rig.mode === 'fp' ? 'fp' : 'chase', set: v => { rig.mode = v; rig.sync(true); } },
    map: { name: 'Small map', opts: [['small', 'On'], ['off', 'Off']], now: () => get('pindi-map', 'small'), set: v => api.map(v) },
    motion: { name: 'Motion', opts: [['full', 'Full'], ['less', 'Less']], now: () => get('pindi-motion', 'full'), set: v => put('pindi-motion', v === 'less' ? v : null) }, // the ride reads it: src/ride
    buzz: { name: 'Vibration', opts: [['on', 'On'], ['off', 'Off']], now: () => get('pindi-buzz', 'on'), set: v => put('pindi-buzz', v === 'off' ? v : null) },
    steer: { name: 'Steer', opts: [['thumb', 'Thumb'], ['tilt', 'Tilt']], now: () => get('pindi-steer', 'thumb'), set: async v => { put('pindi-steer', v === 'tilt' ? v : null); if (!await api.tilt(v === 'tilt')) { put('pindi-steer', null); say('This phone does not allow tilt.'); } paint(); } },
    screen: { name: 'Screen', opts: [['side', 'Sideways'], ['free', 'Any way']], now: () => get('pindi-screen', 'side'), set: v => put('pindi-screen', v === 'free' ? v : null) },
    picture: { name: 'Picture', opts: [['auto', 'Auto'], ['low', 'Light'], ['medium', 'Medium'], ['high', 'Fine'], ['ultra', 'Best']], now: () => get('pindi-quality', 'auto'),
      set: v => { put('pindi-quality', v === 'auto' ? null : v); savePlace(ride.s, ride.lat, ride.frame.street ? [ride.pos.x, ride.pos.z, ride.heading] : null); location.reload(); } },
  };
  const text = g => G[g].opts.find(o => o[0] === G[g].now())?.[1] ?? nearest(ride);
  const settings = at => [...(at === 'pause' ? ['time'] : []), 'sound', 'traffic', 'falls', 'view', 'map', 'motion', ...(phone && navigator.vibrate ? ['buzz'] : []), ...(phone ? ['steer'] : []), ...(phone && screen.orientation?.lock ? ['screen'] : []), 'picture'];

  // ---- one screen, one page of it at a time ----
  let open = null, page = null, from = null, note = '';
  const veil = () => $(open), panel = () => veil()?.querySelector('.panel');
  const say = t => { note = t; };
  /** page: null, 'settings' or a group. focus: a [data-id] to stand on */
  function show(p, focus) {
    if (!open) return; const box = panel(), was = page; page = p; veil().classList.toggle('deep', !!p); veil().classList.toggle('dark', p === 'settings'); veil().scrollTop = 0; box.replaceChildren();
    if (p === 'settings') {
      const list = el('div', 'list'); for (const g of settings(open)) {
        const b = el('button', 'set'); b.dataset.id = g; b.append(el('span', '', G[g].name), el('b', '', text(g))); const two = G[g].opts.length === 2;
        if (!two) b.classList.add('more');
        b.onclick = () => { note = ''; if (two) { G[g].set(G[g].opts.find(o => o[0] !== G[g].now())[0]); paint(); } else show(g); }; list.append(b);
      }
      box.append(list);
    } else if (p) {
      const list = el('div', 'opts'), back = was === 'settings' ? 'settings' : null; list.setAttribute('role', 'radiogroup'); list.setAttribute('aria-label', G[p].name);
      for (const [v, t] of G[p].opts) {
        const b = el('button', 'opt', t), on = G[p].now() === v; b.dataset.id = b.dataset.set = `${p}:${v}`; b.setAttribute('role', 'radio'); b.setAttribute('aria-checked', String(on)); if (on) focus ??= b.dataset.id;
        b.onclick = () => { const change = G[p].now() !== v; if (p === 'place') show('time'); else show(back, p); if (change) { G[p].set(v); paint(); } }; list.append(b);
      }
      box.append(list); from = back;
    }
    if (p) { const foot = el('div', 'foot'), n = el('span', 'line'), b = el('button', 'word', 'Back'); n.setAttribute('role', 'status'); b.dataset.id = 'back'; b.onclick = () => back(); foot.append(n, b); box.append(foot); }
    paint(); stand(focus);
  }
  /** one step back; false if there is none */
  function back() { if (!page) return false; const p = page; note = ''; if (p !== 'settings' && from) show(from, p); else show(null, p); return true; }
  function paint() {
    for (const b of document.querySelectorAll('.set')) b.lastChild.textContent = text(b.dataset.id);
    for (const b of document.querySelectorAll('.now')) b.textContent = b.dataset.id === 'place' ? text('place') + ',' : text(b.dataset.id).toLowerCase();
    $('soundBtn').setAttribute('aria-pressed', String(G.sound.now() === 'on'));
    const n = page === 'settings' && panel()?.querySelector('.line'); if (n) n.textContent = note;
  }
  const buttons = () => [...veil().querySelectorAll('button'), $('soundBtn')].filter(b => !b.disabled && b.getClientRects().length && getComputedStyle(b).visibility !== 'hidden');
  /** a quiet focus: the ring shows only for people who use keys (html.keys) */
  function stand(id) { const b = (id && veil().querySelector(`[data-id="${id}"]`)) || (page ? panel().querySelector('button') : $(open === 'start' ? 'ride' : 'resume')); b?.focus({ preventScroll: true }); }
  function step(d) { const all = buttons(), i = all.indexOf(document.activeElement); all[(i + d + all.length) % all.length]?.focus(); }

  for (const b of document.querySelectorAll('.veil [data-open]')) b.onclick = () => show(b.dataset.open);
  for (const v of document.querySelectorAll('.veil')) v.addEventListener('click', e => { if (e.target === v || e.target.classList.contains('card')) back(); }); // a tap beside the choices closes them
  document.addEventListener('keydown', e => { document.documentElement.classList.toggle('keys', true); if (!open || e.ctrlKey || e.metaKey || e.altKey) return; const d = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key]; if (d) { e.preventDefault(); step(d); } });
  document.addEventListener('pointerdown', () => document.documentElement.classList.remove('keys'));
  traffic?.setLevel?.(G.traffic.now()); paint();

  return {
    get open() { return open; }, get page() { return page; }, paint, back, step, show,
    enter(name) { open = name; page = null; veil().classList.remove('off', 'quick'); show(null); },
    leave() { if (page) show(null); veil()?.classList.add('off'); document.activeElement?.blur?.(); },
    gone() { open = null; },
  };
}
