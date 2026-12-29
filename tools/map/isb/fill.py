"""Fill the view from saved road cells. Do not rebuild or move a road."""
from collections import Counter, defaultdict
import gzip
import json
import math
from pathlib import Path
import sys

import shapely as sh
from shapely import LineString, Point, Polygon, STRtree

import loop
from make import OUT, empty, reserves, source, town
from plots import Space, frame

ROOT = source.ROOT/'isb'
RANGE = 150
PHOTO = {558462746:4, 23547040:5}  # EOBI Plaza and Beverly Centre. See docs/ISB.md.
DOCUMENT = {23511383:17}  # OGDCL tender, ground plus 16
STATIONS = {707559479,707559477,707559476,707559475,707559471}
LANDMARKS = {472380415,472383520,472380420,472383521,472383522,556429376,556429377,23520214}
METRO_CUT = LineString([(1949,-13884),(2062,-13956)]).buffer(4)
# The wooded slope immediately behind the prayer hall extends beyond the road buffer.
FOOT = sh.box(-3000,-14750,-2230,-14100)
OPEN = {'park','grass','pitch','playground','cemetery','grave_yard','recreation_ground',
        'garden','meadow','forest','wood','scrub'}
CAMPUS = {'education','school','college','university','hospital','government','civic','institutional'}
PLOTS = {'villa','flats','office','glass','government'}


def read(name):
    return json.loads((OUT/(name+'.json')).read_bytes())


def polygon(rings):
    return sh.affinity.scale(Polygon(rings[0],rings[1:]),.01,.01,origin=(0,0))


def cut(p,tree,gap=.10):
    hits = tree.query(p,predicate='dwithin',distance=gap)
    if len(hits):
        p = p.difference(sh.union_all(tree.geometries[hits]).buffer(gap,quad_segs=2))
    return p


def bases(cells,index,city,south):
    masks = [*reserves()]
    rows = defaultdict(dict)
    for name,c in cells.items():
        for i,k,run in c['edges']:
            rows[i].update({k+j:(x/100,z/100) for j,(x,z,_) in enumerate(run)})
        for r in c['asphalt']+c['walks']+[r for i,r in c['junctions']]:
            masks.append(polygon(r))
        for p,(kind,_) in zip(c['poles'],c.get('supports',[]),strict=True):
            masks.append(Point(p[0]/100,p[1]/100).buffer(2.5 if kind=='tower' else .3))
        if not south or int(name.split('_')[1])>=-56:
            c['areas'] = []
            c['plots'] = []
        else:
            masks.extend(polygon(a[1]) for a in c['areas'])
            masks.extend(polygon([p[0]]) for p in c['plots'])
    for ring,(tag,owner) in zip(city['spaces'],city['owners']):
        if tag=='back' and owner in index['replaceBacks']:
            continue
        if any(z<-6300 for x,z in ring):
            masks.append(Polygon(ring).buffer(0))
    for rid,(w,pts) in city['roads'].items():
        if rid.split('-')[0].isdigit() and int(rid.split('-')[0]) in source.WAYS:
            continue
        if any(z<-6300 for x,z in pts):
            masks.append(LineString(pts).buffer(w/2,quad_segs=3))
    for route in city['routes'].values():
        if len(route)>1 and any(r[2]<-6300 for r in route):
            masks.append(Polygon([r[1:3] for r in route]+[r[4:] for r in route[::-1]]).buffer(0))
    lines = [LineString([p for _,p in sorted(rows[i].items())]) for i in range(len(rows))]
    return masks,lines


