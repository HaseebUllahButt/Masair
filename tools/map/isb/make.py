"""Make the inactive Islamabad region with the town projection, surfaces and plot rules."""
from collections import Counter, defaultdict
import gzip
import json
import math
from pathlib import Path
import sys

import shapely as sh
from shapely import LineString, Point, Polygon, STRtree
from shapely.ops import substring

import source
import loop
from grade import heights, layer, extend, SEVENTH

sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'town'))
import build as town
from streets import direction, dimensions

OUT = town.MAP/'isb'


def streets(city,ways):
    town.MOUTHS.update(source.MOUTHS)
    joins, cuts, lines = {}, [], {}
    for key in source.WAYS:
        line = LineString(town.geom(ways[key]))
        if key in source.MOUTHS:
            p, join, y, cut = town.mouth(city,key)
            joins[p] = (join,y)
            cuts.append(cut)
            d = line.project(Point(p))
            end = source.MOUTHS[key][1]
            pts = list((substring(line,d,line.length) if end==0 else substring(line,0,d)).coords)
            pts[end] = p
            line = LineString(pts)
        if ways[key]['tags'].get('oneway')=='-1':
            line = line.reverse()
        lines[key] = [town.snap(p) for p in line.coords]
    counts = Counter(p for pts in lines.values() for p in pts)
    edges = []
    for k,pts in lines.items():
        a = 0
        for i in range(1,len(pts)):
            if i==len(pts)-1 or counts[pts[i]]>1:
                line = LineString(pts[a:i+1])
                if line.length:
                    edges.append((k,ways[k]['tags'],town.sample(line)))
                a = i
    return edges, joins, sh.union_all(cuts)


def buildings(data):
    for e in data['bld']:
        yield Polygon(town.geom(e)).buffer(0),'osm',e['tags']
    with gzip.open(source.ROOT/'bldgs/window.gz') as f:
        for row in f:
            coords = json.loads(row)
            if coords[0][1]>33.66:
                yield Polygon([town.xy(*p) for p in coords]).buffer(0),'ms',{}


def reserves():
    # Model front centres, clockwise from north, then width and depth.
    for x,z,heading,w,d in [(-1383.3,-11898.3,148.2,178,75.5),(-655.4,-12340.8,147.4,39.7,65.2),
                            (-700.5,-12312.5,148,33.9,63.1),(-122.9,-12668.8,147.1,31,73.8),
                            (-2391.2,-14387.1,76,136,260)]:
        nx,nz = math.sin(math.radians(heading)), -math.cos(math.radians(heading))
        yield Polygon([(x+a*nz+b*nx,z-a*nx+b*nz) for a,b in [(-w/2,0),(w/2,0),(w/2,-d),(-w/2,-d)]])
    yield Point(310,-10329).buffer(29)


def profile(k,t,line,join,houses):
    cls = t['highway']
    if cls in ('primary','primary_link','trunk','trunk_link','secondary','secondary_link','tertiary','tertiary_link') or join:
        one = direction(t)
        fallback = 1 if cls.endswith('_link') and one else 3 if cls=='primary' else 2
        count = int(t.get('lanes',fallback))
        width,source = (4 if count==1 else 3.25*count), ('lanes' if 'lanes' in t else 'class')
        if join:
            width,source = join[3],'mouth'
        speed = t.get('maxspeed','')
        # No assumed footpath inside the two south tunnel approaches.
        walk = 0 if cls.startswith('trunk') or cls.endswith('_link') or layer(k,t) or k in (23657587,386695980) else .9
        return [width,count,one,int(speed) if speed.isdigit() else 60 if cls=='primary' else 40,
                t.get('surface','asphalt'),walk,walk],source
    return dimensions(line,t,join,houses)


def empty():
    return dict(edges=[],junctions=[],asphalt=[],walks=[],plots=[],areas=[],poles=[],wires=[],places=[])


