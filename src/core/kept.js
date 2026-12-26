// What a worker has built for the first place of a ride stays in the browser's own store, so the next start at that
// place only reads it. The key holds a sum of the worker's file and of the maps: a new game never finds old pieces.
// Everything here may fail (a private window, a full disk). Then the piece is built, as in a first start.
const code = /-([\w-]{8})\.js/.exec(globalThis.location?.href ?? '')?.[1], maps = typeof __FILES__ === 'undefined' ? '' : Object.entries(__FILES__).filter(e => /^(map|tex\/city)/.test(e[0])).map(e => e[1]).join('');

/** Writing waits until this worker had nothing to do for a second (12 s at most): during the start the disk work would hold up the picture */
const quiet = () => { let last = 0, timer = 0, first = 0; const work = []; const look = () => { const now = performance.now(); if (now - last < 1200 && now - first < 12000) { timer = setTimeout(look, 300); return; } timer = 0; for (const f of work.splice(0)) f(); };
  return { busy() { last = performance.now(); }, then(f) { this.busy(); if (!work.length) first = last; work.push(f); timer ||= setTimeout(look, 1200); } }; };
export const later = quiet();
/** most: how many pieces may lie there. A start needs about 60; tests that begin at many places may keep more */
export function keeper(name) {
  const mine = code && maps && globalThis.indexedDB ? `${name} ${code} ${maps} ` : null; let db = null, tried = null, n = 0;
  const open = most => tried ??= new Promise(ok => {
    const late = setTimeout(() => ok(null), 1500), q = indexedDB.open('pindi-pieces-' + name, 1); // some browsers never answer
    q.onupgradeneeded = () => q.result.createObjectStore('p');
    q.onerror = q.onblocked = () => { clearTimeout(late); ok(null); };
    q.onsuccess = () => {
      clearTimeout(late); db = q.result; db.onversionchange = () => db.close();
      const s = db.transaction('p', 'readwrite').objectStore('p'), k = s.getAllKeys(); k.onsuccess = () => { n = 0; for (const key of k.result) if (key.startsWith(mine)) n++; else s.delete(key); if (n > most) { s.clear(); n = 0; } }; ok(db);
    };
  }).catch(() => null);
  return {
    /** a first visit: nothing of this game is here */
    async empty(most) { if (!mine || !await open(most)) return true; return new Promise(ok => { try { const q = db.transaction('p').objectStore('p').count(); q.onsuccess = () => ok(q.result === 0); q.onerror = () => ok(true); } catch { ok(true); } }); },
    async get(key, most) { later.busy(); if (!mine || !await open(most)) return null; return new Promise(ok => { try { const q = db.transaction('p').objectStore('p').get(mine + key); q.onsuccess = () => ok(q.result ?? null); q.onerror = () => ok(null); } catch { ok(null); } }); },
    /** the value is copied at once, so that its lists may be sent away, and written a little later */
    async put(key, value, most) { if (!mine || !await open(most) || n > most) return; n++; const copy = structuredClone(value); later.then(() => { try { const t = db.transaction('p', 'readwrite'); t.onabort = t.onerror = e => e.preventDefault?.(); t.objectStore('p').put(copy, mine + key); } catch { /* the next start builds it */ } }); },
  };
}
