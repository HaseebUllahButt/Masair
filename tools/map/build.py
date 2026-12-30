"""Run from repository root with python3 -I tools/map/build.py."""
import math,json,collections,re,gzip,heapq,sys
import shapely as sh
from shapely import LineString,Point,Polygon,STRtree
from shapely.geometry.polygon import orient
from pathlib import Path
import numpy as np
from PIL import Image
sys.path.insert(0,str(Path(__file__).resolve().parent))
from phones import without_phone
D=Path('../.pindi-data')
O=Path('public/map')
(O/'chunks').mkdir(parents=True,exist_ok=True)
def read(name):
    return json.loads((D/'osm'/f'{name}.json').read_text())['elements']
def save(path,data):
    (O/f'{path}.json').write_text(json.dumps(data,separators=(',',':'),ensure_ascii=False,allow_nan=False))
def xy(lon,lat):
    return [(lon-73.065)*111320*math.cos(math.radians(33.6)),(33.6-lat)*110574]
def geom(e):
    return [xy(**p) for p in e['geometry']]
def name(t):
    return without_phone(t.get('name:en') or t.get('name',''))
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
route_nodes=set()
def route(ids,direction):
    p=[]; ranges=[]
    for key in ids:
        e=roads[key]; g=geom(e)
        if key==230837985:
            target=geom(roads[230839739])[0]
            g=g[:1+np.argmin(np.linalg.norm(np.array(g)-target,axis=1))]
        if key==15056321:g=g[g.index(p[-1]):]
        assert not p or p[-1]==g[0],key
        route_nodes.update(map(tuple,g))
        ranges.append((len(p),len(p)+len(g)-1,int(e['tags'].get('layer',0))))
        p+=g
    a,s,d=smooth(p,4,9)
    lift=d*0
    for i,j,k in ranges:
        if k:
            r=np.maximum(0,np.maximum(s[i]-d,d-s[j]))
            delta=6*(.5+.5*np.cos(np.pi*np.minimum(1,r/190)))
            lift=np.where(delta>0,k*np.maximum(k*lift,delta),lift)
    h=ground(a)+lift
    # Limit grades in both directions before rounding to centimetres.
    steps=np.linalg.norm(np.diff(a,axis=0),axis=1)
    for order in (range(1,len(a)),range(len(a)-2,-1,-1)):
        for i in order:
            j=i-order.step
            h[i]=min(h[i],h[j]+.055*steps[min(i,j)])
    h=gaussian_filter1d(h,2,0,'nearest')
    pts=xyz(a,h)
    for pt,l in zip(pts,lift):pt.extend([10.2,3,'bridge' if l>.1 else 'underpass' if l<-.1 else 'road'])
    return dict(id=direction,name='Murree Road',dir=direction,pts=pts)
lines=[route(north,'north'),route(south,'south')]
axes=[LineString([(x,z) for x,y,z,*_ in l['pts']]) for l in lines]
for line,other in zip(lines,axes[::-1]):
    pts=line['pts']
    gaps=sh.distance(other,sh.points([[x,z] for x,y,z,*_ in pts]))
    widths=gaussian_filter1d(np.clip(gaps-1,7,10.2),4,0,'nearest')
    for pt,w in zip(pts,widths):
        pt[3:5]=[round(float(w),1),2 if w<8.7 else 3]
save('route',dict(lines=lines))
p=[]
for key in [991420396,991420398,991420400,991420413,991420415,991420416,991420418,991420419,991420421,991423804,991423806,991423807,991423809,991423810,991423812,991423813,991423815,698210905,991423817,707559515,991423820,991423818,991423822,991423823,707559510,991423826,991423824,991423829]:
    g=geom(roads[key])
    if p and math.dist(p[-1],g[-1])<math.dist(p[-1],g[0]):g.reverse()
    assert not p or math.dist(p[-1],g[0])<=1,key
    p+=g
a,_,_=smooth(p,8,10)

chunks=collections.defaultdict(lambda:dict(roads=[],buildings=[],areas=[],points=[]))
def chunk(x,z):
    return chunks[f'{math.floor(x/256)}_{math.floor(z/256)}']
