"""Build the 7th Avenue scenery after the other three passes. Distances in cm."""
import json
import math
import subprocess
import sys
from collections import Counter, defaultdict
from random import Random

from shapely import LineString, Point, Polygon, STRtree
from shapely.affinity import scale

from avenues import boundaries, SPACE, verify
from blue import box, busway
from fill import CAMPUS, context, reserves, source, town
from scenery import ROOT, fit, plants


def home(h):
    x,z,a,w,d = h[:5]
    return box(x+math.sin(a)*d/2,z-math.cos(a)*d/2,a,w/2,d/2)


def earlier():
    """Protect the original block edges where the new roads meet the old ones."""
    for name in ['scenery','blue']:
        for i,j,homes,trees,posts,paths,*more in json.loads((ROOT/(name+'.json')).read_text()):
            if i < -4 or j > -153:
                continue
            yield from map(home,homes)
            for x,z,r,*_ in trees:
                yield Point(x,z).buffer(r+10)
            for x,z,a,h,sign in posts:
                span = 1150 if sign else 390
                yield LineString([(x,z),(x+span*math.cos(a),z+span*math.sin(a))]).buffer(65)
            for v in paths:
                yield Polygon([v[:2],v[2:4],v[6:],v[4:6]]).buffer(20)
            if more:
                for x,z,r in more[0]:
                    yield Point(x,z).buffer(r+15)
            if len(more)>1:
                for kind,x,z,a in more[1]:
                    yield box(x,z,a,*SPACE.get(kind,(340,240)))


