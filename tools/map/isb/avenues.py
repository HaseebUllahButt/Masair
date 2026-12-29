"""Fit the shops, parking bays and median planting to both Islamabad avenues, in cm."""
import json
import math
import subprocess
from random import Random

from shapely import Point, Polygon, LineString, STRtree

from fill import town

# Half widths and half depths. Include the customer, guard and shade, where present.
SPACE = {'gardenGate':(490,28), 'walkBay':(452,132), 'path':(47,47), 'cda':(390,248),
         'trail':(518,128), 'brush':(194,88), 'reed':(137,58),
         'car':(262,114), 'bike':(117,57), 'kiosk':(216,162), 'guard':(164,108),
         'bin':(42,42), 'visitor':(47,47), 'queue':(247,106), 'hedge':(226,64),
         'seat':(452,132), 'rail':(490,28), 'wall':(490,28), 'flowers':(151,76), 'screen':(433,172), 'shade':(940,455)}
D = Point(262200,-1431000)
NORTH = LineString([(-103200,-1200400),(-234800,-1412100),(-221400,-1415700),(-227700,-1440400)])


def boundaries(data, ids, streets, offset, place):
    """Follow long sides of mapped parcels. Break at drives and planted areas."""
    for way in data['poi']:
        if way['type'] != 'way' or way['id'] not in ids:
            continue
        points = [complex(*p)*100 for p in town.geom(way)]
        for a,b in zip(points,points[1:]):
            if abs(b-a)<2000:
                continue
            v = (b-a)/abs(b-a)
            angle = math.atan2(v.imag,v.real)
            for u in range(570,int(abs(b-a))-520,1030):
                p = a+v*complex(u,offset)
                pt = Point(round(p.real),round(p.imag))
                if streets.query(pt,predicate='dwithin',distance=8700).size:
                    place(int(pt.x),int(pt.y),angle)


