// Puts the finished landmark models (src/models) on the ground that layout.js kept for them. They are built
// while the game loads, so nothing stutters when one comes into view.
export async function createLandmarks(ctx, group, list, view) {
  const all = []; for (const l of list) { const M = ctx.models?.[l.id]; if (!M) continue; let g; try { g = M.build(); } catch (e) { console.warn('landmark', l.id, e); continue; } g.name = 'landmark ' + l.id; g.position.set(l.x, l.y, l.z); g.rotation.y = l.turn; g.traverse(o => { if (o.isMesh) o.castShadow = o.receiveShadow = true; }); g.visible = false; group.add(g); g.updateMatrixWorld(true); all.push({ ...l, g }); await new Promise(r => setTimeout(r)); }
  let n = 0, x = 1e9, z = 1e9; return { list, update(p) { if (n++ % 10 && Math.hypot(p.x - x, p.z - z) < 20) return; x = p.x; z = p.z; for (const l of all) l.g.visible = Math.hypot(l.x - p.x, l.z - p.z) < view; }, dispose() { for (const l of all) l.g.removeFromParent(); } };
}
