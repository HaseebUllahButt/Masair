// Closes streets for a test in the same way as the map does: the street stays drawn, but no crossing leads into it.
export function close(town, ids) {
  for (const id of ids) { const S = town.streets[id]; if (!S) throw Error('no street ' + id); S.shut = true; }
  for (const N of town.nodes) N.ends = N.ends.filter(e => !e.S.shut);
  town.part = true; town.version++;
}
