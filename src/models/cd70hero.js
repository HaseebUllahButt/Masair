// The rider's own bike: a Honda CD 70 as sold in Pakistan, and the person on it. See docs/BIKE.md for
// the sizes and where they come from. Forward is -Z, x is the rider's right, the origin is on the ground
// halfway between the wheels. Metres and kilograms.
// The sizes are in cd70plan.js, the shapes in cd70shapes.js.
import * as T from 'three';
import { solid } from '../look/solid.js';
import { simple } from '../look/simple.js';
import { RECT } from './cd70art.js';
import { painting } from '../core/pictures.js';
import { ELBOW, LEVER, fingerBones, gripPoint, leverAxis, wristPoint } from './hands.js';
import { SHADE_BONES } from './cd70shade.js';
import { COATS, DIAL_ANGLE, FACE, HEAD, HUB, JOINTS, WHEEL, inRect, mirrorAt, mirrorShape, mirrorTurn } from './cd70plan.js';
export * from './cd70plan.js';
const art = typeof document === 'undefined' ? () => null : painting; // the checks in node have no pictures

const V = (...a) => new T.Vector3(...a);
/** each point has its own roughness, metal, clear coat and night glow, so the whole bike needs few draws. At night it sits behind its own headlamp and takes less of that light */
const finish = (name, map = null) => solid(new T.MeshStandardMaterial({ name, vertexColors: true, side: T.DoubleSide, map }), { fin: true, lamp: 0.42 });
const glove = () => solid(new T.MeshStandardMaterial({ name: 'gloves', vertexColors: true, side: T.DoubleSide, roughness: 0.82 }), { hands: true });

/** its pictures: stickers, clock and plate, and what a still mirror shows */
export const heroArt = (colour = 'red') => ({ map: art('bike', { colour, coat: COATS[colour] ?? COATS.red }), still: art('mirror') });
/** the bike, put together from its shapes (heroShapes in cd70shapes.js) */
export function buildHeroBike({ colour = 'red', shapes, pictures: { map, still } = heroArt(colour) }) {
  const root = new T.Group(), fork = new T.Group(), coat = finish('bike paint', map), part = (name, shape) => { const m = new T.Mesh(shape, coat); m.name = name; m.castShadow = m.receiveShadow = true; return m; };
  fork.name = 'fork'; fork.position.set(...HEAD); root.add(fork);
  const front = part('wheel_front', shapes.wheel_front), rear = part('wheel_rear', shapes.wheel_rear), b = part('bars', shapes.bars); front.position.set(...WHEEL.front).sub(fork.position); rear.position.set(...WHEEL.rear); fork.add(front, b); root.add(rear, part('frame', shapes.frame));
  root.userData.levers = shapes.bars.userData.span.map(([s, from, to]) => { // pull(0..1) swings one lever to its grip
    const at = b.geometry.attributes.position, rest = at.array.slice(from * 3, to * 3), pivot = gripPoint(s, ...LEVER.pivot).sub(fork.position), axis = leverAxis(s), p = V(0, 0, 0);
    return (k) => { for (let i = 0; i < rest.length; i += 3) { p.fromArray(rest, i).sub(pivot).applyAxisAngle(axis, LEVER.swing * k).add(pivot).toArray(at.array, from * 3 + i); } at.addUpdateRange(from * 3, rest.length); at.needsUpdate = true; };
  });
  const dial = new T.Group(); dial.name = 'dial'; dial.position.set(...FACE.at).sub(fork.position); dial.rotation.x = FACE.tilt; fork.add(dial);
  const needle = part('needle_speed', shapes.needle); needle.position.set(...HUB, 0); needle.rotation.z = DIAL_ANGLE(0); needle.castShadow = false; dial.add(needle);
  const [x, y, w, h] = RECT.neutral, U = (v) => (v - RECT.dial[0]) / RECT.dial[2] - 0.5, W = (v) => 0.5 - (v - RECT.dial[1]) / RECT.dial[3], N = new T.PlaneGeometry((w / RECT.dial[2]) * (FACE.w - 0.012), (h / RECT.dial[3]) * (FACE.h - 0.01)), nuv = N.attributes.uv; for (let i = 0; i < 4; i++) nuv.setXY(i, ...inRect(RECT.green, nuv.getX(i), nuv.getY(i)));
  const lamp = new T.Mesh(N, simple('picture', { map, fog: false })); lamp.name = 'lamp_neutral'; lamp.position.set(U(x + w / 2) * (FACE.w - 0.012), W(y + h / 2) * (FACE.h - 0.01), 0.0014); lamp.visible = false; dial.add(lamp); // the ride turns it on in neutral
  if (map) map.anisotropy = 4;
  for (const s of [-1, 1]) {
    const m = new T.Mesh(mirrorShape(), solid(new T.MeshStandardMaterial({ name: 'still mirror', map: still, roughness: 0.5, metalness: 0, side: T.DoubleSide }), { round: false }));
    m.name = s < 0 ? 'mirror_left' : 'mirror_right'; m.position.copy(mirrorAt(s)).sub(fork.position); m.quaternion.copy(mirrorTurn(s)); m.position.add(V(0, 0, 0.0025).applyQuaternion(m.quaternion)); m.userData.side = s; fork.add(m);
  }
  return root;
}

