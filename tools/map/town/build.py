"""Build town cells from the local city data. See docs/TOWN.md."""
import argparse
import heapq
import gzip
import json
import math
import subprocess
import sys
from collections import Counter, defaultdict
from pathlib import Path

import numpy as np
import shapely as sh
from shapely import LineString, Point, Polygon, STRtree
from shapely.ops import substring

sys.path.insert(1, str(Path(__file__).resolve().parents[1]))
from phones import without_phone
import raja
from plots import place
from streets import WAY_IDS, MOUTHS, lanes, dimensions

DATA = Path('../.pindi-data')
MAP = Path('public/map')
OUT = MAP / 'town'
EXPANDED = False
SIZE = 200
CHOWKS = [(-275.2,-2392.78,7.5)]  # round crossings with an island (src/town/net.js): x, z, radius of the asphalt


def xy(lon, lat):
    return ((lon - 73.065) * 111320 * math.cos(math.radians(33.6)), (33.6 - lat) * 110574)


def cm(p):
    return [round(q * 100) for q in p]


def snap(p):
    return tuple(q / 100 for q in cm(p))


def geom(e):
    return [xy(**p) for p in e['geometry']]


def road_geom(e):
    if EXPANDED:
        return [xy(**p) for p in raja.road_geometry(e)]
    return geom(e)


def read(name):
    return json.loads((DATA / 'osm' / (name + '.json')).read_text())['elements']


def parts(poly):
    if poly.is_empty:
        return
    if poly.geom_type == 'Polygon':
        yield poly
    elif hasattr(poly, 'geoms'):
        for p in poly.geoms:
            yield from parts(p)


def ring(r):
    return [cm(p) for p in r.coords[:-1]]


def cell(x, z):
    return f'{math.floor(x/SIZE)}_{math.floor(z/SIZE)}'


def tiles(poly):
    x, z, u, v = poly.bounds
    for i in range(math.floor(x/SIZE), math.ceil(u/SIZE)):
        for j in range(math.floor(z/SIZE), math.ceil(v/SIZE)):
            b = sh.box(i*SIZE, j*SIZE, (i+1)*SIZE, (j+1)*SIZE)
            for p in parts(sh.intersection(poly, b, grid_size=.01)):
                yield f'{i}_{j}', [ring(p.exterior)] + [ring(r) for r in p.interiors]


def terrain():
    t = json.loads((MAP / 'terrain.json').read_text())
    h = np.fromfile(MAP / 'terrain.bin', '<f4').reshape(t['nz'], t['nx'])

    def height(p):
        u, v = (p[0]-t['x0'])/t['step'], (p[1]-t['z0'])/t['step']
        i, j = math.floor(u), math.floor(v)
        a, b = u-i, v-j
        return float((1-b)*((1-a)*h[j,i]+a*h[j,i+1])+b*((1-a)*h[j+1,i]+a*h[j+1,i+1]))
    return height


def mouth(city, key):
    name, end = MOUTHS[key]
    rows = city['routes'][name]
    kerb = LineString([r[1:3] for r in rows])
    pavement = Polygon([r[1:3] for r in rows]+[r[4:] for r in rows[::-1]]).buffer(0)
    for rid, (w, points) in city['roads'].items():
        if not rid.startswith(str(key)+'-'):
            continue
        p = LineString(points).intersection(kerb)
        if p.is_empty:
            continue
        d = kerb.project(p)
        dist = np.r_[0, np.cumsum(np.linalg.norm(np.diff(kerb.coords, axis=0), axis=1))]
        s, y = (round(float(np.interp(d, dist, values)), 3) for values in np.array(rows).T[[0,3]])
        return snap(p.coords[0]), [name, s, rid, w], y, pavement
    raise ValueError(f'No opening for {key} on {name}')