for line in lines:
    for x,y,z,*_ in line['pts']:chunk(x,z)
def export():
    # This ML outline follows the west stair roof at Saddar. Keep the stop
    # point and draw the station stair once, without a commercial facade.
    for c in chunks.values():
        c["buildings"] = [b for b in c["buildings"] if b["id"] != "m691"]
    for key,c in chunks.items():save('chunks/'+key,c)
    for path in (O/'chunks').glob('*.json'):
        if path.stem not in chunks:path.unlink()
    x,y,z,*_=lines[0]['pts'][12]
    u,_,v,*_=lines[0]['pts'][13]
    save('index',dict(version=1,chunkSize=256,chunks=list(chunks),bounds=dict(minX=-1792,minZ=-9216,maxX=3584,maxZ=1792),start=dict(x=x,y=y,z=z,heading=math.atan2(u-x,z-v))))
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
    label=t['name'] if e['id'] in (9160141497,9160142166) else name(t)
    stations.append(dict(name=label,x=x,y=y,z=z,heading=round(math.atan2(dx,-dz),4),length=85))
metro_data=dict(track=track,pierSpacing=28,stations=stations)
# Split long ways for streaming. Carry bridge heights through shared approach nodes.
route_cache=[]
for line in lines:
    route_cache.extend(pt[:3] for pt in line['pts'])
route_xyz=np.array(route_cache)
route_tree=STRtree(sh.points(route_xyz[:,::2]))
def near(p):
    idx=route_tree.nearest(Point(p))
    return math.dist(p,route_xyz[idx,::2]),idx
