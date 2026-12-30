// The walking street of Raja Bazaar on the map: its middle line from the gate at Fowara Chowk (metre 10) to the gate at Dingi Khoi (metre 359).
// The same line as in landmarks/raja/walk.js, which draws the arches 10 m from it on both sides. Pictures of August 2026 show an open, nearly
// empty paving: one or two carts in the first 60 m, and most people walk along the arches.
export const RAJA = { name: 'Raja Bazar', x: -892.2, z: -1445, tx: .0685, tz: -.99765, nx: .99765, nz: .0685, to: 359 };
export const onRaja = S => S.cls === 'walk' && S.name === RAJA.name;
/** a place `s` metres along the middle line and `o` metres to its east side */
export const rajaAt = (s, o) => [RAJA.x + RAJA.tx * s + RAJA.nx * o, RAJA.z + RAJA.tz * s + RAJA.nz * o];
/** metres from the middle line, + is the east side */
export const rajaOff = (x, z) => (x - RAJA.x) * RAJA.nx + (z - RAJA.z) * RAJA.nz;
/** metres from the middle line to the row of people along the arches: between the benches and the arches, and round the two wooden boxes at Dingi Khoi */
export const rajaRow = z => z < -1788 && z > -1800 ? 8 : 8.6;