def context(data,streets,masks):
    details = json.loads((ROOT/'green.json').read_bytes())['elements']
    areas = {}
    masks.append(METRO_CUT)
    for e in data['bld']:
        if special(e):
            masks.append(Polygon(town.geom(e)).buffer(2 if e['id'] in STATIONS else .25))
    for e in data['poi']+details:
        if e['type']!='way' or len(e.get('geometry',[]))<2:
            continue
        t = e['tags']
        l = LineString(town.geom(e))
        if not len(streets.query(l,predicate='dwithin',distance=450)) and not l.is_ring:
            continue
        if t.get('highway')=='busway':
            masks.append(l.buffer(6,quad_segs=3))
        elif t.get('public_transport')=='platform':
            masks.append(Polygon(l).buffer(2) if l.is_ring else l.buffer(5))
        elif 'waterway' in t:
            masks.append(l.buffer(6 if t['waterway']=='river' else 2.5))
        elif t.get('natural')=='tree_row':
            areas[e['id']] = ('tree_row',l.buffer(2.2,cap_style='flat'))
        elif l.is_ring:
            p = Polygon(l).buffer(0)
            tpe = t.get('natural') or t.get('leisure') or t.get('landuse') or t.get('amenity')
            if tpe in ('water','parking','parking_space'):
                masks.append(p)
            elif tpe in OPEN|CAMPUS|{'commercial','retail'}:
                areas[e['id']] = (tpe,p)
    # Keep the real approaches, side lanes and mapped footpaths clear.
    for way in data['roads']:
        k = way['id']
        if k in source.WAYS or len(way['geometry'])<2:
            continue
        line = LineString(town.geom(way))
        if not len(streets.query(line,predicate='dwithin',distance=400)):
            continue
        cls = way['tags']['highway']
        radius = {'path':1,'steps':1,'footway':1,'cycleway':1,'service':1.8,
                  'primary':5,'secondary':3.25,'trunk':7,'busway':6}.get(cls,2.2)
        masks.append(line.buffer(radius,quad_segs=2))
    return areas


def special(e):
    # Reserve these locations for their own models, never a generic front.
    t,k = e['tags'],e['id']
    if k in STATIONS:
        return 'metro'
    if k in LANDMARKS:
        return 'landmark'
    if k==838190456:
        return 'mausoleum'
    if k==460568003:
        return 'dhaba'
    if k==1596772776 or t.get('amenity')=='fuel':
        return 'petrol'
    if (t.get('amenity')=='place_of_worship' or t['building'] in ('church','mosque')
        or any(w in town.names(t)[0].lower() for w in ('mosque','masjid'))):
        return 'place_of_worship'


def outlines(data,south):
    # A mapped building has priority over the satellite roof in the same place.
    for e in data['bld']:
        if special(e) or e['tags']['building'] in ('no','roof','gazebo','grandstand','stadium','construction'):
            continue
        yield Polygon(town.geom(e)).buffer(0),e['id'],e['tags']
    for key in (['123102313'] if south else ['123102313','123102311']):
        with gzip.open(ROOT/(key+'.gz')) as f:
            for row in f:
                coords = json.loads(row)
                if south and coords[0][1]>33.704:
                    continue
                yield Polygon([town.xy(*p) for p in coords]).buffer(0),0,{}


def style(key,t,p,zone):
    name = town.names(t)[0].lower()
    use = t.get('building','yes')
    if use in ('yes','residential','detached','semidetached_house'):
        use = 'education' if zone in CAMPUS else zone if zone in ('retail','commercial') else 'house'
    floors = t.get('building:levels','')
    count = int(floors) if floors.isdigit() and int(floors)>0 else DOCUMENT.get(key,PHOTO.get(key))
    provenance = 'tag' if floors.isdigit() and int(floors)>0 else 'document' if key in DOCUMENT else 'photo' if key in PHOTO else 'estimate'
    x,z = p.centroid.coords[0]
    if key==158530805 and x<-100:
        # Service way 1157791810 separates the west wing from the tower.
        use,model,estimate = 'office','office',4
    elif key in (158530805,23511383,23511360,23554912,1094064531):
        use,model,estimate = ('government' if key==23511360 else 'office'),'glass',10
    elif key==1596772827:
        # The map gives the practice use, but no distinct clinic building type.
        use,model,estimate = 'dentist','villa',3
    elif key in (154535081,1430855442) or t.get('amenity')=='library':
        use,model,estimate = t.get('amenity','government'),'government',3
    elif t.get('amenity')=='marketplace':
        use,model,estimate = 'marketplace','office',3
    elif use in CAMPUS or use=='embassy' or any(s in name for s in ('school','college','hospital','ministry')):
        model = 'government'
        estimate = 3 if p.area>650 else 2
    elif use=='apartments' or 'flats' in name or 'apartments' in name:
        model = 'flats'
        estimate = 4
    elif key==558462746 or 'tower' in name or (count or 0)>9:
        model = 'glass'
        estimate = 9
    elif -1390<x<2550 and abs(z+12034+.624*(x+1027))<145 and use not in ('school','hospital','embassy'):
        use,model,estimate = 'commercial','office',6 if p.area>650 else 4
    elif use in ('retail','commercial','office','hotel') or 'plaza' in name or math.dist((x,z),(928,-7494))<168:
        model = 'office'
        estimate = 4
    elif p.area>560 and (z>-8800 or z<-11900):
        model = 'flats'
        estimate = 4
    else:
        model = 'villa'
        estimate = 3 if p.area>235 else 2
    return use,model,count or estimate,provenance


