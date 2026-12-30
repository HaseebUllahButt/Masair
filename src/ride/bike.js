// The rider's bike in the ride: the Honda CD 70 and its rider from src/models/hero.js, with live mirrors,
// moving clocks, steering and hands. Forward is -Z, the origin is on the ground between the wheels.
import * as THREE from 'three';
import { simple } from '../look/simple.js';
import { shapeMaker } from '../core/shapes.js';
import { gripPoint, turnAxis } from '../models/hands.js';
import { buildHeroBike, buildHeroRider, buildShade, heroArt, JOINTS, HEAD as STEM, RAKE, DIAL_ANGLE, WHEEL } from '../models/hero.js';

const AXLE = WHEEL.rear[2]; // from the middle of the bike to the ground under its rear wheel
const HEAD = new THREE.Vector3(...STEM); // a point on the steering axis

/** the shapes of the bike and the rider, made beside the page: { shapes, fall }. Should the worker fail, the page makes them */
export const bikeParts = () => new Promise(ok => {
  const pictures = heroArt(), w = shapeMaker('bike');
  w.onmessage = ({ data }) => { w.terminate(); for (const [n, { lists, index, more }] of Object.entries(data.shapes)) { const g = data.shapes[n] = new THREE.BufferGeometry(); for (const k in lists) g.setAttribute(k, new THREE.BufferAttribute(...lists[k])); g.setIndex(new THREE.BufferAttribute(index, 1)); g.userData = more; } ok({ ...data, pictures }); };
  w.postMessage(); w.onerror = e => { console.warn('bike shapes', e.message); w.terminate(); ok(import('../models/cd70shapes.js').then(m => ({ shapes: m.heroShapes(), pictures }))); };
});

