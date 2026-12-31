"""Append a group of surveyed bare roads without renumbering existing streets.

Run after old_city.py. For a connection to Murree Road supply the result of
node tools/map/town/city.mjs --expanded. The map and its dimensions use metres.
"""
import argparse
import json
from collections import Counter, defaultdict
from copy import deepcopy
from math import dist
from pathlib import Path
import shapely as sh
from shapely.ops import substring
import build
from arch import read, write
from market import polygon
from old_city import surface

GROUPS = {
    1: [23526301, 263937153, 254853652, 256127044, 256127045, 491118043, 491118047, 491118045],
    2: [236032062, 23872300, 23131129, 23131119, 22752404, 23526648],
    3: [23985623, 23985575, 318321581, 254851510, 833360042, 728823649, 574157570,
        318321578, 625705893, 625705892, 684436803, 23492700, 444139718,
        625705928, 444139715, 833367135, 1590611179, 625705903, 833367134],
    4: [23985667, 649328160, 125860080, 52287414, 125956284, 833791800,
        318321585, 318321584, 625708809, 1413323772, 772543952,
        386961729, 386961728, 833774204, 833774205, 835982009,
        884838980, 884838979, 780155230, 884838978, 884838977, 23627932],
    5: [23131119, 833360043],
    6: [23872223, 292555240, 292555252, 654546393, 292555251, 633820776,
        23871978, 23872170, 23872182, 23871785, 23872186,
        599431825, 254850478, 1485820633, 599431824, 1485820632,
        585477080, 377879808],
    7: [23985560, 192219206, 386960879, 386960880, 23872223,
        230792188, 754175628, 264416971, 1413323781, 23013588, 230172012, 836254541],
    8: [836254542, 219398874, 236359305, 23628135, 60990895, 118676152,
        694830029, 833272112, 833272110, 694829963, 833272117, 625705894,
        625705899, 833369436, 833369437],
    9: [560532767, 230173318, 230173319, 219398874, 23628311, 273358678,
        688986858, 230098279, 688986851, 688986852, 230172008, 230172214,
        1536024482, 1536024483, 836294938, 219401516, 219397567, 219401517,
        203058394, 219400142],
    10: [304777481, 38414639, 125707402, 833272113, 833433686, 833272085,
        833272086, 835982014, 833429407, 833429406, 833791768, 836968849,
        23872176, 23871690, 263744370, 263744368, 833774231, 833791771,
        125848985, 125848975, 510521936, 321150940, 125848973, 476183906,
        817870688, 817870685, 254852234, 817862888, 627589611, 627589610,
        627589609],
}
MOUTHS = {254853652: ('committee-n', 0), 23526648: ('north', -1)}
PARTS = {
    # Stop each connecting lane at its shared map node.
    304777481: slice(0, 2), 125707402: slice(3, None), 833272113: slice(0, 3),
    833272085: slice(0, 2), 833272086: slice(0, 5), 835982014: slice(0, 2),
    833429406: slice(3, None), 833791768: slice(6, None), 23872176: slice(3, 5),
    263744368: slice(2, None), 833791771: slice(0, 10), 321150940: slice(1, 3),
    476183906: slice(0, 3), 817870688: slice(0, 2), 817870685: slice(5, None),
    254852234: slice(0, 4), 627589611: slice(0, 7),
    # Surface lanes above the Mall Road underpass. Join Kashmir at the mapped turns.
    560532767: slice(21, 29), 230172008: slice(0, 11),
    # Follow all four one-way links around the Sher Khan crossing.
    219401516: slice(0, 2), 219397567: slice(0, 2),
    219401517: slice(24, None), 219400142: slice(12, None),
    # Both one-way streets already run as far as Asghar Mall Road.
    491118043: slice(4, None), 491118045: slice(0, 5),
    # Stop on the west side of Commercial Market Road. Beyond this point
    # Fourth Road runs down the middle of the existing walking street.
    23985575: slice(0, 14), 444139715: slice(7, 10),
    684436803: slice(0, 9), 833367135: slice(1, None),
    1590611179: slice(0, 3), 625705903: slice(0, 2), 833367134: slice(0, 2),
    # End at the last shared vertex of each mapped link.
    625708809: slice(0, 2), 1413323772: slice(2, None),
    833774204: slice(5, None), 835982009: slice(23, None),
    23627932: slice(0, 2),
    # The links run between shared junctions of the mapped streets.
    292555251: slice(3, 8), 23872182: slice(5, None),
    23871785: slice(0, 2), 585477080: slice(11, None),
    192219206: slice(0, 4),
    836254542: slice(0, 6), 219398874: slice(4, 8), 60990895: slice(4, None),
    833272117: slice(2, None), 625705899: slice(2, None),
    # Stop Mahfooz at Haider Road. The far end runs beyond the terrain.
    230792188: slice(5, None), 264416971: slice(0, 5),
    236032062: slice(19, None),  # From Railway Road, inside the terrain.
}


