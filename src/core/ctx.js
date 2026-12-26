// The one object every part of the game shares.
import * as THREE from 'three';
import { loadMap } from './maps.js';
import { pickQuality, smoothEdges } from './quality.js';
import { noMore } from './early.js';
import { shortLane } from './lane.js';
import { stillRoot } from './still.js';
import { drawDirect } from '../look/film.js';
import { patchShaders } from '../look/chunks.js';
import { shaderMaker } from './shaders.js';
import { clock } from './shade.js';
import { createSky } from '../look/sky.js';
import { Sun, DYNAMIC_LAYER, SHADOW_ONLY } from '../look/sun.js';
import { P } from '../look/palette.js';
import { TimeOfDay, Pools } from '../look/time.js';
import { Unseen } from '../look/unseen.js';
import { fixedPlaces } from './many.js';

/** quick: do not wait for the first sky (ctx.sky.begun). The start of the game uses that time for other work.
 *  size( renderer, quality ) gives the picture its size before the card gets any work: later the page would stand still until all of it is done */
export async function createCtx(canvas, quick = false, size) {
  noMore(); const renderer = new THREE.WebGLRenderer({ canvas, antialias: smoothEdges(), powerPreference: 'high-performance', stencil: false, alpha: false });
  // Each question to the card waits for all shaders that were sent before it. So the ones three.js asks later are asked now,
  // and only the dev server reads the error log of every shader (a built game has the same shaders)
  renderer.capabilities.getMaxAnisotropy(); for (const n of ['WEBGL_clip_cull_distance', 'WEBGL_multi_draw', 'KHR_parallel_shader_compile', 'EXT_disjoint_timer_query_webgl2', 'EXT_texture_filter_anisotropic', 'OVR_multiview2', 'EXT_clip_control', 'WEBGL_render_shared_exponent']) renderer.extensions.has(n);
  renderer.debug.checkShaderErrors = !!import.meta.env?.DEV;
  const quality = pickQuality(renderer.getContext()); patchShaders(!quality.level); if (quality.short) drawDirect(); // before any material is made
  size?.(renderer, quality);
  fixedPlaces(renderer); const lane = shortLane(renderer); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.toneMapping = THREE.NoToneMapping; renderer.outputColorSpace = THREE.LinearSRGBColorSpace; /* our own film step makes the screen colours; with any other value compileAsync prepares shaders that no picture uses */ renderer.info.autoReset = false;
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(70, 1, 0.1, 2600);
  camera.layers.enable(DYNAMIC_LAYER); stillRoot(scene);
  scene.fog = new THREE.FogExp2(P.fogAway, P.fogDensity); // the real haze lives in look/chunks.js
  const uniforms = { time: clock }, time = new TimeOfDay(uniforms); const sky = createSky(renderer, scene, quality, uniforms.time, time.id), sun = new Sun(scene, quality, renderer), shaders = shaderMaker(renderer, scene, camera); if (!quick) await sky.begun;
  const ctx = { scene, camera, renderer, lane, shaders, quality, sun: sun.near, sunRig: sun, sky, materials: {}, loadMap, uniforms, time, pools: new Pools(), dynamicLayer: DYNAMIC_LAYER, shadowLayer: SHADOW_ONLY, load: 0 /* work to leave out, 0 to 3: Load in quality.js */ }; ctx.unseen = new Unseen(ctx); return ctx;
}
