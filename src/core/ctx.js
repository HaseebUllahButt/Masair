// The one object every part of the game shares.
import * as THREE from 'three';
import { loadMap } from './maps.js';
import { pickQuality, smoothEdges } from './quality.js';
import { shortLane } from './lane.js';
import { stillRoot } from './still.js';
import { drawDirect } from '../look/film.js';
import { patchShaders } from '../look/chunks.js';
import { createSky } from '../look/sky.js';
import { Sun, DYNAMIC_LAYER, SHADOW_ONLY } from '../look/sun.js';
import { P } from '../look/palette.js';
import { TimeOfDay, Pools } from '../look/time.js';
import { way } from '../look/shared.js';
import { Versions } from '../look/versions.js';

export async function createCtx(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: smoothEdges(), powerPreference: 'high-performance', stencil: false, alpha: false });
  const quality = pickQuality(renderer.getContext()); patchShaders(!quality.level); if (quality.short) drawDirect(); // before any material is made
  const lane = shortLane(renderer); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.toneMapping = THREE.NoToneMapping; renderer.outputColorSpace = THREE.LinearSRGBColorSpace; /* our own film step makes the screen colours; with any other value compileAsync prepares shaders that no picture uses */ renderer.info.autoReset = false;
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(70, 1, 0.1, 2600);
  camera.layers.enable(DYNAMIC_LAYER); stillRoot(scene);
  scene.fog = new THREE.FogExp2(P.fogAway, P.fogDensity); // the real haze lives in look/chunks.js
  const uniforms = { time: { value: 0 } }, time = new TimeOfDay(uniforms); way.day = time.id !== 'night' && !/[?&]day=0/.test(location.search); const sky = createSky(renderer, scene, quality, uniforms.time, time.id), sun = new Sun(scene, quality, renderer);
  const ctx = { scene, camera, renderer, lane, quality, sun: sun.near, sunRig: sun, sky, materials: {}, loadMap, uniforms, time, pools: new Pools(), dynamicLayer: DYNAMIC_LAYER, shadowLayer: SHADOW_ONLY }; ctx.versions = new Versions(ctx); return ctx;
}
