"""Widen both halves of Haider Road into the divider. Town units are cm."""
from math import dist, hypot

import shapely as sh

from arch import read, write
from market import pieces, polygon, rings

# In travel order, from the Mall and from Murree Road respectively.
WAYS = ((10316238,), (230172022, 230172024, 230172025))


def chain(edges, cells):
    points, ranges = [], {}
    for e in edges:
        row = {}
        for key in e[13]:
            for number, first, samples in cells[key]['edges']:
                if number == e[0]:
                    row.update(enumerate((p[:2] for p in samples), first))
        if points:
            assert points.pop() == row[0]
        start = len(points)
        points.extend(row[i] for i in range(len(row)))
        ranges[e[0]] = slice(start, len(points))
    return points, ranges


def extend(points, other, mouth):
    # Split the spare space equally. Keep the original Murree Road join
    # and approach it gradually. Limit the rate in both directions.
    far = sh.LineString(other)
    widths = [min(700, (sh.Point(p).distance(far) + 400 - 192) / 2) for p in points]
    for i, p in enumerate(points):
        if dist(p, mouth) < 1600:
            widths[i] = 400
    for order in (range(1,len(points)), range(len(points)-2,-1,-1)):
        for i in order:
            j = i - order.step
            widths[i] = min(widths[i], widths[j] + dist(points[i],points[j])/24)
    widths = list(map(round,widths))
    assert min(widths) == 400
    # Right from the surveyed centre. Allow 6 cm for the small difference
    # between the saved line and the smooth path used by the wheels.
    lip = []
    for i, ((x,z),w) in enumerate(zip(points,widths)):
        a, b = points[max(0,i-1)], points[min(i+1,len(points)-1)]
        dx, dz = b[0]-a[0], b[1]-a[1]
        scale = (w-200+min(6,w-400))/hypot(dx,dz)
        lip.append((x-dz*scale,z+dx*scale))
    return widths, sh.set_precision(sh.Polygon(points + lip[::-1]), 1)


def widen(index, cells, sides):
    assert 'rightWidths' not in index
    profiles = index['rightWidths'] = {}
    lines = [chain(edges,cells) for edges in sides]
    paving = []
    for i,(points,ranges) in enumerate(lines):
        widths, shape = extend(points, lines[1-i][0], points[0 if i else -1])
        paving.append(shape)
        for e in sides[i]:
            assert e[6] == 4 and e[8]
            profiles[e[0]] = widths[ranges[e[0]]]
            e[7], e[14] = 2, 'estimated'
    # Only replace ground between the two old centre lines. Keep all
    # original through streets and junction caps, including U-turns.
    bed = sh.Polygon(lines[0][0] + lines[1][0])
    road = sh.union_all(paving)
    for key,c in cells.items():
        i,j = map(int,key.split('_'))
        box = sh.box(i*20000,j*20000,(i+1)*20000,(j+1)*20000)
        area = sh.intersection(bed,box,grid_size=1)
        if not area.area:
            continue
        # Split the three layers together on the centimetre grid. A new
        # crossing point on a long diagonal must appear on both faces.
        more = sh.intersection(road,area,grid_size=1)
        junctions = [(n,polygon(p)) for n,p in c['junctions']]
        asphalt = sh.union_all([polygon(p) for p in c['asphalt']] + [more],grid_size=1)
        walks = sh.union_all([polygon(p) for p in c['walks']] + [area],grid_size=1)
        boundaries = [p.boundary for p in [asphalt,walks] + [p for _,p in junctions]]
        borders = sh.union_all(boundaries,grid_size=1)
        parts = {'walks':[], 'asphalt':[]}
        for face in sh.get_parts(sh.polygonize(sh.get_parts(borders))):
            at = face.representative_point()
            node = next((n for n,p in junctions if p.covers(at)),None)
            if node is not None:
                parts.setdefault(node,[]).append(face)
            elif asphalt.covers(at):
                parts['asphalt'].append(face)
            elif walks.covers(at):
                parts['walks'].append(face)
        def rows(key):
            return [rings(p) for p in pieces(sh.union_all(parts[key]))]
        c['junctions'] = [[n,r] for n in dict(junctions) for r in rows(n)]
        for layer in ('asphalt','walks'):
            c[layer] = rows(layer)
        result = [polygon(p) for p in c['asphalt']+c['walks']+[r for _,r in c['junctions']]]
        assert all(sh.is_valid(result)), key
        total = sh.union_all(result)
        assert sh.difference(area,total,grid_size=1).area < 1, key
        assert sum(p.area for p in result) - total.area < 1, key


if __name__ == '__main__':
    index = read('index')
    sides = [[e for e in index['edges'] if e[15] in ways] for ways in WAYS]
    cells = {k:read(k) for side in sides for e in side for k in e[13]}
    widen(index,cells,sides)
    for key,cell in cells.items():
        write(key,cell)
    write('index',index)
