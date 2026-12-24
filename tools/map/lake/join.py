"""Join the staged ride to a clean city map, once."""
import json,math
from pathlib import Path
import numpy as np
from PIL import Image
import shapely as sh
D=Path('../.pindi-data')
A=Path('public/map')
B=D/'lake/out'
def read(d,k): return json.loads((d/(k+'.json')).read_text())
def write(k,v): (A/(k+'.json')).write_text(json.dumps(v,ensure_ascii=False,separators=(',',':')))
a,b=read(A,'index'),read(B,'index')
route=read(A,'route')
for l,r in zip(route['lines'],read(B,'route')['lines']):
    p,q=l['pts'],r['pts']
    if l['dir']=='north':
        assert p[-1]==q[0]
        p.extend(q[1:])
    else:
        assert p[0]==q[-1]
        xy=np.array([v[:3:2] for v in q])
        s=np.r_[0,np.cumsum(np.linalg.norm(np.diff(xy,axis=0),axis=1))]
        for j,v in enumerate(q):
            t=min(abs(s[j]-5600),abs(s[j]-7660))
            if t>=66:continue
            # Hold the median edge fixed and widen only the left shoulder.
            w=1.15*(1+math.cos(math.pi*max(0,t-24)/42))
            dx,dz=xy[j+1]-xy[j-1]
            v[0]=round(v[0]+dz*w/math.hypot(dx,dz),3)
            v[2]=round(v[2]-dx*w/math.hypot(dx,dz),3)
            v[3]=round(v[3]+2*w,3)
        p[:0]=q[:-1]
write('route',route)
# Fill the corners from the same elevation source and feather into both grids.
dem=np.empty((11*256,8*256))
for i in range(8):
    for j in range(11):
        k=f'{11516+i}_{6557+j}.png'
        f=D/'lake/dem'/k
        if not f.exists():f=D/'dem'/('14_'+k)
        dem[j*256:(j+1)*256,i*256:(i+1)*256]=np.array(Image.open(f))[:,:,:3]@[256.,1.,1/256]-33268
x,z=np.meshgrid(np.arange(-1792,10113,16),np.arange(-15744,1793,16))
u=((x/(111320*math.cos(math.radians(33.6)))+73.065)/360+.5)*16384-11516
v=(1-np.arcsinh(np.tan(np.radians(33.6-z/110574)))/math.pi)*8192-6557
h=dem[(v*256).astype(int),(u*256).astype(int)]
w=np.exp(-.5*(np.arange(-36,37)/9)**2)
for axis in (0,1):h=np.apply_along_axis(lambda q:np.convolve(np.pad(q,36,mode='edge'),w/w.sum(),'valid'),axis,h)
mask=np.zeros_like(h,dtype=bool)
for d in [A,B]:
    t=read(d,'terrain')
    u,v=(x-t['x0'])//16,(z-t['z0'])//16
    old=np.fromfile(d/'terrain.bin','<f4').reshape(t['nz'],t['nx'])
    i,j=u.clip(0,t['nx']-1),v.clip(0,t['nz']-1)
    dist=np.hypot(i-u,j-v)
    h+=np.where(mask,0,(old[j,i]-h)*np.maximum(0,1-dist/12))
    mask|=dist==0
assert np.isfinite(h).all()
write('terrain',dict(x0=-1792,z0=-15744,step=16,nx=h.shape[1],nz=h.shape[0]))
h.astype('<f4').tofile(A/'terrain.bin')
a['bounds'].update(maxX=10112,minZ=-15744)
city={k:read(A,'chunks/'+k) for k in a['chunks']}
ways={str(r['id']).split('-')[0] for c in city.values() for r in c['roads']}
buildings={str(o['id']) for c in city.values() for o in c['buildings']}
lake=[]
for k in b['chunks']:
    c=read(B,'chunks/'+k)
    c['roads']=[r for r in c['roads'] if max(v[2] for v in r['pts'])<-8325 and (r['id'].split('-')[1] not in ways or min(v[2] for v in r['pts'])<-8600)]
    c['buildings']=[o for o in c['buildings'] if str(o['id']) not in buildings]
    lake.extend(sh.Polygon(o['poly']) for o in c['areas'] if o['kind']=='water' and o['name']=='Rawal Lake')
    c['points']=[]
    if k in city:
        for field in c:c[field]+=city[k][field]
    else:a['chunks'].append(k)
    write('chunks/'+k,c)
