// The brown board by the road with the name of a place at the lake (stops.js), painted by core/picture-worker.js.
export function paintBoard(pen, { ur, name }) {
  const g = pen(512, 256);
  g.fillStyle = '#5b3420'; g.fillRect(0, 0, 512, 256); g.strokeStyle = '#efe6d2'; g.lineWidth = 7; g.beginPath(); g.roundRect(12, 12, 488, 232, 22); g.stroke(); g.fillStyle = '#efe6d2'; g.textBaseline = 'middle';
  g.beginPath(); g.moveTo(44, 128); g.lineTo(84, 88); g.lineTo(84, 114); g.lineTo(122, 114); g.lineTo(122, 142); g.lineTo(84, 142); g.lineTo(84, 168); g.closePath(); g.fill(); // the arrow: to the left
  g.textAlign = 'center'; const fit = (t, y, size, fam) => { g.font = `600 ${size}px ${fam}`; const w = g.measureText(t).width; if (w > 340) g.font = `600 ${size * 340 / w}px ${fam}`; g.fillText(t, 312, y); }; fit(ur, 84, 74, '"Noto Nastaliq Urdu", "Noto Naskh Arabic", "Noto Sans Arabic", serif'); fit(name, 184, 56, '"Inter", "Segoe UI", "Noto Sans", sans-serif');
  return g;
}
