import './core/steady.js';
import { retryImport, modules } from './core/retry-import.js';
import { buildVehicles } from './ride/fleet-start.js';
import { metroStream } from './core/metro.js';
import * as THREE from 'three';
import { createCtx } from './core/ctx.js';
import { buildRoute } from './core/route.js';
import { createGround } from './core/chunks.js';
import { still } from './core/still.js';
import { Flat } from './core/flat.js';
import { ownDepth } from './core/kinds.js';
import { material, signsFrom } from './models/kit.js';
import { Load, Pace, Gauge, dots, isPhone, pulse } from './core/quality.js';
import { loadCity, loadModels, loadMetro } from './core/optional.js';
import { Post, Direct } from './look/post.js';
import { direct } from './look/film.js';
import { eyes } from './landmarks/underpass/eyes.js';
import { Ride, autopilot } from './ride/ride.js';
import { RideRig } from './ride/camera.js';
import { createHud } from './ride/hud.js';
import { buildBike, bikeParts } from './ride/bike.js';
import { createUi } from './ui/index.js';
import { Room } from './core/room.js';
import { sendShapes } from './core/shapes-first.js';
import { painted, painting } from './core/pictures.js';
import { picture, rest, turn } from './core/soon.js';
import { usualStart, fetchMap, shareRoad } from './core/maps.js';
import { parts } from './core/parts.js';
import { Desk } from './city/desk.js';
import { createKeeper, savedPlace } from './core/lost.js';
import { onlyTab } from './core/tabs.js';
import { createAudio } from './audio/index.js';
import { createTown } from './town/index.js';
import { Packs, packsOf } from './town/packs.js';
import { Streets } from './ride/streets.js';

const q = new URLSearchParams(location.search), $ = id => document.getElementById(id);
const phoneLike = isPhone(), test = q.has('shot') || q.has('bench') || q.has('auto');

