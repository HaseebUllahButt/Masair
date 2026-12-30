// One ride at a time in a browser. Two pages with the game share the graphics card, and the sound of a forgotten one goes on in another window.
// So a page that starts, or is looked at for the first time, tells all others. They stop, and wait for a click (core/lost.js).

/** rest: called once, when a newer page has begun */
export function onlyTab(rest) {
  if (typeof BroadcastChannel === 'undefined') return;
  const line = new BroadcastChannel('masair'); let since = 0;
  const begin = () => { if (since || document.hidden) return; since = Date.now() + Math.random(); document.removeEventListener('visibilitychange', begin); line.postMessage(since); };
  // Two pages can begin at the same moment: the later one stays, and it says so again to a page that did not hear it.
  line.onmessage = ({ data }) => { if (since > data) { line.postMessage(since); return; } line.close(); document.removeEventListener('visibilitychange', begin); rest(); };
  document.addEventListener('visibilitychange', begin); begin();
}
