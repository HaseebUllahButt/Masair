"""Build a stand-alone pair of extensions. See docs/LAKE.md."""
import collections, heapq, json, math
from pathlib import Path
import numpy as np
import shapely as sh
from shapely import Point, LineString, Polygon
from PIL import Image

root = Path('../.pindi-data/lake')
out = root/'out'
live = Path('public/map')
(out/'chunks').mkdir(exist_ok=True, parents=True)
for path in (out/'chunks').glob('*_*.json'):
    path.unlink()

def read(p):
    return json.loads(p.read_text())

def save(path, data):
    (out/(path+'.json')).write_text(json.dumps(data, ensure_ascii=False, allow_nan=False, separators=(',',':')))

scale = 111320 * math.cos(math.radians(33.6))
nodes, ways = {}, {}
for f in sorted(root.glob('map-*.json')):
    for e in read(f)['elements']:
        if e['type']=='node':
            nodes[e['id']] = ((e['lon']-73.065)*scale, (33.6-e['lat'])*110574)
        if e['type']=='way':
            ways[e['id']] = e['nodes'], e.get('tags',{})

def geom(k):
    return [nodes[i] for i in ways[k][0]]

def smooth(a, sigma, axis=0):
    r = int(sigma*4)
    w = np.exp(-.5*(np.arange(-r,r+1)/sigma)**2)
    return np.apply_along_axis(lambda b:np.convolve(np.pad(b,r,mode='edge'),w/w.sum(),'valid'),axis,a)

def sample(h, x, z):
    assert x.min()>=0 and z.min()>=0 and x.max()<h.shape[1] and z.max()<h.shape[0]
    i,j = x.astype(int),z.astype(int)
    u,v = x-i,z-j
    return (1-v)*((1-u)*h[j,i]+u*h[j,i+1])+v*((1-u)*h[j+1,i]+u*h[j+1,i+1])

lake = Polygon(geom(7921314)).buffer(0)
x0,z0,x1,z1 = 1536,-18432,10496,-7424
def terrain():
    dem = np.empty((7*256,9*256))
    for x in range(9):
        for y in range(7):
            tile = Image.open(root/'dem'/f'{11517+x}_{6557+y}.png')
            dem[y*256:(y+1)*256,x*256:(x+1)*256] = np.array(tile)[:,:,:3]@[256.,1.,1/256]-33268
    X,Z = np.meshgrid(np.arange(x0,x1+1,16),np.arange(z0,z1+1,16))
    lon,lat = X/scale+73.065,np.radians(33.6-Z/110574)
    h = sample(dem,((lon/360+.5)*16384-11517)*256-.5,
               ((1-np.arcsinh(np.tan(lat))/np.pi)*8192-6557)*256-.5)
    wet = sh.contains_xy(lake,X,Z)
    level = float(np.median(h[wet]))
    print('reservoir',level)
    h[wet] = level
    h = smooth(smooth(h,9),9,1)
    # Ease the banks into the flat reservoir over several grid samples.
    h += (level-h)*np.minimum(1,2*smooth(smooth(wet.astype(float),3),3,1))
    h[wet] = level
    old = read(live/'terrain.json')
    base = np.fromfile(live/'terrain.bin','<f4').reshape(old['nz'],old['nx'])
    cols = old['nx']-(x0-old['x0'])//16
    rows = (z1-old['z0'])//16+1
    # Keep shared samples exact and fade the old edge correction over 128 m.
    delta = base[:rows,-cols:]-h[-rows:,:cols]
    h[-rows-8:,:cols+8] += np.pad(delta,((8,0),(0,8)),mode='edge')*np.clip(
        1-np.hypot(np.maximum(0,8-np.arange(rows+8))[:,None],np.maximum(0,np.arange(cols+8)-cols+1))/8,0,1)
    save('terrain',dict(x0=x0,z0=z0,step=16,nx=h.shape[1],nz=h.shape[0]))
    h.astype('<f4').tofile(out/'terrain.bin')
    def ground(p):
        x,z = np.array(p).T
        return sample(h,(x-x0)/16,(z-z0)/16)
    return ground

