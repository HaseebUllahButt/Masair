"""Asghar Mall Road from the Murree fork. Run after new_roads.py.

KartaView 9103993 and 9179753, June and July 2024. Estimated from the two lane lines and kerbs:
13 m of asphalt to Saidpur, 10.6 m to the Pir Choa turn, then 13 m to Bagh Sardaran.
Keep the two short one-way roads intact.
"""
from copy import deepcopy
from math import dist
import json
import subprocess

import shapely as sh

from arch import read, write
from market import polygon
from new_roads import save_line, split_existing
from old_city import surface


def samples_of(e, cells):
    points = {}
    for key in e[13]:
        for i, start, row in cells[key]['edges']:
            if i == e[0]:
                points.update(enumerate(row, start))
    return [points[i] for i in range(len(points))]


def move_crossing(edges, nodes, cells):
    # Two KartaView rides (30 June and 19 July 2024) place the painted
    # centre 4 to 6 m south of the map at Saidpur. Ease in from 580 m
    # and out by 860 m. Keep the height of every survey point.
    line = sh.LineString([p[:2] for i in (88,87) for p in reversed(samples_of(edges[i], cells))])
    start = line.project(sh.Point(nodes[17][1:3]))
    def smooth(t):
        t = min(1, max(0, t))
        return t*t*(3-2*t)
    def shifted(x,z):
        p = sh.Point(x,z)
        m = 727 + (line.project(p)-start)/100
        # The three branches of Saidpur keep their old line outside 36 m.
        dz = 500*smooth(min((m-580)/100, (860-m)/110))*smooth((3600-line.distance(p))/2800)
        return [x, z+round(dz)]
    for n in [17,597]:
        nodes[n][1:3] = shifted(*nodes[n][1:3])
    for i in [16,32,42,87,88,791]:
        e = edges[i]
        moved = [[*shifted(x,z), y] for x,z,y in samples_of(e,cells)]
        path = [moved[0]]
        for a,b in zip(moved,moved[1:]):
            if dist(a[:2],b[:2]) > 400:
                path.append([round((v+w)/2) for v,w in zip(a,b)])
            path.append(b)
        for key in set(e[13]):
            c = cells[key]
            c['edges'] = [r for r in c['edges'] if r[0] != i]
        save_line(e, path, cells.__getitem__)

    # Move the existing crossing and the kerbs with the centre. Shared
    # points on the cell edges must get the same offset on both sides.
    for key in ('-3_-16','-2_-16','-1_-16'):
        c = cells[key]
        for shape in c['walks']+c['asphalt']+[r for _,r in c['junctions']]:
            for ring in shape:
                for p in ring:
                    p[:] = shifted(*p)


