"""Reserve the Metro foundations after generating the roads and buildings."""
from pathlib import Path
import math,json,sys
from shapely import LineString, Polygon, Point, STRtree
root=Path('public/map')
load=lambda f:json.loads((root/f).read_text())
metro=json.load(sys.stdin) if '--stdin' in sys.argv else load('metro.json')
obs=[]
zones=metro['zones']=[]
def zone(kind,poly,y):
    zones.append(dict(kind=kind,poly=[[round(x,2),round(z,2)] for x,z in list(poly.exterior.coords)[:-1]],y0=round(y-16,2),y1=round(y+1,2)))
for l in load('route.json')['lines']:
    for a,b in zip(l['pts'],l['pts'][1:]):
        obs.append(LineString([(a[0],a[2]),(b[0],b[2])]).buffer(max(a[3],b[3])/2+.22))
for key in load('index.json')['chunks']:
    c=load(f'chunks/{key}.json')
    obs.extend(Polygon(b['poly']).buffer(.55) for b in c['buildings'])
    obs.extend(LineString([(x,z) for x,y,z in r['pts']]).buffer(r['width']/2+.3) for r in c['roads'])
tree=STRtree(obs)
reserved=[]
def free(shape):
    return not tree.query(shape,predicate='intersects').size and not any(shape.intersects(p) for p in reserved)
access=metro['access']=[]
for st in metro['stations']:
    angle=math.pi-st['heading']
    def world(u,v):
        return (st['x']+u*math.cos(angle)+v*math.sin(angle),st['z']-u*math.sin(angle)+v*math.cos(angle))
    land=[]
    w=1.1 if 'Waris' in st['name'] else 2
    for sign in (-1,1):
        for offset in range(10,39):
            for start in range(-39,17,3):
                poly=Polygon([world(sign*offset+dx,start+dz) for dx,dz in [(-w,-2),(w,-2),(w,18 if w<2 else 27),(-w,18 if w<2 else 27)]])
                if free(poly):
                    reserved.append(poly)
                    zone('stairs',poly,st['y'])
                    landing=Polygon([world(u,v) for u,v in [(sign*7.7,start-1.5),(sign*offset,start-1.5),(sign*offset,start+1.5),(sign*7.7,start+1.5)]])
                    zone('landing',landing,st['y'])
                    zones[-1].update(y0=st['y']-.1,y1=st['y']+1.7)
                    land.append([sign*offset,start,w])
                    break
            else:continue
            break
    access.append(land)
    print(st['name'],land)
stairs=STRtree(reserved)
track=metro['track']
length=sum(math.dist(p,q) for p,q in zip(track,track[1:]))
pitch=length/round(length/metro['pierSpacing'])
supports=metro['supports']=[]
s=0
for p,q in zip(track,track[1:]):
    d=math.dist(p,q)
    while len(supports)*pitch<s+d+.00001:
        x,y,z=[a+(b-a)*(len(supports)*pitch-s)/d for a,b in zip(p,q)]
        angle=math.atan2(q[0]-p[0],q[2]-p[2])
        def clear(t,along=0,radius=1.73):
            foot=Point(x+t*math.cos(angle)+along*math.sin(angle),z-t*math.sin(angle)+along*math.cos(angle)).buffer(radius)
            return not tree.query(foot,predicate='intersects').size and not stairs.query(foot,predicate='intersects').size
        if clear(0):supports.append([0,0])
        else:
            best=math.inf
            for along in (0,-4,4,-8,8,-11,11):
                legs=[next((sign*i*.5 for i in range(1,81) if clear(sign*i*.5,along,1.32)),None) for sign in (-1,1)]
                legs=sorted([t for t in legs if t is not None],key=abs)
                if not legs:continue
                if abs(legs[0])<=3:legs=legs[:1]
                cost=max(map(abs,legs))+.38*abs(along)
                if len(legs)==1 and cost>6:cost+=25
                if cost<best:
                    best=cost
                    placement=[along,*legs]
                if best<7:break
            assert best<math.inf
            supports.append(placement)
        along,*legs=supports[-1]
        assert legs
        span=7 if any(math.hypot(x+along*math.sin(angle)-st['x'],z+along*math.cos(angle)-st['z'])<50 for st in metro['stations']) else 2.7
        lo,hi=min(-span,*legs)-.85,max(span,*legs)+.85
        beam=Polygon([(x+u*math.cos(angle)+(along+v)*math.sin(angle),z-u*math.sin(angle)+(along+v)*math.cos(angle)) for u,v in [(lo,-1.1),(hi,-1.1),(hi,1.1),(lo,1.1)]])
        zone('beam',beam,y)
        zones[-1].update(y0=round(y-3.9,2),y1=round(y-1.45,2))
        for t in legs:
            r=1.2 if legs==[0] else .95
            poly=Polygon([(x+(t+u)*math.cos(angle)+(along+v)*math.sin(angle),z-(t+u)*math.sin(angle)+(along+v)*math.cos(angle)) for u,v in [(-r,-r),(r,-r),(r,r),(-r,r)]])
            zone('pier',poly,y)
    s+=d
print('supports',len(supports),'no site',sum(len(s)==1 for s in supports))
staged=root/'metro.tmp'
staged.write_text(json.dumps(metro,separators=(',',':'),ensure_ascii=False))
staged.replace(root/'metro.json')
