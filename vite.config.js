import { defineConfig } from 'vite';
import { build } from 'rolldown';
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'fs';
import { createHash } from 'crypto';
import { execFileSync } from 'child_process';
import { join } from 'path';
import { FORMAT, SMALL, pack, packHills } from './src/core/small.js';
import { buildRoute } from './src/core/route.js';
import { MARGIN } from './src/city/sizes.js';
import { unpack as unpackLand } from './src/core/maps.js';
import { pack as packLand } from './tools/map/steps.mjs';

import { roads } from './tools/ui/roads.mjs';
import { roadCell } from './tools/map/town/client.mjs';
import { packCell } from './src/town/cell.js';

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

// The roads for the small map as one file, made from the map with each build (tools/ui/roads.mjs). It loads after Ride.
const roadMap = {
  name: 'road-map',
  config(_, { command }) { roadMap.text = command === 'build' ? JSON.stringify(roads().data) : ''; roadMap.file = roadMap.text ? `roads-${createHash('sha256').update(roadMap.text).digest('hex').slice(0, 8)}.json` : 'roads.json'; return { define: { __ROADS__: JSON.stringify(roadMap.file) } }; },
  configResolved(c) { roadMap.out = c.build.outDir; },
  configureServer(server) { server.middlewares.use('/map/roads.json', (q, r) => { r.setHeader('content-type', 'application/json'); r.setHeader('cache-control', 'no-cache'); r.end(JSON.stringify(roads().data)); }); },
  closeBundle() { if (roadMap.text && existsSync(join(roadMap.out, 'index.html'))) writeFileSync(join(roadMap.out, 'map', roadMap.file), roadMap.text); },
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
// Ignore stale phone copies if a wall sheet or ground picture changes.
const previewSource = name => (['diff', 'nor_gl'].includes(name) ? 'models/' : 'low/') + name;
const previews = () => Object.entries(JSON.parse(readFileSync(new URL('tools/core/phone.json', import.meta.url))))
  .filter(([name, hash]) => existsSync(new URL('public/tex/first/' + name + '.webp', import.meta.url)) &&
    createHash('sha256').update(readFileSync(new URL('public/tex/' + previewSource(name) + '.webp', import.meta.url))).digest('hex').startsWith(hash))
  .map(([name]) => previewSource(name));
const packed = () => { const at = f => new URL(f, import.meta.url), was = JSON.parse(readFileSync(at('tools/core/avif.json'))); return Object.keys(was).filter(n => { const same = existsSync(at(`public/tex/${n}.avif`)) && createHash('sha256').update(readFileSync(at(`public/tex/${n}.webp`))).digest('hex').slice(0, 12) === was[n]; if (!same) console.warn(`${n}.webp changed: pack it again with tools/core/avif.py`); return same; }); };
if (JSON.parse(readFileSync(new URL('tools/core/sky.json', import.meta.url))).sum !== ['tools/core/sky-paint.js', 'tools/core/sky.py', 'src/look/palette.js'].reduce((h, f) => h.update(readFileSync(new URL(f, import.meta.url))), createHash('sha256')).digest('hex').slice(0, 12)) console.warn('the colours of the sky changed: paint it again with tools/core/sky.mjs');
/** the map pieces that the usual start needs, as one file: the same window as the first plan (city/desk.js) at the place where a new ride begins (main.js) */
function usual() {
  const J = f => JSON.parse(readFileSync(new URL('public/map/' + f, import.meta.url))), route = buildRoute(J('route.json')), p = route.loop.at(route.toLoop('north', 160)), { chunks, chunkSize: S } = J('index.json'), out = (id, k, v) => Math.max(0, Math.abs((+id.split('_')[k] + .5) * S - v) - S / 2);
  const ids = chunks.filter(id => Math.hypot(out(id, 0, p.x), out(id, 1, p.z)) < 480 + MARGIN), text = JSON.stringify(Object.fromEntries(ids.map(id => [id, J(`chunks/${id}.json`)]))); return { ids, text, file: 'usual-' + createHash('sha256').update(text).digest('hex').slice(0, 8), land: landRound(p) };
}
/** the land round that place, 2.2 km to each side and 3.2 km up the road, cut from the whole land: maps.js says who waits for the rest */
function landRound(p) {
  const at = f => new URL('public/map/' + f, import.meta.url), m = JSON.parse(readFileSync(at('terrain.json'))), b = readFileSync(at('height.bin')), d = unpackLand(m, b.buffer.slice(b.byteOffset, b.byteOffset + b.length));
  const cut = (v, o, n) => Math.min(n - 1, Math.max(0, Math.floor((v - o) / m.step))), i = cut(p.x - 2200, m.x0, m.nx), j = cut(p.z - 3200, m.z0, m.nz), nx = cut(p.x + 2200, m.x0, m.nx) - i + 1, nz = cut(p.z + 2200, m.z0, m.nz) - j + 1, h = new Int32Array(nx * nz);
  for (let z = 0; z < nz; z++) for (let x = 0; x < nx; x++) h[z * nx + x] = Math.round(d[(j + z) * m.nx + i + x] * 200); const data = packLand(h, nx); return { data, at: { i, j, nx, nz, file: `land-${createHash('sha256').update(data).digest('hex').slice(0, 8)}.bin` } };
}
const numbered = {
  name: 'numbered-files', apply: 'build',
  config: () => { const { ids, file, land } = numbered.usual ??= usual(); return { define: { __FILES__: JSON.stringify(numbered.list ??= versions()), __USUAL__: JSON.stringify({ ids, file, land: land.at }) } }; },
  configResolved(c) { numbered.out = c.build.outDir; },
  transformIndexHtml: html => html.replace('map/height.bin', 'map/' + numbered.usual.land.at.file).replace('<link rel="preload" as="fetch" crossorigin href="./map/fine.bin">\n', '').replace('<link rel="preload" as="fetch" crossorigin href="./map/index.json">', all => all + '\n' + all.replace('index', numbered.usual.file)).replace(/map\/(\w+)\.json/g, (all, n) => SMALL.includes(n) ? `map/${n}.${FORMAT}.bin` : all).replace(/(href="\.\/)((?:map|tex|audio)\/(?:\w+\/)*)([\w.-]+)"/g, (all, a, folder, file) => numbered.list[folder] ? `${a}${folder}${file}?v=${numbered.list[folder]}"` : all),
  closeBundle() { if (!existsSync(join(numbered.out, 'versions.json')) && !existsSync(join(numbered.out, 'index.html'))) return; /* the build failed: its own message counts */ for (const n of SMALL) writeFileSync(join(numbered.out, `map/${n}.${FORMAT}.bin`), pack(JSON.parse(readFileSync(join(numbered.out, `map/${n}.json`))))); // the long lists as small files
    const town = join(numbered.out, 'map/town');
    for (const id of JSON.parse(readFileSync(join(town, 'index.json'))).cells) {
      const cell = JSON.parse(readFileSync(join(town, id + '.json')));
      writeFileSync(join(town, id + '.steps.json'), JSON.stringify(packCell(roadCell(cell))));
    }
    writeFileSync(join(numbered.out, `map/${numbered.usual.file}.json`), numbered.usual.text); writeFileSync(join(numbered.out, 'map/' + numbered.usual.land.at.file), numbered.usual.land.data);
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
      // a shader that the card has already (src/core/early.js)
      ['const program = gl.createProgram();', 'let program = gl.createProgram();'],
      ['const glVertexShader = WebGLShader( gl, gl.VERTEX_SHADER, vertexGlsl );', 'const made = gl.made?.( vertexGlsl, fragmentGlsl ); if ( made ) { gl.deleteProgram( program ); program = made; }\n\tconst glVertexShader = made ? null : WebGLShader( gl, gl.VERTEX_SHADER, vertexGlsl );'],
      ['const glFragmentShader = WebGLShader(', 'const glFragmentShader = made ? null : WebGLShader('],
      ['gl.attachShader( program, glVertexShader );', 'if ( ! made ) $&'],
      ['gl.attachShader( program, glFragmentShader );', 'if ( ! made ) $&'],
      ['gl.linkProgram( program );', 'if ( ! made ) $&'],
      ['const program = setProgram( camera, scene, geometry, material, object );', '$&\n\t\t\t_this.many?.( program, object, textures );'],
      ['renderer.renderInstances( drawStart, drawCount, object.count );', '$& _this.many?.( program, null );'],
      // places and colours that the shaders read from many.js's picture of numbers do not go to the card a second time
      ['attributes.update( object.instanceMatrix, gl.ARRAY_BUFFER );', 'if ( object.instanceMatrix.direct !== true ) $&'],
      ['attributes.update( object.instanceColor, gl.ARRAY_BUFFER );', 'if ( object.instanceMatrix.direct !== true ) $&'],
      ["'attribute vec2 uv;',", "parameters.wide ? 'attribute vec4 uv;' : 'attribute vec2 uv;',"],
      ['function updateCommonMaterialProperties( material, parameters ) {', '$&\n\t\t\tparameters = parameters.was ?? parameters;'],
    ]) { if (code.split(a).length !== 2) throw new Error('three.js changed, look at the plugin shared-shaders: ' + a); code = code.replace(a, () => b.replace('$&', a)); }
    return { code, map: null };
  } },
};

