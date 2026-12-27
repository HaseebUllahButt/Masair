"""Fit street furniture to the first open section. All lengths are in cm."""
import math
from collections import defaultdict
from random import Random

from shapely import LineString, Point, Polygon, STRtree
from shapely.affinity import scale

from fill import context, source

SECTOR = {'Mir Chakar Khan Road', 'Haji Abdullah Haroon Road', 'Tipu Sultan Road'}
ZERO = Point(3300, -1038200)
# Open approaches only. Keep the interchange itself free of stalls and vehicles.
APPROACH = {23014000, 1164110046, 386637895, 25497694, 19910433, 8891351,
            1164110036, 723381366, 23523322, 203474499, 574613226, 386637925, 129195492}


def place_life(blocks, cells, edges, roads, paving, obstacles, paths, sample, counts):
    rng = Random(350542250)
    streets = STRtree([roads[e[0]] for e in edges if e[3] in SECTOR])
    # Honour the same service lanes, reserved places and paths as the
    # plot planner. They are absent from the rideable road mesh.
    reserved = []
    context(source.data(), STRtree([scale(line, .01, .01, origin=(0,0)) for line in roads.values()]), reserved)
    walks, fixed, corners, green = [], [], [], []
    for poly in reserved:
        x,z = poly.centroid.coords[0]
        if -950<x<1770 and -11100<z<-6800:
            fixed.append(scale(poly,100,100,origin=(0,0)))
    for cell in cells.values():
        walks.extend(Polygon(r[0], r[1:]) for r in cell['walks'])
        corners.extend(Polygon(r[0], r[1:]) for _, r in cell['junctions'])
        green.extend(Polygon(r[0], r[1:]) for kind, r, *_ in cell['areas']
                     if kind in ('grass', 'tree_row', 'park', 'wood'))
    for row in blocks.values():
        houses, trees, posts = row[:3]
        for house in houses:
            x, z, a, w, d, kind, _ = house
            mid = Point(x + math.sin(a)*d/2, z - math.cos(a)*d/2)
            if mid.distance(ZERO) < 60000:
                house.append(3)
            elif streets.query(mid, predicate='dwithin', distance=9500).size:
                house.append(2 if kind == 'office' and 72000 < x < 112000 and -805000 < z < -720000 else 1)
        for x, z, angle, h, sign in posts:
            arm = 1120 if sign else 380 if h > 10 else 195
            fixed.append(LineString([(x, z), (x+arm*math.cos(angle), z+arm*math.sin(angle))]).buffer(52))
        for x, z, r, *_ in trees:
            fixed.append(Point(x,z).buffer(r+12))
        if len(row)>4:
            fixed.extend(Point(x,z).buffer(r+10) for x,z,r in row[4])
    ways, junctions, planted, furniture = map(STRtree, (walks, corners, green, fixed))
    grid = defaultdict(list)
    signs = []

    def put(tag, x, z, angle, half, depth, zero=False):
        key = x//6400, z//6400
        if key not in blocks:
            return False
        mid = Point(x,z)
        if zero and mid.distance(ZERO)>60000:
            return False
        if tag == 'markaz' and any(mid.distance(p)<17800 for p in signs):
            return False
        angle = round(angle, 5)
        vec = complex(math.cos(angle), math.sin(angle))
        corners = [complex(x,z)+vec*complex(u*half,v*depth) for u,v in [(-1,-1),(1,-1),(1,1),(-1,1)]]
        p = Polygon([(q.real,q.imag) for q in corners])
        if tag == 'person':
            if not ways.query(p, predicate='within').size:
                return False
        elif tag == 'path':
            if not paths.query(p,predicate='within').size:
                return False
        else:
            if paving.query(p, predicate='dwithin', distance=14).size or paths.query(p,predicate='intersects').size:
                return False
            if tag == 'flowers' and not planted.query(p,predicate='within').size:
                return False
        for index, space in [(junctions,1100), (obstacles,18), (furniture,12)]:
            if index.query(p, predicate='dwithin', distance=space).size:
                return False
        i,j = x//1000,z//1000
        if any(p.distance(q)<42 for a in range(i-1,i+2) for b in range(j-1,j+2) for q in grid[a,b]):
            return False
        grid[i,j].append(p)
        if tag == 'markaz':
            signs.append(mid)
        row = blocks[key]
        while len(row)<6:
            row.append([])
        row[5].append([tag,x,z,angle])
        counts[('Zero ' if zero else 'I-8 ')+tag]+=1
        return True

    # Work from the crossing outwards. The steel signs face oncoming
    # traffic. Nothing may occupy a walk except the person standing on it.
    for e in edges:
        if e[3] not in SECTOR:
            continue
        line = roads[e[0]]
        width = e[6]*50
        for side in ([-1] if e[8] else [-1,1]):
            outer = width + 100*e[11 if side<0 else 12]
            sign = stall = False
            for s in range(1700, int(line.length)-1550, 420):
                x,z,right = sample(line,s,side*outer)
                a = math.atan2(right.imag,right.real)
                heading = a - math.pi/2
                market = 73500 < x < 112000 and -805000 < z < -720000
                if market and not sign and e[8]:
                    sign = put('markaz', *sample(line,s,side*(outer+242))[:2], a, 185, 32)
                if market and not stall and min(s,line.length-s)<5700:
                    stall = put('fruit', *sample(line,s,side*(outer+185))[:2], heading, 224, 158)
                if rng.random() < (.53 if market else .24):
                    X,Z,_ = sample(line,s,side*(width+45))
                    put('person',X,Z,heading+rng.choice([0,math.pi]),33,31)
                if rng.random() < (.72 if market else .29):
                    car = rng.random()<(.45 if market else .67)
                    tag, u, v = ('car',260,113) if car else ('bike',116,55)
                    for delta in [v+28,v+80]:
                        X,Z,_ = sample(line,s,side*(outer+delta))
                        if put(tag,X,Z,heading+(math.pi if side>0 else 0),u,v):
                            break

    # Open paths south of Zero Point are separate from the road pavement.
    for row in blocks.values():
        for a,b,c,d,e,f,g,h in row[3]:
            x,z = round((a+c+e+g)/4),round((b+d+f+h)/4)
            if z > -1044000 and rng.random()<.13:
                put('path', x,z,math.atan2(f-b,e-a),34,32,True)
    for e in edges:
        if e[15] not in APPROACH:
            continue
        line = roads[e[0]]
        for s in range(1450,int(line.length)-1440,360):
            for shift in (190, 560, 850):
                x,z,right = sample(line,s,-e[6]*50-shift)
                if put('flowers',x,z,math.atan2(-right.real,right.imag),147,74,True):
                    break
