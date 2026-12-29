"""Fit street furniture to the first open section. All lengths are in cm."""
import json
import math
from collections import defaultdict
from random import Random

from shapely import LineString, Point, Polygon, STRtree
from shapely.affinity import scale

from fill import bases, context, source, town
from avenues import limits, SPACE, boundaries
from belts import plant_belts

SECTOR = {'Mir Chakar Khan Road', 'Haji Abdullah Haroon Road', 'Tipu Sultan Road'}
ZERO = Point(3300, -1038200)
# Open approaches only. Keep the interchange itself free of stalls and vehicles.
APPROACH = {23014000, 1164110046, 386637895, 25497694, 19910433, 8891351,
            1164110036, 723381366, 23523322, 203474499, 574613226, 386637925, 129195492}


def place_life(blocks, cells, edges, roads, paving, obstacles, paths, sample, counts, woods):
    rng = Random(350542250)
    streets = STRtree([roads[e[0]] for e in edges if e[3] in SECTOR])
    # Honour the same service lanes, reserved places and paths as the
    # plot planner. They are absent from the rideable road mesh.
    reserved = []
    data = source.data()
    context(data, STRtree([scale(line, .01, .01, origin=(0,0)) for line in roads.values()]), reserved)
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
    asphalt = STRtree([Polygon(r[0], r[1:]) for cell in cells.values() for r in cell['asphalt']])
    ways, junctions, planted, furniture = map(STRtree, (walks, corners, green, fixed))
    grid = defaultdict(list)
    signs = []

    additions = []

    def put(tag, x, z, angle, half, depth, zero=False, street=None):
        key = x//6400, z//6400
        # A pedestrian uses the shared people list. A bike has no far form.
        # Neither can supply the far scenery for a new block on its own.
        if key not in blocks and (street is None or tag in ('bike','person')):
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
        shade = tag == 'canopy'
        if tag in ('tree', 'canopy', 'belt'):
            p = mid.buffer(half)
        if street is not None:
            if gates.query(p,predicate='dwithin',distance=1250).size:
                return False
            if reserves.query(scale(p,.01,.01,origin=(0,0)),predicate='dwithin',distance=.25).size:
                return False
            if tag in ('car','bike') and planted.query(p,predicate='intersects').size:
                return False
            if tag!='person' and not shade and paving.query(p,predicate='dwithin',distance=105).size:
                return False
        if shade:
            # Only a high crown may cross the walk. Keep its centre a metre away.
            if (asphalt.query(p,predicate='dwithin',distance=22).size or
                ways.query(mid,predicate='dwithin',distance=100).size or
                paths.query(p,predicate='intersects').size):
                return False
        elif tag == 'person':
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
        for index, space in [(junctions,300 if tag=='reed' else 1100), (obstacles,18), (furniture,12)]:
            if index.query(p, predicate='dwithin', distance=space).size:
                return False
        i,j = x//1000,z//1000
        if any(p.distance(q)<42 for a in range(i-1,i+2) for b in range(j-1,j+2) for q in grid[a,b]):
            return False
        grid[i,j].append(p)
        if tag == 'markaz':
            signs.append(mid)
        row = blocks[key]
        if street is not None:
            additions.append(p)
            counts[street+' '+tag]+=1
            if tag=='lamp':
                row[2].append([x,z,round(angle+math.pi/2,5),8.2,0])
                poles.append(complex(x,z))
                return True
            if shade or tag=='belt':
                # Null keeps live terrain sampling. The last flag omits undergrowth.
                k = rng.choice([0,0,0,1] if shade else [0,0,0,1,2])
                row[1].append([x,z,half-10,k,None,1 if shade else 2])
                return True
            if tag=='tree':
                row[1].append([x,z,half-10,rng.choice([0,0,0,1,2])])
                return True
        while len(row)<6:
            row.append([])
        row[5].append([tag,x,z,angle])
        if street is None:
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

    # Narrow streets beyond the original three-road pass. The housing rows
    # at the south edge also meet Pindi's background houses and its roads.
    index = json.loads((town.MAP/'isb/index.json').read_bytes())
    city = json.loads((source.ROOT/'ride-city.json').read_bytes())
    # Pass no road cells here. Only use the Pindi reserves from bases().
    masks, _ = bases({},dict(index,edges=[]),city,False)
    masks.extend(Polygon(town.geom(w)).buffer(0) for w in data['bld'])
    reserves = STRtree(masks)
    gates, shut = limits()
    guards = []
    poles = [complex(x,z) for row in blocks.values() for x,z,*_ in row[2]]
    rng = Random(23040053)
    market = {556437810,23006212,23006208,23006233}
    local = {'Street 1','Street 11','Street 45','Street 58','Street 65','Street 104'}
    local.update({'Street 78','Sahabzada Abdul Qayyum Road','Nusrat Fateh Ali Khan Road',
                  'Rehman Baba Road','Pitras Bukhari Road'})
    lawns = {'Service Road South H8','Jaffar Khan Jamali Road'}
    campus_roads = STRtree([roads[e[0]] for e in edges if e[3] in lawns])
    boundaries(data,{25000803,25000809,1309658631,1309658632,1309658636},campus_roads,0,
               lambda x,z,a: put('rail',x,z,a,*SPACE['rail'],street='H8'))

    # Try the verge first, then a second line inside the lawn.
    targets = []
    for e in edges:
        label = 'Markaz' if abs(e[15]) in market else e[3]
        if abs(e[15]) in shut or label not in local | SECTOR | lawns | {'Markaz'}:
            continue
        line = roads[e[0]]
        if label in local | {'Markaz'}:
            targets.append(line)
        rng = Random('verges/'+str(e[0]))
        outer = [-1] if e[8] else [-1,1]
        for side in outer:
            w = e[6]*50
            walk = e[11 if side<0 else 12]*100
            shops = label=='Markaz'
            campus = label in lawns
            s = rng.randint(1190,1720)
            while s < line.length-1110:
                r = rng.randint(443,489)
                for tag,radius,offset in [('canopy',r,r+32), ('tree',318,walk+438),
                                          ('tree',213,walk+330), ('tree',370,walk+1010)]:
                    x,z,_ = sample(line,s,side*(w+offset))
                    if put(tag,x,z,0,radius,radius,street=label):
                        break
                if campus:
                    for delta in (1330,2440,3640):
                        if rng.random()<.74:
                            x,z,_ = sample(line,s+rng.randint(-310,310),side*(w+delta+rng.randint(-270,270)))
                            r = rng.randint(295,490)
                            put('tree',x,z,0,r,r,street=label)
                s += rng.randint(735,1260)
            if label in SECTOR:
                continue
            booth = False
            for s in range(900,int(line.length)-750,380 if shops else 525):
                x,z,right = sample(line,s,side*(w+walk))
                # Turn the front of each stand towards the street.
                a = math.atan2(right.imag,right.real)+side*math.pi/2
                pos = complex(x,z)
                def offer(tag, offset, size=None):
                    shift = right*(side*offset)
                    return put(tag,round(x+shift.real),round(z+shift.imag),a,
                               *(size or SPACE[tag]), street=label)
                if not campus and all(abs(p-pos)>1750 for p in poles):
                    offer('lamp',315,(36,195))
                if walk>=85 and rng.random() < (.72 if shops else .19):
                    offer('person',-walk/2,(35,34))
                if not booth and s>2200:
                    if shops:
                        booth = offer('kiosk',350)
                    elif (campus or rng.random()<.12) and all(abs(g-pos)>18500 for g in guards):
                        booth = offer('guard',350)
                        if booth:
                            guards.append(pos)
                if shops and rng.random()<.16:
                    offer('bin',154)
                if rng.random() < (.67 if shops else .13 if campus else .51):
                    if shops or rng.random()<.47:
                        offer('bike',185)
                    else:
                        offer('car',264)
                if rng.random() < (.23 if shops else .67):
                    r = rng.randint(218,365)
                    for offset in (r+195,r+640,r+1180):
                        if offer('tree',offset,(r,r)):
                            break
                if rng.random()<.58:
                    offer('hedge',192)

    nearby = STRtree(targets)
    for homes,*_ in blocks.values():
        for h in homes:
            if len(h)==7 and h[5] in ('villa','flats') and nearby.query(
                    Point(*h[:2]),predicate='dwithin',distance=6000).size:
                h.append(1)
                counts['garden fronts']+=1
    # Include long trails and service roads whose centre is outside the
    # housing pass. Keep first-pass rows and their random choices stable.
    reserves = STRtree(masks+reserved)
    obstacles = woods
    plant_belts(edges,roads,shut,put,sample)
    i,j = STRtree(additions).query(additions,predicate='intersects')
    assert (i==j).all()
