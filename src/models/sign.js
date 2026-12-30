// The long sign of a station or a stop: its name in both languages, painted by core/picture-worker.js for kit.js.
export function paintSign(pen, { title, urdu, bg }) {
  if (title === 'Faizabad Station' && bg === '#103960') return faizabad(pen, title, urdu);
  const c = pen(1024, 256);
  c.fillStyle = bg; c.fillRect(0, 0, 1024, 256);
  c.fillStyle = c.strokeStyle = 'white'; c.lineWidth = 6; c.strokeRect(10, 10, 1004, 236);
  c.textAlign = 'center';
  c.font = 'bold 92px sans-serif'; c.fillText(urdu, 512, 112, 935);
  c.font = 'bold ' + (urdu ? 84 : 119) + 'px sans-serif'; c.fillText(title, 512, urdu ? 216 : 169, 935);
  if (bg === '#103960') { c.fillStyle = '#c72436'; c.fillRect(16, 219, 992, 23); c.fillStyle = '#fff'; c.fillRect(0, 230, 32, 26); } // the white corner is for the lamps
  return c;
}

// The hall uses the name above the yellow rule. The stairs use the full board.
function faizabad(pen, title, urdu) {
  const c = pen(1024, 640);
  c.fillStyle = '#151822';
  c.fillRect(0, 0, 1024, 640);
  c.fillStyle = c.strokeStyle = '#ffda42';
  c.lineWidth = 13;
  c.strokeRect(12, 12, 1000, 616);
  c.fillRect(12, 314, 1000, 12);
  c.textAlign = 'center';
  c.font = 'bold 110px sans-serif';
  c.fillText(urdu, 512, 142, 900);
  c.font = 'bold 106px sans-serif';
  c.fillText(title, 512, 276, 935);
  c.font = 'bold 57px sans-serif';
  c.fillText('ELEVATOR', 191, 408, 290);
  const line = (...points) => {
    c.beginPath();
    for (const [x,y] of points) c.lineTo(x,y);
    c.stroke();
  };
  c.lineWidth = 18;
  for (const x of [132,244]) {
    const y = x === 132 ? 459 : 571, d = x === 132 ? 1 : -1;
    line([x,459], [x,571]);
    line([x-39,y+d*42], [x,y], [x+39,y+d*42]);
  }
  for (const x of [360,685]) {
    c.fillRect(x,320,12,300);
    line([x+225,460],[x+225,568]);
    line([x+187,529],[x+225,568],[x+263,529]);
  }
  line([404,518],[452,518],[452,471],[500,471],[500,424],[548,424],[548,377],[600,377]);
  line([727,515],[767,515],[850,376],[903,376]);
  c.fillStyle = 'white';
  c.fillRect(0, 615, 31, 25); // shared lamp sample
  return c;
}
