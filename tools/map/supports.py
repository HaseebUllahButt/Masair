"""Reserve the Metro foundations after generating the roads and buildings."""
from pathlib import Path
import math,json,sys
from shapely import LineString, Polygon, Point, STRtree
root=Path('public/map')
load=lambda f:json.loads((root/f).read_text())
metro=json.load(sys.stdin) if '--stdin' in sys.argv else load('metro.json')
# Input to the support planner is the original sampled track.
import numpy as np
axes=load('route.json')['lines']
roads=[np.array([r[:4] for r in l['pts']]) for l in axes]
if '--stdin' in sys.argv:
    raw=np.array(metro['track'])
    points=raw[:,::2]
    move=[]
    heights=[]
    for pt,(_,y,_) in zip(points,raw):
        a,b=[line[np.argmin(np.linalg.norm(line[:,::2][:,:2]-pt,axis=1))] for line in roads]
        centre=(a[:3:2]+b[:3:2])/2
        shift=centre-pt
        move.append(shift if np.linalg.norm(shift)<=3 and math.dist(a[:3:2],b[:3:2])<23 else np.zeros(2))
        heights.append(y-15+9.9)
    def blur(x):
        return np.convolve(np.pad(x,3,mode='edge'),np.array([1,3,6,8,6,3,1])/28,'valid')
    points=points+np.column_stack([blur(c) for c in np.array(move).T])
    samples=[a[:,:3] for a in roads]
    for key in load('index.json')['chunks']:
        for r in load(f'chunks/{key}.json')['roads']:
            samples.append(np.array(r['pts']))
    pts=np.concatenate(samples)
    spatial=STRtree([Point(x,z) for x,y,z in pts])
    for i,pt in enumerate(points):
        ids=spatial.query(Point(pt),predicate='dwithin',distance=34)
        if len(ids):heights[i]=max(heights[i],max(pts[ids,1])+9.75)
    for order in [range(1,len(points)),range(len(points)-2,-1,-1)]:
        for i in order:
            j=i-order.step
            heights[i]=max(heights[i],heights[j]-.047*math.dist(points[i],points[j]))
    track=np.column_stack((points[:,0],blur(heights),points[:,1])).round(2)
    for st in metro['stations']:
        idx=np.argmin(np.linalg.norm(raw[:,::2]-[st['x'],st['z']],axis=1))
        st['x'],st['y'],st['z']=track[idx].tolist()
        dx,dz=points[min(idx+3,len(points)-1)]-points[max(0,idx-3)]
        st['heading']=round(math.atan2(dx,-dz),4)
    metro['track']=track.tolist()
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
import subprocess
for width,path in json.loads(subprocess.check_output(["node","tools/map/services.mjs"])):
    obs.append(LineString([(x,z) for x,y,z in path]).buffer(width/2+.3))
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
    w=1.1 if any(key in st['name'] for key in ('Waris','Sixth')) else 2
    for sign in (-1,1):
        # Keep the west stair beyond Bank Road and its footbridge at north 342.
        bank = 'Saddar' in st['name'] and sign > 0
        for offset in ([20] if bank else range(10,39)):
            for start in ([-7] if bank else range(-39,17,3)):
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
        # A small shift along the beam allows a flared column in a narrow median.
        def slim(t,along):
            # A rectangular column is narrower across the road than along it.
            foot=Polygon([(x+(t+u)*math.cos(angle)+(along+v)*math.sin(angle),z-(t+u)*math.sin(angle)+(along+v)*math.cos(angle)) for u,v in [(-.70,-1.18),(.70,-1.18),(.70,1.18),(-.70,1.18)]])
            return not tree.query(foot,predicate='intersects').size and not stairs.query(foot,predicate='intersects').size
        offsets=[0]+[sign*j/10 for j in range(1,16) for sign in (-1,1)]
        single=next(((along,t) for along in (0,-3,3,-6,6,-9,9) for t in offsets if slim(t,along)),None)
        if single:supports.append(list(single))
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
        # Saddar video and the Committee Chowk shop frontage show a
        # single west pier here. Keep its surveyed side and along-track shift.
        index=len(supports)-1
        saddar=2<=index<=9
        if saddar or index==98:
            along,*legs=supports[-1]
            west=next(t for t in legs if t>0)
            supports[-1]=[along,west]
        along,*legs=supports[-1]
        assert legs
        span=7 if any(math.hypot(x+along*math.sin(angle)-st['x'],z+along*math.cos(angle)-st['z'])<50 for st in metro['stations']) else 2.7
        lo,hi=min(-span,*legs)-.85,max(span,*legs)+.85
        depth=1.1
        if saddar:
            lo,hi,depth=-4.51,11.11,1.24
        beam=Polygon([(x+u*math.cos(angle)+(along+v)*math.sin(angle),z-u*math.sin(angle)+(along+v)*math.cos(angle)) for u,v in [(lo,-depth),(hi,-depth),(hi,depth),(lo,depth)]])
        zone('beam',beam,y)
        zones[-1].update(y0=round(y-3.9,2),y1=round(y-1.45,2))
        for t in legs:
            thin=saddar or (len(legs)==1 and abs(legs[0])<=1.5)
            r=.70 if thin else .95
            depth=1.18 if thin else .99
            poly=Polygon([(x+(t+u)*math.cos(angle)+(along+v)*math.sin(angle),z-(t+u)*math.sin(angle)+(along+v)*math.cos(angle)) for u,v in [(-r,-depth),(r,-depth),(r,depth),(-r,depth)]])
            zone('pier',poly,y)
    s+=d
print('supports',len(supports),'no site',sum(len(s)==1 for s in supports))
staged=root/'metro.tmp'
staged.write_text(json.dumps(metro,separators=(',',':'),ensure_ascii=False))
staged.replace(root/'metro.json')