def paving(cells,index,edges,joins,cuts,profiles,reserved,y,signals):
    # Keep existing node numbers. Only append the new level boundaries.
    start = next(i for i,(k,_,_) in enumerate(edges) if k in loop.WAYS)
    extra,attrs = edges[start:],profiles[start:]
    del edges[start:],profiles[start:]
    degree = Counter(p for _,_,pts in edges for p in (pts[0],pts[-1]))
    extend(edges,profiles)
    for _,t,pts in edges:
        if 'extension' in t:
            for p in (pts[0],pts[-1]):
                degree.setdefault(p,2)
    assert len(edges)==521 and len(degree)==397
    index['loopWays'] = loop.WAYS
    index['loopEnds'] = loop.CLOSED
    degree.update(p for _,_,pts in extra for p in (pts[0],pts[-1]))
    edges.extend(extra)
    profiles.extend(attrs)
    circles = {p for _,t,pts in edges if t.get('junction')=='roundabout' for p in (pts[0],pts[-1])}
    ids = {p:i for i,p in enumerate(degree)}
    for p,i in ids.items():
        kind = ('join' if p in joins else 'roundabout' if p in circles else 'signal' if p in signals
                else 'end' if degree[p]==1 else 'plain')
        index['nodes'].append([i,*town.cm(p),y[p],kind,joins[p][0] if p in joins else None])
    road,outer,nodes = defaultdict(list),defaultdict(list),defaultdict(dict)
    # At the east end of the Jinnah flyover the slip and bridge centres
    # run only 8 m apart. Leave 25 cm for the wall beside the rising deck.
    # End the cut before the circle, where the full deck clears the slip.
    walls = {}
    for j,(key,_,track) in enumerate(edges):
        if key in (158493318,1008712784):
            line = LineString(track if key==1008712784 else track[::-1])
            walls[key] = substring(line,0,155).buffer(profiles[j][0][0]/2+.25)
    for i,(k,t,pts) in enumerate(edges):
        line = LineString(pts)
        attrs,width_source = profiles[i]
        w,walk = attrs[0],attrs[-1]
        level = layer(k,t)
        line = line.simplify(.025)
        soft = town.ridden(line).simplify(.025)
        asphalt = line.buffer(w/2,quad_segs=6).union(soft.buffer(w/2,quad_segs=6))
        paved = asphalt if not walk else line.buffer(w/2+walk,quad_segs=6).union(soft.buffer(w/2+walk,quad_segs=6))
        if k in (158494909,158494589):
            wall = walls[158493318 if k==158494909 else 1008712784]
            asphalt = asphalt.difference(wall)
            paved = paved.difference(wall)
        for p,q in [(pts[0],pts[1]),(pts[-1],pts[-2])]:
            if p in joins:
                lip = LineString([p,[a+(a-b)*7/math.dist(p,q) for a,b in zip(p,q)]])
                asphalt = paved = asphalt.union(lip.buffer(w/2,cap_style='flat'))
            if degree[p]>2:
                nodes[level][p] = max(nodes[level].get(p,0),w*.8)
        road[level].append(asphalt)
        outer[level].append(paved)
        keys = []
        for j,(a,b) in enumerate(zip(pts,pts[1:])):
            name = town.cell((a[0]+b[0])/2,(a[1]+b[1])/2)
            if not keys or name!=keys[-1]:
                keys.append(name)
                cells[name]['edges'].append([i,j,[[*town.cm(a),y[a]]]])
            cells[name]['edges'][-1][2].append([*town.cm(b),y[b]])
        index['edges'].append([i,ids[pts[0]],ids[pts[-1]],*town.names(t),t['highway'],*attrs,keys,width_source,-k if 'extension' in t else k])
        if level or k in SEVENTH or t.get('layer')=='-1':
            index['structures'].append([i,level,'bridge' if level>0 else 'underpass' if level<0 else 'approach'])

    footprints = []
    for level in sorted(road,key=abs):
        # Use the town cell cutter. Clip each kind separately, then assign
        # shared faces on the integer grid, including holes at narrow forks.
        asphalt = sh.difference(sh.union_all(road[level],grid_size=.01),cuts,grid_size=.01)
        paved = sh.difference(sh.union_all(outer[level],grid_size=.01),cuts,grid_size=.01)
        nearby = reserved.query(paved,predicate='intersects')
        paved = paved.difference(sh.union_all(reserved.geometries[nearby]).buffer(.04))
        footprints.extend([asphalt,paved])
        def add(poly,kind,owner=None):
            if poly.is_empty:
                return
            for name,rings in town.tiles(poly):
                cell = cells[name]
                if level:
                    cell.setdefault('levels',[]).append([kind,len(cell[kind]),1,level])
                cell[kind].append(rings if owner is None else [owner,rings])
        add(asphalt,'asphalt')
        add(paved.difference(asphalt),'walks')
        for p,r in nodes[level].items():
            add(Point(p).buffer(r,quad_segs=4).intersection(asphalt),'junctions',ids[p])
    seams(cells,edges,y)
    return sh.union_all(footprints)


