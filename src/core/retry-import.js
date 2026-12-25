// Chromium remembers a failed module URL for the life of the page. Use the
// exact hashed file from its load error and change only the query string.
// Never execute an arbitrary URL from a script exception.
export async function retryImport(load) {
  for (const delay of [300, 1000, 2000, 4000]) {
    try { return await load(); }
    catch (error) {
      const match = /^(?:Failed to fetch dynamically imported module: |error loading dynamically imported module: )(https?:\/\/\S+)$/i.exec(error.message);
      if (!(error instanceof TypeError) || !match) throw error;
      const url = new URL(match[1]);
      if (url.origin !== location.origin || !url.pathname.endsWith('.js')) throw error;
      await new Promise(ok => setTimeout(ok, delay));
      url.searchParams.set('retry', String(delay));
      load = () => import(/* @vite-ignore */ url.href);
    }
  }
  return load();
}

// Prefetch and use must share the same attempt, including its retries.
export function modules(files) {
  for (const [key, load] of Object.entries(files)) {
    let pending;
    files[key] = () => pending ??= retryImport(load).catch(e => { pending = undefined; throw e; }); // the next one who asks tries again
  }
  return files;
}
