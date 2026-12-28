"""Cuts the bridge road out of the footpaths of the ground level.

At 7th Avenue the footpath of the lower road runs round its rounded end. There it lay across Jinnah Avenue as a kerb.
At the Jinnah bridge a strip of 30 cm lay between its lane and the road beside it.
Run after the map is built: python3 tools/map/isb/bridge_walks.py   (a second run changes nothing)
"""
import json
from pathlib import Path
from shapely.geometry import LineString, Polygon
from shapely.ops import unary_union

ROOT = Path(__file__).resolve().parents[3] / 'public/map/isb'
WAYS = {477974095, 477974097, 158494909, 158494589}  # Jinnah Avenue over 7th Avenue and over Faisal Avenue
index = json.loads((ROOT / 'index.json').read_text())
edges = [e for e in index['edges'] if e[15] in WAYS]
cells = {c: json.loads((ROOT / f'{c}.json').read_text()) for e in edges for c in e[13]}
roads = []
for e in edges:
    row = {}
    for c in e[13]:
        for number, start, points in cells[c]['edges']:
            if number == e[0]:
                row.update({start + i: p[:2] for i, p in enumerate(points)})
    line = LineString([row[i] for i in sorted(row)])
    roads.append(line.buffer(e[6] * 50, cap_style='flat'))
road = unary_union(roads)

def polygon(shape):
    rings = shape if isinstance(shape[0][0], list) else [shape]
    return Polygon(rings[0], rings[1:]).buffer(0)

def rows(g):
    parts = [p for p in getattr(g, 'geoms', [g]) if p.geom_type == 'Polygon' and p.area > 3000]
    ring = lambda r: [[round(x), round(z)] for x, z in list(r.coords)[:-1]]
    return [[ring(p.exterior), *map(ring, p.interiors)] for p in parts]

for name, cell in cells.items():
    level = [0] * len(cell['walks'])
    for kind, first, count, number in cell.get('levels', []):
        if kind == 'walks':
            level[first:first + count] = [number] * count
    walks, changed = [], False  # (level, shape)
    for number, shape in zip(level, cell['walks']):
        g = polygon(shape)
        if number or g.intersection(road).area < 500:  # 0.05 square metres
            walks.append((number, shape))
            continue
        nested, changed = isinstance(shape[0][0], list), True
        walks += [(number, p if nested or len(p) > 1 else p[0]) for p in rows(g.difference(road))]
        print(name, 'cut', round(g.intersection(road).area / 1e4, 1), 'square metres')
    if changed:
        walks.sort(key=lambda w: w[0] != 0)  # the ground first, then each run of another level as one row
        cell['walks'] = [shape for _, shape in walks]
        cell['levels'] = [r for r in cell.get('levels', []) if r[0] != 'walks']
        for i, (number, _) in enumerate(walks):
            last = cell['levels'][-1] if cell['levels'] else None
            if number and last and last[0] == 'walks' and last[3] == number and last[1] + last[2] == i:
                last[2] += 1
            elif number:
                cell['levels'].append(['walks', i, 1, number])
        (ROOT / f'{name}.json').write_text(json.dumps(cell, ensure_ascii=False, separators=(',', ':')) + '\n')
