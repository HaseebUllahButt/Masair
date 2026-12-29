"""Check the saved map, independently of the builder's elevations and polygon cuts."""
from collections import Counter, defaultdict
import json
import math
from itertools import combinations

from shapely import LineString, Polygon, STRtree, Point
import shapely as sh

import source
import loop
from make import OUT, town, direction, reserves
from grade import layer, EXTENSIONS
from fill import PLOTS, PHOTO, DOCUMENT, STATIONS, METRO_CUT, special


def load(name):
    return json.loads((OUT/(name+'.json')).read_bytes())


def polygon(r):
    return sh.affinity.scale(Polygon(r[0],r[1:]),.01,.01,origin=(0,0))


def reachable(start,graph):
    seen = set()
    queue = [start]
    while queue:
        n = queue.pop()
        if n not in seen:
            seen.add(n)
            queue.extend(graph[n]-seen)
    return seen


def blue_area(data,lines,plots,ids,errors):
    # Some newer outlines cover older blocks, platforms or parking.
    # Require a plot, an existing building or a mapped reason for every gap.
    roads = STRtree(lines)
    mapped = STRtree([p for p,k in zip(plots,ids) if k])
    details = json.loads((source.ROOT/'isb/green.json').read_bytes())['elements']
    excluded = [Polygon(town.geom(w)).buffer(0) for w in data['bld'] if special(w)]
    for w in data['poi']+details:
        tags = w['tags']
        if tags.get('public_transport')!='platform' and tags.get('amenity')!='parking':
            continue
        if w['type']=='way' and w['geometry'][0]==w['geometry'][-1]:
            excluded.append(Polygon(town.geom(w)).buffer(0))
    reserved = STRtree(excluded)
    present = set(ids)
    counts = Counter()
    for w in data['bld']:
        p = Polygon(town.geom(w)).buffer(0)
        if not len(roads.query(p,predicate='dwithin',distance=150)):
            continue
        if w['id'] in present:
            counts['direct'] += 1
        elif special(w) or w['tags']['building']=='construction':
            counts['special or unfinished'] += 1
        elif sum(p.intersection(mapped.geometries[j]).area for j in mapped.query(p))>=.5*p.area:
            counts['shared outline'] += 1
        elif p.intersection(sh.union_all(reserved.geometries[reserved.query(p)])).area>=.5*p.area:
            counts['reserved overlap'] += 1
        else:
            errors.append(('missing Jinnah Avenue building',w['id']))
    print('Jinnah Avenue outlines',dict(counts))


def check_suhrwardy(edges,lines,errors):
    # Probe both directions. Allow for the full width of both footpaths,
    # plus 60 cm where the road surfaces blend beside the narrow median.
    pair = [e for e in edges if e[15] in (1232725834,307541278)]
    assert len(pair)==2
    gaps = []
    for a,b in (pair,pair[::-1]):
        left,right = lines[a[0]],lines[b[0]]
        reach = (a[6]+b[6])/2+max(a[11:13])+max(b[11:13])+.6
        for q in left.segmentize(.5).coords:
            p = Point(q)
            other = right.interpolate(right.project(p))
            if p.distance(other)<=reach:
                gap = abs(p.z-other.z)
                gaps.append(gap)
                if gap>.10:
                    errors.append(('Suhrwardy median',a[15],p,gap))
    print('Suhrwardy median samples',len(gaps),'max gap',round(max(gaps),3))