network=collections.defaultdict(list)
seeds={}
streets=[]
for key,e in roads.items():
    t=e['tags']
    c=t['highway']
    if key in north+south and key not in (230837985,15056321):continue
    if c in ('busway','footway','cycleway','path','construction','steps','pedestrian'):continue
    g=list(map(tuple,geom(e)))
    if key==230837985:g=g[g.index(tuple(geom(roads[230839739])[0])):]
    if key==15056321:g=g[:1+g.index(tuple(geom(roads[23070485])[-1]))]
    if len(g)<2 or near(g[len(g)//2])[0]>750+LineString(g).length/2:continue
    oneway=t.get('oneway') in ('yes','1','-1')
    if t.get('oneway')=='-1':g.reverse()
    lanes=int(t['lanes']) if t.get('lanes','').isdigit() else (1 if oneway or c in ('service','living_street') else 2)
    width={'service':3.5,'living_street':3.6,'residential':4.8,'unclassified':5}.get(c,max(4,lanes*3.25))
    if 'lanes' in t:width=max(3.5,lanes*3.25)
    if re.fullmatch(r'[0-9.]+',t.get('width','')):width=float(t['width'])
    width=min(max(width,2.5),20)
    layer=int(t.get('layer',1 if t.get('bridge')=='yes' else -1 if t.get('tunnel')=='yes' else 0))
    for u,v in zip(g,g[1:]):
        network[u].append(v)
        network[v].append(u)
    for u in g:
        if u in route_nodes:
            # Match the height on the nearest segment, even between samples.
            i=near(u)[1]
            options=[]
            for j in (i-1,i+1):
                if not 0<=j<len(route_xyz) or abs(i-j)!=1:continue
                a,b=route_xyz[[i,j],::2]
                v=b-a
                if v@v>25:continue
                frac=np.clip((u-a)@v/(v@v),0,1)
                options.append((math.dist(a+frac*v,u),route_xyz[i,1]*(1-frac)+route_xyz[j,1]*frac))
            seeds[u]=min(options)[1]-ground(np.array([u]))[0]
        elif layer:seeds[u]=math.copysign(6,layer)
    streets.append((key,c,name(t),g,width,lanes,oneway,layer))
heap=[(-abs(h),p,1 if h>0 else -1) for p,h in seeds.items()]
heapq.heapify(heap)
heights=seeds.copy()
while heap:
    cost,p,sign=heapq.heappop(heap)
    for q in network[p]:
        delta=-cost-math.dist(p,q)*.045
        if q not in seeds and delta>abs(heights.get(q,0)):
            heights[q]=sign*delta
            heapq.heappush(heap,(-delta,q,sign))
# At closely spaced stacked crossings, keep the common junction fixed and
# reduce the neighbouring side-road rise rather than adding a vertical step.
for sign in (-1,1):
    heap=[(sign*heights.get(p,0),p) for p in network]
    heapq.heapify(heap)
    while heap:
        h,p=heapq.heappop(heap)
        for q in network[p]:
            bound=h+.05*math.dist(p,q)
            if q not in route_nodes and sign*heights.get(q,0)>bound:
                heights[q]=sign*bound
                heapq.heappush(heap,(bound,q))
pavement=[a.buffer(5.15) for a in axes]+[LineString([(x,z) for x,y,z in track]).buffer(4)]
for key,c,label,g,width,lanes,oneway,layer in streets:
    street=LineString(g)
    if street.length<.5:continue
    pavement.append(street.buffer(width/2+.15,quad_segs=3))
    ds=np.r_[0,np.cumsum(np.linalg.norm(np.diff(g,axis=0),axis=1))]
    for k in range(math.ceil(street.length/135)):
        start=k*135
        end=min(street.length,start+135)
        if end-start<.2:continue
        center=street.interpolate((start+end)/2).coords[0]
        if near(center)[0]>305:continue
        d=np.unique(np.r_[ds[(ds>start)&(ds<end)],np.linspace(start,end,math.ceil((end-start)/30)+1)])
        d=d[np.r_[np.diff(d)>.08,True]]
        if len(d)<2:continue
        pts=np.stack([np.interp(d,ds,v) for v in np.array(g).T],axis=1)
        lift=np.interp(d,ds,[heights.get(p,0) for p in g])
        kind='bridge' if layer>0 else 'underpass' if layer<0 else 'road'
        item={'id':f'{key}-{k}','class':c,'name':label,'width':width,'lanes':lanes,'oneway':oneway,'kind':kind,'pts':xyz(pts,ground(pts)+lift)}
        chunk(*center)['roads'].append(item)
# Limit the final grade, including the ground slope. Preserve shared heights
# where links join the ride. Work in centimetres as the saved points do.
def limit_side_grades():
    anchors={(round(x,2),round(z,2)) for x,z in route_nodes}
    edges=collections.defaultdict(list)
    samples=collections.defaultdict(list)
    for c in chunks.values():
        for r in c['roads']:
            last=None
            for pt in r['pts']:
                key=(pt[0],pt[2])
                samples[key].append(pt)
                if last:
                    limit=math.floor(math.dist(key,last)*5.99)
                    edges[key].append((last,limit))
                    edges[last].append((key,limit))
                last=key
    def propagate(values):
        heap=[(h,p) for p,h in values.items()]
        heapq.heapify(heap)
        while heap:
            h,p=heapq.heappop(heap)
            if values[p]!=h:continue
            for q,limit in edges[p]:
                if h+limit<values.get(q,math.inf):
                    values[q]=h+limit
                    heapq.heappush(heap,(h+limit,q))
        return values
    ground_y={p:round(pts[0][1]*100) for p,pts in samples.items()}
    # Faizabad has a stacked crossing. Keep 5 m below the 1.1 m deck
    # above the rising southbound road, then blend along every connected ramp.
    floors={p:-h for p,h in ground_y.items() if p in anchors}
    for c in chunks.values():
        for r in c['roads']:
            if r['id']=='8043558-0':
                for x,y,z in r['pts'][:3]:floors[x,z]=-2130
    lower=propagate(floors)
    upper=propagate(ground_y.copy())
    for p,pts in samples.items():
        h=max(upper[p],-lower.get(p,math.inf))
        if p in anchors:assert h==ground_y[p],p
        for pt in pts:pt[1]=h/100
limit_side_grades()
barriers=STRtree(pavement)
def ring(poly):
    return [list(v) for v in orient(poly,sign=-1).exterior.coords[:-1]]
def clean(poly,tol=.5):
    if not poly.is_valid or poly.area<12:return
    poly=poly.simplify(tol)
    p=Polygon(np.round(poly.exterior.coords,1))
    if p.is_valid and p.area>12 and not p.interiors:return p
empty=[]
shops=[]
for e in poi:
    t=e['tags']
    if e['type']=='relation':continue
    if 'geometry' in e:
        if len(e['geometry'])<4:continue
        poly=clean(Polygon(geom(e)),1)
        if poly is None:continue
        pos=poly.centroid.coords[0]
        area=t.get('landuse') or t.get('leisure') or t.get('natural') or t.get('amenity')
        if area in ('park','grass','forest','wood','pitch','playground','water','grave_yard','cemetery','railway','parking','brownfield','construction','fuel','bus_station','stadium','military','recreation_ground','farmland','landfill','track','nature_reserve'):
            empty.append(poly)
            if near(pos)[0]<550:chunk(*pos)['areas'].append(dict(kind=area,name=name(t),poly=ring(poly)))
    else:pos=xy(e['lon'],e['lat'])
    if near(pos)[0]>300:continue
    kind=t.get('highway') or t.get('amenity') or t.get('tourism') or t.get('shop') or t.get('railway')
    if kind in ('bus_stop','traffic_signals','crossing','fuel','place_of_worship','station','bus_station','hospital','school'):
        chunk(*pos)['points'].append(dict(kind=kind,name=name(t),x=round(pos[0],1),z=round(pos[1],1),y=round(float(ground(np.array([pos]))[0]),2)))
    if name(t) and ('shop' in t or kind in ('bank','hotel','restaurant','fast_food','cafe','pharmacy','guest_house','bus_stop','clinic','bakery','atm')):
        shops.append((Point(pos),t,kind))
open_land=STRtree(empty+[Point(s['x'],s['z']).buffer(50) for s in stations])
def footprints():
    window=set()
    for line in gzip.open(D/'bldgs'/'window.gz'):
        ring=tuple((round(x,6),round(y,6)) for x,y in json.loads(line))
        if near(xy(*ring[0]))[0]<700:window.add(ring)
    for ring in sorted(window):
        yield [xy(x,y) for x,y in ring]
lots=collections.defaultdict(list)
buildings=[]
def add(poly,key,t,source):
    if poly is None:return
    center=poly.centroid
    pos=center.coords[0]
    dist,idx=near(pos)
    if dist>600 or (dist>250 and poly.area<700):return
    crossings=barriers.query(poly,predicate='intersects')
    if crossings.size:
        if source=='infill':return
        rem=poly.difference(sh.union_all(barriers.geometries.take(crossings)).buffer(.45))
        if rem.is_empty:return
        part=max(sh.get_parts(rem),key=lambda p:p.area)
        if part.area<poly.area*.64 or part.geom_type!='Polygon' or part.interiors:return
        poly=clean(part,.22)
        if poly is None or barriers.query(poly,predicate='intersects').size:return
        pos=poly.centroid.coords[0]
        dist,idx=near(pos)
    x,z=pos
    u,v,w,h=poly.bounds
    cells=[(i,j) for i in range(int(u//50),int(w//50)+1) for j in range(int(v//50),int(h//50)+1)]
    if any(poly.intersects(p) for cell in cells for p in lots[cell]):return
    for cell in cells:lots[cell].append(poly)
    p=ring(poly)
    arr=np.array(p)
    edges=np.roll(arr,-1,axis=0)-arr
    lens=np.linalg.norm(edges,axis=1)
    normal=np.stack((-edges[:,1],edges[:,0]),axis=1)/lens[:,None]
    facing=route_xyz[idx,::2]-pos
    front=int(np.argmax((normal@facing)*np.minimum(lens,10)**.5))
    use=t.get('building','yes')
    if use=='yes':use='commercial' if dist<47 else 'residential'
    levels=2+(poly.area>140)+(poly.area>450)+(use in ('commercial','apartments','office','hotel','retail'))
    if 'plaza' in name(t).lower():levels=min(8,levels+2)
    if use in ('garage','warehouse','shed','hut','roof'):levels=1
    if t.get('building:levels','').isdigit():levels=max(1,int(t['building:levels']))
    obj=dict(id=key,poly=p,base=round(float(ground(np.array([pos]))[0]),1),h=levels*3.5,levels=levels,use=use,name=name(t),source=source,front=front,dist=round(dist),shops=[])
    chunk(x,z)['buildings'].append(obj)
    buildings.append((poly,obj))
for e in read('bld'):
    if e['tags']['building']!='no' and e['tags'].get('public_transport')!='station':
        add(clean(Polygon(geom(e))),e['id'],e['tags'],'osm')
for i,p in enumerate(footprints()):
    add(clean(Polygon(p)),f'm{i}',{},'ml')
# Place a frontage only in a built-up gap, beyond the outer service lane.
existing=STRtree([p for p,b in buildings])
places=STRtree([p for p,t,k in shops if k!='bus_stop'])
for side,road in enumerate(axes):
    for m in range(105,int(road.length)-65,14):
        center=np.array(road.interpolate(m).coords[0])
        fwd=np.array(road.interpolate(m+5).coords[0])-road.interpolate(m-5).coords[0]
        fwd/=np.linalg.norm(fwd)
        left=np.array([fwd[1],-fwd[0]])
        for setback in (22,30,38,46):
            q=center+setback*left
            lot=Polygon([q+u*fwd+v*left for u,v in ((-6,-7),(6,-7),(6,7),(-6,7))])
            if existing.query(lot,predicate='dwithin',distance=2).size:break
            if open_land.query(lot,predicate='intersects').size:break
            if barriers.query(lot,predicate='intersects').size:continue
            if not places.query(lot,predicate='dwithin',distance=22).size:
                if not all(existing.query(Point(q+k*fwd),predicate='dwithin',distance=36).size for k in (-37,37)):break
            add(clean(lot),f'i{side}-{m}',{},'infill')
            break
tree=STRtree([p for p,b in buildings])
for point,t,kind in shops:
    i=tree.nearest(point)
    poly,obj=buildings[i]
    if poly.distance(point)>22:continue
    # Never move a shop across a carriageway to find a wall.
    connector=LineString([point,poly.centroid])
    if kind!='bus_stop' and any(connector.crosses(axis) for axis in axes):continue
    p=obj['poly']
    edge=obj['front']
    # Use a side-street entrance when the mapped place is clearly on that side.
    edges=[LineString([q,p[(j+1)%len(p)]]) for j,q in enumerate(p)]
    if not poly.contains(point) or obj['dist']>60:
        edge=min(range(len(p)),key=lambda j:edges[j].distance(point)+(0 if j==edge else 4)+max(0,4-edges[j].length))
    line=edges[edge]
    f=round(max(.1,min(.9,line.project(point,normalized=True))),2)
    ur=without_phone(t.get('name:ur') or (t.get('name','') if re.search('[؀-ۿ]',t.get('name','')) else ''))
    if not any(s['name']==name(t) and s['kind']==kind for s in obj['shops']):
        obj['shops'].append(dict(name=name(t),nameUr=ur,kind=kind,edge=edge,t=f))
for poly,obj in buildings:
    for edge in {s['edge'] for s in obj['shops']}:
        group=sorted((s for s in obj['shops'] if s['edge']==edge),key=lambda s:s['t'])
        if len(group)>1:
            for j,s in enumerate(group):s['t']=round((j+.5)/len(group),3)
export()
# Publish only a complete Metro. A live preview must never load unplaced supports.
import subprocess,sys
subprocess.run([sys.executable,'-I','tools/map/median.py'],check=True)
subprocess.run([sys.executable,'-I','tools/map/supports.py','--stdin'],
               input=json.dumps(metro_data),text=True,check=True)
print(collections.Counter(b['source'] for p,b in buildings),sum(len(b['shops']) for p,b in buildings))
print('stretch',sum(-5600<p.centroid.y<-3900 for p,b in buildings),sum(len(b['shops']) for p,b in buildings if -5600<p.centroid.y<-3900))
