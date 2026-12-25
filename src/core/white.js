// One white point. A plain material that carries it as its picture has the same fragment shader as a material with a real
// picture. The card then finds that shader ready and does not make another one, which takes about 0.12 s on the owner's PC.
import { DataTexture } from 'three';
let t = null; export function plainWhite() { if (!t) { t = new DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1); t.name = 'white'; t.needsUpdate = true; } return t; }
