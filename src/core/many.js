// The page's half of share.js. The workers do not load this file: it needs the part of three.js that draws (50 kB more for each worker)
import { DataTexture, FloatType, Matrix4, RGBAFormat, ShaderChunk } from 'three';

// Lists that not every shape has. They always sit at the same place of a shader, and there the card finds plain white for a shape without
const AT = { position: 0, normal: 1, uv: 2, color: 3 };
export function fixedPlaces(renderer) {
  const gl = renderer.getContext(), link = gl.linkProgram, set = () => gl.vertexAttrib4f(AT.color, 1, 1, 1, 1);
  gl.linkProgram = p => { for (const n in AT) gl.bindAttribLocation(p, AT[n], n); link.call(gl, p); }; set(); renderer.domElement.addEventListener('webglcontextrestored', set); manyPlaces(renderer);
}

// Many at once (InstancedMesh): three.js gives each one's place as four more lists. A shader shared with plain things would then read
// them for every corner of every house, and a quarter more work for the shapes is the price (tools/card.mjs, Intel Xe). So the places
// and colours lie in a small picture of numbers, 16 things in a row and four numbers of four for each: only the many read it.
// Vehicles (BatchedMesh) and people have 12 more numbers for each one: note0 to note2, in shaders that say with NOTES which number tells them
// apart. Things with bones (shaders with BONES) have the place of each bone there, seen from the thing. What three.js reads from lists of
// their own, two bones and how much of the first, stands in the list uv.
// pieces (also used by pool.js): 0 a plain thing, 1 pieces of a page, 2 many at once, 3 vehicles, 4 people, 5 bones
const inFront = (chunk, sum, more) => { const t = ShaderChunk[chunk]; if (!t.includes(sum)) throw new Error('three.js changed: ' + chunk); ShaderChunk[chunk] = t.replace(sum, () => '\n#ifdef MANY_WAYS\n if ( pieces > 1.5 ) { ' + more + ' }\n#endif\n' + sum); };
inFront('uv_vertex', ShaderChunk.uv_vertex, `ivec2 at = ivec2( ( gl_InstanceID & 15 ) << 2, gl_InstanceID >> 4 );
  #ifdef BONES
    if ( pieces > 4.5 ) { int b = int( uv.x ); at = ivec2( ( b & 15 ) << 2, ( b & 63 ) >> 4 ); } else
  #endif
  #ifdef NOTES
    if ( pieces > 2.5 ) at = ivec2( ( NOTES & 7 ) << 3, NOTES >> 3 );
  #endif
  many_ = manyAt( at );
  #ifdef BONES
    if ( pieces > 4.5 ) { int b = int( uv.x ) >> 6; many_ = many_ * uv.y + manyAt( ivec2( ( b & 15 ) << 2, b >> 4 ) ) * ( 1.0 - uv.y ); } else
  #endif
  #ifdef NOTES
    if ( pieces > 2.5 ) { note0 = texelFetch( manyT, at + ivec2( 4, 0 ), 0 ); note1 = texelFetch( manyT, at + ivec2( 5, 0 ), 0 ); note2 = texelFetch( manyT, at + ivec2( 6, 0 ), 0 ); } else
  #endif
  { manyC = vec3( many_[ 0 ].w, many_[ 1 ].w, many_[ 2 ].w ); many_[ 0 ].w = many_[ 1 ].w = many_[ 2 ].w = 0.0; }`);
inFront('project_vertex', 'mvPosition = modelViewMatrix * mvPosition;', 'mvPosition = many_ * mvPosition;');
inFront('worldpos_vertex', 'worldPosition = modelMatrix * worldPosition;', 'worldPosition = many_ * worldPosition;');
inFront('defaultnormal_vertex', 'transformedNormal = normalMatrix * transformedNormal;', `mat3 im = mat3( many_ );
  #ifdef BONES
    if ( pieces < 4.5 )
  #endif
  transformedNormal /= vec3( dot( im[ 0 ], im[ 0 ] ), dot( im[ 1 ], im[ 1 ] ), dot( im[ 2 ], im[ 2 ] ) ); transformedNormal = im * transformedNormal;`);