// What this game never uses of three.js stays out of the built game: headsets, a filter for reflections (look/sky.js has its own), and the texts of
// materials that no file in src/ makes. The sources run with all of three.js. Each kind of material and its texts:
const THREE_ = new URL('node_modules/three/', import.meta.url).pathname, TEXTS = { MeshPhong: ['meshphong_vert', 'meshphong_frag', 'lights_phong_fragment', 'lights_phong_pars_fragment'], MeshToon: ['meshtoon_vert', 'meshtoon_frag', 'lights_toon_fragment', 'lights_toon_pars_fragment', 'gradientmap_pars_fragment'], MeshMatcap: ['meshmatcap_vert', 'meshmatcap_frag'], MeshNormal: ['meshnormal_vert', 'meshnormal_frag'], LineDashed: ['linedashed_vert', 'linedashed_frag'], Sprite: ['sprite_vert', 'sprite_frag'], Points: ['points_vert', 'points_frag', 'map_particle_fragment', 'map_particle_pars_fragment'], Shadow: ['shadow_vert', 'shadow_frag'], MeshPhysical: ['transmission_fragment', 'transmission_pars_fragment', 'iridescence_fragment', 'iridescence_pars_fragment', 'clearcoat_pars_fragment'] };
const lean = {
  /** every name of three.js that a file of the game asks for */
  names() {
    if (lean.used) return lean.used; const used = lean.used = new Set(), had = new Set(), read = t => { for (const [, f] of t.matchAll(/from\s*['"]three\/addons\/([^'"]+)['"]/g)) if (!had.has(f)) { had.add(f); read(readFileSync(THREE_ + 'examples/jsm/' + f, 'utf8')); } for (const [, l] of t.matchAll(/import\s*\{([^}]*)\}\s*from\s*['"]three['"]/g)) for (const w of l.split(',')) used.add(w.trim().split(/\s+as\s+/)[0]); for (const [, a] of t.matchAll(/import\s*\*\s*as\s*(\w+)\s*from\s*['"]three['"]/g)) for (const [, n] of t.matchAll(new RegExp('\\b' + a + '\\??\\.(\\w+)', 'g'))) used.add(n); };
    (function walk(d) { for (const f of readdirSync(d, { withFileTypes: true })) if (f.isDirectory()) { if (f.name !== 'dev') walk(join(d, f.name)); } else if (/\.js$/.test(f.name)) read(readFileSync(join(d, f.name), 'utf8')); })(new URL('src', import.meta.url).pathname); for (const p of Object.values(pages)) { const t = readFileSync(new URL(p, import.meta.url), 'utf8'); read(t); for (const [, f] of t.matchAll(/<script[^>]* src="\.?\/?(src\/[^"]+)"/g)) read(readFileSync(new URL(f, import.meta.url), 'utf8')); } return used;
  },
  cut(code) {
    const once = (from, to) => { if (code.split(from).length !== 2) throw new Error('three.js changed, look at lean in vite.config.js: ' + from); code = code.replace(from, () => to); }, part = (name, to) => { const a = code.search(new RegExp(`^class ${name}\\b`, 'm')), b = code.indexOf('\n}\n', a); if (a < 0) throw new Error('three.js changed, look at lean in vite.config.js: ' + name); code = code.slice(0, a) + to + code.slice(b + 2); };
    part('WebXRDepthSensing', ''); part('WebXRManager', 'class WebXRManager extends EventDispatcher { constructor() { super(); this.enabled = this.isPresenting = false; this.cameraAutoUpdate = true; } hasDepthSensing() { return false; } getDepthSensingMesh() { return null; } getEnvironmentBlendMode() {} getCamera() {} updateCamera() {} setAnimationLoop() {} dispose() {} }');
    if (!lean.names().has('PMREMGenerator')) part('PMREMGenerator', "class PMREMGenerator { constructor() { throw new Error( 'This build has no PMREMGenerator: see lean in vite.config.js' ); } }");
    for (const [kind, texts] of Object.entries(TEXTS)) if (!lean.names().has(kind + 'Material')) for (const t of texts) { const name = new RegExp(`^\\t${t}: ([\\w$]+)`, 'm').exec(code)?.[1], text = name && new RegExp(`^(?:var|const) ${name.replace('$', '\\$')} = .*;$`, 'm').exec(code)?.[0]; if (!text) throw new Error('three.js changed, look at lean in vite.config.js: ' + t); once(text, `const ${name} = '';`); }
    return code;
  },
  plugin: { name: 'lean-three', apply: 'build', transform: { filter: { id: /three[\\/]build[\\/]three\.module\.js/ }, handler: code => ({ code: lean.cut(code).replace(/export \{([^}]*)\} from '\.\/three\.core\.js';/, (_, l) => `export { ${l.split(',').map(w => w.trim()).filter(w => core.names.has(w)).join(', ')} } from './three.core.js';`), map: null }) } },
};
// The core of three.js: the page and the workers read the same file, and it holds only what they use. Before, each kind of worker carried its own copy.
const core = {
  name: 'one-three', apply: 'build', enforce: 'pre',
  async buildStart() {
    if (core.file) return; const at = THREE_ + 'build/three.core.js', all = /export \{([^}]*)\}/.exec(readFileSync(at, 'utf8'))[1].split(',').map(w => w.trim().split(/\s+as\s+/).pop()).filter(Boolean), page = lean.cut(readFileSync(THREE_ + 'build/three.module.js', 'utf8')), own = /import \{([^}]*)\} from '\.\/three\.core\.js';/.exec(page), text = page.replace(own[0], '').replace(/export \{[^}]*\} from '\.\/three\.core\.js';/, ''), words = new Set(text.match(/[A-Za-z_]\w*/g));
    core.names = new Set(all.filter(n => lean.names().has(n) || words.has(n) && new RegExp(`\\b${n}\\b`).test(own[1])));
    const { output } = await build({ input: 'core', plugins: [{ name: 'core', resolveId: id => id === 'core' ? id : null, load: id => id === 'core' ? `export { ${[...core.names].join(', ')} } from ${JSON.stringify(at)}` : null }], write: false, output: { format: 'es', minify: true } }); core.code = output[0].code; core.file = `three.core-${createHash('sha256').update(core.code).digest('hex').slice(0, 8)}.js`;
  },
  resolveId: id => /three\.core\.js$/.test(id) ? { id: 'pindi-three-core', external: true } : null,
  renderChunk(code) {
    if (!code.includes('pindi-three-core')) return null; const l = [...code.matchAll(/(?:import|export)\s*(\{[^}]*\}|\*[^'"]*)\s*from\s*['"]pindi-three-core['"]/g)].flatMap(m => m[1][0] === '*' ? ['*'] : m[1].slice(1, -1).split(',').map(w => w.trim().split(/\s+as\s+/)[0]).filter(Boolean)), lost = l.filter(n => !core.names.has(n)); if (lost.length) throw new Error('The small core of three.js lacks: ' + lost.join(', ') + '. Look at lean.names in vite.config.js');
    return { code: code.replaceAll('pindi-three-core', './' + core.file), map: null };
  },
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
const PLANS = ['virtual:first-plan', 'virtual:second-plan', 'virtual:side-plan'], firstPlan = {
  name: 'first-plan', resolveId: id => PLANS.includes(id) ? id.replace('virtual:', '/virtual/') + '.js' : null,
  async load(id) {
    const part = PLANS.findIndex(p => id === p.replace('virtual:', '/virtual/') + '.js'); const k = part === 2 ? 0 : part; if (k < 0) return null; if (this.meta.watchMode || firstPlan.serve) return 'export default null'; const at = f => new URL(f, import.meta.url).pathname, sum = createHash('sha256');
    const all = dir => { for (const f of readdirSync(at(dir), { withFileTypes: true }).sort((a, b) => a.name < b.name ? -1 : 1)) if (f.isDirectory()) all(dir + f.name + '/'); else if (/\.(js|mjs|json)$/.test(f.name)) sum.update(dir + f.name).update(readFileSync(at(dir + f.name))); };
    for (const d of ['src/city/', 'src/core/', 'src/landmarks/', 'src/look/lake/', 'public/map/']) all(d); sum.update(readFileSync(at('public/tex/city/sheet.json'))).update(readFileSync(at('tools/core/first_plan.mjs')));
    const store = at('node_modules/.cache/pindi-first-plan/'), kept = `${store}${sum.digest('hex').slice(0, 16)}-${k + 1}.json`; let text = existsSync(kept) ? readFileSync(kept, 'utf8') : '';
    if (!text) {
      // Both parts of the first window come from the same planning run.
      const pending = firstPlan.pending ??= new Map();
      if (!pending.has(kept)) pending.set(kept, import('./tools/core/first_plan.mjs').then(m => m.plan(k + 1)));
      text = await pending.get(kept);
      mkdirSync(store, { recursive: true }); for (const f of readdirSync(store).slice(12)) rmSync(store + f, { force: true }); writeFileSync(kept, text); }
    if (!k) {
      const { later, order, ...front } = JSON.parse(text);
      text = JSON.stringify(part === 2 ? later : { ...front, split: true });
    }
    return `export default JSON.parse(${JSON.stringify(text)})`;
  },
  configResolved(c) { firstPlan.serve = c.command === 'serve'; },
};

export default defineConfig({
  base: './',
  plugins: [roadMap, freshMap, numbered, sharing, lean.plugin, core, coreFile, early, firstPlan],
  define: { __PREVIEWS__: JSON.stringify(previews()), __AVIF__: JSON.stringify(packed()) },
  optimizeDeps: { rolldownOptions: { plugins: [sharing] } }, // the dev server packs three.js by itself
  // the map helpers rewrite many files in public/: do not reload riders' pages for that
  server: { port: 5200, strictPort: true, watch: { ignored: ['**/public/map/**', '**/shots/**', '**/tools/**', '**/docs/**'] } },
  worker: { format: 'es', plugins: () => [workerBase, lean.plugin, core, firstPlan] },
  build: { target: 'es2022', rollupOptions: { input: pages } },
});
