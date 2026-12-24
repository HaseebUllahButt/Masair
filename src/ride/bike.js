import * as THREE from 'three';
export function buildBike() { const root = new THREE.Group(); return { root, pose(s, yaw, vib, lean) { root.position.set(s.px, s.py, s.pz); root.rotation.set(s.pitch, yaw, -s.lean * lean); } }; }