def ridden(line):
    # The game rounds every bend (Path in src/core/route.js): one point per metre, then a soft mean over 2.2 m.
    # The asphalt must also lie under that rounder line, or a kerb stands inside the lane.
    n = max(2, math.ceil(line.length)+1)
    pts = np.array([line.interpolate(d).coords[0] for d in np.linspace(0,line.length,n)])
    r = math.ceil(2.2*2.6)
    k = np.exp(-np.arange(-r,r+1)**2/(2*2.2**2))
    ends = np.vstack([np.repeat(pts[:1],r,0),pts,np.repeat(pts[-1:],r,0)])
    return LineString(np.column_stack([np.convolve(ends[:,c],k/k.sum(),'valid') for c in (0,1)]))


def sample(line):
    # Preserve each bend. Do not leave tiny fragments at the ends of spans.
    pts = [line.coords[0]]
    for a, b in zip(line.coords, line.coords[1:]):
        n = math.ceil(math.dist(a,b) / 3.96)
        for k in range(1, n+1):
            p = snap([x+(y-x)*k/n for x,y in zip(a,b)])
            if p != pts[-1]:
                pts.append(p)
    return pts


def buildings():
    for e in read('bld'):
        yield Polygon(geom(e)).buffer(0), 'osm', e['tags']
    with gzip.open(DATA / 'bldgs/window.gz') as f:
        for row in f:
            coords = json.loads(row)
            x,z = xy(*coords[0])
            keep = -1780<x<1350 and -5100<z<1250 if EXPANDED else -1450<x<1300 and -5100<z<-1150
            if keep:
                yield Polygon([xy(*p) for p in coords]).buffer(0), 'ms', {}


def roads(city):
    ways = {e['id']: e for e in read('roads')}
    joins, cuts, lines = {}, [], {}
    for key in [*WAY_IDS, *lanes(ways, road_geom, city)]:
        if EXPANDED:
            ways[key]['tags'] = raja.tags(key, ways[key]['tags'])
        line = LineString(road_geom(ways[key]))
        if key in MOUTHS:
            p, join, y, cut = mouth(city, key)
            joins[p] = (join, y)
            cuts.append(cut)
            d = line.project(Point(p))
            line = substring(line, d, line.length) if MOUTHS[key][1] == 0 else substring(line, 0, d)
            coords = list(line.coords)
            coords[MOUTHS[key][1]] = p
            line = LineString(coords)
        if ways[key]['tags'].get('oneway') == '-1':
            line = line.reverse()
        lines[key] = [snap(p) for p in line.coords]
        assert line.hausdorff_distance(LineString(lines[key])) < .02
    if EXPANDED:
        # The survey runs south. Start at the existing Asghar Mall signal.
        way = ways[raja.HOLY]
        line = substring(LineString(geom(way)[::-1]), 0, 200)
        way['tags']['name:en'] = 'Holy Family Road'
        lines[raja.HOLY] = [snap(p) for p in line.coords]
    counts = Counter(p for pts in lines.values() for p in pts)
    edges = []
    for key, pts in lines.items():
        a = 0
        for i in range(1, len(pts)):
            if i == len(pts)-1 or counts[pts[i]] > 1:
                line = LineString(pts[a:i+1])
                if line.length:
                    points = sample(line)
                    assert LineString(points).hausdorff_distance(line) < .02
                    if EXPANDED and key in raja.WALK:
                        points = [points[0], *[snap(raja.gate(p)) for p in points[1:-1]], points[-1]]
                    edges.append((key, ways[key]['tags'], points))
                a = i
    return edges, joins, sh.union_all(cuts)


def heights(edges, joins):
    ground = terrain()
    # Blend the terrain into the fixed ride at the outer kerb.
    corrections = [(q,h-ground(q)) for q,(_,h) in joins.items()]
    def value(p):
        total = weights = 0
        for q, correction in corrections:
            d = math.dist(p,q)
            if d < .01:
                return round(joins[q][1]*100)
            if d < 55:
                weight = (1-d/55)**2/d**2
                weights += weight
                total += weight * correction
        return round(100*(ground(p) + total/(weights+1/55**2)))
    adj = defaultdict(list)
    for _,_,pts in edges:
        for p,q in zip(pts,pts[1:]):
            limit = math.floor(7.5 * math.dist(p,q))
            adj[p].append((q,limit))
            adj[q].append((p,limit))
    y = {p:value(p) for p in adj}
    # Spread limits along the whole graph, including very short shared links.
    for sign in (-1,1):
        queue = [(sign*h,p) for p,h in y.items()]
        heapq.heapify(queue)
        while queue:
            v,p = heapq.heappop(queue)
            if sign*y[p] != v:
                continue
            for q,limit in adj[p]:
                if sign*y[q] > v+limit and q not in joins:
                    y[q] = sign*(v+limit)
                    heapq.heappush(queue,(v+limit,q))
    return y


