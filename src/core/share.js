// Fewer shaders. three.js makes a new shader for each switch of a material and for each way to draw it: plain, many at once, with a
// picture or without. Some drivers (Mesa, so most Linux PCs) make one after the other, and every picture of the browser waits: 150 to
// 400 ms for each one on a small laptop, once when it is made and once when it draws first. So things of one family share one shader.
// It knows all ways of the family, and numbers say which one is meant. The card skips the parts that are not used.
// How: vite.config.js puts one line into three.js. It calls material.tune( p ) before three.js looks for the shader: p holds the
// switches, and tune sets those of the family. From the sources without that line (tests in node) all works as before, with more shaders.
import { MeshDepthMaterial } from 'three';

// pieces (many.js, pool.js): 0 a plain thing, 1 pieces of a page, 2 many at once, 3 vehicles, 4 people (many with 12 more numbers for each), 5 a thing with bones
export const MANY = `#define MANY_WAYS
uniform float pieces; uniform highp sampler2D manyT; mat4 many_; vec3 manyC = vec3( 1.0 ); vec4 note0, note1, note2;
mat4 manyAt( ivec2 at ) { return mat4( texelFetch( manyT, at, 0 ), texelFetch( manyT, at + ivec2( 1, 0 ), 0 ), texelFetch( manyT, at + ivec2( 2, 0 ), 0 ), texelFetch( manyT, at + ivec2( 3, 0 ), 0 ) ); }
`;
/** which one of the many a call of WEBGL_multi_draw draws, also for a browser without it */
export const DRAW = `#ifndef GL_ANGLE_multi_draw
uniform int _gl_DrawID;
#define gl_DrawID _gl_DrawID
#endif
`;
/** plain things, pieces of a page (pool.js) and many at once: one vertex shader for all three. more: vehicles and things with bones too */
export function oneWay(p, more) { if (more) p.skinning = p.batching = p.batchingColor = false; else if (p.skinning || p.batching) return; p.instancing = p.instancingColor = false; p.vertexNormals = p.all = true; }

// Shadows: only the shape counts. A picture matters only where it cuts holes
MeshDepthMaterial.prototype.tune = function (p) {
  if (!(this.alphaTest > 0 && (p.map || p.alphaMap))) p.alphaTest = p.map = p.mapUv = p.alphaMap = p.alphaMapUv = false; // three.js also tests the leaves of the trees, which have no picture here: that was one more shader for nothing
  p.instancingColor = p.vertexColors = p.vertexAlphas = p.doubleSided = p.flipSided = false; p.opaque = true;
  oneWay(p, true); p.customProgramCacheKey = 'shade';
};
MeshDepthMaterial.prototype.extensions = { multiDraw: true };
