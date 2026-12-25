"""Shape the lake shore, the two viewpoints and their side lanes. Safe to run again.
Usage, from the repository root:  python3 -I tools/map/lake/shore.py
It starts from the untouched copy of the ground in ../.pindi-data/lake/base/terrain.bin and writes
terrain.bin, terrain_fine.json/.bin, route.json, the lanes in chunks/, stops.json and tex/core/lake.png."""
import json,math
from pathlib import Path
import numpy as np
from PIL import Image
A=Path('public/map');D=Path('../.pindi-data/lake')
LEVEL=27.32
def read(p):return json.loads(Path(p).read_text())
def write(k,v):(A/(k+'.json')).write_text(json.dumps(v,ensure_ascii=False,separators=(',',':')))
ring=np.array(read(A/'lake.json')[0])
def value(x,z,step,seed):
    """smooth noise, -1 to 1"""
    u,v=x/step,z/step;i,j=np.floor(u).astype(np.int64),np.floor(v).astype(np.int64);f,g=u-i,v-j
    f=f*f*(3-2*f);g=g*g*(3-2*g)
    def h(a,b):
        n=(a*374761393+b*668265263+seed*1274126177)&0xffffffff;n=((n^(n>>13))*1103515245)&0xffffffff
        return ((n^(n>>16))&0xffff)/32767.5-1
    return (h(i,j)*(1-f)+h(i+1,j)*f)*(1-g)+(h(i,j+1)*(1-f)+h(i+1,j+1)*f)*g
