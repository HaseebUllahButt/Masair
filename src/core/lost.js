// The ride never ends in a stuck picture. A phone may take the graphics card away at any time: another app,
// too little memory, a long pause. Much of the city is freed once it is on the card, so it cannot be sent
// again. The safe way back is a fresh page at the saved place; the browser still has all the files.
//   const keep = createKeeper(canvas, renderer); keep.where = () => ({ s, lat }); loop = keep.guard(loop)
const AT = 'pindi-at', LOST = 'pindi-lost', store = globalThis.sessionStorage; // this tab only: a new visit starts at Saddar
const get = k => { try { return JSON.parse(store.getItem(k)); } catch { return null; } }, put = (k, v) => { try { store.setItem(k, JSON.stringify(v)); } catch { /* private window */ } };

/** the place this tab was at before the page was loaded again, or null */
export function savedPlace() { const a = get(AT); return Array.isArray(a) && (a.length === 2 || a.length === 5) && a.every(Number.isFinite) ? { s: a[0], lat: a[1], at: a.length === 5 ? a.slice(2) : null } : null; }
/** at: [x, z, heading] on a town street, where a place on Murree Road says nothing */
export function savePlace(s, lat, at) { if (Number.isFinite(s) && Number.isFinite(lat)) put(AT, [Math.round(s), +lat.toFixed(1), ...(at?.every(Number.isFinite) ? at.map(v => +v.toFixed(2)) : [])]); }
/** how often the graphics card was lost in this tab in the last ten minutes */
export function losses() { const l = get(LOST); return Array.isArray(l) ? l.filter(t => Date.now() - t < 6e5).length : 0; }

export function createKeeper(canvas, renderer) {
  let over = false, faults = 0, next = 0; const api = { where: null, back: losses() > 0, onStop: null, get over() { return over; } };
  const save = () => { const w = api.where?.(); if (w) savePlace(w.s, w.lat, w.at); };
  function say(title, text, button) {
    let box = document.getElementById('lost'); if (!box) { box = document.createElement('div'); box.id = 'lost'; box.className = 'veil'; box.style.cssText = 'z-index:9;background:#16121a;grid-template-columns:1fr;align-content:center;justify-items:center;text-align:center'; box.setAttribute('role', 'status'); document.body.append(box); }
    const h = document.createElement('h1'), p = document.createElement('p'), d = document.createElement('div'); h.textContent = title; h.style.justifyContent = 'center'; p.textContent = text; d.append(h, p);
    if (button) { const b = document.createElement('button'); b.textContent = button === true ? 'Ride on' : button; b.onclick = () => { b.disabled = true; b.textContent = 'One moment'; location.reload(); }; d.append(b); } box.replaceChildren(d); box.querySelector('button')?.focus();
  }
  function stop() { over = true; renderer.setAnimationLoop(null); save(); try { api.onStop?.(); } catch { /* the sound may be gone too */ } }
  function lost() {
    if (over) return; stop(); const often = losses(); say('One moment', 'Your ride comes back to the same place.');
    const go = () => { if (document.hidden) return document.addEventListener('visibilitychange', go, { once: true });
      const list = (get(LOST) ?? []).filter?.(t => Date.now() - t < 6e5) ?? []; put(LOST, [...list, Date.now()]);
      if (often < 2) setTimeout(() => location.reload(), 700); // a short rest lets the phone tidy up first
      else say('A short rest', 'Your phone is busy with other things. Close some apps, then ride on from the same place.', true); }; go();
  }
  canvas.addEventListener('webglcontextlost', lost);
  /** a newer page of the game has begun (tabs.js): this one stops, is silent and gives the graphics card free. A click begins it again at the same place */
  api.rest = () => {
    globalThis.rideLoad?.finish(); // a page that still loads must not begin again by itself: it would stop the newer one (index.html)
    if (!over) stop(); say('Masair runs in another tab', 'Click to go on here.', 'Go on here'); const box = document.getElementById('lost'); box.style.cursor = 'pointer'; box.onclick = e => { if (e.target.tagName !== 'BUTTON') box.querySelector('button').click(); };
    addEventListener('keydown', e => e.stopPropagation(), true); // the keys of the ride sleep too. The button still takes Enter
    try { renderer.forceContextLoss(); } catch { /* it was lost before */ }
  };
  /** the same loop, but the first fault that comes twice ends it */
  api.guard = loop => now => {
    if (over) return; if (now > next) { next = now + 3000; save(); }
    try { loop(now); faults = 0; } catch (e) { if (over || renderer.getContext().isContextLost()) return; console.error(e); if (++faults < 2) return; stop(); say('One moment', 'The ride stopped here. It can go on from the same place.', true); }
  };
  addEventListener('pagehide', () => { if (!over) save(); }); document.addEventListener('visibilitychange', () => { if (document.hidden && !over) save(); });
  if (api.back) { const p = document.getElementById('intro'); if (p) p.textContent = 'One moment. Your ride comes back to the same place.'; }
  return api;
}