def check_forks(edges,lines,levels,errors):
    # Compare heights each metre from a common fork through its shared width.
    arms = defaultdict(list)
    for i,a,b,*_ in edges:
        arms[a].append((i,lines[i]))
        arms[b].append((i,lines[i].reverse()))
    gaps,flyover = [],set()
    for node,pairs in arms.items():
        for (i,a),(j,b) in combinations(pairs,2):
            if i==j or levels.get(i,0)!=levels.get(j,0):
                continue
            if sum((x-u)*(y-u) for x,u,y in zip(a.coords[1][:2],a.coords[0][:2],b.coords[1][:2]))<=0:
                continue
            width = (edges[i][6]+edges[j][6])/2
            if {edges[i][3],edges[j][3]}=={'Jinnah Avenue','Jinnah Avenue Bridge'}:
                approach,slip = (a,b) if edges[i][3].endswith('Bridge') else (b,a)
                flyover.add(node)
                # Check the full approach plus 4 m beyond the last kerb contact.
                tip = max(s for s in range(math.ceil(slip.length))
                          if slip.interpolate(s).distance(approach)<=width+max(edges[i][11],edges[j][11]))
                stop = max(math.ceil(approach.length),tip)+4
                for s in range(stop+1):
                    if max(abs(line.interpolate(s).z-64) for line in (slip,approach))>.01:
                        errors.append(('flyover fork',node,s))
            for s in range(1,math.ceil(min(a.length,b.length))+1):
                p,q = a.interpolate(s),b.interpolate(s)
                if min(p.distance(b),q.distance(a))>width:
                    break
                gap = abs(p.z-q.z)
                gaps.append(gap)
                if gap>.30+1e-6:
                    errors.append(('fork',node,i,j,s,gap))
    assert len(flyover)==4
    # Catch a rounded approach end reaching a different road on the same
    # level, including cases with no shared node and no centre line crossing.
    tree = STRtree(lines)
    widest = max(e[6] for e in edges)
    worst = 0
    for i,line in enumerate(lines):
        radius = edges[i][6]/2
        for j in tree.query(line,predicate='dwithin',distance=radius+widest/2):
            if j==i or levels.get(i,0)!=levels.get(j,0):
                continue
            other = lines[j]
            reach = radius+edges[j][6]/2
            if line.distance(other)>reach:
                continue
            for p in sh.points(sh.get_coordinates(line,include_z=True)):
                if p.distance(other)>reach:
                    continue
                at = other.project(p)
                # A straight continuation projects onto the shared end.
                # Its normal longitudinal rise is covered by the grade test.
                if (at==0 and edges[j][1] in edges[i][1:3] or
                    at==other.length and edges[j][2] in edges[i][1:3]):
                    continue
                q = other.interpolate(at)
                gap = abs(p.z-q.z)
                worst = max(worst,gap)
                if gap>.5:
                    errors.append(('shared pavement step',i,j,p,gap))
    print('Largest height difference across shared pavement',round(worst,3))
    print('Fork samples',len(gaps),'max gap',round(max(gaps),3),'Jinnah forks',sorted(flyover))