def signed(x,z,cap=64):
    """metres to the shore on a regular grid: below zero in the water, never more than cap"""
    gx,gz=x[0],z[:,0];sx,sz=gx[1]-gx[0],gz[1]-gz[0];d=np.full(x.shape,float(cap*cap));c=np.zeros(x.shape,bool);q=np.roll(ring,-1,0)
    for (ax,az),(bx,bz) in zip(ring,q):
        i0,i1=int(max(0,(min(ax,bx)-cap-gx[0])//sx)),int(max(0,(max(ax,bx)+cap-gx[0])//sx+2));j0,j1=int(max(0,(min(az,bz)-cap-gz[0])//sz)),int(max(0,(max(az,bz)+cap-gz[0])//sz+2))
        if i0>=len(gx) or j0>=len(gz) or i1<=0 or j1<=0:continue
        X,Z=x[j0:j1,i0:i1],z[j0:j1,i0:i1];ux,uz=bx-ax,bz-az;t=np.clip(((X-ax)*ux+(Z-az)*uz)/max(ux*ux+uz*uz,1e-9),0,1)
        d[j0:j1,i0:i1]=np.minimum(d[j0:j1,i0:i1],(X-ax-t*ux)**2+(Z-az-t*uz)**2)
    A,C=ring,q
    for j,v in enumerate(gz):
        m=(A[:,1]>v)!=(C[:,1]>v);xs=np.sort((C[m,0]-A[m,0])*(v-A[m,1])/(C[m,1]-A[m,1])+A[m,0]);c[j]=np.searchsorted(xs,gx)%2==1
    return np.sqrt(d)*np.where(c,-1,1)
smooth=lambda a,b,t:(lambda q:q*q*(3-2*q))(np.clip((t-a)/(b-a),0,1))
# ---- the two stops. o = a point of the sea wall, az = its direction along the shore in degrees from north,
# the water lies to the right of that direction.
STOPS=read('tools/map/lake/stops.json')
def frame(s):
    a=math.radians(s['wall']['az']);fx,fz=math.sin(a),-math.cos(a)
    return s['wall']['x'],s['wall']['z'],fx,fz,-fz,fx   # origin, along, out over the water
def natural(sd,x,z):
    """the drawn shore wanders a few metres round the mapped line, less near a built wall"""
    k=np.ones(x.shape)
    for s in STOPS:
        ox,oz,*_=frame(s);k=np.minimum(k,smooth(18,50,np.hypot(x-ox,z-oz)))
    return sd+k*(2.6*value(x,z,31,1)+1.5*value(x,z,13,2))
def walls(sd,x,z):
    """behind a sea wall there is dry land, in front of it water"""
    for s in STOPS:
        ox,oz,fx,fz,rx,rz=frame(s);u=(x-ox)*fx+(z-oz)*fz;v=(x-ox)*rx+(z-oz)*rz
        a,b=s['wall']['from'],s['wall']['to']
        e=np.maximum(np.maximum(a-u,u-b),np.maximum(v+.4,-v-s['wall']['deep']))   # inside the terrace: below zero
        sd=np.maximum(sd,np.clip(-e+.4,-60,6))
        # a little open water straight in front of the wall
        front=np.maximum(np.maximum(a-1-u,u-b-1),np.maximum(.8-v,v-9))
        sd=np.minimum(sd,np.maximum(front*.9-.5,-4.5+0*x)) if s['wall'].get('dig') else sd
    return sd
def land(old,sd,x,z):
    bank=LEVEL-.2+np.where(sd<3,(sd-3)*.13,(sd-3)*.105)
    bank=np.maximum(bank,LEVEL-5)
    keep=np.where(old<LEVEL-.9,old,np.maximum(old,LEVEL+.45+.012*np.minimum(sd,60)))   # below the dam the land really is lower
    h=np.where(sd<3,bank,np.minimum(bank,keep)*(1-smooth(6,42,sd))+keep*smooth(6,42,sd))
    for s in STOPS:
        ox,oz,fx,fz,rx,rz=frame(s);w=s['wall'];u=(x-ox)*fx+(z-oz)*fz;v=(x-ox)*rx+(z-oz)*rz;top=LEVEL+w['top']
        out=np.hypot(np.maximum(np.maximum(w['from']-u,u-w['to']),0),np.maximum(np.maximum(v,-w['deep']-v),0))
        k=(1-smooth(0,w.get('ease',16),out))*smooth(.5,6,sd);h=h*(1-k)+(top-.06)*k
        inside=out<=0;h=np.where(inside,np.minimum(h,top-.45),h)   # the paving lies on it
        # the lane has a firm bed
        P=np.array(s['bed']) if 'bed' in s else None
        if P is not None:
            d=np.full(x.shape,1e9);y=np.zeros(x.shape)
            for (ax,ay,az),(bx,by,bz) in zip(P,P[1:]):
                ux,uz=bx-ax,bz-az;t=np.clip(((x-ax)*ux+(z-az)*uz)/(ux*ux+uz*uz),0,1);e=np.hypot(x-ax-t*ux,z-az-t*uz);m=e<d;d=np.where(m,e,d);y=np.where(m,ay+t*(by-ay),y)
            k=(1-smooth(3.2,10,d))*np.where(inside,0,1);h=h*(1-k)+(y-.0)*k
    return h
# ---- the ground
meta=read(A/'terrain.json');nx,nz=meta['nx'],meta['nz'];old=np.fromfile(D/'base/terrain.bin','<f4').reshape(nz,nx).astype(float)
X,Z=np.meshgrid(meta['x0']+16.*np.arange(nx),meta['z0']+16.*np.arange(nz))
sd=walls(natural(signed(X,Z),X,Z),X,Z);new=old.copy();q=sd<60;new[q]=land(old[q],sd[q],X[q],Z[q])
def at(g,x,z):
    u=(x-meta['x0'])/16;v=(z-meta['z0'])/16;i=np.minimum(u.astype(int),nx-2);j=np.minimum(v.astype(int),nz-2);f,k=u-i,v-j
    return (g[j,i]*(1-f)+g[j,i+1]*f)*(1-k)+(g[j+1,i]*(1-f)+g[j+1,i+1]*f)*k
fine=[];data=[]
for s in STOPS:
    x0,z0,x1,z1=s['fine'];n,k=(x1-x0)//2+1,(z1-z0)//2+1;x,z=np.meshgrid(x0+2.*np.arange(n),z0+2.*np.arange(k))
    e=walls(natural(signed(x,z),x,z),x,z);h=land(at(old,x,z),e,x,z)
    b=smooth(2,14,np.minimum(np.minimum(x-x0,x1-x),np.minimum(z-z0,z1-z)));h=at(new,x,z)*(1-b)+h*b
    fine.append(dict(x0=x0,z0=z0,step=2,nx=n,nz=k,at=sum(len(d) for d in data)));data.append(h.astype('<f4').ravel())
new.astype('<f4').tofile(A/'terrain.bin');np.concatenate(data).tofile(A/'terrain_fine.bin');meta['fine']=fine;write('terrain',meta)
# ---- distance to the shore for the water: 128 = the shore line, 4 steps = 1 m
S=2048;x0,z0,size=3990,-13230,3400
t=(np.arange(S)+.5)/S*size;img=np.empty((S,S),np.uint8)
for j in range(0,S,256):
    x,z=np.meshgrid(x0+t,z0+t[j:j+256]);img[j:j+256]=np.clip(np.round(128+4*walls(natural(signed(x,z),x,z),x,z)),0,255)
Image.fromarray(img).save('public/tex/core/lake.png',optimize=True)
# ---- lay-bys: the original line, widened to the left at each stop
B={l['dir']:l['pts'] for l in read(D/'out/route.json')['lines']}['south'];route=read(A/'route.json')
P=next(l['pts'] for l in route['lines'] if l['dir']=='south');xy=np.array([p[:3:2] for p in B]);d=np.r_[0,np.cumsum(np.linalg.norm(np.diff(xy,axis=0),axis=1))]
for i in range(len(B)-1):P[i][0],P[i][2],P[i][3]=B[i][0],B[i][2],B[i][3]
for s in STOPS:
    for i in range(1,len(B)-1):
        t=abs(d[i]-s['bay'])
        if t>=66:continue
        w=1.15*(1+math.cos(math.pi*max(0,t-24)/42));dx,dz=xy[i+1]-xy[i-1];l=math.hypot(dx,dz)
        P[i][0]=round(P[i][0]+dz*w/l,3);P[i][2]=round(P[i][2]-dx*w/l,3);P[i][3]=round(P[i][3]+2*w,3)
write('route',route)
# ---- lanes
def curve(p):
    """round the corners of a hand-drawn line, then a point every 3 m"""
    p=[np.array(v,float) for v in p]
    for _ in range(4):p=[p[0]]+[a*(1-t)+b*t for a,b in zip(p,p[1:]) for t in (.25,.75)]+[p[-1]]
    p=np.array(p);s=np.r_[0,np.cumsum(np.linalg.norm(np.diff(p,axis=0),axis=1))];n=max(2,round(s[-1]/3));t=np.linspace(0,s[-1],n+1);return np.c_[np.interp(t,s,p[:,0]),np.interp(t,s,p[:,1])]
def height(x,z):
    for f,h in zip(fine,data):
        u,v=(x-f['x0'])/2,(z-f['z0'])/2
        if 0<=u<f['nx']-1 and 0<=v<f['nz']-1:
            i,j=int(u),int(v);u-=i;v-=j;g=h.reshape(f['nz'],f['nx']);return float((g[j,i]*(1-u)+g[j,i+1]*u)*(1-v)+(g[j+1,i]*(1-u)+g[j+1,i+1]*u)*v)
    return float(at(new,np.array([x],float),np.array([z],float))[0])
for f in sorted((A/'chunks').glob('*.json')):
    c=read(f);n=len(c['roads']);c['roads']=[r for r in c['roads'] if not str(r['id']).startswith('lake-stop')]
    if len(c['roads'])!=n:write('chunks/'+f.stem,c)
out=[]
for s in STOPS:
    p=curve(s['lane']);pts=[[round(float(x),2),round(height(x,z),3),round(float(z),2)] for x,z in p]
    if s.get('mouth'):
        i=min(range(len(P)),key=lambda i:math.hypot(P[i][0]-pts[0][0],P[i][2]-pts[0][2]))
        for q in pts:   # leave the main road at its own height
            g=min(math.dist((v[0],v[2]),(q[0],q[2])) for v in P[i-20:i+30]);k=float(smooth(8,30,np.array(g)));q[1]=round(P[i][1]*(1-k)+q[1]*k,3)
    m=p[len(p)//2];k=f'{math.floor(m[0]/256)}_{math.floor(m[1]/256)}';c=read(A/f'chunks/{k}.json')
    c['roads'].append(dict(id='lake-stop-'+s['id'],**{'class':'service'},name=s['name'],width=s['width'],lanes=1,oneway=False,kind='road',pts=pts));write('chunks/'+k,c)
    out.append({k:s[k] for k in ('id','name','ur','bay','wall','eye','look','width','open') if k in s}|dict(level=LEVEL,lane=pts,far=bool(s.get('far'))))
write('stops',out)
print([ (s['id'],len(s['lane']),s['lane'][0],s['lane'][-1]) for s in out]);print('texture',Path('public/tex/core/lake.png').stat().st_size)
