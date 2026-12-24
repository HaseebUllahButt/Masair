// Puts the finished landmark models (src/models) on the ground that layout.js kept for them.
import * as THREE from 'three';
export function createLandmarks(ctx, group, list, view) {
  const all = list.filter(l => ctx.models?.[l.id]).map(l => ({ ...l, g: null })); let still = 0;
  return { list, update(p) { if (still++ % 15) return; for (const l of all) { const d = Math.hypot(l.x - p.x, l.z - p.z); if (!l.g && d < view + 60) { try { l.g = ctx.models[l.id].build(); } catch (e) { console.warn('landmark', l.id, e); l.g = new THREE.Group(); } l.g.name = 'landmark ' + l.id; l.g.position.set(l.x, l.y, l.z); l.g.rotation.y = l.turn; l.g.traverse(o => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; } }); group.add(l.g); l.g.updateMatrixWorld(true); } if (l.g) l.g.visible = d < view; } }, dispose() { for (const l of all) l.g?.removeFromParent(); } };
}
