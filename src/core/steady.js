// Ask again for a file when the browser drops the request. Chrome and Brave stop every open
// download when a network appears or goes away (a VPN, a container, a phone that changes from
// Wi-Fi to mobile). The body is read here too, because it can stop half way.
const plain = globalThis.fetch.bind(globalThis), WAITS = [300, 1000, 2000, 4000, 8000];
globalThis.fetch = async (what, how) => {
  if (!globalThis.location) return plain(what, how); // Node tests
  const url = new URL(typeof what === 'string' || what instanceof URL ? what : what.url, globalThis.location.href);
  if (url.origin !== globalThis.location.origin || (how?.method ?? what.method ?? 'GET') !== 'GET') return plain(what, how);
  for (let n = 0; ; n++) {
    try {
      const r = await plain(what, how); if (r.status >= 500 && n < WAITS.length) throw Error('server ' + r.status);
      const body = await r.arrayBuffer(); return new Response(r.status === 204 || r.status === 304 ? null : body, { status: r.status, statusText: r.statusText, headers: { 'content-type': r.headers.get('content-type') ?? '' } });
    } catch (e) { if (how?.signal?.aborted || n >= WAITS.length) throw e; await new Promise(ok => setTimeout(ok, WAITS[n])); }
  }
};
