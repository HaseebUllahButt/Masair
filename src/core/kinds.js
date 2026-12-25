// three.js looks for a new program each time one material goes from a plain object to an instanced or batched one
// and back: a long search, in every picture. So each kind of object gets its own copy of such a material.
import { MeshDepthMaterial } from 'three';
const depths = new Map(), twins = new Map();
/** the material that draws the shadow of an instanced, batched or bending object; plain ones keep three's own */
export function ownDepth(o) {
  const k = o.isSkinnedMesh ? 'skin' : o.isBatchedMesh ? 'batch' : o.instanceColor ? 'colour' : 'many'; let m = depths.get(k); if (!m) { m = new MeshDepthMaterial(); m.name = 'depth ' + k; depths.set(k, m); }
  o.customDepthMaterial ??= m; return o;
}
/** the same material for instanced objects */
export function forMany(material) { let m = twins.get(material); if (!m) { m = material.clone(); m.name = material.name; if (material.tiny !== undefined) m.tiny = material.tiny; /* clone() leaves it out, and that makes a second, longer shader */ twins.set(material, m); } return m; }
