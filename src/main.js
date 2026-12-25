import * as THREE from 'three';
import { createCtx } from './core/ctx.js';
import { buildRoute } from './core/route.js';
import { createGround } from './core/chunks.js';
import { Pace } from './core/quality.js';
import { loadCity, loadModels, loadMetro } from './core/optional.js';
import { Post } from './look/post.js';
import { Ride, autopilot } from './ride/ride.js';
import { RideRig } from './ride/camera.js';
import { Input } from './ride/input.js';
import { createHud } from './ride/hud.js';
import { buildBike } from './ride/bike.js';
import { createMenu } from './look/menu.js';
import { createKeeper, savedPlace } from './core/lost.js';
import { createAudio } from './audio/index.js';

const q = new URLSearchParams(location.search), $ = id => document.getElementById(id);
const test = q.has('shot') || q.has('bench') || q.has('auto');

async function start() {
  const canvas = $('view'), report = q.has('report') ? (await import('./core/report.js')).createReport(canvas) : null, ctx = await createCtx(canvas), { renderer, scene, camera, quality } = ctx, keep = createKeeper(canvas, renderer);
  // Count completed work, including the scene and shader stages after download.
  const mark = name => performance.mark('ride-'+name);
  const progress = (n, stage) => { if (stage == null) mark(n); window.rideLoad.show(n, stage); };
  window.rideLoad.quality(quality.level);
  progress(10);
  let started;
  ctx.started = new Promise(resolve => { started = resolve; });
  const modules = q.has('bare') ? [] : [loadCity(), loadModels(), loadMetro()];
  for (const [path, load] of Object.entries(EXTRAS)) if (!path.endsWith('/lake.js')) load();
  const terrain = ctx.loadMap('terrain'), index = ctx.loadMap('index');
  ctx.loadMap('metro');
  ctx.loadMap('stops').catch(() => {});
  const groundJob = createGround(ctx);
  const hills = EXTRAS['./look/hills.js']().then(m => m.createHills(ctx)).catch(e => { window.rideLoad.fail(); console.error('hills',e); });
  const route = buildRoute(await ctx.loadMap('route')); ctx.route = route;
  progress(20);
  const post = ctx.post = new Post(renderer, quality, ctx.sunRig), pace = new Pace(quality, s => { post.setScale(s); if (!test) localStorage.setItem('pindi-scale', s); });
  pace.scale = post.scale = test && !q.has('auto') && !q.has('bench') ? 1 : +(q.get('scale') ?? localStorage.getItem('pindi-scale') ?? quality.scale ?? 0.85);
  const fit = () => {
    const w = innerWidth, h = innerHeight, dpr = Math.min(devicePixelRatio || 1, 2), k = Math.min(1, Math.sqrt(quality.maxPixels / (w * h * dpr * dpr))) * dpr;
    renderer.setPixelRatio(dpr); renderer.setSize(w, h, false); camera.aspect = w / h; post.resize(w * k, h * k); post.fitScale = k;
  };
  addEventListener('resize', fit); fit();

  // ---- the rider ----
  const saved = test || q.has('s') ? null : savedPlace(), s0 = saved ? saved.s : q.has('s') ? route.toLoop(q.get('dir') ?? 'north', +q.get('s')) : route.toLoop('north', 160);
  const ride = new Ride(route, s0), bike = buildBike(ctx); scene.add(bike.root);
  const P = ride.path.at(s0), leftLane = -P.w / 2 + 0.25 + (P.w - 0.5) / P.lanes * 0.5; ride.lat = q.has('lat') ? +q.get('lat') : saved && Math.abs(saved.lat) < P.w / 2 - 0.4 ? saved.lat : test ? leftLane : 1.1 - P.w / 2; /* a new ride begins at the kerb */ ride.place(); if (q.has('v')) ride.v = +q.get('v');
  if (!test) ctx.startPos = { x: P.x, z: P.z };
  if (!test && !q.has('s')) keep.where = () => ({ s: ride.s, lat: ride.lat }); // any reload goes on from here
  const [cityMod, modelsMod, metroMod] = await Promise.all(modules);
  if (!q.has('bare') && (!cityMod || !modelsMod || !metroMod)) throw Error('Missing scenery');
  ctx.models = modelsMod?.MODELS ?? null;
  const cityJob = cityMod?.createCity?.(ctx).catch(e => { window.rideLoad.fail(); console.error('city', e.stack ?? e); });
  const ix = await index, S = ix.chunkSize;
  const first = ix.chunks.map(id => {
    const [i,j] = id.split('_').map(Number);
    return [Math.hypot((i+.5)*S-P.x,(j+.5)*S-P.z),id];
  }).filter(([d]) => d < 300 + S*.6).sort((a,b) => a[0]-b[0]);
  let done = 0;
  await Promise.all(first.map(async ([,id]) => {
    await ctx.loadMap('chunks/'+id);
    progress(20 + Math.floor(20 * ++done / first.length));
  }));
  ctx.terrain = await terrain;
  progress(45);
  const rig = new RideRig({ ride, bike, camera, mode: q.get('cam') ?? 'fp', still: q.has('shot') });
  bike.setMode?.(rig.mode);

  // ---- the world ----
  const ground = await groundJob; ctx.ground = ground; ground.on('add', () => { ctx.sunRig.soon = 6; });
  ground.update(ride.pos, 300, true);
  progress(55);
  if (!test) await new Promise(requestAnimationFrame);
  // The city worker can lay out the streets while the page builds the Metro.
  let city = null, tickN = 0; const metro = [];
  mark("metro");
  if (metroMod?.buildMetro) try { const g = metroMod.buildMetro(await ctx.loadMap('metro'), ctx); g.traverse(o => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; } }); scene.add(g); ctx.metro = g; g.updateMatrixWorld(true); g.traverse(o => { if (!o.isMesh) return; o.geometry.computeBoundingSphere(); metro.push([o, o.geometry.boundingSphere.center.clone().applyMatrix4(o.matrixWorld), o.geometry.boundingSphere.radius]); }); } catch (e) { console.error('metro', e); }
  mark("metro-built");
  const cullMetro = () => { for (const [o, c, r] of metro) o.visible = Math.hypot(c.x - ride.pos.x, c.z - ride.pos.z) - r < (o.name === 'concrete' ? quality.view * 1.25 : quality.view * 0.7); };
  // Traffic only needs the ground and Metro. Build its collision shapes while
  // the city worker plans nearby blocks and the ground worker fills the view.
  const trafficJob = EXTRAS['./ride/traffic.js']().then(m => { mark("traffic"); return m.createTraffic(ctx,{ride,ground,route,rig}); }).then(t => { mark("traffic-built"); return t; })
    .catch(e => { window.rideLoad.fail(); console.error('traffic',e); });
  const fill = setInterval(() => ground.update(ride.pos, 300, true), 16);
  progress(60);
  city = await cityJob;
  ctx.city = city;
  const sky = ctx.materials.city?.userData.uniforms?.uSky;
  if (sky) sky.value = 1.75;
  clearInterval(fill);
  progress(70);
  const extras = []; for (const [f, path] of [['createLake', './look/lake.js'], ['createHills', './look/hills.js'], ['createStreet', './core/street.js'], ['createNight', './look/night.js'], ['createTraffic', './ride/traffic.js']]) {
    if (f === 'createTraffic') { extras.push([f,await trafficJob]); continue; }
    if (f === 'createHills') { extras.push([f,await hills]); continue; }
    if (f === 'createLake' && !test && P.z > -7600) {
      // The lake is invisible until z=-8550. Avoid building its woods at the start.
      let pending = false;
      extras.push(['approach', { update() {
        if (pending || ride.pos.z > -6000) return;
        pending = true;
        EXTRAS[path]().then(m => m[f](ctx,{ride,ground,route,rig,background:true}))
          .then(lake => extras.push([f,lake])).catch(e => { window.rideLoad.fail(); console.error(f,e); });
      }}]);
      continue;
    }
    const m = EXTRAS[path]; if (m) try { extras.push([f, await (await m())[f](ctx, { ride, ground, route, rig })]); } catch (e) { console.error(f, e); }
  }
  const part = n => extras.find(e => e[0] === n)?.[1], traffic = part('createTraffic');
  const fwd = new THREE.Vector3(), eye = new THREE.Vector3(), audio = createAudio(), hud = createHud(ctx, ride); ride.audio = audio; ctx.hud = hud;
  // Switching the start from Saddar to the lake jumps beyond the loaded map.
  // Keep the bike stationary until the new ground, city and water are ready.
  let choosing = false;
  function changeStart() {
    choosing = true;
    $('start').classList.remove('ready');
    $('ride').disabled = $('tilt').disabled = true;
    $('ride').textContent = 'Loading';
    window.rideLoad.reset();
  }
  function checkStart() {
    const water = ride.pos.z > -8550 || !!ctx.lake;
    const road = ground.ready(), streets = !city || city.ready(ride.pos);
    if (!road || !streets || !water) {
      const n = (road ? 40 : 0) + (streets ? 35 : 0) + (water ? 20 : 0);
      progress(n, !road ? 'Loading the road' : !streets ? 'Loading shops' : 'Last touches');
      return;
    }
    if (!window.rideLoad.finish()) return;
    choosing = false;
    $('start').classList.add('ready');
    $('ride').textContent = 'Ride';
    $('ride').disabled = $('tilt').disabled = false;
  }
  let menu = null, playing = false, last = performance.now(), horn = false;

  // the slow change between golden and night: sky, sun or moon, film
  let lit = -1; const daylight = () => { const f = ctx.time.fade; if (f === lit) return; if ((f > 0 && !ctx.sky.prepare('night', 1)) || (f < 1 && !ctx.sky.prepare('golden', 1))) { ctx.time.hold(lit); return; } lit = f; ctx.sky.fade(f); ctx.sunRig.fade(f); post.night = f; };
  function frame(dt, moving) {
    ctx.uniforms.time.value += dt; ctx.time.update(dt); daylight(); const s = rig.render(); menu?.update(dt); menu?.settle(dt); eye.copy(camera.position); ride.fwd(fwd); if (rig.mode !== 'fp' || menu?.open) fwd.set(camera.matrixWorld.elements[8] * -1, 0, camera.matrixWorld.elements[10] * -1).normalize();
    if (tickN++ % 20 === 0) cullMetro(); if (!test && tickN > 90 && tickN % 5 === 0) ctx.sky.prepare(ctx.time.id === 'night' ? 'golden' : 'night', 1); // the other sky is painted bit by bit, ready for the N key
    renderer.info.reset(); // from here on everything is counted, the mirrors too
    ground.update(ride.pos); city?.update?.(ride.pos, dt, fwd); for (const [, e] of extras) e?.update?.(dt, moving, s); bike.update?.(s, dt);
    if (choosing) checkStart();
    ctx.sunRig.update(ride.pos, fwd, camera); const info = post.render(scene, camera); window.__stats = { ...info, all: renderer.info.render.calls, tex: renderer.info.memory.textures, geo: renderer.info.memory.geometries };
    return s;
  }
  // load what is near before anything is shown
  const settle = async (ms = 45000) => { const t0 = performance.now(); let still = 0; while (performance.now() - t0 < ms) { const added = ground.update(ride.pos, quality.view, true); city?.update?.(ride.pos, 0.016); const ok = ground.ready() && !added && (city?.ready?.(ride.pos) ?? true); still = ok ? still + 1 : 0; if (still > 3) return true; await new Promise(r => setTimeout(r, 1)); } return false; };
  progress(80);
  const shaders = renderer.compileAsync?.(scene, camera).catch(() => {});
  window.__settled = await settle();
  if (!window.__settled) throw Error('Scenery timeout');
  progress(90);
  if (!test) await new Promise(requestAnimationFrame);
  await shaders;
  progress(95);
  for (let i = 0; i < (test ? 4 : 2); i++) frame(0.016, false);

  mark("drawn");
  const G = window.__game = { get menu() { return menu; }, ctx, ride, rig, route, traffic, ground, city, post, pace, frame, settle, autopilot, THREE, part }; if (report) report.game = G;
  if (q.has('shot')) { ctx.sunRig.force = 2; if (q.has('front')) for (const f of q.get('front').split(',')) { const [id, d, l] = f.split('@'); traffic?.put(id, +d, l ? +l : undefined); } else traffic?.warp?.(6); for (let i = 0; i < 6; i++) { frame(0.016, false); await new Promise(requestAnimationFrame); } $('start').remove(); $('osm').style.opacity = q.has('clean') ? 0 : 1; window.__ready = true; return; }

  const input = new Input({ view: () => view(), pause: () => pause(playing), turn: () => playing && turn(), horn: on => { horn = on; audio.horn(on); }, enter: () => { if (menu.open === 'start') go(); else pause(false); } });
  const view = () => { rig.mode = rig.mode === 'fp' ? 'chase' : 'fp'; bike.setMode?.(rig.mode); rig.sync(true); };
  function turn() { hud.fade(async () => { const a = route.side(ride.s), p = ride.path.at(ride.s); if (a.dir === 'turn') return; const to = a.dir === 'north' ? 'south' : 'north', n = route[to].nearest(p.x, p.z); ride.go(route.toLoop(to, n.s), ride.lat); ride.v = 0; rig.sync(true); traffic?.reset?.(); }); }
  const phone = Input.isPhone(), pauseBtn = on => { $('pauseBtn').style.display = phone && on ? 'block' : 'none'; $('touch').classList.toggle('on', phone && on); };
  menu = createMenu(ctx, { ride, rig, bike, traffic, audio, quality, phone, changeStart });
  function go() { if (choosing || menu.open !== 'start') return; audio.start().then(() => audio.zone('city')).catch(e => console.warn('sound', e)); if (phone) document.documentElement.requestFullscreen?.().then(() => screen.orientation?.lock?.('landscape')).catch(() => {}); menu.close(() => { playing = true; rig.pause(); pauseBtn(true); }); }
  function pause(on, then) { if (menu.open === 'start' || on === (menu.open === 'pause')) return; if (on) { playing = false; rig.pause(); pauseBtn(false); menu.pause(); } else menu.close(() => { playing = true; rig.pause(); pauseBtn(true); then?.(); }); }
  const night = () => { ctx.time.toggle(); localStorage.setItem('pindi-time', ctx.time.id); menu.paint(); }; addEventListener('keydown', e => { if (e.code === 'KeyN' && !e.repeat) night(); });
  rig.onShift = () => audio.shift();
  if (!window.rideLoad.finish()) throw Error('Incomplete download');
  const rb = $('ride'); rb.disabled = false; rb.textContent = keep.back ? 'Ride on' : 'Ride'; if (keep.back) $('intro').textContent = 'You are back where you were.'; keep.onStop = () => audio.setMaster(0); started(); rb.onclick = go; $('resume').onclick = () => pause(false); $('pauseBtn').onclick = () => pause(true); $('turn').onclick = () => pause(false, turn); $('view2').onclick = () => pause(false, view);
  if (phone) { $('keys').textContent = 'Left thumb steers. Right thumb rides. Best with the phone sideways.'; $('tilt').hidden = false; $('tilt').onclick = async () => { await input.useTilt(); go(); }; }
  document.addEventListener('visibilitychange', () => { if (document.hidden && playing) pause(true); });

  const bench = q.has('bench') || q.has('auto'), log = []; if (bench) { $('start').remove(); playing = true; } else menu.start(); const speed = +(q.get('speed') ?? 14); const rider = q.has('bench') && traffic ? new (await import('./ride/tester.js')).Tester(ride, traffic.drivers, speed, { clear: q.has('clear') }) : null; if (rider) { if (rider.clear) traffic.reset(); ride.v = speed; rig.sync(true); } let t0 = null, jsPrev = 0, notes = '';
  let lifeAcc = 0; const idle = { steer: 0, throttle: 0, brake: 0.2 };
  window.__ready = true;
  renderer.setAnimationLoop(keep.guard(now => {
    const w0 = performance.now(), ms = now - last; last = now; const dt = Math.min(ms / 1000, 0.1);
    const inp = rider ? () => rider.input() : bench ? () => autopilot(ride, speed, leftLane) : playing ? input.read(dt) : idle;
    if (playing) rig.step(dt, inp, d => traffic?.step?.(d, ride)); else rig.pause(); if (menu.open === 'start') { lifeAcc = Math.min(lifeAcc + dt, 0.1); while (lifeAcc >= 1 / 120) { traffic?.step?.(1 / 120, ride); lifeAcc -= 1 / 120; } } // the street lives behind the start screen
    const j0 = performance.now(), g0 = renderer.info.memory.geometries, n0 = renderer.info.programs.length, far0 = ctx.sunRig.count, s = frame(dt, playing); if (!q.has('fixed')) pace.add(ms); report?.add(now, ms, performance.now() - w0); hud.update(dt, playing);
    if (playing && !bench) audio.update({ rpm: 1300 + rig.revs * 7200, throttle: ride.throttle, speed: ride.v, gear: rig.gear, onRoadEdge: ride.edge > 0, inTunnel: ride.road.kind === 'underpass', engineOff: !!ctx.lake?.visit.resting }, dt);
    if (bench) { const between = window.__between?.() ?? ''; t0 ??= now; if (now - t0 > 4000) log.push([ms, window.__stats.calls, window.__stats.triangles, window.__stats.all, jsPrev, notes + between, Math.round(ride.s), pace.scale, ride.v]); if (now - t0 > +(q.get('secs') ?? 20) * 1000 + 4000 && !window.__bench) { const m = log.map(l => l[0]).sort((a, b) => a - b), at = f => +m[Math.min(m.length - 1, Math.floor(m.length * f))].toFixed(1); window.__bench = { frames: m.length, median: at(0.5), p95: at(0.95), p99: at(0.99), worst: at(1), calls: Math.max(...log.map(l => l[1])), triangles: Math.max(...log.map(l => l[2])), withShadows: Math.max(...log.map(l => l[3])), scale: +pace.scale.toFixed(2), size: [post.vw, post.vh], quality: quality.name, metres: Math.round(log.reduce((a, l) => a + l[8] * l[0] / 1000, 0)), kmh: { asked: Math.round(speed * 3.6), average: Math.round(log.reduce((a, l) => a + l[8] * l[0], 0) / log.reduce((a, l) => a + l[0], 0) * 3.6), top: Math.round(Math.max(...log.map(l => l[8])) * 3.6), low: Math.round(Math.min(...log.map(l => l[8])) * 3.6) }, ...traffic?.crash.count, late: log.filter(l => l[0] > 25).length, perSecond: (() => { const o = []; let t = 0, n = 0; for (const l of log) { t += l[0]; if (l[0] > 25) n++; if (t > 1000) { o.push(n + '@' + l[7]); t = 0; n = 0; } } return o.join(' '); })(), script: +(log.reduce((a, l) => a + l[4], 0) / log.length).toFixed(1), why: log.filter(l => l[0] > 25).slice(0, 40).map(l => `${l[0].toFixed(0)}ms script ${l[4]} ${l[5]} @${l[6]}`) }; } }
    if (bench) { jsPrev = +(performance.now() - j0).toFixed(1); notes = [renderer.info.memory.geometries !== g0 ? 'new shapes' : '', renderer.info.programs.length !== n0 ? 'new shader' : '', ctx.sunRig.count !== far0 ? 'wide shadow' : '', window.__cost?.() ?? ''].filter(Boolean).join(' '); } // of this frame: it explains the time until the next one
    void s; void horn; void G; void test;
  }));
}
const EXTRAS = import.meta.glob(['./look/lake.js', './look/hills.js', './look/night.js', './core/street.js', './ride/traffic.js']);
start().catch(e => { console.error(e); window.__failed = String(e.stack ?? e); window.rideLoad.fail(); });
