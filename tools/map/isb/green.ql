[out:json][timeout:22][bbox:33.660,73.031,33.738,73.096];
(
 way["natural"~"^(wood|scrub|water|tree_row)$"];
 way["landuse"~"^(forest|grass|meadow)$"];
 way["waterway"~"^(canal|drain|stream|river)$"];
 way["highway"~"^(busway|bus_guideway|platform)$"];
 way["public_transport"="platform"];
 way["building:levels"]["building"];
);
out tags geom;
