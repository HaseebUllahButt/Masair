// Street points carry x, z and height. All other outlines use x and z.
// Both operations take a fresh cell and replace only its coordinate lists.
function lines(cell, change) {
  for (const edge of cell.edges) edge[2] = change(edge[2], 3);
  for (const plot of cell.plots) plot[0] = change(plot[0], 2);
  function rings(area) {
    for (let i = 0; i < area.length; i++) area[i] = change(area[i], 2);
  }
  for (const area of cell.asphalt) rings(area);
  for (const area of cell.walks) rings(area);
  for (const [, area] of cell.junctions) rings(area);
  return cell;
}

// Store the first point in centimetres and the short steps to the next points.
export function packCell(cell) {
  return lines(cell, (points, stride) => {
    const steps = points.flat();
    for (let i = steps.length - 1; i >= stride; i--) steps[i] -= steps[i - stride];
    return steps;
  });
}

export function unpackCell(cell) {
  return lines(cell, (steps, stride) => {
    for (let i = stride; i < steps.length; i++) steps[i] += steps[i - stride];
    const points = [];
    for (let i = 0; i < steps.length; i += stride) points.push(steps.slice(i, i + stride));
    return points;
  });
}
