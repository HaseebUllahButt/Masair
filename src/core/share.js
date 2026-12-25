// Fewer shaders. three.js makes a new shader for each switch of a material and for each way to draw it: plain, many at once, with a
// picture or without. Some drivers (Mesa, so most Linux PCs) make one after the other, and every picture of the browser waits: 150 to
// 400 ms for each one on a small laptop, once when it is made and once when it draws first. So things of one family share one shader.
// It knows all ways of the family, and numbers say which one is meant. The card skips the parts that are not used.
// How: vite.config.js puts one line into three.js. It calls material.tune( p ) before three.js looks for the shader: p holds the
// switches, and tune sets those of the family. From the sources without that line (tests in node) all works as before, with more shaders.
import { DataTexture, FloatType, MeshDepthMaterial, RGBAFormat, ShaderChunk } from 'three';

// Lists that not every shape has. They always sit at the same place of a shader, and there the card finds plain white for a shape without
const AT = { position: 0, normal: 1, uv: 2, color: 3 };
export function fixedPlaces(renderer) {
  const gl = renderer.getContext(), link = gl.linkProgram, set = () => gl.vertexAttrib4f(AT.color, 1, 1, 1, 1);
  gl.linkProgram = p => { for (const n in AT) gl.bindAttribLocation(p, AT[n], n); link.call(gl, p); }; set(); renderer.domElement.addEventListener('webglcontextrestored', set); manyPlaces(renderer);
}

// Many at once (InstancedMesh): three.js gives each one's place as four more lists. A shader shared with plain things would then read
// them for every corner of every house, and a quarter more work for the shapes is the price (tools/card.mjs, Intel Xe). So the places
// and colours lie in a small picture of numbers, 16 things in a row and four numbers of four for each: only the many read it.
// pieces (also used by pool.js): 0 a plain thing, 1 pieces of a page, 2 many at once
export const MANY = `#define MANY_WAYS
uniform float pieces; uniform highp sampler2D manyT; mat4 many_; vec3 manyC = vec3( 1.0 );
`;
const inFront = (chunk, sum, more) => { const t = ShaderChunk[chunk]; if (!t.includes(sum)) throw new Error('three.js changed: ' + chunk); ShaderChunk[chunk] = t.replace(sum, () => '\n#ifdef MANY_WAYS\n if ( pieces > 1.5 ) { ' + more + ' }\n#endif\n' + sum); };
inFront('uv_vertex', ShaderChunk.uv_vertex, 'ivec2 at = ivec2( ( gl_InstanceID & 15 ) << 2, gl_InstanceID >> 4 ); many_ = mat4( texelFetch( manyT, at, 0 ), texelFetch( manyT, at + ivec2( 1, 0 ), 0 ), texelFetch( manyT, at + ivec2( 2, 0 ), 0 ), texelFetch( manyT, at + ivec2( 3, 0 ), 0 ) ); manyC = vec3( many_[ 0 ].w, many_[ 1 ].w, many_[ 2 ].w ); many_[ 0 ].w = many_[ 1 ].w = many_[ 2 ].w = 0.0;');
inFront('project_vertex', 'mvPosition = modelViewMatrix * mvPosition;', 'mvPosition = many_ * mvPosition;');
inFront('worldpos_vertex', 'worldPosition = modelMatrix * worldPosition;', 'worldPosition = many_ * worldPosition;');
inFront('defaultnormal_vertex', 'transformedNormal = normalMatrix * transformedNormal;', 'mat3 im = mat3( many_ ); transformedNormal /= vec3( dot( im[ 0 ], im[ 0 ] ), dot( im[ 1 ], im[ 1 ] ), dot( im[ 2 ], im[ 2 ] ) ); transformedNormal = im * transformedNormal;');
function manyPlaces(renderer) {
  const gl = renderer.getContext(), unit = Math.min(gl.getParameter(gl.MAX_COMBINED_TEXTURE_IMAGE_UNITS), 64) - 1, own = new WeakMap(); let keeper = null; // slots.js leaves this place free
  const fill = (o, t) => { const m = o.instanceMatrix, c = o.instanceColor, d = t.image.data; d.set(m.array); for (let i = 0; i < m.count; i++) for (let k = 0; k < 3; k++) d[i * 16 + k * 4 + 3] = c ? c.array[i * 3 + k] : 1; t.of = m; t.at = m.version; t.ink = c; t.inkAt = c?.version; t.needsUpdate = true; };
  /** three.js (vite.config.js) and lane.js call this right before a thing is drawn. object: null for a plain thing, and after the many are drawn */
  renderer.many = (program, object, textures) => {
    if (textures) keeper = textures; let u = program.many; if (u === undefined) { const l = program.getUniforms().map; u = program.many = l.manyT ? l.pieces.addr : null; if (u !== null) gl.uniform1i(l.manyT.addr, unit); }
    if (u === null) return; if (object === null) { gl.uniform1f(u, 0); return; }
    let t = own.get(object); if (!t || t.image.height < object.instanceMatrix.count / 16) { t?.dispose(); const h = Math.ceil(object.instanceMatrix.count / 16); t = new DataTexture(new Float32Array(h * 256), 64, h, RGBAFormat, FloatType); if (!own.has(object)) object.addEventListener('dispose', () => { own.get(object)?.dispose(); own.delete(object); }); own.set(object, t); }
    if (t.of !== object.instanceMatrix || t.at !== t.of.version || t.ink !== object.instanceColor || t.inkAt !== t.ink?.version) fill(object, t); keeper.setTexture2D(t, unit); gl.uniform1f(u, 2);
  };
}
/** plain things, pieces of a page (pool.js) and many at once: one vertex shader for all three */
export function oneWay(p) { if (p.skinning || p.batching) return; p.instancing = p.instancingColor = false; p.all = true; }

// Shadows: only the shape counts. A picture matters only where it cuts holes
MeshDepthMaterial.prototype.tune = function (p) {
  if (!(this.alphaTest > 0)) p.map = p.mapUv = p.alphaMap = p.alphaMapUv = false;
  p.instancingColor = p.vertexColors = p.vertexAlphas = p.doubleSided = p.flipSided = false; p.opaque = true;
  if (!this.ownShape) { oneWay(p); if (p.all) p.customProgramCacheKey = 'shade'; }
};