def seams(cells,edges,y):
    # Split all levels on one cm grid. At the end of a bridge the approach,
    # neighbouring slip and deck can share a cap. Keep that surface only once.
    lines = defaultdict(list)
    for k,t,pts in edges:
        lines[layer(k,t)].append(LineString([(x,z,y[x,z]/100) for x,z in pts]))
    trees = {level:STRtree(ls) for level,ls in lines.items()}
    # At a tunnel mouth the rounded end of a surface footpath can wrap
    # across the whole lower road. The far tip of that face may lie nearer
    # an unrelated street overhead. Use the shared end to identify it.
    ends = {p for k,t,pts in edges if layer(k,t)==0 for p in (pts[0],pts[-1])}
    portals = [Point(x*100,z*100) for k,t,pts in edges if layer(k,t)<0
               for x,z in (pts[0],pts[-1]) if (x,z) in ends]
    for cell in cells.values():
        tiers = {(kind,i):level for kind,start,n,level in cell.pop('levels',[]) for i in range(start,start+n)}
        metadata,shapes = [],[]
        for kind in ('junctions','asphalt','walks'):
            for i,rings in enumerate(cell[kind]):
                owner = None
                if kind=='junctions':
                    owner,rings = rings
                metadata.append((tiers.get((kind,i),0),kind,owner))
                shapes.append(Polygon(rings[0],rings[1:]))
            cell[kind] = []
        tree = STRtree(shapes)
        grid = sh.union_all([p.boundary for p in shapes],grid_size=1)
        parts = defaultdict(list)
        for face in sh.get_parts(sh.polygonize(sh.get_parts(grid))):
            p = face.representative_point()
            if p.distance(face.boundary)<1 and face.area>16:
                p = Point(sh.maximum_inscribed_circle(face,tolerance=1).coords[0])
            matches = sorted(tree.query(p,predicate='within'))
            if len(matches)<2:
                if len(matches):
                    parts[metadata[matches[0]]].append(face)
                continue
            q = Point(p.x/100,p.y/100)
            heights = []
            for j in matches:
                level,kind,owner = metadata[j]
                if level == 0 and kind == 'walks' and any(
                        metadata[i][:2] == (-1,'asphalt') for i in matches):
                    # Half of 9.75 m plus the 90 cm pavement, in centimetres.
                    if any(face.distance(end) < 578 for end in portals):
                        continue
                roads = trees[level]
                line = roads.geometries[roads.nearest(q)]
                h = line.interpolate(line.project(q)).z
                if all(abs(h-prev)>5.5 for prev in heights):
                    parts[level,kind,owner].append(face)
                    heights.append(h)
        for (level,kind,owner),pieces in sorted(parts.items()):
            first = len(cell[kind])
            for p in town.parts(sh.coverage_union_all(pieces)):
                rings = [[[round(x),round(z)] for x,z in r.coords[:-1]] for r in [p.exterior,*p.interiors]]
                cell[kind].append(rings if owner is None else [owner,rings])
            if level:
                cell.setdefault('levels',[]).append([kind,first,len(cell[kind])-first,level])