def fronts(p,streets):
    # The closest point can be the very end of a short slip. Keep the
    # interval inside the street even for a plot behind the junction.
    i = int(streets.nearest(p.centroid))
    line = streets.geometries[i]
    s = line.project(p.centroid)
    local,_ = frame(line,s)
    side = 1 if local(*p.centroid.coords[0])[1]>0 else -1
    along = [local(x,z)[0] for x,z in p.exterior.coords]
    width = min(max(along)-min(along),line.length)
    start = max(0,min(s-width/2,line.length-width))
    return i,side,round(start*100),round((start+width)*100)


def walls(q):
    if q.interiors:
        c = Polygon(q.interiors[0]).representative_point()
        x,z,u,v = q.bounds
        for half in (sh.box(x,z,c.x-.05,v),sh.box(c.x+.05,z,u,v)):
            for part in town.parts(sh.intersection(q,half,grid_size=.01)):
                yield from walls(part)
    else:
        yield q


def buildings(cells,streets,data,masks,zones,south):
    blocked = STRtree(masks)
    zone_ids = [k for k,(kind,p) in zones.items() if kind not in OPEN]
    zone_tree = STRtree([zones[k][1] for k in zone_ids])
    open_tree = STRtree([p for kind,p in zones.values() if kind in OPEN])
    taken = Space()
    added = []
    for outline,key,tags in outlines(data,south):
        if outline.is_empty or outline.area<12:
            continue
        if south and outline.centroid.y<-11200:
            continue
        if not len(streets.query(outline,predicate='dwithin',distance=RANGE)):
            continue
        if not key and len(open_tree.query(outline.centroid,predicate='within')):
            continue
        p = cut(outline.simplify(.15 if key else .40),blocked,.25)
        if p.area<outline.area*(.18 if key else .55):
            continue
        # Walls that touch in the source need a small separation on the cm grid.
        neighbours = set(q for block in taken.blocks(p) for q in block if q.intersects(p))
        if neighbours:
            p = p.difference(sh.union_all(list(neighbours)).buffer(.09,quad_segs=2))
        if p.area<outline.area*(.18 if key else .55):
            continue
        p = sh.set_precision(p.buffer(-.045,join_style='mitre'),.01)
        for q in town.parts(p):
            if q.area<12 or q.buffer(-1).is_empty or taken.hits(q):
                continue
            if south and q.centroid.y<-11200:
                continue
            # A courtyard stays clear. Split through a hole instead of roofing it.
            for part in walls(q):
                if part.area<12 or taken.hits(part):
                    continue
                near = zone_tree.query(part.centroid,predicate='within')
                zone = zones[zone_ids[min(near,key=lambda j:zone_tree.geometries[j].area)]][0] if len(near) else ''
                use,model,n,why = style(key,tags,part,zone)
                i,side,a,b = fronts(part,streets)
                if b<=a:
                    continue
                sure = (.90 if key else .68)-(.10 if part.area<.98*outline.area else 0)
                cell = town.cell(*part.centroid.coords[0])
                cells[cell]['plots'].append([town.ring(part.exterior),i,side,a,b,n,use,'osm' if key else 'ms',
                                             round(sure,2),model,key,why])
                taken.reserve(part)
                added.append(part)
    masks.extend(added)


def species(p):
    x,z = p.centroid.coords[0]
    if z<-13900:
        return 'pine'
    return 'eucalyptus' if z>-11000 and x>500 else 'paper mulberry'


