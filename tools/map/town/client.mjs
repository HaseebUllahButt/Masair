// The town planner reads the full source file. The game already has the
// resulting houses and street furniture in the separate town life files.
// Town.need uses the edge number. The ground worker shades the outline
// from its storey count. Keep both in their original columns.
export function roadCell({ places, poles, wires, areas, plots, ...ground }) {
  ground.plots = plots.map(p => [p[0], p[1], null, null, null, p[5]]);
  return ground;
}