def save_line(edge, path, tile):
    edge[13] = []
    for i, (a, b) in enumerate(zip(path, path[1:])):
        key = build.cell((a[0]+b[0])/200, (a[1]+b[1])/200)
        rows = tile(key)['edges']
        if not edge[13] or key != edge[13][-1]:
            edge[13].append(key)
            rows.append([edge[0], i, [a]])
        rows[-1][2].append(b)


def split_existing(edges, cells, nodes, points, tile):
    # A street can receive more than one junction in the same original edge.
    for e in edges.copy():
        if e[15] not in points:
            continue
        samples = {}
        for key in set(e[13]):
            for i, start, row in cells[key]['edges']:
                if i == e[0]:
                    samples.update(enumerate(row, start))
        line = [samples[j] for j in range(len(samples))]
        cuts = [(i, tuple(p[:2])) for i,p in enumerate(line) if tuple(p[:2]) in points[e[15]]]
        old_end = e[2]

        pieces = [(0, e)]
        lengths = [0]
        for a,b in zip(line, line[1:]):
            lengths.append(lengths[-1] + dist(a[:2], b[:2]))
        for at, xy in cuts:
            n = nodes(xy, line[at][2])
            if at in (0, len(line)-1):
                continue
            left = pieces[-1][1]
            right = left.copy()
            right[:3] = [len(edges), n, old_end]
            edges.append(right)
            left[2] = n
            pieces.append((at, right))
        if len(pieces) == 1:
            continue
        for key in set(e[13]):
            c = cells[key]
            c['edges'] = [row for row in c['edges'] if row[0] != e[0]]
        for j, (start, edge) in enumerate(pieces):
            end = pieces[j+1][0] if j+1 < len(pieces) else len(line)-1
            save_line(edge, line[start:end+1], tile)
        for c in cells.values():
            keep = []
            for p in c['plots']:
                if p[1] == e[0]:
                    a, b = p[3:5]
                    start, edge = next((s, r) for s,r in reversed(pieces) if a >= round(lengths[s]))
                    if any(a < round(lengths[s]) < b for s,_ in pieces):
                        continue
                    p[1],p[3],p[4] = edge[0], a-round(lengths[start]), b-round(lengths[start])
                keep.append(p)
            c['plots'] = keep


