// Things that never move need no new matrices. three.js walks through every object in every picture and works out
// where it stands, also for thousands of houses. Here such a group is worked out once, and each new piece once
// when it is added. A piece must stand at its place before it is added, or call updateMatrixWorld(true) itself.
import { Object3D } from 'three';
const walk = Object3D.prototype.updateMatrixWorld;

export function still(group) {
  if (!group || group.userData.still) return group; group.userData.still = true;
  group.updateMatrixWorld = function (force) { if (force === true) walk.call(this, true); };
  group.addEventListener('childadded', e => walk.call(e.child, true));
  if (group.matrixAutoUpdate) group.updateMatrix(); group.matrixAutoUpdate = false; walk.call(group, true); return group;
}
/** the root of the scene stands at zero. Without this three.js works out every matrix again, also the fixed ones */
export function stillRoot(scene) { scene.matrixAutoUpdate = false; scene.updateMatrix(); scene.updateMatrixWorld(true); }
