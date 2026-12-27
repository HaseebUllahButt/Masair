"""Fit the Faizabad verge to the drawn banks. See docs/ISB-PLACES.md."""
import json
import math
from collections import Counter
from pathlib import Path
from random import Random

from shapely import LineString, Point, Polygon, STRtree

root = Path('public/map/isb')
load = lambda path: json.loads(Path(path).read_bytes())
city = load('shots/city.json')
surface = load('shots/ground.json')
rng = Random(5191348)
cm = lambda p: (p[0]/100, p[1]/100)
ring = lambda pts: [cm(p) for p in pts]
xz = lambda face: Polygon([(x,z) for x,y,z in face])
land = STRtree([xz(t) for t in surface['earth']])
reserved = [xz(t) for t in surface['paved']]
line, back = {}, {}
for i in (8, 9, 10, 11):
    for j in range(-38, -34):
        file = root / f'{i}_{j}.json'
        if not file.exists():
            continue
        c = load(file)
        for edge, start, pts in c['edges']:
            if edge == 1:
                back.update({start+k:cm(p) for k,p in enumerate(pts)})
            if edge == 0:  # way 5191348
                line.update({start+k:cm(p) for k,p in enumerate(pts)})
        for a,*holes in c['asphalt'] + c['walks'] + [p for _,p in c['junctions']]:
            reserved.append(Polygon(ring(a), list(map(ring, holes))))
        reserved.extend(Polygon(ring(p[0])) for p in c['plots'])
        reserved.extend(Point(cm(p)).buffer(2.6) for p in c['poles'])
roads = STRtree(reserved)
ramp = LineString([line[i] for i in range(len(line))])
returning = LineString([back[i] for i in range(len(back))])
assert 510 < ramp.length < 530
drop = load(root/'index.json')['replaceBacks']
# The view from above shows trees on the two sites occupied by filler
# houses in the Pindi plan. These centres match the filter in houses.js.
groves = [(1863.66,-7369.53),(1883.90,-7391.46)]
for (tag, owner), pts in zip(city['owners'], city['spaces']):
    if not any(1780 < x < 2240 and -7520 < z < -6880 for x,z in pts):
        continue
    poly = Polygon(pts)
    x,z = poly.centroid.coords[0]
    # Match the pack-only replacement in town/houses.js.
    if tag == 'back' and any(abs(x-u)<2 and abs(z-v)<2 for u,v in groves):
        continue
    if tag == 'back' and (owner in drop or (str(owner).startswith('wood') and
            1850 < x < 1935 and -7360 < z < -6990)):
        continue
    centre = -7394 + .14*(x-1980) + .3*min(0,x-1950)
    # Leave a margin for walls whose saved position is their first end.
    if tag == 'back' and 1908 < x < 2122 and centre-50 < z < centre+24:
        continue
    reserved.append(poly)
# Leave room for both crossarms and all the wires on the two relocated poles.
power = [(1889.9,-6979.91),(1894.8,-7005.7)]
reserved.append(LineString(power).buffer(1.24))
margins = []
for x,z in power:
    pole = Point(x,z)
    margins.append(pole.distance(roads.geometries[roads.nearest(pole)])-.19)
    reserved.append(pole.buffer(2.32))
for row in load(root/'scenery.json'):
    i,j,_,trees,posts,paths = row[:6]
    if 27 <= i <= 35 and -118 <= j <= -108:
        reserved.extend(Point(cm(t)).buffer(t[2]/100+.05) for t in trees)
        for t in posts:
            p = Point(cm(t))
            if min(ramp.distance(p), returning.distance(p)) < 6:
                margins.append(p.distance(roads.geometries[roads.nearest(p)])-.23)
            reserved.append(p.buffer(3 if t[3]>10 else 1.95))
        for path in paths:
            a,b,c,d = ring(list(zip(path[::2],path[1::2])))
            reserved.append(Polygon([a,b,d,c]))
print(len(margins), 'ramp poles. Smallest gap to road or walk:', round(min(margins),2))
assert min(margins) >= 1.5
clear = STRtree(reserved)
plan = []

