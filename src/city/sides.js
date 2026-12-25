// What stands behind the front row: back houses, boundary walls, open plots, side streets, and the low roofs far away.
// Owner: SIDES. How the three functions are called: docs/CITY.md, "Behind the front row".

/** plans everything after the street itself has claimed its places; w: see docs/CITY.md. Answers the far things: { chunk id: list } */
export function planSides(w) { void w; return {}; }
/** draws c.back of one 64 m cell; lod 0 = near, 1 = middle; low = a phone */
export function drawSides(mesh, c, lod, e) { void mesh; void c; void lod; void e; }
/** draws the far things of one 256 m chunk */
export function drawFar(mesh, list, e) { void mesh; void list; void e; }