def green(cells,index,streets,masks,zones,south):
    # Store patches by cell. Never put a row through a real house, lane or stop.
    planned = []
    coverage = [FOOT] if not south else []
    for i,line in enumerate(streets.geometries):
        e = index['edges'][i]
        if south and line.bounds[3]<-11350:
            continue
        coverage.append(line.buffer(RANGE,quad_segs=5))
        if e[5] not in ('primary','trunk','tertiary') or line.length<38 or e[15] in source.MOUTHS:
            continue
        if e[5]=='tertiary' and e[3] not in ('Mir Chakar Khan Road','Tipu Sultan Road','Nusrat Fateh Ali Khan Road'):
            continue
        if e[15] not in loop.SOUTH+loop.NORTH and e[3] not in ('Islamabad Expressway','Srinagar Highway','Faisal Avenue','Jinnah Avenue',
                         'Mir Chakar Khan Road','Tipu Sultan Road','Nusrat Fateh Ali Khan Road'):
            continue
        w = e[6]/2+e[11]
        # Left verge only, outside each carriageway. Stop short at junctions.
        radius = w+(8 if e[5]=='trunk' else 5)
        side = line.offset_curve(-radius,quad_segs=3)
        row = side.buffer(2.4,cap_style='flat').difference(Point(line.coords[0]).buffer(13))
        row = row.difference(Point(line.coords[-1]).buffer(13))
        planned.append((1,'tree_row',row,0))
        if e[5]!='tertiary':
            wide = line.buffer(-(w+18 if e[5]=='trunk' else w+11),single_sided=True,quad_segs=3)
            planned.append((4,'grass',wide,0))
    for k,(kind,p) in zones.items():
        if kind in OPEN:
            priority = 0 if kind in ('tree_row','pitch','playground','cemetery','grave_yard') else 2
            planned.append((priority,kind,p,k))
    # Median grass only where opposite carriageways leave a gap. Avoid bus lanes.
    for a,b in [((19910433,1164110036),(8891351,)),((279034763,),(158494586,)),
                ((1164110044,809715979),(279034761,)),((23014000,1164110046),(23046822,)),
                ((1164110045,-1164110045),(723381366,-723381366)),(loop.NORTH,loop.SOUTH)]:
        def belt(keys):
            return sh.union_all([streets.geometries[e[0]].buffer(17,cap_style='flat')
                                 for e in index['edges'] if e[15] in keys])
        planned.append((3,'grass',belt(a).intersection(belt(b)),0))
    plan = sorted((item for item in planned if not item[2].is_empty),key=lambda item:(item[0],item[2].area))
    areas = STRtree([p for _,_,p,_ in plan])
    hard = STRtree(masks)
    view = STRtree(coverage)
    tiles = set()
    for p in coverage:
        x,z,u,v = p.bounds
        for i in range(math.floor(x/200),math.ceil(u/200)):
            for j in range(math.floor(z/200),math.ceil(v/200)):
                if not south or j>=-56:
                    tiles.add((i,j))
    for i,j in sorted(tiles):
        tile = sh.box(i*200,j*200,i*200+200,j*200+200)
        hits = sorted(areas.query(tile,predicate='intersects'))
        if not hits:
            continue
        free = sh.union_all(view.geometries[view.query(tile)]).intersection(tile)
        nearby = hard.query(tile,predicate='dwithin',distance=.4)
        blocks = sh.union_all([p.intersection(tile.buffer(1)) for p in hard.geometries[nearby]])
        free = free.difference(blocks.buffer(.30,quad_segs=2))
        for h in hits:
            priority,kind,p,k = plan[h]
            patch = sh.set_precision(p.intersection(free),.01)
            if patch.is_empty:
                continue
            for part in town.parts(patch):
                if part.area<10 or part.buffer(-.6).is_empty:
                    continue
                if kind=='tree_row' and part.area<32:
                    continue
                rings = [town.ring(part.exterior)]+[town.ring(r) for r in part.interiors]
                tree = species(part) if kind in ('wood','forest','park','garden','tree_row','recreation_ground') else None
                cells[f'{i}_{j}']['areas'].append([kind,rings,k,tree])
            free = free.difference(patch.buffer(.07,quad_segs=2))


def fill(city,south):
    index = read('index')
    cells = defaultdict(empty,{name:read(name) for name in index['cells']})
    masks,lines = bases(cells,index,city,south)
    data = source.data()
    streets = STRtree(lines)
    zones = context(data,streets,masks)
    index['reservedSites'] = [[e['id'],special(e)] for e in data['bld']
                              if special(e) and len(streets.query(Polygon(town.geom(e)),predicate='dwithin',distance=RANGE))]
    buildings(cells,streets,data,masks,zones,south)
    green(cells,index,streets,masks,zones,south)
    print('Buildings',Counter(p[9] for c in cells.values() for p in c['plots'] if len(p)>9))
    print('Floors',Counter(p[11] for c in cells.values() for p in c['plots'] if len(p)>9))
    print('Areas',Counter(a[0] for c in cells.values() for a in c['areas'] if len(a)>3))
    names = sorted(name for name,c in cells.items() if any(c.values()))
    for name in set(index['cells'])-set(names):
        (OUT/(name+'.json')).unlink()
    index['cells'] = names
    for name in ['index',*names]:
        item = index if name=='index' else cells[name]
        (OUT/(name+'.json')).write_text(json.dumps(item,ensure_ascii=False,separators=(',',':'),allow_nan=False)+'\n')


if __name__=='__main__':
    fill(json.loads(Path(sys.argv[1]).read_bytes()),south='--south' in sys.argv)