write('index',a)
write('lake',[[[round(x,2),round(z,2)] for x,z in p.exterior.coords[:-1]] for p in sh.get_parts(sh.union_all(lake)) if p.area>200])
# Remove buildings that the new carriageways and links now occupy.
data={k:read(A,'chunks/'+k) for k in a['chunks']}
roads=[(sh.LineString([v[:3:2] for v in r['pts']]),r['width']/2) for c in data.values() for r in c['roads']]
roads.extend((sh.LineString([v[:3:2] for v in l['pts']]),5.1) for l in route['lines'])
tree=sh.STRtree([r for r,w in roads])
def free(o):
    p=sh.Polygon(o['poly'])
    return all(p.distance(roads[i][0])>roads[i][1] for i in tree.query(p,predicate='dwithin',distance=20))
for k,c in data.items():
    if int(k.split('_')[1])>-30:continue
    c['buildings']=[o for o in c['buildings'] if free(o)]
    write('chunks/'+k,c)
# Ease a low ridge under the view at the northern lay-by. Keep the road grid fixed.
across=(x-4603)*.591+(z+12794)*.807
along=(x-4603)*.807-(z+12794)*.591
weight=np.clip((across-24)/44,0,1)*np.clip((455-across)/65,0,1)*np.clip((across*.58+40-abs(along))/50,0,1)
h-=weight*np.maximum(h-np.maximum(27,41.95-.048*across),0)
h.astype('<f4').tofile(A/'terrain.bin')
# At Club Road a short mapped bridge links to a ground-level U-turn.
# Use a single grade for the open junction and the U-turn.
def match(p):
    x,y,z=p[:3]
    f=max(0,min(1,(550-abs(z+11920))/200,(390-abs(x-3800))/160))
    if not f:return
    u,v=(x+1792)/16,(z+15744)/16
    i,j=int(u),int(v)
    u-=i;v-=j
    land=(1-v)*((1-u)*h[j,i]+u*h[j,i+1])+v*((1-u)*h[j+1,i]+u*h[j+1,i+1])
    p[1]=round(float(y+f*(land-y)),4)
    if len(p)>3 and f==1:p[-1]='road'
for l in route['lines']:
    for p in l['pts']:match(p)
write('route',route)
for k,c in data.items():
    if not -50<=int(k.split('_')[1])<=-44:continue
    for r in c['roads']:
        for p in r['pts']:match(p)
    write('chunks/'+k,c)
# Carry the grade limit through shared link nodes after matching.
import heapq
links={}
def node(p):return (p[0],p[2])
ys={}
for c in data.values():
    for road in c['roads']:
        if not str(road['id']).startswith('lake-'):continue
        for p,q in zip(road['pts'],road['pts'][1:]):
            a0,b0=node(p),node(q)
            d=.056*math.dist(a0,b0)
            ys[a0],ys[b0]=p[1],q[1]
            links.setdefault(a0,{})[b0]=d
            links.setdefault(b0,{})[a0]=d
heap=[(y,k) for k,y in ys.items()]
heapq.heapify(heap)
while heap:
    y,k=heapq.heappop(heap)
    if ys[k]<y:continue
    for q,d in links[k].items():
        if ys[q]>y+d:
            ys[q]=y+d
            heapq.heappush(heap,(ys[q],q))
for k,c in data.items():
    changed=False
    for road in c['roads']:
        if not str(road['id']).startswith('lake-'):continue
        for p in road['pts']:
            if p[1]>ys[node(p)]:
                p[1]=round(ys[node(p)],5)
                changed=True
    if changed:write('chunks/'+k,c)
