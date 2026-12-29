// The one shader of all shadows: houses, pieces of a page, trees, cars, people and the rider. Only the shape counts there,
// and the ways to place a shape are the same as in the picture (core/many.js). Before, cars, people and rider had one each.
import { MANY, DRAW } from './share.js';
import { withPieces } from './pool.js';
import { BEND } from '../city/people.js';
import { PARK } from '../city/bikeshapes.js';
/** the seconds of the game, for all that moves by itself */
export const clock = { value: 0 };
export function shade(s) {
  withPieces(s); if (!s.all) return; s.uniforms.uTime = clock;
  s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
#define BONES
#define NOTES ( gl_DrawID + gl_InstanceID )
${DRAW}uniform float uTime; attribute vec4 aux;${BEND}${PARK}`).replace('#include <begin_vertex>', `#include <begin_vertex>
  if ( pieces > 3.5 && pieces < 4.5 ) { vec3 up = vec3( 0.0, 1.0, 0.0 ); bend( transformed, up, aux.w, aux.z / 255.0, uTime ); }
  else if ( pieces > 1.5 && pieces < 2.5 && manyC.x > 4095.0 ) { vec3 up = vec3( 0.0, 1.0, 0.0 ); parkTurn( transformed, up, aux.w, manyC ); } // a parked bike`);
}