def fit(s, offset, kind, radius, param=0, road=ramp):
    a, b = road.interpolate(max(0,s-2)), road.interpolate(s+2)
    dx, dz = b.x-a.x, b.y-a.y
    angle = math.atan2(dx, -dz)
    p = road.interpolate(s)
    u = round(100*(p.x + math.cos(angle)*offset))
    v = round(100*(p.y + math.sin(angle)*offset))
    p = Point(u/100,v/100)
    if len(clear.query(p,'dwithin',distance=radius+.25)):
        return False
    if any((u/100-x)**2+(v/100-z)**2 < (radius+r+.08)**2 for x,z,r in objects_near(p)):
        return False
    for idx in land.query(p, 'intersects'):
        (x,y,z),(x1,y1,z1),(x2,y2,z2) = surface['earth'][idx]
        det = (x1-x)*(z2-z)-(x2-x)*(z1-z)
        if abs(det) < .0001:
            continue
        gx = ((y1-y)*(z2-z)-(y2-y)*(z1-z))/det
        gz = ((x1-x)*(y2-y)-(x2-x)*(y1-y))/det
        if math.hypot(gx,gz) > (.25 if kind<=5 else .53):
            continue
        if kind>=8 and land.geometries[idx].exterior.distance(p) < radius:
            continue
        h = round(1000*(y + gx*(p.x-x) + gz*(p.y-z)))
        if kind < 3:
            data = [round((radius-.2)*100)]
        elif kind in (3,4):
            data = [round(angle,4), param]
        else:
            data = [round(gx*1000),round(gz*1000)]
        # One in five of the broad crowns is a forked kachnar.
        if kind == 0 and u % 5 == 0:
            kind = 10
        plan.append([u,v,h,kind,*data])
        obj = (u/100,v/100,radius)
        grid.setdefault((u//800,v//800),[]).append(obj)
        return True
    return False

grid = {}
def objects_near(p):
    i, j = int(p.x//8), int(p.y//8)
    for m in range(i-2,i+3):
        for n in range(j-2,j+3):
            yield from grid.get((m,n),())

# Green direction signs on the left. The chevrons follow the outside of the bend.
for s,label in [(76,5),(350,6)]:
    assert any(fit(s+ds,d,3,2.05,label) for ds in range(0,45,3) for d in [-5.6,-6.6,-7.6,6])
for s in (54,69,84,390,410,430,450):
    any(fit(s+ds,d,4,.7) for ds in range(5) for d in [3.85,4.5,5.2])

# Open patches on the west. Thicker cover inside the loop.
for x,z in groves:
    p = Point(x,z)
    s = ramp.project(p)
    assert fit(s,math.copysign(p.distance(ramp),x-ramp.interpolate(s).x),0,4.45)
for _ in range(600):
    side = rng.choice([-1,1,1])
    s = rng.uniform(12,509)
    kind = rng.choice([0,0,0,0,1,1,2])
    r = rng.uniform(*[(3.1,5.3),(2.6,4),(2.2,3.2)][kind])
    width = 38 if 170 < s < 385 else (31 if side>0 else 24)
    fit(s,side*rng.uniform(6,width),kind,r+.2)
for _ in range(350):
    fit(rng.uniform(18,512), rng.choice([-1,1])*rng.uniform(4.4,18),5,1.14)
for _ in range(140):
    fit(rng.uniform(8,510),rng.choice([-1,1])*rng.uniform(2.7,5.6),9,.21)
for _ in range(1100):
    fit(rng.uniform(7,515),rng.choice([-1,1])*rng.uniform(2.65,5.9),8,.39)
for _ in range(750):
    s = rng.uniform(8,516)
    offset = rng.choice([-1,1])*rng.uniform(3.4,15)
    for k in range(6):
        fit(s+rng.uniform(-3,3),offset+rng.uniform(-1.5,1.5),6 if abs(offset)<5 else 7,.63)

# On the return ramp the trees form a continuous strip on the north
# side. Keep the short side next to the loop open. Allow for the
# lamps that follow the road. Keep the crowns clear of the arms.
for _ in range(650):
    s = rng.uniform(109,284)
    kind = rng.choice([0,0,0,0,0,1,1,2])
    r = rng.uniform(*[(3.1,5.3),(2.6,4),(2.2,3.2)][kind])
    d = rng.uniform(8.5,40) if rng.random()<.87 else -rng.uniform(7,17)
    if d < 0 and 171 < s < 260:
        continue
    fit(s,-d,kind,r+.2,road=returning)
for _ in range(200):
    fit(rng.uniform(102,285),rng.choice([-1,-1,1])*rng.uniform(5,16),5,1.14,road=returning)
for _ in range(950):
    fit(rng.uniform(100,285),rng.choice([-1,1])*rng.uniform(4.7,12),7,.63,road=returning)
counts = Counter(t[3] for t in plan)
print('Ramp items by kind',sorted(counts.items()))
assert counts[3]==2 and all(counts[k] for k in range(11))
(root/'ramp.json').write_text(json.dumps(plan,separators=(',',':'))+'\n')
