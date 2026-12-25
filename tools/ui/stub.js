// A stand-in for the game: the real page, screens, thumbs and handling on an empty road, without three.js scenes.
import { createUi } from '/src/ui/index.js';
import { newState, drive, steer } from '/src/ride/handling.js';
const st = newState(), ride = { st, s: 160, pos: { x: -846, y: 0, z: 725 }, heading: 0, pitch: 0, route: { toLoop: (w, s) => (w === 'south' ? 20000 : 0) + s }, path: { at: (s, o = {}) => Object.assign(o, { x: 0, y: 0, z: s, rx: 1, rz: 0 }) }, get v() { return st.v; }, set v(v) { st.v = v; }, get leanTotal() { return 0; }, get lat() { return st.lat; }, set lat(v) { st.lat = v; }, go(s, lat) { this.s = s; st.lat = lat; }, crash: { full: true } };
const vec = () => ({ copy() {}, set() {} }), sound = [], ctx = { camera: { position: vec(), up: vec(), aspect: innerWidth / innerHeight, lookAt() {}, updateProjectionMatrix() {}, updateMatrixWorld() {} }, pools: { set() {} }, post: { final: { uniforms: { fade: { value: 1 } } } }, time: { id: localStorage.getItem('pindi-time') === 'night' ? 'night' : 'golden', set(v) { this.id = v; }, toggle() { this.set(this.id === 'night' ? 'golden' : 'night'); } } };
const audio = { horns: 0, start: async () => { sound.push('start'); }, setMaster(v) { this.master = v; }, zone() {}, horn(on) { if (on) this.horns++; } }, rig = { mode: 'fp', pause() {}, sync() {}, eyes: [0, 0], glance(x, y) { this.eyes = [x, y]; } };
let ui, t = 0; const changeStart = () => { window.rideLoad.reset(); setTimeout(() => { window.rideLoad.finish(); ui.ready(); }, 400); };
ui = createUi(ctx, { ride, rig, bike: {}, traffic: { setLevel(l) { this.level = l; } }, audio, quality: {}, changeStart });
document.getElementById('view').style.background = 'linear-gradient(#3a4a72,#c98a56 45%,#3b3638 46%,#201d22)';
window.rideLoad.finish(); window.__game = { ui, ride, ctx, audio, rig, sound, get menu() { return ui.menu; }, get in() { return last; } }; let last = {};
if (new URLSearchParams(location.search).has('slow')) await new Promise(r => setTimeout(r, 1e9)); ui.start();
requestAnimationFrame(function loop(now) { const dt = Math.min(.05, (now - t) / 1000 || .016); t = now; if (ui.playing) { last = { ...ui.read(dt) }; ride.wheelUp = last.wheelie > 0 && st.v > 1; drive(st, last.throttle, last.brake, 0, dt); steer(st, last.steer, dt); ride.s += st.v * dt; } ui.update(dt); requestAnimationFrame(loop); });
window.__ready = true;