def names(t):
    n = t.get('name','')
    return without_phone(t.get('name:en', n if n.isascii() else '')), without_phone(t.get('name:ur', '' if n.isascii() else n))


def surfaces(cells, ids, asphalt, paved, cuts, junctions, reserved, materials=()):
    # Node all boundaries together on a centimetre grid before separating them.
    # Independent clips can round a corner two ways and leave overlapping slivers.
    road = sh.set_precision(sh.union_all(asphalt).difference(cuts), .01)
    outer = sh.set_precision(sh.union_all(paved).difference(cuts), .01)
    nearby = reserved.query(outer, predicate='intersects')
    outer = outer.difference(sh.union_all(reserved.geometries[nearby]).buffer(.04))
    limits = [Point(p).buffer(r,quad_segs=4) for p,r in junctions.items()]
    tree = STRtree(limits)
    owners = [ids[p] for p in junctions]
    bounds = [road.boundary,outer.boundary,*[p.boundary for p in limits]]
    bounds.extend(p.boundary for p in materials)
    x,z,u,v = outer.bounds
    for i in range(math.ceil(x/SIZE),math.ceil(u/SIZE)):
        bounds.append(LineString([(i*SIZE,z-10),(i*SIZE,v+10)]))
    for j in range(math.ceil(z/SIZE),math.ceil(v/SIZE)):
        bounds.append(LineString([(x-10,j*SIZE),(u+10,j*SIZE)]))
    borders = sh.union_all(bounds, grid_size=.01)
    sh.prepare(road)
    sh.prepare(outer)
    groups = defaultdict(list)
    for face in sh.get_parts(sh.polygonize(sh.get_parts(borders))):
        q = face.representative_point()
        owner = None
        if road.contains(q):
            hit = tree.query(q,predicate='within')
            if len(hit):
                owner = owners[min(hit)]
            kind = 'asphalt' if owner is None else 'junctions'
        elif outer.contains(q):
            kind = 'walks'
        else:
            continue
        material = next((j for j,p in enumerate(materials) if p.contains(q)),None)
        groups[cell(q.x,q.y),kind,owner,material].append(face)
    for (name,kind,owner,_),faces in groups.items():
        for p in parts(sh.coverage_union_all(faces)):
            rings = [ring(p.exterior)] + [ring(r) for r in p.interiors]
            cells[name][kind].append(rings if owner is None else [owner,rings])
    # Recheck the exported rings, including rounding and holes.
    for name,c in cells.items():
        polys = [Polygon(r[0],r[1:]) for r in c['asphalt']+c['walks']+[r for _,r in c['junctions']]]
        if not polys:
            continue
        if not all(sh.is_valid(polys)):
            raise ValueError(f'Invalid road polygon in {name}')
        if sum(sh.area(polys)) - sh.union_all(polys).area > .01:
            raise ValueError(f'Overlapping road surfaces in {name}')
    return road, outer


