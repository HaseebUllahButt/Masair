// The two ramps between Murree Road and the Expressway. The map puts them in a straight line down to the lower road, so the last metres lay up to a
// metre below the edge of Murree Road and the asphalt leaned like a kerb. Here the ramp has the height of that edge while it still runs beside it.
const smooth = t => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); }, BESIDE = 4.5, LONG = 60; // metres between the middle of the ramp and the edge of the road; metres to come back to the height of the map
/** pts: the points [x, y, z, ...] of street S, before its path is made */
export function level(town, S, pts) {
  for (const [N, row] of [[S.a, pts], [S.b, pts.slice().reverse()]]) {
    if (!N.join || !town.route[N.join.road]) continue; const far = [0]; for (let i = 1; i < row.length; i++) far.push(far[i - 1] + Math.hypot(row[i][0] - row[i - 1][0], row[i][2] - row[i - 1][2]));
    const at = row.map(p => { const m = town.main(N, p[0], p[2]); return { y: m.y, e: m.e }; }), n = at.findIndex(m => m.e > BESIDE);
    if (n < 1 || far[n] < 10) continue; // a street that comes in at a right angle
    const up = at[n].y - .05 - row[n][1]; if (Math.abs(up) > 2) continue;
    for (let i = 1; i < row.length && far[i] < far[n] + LONG; i++) row[i][1] = i < n ? at[i].y - .05 * far[i] / far[n] : row[i][1] + up * (1 - smooth((far[i] - far[n]) / LONG));
  }
}
