"""Cut houses to street reserves and city claims. Distances here use metres."""
from collections import defaultdict
from math import ceil, floor, hypot
import re

import shapely as sh
from shapely import LineString, Polygon, STRtree

from streets import MARKETS


class Space:
    """Find already placed plots, including ones across a tile boundary."""
    def __init__(self):
        self.grid = defaultdict(list)

    def blocks(self, p):
        x,z,u,v = p.bounds
        for i in range(floor(x/24),floor(u/24)+1):
            for j in range(floor(z/24),floor(v/24)+1):
                yield self.grid[i,j]

    def reserve(self, p):
        for block in self.blocks(p):
            block.append(p)

    def hits(self, p):
        return any(p.intersects(q) for block in self.blocks(p) for q in block)


def frame(line, s):
    p = line.interpolate(s)
    a,b = line.interpolate(max(0,s-1)),line.interpolate(min(line.length,s+1))
    dx,dz = b.x-a.x,b.y-a.y
    length = hypot(dx,dz)
    dx,dz = dx/length,dz/length

    def local(x,z):
        return (x-p.x)*dx+(z-p.y)*dz, (z-p.y)*dx-(x-p.x)*dz

    def box(u,v,d,h):
        return Polygon([(p.x+x*dx-z*dz,p.y+x*dz+z*dx) for x,z in [(u,d),(v,d),(v,h),(u,h)]])
    return local, box


def fronts(poly, line, market, parts):
    s = line.project(poly.centroid)
    local,box = frame(line,s)
    pts = [local(x,z) for x,z in poly.exterior.coords]
    a,b = min(x for x,z in pts),max(x for x,z in pts)
    side = 1 if local(poly.centroid.x, poly.centroid.y)[1]>0 else -1
    count = ceil((b-a)/6) if market and b-a>8 else 1
    depth = max(abs(z) for x,z in pts)+1
    for j in range(count):
        lo,hi = a+(b-a)*j/count, a+(b-a)*(j+1)/count
        if count==1:
            band = poly
        else:
            band = poly.intersection(box(lo+.02,hi-.02,-depth,depth))
        for part in parts(band):
            if part.area<9 or part.interiors:
                continue
            offsets = [s+local(x,z)[0] for x,z in part.exterior.coords]
            start,end = max(0,min(offsets)),min(line.length,max(offsets))
            if end-start < (3.02 if market else .4):
                continue
            # Keep the frontage centred on this fragment, even after a turn
            # where a single tangent no longer describes the entire roof.
            length = end-start
            mid = line.project(part.centroid)
            start = min(line.length-length, max(0,mid-length/2))
            yield part, side, round(start*100), round((start+length)*100)


def place(cells, edges, index, city, houses, areas, blocks, ring, cell, parts, open_squares=()):
    lines = [LineString(pts) for _,_,pts in edges]
    streets = STRtree(lines)
    used = Space()
    # Also keep non-playable lanes open. Use both the old side-road data and
    # mapped narrow streets beyond the reach of the old chunks.
    keys = {key for key,_,_ in edges}
    index['markets'] = sorted(MARKETS & keys)
    block = []
    for rid,(w,pts) in city['roads'].items():
        if not rid.split('-')[0].isnumeric() or int(rid.split('-')[0]) not in keys:
            block.append(LineString(pts).buffer(w/2+.12,quad_segs=3))
    old = set(index['replaceBacks'])
    for p,(tag,owner) in zip(city['spaces'],city['owners']):
        if tag=='back' and owner in old:
            continue
        block.append(Polygon(p).buffer(.10,quad_segs=2))
    for c in cells.values():
        for shape in c['asphalt']+c['walks']+[r for _,r in c['junctions']]:
            p = Polygon(shape[0],shape[1:])
            block.append(sh.affinity.scale(p,.01,.01,origin=(0,0)).buffer(.12,quad_segs=3))
    block.extend(areas)
    blocked = STRtree(block)
    def put(p,i,side,a,b,levels,use,source,sure):
        p = sh.set_precision(p,.01)
        if p.geom_type!='Polygon' or p.area<9 or p.interiors or p.buffer(-.72).is_empty or used.hits(p):
            return
        if len(blocked.query(p,predicate='intersects')):
            return
        used.reserve(p)
        cells[cell(p.centroid.x,p.centroid.y)]['plots'].append(
            [ring(p.exterior),i,side,a,b,levels,use,source,sure])

    campuses = STRtree(blocks)
    for outline,source,tags in houses:
        if tags.get('building')=='no' or outline.is_empty:
            continue
        near = streets.query(outline,predicate='dwithin',distance=28)
        if not len(near):
            continue
        # A large existing plot retains its old walls. Do not turn a sliver
        # of the same roof into another house.
        p = outline.simplify(.20)
        hits = blocked.query(p,predicate='intersects')
        if len(hits):
            p = p.difference(sh.union_all(blocked.geometries[hits]).buffer(.06,quad_segs=2))
        if p.area < .5*outline.area:
            continue
        for part in parts(p):
            if part.area<12 or part.interiors:
                continue
            i = int(streets.nearest(part.centroid))
            line = lines[i]
            if line.distance(part.centroid)>39:
                continue
            category = tags.get('building','yes')
            if category == 'yes' and len(campuses.query(part.centroid,predicate='within')):
                category = 'education'
            market = edges[i][0] in MARKETS and line.distance(part)<13 and category not in (
                'mosque','school','college','education','hospital','church')
            use = ('shop' if market else 'house') if category in ('yes','house','residential') else category
            level = re.match(r'\d+',tags.get('building:levels',''))
            levels = max(1,int(level[0])) if level else 3 if market or part.area>230 else 2
            sure = .9 if source=='osm' else .68
            if p.area<.98*outline.area:
                sure -= .1
            for piece,side,a,b in fronts(part,line,market,parts):
                put(piece,i,side,a,b,levels,use,source,round(sure,2))

    # Fill only market frontage near actual roofs. Do not build across courtyards,
    # mapped lanes, open land or gaps with no evidence of a built-up block.
    shells = STRtree([h[0] for h in houses]+blocks+list(open_squares))
    for i,(key,_,_) in enumerate(edges):
        if key not in MARKETS:
            continue
        line = lines[i]
        w,walk = index['edges'][i][6],index['edges'][i][11]
        for s in range(6,floor(line.length)-5,5):
            _,box = frame(line,s)
            for side in [-1,1]:
                d = side*(w/2+walk+.48)
                p = box(-2.4,2.4,d,d+side*7.5)
                if used.hits(p) or len(shells.query(p,predicate='intersects')):
                    continue
                if len(shells.query(p,predicate='dwithin',distance=18))<2:
                    continue
                put(p,i,side,s*100-240,s*100+240,2,'shop','estimate',.25)
