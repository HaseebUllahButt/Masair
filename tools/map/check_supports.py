"""Independent plan check for the reserved stair flights and bridge foundations."""
from pathlib import Path
import json
from shapely import Polygon,LineString,STRtree
root=Path('public/map')
def load(key):
    return json.loads((root/f'{key}.json').read_text())
m=load('metro')
assert all(m['access']) and len(m['access'])==len(m['stations'])
assert all(len(s) in (2,3) for s in m['supports'])
items=[]
for key in load('index')['chunks']:
    c=load('chunks/'+key)
    items.extend((b['id'],Polygon(b['poly'])) for b in c['buildings'])
    for r in c['roads']:
        items.append((r['id'],LineString([(x,z) for x,y,z in r['pts']]).buffer(r['width']/2)))
for route in load('route')['lines']:
    for p,q in zip(route['pts'],route['pts'][1:]):
        items.append((route['dir'],LineString([(p[0],p[2]),(q[0],q[2])]).buffer(max(p[3],q[3])/2)))
grid=STRtree([p for _,p in items])
zones=[Polygon(z['poly']) for z in m['zones'] if z['kind'] in ('pier','stairs')]
bases=STRtree(zones)
assert len(zones)==sum(len(s)-1 for s in m['supports'])+sum(map(len,m['access']))
for p in zones:
    assert p.is_valid and p.area>0,p
    assert len(bases.query(p,predicate='intersects'))==1,p
    for i in grid.query(p,predicate='intersects'):
        raise ValueError((p,items[i][0]))
print(len(zones),'clear Metro foundations and stairs')