ground = terrain()
north = [1218312642,23643060,1575818304,1575818303,8891865,1164157451,844101754,1164157450,1490875867,558917866]
south = [853511411,1490875868,1490875837,328914780,1127591551,1127591549,1127591550,270655661]
old = {l['dir']:l['pts'] for l in read(live/'route.json')['lines']}

def route(keys, direction):
    # Work outwards from the seam in both directions.
    sign = 1 if direction=='north' else -1
    prev,start = old[direction][::sign][-2:]
    anchor = np.array(start[:3:2])
    tangent = anchor-prev[:3:2]
    points, spans = [], []
    for k in keys[::sign]:
        g = geom(k)[::sign]
        if k==328914780:
            g = g[g.index(nodes[242097711]):]
        if points: assert points[-1]==g[0],k
        spans.append((len(points),len(points)+len(g)-1,k))
        points.extend(g)
    s = np.r_[0,np.cumsum(np.linalg.norm(np.diff(points,axis=0),axis=1))]
    s += math.dist(anchor,points[0])
    d = np.linspace(0,s[-1],round(s[-1]/4)+1)
    a = smooth(np.stack([np.interp(d,s,c) for c in np.array(points).T],axis=1),2.25)
    a[-1] = points[-1]
    a[-10:] = np.stack([np.interp(d[-10:],s,c) for c in np.array(points).T],axis=1)
    blend = np.clip((d-5)/55,0,1)[:,None]
    a += (anchor+d[:,None]*tangent/np.linalg.norm(tangent)-a)*(1-blend)**2*(1+2*blend)
    lift = np.zeros_like(d)
    for i,j,k in spans:
        if k==1218312642: continue
        layer = int(ways[k][1].get('layer',0))
        r = np.maximum(0,np.maximum(s[i]-d,d-s[j]))
        lift += layer*3*(1+np.cos(np.pi*np.minimum(1,r/210)))
    # Mirror the short crossing on the untagged return lane. A U-turn links the ramps.
    if direction=="south":
        span = [LineString(a).project(Point(p)) for p in geom(1575818304)]
        r = np.maximum(0,np.maximum(min(span)-d,d-max(span)))
        lift += 3*(1+np.cos(np.pi*np.minimum(1,r/210)))
    lift += (start[1]-ground([anchor])[0])*np.maximum(0,1-(d/260)**2)**2
    # Both ends at Bhara Kahu meet the next bridge.
    lift += 3*(1+np.cos(np.pi*np.minimum(1,(d[-1]-d)/210)))
    h = ground(a)+lift
    steps = np.linalg.norm(np.diff(a,axis=0),axis=1)
    for order in [range(len(a)-2,0,-1),range(1,len(a))]:
        for i in order:
            j = i-order.step
            bound = steps[min(i,j)]*.052
            h[i] = np.clip(h[i],h[j]-bound,h[j]+bound)
    y = smooth(h,2)
    pts = [[round(float(x),2),round(float(v),2),round(float(z),2),10.2,3,
            'bridge' if b>.1 else 'underpass' if b<-.1 else 'road'] for (x,z),v,b in zip(a,y,lift)]
    pts[0] = start
    pts[1][:3] = [round(q+1.5*(q-p),3) for p,q in zip(prev[:3],start)]
    pts[2][:3] = [round(q+3.25*(q-p),4) for p,q in zip(prev[:3],start)]
    return dict(id=direction,name='Murree Road / N-75',dir=direction,pts=pts[::sign])

lines = [route(north,'north'),route(south,'south')]
axes = [LineString([p[:3:2] for p in l['pts']]) for l in lines]
for line,other in zip(lines,axes[::-1]):
    gaps = sh.distance(other,sh.points([p[:3:2] for p in line['pts']]))
    print(line['dir'],gaps.min(),gaps.mean(),axes[lines.index(line)].length)
    for p,w in zip(line['pts'],smooth(np.clip(gaps-1,7,10.2),4)):
        p[3:5] = [round(float(w),1),2 if w<8.7 else 3]
save('route',dict(lines=lines))

chunks = collections.defaultdict(lambda: dict(roads=[],buildings=[],areas=[],points=[]))
def chunk(x,z):
    return chunks[f'{math.floor(x/256)}_{math.floor(z/256)}']

