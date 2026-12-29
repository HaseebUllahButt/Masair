"""Fit the first Islamabad ride to the clipped cells. All positions are in cm."""
import base64
import json
import math
import random
import struct
from collections import Counter, defaultdict
from pathlib import Path

from edges import plant_edges
from life import place_life
from shapely import LineString, Point, Polygon, STRtree, maximum_inscribed_circle, prepare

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


def haroon(blocks, counts, overhead, paving):
    def rectangle(centre, right, w, d):
        corners = [centre + right*complex(a*w, b*d)
                   for a, b in [(-.5,.5), (.5,.5), (.5,-.5), (-.5,-.5)]]
        return Polygon([(p.real, p.imag) for p in corners])

    # The Pindi backgrounds cover four rows at the park. The view from
    # above shows separate roofs and paired garden lanes between them.
    # Keep the same rectangular reserves but use the local terrain.
    backs = json.loads((ROOT.parent / 'backs.json').read_bytes())
    rows = {(1405.5,-7773): 1, (1418,-7752): -1, (1440,-7719): 1, (1453,-7699): -1}
    sites, around = [], []
    for x, z, w, d, t, _ in struct.iter_unpack('<hhBBBB', base64.b64decode(backs['b'])):
        x,z,w,d = (v*backs['step'] for v in (x,z,w,d))
        if (x,z) not in rows:
            if 1250 < x < 1600 and -7950 < z < -7500:
                angle = t*math.pi/256
                around.append(rectangle(complex(x,z)*100, complex(math.cos(angle), math.sin(angle)), w*100, d*100))
            continue
        sign = rows.pop((x,z))
        angle = round(t*math.pi/256 + (math.pi if sign < 0 else 0),6)
        right = complex(math.cos(angle),math.sin(angle))
        bay, depth = (w-1)/4, d-2
        for slot in range(4):
            mid = complex(x,z) + (slot-1.5)*bay*right
            front = mid + .5j*depth*right
            row = [round(front.real*100), round(front.imag*100), angle, int(bay*100)-24,
                   round(depth*100), 'villa', 2 + int(slot == 2)]
            centre = complex(*row[:2]) - .5j*row[4]*right
            site = rectangle(centre, right, row[3], row[4])
            assert rectangle(complex(x,z)*100, right, w*100, d*100).contains(site)
            assert not any(site.intersects(p) for p in sites)
            sites.append(site)
            blocks[math.floor(mid.real/64),math.floor(mid.imag/64)][0].append(row)
            counts['Haroon houses'] += 1
    assert not rows, 'Pindi background sites changed at Haji Abdullah Haroon Road'
    for nearby in [paving, STRtree(around), STRtree(overhead)]:
        assert not nearby.query(sites, predicate='intersects').size, 'Haroon house overlap'
    overhead.extend(sites)


