// The rider's bike in the ride: the copper 125 and its rider from src/models/hero.js, with live mirrors,
// moving clocks, steering and hands. Forward is -Z, the origin is on the ground between the wheels.
import * as THREE from 'three';
import { buildHeroBike, buildHeroRider, JOINTS } from '../models/hero.js';

const DIAL = v => -(-0.75 + 1.5 * v) * Math.PI, RAKE = 0.44, HEAD = new THREE.Vector3(0, 0.985, -0.40); // needle angle for 0..1; the steering axis

export function buildBike(ctx) {
  const root = buildHeroBike(), rider = buildHeroRider(), get = n => root.getObjectByName(n), fork = get('fork'), wf = get('wheel_front'), wr = get('wheel_rear'), needles = [get('needle_speed'), get('needle_rev')], mirrors = [get('mirror_left'), get('mirror_right')]; root.name = 'rider bike';
  const suit = rider.getObjectByName('suit'), gloves = rider.getObjectByName('gloves'), bones = JOINTS.map(j => rider.getObjectByName(j.name)), arms = JOINTS.map((j, i) => [j, bones[i]]).filter(([j]) => /hand|lower_arm/.test(j.name)), at0 = JOINTS.map(j => new THREE.Vector3(...j.start)); root.add(rider);
  const live = ctx.quality.mirrors, rear = live ? new THREE.WebGLRenderTarget(384, 192, { type: THREE.HalfFloatType, samples: 2 }) : null;
  for (const m of mirrors) {
    if (!m) continue; const s = m.userData.side; m.material = live ? new THREE.MeshBasicMaterial({ map: rear.texture, color: 0xd8dde2, toneMapped: false, fog: false }) : new THREE.MeshStandardMaterial({ color: 0xdfe6ee, roughness: 0.03, metalness: 1 }); m.userData.ghost = true;
    m.geometry = m.geometry.clone(); const uv = m.geometry.attributes.uv; for (let i = 0; i < uv.count; i++) { const x = uv.getX(i) * 2 - 1, y = uv.getY(i) * 2 - 1; uv.setXY(i, 0.5 - s * 0.20 - x * 0.24, 0.56 + y * 0.42); }
  }
  root.traverse(o => { if (o.isMesh) { o.castShadow = !mirrors.includes(o) && !/needle/.test(o.name); o.receiveShadow = true; o.frustumCulled = false; o.layers.set(ctx.dynamicLayer); } });
  const back = new THREE.PerspectiveCamera(38, 2, 0.3, 190); back.layers.enable(ctx.dynamicLayer); const ax = new THREE.Vector3(0, Math.cos(RAKE), Math.sin(RAKE)), q = new THREE.Quaternion(), v = new THREE.Vector3(); let tick = 0, shown = 0, skip = null, mode = 'fp', loose = false;
  const steer = angle => {
    fork.quaternion.setFromAxisAngle(ax, -angle); if (loose) return; q.setFromAxisAngle(ax, -angle);
    // hands stay on the grips; the forearm turns with them round the elbow end
    for (const [j, b] of arms) { b.position.set(...j.start); if (/hand/.test(j.name)) { b.position.sub(HEAD).applyQuaternion(q).add(HEAD); b.quaternion.copy(q); } else { v.set(...j.end); const e = v.clone().sub(HEAD).applyQuaternion(q).add(HEAD), d = v.sub(b.position).normalize(); b.quaternion.setFromUnitVectors(d, e.sub(b.position).normalize()); } }
  };
  const see = () => { suit.layers.set(mode === 'fp' && !loose ? ctx.shadowLayer : ctx.dynamicLayer); };
  return {
    root, rider, bones, suit, gloves, mirrors, fork, steer,
    setMode(m) { mode = m; see(); },
    /** in a fall the rider leaves the bike: the parts are then placed by crash.js */
    loosen(on) { loose = on; if (on) ctx.scene.add(rider); else { root.add(rider); bones.forEach((b, i) => { b.position.copy(at0[i]); b.quaternion.identity(); }); } see(); },
    /** what the mirrors show: a small picture of the road behind, renewed every third frame */
    update(s) {
      if (!live || loose) return; tick++; if (tick > 4 && (ctx.sunRig.frame % 2 === 1 || tick - shown < 4)) return; shown = tick; const r = ctx.renderer, sh = r.shadowMap.autoUpdate, fx = Math.cos(s.yaw), fz = Math.sin(s.yaw); back.position.set(s.px - fx * 0.2, s.py + 1.32, s.pz - fz * 0.2); back.lookAt(s.px - fx * 20, s.py + 1.1 - Math.sin(s.pitch) * 20, s.pz - fz * 20); back.updateMatrixWorld();
      root.visible = false; skip ??= ctx.scene.children.filter(c => ['street', 'hills'].includes(c.name)); for (const o of skip) o.visible = false; r.shadowMap.autoUpdate = false; const old = r.getRenderTarget(); r.setRenderTarget(rear); r.clear(); r.render(ctx.scene, back); r.setRenderTarget(old); r.shadowMap.autoUpdate = sh; root.visible = true; for (const o of skip) o.visible = true;
    },
    /** draws everything once while loading, so the first fall has nothing new for the graphics card */
    warm(on) { if (on) for (const o of [suit, gloves]) { o.visible = true; o.layers.enable(ctx.dynamicLayer); } else see(); },
    spin(a) { if (wf) wf.rotation.x = -a; if (wr) wr.rotation.x = -a; },
    pose(s, yaw, vib, lean) {
      root.position.set(s.px, s.py + s.bump * 0.03, s.pz); root.rotation.set(s.pitch, yaw, -s.lean * lean); this.spin(s.wheel); steer(s.bars + vib * 0.001); fork.position.y = HEAD.y + s.bump * 0.02;
      if (needles[0]) needles[0].rotation.z = DIAL(Math.min(1, s.v * 3.6 / 140)) + vib * 0.008; if (needles[1]) needles[1].rotation.z = DIAL(Math.min(1, s.revs * 0.92)) + vib * 0.012;
    },
  };
}
