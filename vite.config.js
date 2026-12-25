import { defineConfig } from 'vite';
import { existsSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'fs';
import { createHash } from 'crypto';
import { join } from 'path';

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

// Files in public/ keep their names, so a browser could use an old map with a new game. Each folder gets a number
// made from its contents. The game asks for map/route.json?v=<number> (core/steady.js), so the browser can keep a
// file for a year and still never uses an old one. versions.json tells the server which numbers are right.
const OFFLINE = ['map/terrain.bin']; // only the map tools and checks read it
function versions(dir = new URL('public/', import.meta.url).pathname, folder = '', out = {}) {
  const sum = createHash('sha256'); let files = 0;
  for (const f of readdirSync(dir + folder, { withFileTypes: true }).sort((a, b) => a.name < b.name ? -1 : 1)) {
    const name = folder + f.name;
    if (f.isDirectory()) versions(dir, name + '/', out);
    else if (!OFFLINE.includes(name)) { sum.update(f.name).update(readFileSync(dir + name)); files++; }
  }
  if (files && folder) out[folder] = sum.digest('hex').slice(0, 8);
  return out;
}
// The pictures that also exist as AVIF. tools/core/avif.json holds a number of the WebP file that each one was made with:
// a picture that changed since then goes out as WebP until somebody packs it again.
const packed = () => { const at = f => new URL(f, import.meta.url), was = JSON.parse(readFileSync(at('tools/core/avif.json'))); return Object.keys(was).filter(n => { const same = existsSync(at(`public/tex/${n}.avif`)) && createHash('sha256').update(readFileSync(at(`public/tex/${n}.webp`))).digest('hex').slice(0, 12) === was[n]; if (!same) console.warn(`${n}.webp changed: pack it again with tools/core/avif.py`); return same; }); };
const numbered = {
  name: 'numbered-files', apply: 'build',
  config: () => ({ define: { __FILES__: JSON.stringify(numbered.list ??= versions()) } }),
  configResolved(c) { numbered.out = c.build.outDir; },
  transformIndexHtml: html => html.replace(/(href="\.\/)((?:map|tex|audio)\/(?:\w+\/)*)([\w.-]+)"/g, (all, a, folder, file) => numbered.list[folder] ? `${a}${folder}${file}?v=${numbered.list[folder]}"` : all),
  closeBundle() { for (const f of OFFLINE) rmSync(join(numbered.out, f), { force: true }); writeFileSync(join(numbered.out, 'versions.json'), JSON.stringify(numbered.list)); },
};

export default defineConfig({
  base: './',
  plugins: [freshMap, numbered],
  define: { __AVIF__: JSON.stringify(packed()) },
  // the map helpers rewrite many files in public/: do not reload riders' pages for that
  server: { port: 5200, strictPort: true, watch: { ignored: ['**/public/map/**', '**/shots/**', '**/tools/**', '**/docs/**'] } },
  worker: { format: 'es', plugins: () => [workerBase] },
  build: { target: 'es2022', rollupOptions: { input: pages } },
});
