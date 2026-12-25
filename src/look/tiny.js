// The short light (chunks.js), the film as a table (film.js) and four plain looks at a shadow map. ?tiny=0 is the long way of three.js, for comparisons
const on = !/[?&]tiny=0/.test(globalThis.location?.search ?? '');
export const tiny = { on, lut: on, soft: on };
