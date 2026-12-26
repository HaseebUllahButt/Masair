"""Fit the Jinnah Avenue busway between the two carriageways. Run with python3 -I."""
import json
import math
from pathlib import Path

ROOT = Path('../.pindi-data/isb')
OUT = Path('public/map/isb')
# East along Jinnah Avenue, then to the south side of its median.
A, B = 8/math.sqrt(89), 5/math.sqrt(89)
def local(x, z):
    return (x+1025)*A-(z+12028)*B, (x+1025)*B+(z+12028)*A

def project(node):
    return local((node['lon']-73.065)*111320*math.cos(math.radians(33.6)), (33.6-node['lat'])*110574)

def lerp(points, s):
    for (a, x), (b, y) in zip(points, points[1:]):
        if a <= s <= b:
            return x+(y-x)*(s-a)/(b-a)
    return points[0 if s < points[0][0] else -1][1]

def stations():
    nodes, ways = {}, {}
    for path in sorted(ROOT.glob('map-*.json')):
        for e in json.loads(path.read_bytes()):
            if e['type'] == 'node':
                nodes[e['id']] = project(e)
            elif e['type'] == 'way':
                ways[e['id']] = e['nodes']
    stops = []
    for key, name, urdu in [
        (707559479, 'PIMS', 'پمز'), (707559477, 'Stock Exchange', 'اسٹاک ایکسچینج'),
        (707559476, '7th Avenue', 'سیونتھ ایونیو'), (707559475, 'Shaheed-e-Millat', 'شہید ملت'),
        (707559471, 'Parade Ground', 'پریڈ گراؤنڈ')]:
        p = [nodes[i] for i in ways[key]]
        def bounds(axis):
            v = [pt[axis] for pt in p]
            return min(v), max(v)
        a,b = bounds(0)
        stops.append(dict(id=key, name=name, urdu=urdu, s=round((a+b)/2,2),
                          side=min(-5.68,round(sum(bounds(1))/2,2)), length=round(b-a)-2))
    return stops

# Both halves of the busway, including the bridges. OSM uses a single
# two-way line at Faisal Avenue and at the east end.
ways = {e['id']: sorted(map(project, e['geometry'])) for e in json.loads((ROOT/'green.json').read_bytes())['elements']
        if e.get('tags',{}).get('highway') == 'busway'}
stops = stations()
# Match deck levels at the two crossings. Level landings for low-floor buses.
grade = [(-1040,53),(-690,55),(-540,55),(-310,64.16),(359,64.16),
         (410,61),(528,56.25),(656,56.25),(990,55.85),(1270,57.2),
         (1600,61.4),(1730,64.1),(1872,73.15),(1974,73.15),(2070,68.65),
         (2580,71.5),(2710,71.5),(3100,74.42),(3260,74.23),(3400,74.23),
         (3510,75),(3650,68.5),(3740,68.5)]
def cross(s):
    # Centre and half the distance between buses. Leave 3.5 m per lane.
    if s < 400:
        d = lerp([(-800,-6),(-480,-6),(-320,-4),(300,-5),(400,-5.45)],s)
    elif s > 3500:
        d = lerp([(3500,-5.45),(3590,-4.6)],s)
    else:
        east, west = (993894334,707559517) if s<1878 else (993894339,707559516) if s<1962 else (993894338,707559470)
        d = max(-7.5,min(-5.45,(lerp(ways[east],s)+lerp(ways[west],s))/2))
    lane = 1.95
    for p in stops:
        t = max(0,min(1,(abs(s-p['s'])-p['length']/2-14)/70))
        if t < 1:
            # Keep the whole boarding edge straight. Blend back to the OSM line.
            t = t*t*(3-2*t)
            d = p['side']*(1-t)+d*t
            lane = 4.15*(1-t)+lane*t
    return round(d,3),round(lane,3)

start, end, step = -1040, 3740, 10
track = [[round(lerp(grade,s),3),*cross(s)] for s in range(start,end+1,step)]
data = dict(origin=[-1025,-12028],axis=[A,-B],start=start,step=step,track=track,stops=stops)

def clearance():
    ix = json.loads((OUT/'index.json').read_bytes())
    errors = {}
    for cell in ix['cells']:
        for edge,_,pts in json.loads((OUT/(cell+'.json')).read_bytes())['edges']:
            e = ix['edges'][edge]
            for x,z,y in pts:
                s,d = local(x/100,z/100)
                if s < start or s > end or abs(d)>30: continue
                height,mid,lane = track[round((s-start)/step)]
                if abs(d-mid) < lane+1.95+e[6]/2 and height-y/100 < 5.8:
                    errors.setdefault(e[-1], (edge, round(s),round(d,2),mid,lane))
    assert not errors, errors
    assert max(abs(a[0]-b[0])/step for a,b in zip(track,track[1:])) < .066
    print(len(stops),'stations,',len(track),'sections, road clearance passed')
clearance()
(OUT/'red.json').write_text(json.dumps(data,ensure_ascii=False,separators=(',',':'))+'\n')