def chowk(blocks, box, accept, counts):
    # Keep the view of the display clear from the west arm of the ring.
    x,z,a = int(D.x),int(D.y),1.28
    p = box(x,z,a,*SPACE['screen'])
    assert accept(p)
    blocks[x//6400,z//6400][5].append(['screen',x,z,a])
    counts['screen'] += 1


def limits():
    plan = json.loads(subprocess.check_output(['node','tools/map/isb/avenue-gates.mjs']))
    gates = [LineString([(x*100,z*100) for x,z in row]) for row in plan['gates']]
    return STRtree(gates), set(plan['shut'])


def dress(blocks, roads, index, data, keep, road, pavement, junction, grass, gates, shut,
          raised, box, hits, accept, counts, stops, lots, outside):
    rng = Random('Jinnah shop fronts')
    homes = [h for row in blocks.values() for h in row[0]]
    shops = STRtree([Point(*h[:2]) for h in homes if h[5] in ('office','glass')])
    main = STRtree([roads[e[0]] for e in index['edges'] if e[3] in ('Faisal Avenue','Jinnah Avenue','Faisal Mosque Road')])
    garden = STRtree([Polygon(town.geom(b)).buffer(0) for b in data['bld']])
    # Keep the slip roads and roundabouts clear of queues and parked vehicles.
    rings = STRtree([D, Point(-105000,-1202000)])
    north = Point(-230000,-1430000)
    stands = []
    def put(tag, x, z, a, lot=None):
        x,z,a = round(x),round(z),round(a,5)
        key = x//6400,z//6400
        planted = tag in ('hedge','flowers','tree')
        if key not in blocks and tag in ('visitor','bike','flowers'):
            return False
        mid = Point(x,z)
        if tag=='tree':
            if mid.distance(D)<1400:
                return False
            r = rng.randint(210,375)
            p = mid.buffer(r+10)
        else:
            p = box(x,z,a,*SPACE[tag])
        if lot is not None and not lot.contains_properly(p):
            return False
        if hits(road,p,102) or hits(pavement,p,10) or hits(gates,p,1250):
            return False
        if hits(keep if lot is None else outside,p,18):
            return False
        if hits(garden,Point(x/100,z/100),.01*(r if tag=='tree' else max(SPACE[tag]))):
            return False
        if not planted:
            if hits(rings,p,8200) or hits(junction,p,1150):
                return False
            if tag in ('car','bike') and hits(grass,p):
                return False
            if tag in ('guard','kiosk','queue') and any(mid.distance(q)<2600 for q in stands):
                return False
        if not accept(p):
            return False
        if tag=='tree':
            blocks[key][1].append([x,z,r,rng.choice([0,0,0,0,1,2])])
        else:
            blocks[key][5].append([tag,x,z,a])
            if tag in ('guard','kiosk','queue'):
                stands.append(mid)
        counts[tag]+=1
        return True

    # Use the long direction of the mapped car parks. Leave a six metre aisle
    # between pairs of rows, gaps for pedestrians and access along the ends.
    for lot in lots:
        if not hits(main,lot,9500):
            continue
        corners = list(lot.minimum_rotated_rectangle.exterior.coords)
        v = max((complex(*b)-complex(*a) for a,b in zip(corners,corners[1:])),key=abs)
        if abs(v)<900:
            continue
        axis = v/abs(v)
        origin = complex(*lot.minimum_rotated_rectangle.centroid.coords[0])
        depth = int(lot.minimum_rotated_rectangle.area/(2*abs(v)))
        heading = math.atan2(axis.imag,axis.real)
        for row in range(0,depth,1750):
            for side in (-1,1):
                bikes = rng.random()<.2
                for u in range(-int(abs(v)/2)+410,int(abs(v)/2)-400,148 if bikes else 299):
                    if rng.random()<.24:
                        continue
                    p = origin+axis*complex(u,side*(row+560))
                    put('bike' if bikes else 'car',p.real,p.imag,heading-side*math.pi/2,lot)

    # Short rows of nose-in spaces beside real service lanes. Keep the
    # lane itself free. The road masks include the lanes absent from the ride.
    for w in data['roads']:
        if w['tags'].get('highway')!='service' or len(w['geometry'])<2:
            continue
        lane = LineString([(x*100,z*100) for x,z in town.geom(w)])
        if not hits(main,lane,9400):
            continue
        for side in [-1,1]:
            bikes = rng.random()<.28
            for s in range(750,int(lane.length)-750,143 if bikes else 296):
                m,t = lane.interpolate(s),lane.interpolate(s+20)
                if m.y>-1110000 or w['id'] in shut or (not hits(shops,m,6500) and m.distance(north)>24000):
                    continue
                a = math.atan2(t.y-m.y,t.x-m.x)+side*math.pi/2
                d = 375 if bikes else 538
                put('bike' if bikes else 'car',m.x+d*math.cos(a),m.y+d*math.sin(a),a+math.pi)

    # Give offices a forecourt even where their front faces away from the rider.
    for x,z,a,w,d,k,n,*_ in homes:
        if k not in ('office','glass','government'):
            continue
        for turn,depth in [(0,0),(math.pi,d)]:
            b = a+turn
            def at(u,v):
                return x+math.sin(a)*depth+math.cos(b)*u-math.sin(b)*v, z-math.cos(a)*depth+math.sin(b)*u+math.cos(b)*v
            if turn and not hits(main,Point(*at(0,0)),7300):
                continue
            if not turn or rng.random()<.35:
                put('guard' if k!='office' or rng.random()<.48 else 'kiosk',*at(w*.24,274),b)
            for u in range(-w//2+110,w//2-100,220):
                if rng.random()<.53:
                    put('visitor',*at(u,124),b+rng.choice([0,math.pi]))
                if rng.random()<.54:
                    put('bike',*at(u,354),b+1.36)
            put('bin',*at(-w*.37,158),b)
            for u in range(-w//2+190,w//2-120,310):
                if rng.random()<.78:
                    put('car',*at(u,758),b+math.pi/2)

    # Riders see the waiting groups on the outside walk, opposite each platform.
    # The Red Line occupies most of the median. Only plant the gaps that fit.
    for e in index['edges']:
        i,way = e[0],abs(e[15])
        if i in raised or e[3] not in ('Faisal Avenue','Jinnah Avenue','Faisal Mosque Road') and way not in (1393065321,1393065322,93774524,450280041):
            continue
        line = roads[i]
        if way in shut:
            continue
        for s in range(420,int(line.length)-350,495):
            m,t = line.interpolate(s),line.interpolate(s+30)
            if m.y>-1110000:
                continue
            a = math.atan2(t.y-m.y,t.x-m.x)
            def along(offset):
                return m.x-math.sin(a)*offset,m.y+math.cos(a)*offset
            w = e[6]*50
            ring = m.distance(D)<8800
            if not ring and s>1500 and line.length-s>1500:
                stop = hits(stops,m,7500)
                mall = hits(shops,m,8500)
                if stop or mall or m.distance(north)<19000:
                    if stop:
                        put('queue',*along(-w-355),a)
                    if rng.random()<.14:
                        put('kiosk' if mall else 'guard',*along(-w-515),a)
                    if rng.random()<.55:
                        put('visitor',*along(-w-rng.randint(157,345)),a+rng.choice([0,1.5,-1.5]))
                    if rng.random()<.14:
                        put('bin',*along(-w-184),a)
                if e[3]=='Jinnah Avenue' and mall and rng.random()<.62:
                    for offset in (1120,1580,2050):
                        if put('car',*along(-w-offset),a+math.pi/2):
                            break
            for side in [-1,1]:
                if side>0 and not e[8]:
                    continue
                if ring or s%1980<495:
                    put('tree',*along(side*(w+(990 if ring else 780))),a)
                if not put('hedge',*along(side*(w+208)),a):
                    put('flowers',*along(side*(w+360)),a)

    # Shrubs in rings in the lawn at D-Chowk. Keep a low centre and an open view across the turn.
    for radius in (675,1050,1880,2820,3930,5720,7180):
        count = int(math.tau*radius/(510 if radius<3000 else 890))
        for j in range(count):
            a = math.tau*j/count
            put('tree' if radius>3500 else 'flowers' if radius in (675,1880) else 'hedge',
                D.x+radius*math.cos(a),D.y+radius*math.sin(a),a+math.pi/2)

    # Broken belts of trees behind the lawn. Leave the viewing axis towards
    # the mosque clear. The street and footpath masks apply here too.
    for x,z,angle,length in [(262200,-1431000,2.58,33500),(-227700,-1440400,1.32,25000)]:
        for side in (-1,1):
            for row in (3900,5600,8100,10700):
                for s in range(-7500,length,1120):
                    if rng.random()<.24:
                        continue
                    u,v = s+rng.randint(-350,350),side*(row+rng.randint(-480,480))
                    a,b = x+u*math.cos(angle)-v*math.sin(angle),z+u*math.sin(angle)+v*math.cos(angle)
                    put('tree',a,b,angle)
                    if rng.random()<.43:
                        put('tree',a+520,b-476,angle)

    # Parking and estate boundaries near the east entrance.
    turn = Point(-226500,-1442500)
    def wall(x,z,a):
        if turn.distance(Point(x,z))>5500:
            put('wall',x,z,a)
    boundaries(data,{22812867,22933312,270122798},main,85,wall)

    # The short residential spur at the east gate looks straight across
    # the empty edge of the map. Keep the access and the turning head clear.
    for e in index['edges']:
        if abs(e[15])!=270122790 or abs(e[15]) in shut:
            continue
        line = roads[e[0]]
        for s in range(450,int(line.length),500):
            m,t = line.interpolate(s),line.interpolate(s+20)
            a = math.atan2(t.y-m.y,t.x-m.x)
            for side in [-1,1]:
                for distance in [550,1250,2080,3300]:
                    d = side*(distance+e[6]*50+rng.randint(-115,115))
                    tag = 'hedge' if distance==550 else 'tree'
                    put(tag,m.x-d*math.sin(a),m.y+d*math.cos(a),a)
        # Flank the far view without closing the gap for the real lane.
        end = line.interpolate(line.length)
        t = line.interpolate(line.length-100)
        a = math.atan2(end.y-t.y,end.x-t.x)
        for s in range(1800,6800,800):
            for d in (-2200,-1260,1100,1930):
                u = s+rng.randint(-230,230)
                put('tree',end.x+u*math.cos(a)-d*math.sin(a),end.y+u*math.sin(a)+d*math.cos(a),a)

    # Plant the existing slopes in groups and fill gaps with low scrub.
    for x,z in [(-2050,-14185),(-1990,-14275),(-1885,-14255),(-1960,-14140),
                (-2150,-14410),(-2225,-14590),(-2320,-14665),(-2450,-14680)]:
        for _ in range(135):
            u,v = round(rng.gauss(x,42)*100),round(rng.gauss(z,37)*100)
            mid = Point(u,v)
            if mid.distance(turn)<5800 or hits(junction,mid,1650):
                continue
            if not put('tree',u,v,0):
                put('flowers',u,v,rng.random()*math.pi)


def verify(blocks, box, road, gates, sites):
    """Check both plans together, independent of insertion order and the planner grid."""
    shapes = list(sites)
    bases = []
    for homes, trees, lamps, _, beds, life in blocks.values():
        for x,z,a,w,d,*_ in homes:
            shapes.append(box(x+math.sin(a)*d/2,z-math.cos(a)*d/2,a,w/2,d/2))
        shapes.extend(Point(x,z).buffer(r) for x,z,r,*_ in trees+beds)
        shapes.extend(box(x,z,a,*SPACE[tag]) for tag,x,z,a in life)
        for x,z,a,h,sign in lamps:
            span = 1060 if sign else 370
            bases.append((Point(x,z).buffer(51),LineString([(x,z),(x+span*math.cos(a),
                         z+span*math.sin(a))]).buffer(52 if sign else 30)))
    # The heads and panels reach above the road. Only their feet touch ground.
    footprints = shapes[len(sites):]+[base for base,_ in bases]
    for test,margin in [(road,100),(gates,1200)]:
        i,j = test.query(footprints,predicate='dwithin',distance=margin)
        assert not len(i), (margin,len(i),footprints[i[0]].bounds)
    shapes.extend(arm for _,arm in bases)
    a,b = STRtree(shapes).query(shapes,predicate='intersects')
    for i,j in zip(a,b):
        if i<j:
            raise ValueError(('Overlap',shapes[i].bounds,shapes[j].bounds))
    print('Checked',len(shapes),'sites, including the five landmarks')
