"""Check the saved map, including the join. Draw a CPU preview outside the game."""
import collections, gzip, json, math
from pathlib import Path
import numpy as np
import shapely as sh
from shapely import Polygon, LineString
from PIL import Image, ImageDraw

root = Path('../.pindi-data/lake')
out = root/'out'
live = Path('public/map')
def read(p):
    return json.loads(p.read_text())

def terrain(path):
    t = read(path/'terrain.json')
    grid = np.fromfile(path/'terrain.bin','<f4').reshape(t['nz'],t['nx'])
    assert np.isfinite(grid).all() and t['step']==16
    return grid,t

grid,t = terrain(out)
base,b = terrain(live)
cols = b['nx']-(t['x0']-b['x0'])//16
rows = t['nz']-(b['z0']-t['z0'])//16
assert np.array_equal(grid[-rows:,:cols],base[:rows,-cols:])
index = read(out/'index.json')
keys = set(index['chunks'])
assert len(keys)==len(index['chunks']) and keys=={f.stem for f in (out/'chunks').iterdir()}
assert math.isfinite(index['start']['heading'])
def key(x,z):
    return f'{math.floor(x/256)}_{math.floor(z/256)}'

old = {l['dir']:l['pts'] for l in read(live/'route.json')['lines']}
lines = read(out/'route.json')['lines']
assert len(lines)==2
paths, widths, heights = [], [], {}
def road(pts,width):
    for x,y,z,*_ in pts:
        assert abs(heights.setdefault((x,z),y)-y)<.05
    a = np.array([p[:3] for p in pts])
    delta = np.diff(a,axis=0)
    d = np.hypot(delta[:,0],delta[:,2])
    assert (np.abs(delta[:,1])<.061*d).all()
    paths.append(LineString(a[:,::2]))
    widths.append(width/2)
    return delta,d

for l in lines:
    sign = 1 if l['dir']=='north' else -1
    pts = l['pts'][::sign]
    prev,start = old[l['dir']][::sign][-2:]
    assert pts[0]==start and pts[1][3:]==start[3:]
    assert all(key(x,z) in keys for x,y,z,*_ in pts)
    delta,d = road(pts,10.2)
    assert np.allclose(delta[0],1.5*(np.array(start[:3])-prev[:3]))
    angle = np.unwrap(np.arctan2(delta[:,0],-delta[:,2]))
    kink = max(abs(np.diff(angle)))
    print(l['dir'],round(d.sum()),'m',round(max(abs(delta[:,1])/d)*100,2),'%',round(math.degrees(kink),2),'deg')
    assert 9500<d.sum()<12000 and d.min()>1 and d.max()<5 and kink<.21
assert paths[0].distance(paths[1])>10.2

# Draw north up, with the higher ground shaded darker.
im = Image.fromarray(np.uint8(np.clip(235-grid*.42,100,240))).convert('RGB').resize((1122,1378))
draw = ImageDraw.Draw(im)
def xy(p):
    return ((p[0]-t['x0'])/8,(p[-1]-t['z0'])/8)

buildings, water = [], []
counts = collections.Counter()
stops = read(out/'lookouts.json')
for k in keys:
    data = read(out/'chunks'/f'{k}.json')
    for r in data['roads']:
        road(r['pts'],r['width'])
        assert key(*paths[-1].centroid.coords[0])==k
    for entry in data['areas']+data['buildings']:
        poly = Polygon(entry['poly'])
        assert poly.is_valid and not poly.exterior.is_ccw and key(*poly.centroid.coords[0])==k
        kind = entry.get('kind','building')
        counts[kind] += 1
        if kind=='building':
            assert entry['levels']>0 and 0<=entry['front']<len(entry['poly'])
            buildings.append(poly)
        if kind=='water': water.append(poly)
        draw.polygon(list(map(xy,entry['poly'])),fill={'water':'#57a4ce','building':'#99614d','park':'#91be70','parking':'#aa9987','dam':'orange'}.get(kind,'#578352'))
    for p in data['points']:
        assert key(p['x'],p['z'])==k
        assert any(all(s[i]==v for i,v in p.items()) for s in stops)
tree = sh.STRtree(paths)
for p in buildings:
    assert all(p.distance(paths[i])>=widths[i] for i in tree.query(p,predicate='dwithin',distance=max(widths)))
for i in reversed(range(len(paths))):
    draw.line(list(map(xy,paths[i].coords)),fill='#b92713' if i<2 else '#68605c',width=2 if i<2 else 1)
for s in stops:
    x,z,a = s['x'],s['z'],s['heading']
    ray = LineString([(x,z),(x+1500*math.sin(a),z-1500*math.cos(a))])
    assert ray.intersection(sh.union_all(water)).length>1000
    # Sample the sight line from eye level. Only count water above the
    # running horizon. This checks terrain, not trees or buildings.
    d = np.arange(10,1500,10)
    u,v = x+np.sin(a)*d,z-np.cos(a)*d
    h = grid[np.rint((v-t['z0'])/16).astype(int),np.rint((u-t['x0'])/16).astype(int)]
    slopes = (h-s['y']-1.6)/d
    wet = sh.contains_xy(sh.union_all(water),u,v)
    visible = 10*int((wet & (slopes>=np.maximum.accumulate(slopes))).sum())
    assert visible>900
    print(s['name'],visible,'m visible over water')
    draw.line(list(map(xy,ray.coords)),fill='gold',width=3)
    u,v = xy((x,z))
    draw.ellipse((u-5,v-5,u+5,v+5),fill='black')
    draw.text((u+10,v),s['name'],fill='black')
im.resize((785,965)).save(root/'preview.png')
files = [p for p in out.rglob('*') if p.is_file()]
size = sum(p.stat().st_size for p in files)
print(len(paths)-2,'roads',len(keys),'chunks',counts)
print(size,'bytes',sum(len(gzip.compress(p.read_bytes(),6)) for p in files),'gzip')
assert size<6000000
