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
const own = (build, group) => IDBKeyRange.bound(`${build} ${group} `, `${build} ${group} ~`);
/** are all groups there, whole? */
export async function hasKept(build) {
  if (!build) return false;
  try { const keys = await use('readonly', s => s.getAllKeys()); return ['first', 'grids', 'rest'].every(g => { const own = keys.filter(k => k.startsWith(`${build} ${g} `)); return own.length > 0 && own.length === +(/of(\d+)/.exec(own[0])?.[1] ?? 0); }); } catch { return false; }
}
/** the vehicles of one group in their order */
export async function readKept(build, group) { return (await use('readonly', s => s.getAll(own(build, group)))).flat().sort((a, b) => a.at - b.at); }
/** answers when the browser has its own copy, so that the lists may be sent away */
let db, saved = [];
export async function keep(build, group, part, of, cars) {
  if (!build) return;
  try {
    const t = (await (db ??= open())).transaction('parts', 'readwrite'); t.objectStore('parts').put(cars, `${build} ${group} ${part} of${of}`);
    saved.push(new Promise(ok => { t.oncomplete = t.onerror = t.onabort = ok; }));
  } catch { /* the next start builds them again */ }
}
/** everything is on the disk */
export const allSaved = () => Promise.all(saved);
/** the vehicles of older builds go */
export async function clearKept(build) { if (build) try { await use('readwrite', s => s.clear()); } catch { /* nothing kept */ } }
