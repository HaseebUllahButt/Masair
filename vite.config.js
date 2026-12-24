import { defineConfig } from 'vite';
import { existsSync } from 'fs';

const pages = { main: 'index.html' };
for (const p of ['models.html', 'city.html']) if (existsSync(new URL(p, import.meta.url))) pages[p.split('.')[0]] = p;

export default defineConfig({
  base: './',
  // the map helpers rewrite many files in public/: do not reload riders' pages for that
  server: { port: 5200, strictPort: true, watch: { ignored: ['**/public/map/**', '**/shots/**', '**/tools/**', '**/docs/**'] } },
  worker: { format: 'es' },
  build: { target: 'es2022', rollupOptions: { input: pages } },
});