def verges(cells,edges,data,area,city):
    # Only public road names. Omit home and business labels and contact details.
    streets = STRtree([LineString(pts) for _,_,pts in edges])
    grounds,keep,campuses = [],[],[]
    for e in data['poi']:
        t = e['tags']
        if 'lat' in e:
            x,z = town.xy(e['lon'],e['lat'])
            if t.get('highway') in ('traffic_signals','motorway_junction','mini_roundabout') and t.get('name'):
                if len(streets.query(Point(x,z),predicate='dwithin',distance=30)):
                    cells[town.cell(x,z)]['places'].append([*town.cm((x,z)),*town.names(t),t['highway'],e['id']])
            continue
        kind = t.get('leisure') or t.get('landuse') or t.get('amenity')
        if kind not in ('park','grass','pitch','playground','cemetery','grave_yard','recreation_ground',
                        'school','college','university','education','garden','meadow'):
            continue
        coords = town.geom(e)
        if len(coords)<4 or coords[0]!=coords[-1]:
            continue
        p = Polygon(coords).buffer(0)
        if not len(streets.query(p,predicate='dwithin',distance=75)):
            continue
        if kind in ('school','college','university','education'):
            campuses.append(p)
        else:
            grounds.append((kind,p,e['id']))
    selected = set(source.WAYS)
    for way in data['roads']:
        if way['id'] in selected:
            continue
        l = LineString(town.geom(way))
        if len(streets.query(l,predicate='dwithin',distance=85)):
            keep.append(l.buffer(1 if way['tags']['highway'] in ('path','steps','footway') else 2,quad_segs=2))

    # Keep mapped spans overhead. A pole is a separate, surveyed point.
    # Where the lane estimate leaves no room for it, omit the support.
    power = json.loads((source.ROOT/'isb/power.json').read_bytes())['elements']
    for e in power:
        kind = e['tags'].get('power')
        if kind in ('tower','pole'):
            p = Point(town.xy(e['lon'],e['lat']))
            radius = 2.5 if kind=='tower' else .3
            if area.distance(p)<=radius+.1 or area.distance(p)>70:
                continue
            footprint = p.buffer(radius)
            if any(footprint.intersects(q) for q in keep):
                continue
            if any(footprint.intersects(q) for q in reserves()):
                continue
            keep.append(footprint)
            c = cells[town.cell(p.x,p.y)]
            c['poles'].append(town.cm((p.x,p.y)))
            c.setdefault('supports',[]).append([kind,e['id']])
        if kind in ('line','minor_line'):
            pts = town.geom(e)
            for a,b in zip(pts,pts[1:]):
                line = LineString([a,b])
                if not len(streets.query(line,predicate='dwithin',distance=70)):
                    continue
                p = line.centroid
                c = cells[town.cell(p.x,p.y)]
                c['wires'].append([town.cm(a),town.cm(b)])
                c.setdefault('powerLines',[]).append(e['id'])

    # Allow green medians only in the strip common to opposite carriageways.
    # Exclude Jinnah Avenue's bus corridor, the live route and all side streets.
    for a,b in [((19910433,1164110036),(8891351,)),((279034763,),(158494586,)),
                ((1164110044,809715979),(279034761,)),((23014000,1164110046),(23046822,)),
                ((1164110045,),(723381366,))]:
        def belt(keys):
            return sh.union_all([LineString(pts).buffer(17,cap_style='flat') for k,t,pts in edges if k in keys])
        grounds.append(('grass',belt(a).intersection(belt(b)),0))

    bounds = sh.union_all([l.buffer(85,quad_segs=4) for l in streets.geometries])
    masks = [*keep,area,*reserves()]
    masks.extend(Polygon(p).buffer(0) for p in city['spaces'] if any(z<-6400 for x,z in p))
    masks.extend(Polygon([r[1:3] for r in rows]+[r[4:] for r in rows[::-1]]).buffer(0)
                 for rows in city['routes'].values() if len(rows)>1 and any(r[2]<-6400 for r in rows))
    free = bounds.difference(sh.union_all(masks).buffer(.12,quad_segs=2))
    for kind,p,key in sorted(grounds,key=lambda g:(not g[2],g[1].area)):
        q = sh.set_precision(p.intersection(free),.01)
        for part in town.parts(q):
            if part.area<4 or part.buffer(-.4).is_empty:
                continue
            for name,rings in town.tiles(part):
                cells[name]['areas'].append([kind,rings,key])
            keep.append(part)
        if not q.is_empty:
            free = free.difference(q.buffer(.06,quad_segs=2))
    return keep,campuses


def build(city):
    data = source.data()
    ways = {w['id']:w for w in data['roads']}
    source.select(ways)
    edges,joins,cuts = streets(city,ways)
    cells = defaultdict(empty)
    index = dict(size=town.SIZE,units='cm',active=False,stage='Islamabad',nodes=[],edges=[],structures=[])
    signals = {town.snap(town.xy(e['lon'],e['lat'])) for e in data['poi']
               if 'lat' in e and e['tags'].get('highway')=='traffic_signals'}
    spaces = [Polygon(p).buffer(0) for p in city['spaces']]
    houses = list(buildings(data))
    tree = STRtree([p for p,_,_ in houses])
    profiles = []
    for k,t,pts in edges:
        join = next((joins[p][0] for p in (pts[0],pts[-1]) if p in joins),None)
        profiles.append(profile(k,t,LineString(pts),join,tree))
    y = heights(edges,joins,town.terrain(),[attrs[0] for attrs,_ in profiles])
    open_space = ('metro track','landmark room')
    reserved = STRtree([p for p,(tag,_) in zip(spaces,city['owners']) if tag not in (*open_space,'back')])
    area = paving(cells,index,edges,joins,cuts,profiles,reserved,y,signals)
    occupied = STRtree(spaces).query(area,predicate='intersects')
    index['replaceBacks'] = sorted({city['owners'][j][1] for j in occupied if city['owners'][j][0]=='back'})
    blockers = [city['owners'][j] for j in occupied if city['owners'][j][0] not in (*open_space,'back')]
    assert not blockers, blockers
    for p in reserves():
        assert p.disjoint(area), (p.centroid, p.intersection(area).area)
    keep,campuses = verges(cells,edges,data,area,city)
    town.place(cells,edges,index,city,houses,keep+list(reserves())+[cuts],campuses,town.ring,town.cell,town.parts)
    index['cells'] = sorted(cells)
    print(len(edges),'edges',len(cells),'cells',Counter(p[7] for c in cells.values() for p in c['plots']))
    OUT.mkdir(exist_ok=True)
    for f in OUT.glob('*_*.json'):
        if f.stem not in cells:
            f.unlink()
    for name,item in [('index',index),*cells.items()]:
        (OUT/(name+'.json')).write_text(json.dumps(item,ensure_ascii=False,separators=(',',':'),allow_nan=False)+'\n')


if __name__=='__main__':
    build(json.loads(Path(sys.argv[1]).read_bytes()))