export function buildHeroRider({ shapes }) {
  const root = new T.Group(), bones = JOINTS.map((j) => { const b = new T.Bone(); b.name = j.name; b.position.set(...j.start); root.add(b); return b; }); root.updateMatrixWorld();
  // the sleeve is one piece from the cuff over the elbow: behind the elbow it follows its own bone, which bike.js points at a shoulder
  const arm = [-1, 1].map((s) => { const a = V(s * ELBOW[0], ELBOW[1], ELBOW[2]), w = wristPoint(s); return { a, w, d: a.clone().sub(w).normalize() }; });
  const reach = ['_left', '_right'].map((n, i) => { const b = new T.Bone(); b.name = 'reach' + n; b.position.copy(arm[i].a); b.quaternion.setFromUnitVectors(V(0, 0, 1), arm[i].d); root.add(b); return b; });
  // two fingers of each hand can leave the grip and pull the lever
  const fingers = [-1, 1].map((s) => { const f = fingerBones(s), h = bones[JOINTS.findIndex((j) => j.name === (s < 0 ? 'hand_left' : 'hand_right'))]; f.bones.forEach((b, i) => { b.updateMatrixWorld(); (i % 3 ? f.bones[i - 1] : h).attach(b); }); return f; }); root.updateMatrixWorld(true);
  const list = [...bones, ...reach, ...fingers.flatMap((f) => f.bones)]; root.userData.fingers = fingers.map((f) => f.pull);
  const skeleton = new T.Skeleton(list, list.map((b) => b.matrixWorld.clone().invert()));
  for (const [name, material] of [['suit', finish('bike metal')], ['gloves', glove()]]) { const m = new T.SkinnedMesh(shapes[name], material); m.name = name; root.add(m); m.bind(skeleton, new T.Matrix4()); m.frustumCulled = false; m.castShadow = m.receiveShadow = true; }
  return root;
}

/** the simple shapes that throw the shadow in place of the real ones (cd70shade.js). They hang on the same joints; the one of the rider is
 *  shown and hidden with the suit. They borrow the material of the suit, so they need no shader of their own */
export function buildShade(bike, rider, shapes) {
  bike.updateMatrixWorld(true); const suit = rider.getObjectByName('suit'), on = SHADE_BONES.map((n) => (n ? bike.getObjectByName(n) : bike)), here = bike.matrixWorld;
  const make = (name, skeleton, to) => { const m = new T.SkinnedMesh(shapes[name], suit.material); m.name = name; m.bind(skeleton, new T.Matrix4()); m.frustumCulled = false; m.receiveShadow = false; m.castShadow = true; m.userData.ghost = true; to.add(m); return m; };
  return [make('shade_bike', new T.Skeleton(on, on.map((b) => b.matrixWorld.clone().invert().multiply(here))), bike), make('shade_rider', suit.skeleton, suit)];
}