function manyPlaces(renderer) {
  const gl = renderer.getContext(), unit = Math.min(gl.getParameter(gl.MAX_COMBINED_TEXTURE_IMAGE_UNITS), 64) - 1, own = new WeakMap(); let keeper = null; // slots.js leaves this place free
  const fill = (o, t) => { const m = o.instanceMatrix, c = o.instanceColor, d = t.image.data, n = t.many = Math.min(o.count, m.count); d.set(n < m.count ? m.array.subarray(0, n * 16) : m.array); for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) d[i * 16 + k * 4 + 3] = c ? c.array[i * 3 + k] : 1; t.of = m; t.at = m.version; t.ink = c; t.inkAt = c?.version; t.needsUpdate = true; };
  /** always the whole picture of numbers: for a part of one the driver stops in the middle of the drawing and starts again, and that costs a quarter of a picture (tools/card.mjs) */
  /** the vehicles of this drawing in the order in which they are drawn: place, then the 12 numbers of its own */
  const cars = (o, t) => { const d = t.image.data, m = o._matricesTexture.image.data, who = o._indirectTexture.image.data, x = o.material.notes.image.data; for (let i = 0, n = o._multiDrawCount; i < n; i++) { const a = i * 32, b = who[i] * 16, c = who[i] * 12; for (let k = 0; k < 16; k++) d[a + k] = m[b + k]; for (let k = 0; k < 12; k++) d[a + 16 + k] = x[c + k]; } t.needsUpdate = true; };
  /** the bones seen from the thing itself. Worked out here with full numbers: far from the start of the road the card's own are 1 mm rough */
  const bone = new Matrix4(), bones = (o, t) => { const { bones: B, boneInverses: I } = o.skeleton; for (let i = 0; i < B.length; i++) bone.multiplyMatrices(o.bindMatrixInverse, B[i].matrixWorld).multiply(I[i]).multiply(o.bindMatrix).toArray(t.image.data, i * 16); t.needsUpdate = true; };
  const picture = (o, high) => { let t = own.get(o); if (t && t.image.height >= high) return t; t?.dispose(); t = new DataTexture(new Float32Array(high * 256), 64, high, RGBAFormat, FloatType); if (!own.has(o)) (o.isBatchedMesh ? o._indirectTexture : o).addEventListener('dispose', () => { own.get(o)?.dispose(); own.delete(o); }); own.set(o, t); return t; };
  /** a changed picture goes straight to the card. three.js makes it, but would set all its settings again each time, and some twenty change in every picture of the ride */
  const show = t => {
    const P = renderer.properties, p = P.get(t); if (p.__webglTexture === undefined || p.__version === undefined || p.__version === t.version) { keeper.setTexture2D(t, unit); return; }
    const s = renderer.state, at = gl.TEXTURE0 + unit, { data, width, height } = t.image; s.activeTexture(at); s.bindTexture(gl.TEXTURE_2D, p.__webglTexture, at);
    s.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); s.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); s.pixelStorei(gl.UNPACK_ROW_LENGTH, 0); s.pixelStorei(gl.UNPACK_SKIP_PIXELS, 0); s.pixelStorei(gl.UNPACK_SKIP_ROWS, 0);
    gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, width, height, gl.RGBA, gl.FLOAT, data); p.__version = t.version; P.get(t.source).__version = t.source.version;
  };
  /** three.js (vite.config.js) and lane.js call this right before a thing is drawn. object: null after the many are drawn */
  renderer.many = (program, object, textures) => {
    if (textures) keeper = textures; let u = program.many; if (u === undefined) { const l = program.getUniforms().map; u = program.many = l.manyT ? l.pieces.addr : null; if (u !== null) gl.uniform1i(l.manyT.addr, unit); }
    if (u === null) { if (object !== null && object.isInstancedMesh) object.instanceMatrix.direct = false; /* a shader that reads the lists themselves (vite.config.js) */ return; } let t = null, way = 0; if (object === null) ; else if (object.notes) { way = 4; t = object.notes; } else if (object.isInstancedMesh) { way = 2; object.instanceMatrix.direct ??= true; t = picture(object, Math.ceil(object.instanceMatrix.count / 16)); if (t.of !== object.instanceMatrix || t.at !== t.of.version || t.many < object.count || t.ink !== object.instanceColor || t.inkAt !== t.ink?.version) fill(object, t); }
    else if (object.isBatchedMesh) { way = 3; t = picture(object, Math.ceil(object._maxInstanceCount / 8)); cars(object, t); } else if (object.isSkinnedMesh) { way = 5; t = picture(object, Math.ceil(object.skeleton.bones.length / 16)); bones(object, t); }
    if (t !== null) show(t); gl.uniform1f(u, way);
  };
}
