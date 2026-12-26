import { defineConfig } from 'vite';
import { build } from 'rolldown';
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'fs';
import { createHash } from 'crypto';
import { execFileSync } from 'child_process';
import { join } from 'path';
import { FORMAT, SMALL, pack, packHills } from './src/core/small.js';
import { buildRoute } from './src/core/route.js';
import { MARGIN } from './src/city/sizes.js';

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
const OFFLINE = ['map/terrain.bin', 'map/terrain_fine.bin']; // only the map tools and checks read it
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
if (JSON.parse(readFileSync(new URL('tools/core/sky.json', import.meta.url))).sum !== ['tools/core/sky-paint.js', 'tools/core/sky.py', 'src/look/palette.js'].reduce((h, f) => h.update(readFileSync(new URL(f, import.meta.url))), createHash('sha256')).digest('hex').slice(0, 12)) console.warn('the colours of the sky changed: paint it again with tools/core/sky.mjs');
/** the map pieces that the usual start needs, as one file: the same window as the first plan (city/desk.js) at the place where a new ride begins (main.js) */
function usual() {
  const J = f => JSON.parse(readFileSync(new URL('public/map/' + f, import.meta.url))), route = buildRoute(J('route.json')), p = route.loop.at(route.toLoop('north', 160)), { chunks, chunkSize: S } = J('index.json'), out = (id, k, v) => Math.max(0, Math.abs((+id.split('_')[k] + .5) * S - v) - S / 2);
  const ids = chunks.filter(id => Math.hypot(out(id, 0, p.x), out(id, 1, p.z)) < 480 + MARGIN), text = JSON.stringify(Object.fromEntries(ids.map(id => [id, J(`chunks/${id}.json`)]))); return { ids, text, file: 'usual-' + createHash('sha256').update(text).digest('hex').slice(0, 8) };
}
const numbered = {
  name: 'numbered-files', apply: 'build',
  config: () => { const { ids, file } = numbered.usual ??= usual(); return { define: { __FILES__: JSON.stringify(numbered.list ??= versions()), __USUAL__: JSON.stringify({ ids, file }) } }; },
  configResolved(c) { numbered.out = c.build.outDir; },
  transformIndexHtml: html => html.replace('<link rel="preload" as="fetch" crossorigin href="./map/index.json">', all => all + '\n' + all.replace('index', numbered.usual.file)).replace(/map\/(\w+)\.json/g, (all, n) => SMALL.includes(n) ? `map/${n}.${FORMAT}.bin` : all).replace(/(href="\.\/)((?:map|tex|audio)\/(?:\w+\/)*)([\w.-]+)"/g, (all, a, folder, file) => numbered.list[folder] ? `${a}${folder}${file}?v=${numbered.list[folder]}"` : all),
  closeBundle() { if (!existsSync(join(numbered.out, 'versions.json')) && !existsSync(join(numbered.out, 'index.html'))) return; /* the build failed: its own message counts */ for (const n of SMALL) writeFileSync(join(numbered.out, `map/${n}.${FORMAT}.bin`), pack(JSON.parse(readFileSync(join(numbered.out, `map/${n}.json`))))); // the long lists as small files
    writeFileSync(join(numbered.out, `map/${numbered.usual.file}.json`), numbered.usual.text);
    { const f = readFileSync(join(numbered.out, 'tex/core/hills.bin')); writeFileSync(join(numbered.out, `tex/core/hills.${FORMAT}.bin`), packHills(f.buffer.slice(f.byteOffset, f.byteOffset + f.length))); }
    for (const f of OFFLINE) rmSync(join(numbered.out, f), { force: true }); writeFileSync(join(numbered.out, 'versions.json'), JSON.stringify(numbered.list));
    // the picture behind the Ride button is taken from the finished game, so it always fits. PINDI_STILL=0 keeps the saved ones
    try { execFileSync(process.execPath, [new URL('tools/still.mjs', import.meta.url).pathname, numbered.out], { stdio: 'inherit', timeout: 300000 }); } catch (e) { console.warn('The street picture was not made anew, the saved one stays:', e.message); } },
};

// Two lines for three.js, so that several materials can share one shader (src/core/share.js). The files of the package stay as they are.
const sharing = {
  name: 'shared-shaders', transform: { filter: { id: /three[\\/]build[\\/]three\.module\.js/ }, handler(code) {
    for (const [a, b] of [
      ['customProgramCacheKey: material.customProgramCacheKey()\n\n\t\t};', "$&\n\t\tif ( typeof material.tune === 'function' ) { const was = { ...parameters }; material.tune( parameters, object ); parameters.was = was; }"],
      ['const program = setProgram( camera, scene, geometry, material, object );', '$&\n\t\t\t_this.many?.( program, object, textures );'],
      ['renderer.renderInstances( drawStart, drawCount, object.count );', '$& _this.many?.( program, null );'],
      ["'attribute vec2 uv;',", "parameters.wide ? 'attribute vec4 uv;' : 'attribute vec2 uv;',"],
      ['function updateCommonMaterialProperties( material, parameters ) {', '$&\n\t\t\tparameters = parameters.was ?? parameters;'],
    ]) { if (code.split(a).length !== 2) throw new Error('three.js changed, look at the plugin shared-shaders: ' + a); code = code.replace(a, () => b.replace('$&', a)); }
    return { code, map: null };
  } },
};

// three.js itself: the page and the workers read the same file. Before, each kind of worker carried its own copy.
const core = {
  name: 'one-three', apply: 'build', enforce: 'pre',
  async buildStart() { if (core.file) return; const { output } = await build({ input: new URL('node_modules/three/build/three.core.js', import.meta.url).pathname, write: false, treeshake: false, output: { format: 'es', minify: true } }); core.code = output[0].code; core.file = `three.core-${createHash('sha256').update(core.code).digest('hex').slice(0, 8)}.js`; },
  resolveId: id => /three\.core\.js$/.test(id) ? { id: 'pindi-three-core', external: true } : null,
  renderChunk: code => code.includes('pindi-three-core') ? { code: code.replaceAll('pindi-three-core', './' + core.file), map: null } : null,
};
const coreFile = {
  name: 'one-three-file', apply: 'build',
  generateBundle() { this.emitFile({ type: 'asset', fileName: 'assets/' + core.file, source: core.code }); },
  transformIndexHtml: () => [{ tag: 'link', attrs: { rel: 'modulepreload', crossorigin: true, href: './assets/' + core.file }, injectTo: 'head-prepend' }],
};

// The page starts with src/begin.js, which waits for the first painted picture. The game's own files are already on the way then.
const early = {
  name: 'early-files', apply: 'build',
  transformIndexHtml: { order: 'post', handler(html, { bundle }) {
    const game = Object.values(bundle ?? {}).find(c => c.facadeModuleId?.endsWith('/src/main.js')); if (!game || !html.includes('streetStill')) return html;
    const all = new Set(), add = c => { if (!c || all.has(c.fileName)) return; all.add(c.fileName); for (const f of c.imports) add(bundle[f]); }; add(game);
    return [...all].filter(f => !html.includes(f)).map(f => ({ tag: 'link', attrs: { rel: 'modulepreload', crossorigin: true, href: './' + f }, injectTo: 'head' }));
  } },
};

// The plan of the streets at the first start and the one after it are made with each build, so they always fit (src/city/first-plan.js). They take
// 4 and 8 s and stay in node_modules/.cache until the city or its map changes. From the sources the game has none, and the city worker plans itself.
const PLANS = ['virtual:first-plan', 'virtual:second-plan'], firstPlan = {
  name: 'first-plan', resolveId: id => PLANS.includes(id) ? id.replace('virtual:', '/virtual/') + '.js' : null,
  async load(id) {
    const k = PLANS.findIndex(p => id === p.replace('virtual:', '/virtual/') + '.js'); if (k < 0) return null; if (this.meta.watchMode || firstPlan.serve) return 'export default null'; const at = f => new URL(f, import.meta.url).pathname, sum = createHash('sha256');
    const all = dir => { for (const f of readdirSync(at(dir), { withFileTypes: true }).sort((a, b) => a.name < b.name ? -1 : 1)) if (f.isDirectory()) all(dir + f.name + '/'); else if (/\.(js|mjs|json)$/.test(f.name)) sum.update(dir + f.name).update(readFileSync(at(dir + f.name))); };
    for (const d of ['src/city/', 'src/core/', 'src/landmarks/', 'src/look/lake/', 'public/map/']) all(d); sum.update(readFileSync(at('public/tex/city/sheet.json'))).update(readFileSync(at('tools/core/first_plan.mjs')));
    const store = at('node_modules/.cache/pindi-first-plan/'), kept = `${store}${sum.digest('hex').slice(0, 16)}-${k + 1}.json`; let text = existsSync(kept) ? readFileSync(kept, 'utf8') : '';
    if (!text) { text = await (await import('./tools/core/first_plan.mjs')).plan(k + 1); mkdirSync(store, { recursive: true }); for (const f of readdirSync(store).slice(12)) rmSync(store + f, { force: true }); writeFileSync(kept, text); }
    return `export default JSON.parse(${JSON.stringify(text)})`;
  },
  configResolved(c) { firstPlan.serve = c.command === 'serve'; },
};

export default defineConfig({
  base: './',
  plugins: [freshMap, numbered, sharing, core, coreFile, early, firstPlan],
  define: { __AVIF__: JSON.stringify(packed()) },
  optimizeDeps: { rolldownOptions: { plugins: [sharing] } }, // the dev server packs three.js by itself
  // the map helpers rewrite many files in public/: do not reload riders' pages for that
  server: { port: 5200, strictPort: true, watch: { ignored: ['**/public/map/**', '**/shots/**', '**/tools/**', '**/docs/**'] } },
  worker: { format: 'es', plugins: () => [workerBase, core, firstPlan] },
  build: { target: 'es2022', rollupOptions: { input: pages } },
});
