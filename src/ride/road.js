// The road as the wheels feel it: joints of bridges, patches, the grain of old asphalt. Heights in metres, always the same
// at the same place, so that both wheels meet every joint one after the other. (Guessed: the map knows no single pothole.)
const hash = n => { const x = Math.sin(n * 91.7 + 17.3) * 43758.5453; return x - Math.floor(x); }, wave = (s, L, seed) => { const i = Math.floor(s / L), f = s / L - i, u = f * f * (3 - 2 * f); return (hash(i + seed) * (1 - u) + hash(i + 1 + seed) * u) * 2 - 1; };
const edge = (d, w) => { const a = Math.abs(d) / w; return a < 1 ? 1 - a * a * (3 - 2 * a) : 0; };
/** s metres along the road, lat metres right of its middle, bridge: a joint every 24 m */
export function bumps(s, lat, bridge, side) {
  const seed = side * 977; let y = 0.0016 * wave(s, 0.55, seed + 5) + 0.0035 * wave(s + lat * 0.7, 2.7, seed) + 0.007 * wave(s - lat * 0.4, 11, seed + 40);
  if (bridge) y -= 0.013 * edge(((s % 24) + 24) % 24 - 12, 0.09); // the gap of a joint
  const i = Math.floor(s / 37), at = i * 37 + 5 + 24 * hash(i + seed + 300), r = hash(i + seed + 600); if (r < 0.6) { const l = (r - 0.3) * 14; if (Math.abs(lat - l) < 1.3) { const d = s - at; y += r < 0.3 ? 0.012 * edge(d - 1, 1) : d > 0 && d < 2.4 ? 0.011 * Math.min(1, d / 0.12, (2.4 - d) / 0.12) : 0; } } // a sunk manhole or a patch with sharp edges
  return y;
}