async function start() {
  let started;
  const start = new Promise(resolve => { started = resolve; });
  let newer = false, away = null; if (!test) onlyTab(() => { newer = true; away?.(); }); // before the downloads: an older page gives the card free for this one
  const rhythm = pulse(); signsFrom(painting, phoneLike && !test ? start : null); // before the work begins
  const mark = name => performance.mark('ride-'+name);
  // Workers and downloads first: they go on while the page makes the picture ready
  if (!test && !['s', 'street', 'whole', 'bare'].some(k => q.has(k)) && !savedPlace()) usualStart();
  const fleet = q.has('bare') ? null : buildVehicles(n => window.rideLoad.show(28 + Math.round(22 * n))); const cars = fleet && (test ? fleet.whole() : fleet.first).then(list => { mark('cars'); return list; });
  const bikeJob = bikeParts(), modules = q.has('bare') ? [] : [loadCity(), loadModels(), loadMetro()], desk = q.has('bare') ? null : new Desk();
  for (const [path, load] of Object.entries(EXTRAS)) if (!path.endsWith('/lake.js')) load().catch(() => {}); // the consumer handles failure
  // The size of the picture: the best sharpness that this screen and this computer allow, and how much of it the last ride kept
  const sharp = quality => test && !q.has('auto') && !q.has('bench') ? 1 : Math.max(+(q.get('scale') ?? localStorage.getItem('pindi-sharp') ?? quality.scale ?? 0.9), test ? 0 : quality.minScale);
  let post = null; const size = (renderer, quality) => { const { w, h, dpr, k } = dots(quality); if (direct.on) { post = new Direct(renderer, quality); post.scale = post.want = sharp(quality); post.resize(w * k, h * k); } else { renderer.setPixelRatio(dpr); renderer.setSize(w, h, false); } };
  const canvas = $('view'), report = q.has('report') ? (await retryImport(() => import('./core/report.js'))).createReport(canvas) : null, ctx = await createCtx(canvas, true, size), { renderer, scene, camera, quality } = ctx, keep = createKeeper(canvas, renderer); away = keep.rest; if (newer) away();
  // Count completed work, including the scene and shader stages after download.
  const progress = (n, stage) => { if (stage == null) mark(n); window.rideLoad.show(n, stage); };
  window.rideLoad.quality(quality.level);
  progress(10);
  const streamed = !q.has('shot') && !q.has('bare');
  ctx.compactMetro = phoneLike || quality.level === 0;
  const line = streamed ? metroStream(ctx) : null;
  if (cars) { ctx.cars = cars; if (!test) ctx.carsLater = fleet; }
  ctx.keepFirst = q.has('whole') ? 0 : test ? 3000 : 400; // the pieces of the first place stay in the browser: core/kept.js
  ctx.startReach = test && !q.has('quick') ? 0 : +(q.get('reach') ?? 300); // Ride can be pressed when all within so many metres is there, round the bike and round a place at least 40 m ahead (more on a slow computer). The far part follows at once, the nearest first
  ctx.startScreen = !test; // work that can wait until the rider looks at the start screen (ride/crash.js)
  ctx.sky.begun.then(() => mark('sky')); ctx.shaders.begin(); if (!test) ctx.unseen.begin(); // from here on every shader is made on the side, as soon as something needs it
  // the large ones are asked for before their things are built: the card has time in the first second, and none at the end
  modules[0]?.then(m => m?.wallPictures?.(ctx, true)); modules[1]?.then(m => m?.modelShaders?.(ctx.shaders)); // vehicles, bike and rider use the same one (look/solid.js)
  ctx.started = start;
  ctx.packs = new Packs(q.has('notown') ? [] : packsOf(q), q.get('isb') === 'all'); // Islamabad and other maps beside the town: nothing of them loads before the rider is near
  const terrain = ctx.loadMap('terrain'), index = ctx.loadMap('index');
  ctx.loadMap('metro');
  ctx.loadMap('stops').catch(() => {});
  const groundJob = createGround(ctx);
  const hills = EXTRAS['./look/hills.js']().then(m => m.createHills(ctx)).catch(e => { window.rideLoad.fail(); console.error('hills',e); });
  await modules[1]; await rest(5); // the first big shaders go to the card now: it would have nothing to do while the page works on the road
  const lines = await ctx.loadMap('route'), route = buildRoute(lines); ctx.route = route; shareRoad(lines); ctx.desk = desk;
  const town = q.has('notown') ? null : await createTown(ctx, route).catch(e => { console.error('town', e); return null; }); ctx.town = town;
  progress(20);
  post = ctx.post = post ?? new Post(renderer, quality, ctx.sunRig); const pace = new Pace(quality, s => { post.glide(s); if (!test) localStorage.setItem('pindi-sharp', s); }, new Gauge(renderer.getContext()), new Load(n => { ctx.load = n; })), room = ctx.room = new Room(() => pace.goal * pace.beat);
  rhythm.then(ms => pace.rhythm(ms)); if (!test) { pace.recall(+localStorage.getItem('pindi-beat')); pace.told = n => localStorage.setItem('pindi-beat', n); } // the beat of the last ride: this one starts evenly
  pace.scale = sharp(quality); post.setScale(pace.scale);
  const fit = () => {
    const { w, h, dpr, k } = dots(quality); if (!direct.on) { renderer.setPixelRatio(dpr); renderer.setSize(w, h, false); } camera.aspect = w / h; post.resize(w * k, h * k); post.fitScale = k;
  };
  addEventListener('resize', fit); fit(); document.addEventListener('visibilitychange', () => post.sleep(document.hidden)); // the big pictures are not kept while nobody looks

  // ---- the rider ----
  const saved = test || q.has('s') ? null : savedPlace(), s0 = saved ? saved.s : q.has('s') ? route.toLoop(q.get('dir') ?? 'north', +q.get('s')) : route.toLoop('north', 160);
  const ride = new Ride(route, s0), street = q.has('street') ? q.get('street').split(',').map(Number) : saved?.at; if (town) { new Streets(ride, town.net); if (street) await ctx.packs.need({ x: street[0], z: street[1] }); /* he left the game in Islamabad: that map first */ if (street) await town.near({ x: street[0], z: street[1] }); } // ?street=x,z,heading: a place in the town
  const P = ride.path.at(s0), leftLane = -P.w / 2 + 0.25 + (P.w - 0.5) / P.lanes * 0.5; ride.lat = q.has('lat') ? +q.get('lat') : saved && Math.abs(saved.lat) < P.w / 2 - 0.4 ? saved.lat : test ? leftLane : 1.1 - P.w / 2; /* a new ride begins at the kerb */ ride.place(); const inTown = !!(town && street && ride.streets.putAt(...street)); if (town) await town.near(ride.pos); if (q.has('v')) ride.v = +q.get('v');
  if (inTown) { P.x = ride.pos.x; P.z = ride.pos.z; } // the houses round the bike, not those of Murree Road
  const metroJob = line?.initial(P);
  if (!q.has('whole')) ctx.startPos = { x: P.x, z: P.z }; if (desk) for (const n of ctx.packs.near(P)) desk.worker.postMessage({ drop: (await ctx.loadMap(n + '/index')).replaceBacks }); /* a ride that begins beside such a map: the city leaves these houses out from its first plan on */ if (ctx.startPos) desk?.begin(quality.level, P.x, P.z, ctx.keepFirst, !inTown && s0 === route.toLoop('north', 160)); groundJob.then(g => g.update(P, 300, true, true)).catch(() => {}); // the houses and the road round the start
  if (!test && !q.has('s')) keep.where = () => ({ s: ride.s, lat: ride.lat, at: ride.frame.street ? [ride.pos.x, ride.pos.z, ride.heading] : null }); // any reload goes on from here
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
    await fetchMap('chunks/'+id);
    progress(20 + Math.floor(20 * ++done / first.length));
  }));
  ctx.terrain = await terrain;
  progress(45);
  const bike = buildBike(ctx, await bikeJob); scene.add(bike.root); bike.root.traverse(o => { if (o.isSkinnedMesh) ownDepth(o); });
  const rig = new RideRig({ ride, bike, camera, mode: q.get('cam') ?? 'fp', still: q.has('shot') });
  bike.setMode?.(rig.mode);

  // ---- the world ----
  const ground = await groundJob; ctx.ground = ground; ground.on('add', () => { ctx.sunRig.soon = 6; });
  ground.update(ride.pos, 300, true);
  progress(48);
  if (!test) await picture();
  // The city worker can lay out the streets while the page builds the Metro.
  let city = null, tickN = 0; const metro = [];
  mark("metro");
  function register(o) {
    if (!o.isMesh) return;
    o.castShadow = o.receiveShadow = true;
    if (o.isInstancedMesh) o.boundingSphere ?? o.computeBoundingSphere();
    else if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere();
    const sphere = (o.isInstancedMesh ? o.boundingSphere : o.geometry.boundingSphere).clone().applyMatrix4(o.matrixWorld);
    metro.push([o, sphere.center, sphere.radius]);
  }
  // While the workers still make the road, the Metro and the streets, the page builds all that needs none of them
  const audio = createAudio(), hud = createHud(ctx, ride); ride.audio = audio; ctx.hud = hud; keep.onStop = () => audio.off(true); if (keep.over) audio.off(true);
  const extra = async (f, path) => { const m = EXTRAS[path]; try { return m && await (await m())[f](ctx, { ride, ground, route, rig }); } catch (e) { console.error(f, e); } }, streetJob = extra('createStreet', './core/street.js');
  const trafficJob = EXTRAS['./ride/traffic.js']().then(m => { mark("traffic"); return m.createTraffic(ctx,{ride,ground,route,rig}); }).then(t => { mark("traffic-built"); progress(64); return t; })
    .catch(e => { window.rideLoad.fail(); console.error('traffic',e); });
  if (metroMod?.buildMetro) {
    const g = metroJob ? await metroJob : metroMod.buildMetro(await ctx.loadMap('metro'),ctx);
    scene.add(g); ctx.metro=still(g); g.traverse(register); trafficJob.then(t => { if (t && !t.crash.world.metro) t.crash.world.add(g); }); // its piers can be hit
  }
  mark('metro-built');
  const metroNear = ctx.compactMetro ? 42 : 130, metroMid = ctx.compactMetro ? 112 : 370;
  const cullMetro = () => {
    for (const [o,c,r] of metro) {
      const d = Math.hypot(c.x-ride.pos.x,c.z-ride.pos.z)-r, lod=o.userData.lod;
      o.visible = d < (o.name==='concrete'?quality.view*1.25:quality.view*.7)
        && (lod == null || lod === (d<metroNear?0:d<metroMid?1:2));
    }
  };
  const fill = setInterval(() => {
    ground.update(ride.pos, 300, true);
    const ready = first.reduce((sum,[,id]) => sum + Number(!!ground.live.get(id)?.done),0);
    if(first.length) window.rideLoad.show(52 + Math.floor(10*ready/first.length));
  }, 16);
  progress(52);
  city = await cityJob;
  ctx.city = city;
  const sky = ctx.materials.city?.userData.uniforms?.uSky;
  if (sky) sky.value = 1.75;
  clearInterval(fill);
  progress(70);
  window.rideLoad.press.then(() => { if (window.rideLoad.audio) audio.start().then(audio.kick).catch(() => {}); }); window.rideLoad.hush = () => audio.setMaster(0); // Ride was pressed before the street is there: the engine starts now, when nothing big is left to load. ui/index.js takes over
  const extras = []; for (const [f, path] of [['createLake', './look/lake.js'], ['createHills', './look/hills.js'], ['createStreet', './core/street.js'], ['createForks', './landmarks/fork/index.js'], ['createNight', './look/night.js'], ['createTraffic', './ride/traffic.js']]) {
    if (f === 'createTraffic') { extras.push([f,await trafficJob]); continue; }
    if (f === 'createStreet') { extras.push([f,await streetJob]); continue; }
    if (f === 'createHills') { extras.push([f,await hills]); continue; }
    if (f === 'createLake' && streamed && P.z > -7600) {
      // The lake is invisible until z=-8450. Avoid building its woods at the start.
      ctx.shaders.later(() => EXTRAS[path]().then(m => m.samples(ctx)).catch(() => [])); ctx.shaders.later(() => import('./models/vehicle.js').then(m => [m.lampSample()]).catch(() => [])); // their shaders are made in the menu, or while the bike stands
      let pending = true; ctx.started.then(() => { pending = false; }); // never beside the start itself
      extras.push(['approach', { update() {
        if (pending || ride.pos.z > -4500) return; // some 4 km before it: it is made in very small parts
        pending = true;
        EXTRAS[path]().then(m => m[f](ctx,{ride,ground,route,rig,background:true}))
          .then(lake => extras.push([f,lake])).catch(e => { window.rideLoad.fail(); console.error(f,e); setTimeout(() => { pending = false; }, 5000); }); // no connection: again a little later
      }}]);
      continue;
    }
    extras.push([f, await extra(f, path)]);
  }
  for (const c of scene.children) if (['street', 'hills'].includes(c.name)) still(c);
  const flat = ctx.flat = new Flat(ctx); ctx.sunRig.wipe.join(flat); ctx.shaders.want(ctx.sunRig.wipe.quad);
  const part = n => extras.find(e => e[0] === n)?.[1], traffic = part('createTraffic');
  const fwd = new THREE.Vector3(), eye = new THREE.Vector3();
  // Switching the start from Saddar to the lake jumps beyond the loaded map.
  // Keep the bike stationary until the new ground, city and water are ready.
  let choosing = false;
  function changeStart() {
    choosing = true;
    window.rideLoad.reset();
  }
  /** are the road and the streets there? reach: round the bike and round a place at least 40 m ahead. Without it: all that belongs to the view */
  const ahead = new THREE.Vector3(); function there(reach) {
    if (reach) { ride.fwd(ahead).multiplyScalar(ctx.startAhead ?? 40).add(ride.pos); ctx.startSpot = ahead; }
    ctx.terrain.need(ride.pos.x, ride.pos.z)?.catch(() => {}); return [!ctx.terrain.need(ride.pos.x, ride.pos.z) && ground.ready(reach ? reach + (ctx.startAhead ?? 40) : undefined) && (!town || town.ready(ride.pos, reach || undefined)), !city || city.ready(ride.pos, reach) && (!reach || city.whole(ahead, reach))];
  }
  function checkStart() {
    const water = ride.pos.z > -8450 || !!ctx.lake;
    const [road, streets] = there(ctx.startReach);
    if (!road || !streets || !water) {
      const n = (road ? 40 : 0) + (streets ? 35 : 0) + (water ? 20 : 0);
      progress(n, !road ? 'Loading the road' : !streets ? 'Loading shops' : 'Last touches');
      return;
    }
    if (!window.rideLoad.finish()) return;
    choosing = false;
    ui.ready();
  }
  let ui = null, last = performance.now();

  // the slow change between golden and night: sky, sun or moon, film
  let lit = -1; const stands = () => !!ui && (!!ui.menu.open || ride.v < 0.3), daylight = quick => { const f = ctx.time.fade; if (!test) ctx.unseen.ahead(!!ui?.menu.open, ride.v < 1, ride.v < 5); if (f === lit) return; const n = quick ? 8 : 2; if ((f > 0 && !ctx.sky.prepare('night', n)) || (f < 1 && !ctx.sky.prepare('golden', n))) { ctx.time.hold(lit); return; } lit = f; ctx.sky.fade(f); ctx.sunRig.fade(f); post.night = f; if (phoneLike && (f === 0 || f === 1)) ctx.sky.keep(f ? 'night' : 'golden'); };
  function frame(dt, moving) {
    ctx.uniforms.time.value += dt; { const quick = stands(); ctx.time.update(dt, quick); daylight(quick); } eyes(ride.pos, dt, q.has('shot')); const s = rig.render(); ui?.update(dt); eye.copy(camera.position); ride.fwd(fwd); if (rig.mode !== 'fp' || ui?.menu.open) fwd.set(camera.matrixWorld.elements[8] * -1, 0, camera.matrixWorld.elements[10] * -1).normalize();
    if (window.__ready) line?.update(ride.pos, o => {
      register(o); traffic?.crash.world.add(o); cullMetro();
    });
    // A photo can jump several kilometres between two frames. Its whole deck is already in memory.
    if (tickN++ % 10 === 0 || q.has('shot')) cullMetro();
    if (!test && !phoneLike && window.__ready && tickN % (ui?.menu.open ? 2 : 5) === 0) ctx.sky.prepare(ctx.time.id === 'night' ? 'golden' : 'night', ui?.menu.open ? 2 : 1); // the other sky is painted bit by bit, ready for the N key
    renderer.info.reset(); // from here on everything is counted, the mirrors too
    ground.update(ride.pos); town?.update(ride.pos); city?.update?.(ride.pos, dt, fwd); for (const [, e] of extras) e?.update?.(dt, moving, s); bike.update?.(s, dt);
    if (choosing) checkStart();
    room.main(); ctx.sunRig.update(ride.pos, fwd, camera); const info = post.render(scene, camera); window.__stats = { ...info, all: renderer.info.render.calls, tex: renderer.info.memory.textures, geo: renderer.info.memory.geometries };
    return s;
  }
  // load what is near before anything is shown
  // Count visible time only. A hidden tab can freeze between two timer ticks.
  // Keep shorter limits supplied by tools that jump to a different place.
  const settle = async (ms = 240000, loading = false, reach = 0) => {
    const limit = Math.min(ms, 240000);
    let elapsed = 0, last = performance.now(), hidden = document.hidden;
    let unplanned = 0, received = 0, pieces = 0, still = 0, shown = 80, helped = false;
    function tick() {
      const now = performance.now();
      if (!hidden && (loading || !city?.planned || city.planned(ride.pos))) elapsed += now - last; else if (!hidden) unplanned += now - last;
      last = now;
      hidden = document.hidden;
    }
    document.addEventListener('visibilitychange', tick);
    try {
      while (true) {
        tick();
        if (elapsed >= limit || elapsed - received >= 60000 || unplanned >= 120000) return false; // the time of a plan does not count, up to two minutes
        if (loading && !helped && elapsed + unplanned - received > 4000) helped = city?.unstick?.() ?? true; // whatever holds it up: a start must not wait for itself. A worker that is only slow is left alone
        const added = [ground.update(ride.pos, quality.view, true), town?.update(ride.pos, true)].some(Boolean);
        const changed = city?.update?.(ride.pos, 0.016, undefined, 8); // completed cells or worker plan, for up to 8 ms
        if (added || changed) {
          received = elapsed;
          // Reserve part of the bar for slow starts. Only advance on real work.
          pieces++;
          const n = pieces < 5 ? 80 + pieces :
            85 + Math.min(49, Math.floor(30 * (pieces - 5) / (pieces + 25)) + Math.floor(elapsed / 12000)) / 10;
          if (loading && n > shown) {
            shown = n;
            progress(n, ground.ready() ? 'Loading shops' : 'Loading the road');
          }
        }
        const ready = (reach || !added) && there(reach).every(Boolean);
        still = ready ? still + (reach ? 4 : 1) : 0;
        if (still > 3) return true;
        await rest(1);
      }
    } finally {
      document.removeEventListener('visibilitychange', tick);
    }
  };
  progress(80);
  window.__settled = await settle(240000, true, ctx.startReach);
  if (!window.__settled) throw Error(`Scenery timeout: ${there(ctx.startReach)} ${city?.lacks?.(ride.pos, ctx.startReach || 300)}`); // the log of the ride then says what was missing: road, streets, and the first thing by name
  if (ctx.startReach) city?.goOn(ride.pos);
  const parked = fleet?.go(city?.missing?.(ride.pos, 320)); progress(90); // the other vehicles, and first those that stand here
  if (!test) await picture();
  await Promise.all([ctx.sky.begun, ground.whole, ctx.materials.city?.userData.pictures, parked]); if (!test) traffic?.all?.(); // the pictures of the road and the houses too
  const shaders = ctx.shaders.done(test, bike.root), left = ctx.shaders.left, count = setInterval(() => progress(90 + Math.round(40 * (1 - ctx.shaders.left / Math.max(left, ctx.shaders.left, 1))) / 10, 'Last touches'), 100);
  // what the first picture would have to do besides, while the last shaders are made
  if (!test) { if (ride.crash && !ride.crash.rig) { await turn(); ride.crash.attach(rig); } await sendShapes(renderer, scene, camera); }
  for (const t of await painted()) { renderer.initTexture(t); await turn(); }
  if (!test && ride.crash) { let wait = true; shaders.finally(() => { wait = false; }).catch(() => {}); while (wait && ride.crash.world.plan) { ride.crash.world.work(); await turn(); } } // the rest of it comes after Ride
  await shaders; clearInterval(count);
  progress(94);
  if (!test) await picture();
  for (let i = 0; i < (test ? 4 : 2); i++) { frame(0.016, false); mark("draw"+i); if (!test && !i) { progress(98); await picture(); } }

  // Keep the still visible until the card finishes the first two pictures.
  // A phone can take much longer to draw them than the page takes to submit them.
  if (!test && phoneLike) {
    const gl = renderer.getContext(), fence = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    if (fence) {
      gl.flush();
      const until = performance.now() + 250;
      while (performance.now() < until && gl.getSyncParameter(fence, gl.SYNC_STATUS) === gl.UNSIGNALED) {
        ride.crash?.world.work();
        await rest(2);
      }
      gl.deleteSync(fence);
    }
  }
  mark("drawn");
  const G = window.__game = { get rider() { return rider; }, get menu() { return ui?.menu; }, get ui() { return ui; }, ctx, ride, rig, route, traffic, ground, city, post, pace, frame, settle, autopilot, THREE, part }; if (report) report.game = G;
  if (q.has('shot')) { started(); ctx.sunRig.force = 2; if (q.has('front')) for (const f of q.get('front').split(',')) { const [id, d, l] = f.split('@'); traffic?.put(id, +d, l ? +l : undefined); } else if (traffic?.drivers?.kinds.length) traffic.warp(6); for (let i = 0; i < 6; i++) { frame(0.016, false); await new Promise(requestAnimationFrame); } $('start').remove(); $('osm').style.opacity = q.has('clean') ? 0 : 1; window.__ready = true; return; }

  ui = createUi(ctx, { ride, rig, bike, traffic, audio, quality, changeStart }); ctx.shaders.ride(() => !choosing, () => !ui.playing, () => ctx.time.changing, () => ride.v < 1); // Ride is shown: from now on they are made one after the other, softly
  rig.onShift = () => audio.shift();
  if (!window.rideLoad.finish()) throw Error('Incomplete download'); mark('ready'); if (ctx.startReach) city?.goOn(ride.pos, true); city?.allSigns();
  keep.onStop = () => { audio.off(true); ui.pause(); }; if (keep.over) return; // another page began while this one was loading
  started(); const seen = n => { if (n > 0 || !ui.playing && n > -180 && !(ctx.sky.ready('golden') && ctx.sky.ready('night'))) requestAnimationFrame(() => seen(n - 1)); else ctx.shaders.rest(true); }; seen(3); /* the button is on the screen first, and the other sky, or a night chosen now would wait. Whoever rides at once gets them before the bike is fast */ if (fleet) setTimeout(() => fleet.rest(), 700); const land = () => ctx.terrain.whole(parts(() => 2).run).catch(() => setTimeout(land, 3000)); setTimeout(land, 4000); // the land beyond Saddar, for the page

  const bench = q.has('bench') || q.has('auto'), log = []; if (bench) { $('start').remove(); ui.bench(); } else ui.start(keep.back ? 'Ride on' : 'Ride'); const speed = +(q.get('speed') ?? 14); const rider = q.has('bench') && traffic ? new (await retryImport(() => import('./ride/tester.js'))).Tester(ride, traffic.drivers, speed, { clear: q.has('clear') }) : null; if (rider) { if (rider.clear) traffic.reset(); ride.v = speed; rig.sync(true); } let t0 = null, jsPrev = 0, notes = '';
  let lifeAcc = 0; const idle = { steer: 0, throttle: 0, brake: 0.2 };
  window.__ready = true; last = performance.now(); // the first picture is not as long as the whole start
  renderer.setAnimationLoop(keep.guard(now => {
    if (!q.has('fixed') && !pace.due(now, ui.playing && !document.hidden, !ui.playing && ui.menu.open !== 'start', phoneLike, post.final.uniforms.fade.value < 0.05)) return; // the pace to hold: core/quality.js. A phone with a 120 Hz screen draws 60 pictures a second and stays cool
    const w0 = performance.now(), ms = now - last; last = now; if (ui.playing) room.begin(w0); const dt = Math.min(ms / 1000, 0.1);
    const inp = rider ? () => rider.input() : bench ? () => autopilot(ride, speed, leftLane) : ui.playing ? ui.read(dt) : idle;
    if (ui.playing) rig.step(dt, inp, d => traffic?.step?.(d, ride)); else rig.pause(); if (ui.menu.open === 'start') { traffic?.crash.practise(); lifeAcc = Math.min(lifeAcc + dt, 0.1); while (lifeAcc >= 1 / 120) { traffic?.step?.(1 / 120, ride); lifeAcc -= 1 / 120; } } // the street lives behind the start screen
    const j0 = performance.now(), g0 = renderer.info.memory.geometries, n0 = renderer.info.programs.length, far0 = ctx.sunRig.count, s = (pace.gauge.begin(), frame(dt, ui.playing)); pace.gauge.end(); const w1 = performance.now(), took = w1 - w0; room.end(w1); if (!q.has('fixed')) pace.add(ms, took, ui.playing && !document.hidden); report?.add(now, ms, took); hud.update(dt, ui.playing);
    if (ui.playing && !bench) audio.update({ rpm: rig.rpm ?? 1300 + rig.revs * 7200, route, pos: ride.pos, path: ride.s, edges: ride.crash?.edgeAt, throttle: ride.throttle, speed: ride.v, gear: rig.gear, onRoadEdge: ride.edge > 0, engineOff: !!ctx.lake?.visit.resting || !!ctx.bankStop?.resting }, dt);
    if (bench) { const between = window.__between?.() ?? ''; t0 ??= now; if (now - t0 > 4000) log.push([ms, window.__stats.calls, window.__stats.triangles, window.__stats.all, jsPrev, notes + between, Math.round(ride.s), pace.scale, ride.v]); if (now - t0 > +(q.get('secs') ?? 20) * 1000 + 4000 && !window.__bench) { const m = log.map(l => l[0]).sort((a, b) => a - b), at = f => +m[Math.min(m.length - 1, Math.floor(m.length * f))].toFixed(1); window.__bench = { frames: m.length, median: at(0.5), p95: at(0.95), p99: at(0.99), worst: at(1), calls: Math.max(...log.map(l => l[1])), triangles: Math.max(...log.map(l => l[2])), withShadows: Math.max(...log.map(l => l[3])), scale: +pace.scale.toFixed(2), size: [post.vw, post.vh], quality: quality.name, metres: Math.round(log.reduce((a, l) => a + l[8] * l[0] / 1000, 0)), kmh: { asked: Math.round(speed * 3.6), average: Math.round(log.reduce((a, l) => a + l[8] * l[0], 0) / log.reduce((a, l) => a + l[0], 0) * 3.6), top: Math.round(Math.max(...log.map(l => l[8])) * 3.6), low: Math.round(Math.min(...log.map(l => l[8])) * 3.6) }, ...traffic?.crash.count, late: log.filter(l => l[0] > 25).length, perSecond: (() => { const o = []; let t = 0, n = 0; for (const l of log) { t += l[0]; if (l[0] > 25) n++; if (t > 1000) { o.push(n + '@' + l[7]); t = 0; n = 0; } } return o.join(' '); })(), script: +(log.reduce((a, l) => a + l[4], 0) / log.length).toFixed(1), why: log.filter(l => l[0] > 25).slice(0, 40).map(l => `${l[0].toFixed(0)}ms script ${l[4]} ${l[5]} @${l[6]}`) }; } }
    if (bench) { jsPrev = +(performance.now() - j0).toFixed(1); notes = [renderer.info.memory.geometries !== g0 ? 'new shapes' : '', renderer.info.programs.length !== n0 ? 'new shader' : '', ctx.sunRig.count !== far0 ? 'wide shadow' : '', window.__cost?.() ?? ''].filter(Boolean).join(' '); } // of this frame: it explains the time until the next one
    void s; void G; void test;
  }));
}
const EXTRAS = modules(import.meta.glob(['./look/lake.js', './look/hills.js', './look/night.js', './core/street.js', './landmarks/fork/index.js', './ride/traffic.js']));
start().catch(e => { console.error(e); window.__failed = String(e.stack ?? e); window.rideLoad.fail(); });