def extend(index, cells, group, city):
    E, N = index['edges'], index['nodes']
    ways = {o['id']:o for o in build.read('roads')}
    before = {e[15] for e in E}
    ids = GROUPS[group]
    if all(w in before for w in ids):
        raise ValueError('This group is already on the map')
    def tile(k):
        if k not in cells:
            cells[k] = {key:[] for key in ('edges','asphalt','walks','junctions','plots','wires','poles','areas','places')}
            index['cells'].append(k)
        return cells[k]

    coords = {tuple(n[1:3]): n[0] for n in N}
    fixed, joins, clips = {}, {}, []
    def node(xy, y):
        if xy not in coords:
            coords[xy] = len(N)
            join = joins.get(xy)
            N.append([len(N), *xy, y, 'join' if join else 'plain', join])
        n = N[coords[xy]]
        if n[3] != y:
            raise ValueError(('height mismatch', n, y))
        if n[4] == 'end':
            # The next group joins this end. Drop its temporary barrier as well.
            if 'stops' in index:
                index['stops'] = [i for i in index['stops'] if E[i][2] != n[0]]
                if not index['stops']:
                    del index['stops']
            n[4] = 'plain'
        return n[0]

    raw = {}
    for w in ids:
        segment = PARTS.get(w, slice(None))
        if w == 219398874 and group == 9:
            # Group 8 starts at Lansdowne. This section ends there.
            segment = slice(0, 5)
        if w == 23131119:
            # Group 2 reaches Holy Family Road. Group 5 continues from that vertex.
            segment = slice(17, None) if group == 5 else slice(0, 18)
        if w == 23872223:
            # Cross the last half of Road 6 when the eastbound side joins.
            segment = slice(5, 7) if group == 7 else slice(0, 6)
        line = sh.LineString(build.geom(ways[w])[segment])
        points = list(line.coords)
        if w == 23872300:
            # The first 200 m of Holy Family Road run south to north in the game.
            n = N[next(e[2] for e in E if e[15] == w)]
            end = tuple(v / 100 for v in n[1:3])
            points = list(substring(line, line.project(sh.Point(end)), 0).coords)
            points[0] = end
        if w in MOUTHS:
            name, end = MOUTHS[w]
            build.MOUTHS[w] = (name, end)
            p, link, y, cut = build.mouth(city, w)
            d = line.project(sh.Point(p))
            points = list(substring(line, d, line.length).coords if end == 0 else substring(line, 0, d).coords)
            points[end] = p
            fixed[p] = (link,y)
            joins[tuple(build.cm(p))] = link
            clips.append(cut)
        raw[w] = [build.snap(p) for p in points]
    counts = Counter(p for row in raw.values() for p in row)
    # Join only at a shared map vertex. A crossing seen from above can be a bridge.
    contacts = defaultdict(set)
    for w in sorted(before & ways.keys()):
        for p in map(build.snap,build.geom(ways[w])):
            if p in counts:
                contacts[w].add(tuple(build.cm(p)))
    split_existing(E, cells, node, contacts, tile)
    for p in counts:
        k = tuple(build.cm(p))
        if k in coords:
            fixed[p] = (None,N[coords[k]][3]/100)
    runs = [(w,ways[w]['tags'],build.sample(sh.LineString(row))) for w,row in raw.items()]
    y = build.heights(runs, fixed)
    road, outer, discs = [], [], {}
    for w,t,pts in runs:
        line = sh.LineString(pts)
        link = next((joins[tuple(build.cm(p))] for p in (pts[0],pts[-1]) if tuple(build.cm(p)) in joins),None)
        dims,source = build.dimensions(line,t,link,sh.STRtree([]))
        if w == 833360043:
            # Match the width of the Malik Asif Road sections in the city map.
            dims[:2] = [4.8, 2]
        if w in (125860080, 125956284, 833791800):
            # The existing houses leave about half a metre beyond the road.
            dims[5:] = [.35, .35]
        if w == 23526648:
            # Leave the mapped mouth full width. A wall limits the walk at Marir.
            dims[5:] = [.45, .45]
        if w == 23872300:
            dims[0] = 6  # Continue the existing width at the hospital.
            t = {**t, 'name:en': 'Holy Family Road'}
        width,walk = dims[0],dims[5]
        print(w,round(line.length,1),width,source)
        index['cuts'].append(len(E))
        start = 0
        for j,p in enumerate(pts[1:],1):
            if j != len(pts)-1 and p not in fixed and counts[p]<2:
                continue
            ends = []
            for q in (pts[start],p):
                pos = tuple(build.cm(q))
                n = node(pos,y[q])
                ends.append(n)
                discs[n] = max(discs.get(n,0),width*.8)
            e = [len(E),*ends,*build.names(t),t['highway'],*dims,[],source,w]
            E.append(e)
            save_line(e,[[*build.cm(q),y[q]] for q in pts[start:j+1]],tile)
            start = j
        for axis in (line,build.ridden(line).simplify(.025)):
            road.append(axis.buffer(width/2,quad_segs=6))
            outer.append(axis.buffer(width/2+walk,quad_segs=6))
        if link:
            u,v = (pts[:2] if pts[0] in fixed and fixed[pts[0]][0] else pts[-2:][::-1])
            lip = sh.LineString([u,[a+(a-b)*7/dist(u,v) for a,b in zip(u,v)]])
            road.append(lip.buffer(width/2,cap_style='flat'))
            outer.append(lip.buffer(width/2+walk,cap_style='flat'))
    if group == 3:
        # Round off the south kerb at College Road. The bend of the existing
        # lane cuts across the pointed corner beside D.A.V. College Road.
        road.append(sh.Polygon([(-282.18, -1270.90), (-282.0, -1271.30),
                                (-280.78, -1270.04), (-281.0, -1269.70)]))

    def merge(parts):
        shape = sh.union_all(parts).difference(sh.union_all(clips))
        return sh.set_precision(sh.transform(shape,lambda p:p*100),1)
    paving, skirt = merge(road), merge(outer)
    disks = [(i,sh.Point(N[i][1:3]).buffer(r*100,quad_segs=5)) for i,r in discs.items()]
    for key in sorted(k for k,_ in build.tiles(sh.transform(skirt,lambda p:p/100))):
        i,j = map(int,key.split('_'))
        box = sh.box(i*20000,j*20000,(i+1)*20000,(j+1)*20000)
        c = tile(key)
        # Commercial Market stores the central strip and the arch lane as
        # separate shapes with their own finishes. Keep these intact.
        div = dict(c.get('divider', []))
        separate = [(c['walks'][n], kind) for n,kind in div.items()]
        c['walks'] = [p for n,p in enumerate(c['walks']) if n not in div]
        lane = c['asphalt'].pop(c['arcade']) if 'arcade' in c else None
        for outline in [p for p,_ in separate] + ([lane] if lane else []):
            if skirt.intersection(polygon(outline)).area:
                raise ValueError(f'Road enters protected market space in {key}')
        surface(c,box,paving,skirt,disks)
        if lane:
            c['arcade'] = len(c['asphalt'])
            c['asphalt'].append(lane)
        if separate:
            c['divider'] = []
            for p,kind in separate:
                c['divider'].append([len(c['walks']),kind])
                c['walks'].append(p)
    clear = skirt.buffer(2)
    sh.prepare(clear)
    for c in cells.values():
        c['plots'] = [p for p in c['plots'] if not clear.intersects(sh.Polygon(p[0]))]


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('group',type=int,choices=GROUPS)
    parser.add_argument('--city',type=Path)
    args = parser.parse_args()
    index = read('index')
    old = {k:read(k) for k in index['cells']}
    cells = deepcopy(old)
    extend(index,cells,args.group,json.loads(args.city.read_bytes()) if args.city else {})
    for k,c in cells.items():
        if c != old.get(k):
            write(k,c)
    write('index',index)
