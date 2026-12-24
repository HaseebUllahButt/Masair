import { defineConfig } from 'vite';
import { existsSync } from 'fs';

const pages = { main: 'index.html' };
for (const p of ['models.html', 'city.html']) if (existsSync(new URL(p, import.meta.url))) pages[p.split('.')[0]] = p;

// A built worker sits in assets/, one folder below the page, so './map/' from a worker would miss. Inside
// workers the base folder is worked out from the worker's own address; the game can then live in any folder.
const workerBase = {
  name: 'worker-base', apply: 'build', enforce: 'pre',
  transform(code, id) { return /\/src\/.*\.js$/.test(id.split('?')[0]) && code.includes('import.meta.env') ? { code: code.replace(/import\.meta\.env\??\.BASE_URL/g, "new URL('../', self.location.href).href"), map: null } : null; },
};

export default defineConfig({
  base: './',
  // the map helpers rewrite many files in public/: do not reload riders' pages for that
  server: { port: 5200, strictPort: true, watch: { ignored: ['**/public/map/**', '**/shots/**', '**/tools/**', '**/docs/**'] } },
  worker: { format: 'es', plugins: () => [workerBase] },
  build: { target: 'es2022', rollupOptions: { input: pages } },
});
