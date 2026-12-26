[out:json][timeout:18];
(
 way["power"~"^(line|minor_line)$"](33.661,73.034,33.732,73.095);
 node["power"~"^(tower|pole)$"](33.661,73.034,33.732,73.095);
 way["highway"~"^(trunk|primary|secondary)(_link)?$"]["width"](33.661,73.034,33.732,73.095);
);
out tags geom;