def verges(cells, edges, roads, blocks, counts, structures):
    """Place bases off the paving. Keep the lamp arms and signs above clear ground or road."""
    hard, overhead, scrub = [], [], []
    for _, trees, *_ in blocks.values():
        for x, z, r, _ in trees:
            overhead.append(Point(x, z).buffer(r + 12))
    for name, cell in cells.items():
        if int(name.split('_')[1]) < -57:
            continue
        for rings in cell['asphalt'] + cell['walks'] + [j[1] for j in cell['junctions']]:
            hard.append(Polygon(rings[0], rings[1:]))
        overhead.extend(Polygon(p[0]) for p in cell['plots'])
        overhead.extend(Point(*p[:2]).buffer(100) for p in cell['poles'])
        overhead.extend(LineString(p).buffer(200) for p in cell['wires'])
        for kind, rings, way, *_ in cell['areas']:
            # Keep the mapped scrub west of Zero Point free of paths and
            # furniture. It can carry the second line of trees.
            if kind == 'scrub' and way == 721263192:
                scrub.append(Polygon(rings[0], rings[1:]))
            elif kind not in ('grass', 'tree_row', 'park', 'wood', 'forest'):
                overhead.append(Polygon(rings[0], rings[1:]))
    # The Islamabad map cuts the model sites from its planting polygons.
    # Other road furniture must keep clear of the same two reserves.
    overhead.extend([Point(3300, -1038200).buffer(6400), Point(30900, -1032900).buffer(4400)])
    for edge, level, kind in structures:
        if kind == 'bridge':
            overhead.append(roads[edge].buffer(edges[edge][6]*50 + 100))
    paving = STRtree(hard)
    haroon(blocks, counts, overhead, paving)
    obstacles = STRtree(overhead + scrub)
    def clear(index, p):
        return not index.query(p, predicate='intersects').size

    def sample(line, s, offset):
        a, b = line.interpolate(s-45), line.interpolate(s+45)
        v = complex(b.x-a.x, b.y-a.y)
        right = 1j * v / abs(v)
        mid = line.interpolate(s)
        p = complex(mid.x, mid.y) + right * offset
        return round(p.real), round(p.imag), right

    grounds, poles = [], []
    for edge, line in roads.items():
        if edge >= 15 or edge < 2:
            continue
        # Only the outer verge of the two Expressway carriageways. The
        # existing sector footpaths are in cell.walks and remain untouched.
        width = edges[edge][6]*50
        path = []
        def store():
            if len(path) < 6:
                return
            for a, b in zip(path, path[1:]):
                shape = Polygon([a[:2], a[2:], b[2:], b[:2]])
                i, j = (sum(row)//25600 for row in zip(*list(shape.exterior.coords)[:4]))
                blocks[i, j][3].append(a+b)
                grounds.append(shape)
                counts['path sections'] += 1
        for s in range(2100, int(line.length)-2000, 480):
            a = list(sample(line, s, -width-432)[:2] + sample(line, s, -width-284)[:2])
            if path:
                b = path[-1]
                shape = Polygon([b[:2], b[2:], a[2:], a[:2]]).buffer(25)
                if not clear(paving, shape) or not clear(obstacles, shape) or any(g.intersects(shape) for g in grounds[-8:]):
                    store()
                    path = []
            path.append(a)
        store()
    paths = STRtree(grounds)
    args = [(2, -15000, 1), (6, -16800, 2), (10, -14600, 3), (14, -14300, 3), (15, 2600, 4)]

    def put(edge, line, s, side, sign=0):
        e = edges[edge]
        width = e[6]*50
        for shift in [0, -380, 380, -740, 740]:
            if not 900 < s+shift < line.length-900:
                continue
            # The 7.1 m ramp mast has an outreach of 1.83 m. Keep the
            # concrete base and the entire lamp off the narrow carriageway.
            ramp = e[15] in (5191348,23012258,534717753,534722424)
            for extra in ((260, 300, 350) if ramp else (125, 177, 230)):
                margin = width + e[11 if side < 0 else 12]*100 + extra
                x, z, right = sample(line, s+shift, side*margin)
                if z < -11100*100 or z > -7050*100 or (x-3300)**2+(z+1038200)**2 < 6400**2:
                    continue
                if any((x-a)**2+(z-b)**2 < 1420**2 for a, b in poles):
                    continue
                p = Point(x,z)
                if not clear(paving, p.buffer(211 if ramp else 100)) or not clear(paths, p.buffer(52)):
                    continue
                arm = right * (-side) * (1120 if sign else 380 if e[5]=='trunk' else 195)
                if not clear(obstacles, LineString([(x, z), (x+arm.real, z+arm.imag)]).buffer(60 if sign else 34)):
                    continue
                angle = round(math.atan2(-side*right.imag, -side*right.real), 6)
                h = 10.5 if e[5]=='trunk' else 8.2 if e[6]>=6 else 7.1
                blocks[x//6400,z//6400][2].append([x,z,angle,h,sign])
                poles.append((x,z))
                counts['signs' if sign else 'white lamps'] += 1
                return True
        return False

    for edge, s, label in args:
        line = roads[edge]
        if not put(edge, line, s if s>0 else line.length+s, -1, label):
            print('No room for sign',edge)
    raised = {edge for edge, level, kind in structures if level or kind=='approach'}
    for edge, line in sorted(roads.items()):
        e = edges[edge]
        if edge in raised or line.length < 2600 or e[15] in (25497666,129195493):
            continue
        for side in ((-1, 1) if e[5]=='trunk' else (-1,)):
            for s in range(1850 if side == -1 else 3220, int(line.length)-1050, 3450):
                put(edge,line,s,side)
    plant_edges(blocks, cells, edges, roads, paving, obstacles, paths, sample, counts)
    place_life(blocks, cells, edges, roads, paving, obstacles, paths, sample, counts, STRtree(overhead))


def main():
    cells = {n: json.loads((ROOT / (n+'.json')).read_text())
             for n in json.loads((ROOT/'index.json').read_text())['cells']}
    segments = defaultdict(dict)
    for cell in cells.values():
        for edge, start, line, *_ in cell['edges']:
            segments[edge][start] = line
    roads = {k: LineString([p[:2] for _, line in sorted(v.items()) for p in line]) for k, v in segments.items()}
    blocks = defaultdict(lambda: [[], [], [], []])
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
    index = json.loads((ROOT/'index.json').read_text())
    verges(cells, index['edges'], roads, blocks, counts, index['structures'])
    print(len(blocks), 'blocks', counts, 'too small', skipped)
    rows = [[i, j, *blocks[i, j]] for i, j in sorted(blocks)]
    # The 7th Avenue pack starts inside the east end of the old pass.
    # A south rebuild must not add its new parcels to both files.
    if index.get('loopWays') and (ROOT/'scenery.json').exists():
        def east(row):
            return row[0] >= 8 and row[1] <= -163
        old = json.loads((ROOT/'scenery.json').read_text())
        rows = sorted([b for b in rows if not east(b)] + [b for b in old if east(b)])
    (ROOT/'scenery.json').write_text('[\n'+',\n'.join(json.dumps(o, separators=(',', ':')) for o in rows)+'\n]\n')


if __name__ == '__main__':
    main()
