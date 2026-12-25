// The long sign of a station or a stop: its name in both languages, painted by core/picture-worker.js for kit.js.
export function paintSign(pen, { title, urdu, bg }) {
  const c = pen(1024, 256);
  c.fillStyle = bg; c.fillRect(0, 0, 1024, 256);
  c.fillStyle = c.strokeStyle = 'white'; c.lineWidth = 6; c.strokeRect(10, 10, 1004, 236);
  c.textAlign = 'center';
  c.font = 'bold 92px sans-serif'; c.fillText(urdu, 512, 112, 935);
  c.font = 'bold ' + (urdu ? 84 : 119) + 'px sans-serif'; c.fillText(title, 512, urdu ? 216 : 169, 935);
  if (bg === '#103960') { c.fillStyle = '#c72436'; c.fillRect(16, 219, 992, 23); c.fillStyle = '#fff'; c.fillRect(0, 230, 32, 26); } // the white corner is for the lamps
  return c;
}