def name(t):
    return t.get('name:en') or t.get('name','')

def ring(p):
    return [list(q) for q in sh.orient_polygons(p,exterior_cw=True).exterior.coords[:-1]]

for l in lines:
    for x,y,z,*_ in l['pts']:
        chunk(x,z)
stops = []
for k,label,deg in [(5360938859,'Lake View Park pier',210),(9689868249,'Lake View and access',350)]:
    x,z = nodes[k]
    point = dict(kind='lookout',name=label,x=round(x,2),y=round(float(ground([[x,z]])[0]),2),z=round(z,2))
    chunk(x,z)['points'].append(point)
    stops.append(dict(**point,heading=math.radians(deg),osmNode=k))
save('lookouts',stops)

# Include approaches on both banks, including the separate Jinnah Road stop.
corridor = sh.union_all([a.buffer(400) for a in axes]+[sh.box(4100,-10450,6320,-9440),lake.buffer(320),Polygon(geom(264603396)),LineString(geom(706503647)).buffer(60)])
corridor = corridor.intersection(sh.box(x0+20,z0+20,x1-20,z1-20))
sh.prepare(corridor)
def pieces(geometry,kind):
    if geometry.is_empty: return
    if geometry.geom_type==kind:
        yield geometry
    elif hasattr(geometry,'geoms'):
        for part in geometry.geoms:
            yield from pieces(part,kind)

# Route nodes pin joining ramp elevations. Propagate grade limits across
# connected streets before splitting, so junctions have one shared height.
pins = {}
def key(p):
    return tuple(round(v,2) for v in p)
for axis,line,ids in zip(axes,lines,[north,south]):
    ys = [p[1] for p in line['pts']]
    ds = np.r_[0,np.cumsum(np.linalg.norm(np.diff(axis.coords,axis=0),axis=1))]
    for k in ids:
        for p in geom(k):
            if k==328914780 and p[1]>nodes[242097711][1]: continue
            pins[key(p)] = float(np.interp(axis.project(Point(p)),ds,ys))

graph = collections.defaultdict(dict)
roads, offsets = [], {}
for k,(ids,t) in sorted(ways.items()):
    c = t.get('highway')
    if not c or c in ('steps','footway','path','cycleway','pedestrian','construction','proposed','platform','bridleway'): continue
    if k in north+south+[1218312643,1218312645] and k!=328914780: continue
    g = geom(k)
    if k==328914780: g = g[g.index(nodes[242097711]):]
    if t.get('oneway')=='-1': g.reverse()
    street = LineString(g)
    if not corridor.intersects(street): continue
    one = t.get('oneway') in ('yes','1','-1') or t.get('junction')=='roundabout'
    lanes = max(1,int(t['lanes'])) if t.get('lanes','').isdigit() else (1 if one or c=='service' else 2)
    width = {'service':3.5,'residential':4.8,'unclassified':5}.get(c,max(4,lanes*3.25))
    offset = 6 if 'bridge' in t and t['bridge']!='no' else -6 if t.get('tunnel')=='yes' else 0
    kind = 'bridge' if offset>0 else 'underpass' if offset<0 else 'road'
    count = 0
    for line in pieces(street.intersection(corridor),'LineString'):
        pts = []
        for q in sh.segmentize(line,24).coords:
            p = key(q)
            if pts:
                a = pts[-1]
                dist = math.dist(a,p)
                if dist<.2: continue
                graph[p][a] = graph[a][p] = .052*dist
            pts.append(p)
            if offset: offsets[p] = offset
        for i in range(0,len(pts)-1,10):
            path = pts[i:i+11]
            roads.append(({'id':f'lake-{k}-{count}','class':c,'name':name(t),'width':width,
                          'lanes':lanes,'oneway':one,'kind':kind},path))
            count += 1

def envelope(seeds):
    heights = dict(seeds)
    heap = [(y,p) for p,y in heights.items()]
    heapq.heapify(heap)
    while heap:
        h,p = heapq.heappop(heap)
        if h>heights[p]: continue
        for q,cost in graph[p].items():
            if h+cost<heights.get(q,math.inf):
                heights[q] = h+cost
                heapq.heappush(heap,(h+cost,q))
    return heights

