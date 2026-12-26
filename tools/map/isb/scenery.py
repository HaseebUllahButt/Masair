"""Fit the first Islamabad ride to the clipped cells. All positions are in cm."""
import json
import math
import random
from collections import Counter, defaultdict
from pathlib import Path

from shapely import LineString, Point, Polygon, maximum_inscribed_circle, prepare

ROOT = Path(__file__).resolve().parents[3] / 'public/map/isb'
SIZE = {  # width and depth limits from streets.js
    'villa': (500, 3200, 550, 4200),
    'flats': (600, 4200, 600, 3800),
    'office': (550, 4800, 600, 4200),
    'government': (700, 6000, 700, 4200),
    'glass': (900, 4400, 900, 4200),
}


def fit(plot, roads):
    ring, edge, _, start, end, floors = plot[:6]
    kind = plot[9]
    poly = Polygon(ring)
    prepare(poly)
    w0, w1, d0, d1 = SIZE[kind]
    if poly.area < w0 * d0:
        return
    street = roads[edge]
    road = street.interpolate((start + end) / 2)
    centre = poly.centroid
    # Turn the side of the roof that best faces the street towards it.
    frame = poly.minimum_rotated_rectangle
    a, b, c = list(frame.exterior.coords)[:3]
    dx, dz = road.x - centre.x, road.y - centre.y
    vectors = [complex(q[0]-p[0], q[1]-p[1]) for p, q in [(a, b), (b, c)]]
    candidates = [v / abs(v) * sign for v in vectors for sign in (-1, 1)]
    normal = max(candidates, key=lambda v: v.real * dx + v.imag * dz)
    angle = round(math.atan2(-normal.real, normal.imag), 6)
    right = complex(math.cos(angle), math.sin(angle))
    normal = right * 1j
    points = [complex(x, z) / right for x, z in ring]
    u0, u1 = min(p.real for p in points), max(p.real for p in points)
    v0, v1 = min(p.imag for p in points), max(p.imag for p in points)
    width, depth = min(w1, int(u1 - u0) - 4), min(d1, int(v1 - v0) - 4)
    if width < w0 or depth < d0:
        return
    best, result = 0, None

    def try_at(p, w, d):
        nonlocal best, result
        if w * d <= best:
            return
        f = p + normal * (d / 2)
        x, z = round(f.real), round(f.imag)
        corners = [complex(x, z) + right * u + normal * v for u, v in
                   [(-w/2, 0), (w/2, 0), (w/2, -d), (-w/2, -d)]]
        if poly.contains_properly(Polygon([(q.real, q.imag) for q in corners])):
            best = w * d
            result = [x, z, angle, w, d, kind, floors]

    mid = complex((u0 + u1)/2, (v0 + v1)/2) * right
    try_at(mid, width, depth)
    if result:
        return result
    x, z = maximum_inscribed_circle(poly, tolerance=8).coords[0]
    centres = [mid, complex(x, z), complex(centre.x, centre.y)]
    # Clipped corners, L shapes and split plots need off-centre rectangles.
    if poly.area < frame.area * .87:
        centres += [complex(u0 + (u1-u0)*u, v0 + (v1-v0)*v) * right
                    for u in (.24, .5, .76) for v in (.24, .5, .76)]
    for p in centres:
        if not poly.contains(Point(p.real, p.imag)):
            continue
        for sw, sd in [(1, 1), (.65, 1), (1, .65)]:
            lo, hi = 0, 1
            for _ in range(6):
                t = (lo + hi) / 2
                w = w0 + int((width-w0)*sw*t)
                d = d0 + int((depth-d0)*sd*t)
                prev = best
                try_at(p, w, d)
                if best > prev or w * d <= prev:
                    lo = t
                else:
                    hi = t
    return result


def plants(area, rng):
    kind, rings, way, *tree = area
    row = kind == 'tree_row'
    if not row and (not way or kind not in ('wood', 'park', 'forest', 'grass', 'garden')):
        return
    poly = Polygon(rings[0], rings[1:])
    boundary = poly.boundary
    prepare(poly)
    # Walk a fine grid in the rows. Keep one tree at each pitch, as close
    # to the middle of the strip as possible. Respect holes and cut ends.
    spacing = 140 if row else 960 if kind in ('wood', 'forest') else 1650
    x0, z0, x1, z1 = poly.bounds
    points = []
    for x in range(round(x0), round(x1), spacing):
        for z in range(round(z0), round(z1), spacing):
            p = Point(x + round(spacing*rng.uniform(.22, .78)), z + round(spacing*rng.uniform(.22, .78)))
            if poly.contains(p):
                r = min(int(boundary.distance(p))-5, rng.randint(370, 545))
                if r >= (112 if row else 200):
                    points.append((r, int(p.x), int(p.y)))
    grid = defaultdict(list)
    for r, x, z in sorted(points, reverse=True):
        i, j = x//1200, z//1200
        others = (v for u in range(i-1, i+2) for t in range(j-1, j+2) for v in grid[u, t])
        for a, b, radius in others:
            dist = math.hypot(x-a, z-b)
            if row and dist < 515:
                r = 0
                break
            r = min(r, int(dist) - radius - 2)
        if r < (112 if row else 200):
            continue
        grid[i, j].append((x, z, r))
        # 0 broad, 1 eucalyptus, 2 pine. The map species is an estimate.
        tall = {'pine': 2, 'eucalyptus': 1}.get(tree[0] if tree else None, rng.choice([1, 2]))
        yield [x, z, r, tall if rng.random() < 1/3 else 0]


def main():
    cells = {n: json.loads((ROOT / (n+'.json')).read_text())
             for n in json.loads((ROOT/'index.json').read_text())['cells']}
    segments = defaultdict(dict)
    for cell in cells.values():
        for edge, start, line, *_ in cell['edges']:
            segments[edge][start] = line
    roads = {k: LineString([p[:2] for _, line in sorted(v.items()) for p in line]) for k, v in segments.items()}
    blocks = defaultdict(lambda: [[], []])
    counts = Counter()
    skipped = Counter()
    for name, cell in sorted(cells.items()):
        if int(name.split('_')[1]) < -56:
            continue
        rng = random.Random(name)
        for p in cell['plots']:
            house = fit(p, roads)
            if not house:
                skipped[p[9]] += 1
                continue
            x, z, angle, w, d = house[:5]
            i = math.floor((x + math.sin(angle)*d/2)/6400)
            j = math.floor((z - math.cos(angle)*d/2)/6400)
            blocks[i, j][0].append(house)
            counts[p[9]] += 1
        for area in cell['areas']:
            for t in plants(area, rng):
                blocks[t[0]//6400, t[1]//6400][1].append(t)
                counts[['broad', 'eucalyptus', 'pine'][t[3]]] += 1
    print(len(blocks), 'blocks', counts, 'too small', skipped)
    rows = [[i, j, *blocks[i, j]] for i, j in sorted(blocks)]
    (ROOT/'scenery.json').write_text('[\n'+',\n'.join(json.dumps(o, separators=(',', ':')) for o in rows)+'\n]\n')


if __name__ == '__main__':
    main()
