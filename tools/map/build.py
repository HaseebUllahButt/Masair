"""Run from repository root with python3 -I tools/map/build.py."""
import math,json,collections,re,gzip
from pathlib import Path
import numpy as np
from PIL import Image
D=Path('../.pindi-data')
O=Path('public/map')
def read(name):
    return json.loads((D/'osm'/f'{name}.json').read_text())['elements']
def save(path,data):
    (O/f'{path}.json').write_text(json.dumps(data,separators=(',',':'),ensure_ascii=False,allow_nan=False))
def xy(lon,lat):
    return [(lon-73.065)*111320*math.cos(math.radians(33.6)),(33.6-lat)*110574]
def geom(e):
    return [xy(**p) for p in e['geometry']]
def name(t):
    return t.get('name:en') or t.get('name','')
roads={e['id']:e for e in read('roads')}
def map_coordinates(h,coords,**kwargs):
    y,x=[np.clip(c,0,n-1.00001) for c,n in zip(coords,h.shape)]
    i,j=y.astype(int),x.astype(int)
    v,u=y-i,x-j
    return (1-v)*((1-u)*h[i,j]+u*h[i,j+1])+v*((1-u)*h[i+1,j]+u*h[i+1,j+1])
def gaussian_filter1d(h,sigma,axis,mode):
    r=round(4*sigma)
    w=np.exp(-.5*(np.arange(-r,r+1)/sigma)**2)
    return np.apply_along_axis(lambda a:np.convolve(np.pad(a,r,mode='edge'),w/w.sum(),'valid'),axis,h)
def gaussian_filter(h,sigma,mode):
    return gaussian_filter1d(gaussian_filter1d(h,sigma,0,mode),sigma,1,mode)
def terrain():
    dem=np.zeros((1536,768))
    for tile in (D/'dem').glob('*.png'):
        _,a,b=map(int,tile.stem.split('_'))
        u,v=(a-11516)*256,(b-6562)*256
        dem[v:v+256,u:u+256]=np.asarray(Image.open(tile))[:,:,:3]@[256.,1.,1/256]-33268
    x,z=np.meshgrid(np.arange(-1792,3585,16),np.arange(-9216,1793,16))
    lon=x/(111320*math.cos(math.radians(33.6)))+73.065
    lat=np.radians(33.6-z/110574)
    i=((lon/360+.5)*16384-11516)*256-.5
    j=(((1-np.arcsinh(np.tan(lat))/np.pi)/2)*16384-6562)*256-.5
    h=map_coordinates(dem,[j,i],order=1,mode='nearest')
    h=gaussian_filter(h,9,mode='nearest')
    save('terrain',dict(x0=-1792,z0=-9216,step=16,nx=h.shape[1],nz=h.shape[0]))
    h.astype('<f4').tofile(O/'terrain.bin')
    def ground(p):
        return map_coordinates(h,[(p[:,1]+9216)/16,(p[:,0]+1792)/16],order=1,mode='nearest')
    return ground
ground=terrain()
def smooth(p,step,sigma):
    s=np.r_[0,np.cumsum(np.linalg.norm(np.diff(p,axis=0),axis=1))]
    d=np.linspace(0,s[-1],round(s[-1]/step)+1)
    a=np.stack([np.interp(d,s,c) for c in np.array(p).T],axis=1)
    return gaussian_filter1d(a,sigma/step,axis=0,mode='nearest'),s,d
def xyz(p,y):
    return np.column_stack((p[:,0],y,p[:,1])).round(2).tolist()
