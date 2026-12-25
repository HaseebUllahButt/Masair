// What a worker has built for the first place of a ride stays in the browser's own store, so the next start at that
// place only reads it. The key holds a sum of the worker's file and of the maps: a new game never finds old pieces.
// Everything here may fail (a private window, a full disk). Then the piece is built, as in a first start.
const code = /-([\w-]{8})\.js/.exec(globalThis.location?.href ?? '')?.[1], maps = typeof __FILES__ === 'undefined' ? '' : Object.entries(__FILES__).filter(e => /^(map|tex\/city)/.test(e[0])).map(e => e[1]).join('');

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
    async get(key, most) { if (!mine || !await open(most)) return null; return new Promise(ok => { try { const q = db.transaction('p').objectStore('p').get(mine + key); q.onsuccess = () => ok(q.result ?? null); q.onerror = () => ok(null); } catch { ok(null); } }); },
    /** answers when the browser has its own copy, so that the lists may be sent away */
    async put(key, value, most) { if (!mine || !await open(most) || n > most) return; try { n++; const t = db.transaction('p', 'readwrite'); t.onabort = t.onerror = e => e.preventDefault?.(); t.objectStore('p').put(value, mine + key); } catch { /* the next start builds it */ } },
  };
}
