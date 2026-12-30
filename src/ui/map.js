// The map: small in the corner while riding, large over the pause. The bike looks up, the map turns under it. A worker paints one picture of
// the roads round the bike (map-paint.js); the page only moves and turns that picture, and only when it would move by a third of a pixel.
// Everything of it loads after Ride. New roads need no change here: tools/ui/roads.mjs.
import { SIGNS, desk } from './map-paint.js';
import { get, put } from './store.js';
const FILE = typeof __ROADS__ === 'undefined' ? 'roads.json' : __ROADS__;
const BIKE = .66, AHEAD = 130, FAR = .58, SPARE = 90; // where the bike stands in the height, metres ahead of it when it is slow, how much smaller all is at full speed, pixels that a picture is larger than needed
const STEP = .35, SIDE = Math.PI / 2, NAME = 'Murree Road';
const div = (cls, on) => { const e = document.createElement('div'); e.className = cls; on.append(e); return e; };
const sign = kind => `<svg viewBox="0 0 16 16"><circle cx="8" cy="8" r="8" fill="${SIGNS[kind][0]}"/><path fill="#f6e6cb" fill-rule="evenodd" d="${SIGNS[kind][1]}"/></svg>`;
const ARROW = '<svg viewBox="-10 -10 20 20"><path d="M0-8.5 6.6 7.4 0 3.9-6.6 7.4z" fill="#ffb46b" stroke="#1a1620" stroke-width="1.6" stroke-linejoin="round"/></svg>';

