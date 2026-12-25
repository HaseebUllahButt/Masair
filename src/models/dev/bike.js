// A small studio for the rider's bike, without the city: window.shoot(view, colour) draws one picture.
import * as THREE from 'three';
import { painted } from '../../core/pictures.js';
import { buildHeroBike, buildHeroRider, DIAL_ANGLE } from '../cd70hero.js';
import { heroShapes } from '../cd70shapes.js';
const r = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }), scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(30, 1, 0.02, 50); document.body.append(r.domElement); r.shadowMap.enabled = true; r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 0.9;
const sky = document.createElement('canvas'); sky.width = 8; sky.height = 256; const c = sky.getContext('2d'), g = c.createLinearGradient(0, 0, 0, 256); for (const [t, k] of [[0, '#5c7fae'], [0.35, '#a9bccb'], [0.49, '#ffd9a2'], [0.51, '#6a5d52'], [1, '#3a3734']]) g.addColorStop(t, k); c.fillStyle = g; c.fillRect(0, 0, 8, 256);
const tex = new THREE.CanvasTexture(sky); tex.mapping = THREE.EquirectangularReflectionMapping; tex.colorSpace = THREE.SRGBColorSpace; scene.environment = new THREE.PMREMGenerator(r).fromEquirectangular(tex).texture; scene.background = new THREE.Color(0xb9b6b0);
const sun = new THREE.DirectionalLight(0xffdfb4, 3); sun.position.set(2.4, 3, 1.2); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -1.6, right: 1.6, top: 1.6, bottom: -1.6, far: 9 }); sun.shadow.normalBias = 0.004; scene.add(sun);
const floor = new THREE.Mesh(new THREE.PlaneGeometry(30, 30), new THREE.MeshStandardMaterial({ color: 0x55534f })); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
const VIEW = { photo: [[4.2, 0.75, -0.35], [0.03, 0.5, 0], 19.5], right: [[4.2, 0.95, 0.0], [0, 0.82, 0], 26], left: [[-4.2, 0.75, 0], [0, 0.55, 0], 20], behind: [[0.9, 1.5, 3], [0, 0.82, 0], 34], front: [[-1.3, 1.35, -2.6], [0, 0.85, 0], 36], cockpit: [[-0.06, 1.38, 0.3], [0, 0.88, -0.32], 40], saddle: [[0, 1.5, 0.58], [0, 1.5 - Math.tan(8 * Math.PI / 180), -0.42], 68], hands: [[-0.05, 1.35, 0.25], [0.25, 0.98, -0.2], 34], engine: [[1.1, 0.5, -0.5], [0, 0.35, 0], 34] };
let bike, rider, was;
window.shoot = async (view, colour = 'red', withRider = true) => {
  if (was !== colour) { if (bike) scene.remove(bike); bike = buildHeroBike({ colour, shapes: heroShapes({ colour }) }); scene.add(bike); was = colour; } await painted(); if (!rider) { rider = buildHeroRider({ shapes: heroShapes() }); scene.add(rider); } rider.visible = withRider; const fp = view === 'saddle' || view === 'hands' || (view === 'cockpit' && withRider); rider.getObjectByName('suit').visible = !fp;
  bike.getObjectByName('needle_speed').rotation.z = DIAL_ANGLE(45); bike.getObjectByName('lamp_neutral').visible = true; const [p, t, f] = VIEW[view]; cam.position.set(...p); cam.fov = f; cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix(); cam.lookAt(...t); r.setSize(innerWidth, innerHeight); r.render(scene, cam); return r.info.render;
};
window.__ready = true;