export function buildBike(ctx, { shapes, fall, pictures }) {
  const root = buildHeroBike({ shapes, pictures }), rider = buildHeroRider({ shapes }), get = n => root.getObjectByName(n), fork = get('fork'), wf = get('wheel_front'), wr = get('wheel_rear'), needles = [get('needle_speed')], neutral = get('lamp_neutral'), mirrors = [get('mirror_left'), get('mirror_right')]; root.name = 'rider bike';
  const suit = rider.getObjectByName('suit'), gloves = rider.getObjectByName('gloves'), bones = JOINTS.map(j => rider.getObjectByName(j.name)), arms = JOINTS.map((j, i) => [j, bones[i]]).filter(([j]) => /hand|lower_arm/.test(j.name)), at0 = JOINTS.map(j => new THREE.Vector3(...j.start)); root.add(rider);
  const live = ctx.quality.mirrors, WIDE = 384, TALL = 192, EDGE = 0.05, SEEN = 0.9, both = live ? new THREE.WebGLRenderTarget(Math.round(WIDE * SEEN), TALL, { type: THREE.HalfFloatType, samples: 2 }) : null; // one picture for both mirrors: what a wide eye would see. The right mirror shows its left part, from 0.05 to 0.55, the left mirror the part from 0.45 to 0.95
  for (const m of mirrors) {
    if (!m) continue; const s = m.userData.side; m.userData.ghost = true; if (!live) continue; /* the model has a still picture in its mirrors */ m.material = simple('picture', { map: both.texture, color: 0xd8dde2, fog: false });
    m.geometry = m.geometry.clone(); const uv = m.geometry.attributes.uv; for (let i = 0; i < uv.count; i++) { const x = uv.getX(i) * 2 - 1, y = uv.getY(i) * 2 - 1; uv.setXY(i, ((s > 0 ? 0.05 : 0.45) - EDGE + (0.5 - x * 0.48) / 2) / SEEN, 0.56 + y * 0.42); }
  }
  root.traverse(o => { if (o.isMesh) { o.castShadow = false; o.receiveShadow = true; o.frustumCulled = false; o.layers.set(ctx.dynamicLayer); } });
  for (const o of buildShade(root, rider, shapes)) o.layers.set(ctx.shadowLayer); // two simple shapes throw the shadow of all this
  const back = new THREE.PerspectiveCamera(38, 2, 0.3, 130); back.layers.enable(ctx.dynamicLayer); back.name = 'rear'; const ax = new THREE.Vector3(0, Math.cos(RAKE), Math.sin(RAKE)), q = new THREE.Quaternion(), v = new THREE.Vector3(), low = new THREE.Vector3(); let tick = 0, shown = 0, shownAt = 0, cost = 2, skip = null, mode = 'fp', loose = false, tilt = 0;
  // from the saddle the upper arms run from the elbows to the shoulders beside the eye, so no sleeve ends in the picture
  const reach = ['reach_left', 'reach_right'].map(n => rider.getObjectByName(n)), along = new THREE.Vector3(), Z = new THREE.Vector3(0, 0, 1);
  const sleeve = (i, elbow) => { const c = Math.cos(tilt), n = Math.sin(tilt), x = i ? 0.2 : -0.2, y = 0.35; draw(i, elbow, along.set(x * c - y * n, 0.7 + x * n + y * c, 0.6)); }, draw = (i, elbow, to) => { along.copy(to).sub(elbow); const len = along.length(); reach[i].position.copy(elbow); reach[i].quaternion.setFromUnitVectors(Z, along.divideScalar(len)); reach[i].scale.set(1, 1, len / 0.5); };
  // the hands: the right one turns with the throttle, two fingers of each pull a lever (left clutch, right brake)
  const grab = [-1, 1].map((s, i) => ({ at: gripPoint(s, 0, 0, 0), axis: turnAxis(s), q: new THREE.Quaternion(), turn: 0, use: 0, was: -1, pull: rider.userData.fingers[i], lever: root.userData.levers[i] })); let clock = 0;
  const hold = (s, dt) => { const k = dt > 0 && dt < 0.25 ? 1 - Math.exp(-40 * dt) : 1, goal = [0, 0.12 - 0.50 * Math.min(1, s.throttle ?? 0)], use = [s.clutch ?? 0, Math.min(1, (s.brake ?? 0) * 1.3)]; grab.forEach((g, i) => { g.turn += (goal[i] - g.turn) * k; g.use = use[i]; g.q.setFromAxisAngle(g.axis, g.turn); if (Math.abs(g.use - g.was) < 0.002) return; g.was = g.use; g.lever(g.pull(g.use)); }); };
  const onGrip = (p, i) => p.sub(grab[i].at).applyQuaternion(grab[i].q).add(grab[i].at); // where the turned grip takes a point of the hand
  // seen from outside the end of the sleeve lies inside the upper arm of the suit
  const uppers = [0, 1].map(i => JOINTS.findIndex(j => j.name === (i ? 'upper_arm_right' : 'upper_arm_left'))), lowers = uppers.map(i => i + 1), inSuit = i => draw(i, bones[lowers[i]].position, along.copy(bones[uppers[i]].position).sub(bones[lowers[i]].position).multiplyScalar(0.7).add(bones[lowers[i]].position));
  const steer = angle => {
    fork.quaternion.setFromAxisAngle(ax, -angle); if (loose) return; q.setFromAxisAngle(ax, -angle);
    // hands stay on the grips; the forearm turns with them round the elbow end
    for (const [j, b] of arms) { const side = j.start[0] < 0 ? 0 : 1; b.position.set(...j.start); if (/hand/.test(j.name)) { onGrip(b.position, side).sub(HEAD).applyQuaternion(q).add(HEAD); b.quaternion.copy(q).multiply(grab[side].q); } else { v.set(...j.end); if (mode === 'fp') { low.set(...j.start); low.x *= 1.15; low.y -= 0.145; low.z -= 0.03; { const c = Math.cos(tilt), n = Math.sin(tilt), x = low.x, y = low.y - 0.7; low.x = x * c - y * n; low.y = 0.7 + x * n + y * c - 0.3 * Math.abs(n); } /* the body stays upright when the bike leans: so do its elbows */ const e = onGrip(v.clone(), side).sub(HEAD).applyQuaternion(q).add(HEAD); low.x += (e.x - v.x) * 0.55 - Math.sign(low.x) * (e.z - v.z) * 0.55; low.z += (e.z - v.z) * 0.9; /* the elbow goes with the hand when the bar turns */ const d = v.sub(b.position), len = d.length(), to = e.clone().sub(low).normalize(); b.quaternion.setFromUnitVectors(d.normalize(), to); b.position.copy(e).addScaledVector(to, -len); sleeve(side, b.position); continue; } /* from the saddle: elbows low and close, so the road stays free */ const e = onGrip(v.clone(), side).sub(HEAD).applyQuaternion(q).add(HEAD), d = v.sub(b.position).normalize(); b.quaternion.setFromUnitVectors(d, e.sub(b.position).normalize()); inSuit(side); } }
  };
  // a foot on the ground at walking speed: hip, knee and ankle of one leg, f = -1 left .. 1 right
  const legs = [-1, 1].map(sd => { const n = sd < 0 ? '_left' : '_right', at = k => JOINTS.findIndex(j => j.name === k + n), [a, b, c] = ['thigh', 'shin', 'foot'].map(at), hip = at0[a], knee = new THREE.Vector3(...JOINTS[a].end), ankle = new THREE.Vector3(...JOINTS[b].end); return { sd, a: bones[a], b: bones[b], c: bones[c], hip, knee, ankle, l1: hip.distanceTo(knee), l2: knee.distanceTo(ankle), d1: knee.clone().sub(hip).normalize(), d2: ankle.clone().sub(knee).normalize(), down: false }; }), to = new THREE.Vector3(), k0 = new THREE.Vector3(), out = new THREE.Vector3(), dir = new THREE.Vector3();
  const stand = f => { if (loose) return; for (const L of legs) {
    const w = Math.max(0, f * L.sd), e = w * w * (3 - 2 * w); if (!e) { if (L.down) { L.down = false; for (const [b, p] of [[L.a, L.hip], [L.b, L.knee], [L.c, L.ankle]]) { b.position.copy(p); b.quaternion.identity(); } } continue; } L.down = true;
    to.set(L.sd * 0.33, 0.115, 0.05).sub(L.ankle).multiplyScalar(e).add(L.ankle); to.x += L.sd * 0.1 * Math.sin(e * Math.PI); /* round the peg */ out.set(L.sd * 0.45, 0, -1).normalize(); dir.copy(to).sub(L.hip); const len = Math.min(dir.length(), (L.l1 + L.l2) * 0.998); dir.normalize(); const x = (L.l1 * L.l1 - L.l2 * L.l2 + len * len) / (2 * len), h = Math.sqrt(Math.max(0, L.l1 * L.l1 - x * x)); out.addScaledVector(dir, -out.dot(dir)).normalize(); k0.copy(L.hip).addScaledVector(dir, x).addScaledVector(out, h); to.copy(L.hip).addScaledVector(dir, len);
    L.a.position.copy(L.hip); L.a.quaternion.setFromUnitVectors(L.d1, v.copy(k0).sub(L.hip).normalize()); L.b.position.copy(k0); L.b.quaternion.setFromUnitVectors(L.d2, v.copy(to).sub(k0).normalize()); L.c.position.copy(to); L.c.quaternion.identity(); } };
  const see = () => { suit.layers.set(mode === 'fp' && !loose ? ctx.shadowLayer : ctx.dynamicLayer); }; see();
  return {
    root, rider, bones, suit, gloves, mirrors, fork, steer, fall,
    setMode(m) { mode = m; see(); },
    /** in a fall the rider leaves the bike: the parts are then placed by crash.js */
    loosen(on) { loose = on; if (on) ctx.scene.add(rider); else { root.add(rider); bones.forEach((b, i) => { b.position.copy(at0[i]); b.quaternion.identity(); }); for (const L of legs) L.down = false; } see(); },
    /** the first moment of a fall, still seen from the saddle: the sleeves run to the shoulders of the eye; null = they lie in the upper arms */
    sleeves(cam) { for (const i of [0, 1]) { if (cam) draw(i, bones[lowers[i]].position, v.set(i ? 0.2 : -0.2, -0.26, 0.1).applyMatrix4(cam.matrixWorld)); else inSuit(i); } },
    /** what the mirrors show: the road behind. Both come from one picture, renewed every sixth frame or so. A page that is late (ctx.load) renews them more seldom */
    update(s) {
      if (!live || loose) return; tick++; if (tick > 4 && (ctx.sunRig.frame % 2 === 1 || tick - shown < 6 + 4 * (ctx.load ?? 0))) return; if (ctx.lake?.drew && tick - shown < 14) { ctx.rearWaits = true; return; } ctx.rearWaits = false; const t0 = performance.now(); if (t0 - shownAt < 250 && ctx.room && !ctx.room.fits(cost)) return; /* this picture is full: a little later */ shown = tick; shownAt = t0; // the lake's reflection and these never come in one frame
      const r = ctx.renderer, sh = r.shadowMap.autoUpdate, fx = Math.cos(s.yaw), fz = Math.sin(s.yaw); back.position.set(s.px - fx * 0.2, s.py + 1.32, s.pz - fz * 0.2); back.lookAt(s.px - fx * 20, s.py + 1.1 - Math.sin(s.pitch) * 20, s.pz - fz * 20); back.updateMatrixWorld(); back.setViewOffset(WIDE, TALL, WIDE * EDGE, 0, WIDE * SEEN, TALL);
      root.visible = false; const water = ctx.lake?.group.children.length ?? 0; if (!skip || skip.water !== water) { skip = [...ctx.scene.children.filter(c => ['street', 'hills'].includes(c.name)), ...(ctx.scene.getObjectByName('city')?.children ?? []).filter(c => /^people far/.test(c.name)), ...(ctx.lake?.group.children ?? []).filter(c => /^(woods|plants|boats|egrets|stop)/.test(c.name))]; skip.water = water; } /* the lake comes later in the ride */ const seen = skip.map(o => o.visible); for (const o of skip) o.visible = false; ctx.city?.rear?.(true); r.shadowMap.autoUpdate = false; const old = r.getRenderTarget(); r.setRenderTarget(both); r.clear(); r.render(ctx.scene, back); r.setRenderTarget(old); r.shadowMap.autoUpdate = sh; root.visible = true; ctx.city?.rear?.(false); skip.forEach((o, i) => { o.visible = seen[i]; }); cost += (performance.now() - t0 - cost) * 0.2;
    },
    /** draws everything once while loading, so the first fall has nothing new for the graphics card */
    warm(on) { if (on) for (const o of [suit, gloves]) { o.visible = true; o.layers.enable(ctx.dynamicLayer); } else see(); },
    spin(a) { if (wf) wf.rotation.x = -a; if (wr) wr.rotation.x = -a; },
    pose(s, yaw, vib, lean) {
      const bk = AXLE * (1 - Math.cos(s.tip)), up = AXLE * Math.sin(s.tip); root.position.set(s.px - Math.cos(s.yaw) * bk, s.py + up + s.bump * 0.03 + s.heave, s.pz - Math.sin(s.yaw) * bk); if (mode === 'fp') { const m = -0.7 * Math.sin(s.lean); root.position.x -= Math.sin(s.yaw) * m; root.position.z += Math.cos(s.yaw) * m; } /* from the saddle the bike tips under the eye, round a line just below the bars, and not away from it */ root.rotation.set(s.pitch + s.tip + s.dive, yaw, -s.lean * lean); this.spin(s.wheel); tilt = s.lean * lean; hold(s, s.t - clock); clock = s.t; steer(s.bars + vib * 0.001); stand(s.foot); fork.position.set(HEAD.x, HEAD.y + s.bump * 0.02, HEAD.z).addScaledVector(ax, -0.045 * s.fork + s.forkz); // the free wheel hangs down in its fork
      if (needles[0]) needles[0].rotation.z = DIAL_ANGLE(s.v * 3.6 * 1.08) + vib * 0.008; /* the clock of a real 70 shows 8 % too much */ if (neutral) neutral.visible = s.v < 0.4 && !(s.throttle > 0.02);
    },
  };
}