def places(cells, edges):
    tree = STRtree([LineString(pts) for _,_,pts in edges])
    areas, blocked = [], []
    for e in read('poi'):
        t = e['tags']
        if 'lat' in e:
            p = Point(xy(e['lon'],e['lat']))
        elif e['type']=='way' and len(e.get('geometry',[]))>1:
            line = LineString(geom(e))
            if not len(tree.query(line,predicate='dwithin',distance=80)):
                continue
            if t.get('power')=='line':
                for a,b in zip(line.coords,line.coords[1:]):
                    c = LineString([a,b]).centroid
                    cells[cell(c.x,c.y)]['wires'].append([cm(a),cm(b)])
            if not line.is_ring:
                continue
            poly = Polygon(line)
            p = poly.centroid
            kind = t.get('leisure') or t.get('landuse') or t.get('amenity')
            if kind in ('park','grass','pitch','playground','cemetery','grave_yard','recreation_ground','school','education','college','military','university'):
                if kind in ('school','education','college','university'):
                    # Campus boundaries may contain mapped classrooms.
                    blocked.append(poly)
                else:
                    areas.append(poly)
                for name,rings in tiles(poly):
                    cells[name]['areas'].append([kind,rings,e['id']])
        else:
            continue
        if not len(tree.query(p,predicate='dwithin',distance=60)):
            continue
        here = cells[cell(p.x,p.y)]
        if t.get('power') in ('pole','tower'):
            here['poles'].append(cm(p.coords[0]))
        en,ur = names(t)
        if (en or ur) and t.get('building') not in ('house','residential','apartments'):
            kind = next((t[k] for k in ('amenity','shop','highway','leisure','place','tourism','office') if k in t), 'place')
            here['places'].append([*cm(p.coords[0]),en,ur,kind,e['id']])
    selected = {key for key,_,_ in edges}
    for e in read('roads'):
        if e['id'] in selected:
            continue
        line = LineString(road_geom(e))
        if len(tree.query(line,predicate='dwithin',distance=65)):
            radius = 1 if e['tags']['highway'] in ('steps','path','footway','pedestrian') else 1.8
            areas.append(line.buffer(radius,quad_segs=3))
    return areas,blocked