/** on: open() and close() of the large map, for the page round it */
export function createMap(ride, on) {
  const small = document.getElementById('map'), hole = small.querySelector('.hole'), label = small.querySelector('span'), big = document.getElementById('mapBig'), sheet = big.querySelector('canvas'), M = { big: false, get shown() { return get('pindi-map', 'small') !== 'off'; } };
  const roads = document.createElement('canvas'), brush = roads.getContext('bitmaprenderer'), press = sheet.getContext('bitmaprenderer'); hole.append(roads);
  const north = div('north', hole), arrow = div('arrow', hole), me = div('arrow', big); north.textContent = 'N'; arrow.innerHTML = me.innerHTML = ARROW;
  let W = 0, H = 0, k0 = 1, size = 0, facts = null, worker = null, own = null, begun = false, places = [], zoom = 1, first = true, clock = 0, said = null;
  let has = null, asked = false, was = { x: 1e9, z: 1e9, a: 0, k: 1 };

  // ---- the painter: a worker, or this page where a worker can not paint ----
  function begin() {
    if (begun) return; begun = true; const address = new URL('./map/' + FILE, document.baseURI).href, alone = () => { worker = null; desk(address).then(d => { own = d; got({ facts: d.facts }); }).catch(again); };
    const again = () => { begun = false; clock = 8; }; // no connection: a little later once more
    if (!globalThis.OffscreenCanvas) return alone();
    try { worker = new Worker(new URL('./map-worker.js', import.meta.url), { type: 'module' }); worker.onmessage = ({ data }) => data.lost ? (worker.terminate(), worker = null, facts ? alone() : again()) : got(data); worker.onerror = () => { worker?.terminate(); alone(); }; worker.postMessage({ address }); } catch { alone(); }
  }
  const ask = v => { if (worker) worker.postMessage(v); else own?.picture(v).then(image => got({ image, view: v })); };
  function got({ facts: f, image, view }) {
    if (f) { asked = drawing = false; facts = f; if (!places.length) places = f.places.map(p => { const el = div('sign', hole); el.innerHTML = sign(p.kind); return { ...p, el, on: false }; }); if (M.big) look(); return; }
    if (view.large) { drawing = false; if (!M.big) return image.close(); sheet.width = image.width; sheet.height = image.height; press.transferFromImageBitmap(image); drawn = view; place(); if (stale) look(); return; }
    asked = false; if (view.k !== k0) return image.close(); // the window changed meanwhile
    if (roads.width !== image.width) { roads.width = roads.height = image.width; } brush.transferFromImageBitmap(image); has = view; was.x = 1e9; if (first) { first = false; small.classList.add('ready'); }
  }

  // ---- the small map ----
  function fit() {
    W = hole.clientWidth; H = hole.clientHeight; if (!W) return; k0 = BIKE * H / AHEAD; size = Math.ceil(2 * (Math.hypot(W / 2, BIKE * H) / FAR + SPARE)); has = null; asked = false;
    Object.assign(roads.style, { width: size + 'px', height: size + 'px', left: W / 2 - size / 2 + 'px', top: H * BIKE - size / 2 + 'px' }); arrow.style.top = H * BIKE + 'px';
  }
  new ResizeObserver(fit).observe(hole);
  function street() {
    const S = ride.frame.street, { x, z } = ride.pos; let n = S ? S.name : NAME;
    if (!S && z < -11800) { let d = 1e9; for (const m of facts.main) for (let i = 0; i < m.p.length; i += 2) { const e = (m.p[i] - x) ** 2 + (m.p[i + 1] - z) ** 2; if (e < d) { d = e; n = m.name; } } }
    n = (n ?? '').split(';')[0].trim(); if (n !== said) { said = n; label.textContent = n && n[0].toUpperCase() + n.slice(1); }
  }
  M.update = dt => {
    clock -= dt; if (!facts) { if (clock < -1.5) begin(); return; } if (!M.shown || !W) return;
    if (clock <= 0) { clock = .4; street(); }
    const { x, z } = ride.pos, v = Math.abs(ride.v), want = 1 - (1 - FAR) * Math.min(1, Math.max(0, (v - 4) / 16)); zoom += (want - zoom) * Math.min(1, dt * .7);
    const a = ride.heading + SIDE, k = k0 * zoom;
    if (!asked && (!has || Math.hypot(x - has.x, z - has.z) * k0 > SPARE * .62)) { asked = true; const on = has ? SPARE * .55 / k0 : 0; ask({ x: x + Math.cos(ride.heading) * on, z: z + Math.sin(ride.heading) * on, k: k0, w: size, h: size, dpr: Math.min(2, devicePixelRatio || 1) }); }
    if (!has) return; const turn = a - was.a; if (Math.abs(x - was.x) + Math.abs(z - was.z) < STEP / k && Math.abs(turn) * H < STEP * 1.6 && Math.abs(k - was.k) * AHEAD < STEP) return;
    was.x = x; was.z = z; was.a = a; was.k = k; const c = Math.cos(a), s = Math.sin(a);
    roads.style.transform = `rotate(${-a}rad) scale(${zoom}) translate(${(has.x - x) * k0}px,${(has.z - z) * k0}px)`;
    for (const p of places) { const u = (p.x - x) * k, w = (p.z - z) * k, px = W / 2 + u * c + w * s, py = H * BIKE - u * s + w * c, seen = px > -9 && py > -9 && px < W + 9 && py < H + 9; if (seen) p.el.style.transform = `translate(${px}px,${py}px)`; if (seen !== p.on) { p.on = seen; p.el.classList.toggle('on', seen); } }
    // N at the edge, where north is
    const nx = -s, ny = -c, t = Math.min(nx > 0 ? (W / 2 - 10) / nx : nx < 0 ? (W / 2 - 10) / -nx : 1e9, ny > 0 ? (H * (1 - BIKE) - 9) / ny : ny < 0 ? (H * BIKE - 10) / -ny : 1e9); north.style.transform = `translate(${W / 2 + nx * t}px,${H * BIKE + ny * t}px)`;
  };
  M.set = v => { put('pindi-map', v === 'off' ? v : null); document.documentElement.classList.toggle('nomap', v === 'off'); was.x = 1e9; said = null; clock = 0; big.querySelector('[data-id=corner] b').textContent = M.shown ? 'On' : 'Off'; };

  // ---- the large map: x, z in the middle, k pixels in a metre ----
  let view = { x: 0, z: 0, k: .3 }, drawn = null, drawing = false, stale = false; const held = new Map(), edge = (v, a, b) => Math.min(b, Math.max(a, v));
  const least = () => facts ? Math.min(innerWidth / (facts.box[2] - facts.box[0] + 1200), innerHeight / (facts.box[3] - facts.box[1] + 1200)) : .05;
  /** far out the whole city fills the screen, near by one may look past its edge */
  const inside = (v, i, dots) => { const half = dots / 2 / view.k, more = 600 + half * (1 - least() / view.k), a = facts.box[i] - more + half, b = facts.box[i + 2] + more - half; return a > b ? (a + b) / 2 : edge(v, a, b); };
  function look() {
    if (!M.big) return; if (facts) { view.k = edge(view.k, least(), 3); view.x = inside(view.x, 0, innerWidth); view.z = inside(view.z, 1, innerHeight); }
    place(); if (!facts || drawing) { stale = true; return; } stale = false; drawing = true; ask({ ...view, w: innerWidth, h: innerHeight, dpr: Math.min(2, devicePixelRatio || 1), large: true });
  }
  /** the last picture where it belongs now, until the next one is there */
  function place() {
    if (drawn) { sheet.style.width = drawn.w + 'px'; sheet.style.height = drawn.h + 'px'; const f = view.k / drawn.k; sheet.style.transform = `translate(${(innerWidth - drawn.w) / 2 + (drawn.x - view.x) * view.k}px,${(innerHeight - drawn.h) / 2 + (drawn.z - view.z) * view.k}px) scale(${f})`; }
    me.style.transform = `translate(${innerWidth / 2 + (ride.pos.x - view.x) * view.k}px,${innerHeight / 2 + (ride.pos.z - view.z) * view.k}px) rotate(${ride.heading + SIDE}rad)`;
  }
  const move = (x, y) => { view.x -= x / view.k; view.z -= y / view.k; look(); };
  /** the place under x, y stays there */
  const grow = (f, x = innerWidth / 2, y = innerHeight / 2) => { const k = edge(view.k * f, least(), 3), d = 1 / view.k - 1 / k; view.x += (x - innerWidth / 2) * d; view.z += (y - innerHeight / 2) * d; view.k = k; look(); };
  M.open = () => { if (M.big) return; M.big = true; begin(); view = { x: ride.pos.x, z: ride.pos.z, k: Math.max(.16, innerHeight / 3600) }; drawn = null; big.classList.add('on'); M.set(M.shown ? 'small' : 'off'); look(); big.querySelector('[data-id=shut]').focus({ preventScroll: true }); };
  M.close = () => { if (!M.big) return; M.big = false; held.clear(); big.classList.remove('on'); if (press && drawn) { sheet.width = sheet.height = 1; drawn = null; } on.close(); };
  /** the key M: small, large, off. paused: straight to the large one */
  M.next = paused => { if (M.big) { M.set('off'); M.close(); } else if (M.shown || paused) on.open(); else M.set('small'); };
  M.pad = (g, dt) => { const a = i => { const v = g.axes[i] ?? 0; return Math.abs(v) > .15 ? v : 0; }, x = a(0) || a(2), y = a(1) || a(3), f = (g.buttons[7]?.value ?? 0) - (g.buttons[6]?.value ?? 0); if (x || y) move(-x * 700 * dt, -y * 700 * dt); if (f) grow(Math.exp(f * 1.6 * dt)); };
  small.onclick = () => on.open(); big.querySelector('[data-id=shut]').onclick = () => M.close(); big.querySelector('[data-id=corner]').onclick = () => M.set(M.shown ? 'off' : 'small');
  sheet.parentNode.addEventListener('wheel', e => { e.preventDefault(); if (M.big) grow(Math.exp(-edge(e.deltaMode ? e.deltaY * 30 : e.deltaY, -160, 160) * .0022), e.clientX, e.clientY); }, { passive: false });
  sheet.addEventListener('pointerdown', e => { e.preventDefault(); sheet.setPointerCapture(e.pointerId); held.set(e.pointerId, [e.clientX, e.clientY]); });
  sheet.addEventListener('pointermove', e => {
    const p = held.get(e.pointerId); if (!p) return; const q = [e.clientX, e.clientY], o = [...held].find(([id]) => id !== e.pointerId)?.[1]; held.set(e.pointerId, q);
    if (!o) return move(q[0] - p[0], q[1] - p[1]); const was = Math.hypot(p[0] - o[0], p[1] - o[1]), now = Math.hypot(q[0] - o[0], q[1] - o[1]); view.x -= (q[0] - p[0]) / 2 / view.k; view.z -= (q[1] - p[1]) / 2 / view.k; grow(now / Math.max(20, was), (q[0] + o[0]) / 2, (q[1] + o[1]) / 2); // two fingers
  });
  for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) sheet.addEventListener(n, e => held.delete(e.pointerId));
  addEventListener('resize', () => { if (M.big) look(); });
  // the large map takes the keys before the screens under it
  addEventListener('keydown', e => {
    if (!M.big || e.ctrlKey || e.metaKey || e.altKey) return; e.stopImmediatePropagation(); document.documentElement.classList.add('keys'); const d = { ArrowLeft: [90, 0], ArrowRight: [-90, 0], ArrowUp: [0, 90], ArrowDown: [0, -90] }[e.key];
    if (d) { e.preventDefault(); move(...d); } else if (e.key === '+' || e.key === '=') grow(1.35); else if (e.key === '-') grow(1 / 1.35); else if (!e.repeat && (e.code === 'Escape' || e.code === 'KeyP')) M.close(); else if (!e.repeat && e.code === 'KeyM') M.next();
  }, true);
  M.set(M.shown ? 'small' : 'off'); return M;
}
