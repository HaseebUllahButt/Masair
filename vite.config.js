import { defineConfig } from 'vite';
import { existsSync, readFileSync } from 'fs';

const pages = { main: 'index.html' };
for (const p of ['models.html', 'city.html']) if (existsSync(new URL(p, import.meta.url))) pages[p.split('.')[0]] = p;

// A built worker sits in assets/, one folder below the page, so './map/' from a worker would miss. Inside
// workers the base folder is worked out from the worker's own address; the game can then live in any folder.
const workerBase = {
  name: 'worker-base', apply: 'build', enforce: 'pre',
  transform(code, id) { return /\/src\/.*\.js$/.test(id.split('?')[0]) && code.includes('import.meta.env') ? { code: code.replace(/import\.meta\.env\??\.BASE_URL/g, "new URL('../', self.location.href).href"), map: null } : null; },
};

// The watcher skips public/map, so a running dev server does not learn about new map files and sends the page
// instead of them. This reads them from the disk each time: no restart is needed after a map change or a merge.
const freshMap = {
  name: 'fresh-map', apply: 'serve',
  configureServer(server) {
    server.middlewares.use((q, r, next) => {
      const m = /^\/map\/((?:[\w-]+\/)*[\w-]+\.(json|bin))$/.exec(q.url.split('?')[0]); if (!m) return next();
      let body; try { body = readFileSync(new URL('public/map/' + m[1], import.meta.url)); } catch { r.statusCode = 404; return r.end('no such map file'); }
      r.setHeader('content-type', m[2] === 'json' ? 'application/json' : 'application/octet-stream'); r.setHeader('cache-control', 'no-cache'); r.end(body);
    });
  },
};

export default defineConfig({
  base: './',
  plugins: [freshMap],
  // the map helpers rewrite many files in public/: do not reload riders' pages for that
  server: { port: 5200, strictPort: true, watch: { ignored: ['**/public/map/**', '**/shots/**', '**/tools/**', '**/docs/**'] } },
  worker: { format: 'es', plugins: () => [workerBase] },
  build: { target: 'es2022', rollupOptions: { input: pages } },
});