def build(city):
    edges, joins, cuts = roads(city)
    y = heights(edges, joins)
    degree = Counter(p for _,_,pts in edges for p in (pts[0],pts[-1]))
    spaces = [Polygon(p).buffer(0) for p in city['spaces']]
    # spots.js distinguishes solid walls from reserved space outside them.
    # The latter forbids more buildings but can include an existing crossing.
    open_space = ('metro track','landmark room')
    reserved = STRtree([p for p,(tag,_) in zip(spaces,city['owners']) if tag not in (*open_space,'back')])
    houses = list(buildings())
    tree = STRtree([a[0] for a in houses])
    circles = {p for _,t,pts in edges if t.get('junction')=='roundabout' for p in [pts[0],pts[-1]]}
    signals = {snap(xy(e['lon'],e['lat'])) for e in read('poi') if 'lat' in e and e['tags'].get('highway')=='traffic_signals'}
    ids = {p:i for i,p in enumerate(degree)}
    cells = defaultdict(lambda: dict(edges=[], junctions=[], asphalt=[], walks=[], plots=[],
                                     areas=[], poles=[], wires=[], places=[]))
    index = dict(size=SIZE, units='cm', nodes=[], edges=[])
    for p, i in ids.items():
        kind = 'join' if p in joins else 'roundabout' if p in circles else 'signal' if p in signals else 'end' if degree[p] == 1 else 'plain'
        index['nodes'].append([i, *cm(p), y[p], kind, joins[p][0] if p in joins else None])
    asphalt, paved, junctions = [], [], {}
    for i,(key,t,pts) in enumerate(edges):
        line = LineString(pts)
        join = next((joins[p][0] for p in (pts[0],pts[-1]) if p in joins),None)
        attrs, source = dimensions(line, t, join, tree)
        review = raja.WIDTHS.get((key,*cm(pts[0]))) if EXPANDED else None
        if review and source not in ('mouth','tag'):
            attrs[0],source = review
            if 'lanes' not in t:
                attrs[1] = 2 if attrs[0]>=5.2 else 1
        if EXPANDED and key == raja.TYRE:
            # Tyre Bazaar carries traffic both ways. Keep the 7.5 m width
            # from the original gap estimate before changing the direction.
            attrs[2] = False
        if EXPANDED and key == raja.HOLY:
            attrs[-2:] = [.9, .9]
        w, walk = attrs[0], attrs[-1]
        # Retain the game’s fixed front row. Narrow the estimate to fit.
        nearest = reserved.nearest(line)
        room = math.floor((line.distance(reserved.geometries[nearest])-.06)*20)/10
        if room<w and source in ('class','gap','lanes','photo','spacing'):
            attrs[0] = w = max(1.8,room)
            source = 'gap'
        if EXPANDED and key in raja.WALK:
            w,source = city['walk']['half'],'arcade'
            t = dict(t,highway='walk')
            walk = 0
            attrs = [w,0,False,10,'paving_stones',0,0]
        line = line.simplify(.025)
        soft = ridden(line).simplify(.025)
        surface = line.buffer(w/2, quad_segs=6).union(soft.buffer(w/2, quad_segs=6))
        outer = line.buffer(w/2+walk, quad_segs=6).union(soft.buffer(w/2+walk, quad_segs=6))
        if EXPANDED and key == raja.HOLY:
            # Number the new street after the existing rings. Allow a bike
            # to turn just before the temporary barrier at the north end.
            index['cuts'] = [i]
            index['stops'] = [i]
            turn = line.interpolate(-9)
            surface = surface.union(turn.buffer(5, quad_segs=8))
            outer = outer.union(turn.buffer(5+walk, quad_segs=8))
        # Bohar narrows west of Urdu Bazar. Carry the kerb inward over
        # twelve metres so a rider leaving the wide section can centre.
        if EXPANDED and key==23013722 and cm(pts[0])==[-70103,-171489]:
            before = index['edges'][-1]
            assert before[15]==key and before[2]==ids[pts[0]]
            def taper(extra):
                a = Point(pts[0]).buffer(before[6]/2+extra,quad_segs=6)
                b = line.interpolate(12).buffer(w/2+extra,quad_segs=6)
                return a.union(b).convex_hull
            surface = surface.union(taper(0))
            outer = outer.union(taper(walk))
        for p, q in [(pts[0],pts[1]),(pts[-1],pts[-2])]:
            if p in joins:
                # Carry the angled opening up to the kerb at both corners.
                d = math.dist(p,q)
                lip = LineString([p, [x+(x-b)*7/d for x,b in zip(p,q)]])
                surface = surface.union(lip.buffer(w/2,cap_style='flat'))
                outer = outer.union(lip.buffer(w/2+walk,cap_style='flat'))
            if degree[p] > 1:
                junctions[p] = max(junctions.get(p,0), w*.8)
        if not EXPANDED or key not in raja.WALK:
            asphalt.append(surface)
            paved.append(outer)
        keys = []
        for k, (a,b) in enumerate(zip(pts,pts[1:])):
            name = cell((a[0]+b[0])/2, (a[1]+b[1])/2)
            if not keys or name != keys[-1]:
                keys.append(name)
                cells[name]['edges'].append([i,k,[[*cm(a), y[a]]]])
            cells[name]['edges'][-1][2].append([*cm(b), y[b]])
        index['edges'].append([i,ids[pts[0]],ids[pts[-1]],*names(t),t['highway'],*attrs,keys,source,key])
    materials = []
    if EXPANDED:
        # Both mapped paths share a single paved square from gate to gate.
        zone = city['walk']
        centre = LineString(zone['axis']).buffer(zone['half'],cap_style='flat')
        island = Point(-893,-1427).buffer(5.6,quad_segs=24)
        square = Point(-893,-1427).buffer(20,quad_segs=24).difference(island)
        apron = sh.box(-648,-1710,-622,-1694)
        materials = [centre,apron]
        asphalt.extend([centre,square,apron])
        paved.extend([centre,square,apron])
        cuts = cuts.union(island)
        # The pavilion base covers the inner edge. Trim paving to the other walls.
        cuts = cuts.union(sh.union_all(city['walls']).buffer(.045))
        index['islands'] = [[-89300,-142700,560]]
        index['concrete'] = [ring(apron.exterior)]
        index['walkZone'] = dict(ways=sorted(raja.WALK), outline=ring(centre.exterior),
                                 gates={k:cm(p) for k,p in zone['ends'].items()},
                                 traffic=False, poles=False, wires=False)
    for x,z,r in CHOWKS:
        asphalt.append(Point(x,z).buffer(r,quad_segs=8))
        paved.append(Point(x,z).buffer(r+.9,quad_segs=8))
    ground_claims = STRtree([p for p,(tag,_) in zip(spaces,city['owners']) if tag not in open_space])
    road, outer = surfaces(cells, ids, asphalt, paved, cuts, junctions, ground_claims, materials)
    # The old city caps some side roads with scenery where its data stops.
    # Only those background pieces must yield to the extended surface.
    area = road.union(outer)
    occupied = STRtree(spaces).query(area,predicate='intersects')
    index['replaceBacks'] = sorted({city['owners'][j][1] for j in occupied if city['owners'][j][0]=='back'})
    blockers = [(city['owners'][j],spaces[j].centroid) for j in occupied
                if city['owners'][j][0] not in (*open_space,'back')]
    if blockers:
        raise ValueError(blockers)
    areas, campuses = places(cells,edges)
    squares = []
    if EXPANDED:
        # Leave the whole square clear of guessed houses.
        squares.append(Point(-895,-1430).buffer(50))
        index.update(active=False, walk=sorted(raja.WALK), closed=[23070631,318378935,1463828563])
    place(cells, edges, index, city, houses, areas, campuses, ring, cell, parts, squares)
    # Keep the full paving for junctions and plot setbacks. Only the exported
    # paths tell the market planner how much space to leave for the rider.
    if EXPANDED:
        for edge in index['edges']:
            if edge[15] in raja.WALK:
                edge[6] = 3.4
    if EXPANDED:
        from market import divide
        divide(cells,index)
    index['cells'] = sorted(cells)
    print(Counter(p[7] for c in cells.values() for p in c['plots']))
    OUT.mkdir(exist_ok=True,parents=True)
    for f in OUT.glob('*_*.json'):
        if f.stem not in cells:
            f.unlink()
    for name, item in [('index',index), *cells.items()]:
        s = json.dumps(item, ensure_ascii=False, separators=(',',':'),allow_nan=False)
        (OUT / (name+'.json')).write_text(s+'\n')


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--city', type=Path, help='Reuse the output of city.mjs from this commit')
    parser.add_argument('--raja',action='store_true')
    args = parser.parse_args()
    if args.raja:
        from streets import MARKETS
        EXPANDED = True
        OUT = MAP / 'expansion/raja'
        WAY_IDS.extend(raja.WAYS)
        MOUTHS.update({k:('north',end) for k,end in raja.MOUTHS.items()})
        MARKETS.update(raja.MARKETS)
    city = json.loads(args.city.read_bytes() if args.city else
                      subprocess.check_output(['node','tools/map/town/city.mjs'] + (['--expanded'] if EXPANDED else [])))
    if args.raja:
        # The open gates, stalls and pavilion foot stand on the paving.
        # Keep their claims for plots. The walk and island set the ground cuts.
        on_paving = {'rajaWalk0','rajaWalk1','rajaWalk2','rajaWalk3','fowaraPavilion'}
        for owner in city['owners']:
            if owner[0]=='landmark' and owner[1] in on_paving:
                owner[0] = 'landmark room'
        city['walls'] = []
        for item in json.loads(Path(__file__).with_name('reserves.json').read_text()):
            if item['id']=='rajaWalk':
                city['walk'] = item
                item['poly'] = list(LineString(item['axis']).buffer(
                    item['half']+item['arcade'],cap_style='flat').exterior.coords[:-1])
            elif item['kind']=='solid' and item['y0']<2 and item['id']!='fowaraPavilion':
                city['walls'].append(Polygon(item['poly']))
            city['spaces'].append(item['poly'])
            city['owners'].append(['landmark room',item['id']])
    build(city)