def check():
    index = load('index')
    edges = index['edges']
    assert index['active'] is False
    levels = {i:l for i,l,_ in index['structures']}
    rows,lanes = defaultdict(dict),defaultdict(list)
    pavement = []
    plots,areas,errors,ids = [],[],[],[]
    uses = {}
    power = json.loads((source.ROOT/'isb/power.json').read_bytes())['elements']
    poles = {e['id']:(e['tags']['power'],town.cm(town.xy(e['lon'],e['lat'])))
             for e in power if e['type']=='node'}
    wires = set()
    for e in power:
        if e['type']=='way' and e['tags'].get('power'):
            pts = [tuple(town.cm(p)) for p in town.geom(e)]
            wires.update((e['id'],a,b) for a,b in zip(pts,pts[1:]))
    supports,spans = [],0
    for name in index['cells']:
        c = load(name)
        for p,(kind,k) in zip(c['poles'],c.get('supports',[]),strict=True):
            assert poles[k]==(kind,p)
            supports.append(Point(p[0]/100,p[1]/100).buffer(2.5 if kind=='tower' else .3))
        for (a,b),k in zip(c['wires'],c.get('powerLines',[]),strict=True):
            assert (k,tuple(a),tuple(b)) in wires
            spans += 1
        for i,k,run in c['edges']:
            rows[i].update({k+j:(x/100,z/100,y/100) for j,(x,z,y) in enumerate(run)})
        tiers = {(kind,j):l for kind,start,n,l in c.get('levels',[]) for j in range(start,start+n)}
        for kind in ('asphalt','walks','junctions'):
            for i,r in enumerate(c[kind]):
                p = polygon(r[1] if kind=='junctions' else r)
                if p.is_empty or not p.is_valid:
                    errors.append(('invalid',name,kind))
                lanes[tiers.get((kind,i),0)].append(p)
                if kind!='walks':
                    pavement.append(p)
        for row in c['plots']:
            p = polygon([row[0]])
            if not p.is_valid or p.is_empty:
                errors.append(('invalid plot',name))
            if len(row)==12:
                kind,key,reason = row[9:]
                if key:
                    uses[key] = (row[6],kind)
                if kind not in PLOTS or bool(key)!=(row[7]=='osm') or reason not in ('tag','photo','document','estimate'):
                    errors.append(('plot fields',name,row[9:]))
                if reason=='photo' and PHOTO.get(key)!=row[5]:
                    errors.append(('photo count',key))
                if reason=='document' and DOCUMENT.get(key)!=row[5]:
                    errors.append(('document count',key))
            else:
                errors.append(('missing model',name))
            ids.append(row[10] if len(row)==12 else 0)
            plots.append(p)
        for row in c['areas']:
            p = polygon(row[1])
            if not p.is_valid or p.is_empty:
                errors.append(('invalid area',name))
            if row[3] not in ('pine','paper mulberry','eucalyptus',None):
                errors.append(('tree kind',name,row[3]))
            areas.append(p)
    for l,parts in [*lanes.items(),('land',plots+areas+supports)]:
        tree = STRtree(parts)
        for i,p in enumerate(parts):
            for j in tree.query(p,predicate='intersects'):
                if j>i and p.intersection(parts[j]).area>1e-6:
                    errors.append(('overlap',l,p.centroid,parts[j].centroid))
    keep = STRtree([*plots,*areas,*supports,*reserves()])
    for parts in lanes.values():
        for p in parts:
            if len(keep.query(p,predicate='intersects')):
                errors.append(('blocked',p.centroid))
    raw_data = source.data()
    ways = {w['id']:w for w in raw_data['roads']}
    platform = [Polygon(town.geom(w)).buffer(2) for w in raw_data['bld'] if w['id'] in STATIONS]
    assert len(platform)==5 and not any(e[-1]==1596765690 for e in edges)
    land = STRtree(plots+areas)
    sites = dict(index['reservedSites'])
    assert sites.get(838190456)=='mausoleum' and 838190456 not in ids
    expected = {1430855442:('government','government'),1094064531:('office','glass'),
                1596772827:('dentist','villa')}
    assert {k:actual for k,actual in uses.items() if k in expected}==expected
    for w in raw_data['bld']:
        if w['id'] in sites:
            assert sites[w['id']]==special(w)
            if len(land.query(Polygon(town.geom(w)).buffer(0),predicate='intersects')):
                errors.append(('reserved site',w['id']))
    for p in [*platform,METRO_CUT,*reserves()]:
        if len(land.query(p,predicate='intersects')):
            errors.append(('reserved space',p.centroid))
    paved = STRtree(pavement)
    lines,totals = [],Counter()
    graph,reverse = defaultdict(set),defaultdict(set)
    joins = {}
    largest = 0
    assert {-e[15] for e in edges if e[15]<0 and e[15] not in loop.HIGHWAY}==set(EXTENSIONS)
    for i,a,b,en,_,cls,w,n,one,*_,origin,key in edges:
        k = abs(key)
        line = LineString([p for _,p in sorted(rows[i].items())])
        lines.append(line)
        if key in loop.WAYS:
            # A kerb can cross into a cell with no samples on the centre line.
            # Check the whole lane to 10 cm inside the edges, including corners.
            path = town.ridden(sh.force_2d(line).simplify(.025))
            strip = path.buffer(w/2-.10,cap_style='flat')
            missing = strip.difference(sh.union_all(paved.geometries[paved.query(strip)]))
            if missing.area>1e-6:
                errors.append(('missing loop paving',i,key,missing.bounds))
        tags = ways[k]['tags']
        raw = LineString(town.geom(ways[k]))
        gap = max(sh.distance(raw,sh.points(sh.get_coordinates(line.segmentize(.5)))))
        largest = max(largest,gap)
        # The game shifts the final ramp tip. The town check measures that
        # tip directly against the live ramp and the kerb.
        limit = .06 if k in source.MOUTHS else .02
        if gap>limit or one!=direction(tags) or ('lanes' in tags and n!=int(tags['lanes'])):
            errors.append(('source mismatch',i,k,gap))
        if one and raw.project(Point(line.coords[-1]))<raw.project(Point(line.coords[0])) and not raw.is_ring:
            errors.append(('backwards',k))
        expected_level = layer(k,tags)
        if key<0 and key not in loop.HIGHWAY:
            deck = EXTENSIONS[k]
            expected_level = layer(deck,ways[deck]['tags'])
            # At 7th Avenue a short link connects the deck to two arms.
            neighbours = {e[15] for e in edges if e[0]!=i and {a,b}.intersection(e[1:3])}
            if deck==804323416:
                connected = (-804323422 in neighbours and
                             (k in neighbours or {deck,-697522945}.issubset(neighbours)))
            else:
                connected = {deck,k}.issubset(neighbours)
            if not connected:
                errors.append(('detached extension',key))
        if levels.get(i,0)!=expected_level:
            errors.append(('level mismatch',k))
        graph[a].add(b)
        reverse[b].add(a)
        if not one:
            graph[b].add(a)
            reverse[a].add(b)
        if k in source.MOUTHS:
            joins[k] = a if k==5191348 else b
        totals[en or cls] += line.length
    blue_area(raw_data,[lines[e[0]] for e in edges if 'Jinnah Avenue' in e[3]],plots,ids,errors)
    assert set(map(abs,source.WAYS))=={abs(e[15]) for e in edges}
    assert set(index['loopWays'])==set(loop.WAYS)=={e[15] for e in edges[521:]}
    assert not set(loop.WAYS).intersection(e[15] for e in edges[:521])
    check_forks(edges,lines,levels,errors)
    check_suhrwardy(edges,lines,errors)
    outward,back = reachable(joins[5191348],graph),reachable(joins[23012258],reverse)
    for k in (19910433,8891351,534752600,158494587,1393065321,288860217,386695984,386695991):
        if not all(a in outward and b in back for _,a,b,*_,key in edges if key==k):
            errors.append(('no return',k))
    # Check the approach caps and all strips of pavement, even where the
    # two centre lines run alongside one another and never cross.
    groups = {l:STRtree([line for i,line in enumerate(lines) if levels.get(i,0)==l]) for l in lanes}
    for level,parts in lanes.items():
        if not level:
            continue
        for prev,others in lanes.items():
            if prev==level or (prev and prev>level):
                continue
            tree = STRtree(others)
            for p in parts:
                for j in tree.query(p,predicate='intersects'):
                    for piece in town.parts(p.intersection(others[j])):
                        if piece.area<1e-6:
                            continue
                        q = piece.representative_point()
                        a,b = [t.geometries[t.nearest(q)] for t in (groups[level],groups[prev])]
                        gap = a.interpolate(a.project(q)).z-b.interpolate(b.project(q)).z
                        if gap*(1 if level>prev else -1)<5.5:
                            errors.append(('deck overlap',level,prev,q,gap))
    tree = STRtree(lines)
    crossings = []
    for i,line in enumerate(lines):
        for j in tree.query(line,predicate='crosses'):
            if j<=i:
                continue
            for p in sh.get_parts(line.intersection(lines[j])):
                a,b = (l.interpolate(l.project(p)).z for l in [line,lines[j]])
                gap = (a-b)*(1 if levels.get(i,0)>levels.get(j,0) else -1)
                if gap<5.8 or levels.get(i,0)==levels.get(j,0):
                    errors.append(('crossing',edges[i][-1],edges[j][-1],p,gap))
                crossings.append(gap)
    print('Mapped wire spans',spans,'supports',len(supports))
    print('Lengths in m:',{n:round(d) for n,d in totals.most_common()})
    print('Ways',len(source.WAYS),'offset',round(largest,4),'crossings',len(crossings),
          'min separation',round(min(crossings),2),'plots',len(plots),'green pieces',len(areas),'faults',len(errors))
    if errors:
        for item in errors[:18]:
            print(*item)
        raise SystemExit(1)


if __name__=='__main__':
    check()