def main():
    index = json.loads((ROOT/'index.json').read_text())
    cells = {k:json.loads((ROOT/(k+'.json')).read_text()) for k in sorted(index['cells'])}
    runs = defaultdict(dict)
    for cell in cells.values():
        for edge,start,line in cell['edges']:
            runs[edge].update((start+i,p[:2]) for i,p in enumerate(line))
    roads = {e:LineString([p for _,p in sorted(run.items())]) for e,run in runs.items()}
    # During a staged opening, read gates from the build with LOOP enabled.
    gates_tool = sys.argv[1] if len(sys.argv) > 1 else 'tools/map/isb/avenue-gates.mjs'
    plan = json.loads(subprocess.check_output(['node',gates_tool]))
    print(len(plan['gates']),'barrier rows')
    gates = STRtree([LineString([(x*100,z*100) for x,z in p]) for p in plan['gates']])
    # Use edge numbers. A road can continue beyond a barrier under the same way number.
    ways = set(index['loopWays']) | {1164110045,159355760,159355781,21059195,708187008,
        159728119,730464132,564700121,697522946,804323422,23865952,709363741,477974103,159355778,1536189515}
    route = [index['edges'][i] for i in plan['open'] if index['edges'][i][15] in ways]
    assert any(e[15] in index['loopWays'] for e in route), 'Build with the loop open'
    corridor = STRtree([roads[e[0]] for e in route])
    cuts = {i for i,h,k in index['structures'] if h or k=='approach'}
    data = source.data()
    masks = list(reserves())
    context(data,STRtree([scale(l,.01,.01,origin=(0,0)) for l in roads.values()]),masks)
    fixed = list(earlier())+[busway()]
    fixed.extend(scale(p,100,100,origin=(0,0)) for p in masks if p.bounds[2]>-200 and p.bounds[1]<-9850)
    # Reserve the full turn and both merge triangles. Keep all cut ends clear.
    fixed.extend(Point(x*100,z*100).buffer(r*100) for x,z,r in [
        (1645,-13546,20),(1565,-11503,45),(420,-12917,45)])
    for i in cuts:
        fixed.extend(Point(roads[i].coords[k]).buffer(1800) for k in (0,-1))
    plots,walks,asphalt,corners = [],[],[],[]
    for cell in cells.values():
        walks.extend(Polygon(r[0],r[1:]) for r in cell['walks'])
        asphalt.extend(Polygon(r[0],r[1:]) for r in cell['asphalt'])
        corners.extend(Polygon(r[0],r[1:]) for _,r in cell['junctions'])
        plots.extend(Polygon(p[0]) for p in cell['plots'])
        fixed.extend(Point(*p[:2]).buffer(255) for p in cell['poles'])
        fixed.extend(LineString(p).buffer(200) for p in cell['wires'])
    road,walk,corner,keep = map(STRtree,(asphalt+corners,walks,corners,fixed))
    grid = defaultdict(list)
    counts = Counter()
    blocks = defaultdict(lambda:[[],[],[],[],[],[]])
    def hits(tree,p,d):
        return tree.query(p,predicate='dwithin',distance=d).size

    def add(shape,slot,part,tag,arm=None):
        # Measure the base against pavement. Check the full lamp arm against everything else.
        if hits(road,shape,125) or hits(walk,shape,310) or hits(corner,shape,1150):
            return False
        p = shape if arm is None else arm
        if hits(gates,p,1260) or hits(keep,p,25):
            return False
        x,z = shape.centroid.coords[0]
        i,j = int(x//5000),int(z//5000)
        if any(p.distance(q)<30 for a in range(i-2,i+3) for b in range(j-2,j+3) for q in grid[a,b]):
            return False
        grid[i,j].append(p)
        blocks[int(x//6400),int(z//6400)][slot].append(part)
        counts[tag]+=1
        return True

    for cell in cells.values():
        for p in cell['plots']:
            lot = Polygon(p[0])
            if hits(corridor,lot,15800):
                h = fit(p,roads)
                if h and lot.contains_properly(home(h)):
                    add(home(h),0,h+[4],h[5])
    keep = STRtree(fixed+plots)
    sites = {o['id'] for o in data['poi'] if o['type']=='way' and
             (o['tags'].get('amenity') in CAMPUS or o['tags'].get('landuse') in CAMPUS)}
    boundaries(data,sites,corridor,0,lambda x,z,a:
               add(box(x,z,a,*SPACE['wall']),5,['wall',x,z,round(a,5)],'wall'))
    lamps = []
    for e in route:
        line = roads[e[0]]
        if e[0] in cuts:
            continue
        for s in range(1900,int(line.length)-1300,3550):
            for shift in [0,470,-470,850]:
                if s+shift>=line.length-150:
                    continue
                m,b = line.interpolate(s+shift),line.interpolate(s+shift+70)
                a = round(math.atan2(b.y-m.y,b.x-m.x)+math.pi/2,6)
                v = complex(math.cos(a),math.sin(a))
                p = complex(m.x,m.y)-v*(e[6]*50+100*e[11]+420)
                x,z = round(p.real),round(p.imag)
                if any(abs(p-l)<1850 for l in lamps):
                    continue
                arm = LineString([(x,z),(x+390*v.real,z+390*v.imag)]).buffer(56)
                if add(Point(x,z).buffer(52),2,[x,z,a,10.5,0],'lamp',arm):
                    lamps.append(p)
                    break
    for name,cell in cells.items():
        rng = Random('loop/'+name)
        for area in cell['areas']:
            if not hits(corridor,Polygon(area[1][0]),15000):
                continue
            for t in plants(area,rng):
                x,z,r,_ = t
                if hits(corridor,Point(x,z),15000):
                    add(Point(x,z).buffer(r+8),1,t,'tree')
    # Fazlul Huq Road has no mapped green polygons between the lamps
    # and the first garden walls. Leave every side lane and drive open.
    rng = Random('Fazlul Huq verge')
    for e in route:
        if e[15] not in (21059195,564700121) or e[0] in cuts:
            continue
        line = roads[e[0]]
        s = rng.randint(900,1700)
        while s < line.length-800:
            m,b = line.interpolate(s),line.interpolate(s+60)
            right = complex(m.y-b.y,b.x-m.x)
            right /= abs(right)
            edge = e[6]*50 + 100*e[11]
            for depth in (920,1580,2410):
                r = rng.randint(295,415)
                p = complex(m.x,m.y)-right*(edge+depth+rng.randint(-95,95))
                x,z = round(p.real),round(p.imag)
                t = [x,z,r,rng.choice([0,0,0,0,1,2])]
                if add(Point(x,z).buffer(r+8),1,t,'verge'):
                    break
            s += rng.randint(890,1490)
    verify(blocks,box,road,gates,[])
    print(len(blocks),'loop blocks',counts)
    rows = [[i,j,*blocks[i,j]] for i,j in sorted(blocks)]
    (ROOT/'loop-side.json').write_text('[\n'+',\n'.join(json.dumps(r,separators=(',',':')) for r in rows)+'\n]\n')


if __name__=='__main__':
    main()
