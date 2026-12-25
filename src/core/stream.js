import { Box3, Vector3 } from 'three';
import { Feed } from '../city/feed.js';

// The road and Metro share a budget. Keep the arrays for collisions, but
// upload them before visibility so a turn cannot trigger a large transfer.
export function stream(ctx) {
  if (ctx.staticFeed) return ctx.staticFeed;
  const feed = new Feed(ctx.renderer);
  let frame = -1, left;
  return ctx.staticFeed = {
    /** together: a standing piece of the ground, it may lie in a page with others (pool.js) */
    send(g, flush = false, together = false) {
      if (g.userData.buffers) return true;
      const now = ctx.renderer.info.render.frame;
      if (frame !== now) { frame = now; left = 320 * 1024; }
      // A teleport can call settle without rendering another frame.
      if (flush) return feed.send(g, Infinity, together) >= 0;
      if (left <= 0) return false;
      left = feed.send(g, left, together);
      return left >= 0;
    },
    drop(g) { feed.drop(g); },
  };
}

// Fixed meshes only. Keep the section sphere for the shared Metro detail
// switch. Use the smaller world box for the camera, mirrors and shadows.
export function fixedBounds(m, box) {
  m.matrixWorldAutoUpdate = false;
  if (!box) return;
  const bounds = new Box3(new Vector3(...box.min), new Vector3(...box.max));
  m.intersectsFrustum = f => f.intersectsBox(bounds);
}
