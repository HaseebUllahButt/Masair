"""Plant the verges last, after the mapped plots, crowns, lamps and walks.
Distances in the saved map and in this file are centimetres.
"""
from collections import defaultdict
from math import cos, hypot, sin
from random import Random

from shapely import LineString, Point, Polygon, STRtree


def plant_edges(blocks, cells, edges, roads, paving, obstacles, paths, sample, counts):
    # Use the clipped open land. Neither a plot nor a hole in the park
    # can receive a tree, even if its centre happens to be clear.
    green = STRtree([Polygon(p[0], p[1:]) for c in cells.values() for kind, p, *_ in c['areas']
                     if kind in ('grass', 'tree_row', 'wood', 'park', 'forest')])
    arms = []
    for _, _, poles, _ in blocks.values():
        for x, z, angle, h, sign in poles:
            size = 1120 if sign else 380 if h > 10 else 195
            arms.append(LineString([(x, z), (x+size*cos(angle), z+size*sin(angle))]))
    lamps = STRtree(arms)
    taken = defaultdict(list)
    rng = Random(432454513)

    def add(x, z, r, name, tree=False):
        p = Point(x, z)
        if z > -705000 or z < -1042000 or (z > -757000 and x > 150000):
            return
        for index, gap in ((paving, 55), (paths, 25), (obstacles, 15), (lamps, 65)):
            if index.query(p, predicate='dwithin', distance=r+gap).size:
                return
        # The Mir Chakar median is open land between the two walks.
        # Its extent comes from the two carriageways below.
        if name != 'I-8 median' and not green.query(p.buffer(r+5), predicate='within').size:
            return
        i, j = x//1000, z//1000
        if any(hypot(x-u, z-v) < r+s+10 for a in range(i-1, i+2) for b in range(j-1, j+2)
               for u, v, s in taken[a,b]):
            return
        key = x//6400, z//6400
        if tree:
            blocks[key][1].append([x,z,r,0])
        else:
            if key not in blocks:
                return
            row = blocks[key]
            if len(row) == 4:
                row.append([])
            row[4].append([x,z,r])
        taken[i,j].append((x,z,r))
        counts[name] += 1

    # Roads on opposite sides have different lengths and cuts. Sample
    # the middle of the actual gap, leaving the turn openings bare.
    for way, other, name in [(19910433,8891351,'Expressway median'),
                             (23006103,558462768,'I-8 median'),
                             (558462765,7973915,'I-8 median')]:
        back = [roads[e[0]] for e in edges if e[15] == other]
        for e in edges:
            if e[15] != way:
                continue
            line = roads[e[0]]
            for s in range(1550, int(line.length)-1500, 315):
                p = line.interpolate(s)
                lane = min(back, key=p.distance)
                q = lane.interpolate(lane.project(p))
                if not 300 < p.distance(q)-e[6]*100 < 1700:
                    continue
                x, z = round((p.x+q.x)/2), round((p.y+q.y)/2)
                if rng.random() < .83:
                    add(x,z,rng.randint(72,118),name)

    for e in edges:
        express = e[15] in (19910433,8891351)
        if not express and e[3] not in ('Mir Chakar Khan Road','Haji Abdullah Haroon Road',
                                         'Sahabzada Abdul Qayyum Road','Nusrat Fateh Ali Khan Road',
                                         'Tipu Sultan Road') and e[15] not in (534717753,534722424,432454517):
            continue
        line = roads[e[0]]
        width = e[6]*50 + e[11]*100
        sides = [-1] if e[8] and e[5] != 'trunk_link' else [-1,1]
        # Broad trees behind the thin first row. Leave breaks in the
        # planting between clusters. The nearest strip has low scrub.
        for s in range(2000, int(line.length)-1200, 670):
            if rng.random() < .74:
                shift = rng.randint(1190,1810) if express else rng.randint(740,1140)
                for side in sides:
                    x,z,_ = sample(line,s,side*(width+shift))
                    add(x,z,rng.randint(256,386),'second row',True)
        for s in range(1600, int(line.length)-1500, 267):
            if rng.random() < .78:
                for side in sides:
                    x,z,_ = sample(line,s,side*(width+rng.randint(132,166)))
                    add(x,z,rng.randint(69,103),'walk border')
