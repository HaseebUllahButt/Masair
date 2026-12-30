"""Add the two old city links after arch.py. Keep all earlier street numbers."""
from collections import defaultdict
from copy import deepcopy
from math import dist
import shapely as sh

import build
from arch import read, write
from market import pieces, polygon, rings


def surface(tile, box, road, outer, junctions):
    # Node all lines together on the same centimetre grid as the saved cells.
    # Keep every earlier material except where a road replaces a walk.
    old = [polygon(r) for r in tile['asphalt']]
    cross = [(n, polygon(r)) for n, r in tile['junctions']]
    paths = [polygon(r) for r in tile['walks']]
    joins = [(n, disk) for n, disk in junctions if disk.intersects(box)]
    layers = [*old, *paths, *(p for _, p in cross + joins)]
    bounds = [p.boundary for p in layers]
    for area in (road, outer):
        bounds.append(sh.intersection(area, box, grid_size=1).boundary)
    net = sh.union_all(bounds, grid_size=1)
    grouped = defaultdict(list)
    for face in sh.get_parts(sh.polygonize(sh.get_parts(net))):
        q = face.representative_point()
        if not box.covers(q):
            continue
        if road.contains(q) or any(p.contains(q) for p in old):
            owner = next((n for n, p in cross + joins if p.contains(q)), None)
            key = ('junctions', owner) if owner is not None else ('asphalt', None)
        elif (owner := next((n for n, p in cross if p.contains(q)), None)) is not None:
            key = ('junctions', owner)
        elif outer.contains(q) or any(p.contains(q) for p in paths):
            key = ('walks', None)
        else:
            continue
        grouped[key].append(face)
    for key in ('junctions', 'walks', 'asphalt'):
        tile[key] = []
    for (key, n), faces in grouped.items():
        for p in pieces(sh.coverage_union_all(faces)):
            tile[key].append(rings(p) if n is None else [n, rings(p)])


def add(index, cells):
    E, N = index['edges'], index['nodes']
    if any(e[15] == 25514978 for e in E):
        raise ValueError('Bagh Sardaran is already present')
    roads = {w['id']: w for w in build.read('roads')}
    empty = {k: [] for k in ('edges','asphalt','walks','junctions','plots','wires','poles','areas','places')}

    def tile(k):
        if k not in cells:
            cells[k] = deepcopy(empty)
            index['cells'].append(k)
        return cells[k]

    def store(e, line):
        e[13] = []
        for j, (p, q) in enumerate(zip(line, line[1:])):
            k = build.cell((p[0]+q[0])/200, (p[1]+q[1])/200)
            runs = tile(k)['edges']
            if not e[13] or e[13][-1] != k:
                e[13].append(k)
                runs.append([e[0], j, [p]])
            runs[-1][2].append(q)

    def node(p, kind='plain'):
        i = len(N)
        N.append([i, *p, kind, None])
        return i

    def split(edge, point, kind='plain'):
        e = E[edge]
        pts = {}
        for k in set(e[13]):
            for i, j, row in cells[k]['edges']:
                if i == edge:
                    pts.update(enumerate(row, j))
            cells[k]['edges'] = [r for r in cells[k]['edges'] if r[0] != edge]
        line = [pts[j] for j in range(len(pts))]
        at = next(j for j, p in enumerate(line) if p[:2] == point)
        cut = round(sum(dist(a[:2], b[:2]) for a, b in zip(line[:at], line[1:])))
        n = node(line[at], kind)
        tail = e.copy()
        tail[:2] = [len(E), n]
        E.append(tail)
        e[2] = n
        store(e, line[:at+1])
        store(tail, line[at:])
        for c in cells.values():
            c['plots'] = [p for p in c['plots'] if not (p[1] == edge and p[3] < cut < p[4])]
            for p in c['plots']:
                if p[1] == edge and p[3] >= cut:
                    p[1], p[3], p[4] = tail[0], p[3]-cut, p[4]-cut
        return n

    # The north-west turn and the south-east turn are 20 m apart.
    signal = next(p for p in build.read('poi') if p['id'] == 287734092)
    pir = split(171, build.cm(build.xy(signal['lon'], signal['lat'])), 'signal')
    asghar = build.geom(roads[23013759])
    west = split(86, build.cm(asghar[8]))
    back = split(86, build.cm(asghar[1]))
    sections = [(25514978, slice(None)), (744781856, slice(None)),
                (491118043, slice(0, 5)), (491118045, slice(4, None)), (26269170, slice(None))]
    lines = [(w, roads[w]['tags'], build.sample(sh.LineString(build.geom(roads[w])[part])))
             for w, part in sections]
    ends = {tuple(N[n][1:3]): n for n in (133, 72, west, back, pir)}
    fixed = {(x/100, z/100): (None, N[i][3]/100) for (x,z),i in ends.items()}
    height = build.heights(lines, fixed)
    asphalt, pavement = [], []
    for way, tags, pts in lines:
        a, b = (tuple(build.cm(p)) for p in (pts[0], pts[-1]))
        path = [[*build.cm(p), height[p]] for p in pts]
        if b not in ends:
            ends[b] = node(path[-1])
        assert path[0] == N[ends[a]][1:4] and path[-1] == N[ends[b]][1:4]
        # No width tags or verified building rows. Use the normal class estimates.
        line = sh.LineString(pts)
        dims, source = build.dimensions(line, tags, None, sh.STRtree([]))
        width, walk = dims[0], dims[5]
        edge = [len(E), ends[a], ends[b], *build.names(tags), tags['highway'],
                *dims, [], source, way]
        index['cuts'].append(edge[0])
        E.append(edge)
        store(edge, path)
        for axis in (line, build.ridden(line).simplify(.025)):
            asphalt.append(axis.buffer(width/2, quad_segs=6))
            pavement.append(axis.buffer(width/2+walk, quad_segs=6))

    def merge(parts):
        return sh.set_precision(sh.transform(sh.union_all(parts), lambda p: p*100), 1)

    road, outer = merge(asphalt), merge(pavement)
    junctions = [(n, sh.Point(x, z).buffer(560, quad_segs=4)) for (x,z), n in ends.items()]
    keys = {k for k, _ in build.tiles(sh.transform(outer, lambda p: p/100))}
    for k in sorted(keys):
        i,j = map(int, k.split('_'))
        box = sh.box(i*20000, j*20000, (i+1)*20000, (j+1)*20000)
        surface(tile(k), box, road, outer, junctions)
    # A plot on an old road can project over the new kerb.
    clear = outer.buffer(2)
    for c in cells.values():
        c['plots'] = [p for p in c['plots'] if not clear.intersects(sh.Polygon(p[0]))]


if __name__ == '__main__':
    index = read('index')
    original = {k: read(k) for k in index['cells']}
    cells = deepcopy(original)
    add(index, cells)
    for key, c in cells.items():
        if c != original.get(key):
            write(key, c)
    write('index', index)
