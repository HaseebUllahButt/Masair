"""Compare staged cells with their source lines, gate reserves and original traffic rules."""
import argparse
from collections import defaultdict
import json
from pathlib import Path

import shapely as sh
from shapely import Polygon, LineString, STRtree
from build import read, geom, xy, snap, ridden, MAP, raja
from streets import direction


def check_detour(index, errors):
    # Follow signed traffic through Ganj Mandi in each direction.
    roads = defaultdict(set)
    endpoints = {}
    for _,a,b,_,_,_,_,_,one,*_,key in index['edges']:
        if key not in (318321576,236165577,236165578,318321583,23013731,1020614430,raja.TYRE,23013695):
            continue
        endpoints[key] = a
        roads[a].add(b)
        if not one:
            roads[b].add(a)
    fowara, hamilton = endpoints[318321576], endpoints[1020614430]
    for start,end in [(fowara,hamilton),(hamilton,fowara)]:
        seen, pending = set(), [start]
        while pending:
            node = pending.pop()
            seen.add(node)
            pending.extend(roads[node]-seen)
        if end not in seen:
            errors.append(f'No route round Raja Bazaar from node {start} to {end}')


def check(report):
    root = MAP/'expansion/raja'
    def load(key):
        return json.loads((root/(key+'.json')).read_text())
    index = load('index')
    raw = read('roads')
    ways = {w['id']:w for w in raw}
    new = [*raja.WAYS, raja.HOLY]
    rows, spans = defaultdict(dict), defaultdict(list)
    area, houses, roadway = [], [], []
    services = []
    for name in index['cells']:
        cell = load(name)
        services.extend(sh.Point(p) for p in cell['poles'])
        services.extend(LineString(w) for w in cell['wires'])
        for i,k,run in cell['edges']:
            rows[i].update({k+j:(x/100,z/100) for j,(x,z,_) in enumerate(run)})
        for layer in ('asphalt','junctions','walks'):
            for row in cell[layer]:
                rings = row[1] if layer=='junctions' else row
                face = sh.affinity.scale(Polygon(rings[0],rings[1:]),.01,.01,origin=(0,0))
                area.append(face)
                if layer!='walks':
                    roadway.append(face)
        houses.extend(Polygon([(x/100,z/100) for x,z in h[0]]) for h in cell['plots'])
    errors = []
    worst = raw_worst = 0
    alley = sh.Point(xy(**raja.road_geometry(ways[837509361])[-1]))
    talwaran = []
    if alley.distance(sh.Point(-698.22,-1666.96)) > .02:
        errors.append('Check the new survey at the Talwaran alley')
    reserves = json.loads(Path(__file__).with_name('reserves.json').read_text())
    wings = [Polygon(p) for item in reserves for p in item.get('wings',[])]
    clearance = float('inf')
    pending = dict(raja.WIDTHS)
    for i,start,_,name,_,cls,w,_,one,*_,source,key in index['edges']:
        review = pending.pop((key,*index['nodes'][start][1:3]),None)
        if review or source in ('photo','spacing'):
            if review!=(w,source):
                errors.append(f'{name} #{i} expected {review}, found {w} m from {source}')
        if key not in new:
            continue
        way = ways[key]
        line = LineString([p for j,p in sorted(rows[i].items())])
        samples = sh.points(line.segmentize(.5).coords)
        offset = max(sh.distance(LineString(geom(way)),samples))
        raw_worst = max(offset,raw_worst)
        if key == raja.HOLY and (offset > .02 or abs(line.length - 200) > .02 or start != 73):
            errors.append('Check the 200 m from Asghar Mall to the college on Holy Family Road')
        if key == 23493944:
            source_line = LineString([xy(**p) for p in raja.road_geometry(way)])
            offset = max(sh.distance(source_line,samples))
            talwaran.append(line)
        worst = max(offset,worst)
        if wings:
            gap = min(line.distance(wing) for wing in wings)
            clearance = min(clearance,gap)
            if gap<1.2:
                errors.append(f'Gate clearance on {key} edge {i} is {gap:.2f} m')
        expected_oneway = cls != 'walk' and key != raja.TYRE and direction(way['tags'])
        if offset>1 or one != expected_oneway:
            errors.append(f'{key} {name} edge {i} offset {offset:.2f} m or wrong direction')
        spans[key].append((i,name,w,source))
    street = sh.line_merge(sh.MultiLineString(talwaran))
    cross = street.intersection(LineString([snap(p) for p in geom(ways[625705900])]))
    if street.is_empty or not street.is_simple or street.distance(alley) > .02 or cross.geom_type != 'Point' or cross.is_empty:
        errors.append('Check the alley entrance and side street on Bazar Talwaran')
    if pending:
        errors.append(f'Reviewed sections missing at {list(pending)}')
    if set(new)-spans.keys():
        errors.append(f'Missing ways {set(new)-spans.keys()}')
    check_detour(index,errors)
    walk = index['walkZone']
    if any(walk[key] is not False for key in ('traffic','poles','wires')):
        errors.append('Missing walking street restrictions')
    boundary = Polygon(walk['outline'])
    for feature in services:
        if boundary.intersects(feature):
            errors.append(f'Power line or pole inside walk at {feature}')
    for outline in [walk['outline'],*index['concrete']]:
        region = Polygon([(x/100,z/100) for x,z in outline])
        for face in area:
            if region.boundary.intersects(face) and face.intersects(region.buffer(-.015)) and not region.buffer(.015).covers(face):
                errors.append(f'Ground material crosses an edge at {face.centroid}')
    # Keep the whole transition clear, including both directions of travel.
    start = sh.Point(-701.03,-1714.89)
    middle = sh.Point(-706.88,-1716.23)
    strip = start.buffer(3.96).union(middle.buffer(2.84)).convex_hull
    across = STRtree(roadway)
    if talwaran:
        section = min(talwaran, key=alley.distance)
        lane = ridden(section).buffer(1.78)  # Half the 3.6 m road less 2 cm for rounding.
        if not sh.union_all(across.geometries[across.query(lane)]).covers(lane):
            errors.append('Gap in Bazar Talwaran paving')
    if not sh.union_all(across.geometries[across.query(strip)]).covers(strip):
        errors.append('Kerb cuts the Bohar taper west of Urdu Bazar')
    surface = sh.union_all(area)
    if sh.Point(-893,-1427).buffer(5.58).intersects(surface):
        errors.append('Paving inside Fowara island')
    if sh.box(-647.98,-1703.98,-622.02,-1694.02).difference(surface).area>.02:
        errors.append('Gap in Lal Haveli paving')
    plots = STRtree(houses)
    print('Minimum clearance from the four open gate leaves',round(clearance,3),'m')
    for item in reserves:
        name = item['id']
        if name=='rajaWalk':
            axis = LineString(item['axis'])
            zone = axis.buffer(item['half']-.02,cap_style='flat')
            if zone.difference(surface).area>.02:
                errors.append('Paving gap inside Raja Bazaar')
            p = axis.buffer(item['half']+item['arcade'],cap_style='flat')
        else:
            p = Polygon(item['poly'])
            if name!='fowaraPavilion' and item['kind']=='solid' and item['y0']<2 and p.intersects(surface):
                errors.append(f'Paving inside {name} at {p.centroid}')
        if len(plots.query(p,predicate='intersects')):
            errors.append(f'House inside {name}')
    if report:
        with report.open('w') as f:
            for key in new:
                pts = ways[key]['geometry']
                if not spans[key]:
                    continue
                print(key,*(f"{p['lat']},{p['lon']}" for p in (pts[0],pts[-1])),
                      spans[key][0][1],*(f'{i}={w:g}m/{source}' for i,_,w,source in spans[key]),file=f)
    print('Maximum offset from raw OSM',round(raw_worst,4),'m')
    print('raja',len(spans),'ways. Maximum line offset',round(worst,4),'m')
    if errors:
        raise SystemExit('\n'.join(errors))


if __name__=='__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--report',type=Path)
    args = parser.parse_args()
    check(args.report)
