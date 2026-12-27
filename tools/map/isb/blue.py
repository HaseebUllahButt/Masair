"""Fit the closed Blue Area route. Run from the project root after scenery.py."""
import json
import math
from collections import Counter, defaultdict
from random import Random

from shapely import LineString, Point, Polygon, STRtree
from shapely.affinity import scale

from fill import context, reserves, source, town
from scenery import ROOT, fit, plants

# Local metres along the busway and towards the south. Store all plans in cm.
def busway():
    line = json.loads((ROOT/'red.json').read_text())
    x,z = line['origin']
    dx,dz = line['axis']
    points = []
    for i,(_,side,_) in enumerate(line['track']):
        s = line['start'] + i*line['step']
        points.append(((x + dx*s - dz*side)*100, (z + dz*s + dx*side)*100))
    return LineString(points).buffer(820)


def box(x,z,a,u,v):
    right = complex(math.cos(a),math.sin(a))
    corners = [complex(x,z)+right*complex(i*u,j*v) for i,j in [(-1,-1),(1,-1),(1,1),(-1,1)]]
    return Polygon([(p.real,p.imag) for p in corners])


def main():
    index = json.loads((ROOT/'index.json').read_text())
    cells = [json.loads((ROOT/(k+'.json')).read_text()) for k in sorted(index['cells'])]
    runs = defaultdict(dict)
    for cell in cells:
        for edge,start,line in cell['edges']:
            runs[edge].update((start+i,p[:2]) for i,p in enumerate(line))
    roads = {e:LineString([p for _,p in sorted(run.items())]) for e,run in runs.items()}
    route = LineString([(3300,-1038200),(-102500,-1202800),(260000,-1430000)])
    blocks = defaultdict(lambda:[[],[],[],[],[],[]])
    counts = Counter()
    data = source.data()
    reserved = list(reserves())
    context(data,STRtree([scale(l,.01,.01,origin=(0,0)) for l in roads.values()]),reserved)
    fixed = [scale(p,100,100,origin=(0,0)) for p in reserved if p.bounds[1]<-10800]
    track = busway()
    fixed.append(track)
    walks, asphalt, corners, plots, green = [], [], [], [], []
    for cell in cells:
        walks.extend(Polygon(r[0],r[1:]) for r in cell['walks'])
        asphalt.extend(Polygon(r[0],r[1:]) for r in cell['asphalt'])
        corners.extend(Polygon(r[0],r[1:]) for _,r in cell['junctions'])
        plots.extend(Polygon(p[0]) for p in cell['plots'])
        fixed.extend(Point(*p[:2]).buffer(110) for p in cell['poles'])
        fixed.extend(LineString(p).buffer(200) for p in cell['wires'])
        green.extend(Polygon(r[0],r[1:]) for k,r,*_ in cell['areas']
                     if k in ('grass','tree_row','park','garden','wood','forest','scrub'))
    for _,_,_,trees,posts,_,*extra in json.loads((ROOT/'scenery.json').read_text()):
        fixed.extend(Point(x,z).buffer(r+10) for x,z,r,*_ in trees if z < -1080000)
        fixed.extend(Point(x,z).buffer(400) for x,z,*_ in posts if z < -1080000)
        if extra:
            fixed.extend(Point(x,z).buffer(r+15) for x,z,r in extra[0] if z < -1080000)
    road = STRtree(asphalt+corners)
    pavement = STRtree(walks)
    junction = STRtree(corners)
    grass = STRtree(green)
    keep = STRtree(fixed)
    occupied = defaultdict(list)
    def accept(shape):
        # A cell and its neighbours cover the largest crown and the whole sign arm.
        x,z = shape.centroid.coords[0]
        i,j = int(x//1800),int(z//1800)
        if any(shape.distance(p)<10 for a in range(i-1,i+2) for b in range(j-1,j+2)
               for p in occupied[a,b]):
            return False
        occupied[i,j].append(shape)
        return True

    def hits(tree,p,d=0):
        return tree.query(p,predicate='dwithin',distance=d).size

    # Leave the first ride byte for byte intact. Plot and area ownership is
    # by map cell, even where a roof crosses the boundary between the passes.
    for name,cell in zip(sorted(index['cells']),cells):
        if int(name.split('_')[1])>=-56:
            continue
        rng = Random(name)
        for p in cell['plots']:
            if route.distance(Polygon(p[0])) > 36000:
                continue
            h = fit(p,roads)
            if not h:
                counts['too small']+=1
                continue
            x,z,a,w,d,kind,n = h
            u,v = x+math.sin(a)*d/2,z-math.cos(a)*d/2
            shape = box(u,v,a,w/2,d/2)
            assert Polygon(p[0]).contains_properly(shape)
            if hits(keep,shape) or hits(road,shape) or hits(pavement,shape):
                counts['reserved']+=1
                continue
            blocks[int(u//6400),int(v//6400)][0].append(h+[4])
            counts[kind]+=1
        for area in cell['areas']:
            if route.distance(Polygon(area[1][0]))>36000:
                continue
            for t in plants(area,rng):
                x,z,r,k = t
                shape = Point(x,z).buffer(r+3)
                if (hits(keep,shape) or hits(road,shape,45) or hits(pavement,shape,10)
                        or not accept(shape)):
                    continue
                blocks[x//6400,z//6400][1].append(t)
                counts['tree']+=1

    keep = STRtree(fixed+plots)
    raised = {edge for edge,level,kind in index['structures'] if level or kind=='approach'}
    rng = Random('Blue Area')
    def place(tag,x,z,a,half,depth):
        key = x//6400,z//6400
        if tag in ('person','bike') and key not in blocks:
            return False
        p = box(x,z,a,half,depth)
        if hits(road,p,15) or hits(junction,p,1100) or hits(keep,p,20):
            return False
        if tag=='person':
            if not pavement.query(p,predicate='within').size:
                return False
        elif hits(pavement,p,12) or hits(grass,p):
            return False
        if not accept(p):
            return False
        blocks[key][5].append([tag,x,z,a])
        counts[tag]+=1
        return True

    # Destination boards face the traffic above the left lanes. Use one
    # existing lamp pitch per board and keep away from the flyovers.
    destinations = {809715979:8, 158493317:9, 12528359:9, 442021458:9,
                    442021538:10, 477974098:10, 13787347:11, 279034761:6}
    poles = []
    for e in index['edges']:
        i = e[0]
        line = roads[i]
        if i in raised or line.length<2600 or route.distance(line)>22000:
            continue
        avenue = e[3] in ('Jinnah Avenue','Faisal Avenue')
        if not avenue and e[5] not in ('secondary','tertiary'):
            continue
        for side in ([-1] if e[8] else [-1,1]):
            width = e[6]*50
            edge = width+100*e[11 if side<0 else 12]
            def sample(s):
                p = line.interpolate(s)
                b = line.interpolate(s+40)
                a = math.atan2(b.y-p.y,b.x-p.x)
                def at(d):
                    return round(p.x-side*d*math.sin(a)),round(p.y+side*d*math.cos(a))
                return a,at
            for s in range(1650,int(line.length)-1200,3320):
                for shift in (0,420,-420,820):
                    a,at = sample(s+shift)
                    x,z = at(edge+180)
                    mid = Point(x,z)
                    if z>-1110000 or route.distance(mid)>20000 or any(mid.distance(p)<1450 for p in poles):
                        continue
                    if hits(road,mid,150) or hits(pavement,mid,80) or hits(junction,mid,900):
                        continue
                    sign = destinations.get(e[15],0) if 7000 < s < line.length-4000 else 0
                    span = 1120 if sign else 390 if avenue else 200
                    arm = LineString([(x,z),at(edge+180-span)]).buffer(62 if sign else 40)
                    if hits(keep,arm) or not accept(arm):
                        continue
                    blocks[x//6400,z//6400][2].append([x,z,round(a-side*math.pi/2,6),10.5 if avenue else 8.2,sign])
                    if sign:
                        del destinations[e[15]]
                    counts['sign' if sign else 'lamp']+=1
                    poles.append(mid)
                    break
            for s in range(1250,int(line.length)-1200,310):
                a,at = sample(s)
                x,z = at(edge)
                if z>-1110000 or route.distance(Point(x,z))>18000:
                    continue
                if rng.random() < .17:
                    place('person',*at(width+45),round(a+rng.choice([0,math.pi]),5),33,31)
                if not avenue and rng.random()<.74:
                    tag,u,v = ('car',260,113) if rng.random()<.76 else ('bike',116,55)
                    place(tag,*at(edge+v+34),round(a+(math.pi if side>0 else 0),5),u,v)
                if not avenue:
                    continue
                for d in (edge+260,edge+675,edge+920):
                    x,z = at(d)
                    r = rng.randint(51,90)
                    p = Point(x,z).buffer(r*1.16)
                    if (not grass.query(p,predicate='within').size or hits(keep,p)
                            or hits(road,p,42) or hits(pavement,p,20) or not accept(p)):
                        continue
                    blocks[x//6400,z//6400][4].append([x,z,r])
                    counts['hedge']+=1
                    break

    # The mapped planting rows end short at the slip roads and miss the
    # second row behind the footpath. Keep the sight line across each fork.
    roofs = STRtree([Polygon(town.geom(o)).buffer(0) for o in data['bld']])
    for e in index['edges']:
        if e[3] not in ('Jinnah Avenue','Faisal Avenue') or e[0] in raised:
            continue
        line = roads[e[0]]
        for s in range(2450,int(line.length)-2350,1080):
            p,b = line.interpolate(s),line.interpolate(s+40)
            a = math.atan2(b.y-p.y,b.x-p.x)
            extra = 720 if e[5]=='primary_link' else 1280
            d = e[6]*50+extra+rng.randint(-140,160)
            x,z = round(p.x+d*math.sin(a)),round(p.y-d*math.cos(a))
            mid = Point(x,z)
            if z>-1120000 or route.distance(mid)>12000 or hits(junction,mid,1650):
                continue
            r = rng.randint(240,420)
            circle = mid.buffer(r+8)
            if (hits(keep,circle,30) or hits(road,circle,150) or hits(pavement,circle,65)
                    or hits(roofs,Point(x/100,z/100),r/100+.2) or not accept(circle)):
                continue
            blocks[x//6400,z//6400][1].append([x,z,r,rng.choice([0,0,0,1,2])])
            counts['back row']+=1

    rows = [[i,j,*blocks[i,j]] for i,j in sorted(blocks)]
    print(len(rows),'blocks',counts)
    (ROOT/'blue.json').write_text('[\n'+',\n'.join(json.dumps(o,separators=(',',':')) for o in rows)+'\n]\n')


if __name__=='__main__':
    main()
