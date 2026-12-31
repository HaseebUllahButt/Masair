"""Asghar Mall Road from the Murree fork. Run after new_roads.py.

KartaView 9103993, June 2024. Estimated from the two lane lines and kerbs:
13 m of asphalt and about 2 m of paving on each side. Keep the two short
one-way roads intact. Taper to the old width beyond the last shop.
"""
from copy import deepcopy
import json
import subprocess

import shapely as sh

from arch import read, write
from market import polygon
from new_roads import split_existing
from old_city import surface


def widen(index, cells):
    edges, nodes = index['edges'], index['nodes']
    way = 233822659
    assert edges[566][6] == 7.6
    # Sample in the same order as the photos, starting at the fork.
    path = []
    for key in (566, 89, 88):
        e = edges[key]
        assert e[15] == way
        samples = {}
        for cell in e[13]:
            for i, start, row in cells[cell]['edges']:
                if i == key:
                    samples.update(enumerate(row, start))
        path.extend(samples[i][:2] for i in reversed(range(len(samples))) if not path or path[-1] != samples[i][:2])
    line = sh.LineString(path)
    # One extra edge for the minimap. Keep the old street and junction IDs.
    cut = min(path, key=lambda p: sh.Point(p).distance(line.interpolate(59000)))
    def node(xz, y):
        n = len(nodes)
        nodes.append([n, *xz, y, 'plain', None])
        return n
    split_existing(edges, cells, node, {way: {tuple(cut)}}, cells.__getitem__)
    for e in (edges[-1], edges[89], edges[566]):
        assert e[15] == way
        e[6:8], e[11:13], e[14] = [13, 4], [2.1, 2.1], 'photo'

    # Use the ride's own rounded line and width at every metre. Near the
    # fork, sampling the unsmoothed line can put 20 cm of kerb in a lane.
    script = """
        import { Path } from './src/core/route.js';
        import { asgharWidth } from './src/town/asghar.js';
        import { readFileSync } from 'node:fs';
        const points = JSON.parse(readFileSync(0)).reverse();
        const path = new Path(points.map(([x,z]) => [x/100,0,z/100,7.6,2,'road']));
        asgharWidth(path);
        console.log(JSON.stringify(Array.from({length:591}, (_,m) => path.at(path.length-m))));
    """
    centre = json.loads(subprocess.check_output(
        ['node','--input-type=module','-e',script], input=json.dumps(path).encode()))

    def point(m, lat):
        p = centre[m]
        return (100*(p['x']+lat*p['rx']), 100*(p['z']+lat*p['rz']))

    def side(sign, paved):
        points = []
        for m, p in enumerate(centre):
            half = p['w']/2
            base = 3.95 if m > 378 else 3.8
            walk = .9 + 1.3*(half-base)/(6.5-base)
            points.append(point(m, sign*(half + (walk if paved else 0))))
        # Keep the ends of the low kerb at the yard on the north side.
        cuts = [0, 220, 224, 277, 281, 590] if sign < 0 else [0, 590]
        out = [points[0]]
        for a,b in zip(cuts,cuts[1:]):
            out.extend(sh.LineString(points[a:b+1]).simplify(1).coords[1:])
        return out

    def strip(paved):
        return sh.Polygon(side(1,paved) + side(-1,paved)[::-1])

    road, walk = strip(False), strip(True)
    # Open the corners to the side roads, keeping their original lines.
    for a,b,sign in [(126,137,-1), (128,141,1)]:
        mouth = sh.Polygon([point(a,sign*6), point(a,sign*6.6), point(a+3,sign*9),
                            point(b-3,sign*9), point(b,sign*6.6), point(b,sign*6)])
        road = road.union(mouth)
        walk = walk.union(mouth.buffer(80))
    clear = walk.buffer(10)
    for name, cell in cells.items():
        x, z = (int(i)*20000 for i in name.split('_'))
        box = sh.box(x,z,x+20000,z+20000)
        if not clear.intersects(box):
            continue
        surface(cell,box,road,walk,[])
        cell['plots'] = [p for p in cell['plots'] if not clear.intersects(sh.Polygon(p[0]))]
        shapes = [polygon(r) for r in cell['walks']+cell['asphalt']+[r for _,r in cell['junctions']]]
        assert all(p.is_valid for p in shapes) and sum(p.area for p in shapes)-sh.union_all(shapes).area < 1


if __name__ == '__main__':
    index = read('index')
    old = {k: read(k) for k in index['cells']}
    cells = deepcopy(old)
    widen(index, cells)
    for k,c in cells.items():
        if c != old[k]:
            write(k,c)
    write('index',index)
