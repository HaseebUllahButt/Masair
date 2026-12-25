"""Build town cells from the local city data. See docs/TOWN.md."""
import argparse
import gzip
import json
import math
import re
import subprocess
from collections import Counter, defaultdict
from pathlib import Path

import numpy as np
import shapely as sh
from shapely import LineString, Point, Polygon, STRtree
from shapely.ops import substring

DATA = Path('../.pindi-data')
MAP = Path('public/map')
OUT = MAP / 'town'
SIZE = 200
CIRCULAR = 23013908
WAY_IDS = [CIRCULAR]
MOUTHS = {CIRCULAR: ('north', 0)}


def xy(lon, lat):
    return ((lon - 73.065) * 111320 * math.cos(math.radians(33.6)), (33.6 - lat) * 110574)


def cm(p):
    return [round(q * 100) for q in p]


def snap(p):
    return tuple(q / 100 for q in cm(p))


def geom(e):
    return [xy(**p) for p in e['geometry']]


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


def roads(city):
    ways = {e['id']: e for e in read('roads')}
    joins, cuts, lines = {}, [], {}
    for key in WAY_IDS:
        line = LineString(geom(ways[key]))
        if key in MOUTHS:
            p, join, y, cut = mouth(city, key)
            joins[p] = (join, y)
            cuts.append(cut)
            d = line.project(Point(p))
            line = substring(line, d, line.length) if MOUTHS[key][1] == 0 else substring(line, 0, d)
            coords = list(line.coords)
            coords[MOUTHS[key][1]] = p
            line = LineString(coords)
        lines[key] = [snap(p) for p in line.coords]
    counts = Counter(p for pts in lines.values() for p in pts)
    edges = []
    for key, pts in lines.items():
        a = 0
        for i in range(1, len(pts)):
            if i == len(pts)-1 or counts[pts[i]] > 1:
                line = LineString(pts[a:i+1])
                if line.length:
                    points = sample(line)
                    assert LineString(points).hausdorff_distance(LineString(geom(ways[key])).intersection(line.buffer(.1))) < 1
                    edges.append((key, ways[key]['tags'], points))
                a = i
    return edges, joins, sh.union_all(cuts)


def heights(edges, joins):
    ground = terrain()
    # Blend the terrain into the fixed ride at the outer kerb.
    def value(p):
        y = ground(p)
        for q, (_, h) in joins.items():
            u = min(1, math.dist(p,q)/55)
            y += (h-ground(q))*(1-u*u*(3-2*u))
        return round(y*100)
    return {p:value(p) for _,_,pts in edges for p in pts}


def names(t):
    n = t.get('name','')
    return t.get('name:en', n if n.isascii() else ''), t.get('name:ur', '' if n.isascii() else n)


def build(city):
    edges, joins, cuts = roads(city)
    y = heights(edges, joins)
    degree = Counter(p for _,_,pts in edges for p in (pts[0],pts[-1]))
    ids = {p:i for i,p in enumerate(degree)}
    cells = defaultdict(lambda: dict(edges=[], junctions=[], asphalt=[], walks=[], plots=[],
                                     areas=[], poles=[], wires=[], places=[]))
    index = dict(size=SIZE, units='cm', nodes=[], edges=[])
    for p, i in ids.items():
        kind = 'join' if p in joins else 'end' if degree[p] == 1 else 'plain'
        index['nodes'].append([i, *cm(p), y[p], kind, joins[p][0] if p in joins else None])
    asphalt, paved, junctions = [], [], {}
    for i,(key,t,pts) in enumerate(edges):
        line = LineString(pts)
        w, source = next((joins[p][0][3], 'mouth') for p in (pts[0],pts[-1]) if p in joins)
        walk = .9
        surface = line.buffer(w/2, quad_segs=6)
        outer = line.buffer(w/2+walk, quad_segs=6)
        for p, q in [(pts[0],pts[1]),(pts[-1],pts[-2])]:
            if p in joins:
                # Carry the angled opening up to the kerb at both corners.
                d = math.dist(p,q)
                lip = LineString([p, [x+(x-b)*12/d for x,b in zip(p,q)]])
                surface = surface.union(lip.buffer(w/2,cap_style='flat'))
                outer = outer.union(lip.buffer(w/2+walk,cap_style='flat'))
            if degree[p] > 1:
                junctions[p] = max(junctions.get(p,0), w*.8)
        asphalt.append(surface)
        paved.append(outer)
        keys = []
        for k, (a,b) in enumerate(zip(pts,pts[1:])):
            name = cell((a[0]+b[0])/2, (a[1]+b[1])/2)
            if not keys or name != keys[-1]:
                keys.append(name)
                cells[name]['edges'].append([i,k,[[*cm(a), y[a]]]])
            cells[name]['edges'][-1][2].append([*cm(b), y[b]])
        index['edges'].append([i,ids[pts[0]],ids[pts[-1]],*names(t),t['highway'],w,
                               2,False,30,t.get('surface','asphalt'),walk,walk,keys,source,key])
    # Union before cutting tiles. Only one polygon owns a point of asphalt.
    road = sh.set_precision(sh.union_all(asphalt).difference(cuts), .01)
    walks = sh.set_precision(sh.union_all(paved).difference(cuts), .01).difference(road)
    for p,r in junctions.items():
        shape = road.intersection(Point(p).buffer(r,quad_segs=4))
        for name, rings in tiles(shape):
            cells[name]['junctions'].append([ids[p],rings])
        road = road.difference(shape)
    for tag, shape in [('asphalt',road), ('walks',walks)]:
        for name, rings in tiles(shape):
            cells[name][tag].append(rings)
    index['cells'] = sorted(cells)
    OUT.mkdir(exist_ok=True)
    for f in OUT.glob('*_*.json'):
        if f.stem not in cells:
            f.unlink()
    for name, item in [('index',index), *cells.items()]:
        s = json.dumps(item, ensure_ascii=False, separators=(',',':'),allow_nan=False)
        (OUT / (name+'.json')).write_text(s+'\n')


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--city', type=Path, help='Reuse the output of city.mjs from this commit')
    args = parser.parse_args()
    build(json.loads(args.city.read_bytes() if args.city else
                     subprocess.check_output(['node','tools/map/town/city.mjs'])))