def widen(index, cells):
    edges, nodes = index['edges'], index['nodes']
    way = 233822659
    assert edges[566][6] == 7.6
    def path(ids):
        return [p[:2] for key in ids for p in samples_of(edges[key],cells)]
    # Keep the earlier split at 590 m and all street and junction numbers.
    east = path([88,89,566])
    line = sh.LineString(east[::-1])
    cut = min(east, key=lambda p: sh.Point(p).distance(line.interpolate(59000)))
    def node(xz, y):
        n = len(nodes)
        nodes.append([n, *xz, y, 'plain', None])
        return n
    split_existing(edges, cells, node, {way: {tuple(cut)}}, cells.__getitem__)
    assert edges[-1][:3] == [791,597,74]
    move_crossing(edges,nodes,cells)
    for i in (88,791,89,566,87,472,473,86):
        e = edges[i]
        west = i in (87,472,473,86)
        assert e[15] == (23013759 if west else way)
        e[6:8] = [10.6,2] if i in (87,472) else [13,4]
        e[11:13], e[14] = [2.4 if i == 472 else 2.2 if i in (86,473) else 2.1]*2, 'photo'

    # Take both paths from the ride itself. Each runs east. Walk from
    # the Murree fork to Saidpur and then past Holy Family Road to Bagh Sardaran.
    script = """
        import { Path } from './src/core/route.js';
        import { asgharWidth, PIR_CHOA, WEST_ORIGIN, SAIDPUR_CROSSING, APRONS } from './src/town/asghar.js';
        import { readFileSync } from 'node:fs';
        const [east,west] = JSON.parse(readFileSync(0));
        function samples(points, west, end) {
          const path = new Path(points.map(([x,z]) => [x/100,0,z/100,7,2,'road']));
          asgharWidth(path, west, end);
          const length = end ? end-SAIDPUR_CROSSING+1 : path.n;
          return Array.from({length}, (_,m) => path.at(path.length-m));
        }
        console.log(JSON.stringify([samples(east),samples(west,true,985),samples(west,true),APRONS,PIR_CHOA,WEST_ORIGIN]));
    """
    paths = [path([88,791,89,566]),path([86,473,472,87])]
    east, west, extension, aprons, turn, origin = json.loads(subprocess.check_output(
        ['node','--input-type=module','-e',script], input=json.dumps(paths).encode()))
    # Simplify the two sections separately. A longer line changes the
    # rounding of earlier pavement corners as far back as Saidpur Road.
    centre = east + west[1:]
    start, end = 0, len(centre)-1
    def point(m, lat):
        p = centre[m]
        return (100*(p['x']+lat*p['rx']), 100*(p['z']+lat*p['rz']))

    def side(sign, paved):
        points = {}
        for m in range(start,end+1):
            p = centre[m]
            half = p['w']/2
            # Leave room for the house on the north side at 643 m.
            walk = 2.2 - .3*max(0,min(1,(m-623)/8,(664-m)/8)) if sign < 0 else 2.2
            if m < 10:
                walk = .9 + 1.3*(half-3.8)/2.7
            if start:
                walk = 2.2 + .2*min(1,(m-start)/9)
                if m >= turn:
                    walk = 2.4 - .2*min(1,(m-turn)/20)
            elif m > end-30:
                walk = .9 + 1.3*(half-3.5)/1.8
            points[m] = point(m, sign*(half + (walk if paved else 0)))
        cuts = [start,end]
        if start:
            # Keep the ends of each low kerb when simplifying the walk.
            cuts.extend([955,turn,turn+20])
            for a,b,_ in aprons['north' if sign < 0 else 'south']:
                cuts.extend([a-2,a,b,b+2])
        elif sign < 0:
            cuts.extend([220,224,277,281])
        cuts = sorted(set(cuts))
        out = [points[start]]
        for a,b in zip(cuts,cuts[1:]):
            out.extend(sh.LineString([points[i] for i in range(a,b+1)]).simplify(1).coords[1:])
        return out
    def strip(paved):
        return sh.Polygon(side(1,paved) + side(-1,paved)[::-1])

    road, walk = strip(False), strip(True)
    # A long straight kerb on the southbound approach spans the bend.
    # Cut it back to the 6.5 m carriageway before drawing the paving.
    inbound = sh.LineString(path([42])[-31:])
    road = road.union(inbound.buffer(325,cap_style="flat"))
    # Open the corners to the side roads, keeping their original lines.
    for a,b,sign in [(126,137,-1), (128,141,1)]:
        mouth = sh.Polygon([point(a,sign*6), point(a,sign*6.6), point(a+3,sign*9),
                            point(b-3,sign*9), point(b,sign*6.6), point(b,sign*6)])
        road = road.union(mouth)
        walk = walk.union(mouth.buffer(80))
    # The first point of the extension lies at the Saidpur crossing.
    centre = east + extension[1:]
    start, end = 946, len(centre)-1
    # Path rounds to whole metres. Align the new yards and their low
    # kerbs with the surveyed distance from the far end of this way.
    for yards in aprons.values():
        for yard in yards:
            if yard[0] >= turn:
                yard[0] += end-origin
                yard[1] += end-origin
    turn += end-origin
    road = road.union(strip(False))
    walk = walk.union(strip(True))
    # At Bagh Sardaran only the left lane needs a wider exit. Keep
    # the opposite corner so the return turn still follows its kerb.
    exit_line = sh.LineString(path([514])[::-1])
    def across(m, lat):
        p = exit_line.interpolate(100*m)
        q = exit_line.interpolate(100*m+1)
        return (p.x - lat*(q.y-p.y), p.y + lat*(q.x-p.x))
    mouth = sh.Polygon([across(0,-530), across(6,-430), across(14,-225),
                        across(14,0), across(0,0)])
    road = road.union(mouth)
    walk = walk.union(mouth.buffer(90))
    # The petrol station, the lane mouth and the shop entrances are
    # paving only. They do not add any new route or change the road edge.
    for sign, name in [(1,'south'),(-1,'north')]:
        for a,b,depth in aprons[name]:
            if depth > 7.7:
                back = [point(m,sign*depth) for m in range(a,b+1)]
                court = sh.Polygon([point(a,sign*6), *back, point(b,sign*6)])
                walk = walk.union(court.simplify(1))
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
