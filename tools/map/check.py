import json,math
from pathlib import Path
from shapely import LineString,Polygon,STRtree,Point
root=Path('public/map')
def load(path):
    return json.loads((root/(path+'.json')).read_text())
def line(pts):
    return LineString([(x,z) for x,y,z,*_ in pts])
roads=[]
buildings=[]
for key in load('index')['chunks']:
    chunk=load('chunks/'+key)
    roads.extend(chunk['roads'])
    for b in chunk['buildings']+chunk['areas']:
        poly=Polygon(b['poly'])
        assert poly.is_valid and not poly.exterior.is_ccw and poly.area>0,b
        if 'levels' in b:
            assert 0<=b['front']<len(b['poly']) and b['levels']>0,b
            buildings.append(poly)
for item in load('route')['lines']:
    for a,b in zip(item['pts'],item['pts'][1:]):
        roads.append(dict(id=item['id'],width=max(a[3],b[3]),pts=[a,b]))
paths=[line(r['pts']) for r in roads]
tree=STRtree(paths)
track=load('metro')['track']
metro=line(track)
for b in buildings:
    assert b.distance(metro)>3.9,b
    for i in tree.query(b,predicate='dwithin',distance=11):
        assert b.distance(paths[i])>=roads[i]['width']/2,b
tree2=STRtree(buildings)
for b in buildings:
    assert len(tree2.query(b,predicate='intersects'))==1,b
for x,y,z in track:
    p=Point(x,z)
    for i in tree.query(p,predicate='dwithin',distance=15):
        r=roads[i]
        if paths[i].distance(p)<5+r['width']/2:
            q=min(r['pts'],key=lambda a:math.hypot(a[0]-x,a[2]-z))
            assert y-q[1]>6,(p,r['id'],q)
print(len(buildings),'clear buildings,',len(roads),'roads and parts')