base = {p:float(y) for p,y in zip(graph,ground(list(graph)))}
fixed = {p:y+offsets[p] for p,y in base.items() if p in offsets}
# Street offsets are estimates. Route joins take priority over them.
fixed.update({p:y for p,y in pins.items() if p in graph})
upper = envelope({p:y for p,y in pins.items() if p in graph})
floor = envelope({p:-y for p,y in pins.items() if p in graph})
fixed = {p:min(upper.get(p,math.inf),max(y,-floor.get(p,math.inf))) for p,y in fixed.items()}
lower = envelope({p:-y for p,y in fixed.items()})
heights = envelope({p:max(-lower.get(p,math.inf),fixed.get(p,y)) for p,y in base.items()})
assert max(abs(heights[p]-pins[p]) for p in pins if p in heights)<.01
streets, widths = list(axes), [5.1,5.1]
for obj,path in roads:
    street = LineString(path)
    obj['pts'] = [[x,round(heights[x,z],4),z] for x,z in path]
    chunk(*street.centroid.coords[0])['roads'].append(obj)
    streets.append(street)
    widths.append(obj['width']/2)
tree = sh.STRtree(streets)
for k,(ids,t) in sorted(ways.items()):
    if len(ids)<4 or ids[0]!=ids[-1]: continue
    poly = Polygon(geom(k))
    if not corridor.intersects(poly): continue
    if t.get('building','no')!='no':
        if not corridor.covers(poly.centroid):continue
        p = sh.set_precision(poly.buffer(0),.01)
        if p.geom_type!='Polygon' or p.area<8:continue
        p = Polygon(p.exterior)
        if not p.is_valid or any(p.distance(streets[i])<widths[i]+.1 for i in tree.query(p,predicate='dwithin',distance=max(widths)+.1)):continue
        pts = ring(p)
        edges = [LineString([v,pts[(i+1)%len(pts)]]) for i,v in enumerate(pts)]
        front = min(range(len(pts)),key=lambda i:edges[i].centroid.distance(streets[tree.nearest(edges[i].centroid)]))
        levels = max(1,int(t['building:levels'])) if t.get('building:levels','').isdigit() else 2
        x,z = p.centroid.coords[0]
        chunk(x,z)['buildings'].append(dict(id=k,poly=pts,base=round(float(ground([[x,z]])[0]),2),
            levels=levels,h=3.5*levels,use=t['building'],name=name(t),source='osm',front=front,
            dist=round(min(a.distance(p) for a in axes)),shops=[]))
        continue
    kind = t.get('natural') or t.get('leisure') or t.get('landuse') or t.get('amenity') or t.get('waterway')
    if kind not in ('water','forest','wood','park','grass','grassland','scrub','garden','parking','dam','meadow','nature_reserve'): continue
    area = poly.buffer(0).intersection(corridor)
    if kind!='water': area = area.difference(lake)
    # Split large areas at tile boundaries, keeping islands unfilled.
    if area.is_empty:continue
    l,b,r,u = area.bounds
    for i in range(math.floor(l/256),math.ceil(r/256)):
        for j in range(math.floor(b/256),math.ceil(u/256)):
            tile = area.intersection(sh.box(i*256,j*256,i*256+256,j*256+256))
            for piece in pieces(sh.set_precision(tile,.01),'Polygon'):
                if piece.area<2: continue
                parts = sh.get_parts(sh.constrained_delaunay_triangles(piece)) if piece.interiors else [piece]
                for part in parts:
                    chunk(*part.centroid.coords[0])['areas'].append(dict(kind=kind,name=name(t),poly=ring(part)))
for k,data in chunks.items():
    save('chunks/'+k,data)
x,y,z = lines[0]['pts'][0][:3]
u,_,v = lines[0]['pts'][1][:3]
save('index',dict(version=1,chunkSize=256,chunks=sorted(chunks),bounds=dict(minX=x0,minZ=z0,maxX=x1,maxZ=z1),
                  start=dict(x=x,y=y,z=z,heading=math.atan2(u-x,z-v))))
