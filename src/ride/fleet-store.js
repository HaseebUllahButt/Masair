// The finished vehicles of the last start, 19 MB in the browser's own store (IndexedDB). Everything here may fail
// (a private window, a full disk): then the vehicles are built again, as in a first start.
const open = () => new Promise((ok, no) => {
  const q = indexedDB.open('pindi-vehicles', 1), late = setTimeout(() => no(Error('slow store')), 1500); // some browsers never answer
  q.onupgradeneeded = () => q.result.createObjectStore('parts');
  q.onsuccess = () => { clearTimeout(late); ok(q.result); }; q.onerror = q.onblocked = () => { clearTimeout(late); no(q.error ?? Error('no store')); };
});
async function use(mode, work) {
  const db = await open();
  try { return await new Promise((ok, no) => { const t = db.transaction('parts', mode), q = work(t.objectStore('parts')); t.oncomplete = () => ok(q?.result); t.onerror = t.onabort = () => no(t.error ?? Error('store')); }); } finally { db.close(); }
}
/** all vehicles in their order, or nothing when a part is missing */
export async function readKept(build) {
  if (!build) return null;
  try {
    const parts = (await use('readonly', s => s.getAll())).filter(p => p.build === build); if (!parts.length || parts.length !== parts[0].of) return null;
    return parts.flatMap(p => p.cars).sort((a, b) => a.at - b.at);
  } catch { return null; }
}
/** answers when the browser has its own copy, so that the lists may be sent away. saved: when it is on the disk */
export async function keep(build, part, of, cars) {
  const none = { saved: Promise.resolve() }; if (!build) return none;
  try {
    const db = await open(), t = db.transaction('parts', 'readwrite'); t.objectStore('parts').put({ build, of, cars }, `${build} ${part}/${of}`);
    return { saved: new Promise(ok => { t.oncomplete = t.onerror = t.onabort = () => { db.close(); ok(); }; }) };
  } catch { return none; } // the next start builds them again
}
/** the vehicles of older builds go */
export async function clearKept(build) { if (build) try { await use('readwrite', s => s.clear()); } catch { /* nothing kept */ } }