north=[8043562,574587038,574587045,22338190,991420403,991420404,22338191,230837986,993878016,230837985,230839739,993889285,318322213,386960848,263922979,993889289,263923026,993889292,263923027,585477210,23070485,15056321,15055385,15055404,23643058,1133565440,1218312643]
south=[1218312645,1218312644,23643052,23643055,5191356,386637916,585480309,23070447,993889293,263923028,993889290,263923029,230838024,386960849,993889286,318322214,230847130,230837984,993878017,230837994,230837987,230824097,991420402,991420401,27814286,27814287]
def route(ids,direction):
    p=[]; ranges=[]
    for key in ids:
        e=roads[key]; g=geom(e)
        if key==230837985:
            target=geom(roads[230839739])[0]
            g=g[:1+np.argmin(np.linalg.norm(np.array(g)-target,axis=1))]
        if key==15056321:g=g[g.index(p[-1]):]
        if p and p[-1]!=g[0]:print('gap',key,math.dist(p[-1],g[0]))
        ranges.append((len(p),len(p)+len(g)-1,int(e['tags'].get('layer',0))))
        p+=g
    a,s,d=smooth(p,4,9)
    lift=d*0
    for i,j,k in ranges:
        if k:
            r=np.maximum(0,np.maximum(s[i]-d,d-s[j]))
            delta=6*(.5+.5*np.cos(np.pi*np.minimum(1,r/190)))
            lift=k*np.where(delta>0,np.maximum(lift*k,delta),lift) if k==1 else np.where(delta>0,-delta,lift)
    pts=xyz(a,ground(a)+lift)
    for pt,l in zip(pts,lift):pt.extend([10.2,3,'bridge' if l>.1 else 'underpass' if l<-.1 else 'road'])
    return dict(id=direction,name='Murree Road',dir=direction,pts=pts)
lines=[route(north,'north'),route(south,'south')]
save('route',dict(lines=lines))
p=[]
for key in [991420396,991420398,991420400,991420413,991420415,991420416,991420418,991420419,991420421,991423804,991423806,991423807,991423809,991423810,991423812,991423813,991423815,698210905,991423817,707559515,991423820,991423818,991423822,991423823,707559510,991423826,991423824,991423829]:
    g=geom(roads[key])
    if p and math.dist(p[-1],g[-1])<math.dist(p[-1],g[0]):g.reverse()
    if p and math.dist(p[-1],g[0])>1:print('metro gap',key,math.dist(p[-1],g[0]))
    p+=g
a,_,_=smooth(p,8,10)
save('metro',dict(track=xyz(a,ground(a)+15),pierSpacing=28,stations=[]))
chunks=collections.defaultdict(lambda:dict(roads=[],buildings=[],areas=[],points=[]))
def chunk(x,z):
    return chunks[f'{math.floor(x/256)}_{math.floor(z/256)}']
for line in lines:
    for x,y,z,*_ in line['pts']:chunk(x,z)
def export():
    for key,c in chunks.items():save('chunks/'+key,c)
    x,y,z,*_=lines[0]['pts'][12]
    u,_,v,*_=lines[0]['pts'][13]
    save('index',dict(version=0,chunkSize=256,chunks=list(chunks),bounds=dict(minX=-1792,minZ=-9216,maxX=3584,maxZ=1792),start=dict(x=x,y=y,z=z,heading=math.atan2(u-x,z-v))))
poi=read('poi')
track=xyz(a,ground(a)+15)
stations=[]
for e in poi:
    t=e['tags']
    if 'metro' not in name(t).lower() or not (t.get('public_transport') in ('platform','station')):continue
    pos=xy(e['lon'],e['lat']) if 'lat' in e else np.mean(geom(e),axis=0)
    distances=np.linalg.norm(a-pos,axis=1)
    i=np.argmin(distances)
    if distances[i]>50 or any(math.dist(pos,[s['x'],s['z']])<150 for s in stations):continue
    x,y,z=track[i]
    dx,dz=a[min(i+3,len(a)-1)]-a[max(i-3,0)]
    stations.append(dict(name=name(t),x=x,y=y,z=z,heading=round(math.atan2(dx,-dz),4),length=85))
save('metro',dict(track=track,pierSpacing=28,stations=stations))
routepts=np.array([[x,z] for l in lines for x,y,z,*_ in l['pts']])
for e in read('bld'):
    p=np.array(geom(e)[:-1]).round(1)
    if len(p)<3:continue
    x,z=p.mean(axis=0)
    dist=np.min(np.linalg.norm(routepts-[x,z],axis=1))
    if dist>500 or dist<18:continue
    if np.linalg.det(np.stack((p,np.roll(p,-1,axis=0)),axis=1)).sum()>0:p=p[::-1]
    t=e['tags']
    levels=int(t['building:levels']) if t.get('building:levels','').isdigit() else 3
    chunk(x,z)['buildings'].append(dict(id=e['id'],poly=p.tolist(),base=round(float(ground(np.array([[x,z]]))[0]),1),h=levels*3.5,levels=levels,use=t['building'],name=name(t),source='osm',front=-1,dist=round(dist),shops=[]))
export()
